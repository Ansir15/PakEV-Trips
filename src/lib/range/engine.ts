import { RANGE_PHYSICS } from "./constants";
import type {
  AcMode,
  RangeSimulationResult,
  RangeTripOptions,
  RangeVehicleSpec,
  RoadClass,
  RouteSegmentInput,
  SegmentEnergyResult,
  SpeedStyle,
} from "./types";

/**
 * Air density adjusted for mountain altitude using exponential barometric approximation.
 */
export function getAirDensityKgM3(altitudeM: number): number {
  const safeAlt = Math.max(0, altitudeM);
  return (
    RANGE_PHYSICS.AIR_DENSITY_SEA_LEVEL_KG_M3 *
    Math.exp(-safeAlt / RANGE_PHYSICS.AIR_SCALE_HEIGHT_M)
  );
}

/**
 * Cold weather increases cell internal resistance; below 10 C more battery energy is required per km.
 */
export function getColdBatteryPenaltyFactor(temperatureC: number): number {
  if (temperatureC >= RANGE_PHYSICS.COLD_THRESHOLD_C) {
    return 1;
  }
  const deltaC = RANGE_PHYSICS.COLD_THRESHOLD_C - temperatureC;
  return Math.min(
    RANGE_PHYSICS.MAX_COLD_PENALTY_FACTOR,
    1 + deltaC * RANGE_PHYSICS.COLD_PENALTY_PER_DEG_C,
  );
}

/**
 * Computes auxiliary kW draw for electronics + AC cooling or cabin heating.
 */
export function getAuxiliaryPowerKw(params: {
  acMode: AcMode;
  temperatureC: number;
  vehicleType: RangeVehicleSpec["vehicleType"];
  hasHeatPump: boolean;
}): number {
  const isLightEv = params.vehicleType === "bike" || params.vehicleType === "rickshaw";
  const baseKw = isLightEv ? RANGE_PHYSICS.BASE_AUX_KW_LIGHT_EV : RANGE_PHYSICS.BASE_AUX_KW_CAR;

  if (isLightEv || params.acMode === "off") {
    return baseKw;
  }

  // Hot weather cooling
  if (params.temperatureC >= 35 || (params.acMode === "on" && params.temperatureC >= 24)) {
    return baseKw + RANGE_PHYSICS.AC_COOLING_KW_HIGH;
  }
  if (params.temperatureC > 30 || params.acMode === "on") {
    return baseKw + RANGE_PHYSICS.AC_COOLING_KW_MODERATE;
  }

  // Cold weather cabin heating (only when auto/on and outside is cold)
  if (params.temperatureC < 10) {
    const heatLoad = params.hasHeatPump
      ? RANGE_PHYSICS.HEATER_KW_HEAT_PUMP
      : RANGE_PHYSICS.HEATER_KW_RESISTIVE;
    const coldScale = params.temperatureC <= 0 ? 1 : (10 - params.temperatureC) / 10;
    return baseKw + heatLoad * Math.max(0.35, coldScale);
  }

  return baseKw;
}

/**
 * Resolves driving speed (km/h) for a road segment, respecting vehicle type, slope, and motorway caps.
 */
export function resolveSegmentSpeedKph(params: {
  roadClass: RoadClass;
  speedStyle: SpeedStyle;
  vehicleType: RangeVehicleSpec["vehicleType"];
  gradientPercent: number;
  speedKphOverride?: number;
}): number {
  if (params.speedKphOverride && params.speedKphOverride > 0) {
    return Math.min(params.speedKphOverride, RANGE_PHYSICS.MOTORWAY_MAX_KPH);
  }

  let target: number = RANGE_PHYSICS.SPEED_PROFILES_KPH[params.roadClass][params.speedStyle];

  if (params.vehicleType === "bike") {
    target = Math.min(target, 55);
  } else if (params.vehicleType === "rickshaw") {
    target = Math.min(target, 42);
  } else if (params.vehicleType === "van") {
    target = Math.min(target, 100);
  }

  if (Math.abs(params.gradientPercent) > 6) {
    target = Math.min(target, RANGE_PHYSICS.STEEP_GRADE_MAX_KPH);
  }

  return Math.min(target, RANGE_PHYSICS.MOTORWAY_MAX_KPH);
}

/**
 * Computes effective vehicle mass including passengers, luggage, and optional roof rack.
 */
export function calculateEffectiveMassKg(
  vehicleWeightKg: number,
  options: Pick<RangeTripOptions, "passengers" | "luggage" | "roofRack">,
): number {
  const passengerMass = Math.max(1, options.passengers) * RANGE_PHYSICS.PASSENGER_WEIGHT_KG;
  const luggageMass = RANGE_PHYSICS.LUGGAGE_WEIGHT_KG[options.luggage];
  const rackMass = options.roofRack ? RANGE_PHYSICS.ROOF_RACK_WEIGHT_KG : 0;
  return vehicleWeightKg + passengerMass + luggageMass + rackMass;
}

/**
 * Computes energy required (or recovered via regen) for a single route segment.
 */
export function calculateSegmentConsumption(
  segment: RouteSegmentInput,
  vehicle: RangeVehicleSpec,
  options: RangeTripOptions,
): {
  energyKwh: number;
  whPerKm: number;
  speedKph: number;
  gradientPercent: number;
  durationMinutes: number;
} {
  const safeDistanceKm = Math.max(0.05, segment.distanceKm);
  const distanceM = safeDistanceKm * 1000;
  const gradientRatio = segment.elevationChangeM / distanceM;
  const gradientPercent = gradientRatio * 100;

  const speedKph = resolveSegmentSpeedKph({
    roadClass: segment.roadClass,
    speedStyle: options.speedStyle,
    vehicleType: vehicle.vehicleType,
    gradientPercent,
    speedKphOverride: segment.speedKphOverride,
  });
  const speedMs = speedKph / 3.6;
  const headwindMs = (segment.headwindKph ?? options.headwindKph ?? 0) / 3.6;
  const effectiveAirSpeedMs = Math.max(0, speedMs + headwindMs);

  const massKg = calculateEffectiveMassKg(vehicle.weightKg, options);
  const crr =
    vehicle.vehicleType === "bike" || vehicle.vehicleType === "rickshaw"
      ? RANGE_PHYSICS.ROLLING_RESISTANCE_LIGHT_EV
      : RANGE_PHYSICS.ROLLING_RESISTANCE_CAR;

  const theta = Math.atan(gradientRatio);
  const rollingForceN = crr * massKg * RANGE_PHYSICS.GRAVITY_M_S2 * Math.cos(theta);
  const cdEffective =
    vehicle.dragCoefficient * (options.roofRack ? RANGE_PHYSICS.ROOF_RACK_CD_MULTIPLIER : 1);
  const airDensity = getAirDensityKgM3(segment.elevationM);
  const aeroForceN =
    0.5 * airDensity * cdEffective * vehicle.frontalAreaM2 * effectiveAirSpeedMs ** 2;
  const gravityForceN = massKg * RANGE_PHYSICS.GRAVITY_M_S2 * Math.sin(theta);

  const totalForceN = rollingForceN + aeroForceN + gravityForceN;
  const wheelWorkWh = (totalForceN * distanceM) / 3600;

  const coldFactor = getColdBatteryPenaltyFactor(segment.temperatureC);
  const durationHours = safeDistanceKm / speedKph;
  const durationMinutes = durationHours * 60;

  let propulsionWh: number;
  if (wheelWorkWh >= 0) {
    propulsionWh = (wheelWorkWh / RANGE_PHYSICS.DRIVETRAIN_EFFICIENCY) * coldFactor;
  } else {
    // Downhill regeneration capped by efficiency and hardware power limit
    const maxRegenKw = vehicle.batteryKwhUsable * RANGE_PHYSICS.MAX_REGEN_C_RATE;
    const maxRegenWh = maxRegenKw * durationHours * 1000;
    const rawRegenWh = Math.abs(wheelWorkWh) * vehicle.regenEfficiency;
    propulsionWh = -Math.min(rawRegenWh, maxRegenWh);
  }

  const auxKw = getAuxiliaryPowerKw({
    acMode: options.acMode,
    temperatureC: segment.temperatureC,
    vehicleType: vehicle.vehicleType,
    hasHeatPump: vehicle.hasHeatPump,
  });
  const auxWh = auxKw * 1000 * durationHours;

  const netWh = propulsionWh + auxWh;
  const energyKwh = netWh / 1000;
  const whPerKm = netWh / safeDistanceKm;

  return {
    energyKwh,
    whPerKm,
    speedKph,
    gradientPercent,
    durationMinutes,
  };
}

/**
 * Simulates an entire multi-segment trip from start SOC without charging stops,
 * returning per-segment energy, cumulative consumption, and real range on this route.
 */
export function simulateRouteEnergy(
  segments: RouteSegmentInput[],
  vehicle: RangeVehicleSpec,
  options: RangeTripOptions,
): RangeSimulationResult {
  const usableBatteryKwh =
    vehicle.batteryKwhUsable * (Math.min(100, Math.max(10, options.batteryHealthPercent)) / 100);
  let remainingKwh =
    usableBatteryKwh * (Math.min(100, Math.max(0, options.startChargePercent)) / 100);
  const startBatteryKwh = remainingKwh;

  let cumulativeKwh = 0;
  let totalDistanceKm = 0;
  let totalDriveMinutes = 0;
  let elevationGainM = 0;
  let elevationLossM = 0;

  const results: SegmentEnergyResult[] = segments.map((segment) => {
    const calc = calculateSegmentConsumption(segment, vehicle, options);
    cumulativeKwh += calc.energyKwh;
    remainingKwh = Math.min(usableBatteryKwh, remainingKwh - calc.energyKwh);
    totalDistanceKm += segment.distanceKm;
    totalDriveMinutes += calc.durationMinutes;

    if (segment.elevationChangeM >= 0) {
      elevationGainM += segment.elevationChangeM;
    } else {
      elevationLossM += Math.abs(segment.elevationChangeM);
    }

    const socPercent = (remainingKwh / usableBatteryKwh) * 100;

    return {
      index: segment.index,
      startDistanceKm: segment.startDistanceKm,
      endDistanceKm: segment.endDistanceKm,
      distanceKm: segment.distanceKm,
      latitude: segment.latitude,
      longitude: segment.longitude,
      elevationM: segment.elevationM,
      gradientPercent: calc.gradientPercent,
      speedKph: calc.speedKph,
      temperatureC: segment.temperatureC,
      roadClass: segment.roadClass,
      whPerKm: calc.whPerKm,
      energyKwh: calc.energyKwh,
      cumulativeKwh,
      socPercent: Number(Math.max(-100, Math.min(100, socPercent)).toFixed(2)),
      usableRemainingKwh: Number(remainingKwh.toFixed(3)),
    };
  });

  const safeDistance = Math.max(1, totalDistanceKm);
  const averageWhPerKm =
    cumulativeKwh > 0 ? (cumulativeKwh * 1000) / safeDistance : vehicle.consumptionWhPerKm;
  const realRangeKm = Math.round((usableBatteryKwh * 1000) / Math.max(20, averageWhPerKm));
  const finalSocPercent =
    results.length > 0 ? results[results.length - 1].socPercent : options.startChargePercent;

  return {
    usableBatteryKwh: Number(usableBatteryKwh.toFixed(2)),
    startBatteryKwh: Number(startBatteryKwh.toFixed(2)),
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    totalDriveMinutes: Math.round(totalDriveMinutes),
    totalEnergyKwh: Number(cumulativeKwh.toFixed(2)),
    averageWhPerKm: Number(averageWhPerKm.toFixed(1)),
    realRangeKm,
    finalSocPercent: Number(finalSocPercent.toFixed(1)),
    elevationGainM: Math.round(elevationGainM),
    elevationLossM: Math.round(elevationLossM),
    segments: results,
  };
}

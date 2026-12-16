import { TRIP_SETTINGS } from "@/config/trip-settings";
import { distanceKmBetweenPoints, isStationUsable } from "@/features/chargers/queries";
import type { ChargingStation } from "@/server/adapters/catalog";
import type { RoutePathPoint } from "@/server/adapters/routing";
import type { RangeSimulationResult, RangeVehicleSpec } from "./types";

export interface ProjectedStation {
  station: ChargingStation;
  routeKm: number;
  detourKm: number;
  matchedConnector: string;
  effectivePowerKw: number;
  scorePenaltyMinutes: number;
}

export interface PlannedChargeStop {
  stationId: string;
  name: string;
  city: string;
  corridor: string;
  latitude: number;
  longitude: number;
  routeKm: number;
  detourKm: number;
  connectorUsed: string;
  stationPowerKw: number;
  effectivePowerKw: number;
  status: ChargingStation["status"];
  verifiedLevel: ChargingStation["verifiedLevel"];
  is24_7: boolean;
  arriveSocPercent: number;
  leaveSocPercent: number;
  kwhAdded: number;
  chargeMinutes: number;
  estimatedCostPkr: number;
  pricePerKwh: number;
  planBNotes: string;
}

export type TripOutcomeKind = "no_stops_needed" | "reachable_with_stops" | "risky" | "cannot_reach";

export type VerdictLevel = "green" | "yellow" | "red";

export interface ChargingPlanResult {
  outcome: TripOutcomeKind;
  verdict: VerdictLevel;
  stops: PlannedChargeStop[];
  totalChargeMinutes: number;
  totalChargingCostPkr: number;
  arrivalSocPercent: number;
  minIntermediateSocPercent: number;
  candidateStationsCount: number;
  blockedReason: string | null;
  timelineProfile: Array<{
    distanceKm: number;
    elevationM: number;
    socPercent: number;
    temperatureC: number;
  }>;
}

export interface RelativeHouseChargeEstimate {
  chargingType: "none" | "socket_220v" | "wall_charger";
  powerKw: number;
  loadSheddingHours: number;
  effectiveOvernightHours: number;
  kwhGainedOvernight: number;
  socGainedOvernightPercent: number;
  hoursTo80Percent: number | null;
  hoursTo100Percent: number | null;
}

function getStationCompatibility(
  station: ChargingStation,
  vehicle: RangeVehicleSpec,
  userConnectors: string[],
  carriesPortableCable: boolean,
): { connector: string; powerKw: number } | null {
  const allowedUserConnectors = new Set(userConnectors);
  if (carriesPortableCable) {
    allowedUserConnectors.add("Wall Plug 16A");
  }
  const vehicleConnectors = new Set(
    vehicle.connectorTypes.length > 0 ? vehicle.connectorTypes : userConnectors,
  );

  let best: { connector: string; powerKw: number } | null = null;
  for (const conn of station.connectors) {
    const userSupports = allowedUserConnectors.has(conn.type);
    const vehicleSupports =
      vehicleConnectors.has(conn.type) || (conn.type === "Wall Plug 16A" && carriesPortableCable);
    if (!userSupports || !vehicleSupports) {
      continue;
    }

    const isDc = conn.type === "CCS2" || conn.type === "GB/T" || conn.type === "CHAdeMO";
    const vehicleLimit = isDc
      ? vehicle.maxDcKw > 0
        ? vehicle.maxDcKw
        : conn.powerKw
      : Math.max(vehicle.maxAcKw, 3.3);
    const effectiveKw = Math.min(conn.powerKw, vehicleLimit);

    if (!best || effectiveKw > best.powerKw) {
      best = { connector: conn.type, powerKw: Number(effectiveKw.toFixed(1)) };
    }
  }

  return best;
}

/**
 * Projects stations onto the route polyline and returns compatible stations within `maxCorridorKm`.
 */
export function findCompatibleStationsAlongRoute(params: {
  stations: ChargingStation[];
  routePoints: RoutePathPoint[];
  vehicle: RangeVehicleSpec;
  userConnectors: string[];
  carriesPortableCable: boolean;
  maxCorridorKm?: number;
  preFilteredIds?: Set<string>;
}): ProjectedStation[] {
  const maxCorridorKm = params.maxCorridorKm ?? 5;
  if (params.routePoints.length === 0) {
    return [];
  }

  const projected: ProjectedStation[] = [];

  for (const station of params.stations) {
    if (!isStationUsable(station.status)) {
      continue;
    }
    if (params.preFilteredIds && !params.preFilteredIds.has(station.id)) {
      continue;
    }

    const compat = getStationCompatibility(
      station,
      params.vehicle,
      params.userConnectors,
      params.carriesPortableCable,
    );
    if (!compat) {
      continue;
    }

    let minDist = Infinity;
    let bestRouteKm = 0;

    for (const pt of params.routePoints) {
      const d = distanceKmBetweenPoints(
        station.latitude,
        station.longitude,
        pt.latitude,
        pt.longitude,
      );
      if (d < minDist) {
        minDist = d;
        bestRouteKm = pt.cumulativeKm;
      }
    }

    if (minDist <= maxCorridorKm && bestRouteKm > 1) {
      const reliabilityPenalty =
        (station.status === "limited" ? 12 : 0) +
        (station.is24_7 ? 0 : 8) +
        (station.verifiedLevel === "field_checked" || station.verifiedLevel === "partner" ? 0 : 3) +
        (station.hasBackupPower ? 0 : 3) +
        minDist * 1.5;

      projected.push({
        station,
        routeKm: Number(bestRouteKm.toFixed(1)),
        detourKm: Number((minDist * 2).toFixed(1)),
        matchedConnector: compat.connector,
        effectivePowerKw: compat.powerKw,
        scorePenaltyMinutes: reliabilityPenalty,
      });
    }
  }

  return projected.sort((a, b) => a.routeKm - b.routeKm);
}

/**
 * Simple realistic charging curve from startSoc to targetSoc respecting taper above 60% and 80%.
 */
export function estimateChargeTimeMinutes(params: {
  usableBatteryKwh: number;
  startSocPercent: number;
  targetSocPercent: number;
  effectivePowerKw: number;
}): { minutes: number; kwhAdded: number } {
  const start = Math.max(0, Math.min(100, params.startSocPercent));
  const target = Math.max(start, Math.min(100, params.targetSocPercent));
  if (target <= start || params.effectivePowerKw <= 0) {
    return { minutes: 0, kwhAdded: 0 };
  }

  const usable = params.usableBatteryKwh;
  const kwhPerPercent = usable / 100;

  let hours = 0;
  const bands: Array<[number, number, number]> = [
    [0, 60, 1.0],
    [60, 80, 0.72],
    [80, 100, 0.38],
  ];

  for (const [bStart, bEnd, rateFactor] of bands) {
    const overlapStart = Math.max(start, bStart);
    const overlapEnd = Math.min(target, bEnd);
    if (overlapEnd > overlapStart) {
      const bandKwh = (overlapEnd - overlapStart) * kwhPerPercent;
      hours += bandKwh / (params.effectivePowerKw * rateFactor);
    }
  }

  const kwhAdded = (target - start) * kwhPerPercent;
  return {
    minutes: Math.max(1, Math.round(hours * 60)),
    kwhAdded: Number(kwhAdded.toFixed(2)),
  };
}

/**
 * Maximum target SOC reachable within `maxMinutes` starting from `startSocPercent`.
 */
export function maxSocWithinMinutes(params: {
  usableBatteryKwh: number;
  startSocPercent: number;
  maxMinutes: number;
  effectivePowerKw: number;
}): number {
  let low = params.startSocPercent;
  let high = 100;
  for (let iter = 0; iter < 14; iter++) {
    const mid = (low + high) / 2;
    const { minutes } = estimateChargeTimeMinutes({
      usableBatteryKwh: params.usableBatteryKwh,
      startSocPercent: params.startSocPercent,
      targetSocPercent: mid,
      effectivePowerKw: params.effectivePowerKw,
    });
    if (minutes <= params.maxMinutes) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.floor(low);
}

interface RouteNode {
  kind: "start" | "station" | "destination";
  km: number;
  station?: ProjectedStation;
}

/**
 * Finds energy needed between two route distances AND peak cumulative energy along that span
 * (so uphill climbs before downhill descents never dip below reserve).
 */
function energyBetweenKm(
  simulation: RangeSimulationResult,
  fromKm: number,
  toKm: number,
): { netKwh: number; peakKwhRequired: number } {
  if (simulation.segments.length === 0 || toKm <= fromKm) {
    return { netKwh: 0, peakKwhRequired: 0 };
  }

  const lookupCumKwh = (km: number): number => {
    if (km <= 0) return 0;
    for (const seg of simulation.segments) {
      if (km <= seg.endDistanceKm) {
        const span = Math.max(0.01, seg.endDistanceKm - seg.startDistanceKm);
        const t = Math.max(0, Math.min(1, (km - seg.startDistanceKm) / span));
        const prevCum = seg.cumulativeKwh - seg.energyKwh;
        return prevCum + seg.energyKwh * t;
      }
    }
    return simulation.totalEnergyKwh;
  };

  const base = lookupCumKwh(fromKm);
  const endCum = lookupCumKwh(toKm);
  let peakDelta = Math.max(0, endCum - base);

  for (const seg of simulation.segments) {
    if (seg.endDistanceKm > fromKm && seg.startDistanceKm < toKm) {
      const delta = seg.cumulativeKwh - base;
      if (delta > peakDelta) {
        peakDelta = delta;
      }
    }
  }

  return {
    netKwh: endCum - base,
    peakKwhRequired: peakDelta,
  };
}

function runShortestTimeSearch(params: {
  simulation: RangeSimulationResult;
  nodes: RouteNode[];
  startSocPercent: number;
  minReservePercent: number;
  maxStopMinutes: number;
  enforceStopLimit: boolean;
}): {
  reachable: boolean;
  arrivalSoc: number;
  minSoc: number;
  stops: PlannedChargeStop[];
  farthestReachableKm: number;
} {
  const {
    simulation,
    nodes,
    startSocPercent,
    minReservePercent,
    maxStopMinutes,
    enforceStopLimit,
  } = params;
  const usable = simulation.usableBatteryKwh;

  interface SearchState {
    nodeIdx: number;
    soc: number;
    cost: number;
    minSocSeen: number;
    stops: PlannedChargeStop[];
  }

  // Discretized state dominance per node (nodeIdx + rounded SOC bucket to 2%)
  const bestCost = new Map<string, number>();
  const queue: SearchState[] = [
    {
      nodeIdx: 0,
      soc: startSocPercent,
      cost: 0,
      minSocSeen: startSocPercent,
      stops: [],
    },
  ];

  let bestGoal: SearchState | null = null;
  let farthestReachableKm = 0;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;
    const currentNode = nodes[current.nodeIdx];
    farthestReachableKm = Math.max(farthestReachableKm, currentNode.km);

    if (currentNode.kind === "destination") {
      bestGoal = current;
      break;
    }

    const bucket = Math.round(current.soc / 2) * 2;
    const key = `${current.nodeIdx}:${bucket}`;
    const prevBest = bestCost.get(key);
    if (prevBest !== undefined && prevBest <= current.cost) {
      continue;
    }
    bestCost.set(key, current.cost);

    // Determine possible leave SOC levels at current node
    const leaveOptions: Array<{
      leaveSoc: number;
      addedStop: PlannedChargeStop | null;
      addedMinutes: number;
      penaltyCost: number;
    }> = [];

    if (currentNode.kind === "start") {
      leaveOptions.push({
        leaveSoc: current.soc,
        addedStop: null,
        addedMinutes: 0,
        penaltyCost: 0,
      });
    } else if (currentNode.station) {
      const proj = currentNode.station;
      const limitMinutes = enforceStopLimit ? maxStopMinutes : 600;
      const maxReachableSoc = maxSocWithinMinutes({
        usableBatteryKwh: usable,
        startSocPercent: current.soc,
        maxMinutes: limitMinutes,
        effectivePowerKw: proj.effectivePowerKw,
      });

      const candidateTargets = new Set<number>([
        Math.round(current.soc),
        Math.min(80, maxReachableSoc),
        Math.min(90, maxReachableSoc),
        maxReachableSoc,
      ]);

      for (const target of candidateTargets) {
        if (target < current.soc) continue;
        if (target === Math.round(current.soc) && current.soc > minReservePercent) {
          // Option to skip charging if already well-charged
          continue;
        }
        const { minutes, kwhAdded } = estimateChargeTimeMinutes({
          usableBatteryKwh: usable,
          startSocPercent: current.soc,
          targetSocPercent: target,
          effectivePowerKw: proj.effectivePowerKw,
        });
        const pricePerKwh = proj.station.pricePerKwh ?? TRIP_SETTINGS.ev.defaultPricePkrPerKwh;
        const detourDriveMinutes = Math.round((proj.detourKm / 40) * 60);
        const stop: PlannedChargeStop = {
          stationId: proj.station.id,
          name: proj.station.name,
          city: proj.station.city,
          corridor: proj.station.corridor,
          latitude: proj.station.latitude,
          longitude: proj.station.longitude,
          routeKm: proj.routeKm,
          detourKm: proj.detourKm,
          connectorUsed: proj.matchedConnector,
          stationPowerKw: proj.station.maxPowerKw,
          effectivePowerKw: proj.effectivePowerKw,
          status: proj.station.status,
          verifiedLevel: proj.station.verifiedLevel,
          is24_7: proj.station.is24_7,
          arriveSocPercent: Number(current.soc.toFixed(1)),
          leaveSocPercent: Number(target.toFixed(1)),
          kwhAdded,
          chargeMinutes: minutes,
          estimatedCostPkr: Math.round(kwhAdded * pricePerKwh),
          pricePerKwh,
          planBNotes: proj.station.planBNotes,
        };

        leaveOptions.push({
          leaveSoc: target,
          addedStop: stop,
          addedMinutes: minutes + detourDriveMinutes,
          penaltyCost: proj.scorePenaltyMinutes,
        });
      }
    }

    // Try driving directly to every reachable downstream node
    for (const leave of leaveOptions) {
      for (let nextIdx = current.nodeIdx + 1; nextIdx < nodes.length; nextIdx++) {
        const nextNode = nodes[nextIdx];
        const { netKwh, peakKwhRequired } = energyBetweenKm(
          simulation,
          currentNode.km,
          nextNode.km,
        );
        const peakDropSoc = (peakKwhRequired / usable) * 100;
        const netDropSoc = (netKwh / usable) * 100;
        const lowestDuringLeg = leave.leaveSoc - peakDropSoc;
        const arriveSoc = Math.min(100, leave.leaveSoc - netDropSoc);

        if (lowestDuringLeg >= minReservePercent && arriveSoc >= minReservePercent) {
          const nextStops = leave.addedStop ? [...current.stops, leave.addedStop] : current.stops;
          const nextCost = current.cost + leave.addedMinutes + leave.penaltyCost;
          queue.push({
            nodeIdx: nextIdx,
            soc: arriveSoc,
            cost: nextCost,
            minSocSeen: Math.min(current.minSocSeen, lowestDuringLeg),
            stops: nextStops,
          });
        }
      }
    }
  }

  if (bestGoal) {
    return {
      reachable: true,
      arrivalSoc: Number(bestGoal.soc.toFixed(1)),
      minSoc: Number(bestGoal.minSocSeen.toFixed(1)),
      stops: bestGoal.stops,
      farthestReachableKm,
    };
  }

  return {
    reachable: false,
    arrivalSoc: Number(simulation.finalSocPercent.toFixed(1)),
    minSoc: Number(simulation.finalSocPercent.toFixed(1)),
    stops: [],
    farthestReachableKm,
  };
}

/**
 * Pure charging stop planner using shortest-time search across stations along the route.
 */
export function planChargingStops(params: {
  simulation: RangeSimulationResult;
  projectedStations: ProjectedStation[];
  startChargePercent: number;
  minArrivalPercent: number;
  maxStopMinutes: number;
}): ChargingPlanResult {
  const { simulation, projectedStations, startChargePercent, minArrivalPercent, maxStopMinutes } =
    params;

  const userSafeReserve = Math.max(5, minArrivalPercent);
  const fullTripNeed = energyBetweenKm(simulation, 0, simulation.totalDistanceKm);
  const directLowestSoc =
    startChargePercent - (fullTripNeed.peakKwhRequired / simulation.usableBatteryKwh) * 100;
  const directFinalSoc = simulation.finalSocPercent;

  // Construct exact SOC + elevation timeline by tracking remaining kWh + stop kWh added
  const buildTimeline = (stops: PlannedChargeStop[]) => {
    let remainingKwh = simulation.startBatteryKwh;
    const appliedStops = new Set<string>();
    return simulation.segments.map((seg) => {
      for (const stop of stops) {
        if (!appliedStops.has(stop.stationId) && seg.endDistanceKm >= stop.routeKm) {
          remainingKwh = Math.min(simulation.usableBatteryKwh, remainingKwh + stop.kwhAdded);
          appliedStops.add(stop.stationId);
        }
      }
      remainingKwh = Math.min(simulation.usableBatteryKwh, remainingKwh - seg.energyKwh);
      const exactSoc = Number(
        Math.max(0, Math.min(100, (remainingKwh / simulation.usableBatteryKwh) * 100)).toFixed(1),
      );
      return {
        distanceKm: seg.endDistanceKm,
        elevationM: seg.elevationM,
        socPercent: exactSoc,
        temperatureC: seg.temperatureC,
      };
    });
  };

  // Case 1: Reaches directly without stops
  if (directLowestSoc >= userSafeReserve && directFinalSoc >= userSafeReserve) {
    const isTight = directLowestSoc < 12 || directFinalSoc < 12;
    return {
      outcome: isTight && directFinalSoc < 10 ? "risky" : "no_stops_needed",
      verdict: isTight && directFinalSoc < 10 ? "yellow" : "green",
      stops: [],
      totalChargeMinutes: 0,
      totalChargingCostPkr: 0,
      arrivalSocPercent: Number(directFinalSoc.toFixed(1)),
      minIntermediateSocPercent: Number(directLowestSoc.toFixed(1)),
      candidateStationsCount: projectedStations.length,
      blockedReason: null,
      timelineProfile: buildTimeline([]),
    };
  }

  const nodes: RouteNode[] = [
    { kind: "start", km: 0 },
    ...projectedStations.map((ps) => ({ kind: "station" as const, km: ps.routeKm, station: ps })),
    { kind: "destination", km: simulation.totalDistanceKm },
  ];

  // Pass 1: Ideal safe reserve (>= max(10, minArrivalPercent)) and user's maxStopMinutes
  const idealReserve = Math.max(10, userSafeReserve);
  const idealSearch = runShortestTimeSearch({
    simulation,
    nodes,
    startSocPercent: startChargePercent,
    minReservePercent: idealReserve,
    maxStopMinutes,
    enforceStopLimit: true,
  });

  if (idealSearch.reachable) {
    const totalChargeMinutes = idealSearch.stops.reduce((sum, s) => sum + s.chargeMinutes, 0);
    const totalChargingCostPkr = idealSearch.stops.reduce((sum, s) => sum + s.estimatedCostPkr, 0);
    const hasLimitedStop = idealSearch.stops.some((s) => s.status === "limited");
    return {
      outcome: hasLimitedStop ? "risky" : "reachable_with_stops",
      verdict: hasLimitedStop ? "yellow" : "green",
      stops: idealSearch.stops,
      totalChargeMinutes,
      totalChargingCostPkr,
      arrivalSocPercent: idealSearch.arrivalSoc,
      minIntermediateSocPercent: idealSearch.minSoc,
      candidateStationsCount: projectedStations.length,
      blockedReason: null,
      timelineProfile: buildTimeline(idealSearch.stops),
    };
  }

  // Pass 2: Try tight reserve (5%) or extended stop time (e.g., slower AC chargers on northern roads)
  const riskySearch = runShortestTimeSearch({
    simulation,
    nodes,
    startSocPercent: startChargePercent,
    minReservePercent: 5,
    maxStopMinutes,
    enforceStopLimit: false,
  });

  if (riskySearch.reachable) {
    const totalChargeMinutes = riskySearch.stops.reduce((sum, s) => sum + s.chargeMinutes, 0);
    const totalChargingCostPkr = riskySearch.stops.reduce((sum, s) => sum + s.estimatedCostPkr, 0);
    const exceededStopTime = riskySearch.stops.some((s) => s.chargeMinutes > maxStopMinutes);
    return {
      outcome: "risky",
      verdict: "yellow",
      stops: riskySearch.stops,
      totalChargeMinutes,
      totalChargingCostPkr,
      arrivalSocPercent: riskySearch.arrivalSoc,
      minIntermediateSocPercent: riskySearch.minSoc,
      candidateStationsCount: projectedStations.length,
      blockedReason: exceededStopTime
        ? `Requires longer than ${maxStopMinutes} min at a slower charger along the way.`
        : "Battery drops below 10% on at least one section.",
      timelineProfile: buildTimeline(riskySearch.stops),
    };
  }

  // Case 3: Cannot reach safely
  const reason =
    projectedStations.length === 0
      ? "There are no working compatible chargers along this route for your battery range."
      : `A gap after ${Math.round(riskySearch.farthestReachableKm)} km exceeds your remaining battery range even with stops.`;

  return {
    outcome: "cannot_reach",
    verdict: "red",
    stops: [],
    totalChargeMinutes: 0,
    totalChargingCostPkr: 0,
    arrivalSocPercent: Number(Math.max(0, directFinalSoc).toFixed(1)),
    minIntermediateSocPercent: Number(directLowestSoc.toFixed(1)),
    candidateStationsCount: projectedStations.length,
    blockedReason: reason,
    timelineProfile: buildTimeline([]),
  };
}

/**
 * Estimates overnight charging gain at a relative's house using V x A x 0.9 - load shedding.
 */
export function calculateRelativeHouseCharging(params: {
  chargingType: "none" | "socket_220v" | "wall_charger";
  socketAmps: 10 | 13 | 16;
  loadSheddingHours: number;
  usableBatteryKwh: number;
  arrivalSocPercent: number;
  vehicleMaxAcKw: number;
}): RelativeHouseChargeEstimate {
  if (params.chargingType === "none") {
    return {
      chargingType: "none",
      powerKw: 0,
      loadSheddingHours: params.loadSheddingHours,
      effectiveOvernightHours: 0,
      kwhGainedOvernight: 0,
      socGainedOvernightPercent: 0,
      hoursTo80Percent: null,
      hoursTo100Percent: null,
    };
  }

  const rawPowerKw =
    params.chargingType === "wall_charger"
      ? Math.min(7.4, Math.max(3.3, params.vehicleMaxAcKw || 7.4))
      : (TRIP_SETTINGS.ev.homeSocketVoltageV *
          params.socketAmps *
          TRIP_SETTINGS.ev.homeSocketEfficiency) /
        1000;
  const powerKw = Number(rawPowerKw.toFixed(2));

  // Overnight window: 10 hours minus proportional load shedding (clamped sensibly)
  const sheddingRatio = Math.min(24, Math.max(0, params.loadSheddingHours)) / 24;
  const effectiveOvernightHours = Number((10 * (1 - sheddingRatio)).toFixed(1));
  const maxPossibleKwh = Math.max(
    0,
    ((100 - params.arrivalSocPercent) / 100) * params.usableBatteryKwh,
  );
  const kwhGainedOvernight = Number(
    Math.min(maxPossibleKwh, powerKw * effectiveOvernightHours).toFixed(1),
  );
  const socGainedOvernightPercent = Math.min(
    100 - Math.max(0, params.arrivalSocPercent),
    Math.round((kwhGainedOvernight / params.usableBatteryKwh) * 100),
  );

  const gridAvailability = Math.max(0.1, 1 - sheddingRatio);
  const neededTo80Kwh = Math.max(
    0,
    ((80 - params.arrivalSocPercent) / 100) * params.usableBatteryKwh,
  );
  const neededTo100Kwh = Math.max(
    0,
    ((100 - params.arrivalSocPercent) / 100) * params.usableBatteryKwh,
  );

  return {
    chargingType: params.chargingType,
    powerKw,
    loadSheddingHours: params.loadSheddingHours,
    effectiveOvernightHours,
    kwhGainedOvernight,
    socGainedOvernightPercent,
    hoursTo80Percent:
      neededTo80Kwh > 0 ? Number((neededTo80Kwh / (powerKw * gridAvailability)).toFixed(1)) : 0,
    hoursTo100Percent:
      neededTo100Kwh > 0 ? Number((neededTo100Kwh / (powerKw * gridAvailability)).toFixed(1)) : 0,
  };
}

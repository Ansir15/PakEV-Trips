import { TRIP_SETTINGS } from "@/config/trip-settings";
import { findChargingStationsNearPolylineKm } from "@/db/queries";
import { getEnv } from "@/lib/env";
import {
  calculateRelativeHouseCharging,
  findCompatibleStationsAlongRoute,
  planChargingStops,
  type ChargingPlanResult,
  type RelativeHouseChargeEstimate,
} from "@/lib/range/charging";
import {
  computePointOfNoReturn,
  detectDangerZones,
  type PointOfNoReturn,
  type RouteWarning,
} from "@/lib/range/dangers";
import { simulateRouteEnergy } from "@/lib/range/engine";
import { buildPlanB, type PlanBSummary } from "@/lib/range/plan-b";
import type { RangeSimulationResult, RangeVehicleSpec, RouteSegmentInput } from "@/lib/range/types";
import { manualVehicleToRangeSpec, vehicleToRangeSpec } from "@/lib/range/vehicle-spec";
import type { TripInput } from "@/features/trip-planner/schemas";
import {
  getCatalogAdapter,
  type ChargingStation,
  type Destination,
  type Hotel,
  type RoadStatus,
} from "@/server/adapters/catalog";
import { getElevationAdapter, type ElevationResult } from "@/server/adapters/elevation";
import { getRoutingAdapter, type RouteResult } from "@/server/adapters/routing";
import { getWeatherAdapter, type RouteWeatherResult } from "@/server/adapters/weather";

export interface TimelineEvent {
  id: string;
  kind: "start" | "charge" | "waypoint" | "destination";
  title: string;
  subtitle: string;
  distanceKm: number;
  arrivalTimeLabel: string;
  departureTimeLabel?: string;
  socArrivePercent: number;
  socLeavePercent?: number;
  chargeMinutes?: number;
  estimatedCostPkr?: number;
}

export interface ComputedTripPlan {
  vehicleSpec: RangeVehicleSpec;
  route: {
    distanceKm: number;
    driveMinutes: number;
    totalMinutes: number;
    coordinates: Array<[number, number]>;
    corridors: string[];
  };
  weatherSummary: {
    startTempC: number;
    middleTempC: number;
    endTempC: number;
  };
  simulation: RangeSimulationResult;
  chargingPlan: ChargingPlanResult;
  relativeHouseEstimate: RelativeHouseChargeEstimate | null;
  warnings: RouteWarning[];
  pointOfNoReturn: PointOfNoReturn;
  planB: PlanBSummary;
  timeline: TimelineEvent[];
  costs: {
    evChargingCostPkr: number;
    evHomeEnergyCostPkr: number;
    evTotalTripCostPkr: number;
    defaultPetrolKmPerLiter: number;
    defaultPetrolPricePkrPerLiter: number;
    petrolEstimatedCostPkr: number;
  };
  verdictHeadline: string;
  verdictReason: string;
  usingApproximateData: boolean;
}

export function formatClockAfterMinutes(departureAt: string, offsetMinutes: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(departureAt);
  const baseHour = match ? Number.parseInt(match[4], 10) : 8;
  const baseMinute = match ? Number.parseInt(match[5], 10) : 0;

  const totalMins =
    (baseHour * 60 + baseMinute + Math.max(0, Math.round(offsetMinutes))) % (24 * 60);
  const dayOffset = Math.floor(
    (baseHour * 60 + baseMinute + Math.max(0, Math.round(offsetMinutes))) / (24 * 60),
  );
  const hour24 = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const ampm = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const label = `${hour12}:${String(mins).padStart(2, "0")} ${ampm}`;
  return dayOffset > 0 ? `${label} (+${dayOffset}d)` : label;
}

/**
 * Pure trip evaluation function combining route geometry, elevation, weather,
 * energy physics, shortest-time charging planner, danger zones, and Plan B.
 */
export function evaluateTripPlan(params: {
  input: TripInput;
  vehicleSpec: RangeVehicleSpec;
  route: RouteResult;
  elevation: ElevationResult;
  weather: RouteWeatherResult;
  stations: ChargingStation[];
  hotels: Hotel[];
  destinations: Destination[];
  roadStatuses: RoadStatus[];
  preFilteredStationIds?: Set<string>;
}): ComputedTripPlan {
  const {
    input,
    vehicleSpec,
    route,
    elevation,
    weather,
    stations,
    hotels,
    destinations,
    roadStatuses,
    preFilteredStationIds,
  } = params;

  const points = route.points;
  const segments: RouteSegmentInput[] = [];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const progress = points.length > 2 ? i / (points.length - 1) : 1;

    // Interpolate ambient temperature across start -> middle -> end
    const temperatureC =
      progress <= 0.5
        ? Math.round(
            weather.start.temperatureC +
              (weather.middle.temperatureC - weather.start.temperatureC) * (progress * 2),
          )
        : Math.round(
            weather.middle.temperatureC +
              (weather.end.temperatureC - weather.middle.temperatureC) * ((progress - 0.5) * 2),
          );

    const headwindKph = Math.round(
      (weather.start.windKph + weather.middle.windKph + weather.end.windKph) / 3,
    );
    const elevPrev = elevation.elevationsM[i - 1] ?? 250;
    const elevCurr = elevation.elevationsM[i] ?? elevPrev;
    const distanceKm = Math.max(0.05, curr.cumulativeKm - prev.cumulativeKm);

    segments.push({
      index: i - 1,
      distanceKm,
      startDistanceKm: prev.cumulativeKm,
      endDistanceKm: curr.cumulativeKm,
      latitude: curr.latitude,
      longitude: curr.longitude,
      elevationM: elevCurr,
      elevationChangeM: elevCurr - elevPrev,
      roadClass: curr.roadClass,
      temperatureC,
      headwindKph,
    });
  }

  const simulation = simulateRouteEnergy(segments, vehicleSpec, {
    startChargePercent: input.currentChargePercent,
    batteryHealthPercent: input.batteryHealthPercent,
    speedStyle: input.speedStyle,
    acMode: input.acMode,
    passengers: input.passengers,
    luggage: input.luggage,
    roofRack: input.roofRack,
  });

  const projectedStations = findCompatibleStationsAlongRoute({
    stations,
    routePoints: points,
    vehicle: vehicleSpec,
    userConnectors: input.connectors,
    carriesPortableCable: input.carriesPortableCable,
    maxCorridorKm: 5,
    preFilteredIds: preFilteredStationIds,
  });

  const chargingPlan = planChargingStops({
    simulation,
    projectedStations,
    startChargePercent: input.currentChargePercent,
    minArrivalPercent: input.minArrivalPercent,
    maxStopMinutes: input.maxStopMinutes,
  });

  const routeTextHaystack = [
    input.start.name,
    input.destination.name,
    ...input.waypoints.map((w) => w.name),
    ...route.corridors,
  ].join(" ");

  const warnings = detectDangerZones({
    simulation,
    projectedStations,
    routeCorridors: route.corridors,
    roadStatuses,
    routeTextHaystack,
  });

  // Check if any road is strictly closed along the trip
  const hasClosedRoadWarning = warnings.some(
    (w) => w.kind === "road_status" && w.severity === "danger",
  );
  if (hasClosedRoadWarning && chargingPlan.verdict === "green") {
    chargingPlan.verdict = "yellow";
  }

  const pointOfNoReturn = computePointOfNoReturn({
    simulation,
    projectedStations,
    startCoordinates: {
      latitude: input.start.latitude,
      longitude: input.start.longitude,
      name: input.start.name,
    },
  });

  const planB = buildPlanB({
    simulation,
    warnings,
    stops: chargingPlan.stops,
    projectedStations,
    allStations: stations,
    hotels,
    destinations,
    carriesPortableCable: input.carriesPortableCable,
  });

  const relativeHouseEstimate = input.isRelativeHouse
    ? calculateRelativeHouseCharging({
        chargingType: input.relativeHouseCharging.chargingType,
        socketAmps: input.relativeHouseCharging.socketAmps,
        loadSheddingHours: input.relativeHouseCharging.loadSheddingHours,
        usableBatteryKwh: simulation.usableBatteryKwh,
        arrivalSocPercent: chargingPlan.arrivalSocPercent,
        vehicleMaxAcKw: vehicleSpec.maxAcKw,
      })
    : null;

  // Build readable timeline (start -> charge stops & waypoints sorted by route km -> destination)
  const totalDist = Math.max(1, simulation.totalDistanceKm);
  const driveMins = simulation.totalDriveMinutes;
  const timeline: TimelineEvent[] = [
    {
      id: "start",
      kind: "start",
      title: input.start.name,
      subtitle: "Leave with battery ready",
      distanceKm: 0,
      arrivalTimeLabel: formatClockAfterMinutes(input.departureAt, 0),
      socArrivePercent: input.currentChargePercent,
    },
  ];

  const intermediateEvents: TimelineEvent[] = [];
  let elapsedChargeMinutes = 0;

  for (const stop of chargingPlan.stops) {
    const driveProgressMins = Math.round((stop.routeKm / totalDist) * driveMins);
    const arriveClock = formatClockAfterMinutes(
      input.departureAt,
      driveProgressMins + elapsedChargeMinutes,
    );
    elapsedChargeMinutes += stop.chargeMinutes;
    const leaveClock = formatClockAfterMinutes(
      input.departureAt,
      driveProgressMins + elapsedChargeMinutes,
    );

    intermediateEvents.push({
      id: `stop-${stop.stationId}`,
      kind: "charge",
      title: stop.name,
      subtitle: `${stop.connectorUsed} · ${stop.effectivePowerKw} kW · ~${stop.chargeMinutes} min`,
      distanceKm: stop.routeKm,
      arrivalTimeLabel: arriveClock,
      departureTimeLabel: leaveClock,
      socArrivePercent: stop.arriveSocPercent,
      socLeavePercent: stop.leaveSocPercent,
      chargeMinutes: stop.chargeMinutes,
      estimatedCostPkr: stop.estimatedCostPkr,
    });
  }

  input.waypoints.forEach((wp, idx) => {
    let bestKm = totalDist * 0.5;
    let bestDist = Infinity;
    let bestSoc = chargingPlan.arrivalSocPercent;

    simulation.segments.forEach((seg, segIdx) => {
      const d = Math.hypot(seg.latitude - wp.latitude, seg.longitude - wp.longitude);
      if (d < bestDist) {
        bestDist = d;
        bestKm = seg.endDistanceKm;
        bestSoc = chargingPlan.timelineProfile[segIdx]?.socPercent ?? seg.socPercent;
      }
    });

    const driveProgressMins = Math.round((bestKm / totalDist) * driveMins);
    intermediateEvents.push({
      id: `waypoint-${idx}`,
      kind: "waypoint",
      title: wp.name,
      subtitle: "Stop on the way",
      distanceKm: Number(bestKm.toFixed(1)),
      arrivalTimeLabel: formatClockAfterMinutes(input.departureAt, driveProgressMins),
      socArrivePercent: Number(Math.max(0, bestSoc).toFixed(1)),
    });
  });

  intermediateEvents.sort((a, b) => a.distanceKm - b.distanceKm);
  timeline.push(...intermediateEvents);

  timeline.push({
    id: "destination",
    kind: "destination",
    title: input.destination.name,
    subtitle: input.isRelativeHouse ? "Relative's house arrival" : "Trip finish",
    distanceKm: simulation.totalDistanceKm,
    arrivalTimeLabel: formatClockAfterMinutes(
      input.departureAt,
      driveMins + chargingPlan.totalChargeMinutes,
    ),
    socArrivePercent: chargingPlan.arrivalSocPercent,
  });

  // Verdict text (simple English)
  let verdictHeadline = "You can make it";
  let verdictReason =
    chargingPlan.stops.length === 0
      ? `You have enough battery to arrive with about ${Math.round(chargingPlan.arrivalSocPercent)}% left without stopping.`
      : `Plan ${chargingPlan.stops.length} charging ${chargingPlan.stops.length === 1 ? "stop" : "stops"} and you should arrive with about ${Math.round(chargingPlan.arrivalSocPercent)}% battery.`;

  if (chargingPlan.verdict === "yellow") {
    verdictHeadline = "Possible, but be careful";
    verdictReason =
      chargingPlan.blockedReason ??
      (hasClosedRoadWarning
        ? "A road warning sits along this route, and charge margins are tight."
        : "At least one stop is limited or battery reserve gets low on this trip.");
  } else if (chargingPlan.verdict === "red") {
    verdictHeadline = "Not safe";
    verdictReason =
      chargingPlan.blockedReason ??
      "Your battery cannot reach a compatible charger on one section of this trip.";
  }

  // Costs (EV vs Petrol)
  const evChargingCostPkr = chargingPlan.totalChargingCostPkr;
  const gridEnergyKwh = Math.max(
    0,
    simulation.totalEnergyKwh - chargingPlan.stops.reduce((s, st) => s + st.kwhAdded, 0),
  );
  const evHomeEnergyCostPkr = Math.round(gridEnergyKwh * TRIP_SETTINGS.ev.defaultPricePkrPerKwh);
  const evTotalTripCostPkr = evChargingCostPkr + evHomeEnergyCostPkr;
  const petrolLiters = simulation.totalDistanceKm / TRIP_SETTINGS.petrol.defaultKmPerLiter;
  const petrolEstimatedCostPkr = Math.round(
    petrolLiters * TRIP_SETTINGS.petrol.defaultPricePkrPerLiter,
  );

  return {
    vehicleSpec,
    route: {
      distanceKm: simulation.totalDistanceKm,
      driveMinutes: simulation.totalDriveMinutes,
      totalMinutes: simulation.totalDriveMinutes + chargingPlan.totalChargeMinutes,
      coordinates: route.coordinates,
      corridors: route.corridors,
    },
    weatherSummary: {
      startTempC: weather.start.temperatureC,
      middleTempC: weather.middle.temperatureC,
      endTempC: weather.end.temperatureC,
    },
    simulation,
    chargingPlan,
    relativeHouseEstimate,
    warnings,
    pointOfNoReturn,
    planB,
    timeline,
    costs: {
      evChargingCostPkr,
      evHomeEnergyCostPkr,
      evTotalTripCostPkr,
      defaultPetrolKmPerLiter: TRIP_SETTINGS.petrol.defaultKmPerLiter,
      defaultPetrolPricePkrPerLiter: TRIP_SETTINGS.petrol.defaultPricePkrPerLiter,
      petrolEstimatedCostPkr,
    },
    verdictHeadline,
    verdictReason,
    usingApproximateData: route.isApproximate || elevation.isApproximate || weather.isApproximate,
  };
}

/**
 * Full server trip computation wiring Catalog + Routing + Elevation + Weather + PostGIS (when DB live).
 */
export async function computeServerTripPlan(input: TripInput): Promise<ComputedTripPlan> {
  const waypoints = [
    { latitude: input.start.latitude, longitude: input.start.longitude },
    ...input.waypoints.map((w) => ({ latitude: w.latitude, longitude: w.longitude })),
    { latitude: input.destination.latitude, longitude: input.destination.longitude },
  ];

  const env = getEnv();
  const catalog = getCatalogAdapter();
  const routingAdapter = getRoutingAdapter();

  const [[vehicles, stations, destinations, hotels, roadStatuses], route] = await Promise.all([
    Promise.all([
      catalog.listVehicles(),
      catalog.listChargingStations(),
      catalog.listDestinations(),
      catalog.listHotels(),
      catalog.listRoadStatuses(),
    ]),
    routingAdapter.getRoute(waypoints),
  ]);

  let vehicleSpec: RangeVehicleSpec;
  if (input.vehicleMode === "manual" && input.manualVehicle) {
    vehicleSpec = manualVehicleToRangeSpec(input.manualVehicle, input.connectors);
  } else {
    const matched = vehicles.find((v) => v.id === input.variantId) ?? vehicles[0];
    if (!matched) {
      throw new Error("No EV found in catalog.");
    }
    vehicleSpec = vehicleToRangeSpec(matched);
  }

  const elevationAdapter = getElevationAdapter();
  const elevationPromise = elevationAdapter.getElevations(
    route.points.map((p) => ({ latitude: p.latitude, longitude: p.longitude })),
  );

  // When running against live Postgres + PostGIS, run ST_DWithin in parallel with elevation
  const postgisPromise = !env.USE_MOCK_DATA
    ? findChargingStationsNearPolylineKm(route.coordinates, 5)
        .then((rows) => (rows.length > 0 ? new Set(rows.map((r) => r.id)) : undefined))
        .catch(() => undefined)
    : Promise.resolve(undefined);

  const [elevation, preFilteredStationIds] = await Promise.all([elevationPromise, postgisPromise]);

  const midIdx = Math.floor(route.points.length / 2);
  const startPt = route.points[0] ?? input.start;
  const midPt = route.points[midIdx] ?? startPt;
  const endPt = route.points[route.points.length - 1] ?? input.destination;

  const weatherAdapter = getWeatherAdapter();
  const weather = await weatherAdapter.getRouteWeather({
    start: {
      latitude: startPt.latitude,
      longitude: startPt.longitude,
      altitudeM: elevation.elevationsM[0],
    },
    middle: {
      latitude: midPt.latitude,
      longitude: midPt.longitude,
      altitudeM: elevation.elevationsM[midIdx],
    },
    end: {
      latitude: endPt.latitude,
      longitude: endPt.longitude,
      altitudeM: elevation.elevationsM[elevation.elevationsM.length - 1],
    },
    departureAt: input.departureAt,
  });

  return evaluateTripPlan({
    input,
    vehicleSpec,
    route,
    elevation,
    weather,
    stations,
    hotels,
    destinations,
    roadStatuses,
    preFilteredStationIds,
  });
}

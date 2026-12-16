import type { RoadStatus } from "@/server/adapters/catalog";
import type { ProjectedStation } from "./charging";
import type { RangeSimulationResult } from "./types";

export type DangerSeverity = "info" | "careful" | "danger";

export type DangerKind =
  "gap" | "steep_climb" | "cold" | "high_altitude" | "road_status" | "point_of_no_return";

export interface RouteWarning {
  id: string;
  kind: DangerKind;
  severity: DangerSeverity;
  title: string;
  message: string;
  startKm: number;
  endKm: number;
  latitude: number;
  longitude: number;
}

export interface PointOfNoReturn {
  stationId: string | null;
  name: string;
  routeKm: number;
  distanceRemainingKm: number;
  latitude: number;
  longitude: number;
  canTurnBack: boolean;
  message: string;
}

/**
 * Computes the last safe charging station from which the driver can either turn back safely
 * or push forward toward the destination ("Point of No Return").
 */
export function computePointOfNoReturn(params: {
  simulation: RangeSimulationResult;
  projectedStations: ProjectedStation[];
  startCoordinates: { latitude: number; longitude: number; name: string };
}): PointOfNoReturn {
  const { simulation, projectedStations, startCoordinates } = params;
  const totalKm = simulation.totalDistanceKm;
  const safeThresholdKm = simulation.realRangeKm * 0.85;

  if (projectedStations.length === 0) {
    const turnBackKm = Number(Math.min(totalKm, safeThresholdKm / 2).toFixed(1));
    const idx = Math.min(
      simulation.segments.length - 1,
      Math.max(
        0,
        simulation.segments.findIndex((s) => s.endDistanceKm >= turnBackKm),
      ),
    );
    const seg = simulation.segments[idx];
    return {
      stationId: null,
      name: startCoordinates.name,
      routeKm: 0,
      distanceRemainingKm: totalKm,
      latitude: seg ? seg.latitude : startCoordinates.latitude,
      longitude: seg ? seg.longitude : startCoordinates.longitude,
      canTurnBack: totalKm <= safeThresholdKm / 2,
      message: `No charging stops are mapped ahead. After about ${turnBackKm} km, you may not have enough battery to turn back to ${startCoordinates.name}.`,
    };
  }

  // Last reachable compatible station before the final uncharged leg
  const lastStation = projectedStations[projectedStations.length - 1];
  const prevStationKm =
    projectedStations.length >= 2 ? projectedStations[projectedStations.length - 2].routeKm : 0;
  const gapBackKm = lastStation.routeKm - prevStationKm;
  const canTurnBack = gapBackKm <= safeThresholdKm;
  const remainingKm = Number(Math.max(0, totalKm - lastStation.routeKm).toFixed(1));

  return {
    stationId: lastStation.station.id,
    name: lastStation.station.name,
    routeKm: lastStation.routeKm,
    distanceRemainingKm: remainingKm,
    latitude: lastStation.station.latitude,
    longitude: lastStation.station.longitude,
    canTurnBack,
    message: `${lastStation.station.name} (at ${lastStation.routeKm} km) is your last charging point for the final ${remainingKm} km. Charge well here before driving on.`,
  };
}

/**
 * Pure danger-zone detector covering long charger gaps, steep climbs, cold weather,
 * high altitude, and road status conflicts.
 */
export function detectDangerZones(params: {
  simulation: RangeSimulationResult;
  projectedStations: ProjectedStation[];
  routeCorridors: string[];
  roadStatuses: RoadStatus[];
  routeTextHaystack: string;
}): RouteWarning[] {
  const { simulation, projectedStations, routeCorridors, roadStatuses, routeTextHaystack } = params;
  const warnings: RouteWarning[] = [];
  const totalKm = simulation.totalDistanceKm;
  const segments = simulation.segments;

  // 1. Long gaps with no compatible charger (> 70% of real range)
  const gapLimitKm = simulation.realRangeKm * 0.7;
  const checkpoints = [
    { km: 0, name: "Start", lat: segments[0]?.latitude ?? 0, lng: segments[0]?.longitude ?? 0 },
    ...projectedStations.map((s) => ({
      km: s.routeKm,
      name: s.station.city,
      lat: s.station.latitude,
      lng: s.station.longitude,
    })),
    {
      km: totalKm,
      name: "Destination",
      lat: segments[segments.length - 1]?.latitude ?? 0,
      lng: segments[segments.length - 1]?.longitude ?? 0,
    },
  ];

  for (let i = 0; i < checkpoints.length - 1; i++) {
    const a = checkpoints[i];
    const b = checkpoints[i + 1];
    const gapKm = Number((b.km - a.km).toFixed(1));
    if (gapKm > gapLimitKm && gapKm > 40) {
      const midKm = (a.km + b.km) / 2;
      const midSeg = segments.find((s) => s.endDistanceKm >= midKm) ?? segments[0];
      const isDanger = gapKm > simulation.realRangeKm * 0.9;
      warnings.push({
        id: `gap-${i}`,
        kind: "gap",
        severity: isDanger ? "danger" : "careful",
        title: `Long stretch without chargers (${gapKm} km)`,
        message: `Between ${a.name} and ${b.name} there is ${gapKm} km with no compatible charger for your car.`,
        startKm: Number(a.km.toFixed(1)),
        endKm: Number(b.km.toFixed(1)),
        latitude: midSeg?.latitude ?? a.lat,
        longitude: midSeg?.longitude ?? a.lng,
      });
    }
  }

  // 2. Steep climbs (gradient > 6% spanning >= 3 km)
  let climbStartIdx: number | null = null;
  let climbDistKm = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.gradientPercent > 6) {
      if (climbStartIdx === null) {
        climbStartIdx = i;
        climbDistKm = seg.distanceKm;
      } else {
        climbDistKm += seg.distanceKm;
      }
    } else {
      if (climbStartIdx !== null && climbDistKm >= 3) {
        const startSeg = segments[climbStartIdx];
        const endSeg = segments[i - 1];
        warnings.push({
          id: `climb-${climbStartIdx}`,
          kind: "steep_climb",
          severity: climbDistKm >= 6 ? "danger" : "careful",
          title: `Steep hill climb (${climbDistKm.toFixed(1)} km)`,
          message: `The road climbs sharply between ${startSeg.startDistanceKm.toFixed(0)} km and ${endSeg.endDistanceKm.toFixed(0)} km. Steep climbs use battery much faster.`,
          startKm: startSeg.startDistanceKm,
          endKm: endSeg.endDistanceKm,
          latitude: startSeg.latitude,
          longitude: startSeg.longitude,
        });
      }
      climbStartIdx = null;
      climbDistKm = 0;
    }
  }
  if (climbStartIdx !== null && climbDistKm >= 3) {
    const startSeg = segments[climbStartIdx];
    const endSeg = segments[segments.length - 1];
    warnings.push({
      id: `climb-${climbStartIdx}`,
      kind: "steep_climb",
      severity: climbDistKm >= 6 ? "danger" : "careful",
      title: `Steep hill climb (${climbDistKm.toFixed(1)} km)`,
      message: `The road climbs sharply near the end (${startSeg.startDistanceKm.toFixed(0)}–${endSeg.endDistanceKm.toFixed(0)} km). Leave extra charge for this climb.`,
      startKm: startSeg.startDistanceKm,
      endKm: endSeg.endDistanceKm,
      latitude: startSeg.latitude,
      longitude: startSeg.longitude,
    });
  }

  // 3. Cold weather zones (< 0 C)
  const coldSegments = segments.filter((s) => s.temperatureC < 0);
  if (coldSegments.length > 0) {
    const coldest = coldSegments.reduce((min, s) => (s.temperatureC < min.temperatureC ? s : min));
    warnings.push({
      id: "cold-zone",
      kind: "cold",
      severity: coldest.temperatureC <= -5 ? "danger" : "careful",
      title: `Freezing weather ahead (${coldest.temperatureC} °C)`,
      message: `Cold air drops to about ${coldest.temperatureC} °C around ${coldest.endDistanceKm.toFixed(0)} km. Batteries hold less energy in freezing weather.`,
      startKm: coldSegments[0].startDistanceKm,
      endKm: coldSegments[coldSegments.length - 1].endDistanceKm,
      latitude: coldest.latitude,
      longitude: coldest.longitude,
    });
  }

  // 4. High altitude (> 2500 m)
  const highSegments = segments.filter((s) => s.elevationM > 2500);
  if (highSegments.length > 0) {
    const highest = highSegments.reduce((max, s) => (s.elevationM > max.elevationM ? s : max));
    warnings.push({
      id: "high-altitude",
      kind: "high_altitude",
      severity: highest.elevationM >= 3500 ? "danger" : "careful",
      title: `High mountain pass (${highest.elevationM} m)`,
      message: `You climb above 2,500 meters (up to ${highest.elevationM} m around ${highest.endDistanceKm.toFixed(0)} km). Weather can turn cold fast.`,
      startKm: highSegments[0].startDistanceKm,
      endKm: highSegments[highSegments.length - 1].endDistanceKm,
      latitude: highest.latitude,
      longitude: highest.longitude,
    });
  }

  // 5. Road status warnings matching corridors or destination names
  const haystackLower = routeTextHaystack.toLowerCase();
  const corridorSet = new Set(routeCorridors.map((c) => c.toLowerCase()));
  for (const rs of roadStatuses) {
    if (rs.status === "open") continue;
    const corridorMatches = corridorSet.has(rs.corridor.toLowerCase());
    const nameWords = rs.segmentName
      .toLowerCase()
      .split(/[\s()-]+/)
      .filter((w) => w.length >= 4 && w !== "road" && w !== "highway");
    const keywordMatches = nameWords.some((word) => haystackLower.includes(word));

    if (corridorMatches || keywordMatches) {
      const midSeg = segments[Math.floor(segments.length * 0.7)] ?? segments[0];
      warnings.push({
        id: `road-${rs.id}`,
        kind: "road_status",
        severity: rs.status === "closed" ? "danger" : "careful",
        title:
          rs.status === "closed"
            ? `Road closed: ${rs.segmentName}`
            : `Road watch: ${rs.segmentName}`,
        message: rs.reason,
        startKm: Number((totalKm * 0.5).toFixed(1)),
        endKm: totalKm,
        latitude: midSeg?.latitude ?? 34.5,
        longitude: midSeg?.longitude ?? 73.5,
      });
    }
  }

  return warnings;
}

import { distanceKmBetweenPoints } from "@/features/chargers/queries";
import { MemoryTtlCache } from "@/lib/cache";
import { getEnv } from "@/lib/env";
import type { RoadClass } from "@/lib/range/types";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface RoutePathPoint {
  latitude: number;
  longitude: number;
  cumulativeKm: number;
  roadClass: RoadClass;
}

export interface RouteResult {
  distanceKm: number;
  durationMinutes: number;
  /** GeoJSON order [longitude, latitude] */
  coordinates: Array<[number, number]>;
  /** Resampled ~1.5 km path points used by elevation & physics engine */
  points: RoutePathPoint[];
  corridors: string[];
  provider: "mock" | "osrm" | "ors";
  isApproximate: boolean;
}

export interface RoutingAdapter {
  readonly providerName: "mock" | "osrm" | "ors";
  ping(): Promise<{ ok: boolean; provider: string }>;
  getRoute(waypoints: Coordinates[]): Promise<RouteResult>;
}

const routeCache = new MemoryTtlCache<RouteResult>(20 * 60 * 1000, 150);

interface CorridorWaypoint {
  latitude: number;
  longitude: number;
  roadClass: RoadClass;
  corridor: string;
}

const LAHORE: Coordinates = { latitude: 31.5204, longitude: 74.3587 };
const ISLAMABAD: Coordinates = { latitude: 33.6844, longitude: 73.0479 };
const PESHAWAR: Coordinates = { latitude: 34.0151, longitude: 71.5249 };
const MURREE: Coordinates = { latitude: 33.907, longitude: 73.3943 };
const NATHIA_GALI: Coordinates = { latitude: 34.0729, longitude: 73.3812 };
const NARAN: Coordinates = { latitude: 34.9093, longitude: 73.6507 };
const KAGHAN: Coordinates = { latitude: 34.7793, longitude: 73.5269 };
const BABUSAR: Coordinates = { latitude: 35.1463, longitude: 74.0481 };
const HUNZA: Coordinates = { latitude: 36.3167, longitude: 74.65 };
const SKARDU: Coordinates = { latitude: 35.2971, longitude: 75.6333 };
const GILGIT: Coordinates = { latitude: 35.9208, longitude: 74.3089 };
const MULTAN: Coordinates = { latitude: 30.1575, longitude: 71.5249 };
const KARACHI: Coordinates = { latitude: 24.8607, longitude: 67.0011 };

function isNear(a: Coordinates, b: Coordinates, radiusKm = 35): boolean {
  return distanceKmBetweenPoints(a.latitude, a.longitude, b.latitude, b.longitude) <= radiusKm;
}

function getKnownCorridorAnchors(start: Coordinates, end: Coordinates): CorridorWaypoint[] | null {
  // M-2 Lahore <-> Islamabad
  if (isNear(start, LAHORE) && isNear(end, ISLAMABAD)) {
    return [
      { ...LAHORE, roadClass: "city", corridor: "M-2 Motorway" },
      { latitude: 31.4673, longitude: 74.2659, roadClass: "city", corridor: "M-2 Motorway" },
      { latitude: 31.9035, longitude: 73.4955, roadClass: "motorway", corridor: "M-2 Motorway" },
      { latitude: 32.4563, longitude: 72.9056, roadClass: "motorway", corridor: "M-2 Motorway" },
      { latitude: 32.7798, longitude: 72.7076, roadClass: "motorway", corridor: "M-2 Motorway" },
      { latitude: 33.6938, longitude: 73.0652, roadClass: "motorway", corridor: "M-2 Motorway" },
      { ...ISLAMABAD, roadClass: "city", corridor: "M-2 Motorway" },
    ];
  }
  if (isNear(start, ISLAMABAD) && isNear(end, LAHORE)) {
    const rev = getKnownCorridorAnchors(end, start);
    return rev ? [...rev].reverse() : null;
  }

  // M-1 Islamabad <-> Peshawar
  if (isNear(start, ISLAMABAD) && isNear(end, PESHAWAR)) {
    return [
      { ...ISLAMABAD, roadClass: "city", corridor: "M-1 Motorway" },
      { latitude: 33.6938, longitude: 73.0652, roadClass: "motorway", corridor: "M-1 Motorway" },
      { latitude: 34.0938, longitude: 72.0124, roadClass: "motorway", corridor: "M-1 Motorway" },
      { latitude: 34.0226, longitude: 71.5608, roadClass: "city", corridor: "M-1 Motorway" },
      { ...PESHAWAR, roadClass: "city", corridor: "M-1 Motorway" },
    ];
  }
  if (isNear(start, PESHAWAR) && isNear(end, ISLAMABAD)) {
    const rev = getKnownCorridorAnchors(end, start);
    return rev ? [...rev].reverse() : null;
  }

  // Islamabad -> Murree / Nathia Gali
  if (isNear(start, ISLAMABAD) && (isNear(end, MURREE, 25) || isNear(end, NATHIA_GALI, 25))) {
    const list: CorridorWaypoint[] = [
      { ...ISLAMABAD, roadClass: "city", corridor: "Murree Hills" },
      { latitude: 33.76, longitude: 73.22, roadClass: "mixed", corridor: "Murree Hills" },
      { ...MURREE, roadClass: "mixed", corridor: "Murree Hills" },
    ];
    if (isNear(end, NATHIA_GALI, 25)) {
      list.push({ ...NATHIA_GALI, roadClass: "mixed", corridor: "Murree Hills" });
    }
    return list;
  }

  // Islamabad -> Kaghan / Naran / Babusar
  if (
    isNear(start, ISLAMABAD) &&
    (isNear(end, NARAN, 30) || isNear(end, KAGHAN, 30) || isNear(end, BABUSAR, 30))
  ) {
    const list: CorridorWaypoint[] = [
      { ...ISLAMABAD, roadClass: "city", corridor: "KKH" },
      { latitude: 34.1688, longitude: 73.2215, roadClass: "mixed", corridor: "KKH" },
      { latitude: 34.3313, longitude: 73.198, roadClass: "mixed", corridor: "KKH" },
      { latitude: 34.5494, longitude: 73.3536, roadClass: "mixed", corridor: "Kaghan / Babusar" },
      { ...KAGHAN, roadClass: "mixed", corridor: "Kaghan / Babusar" },
    ];
    if (isNear(end, NARAN, 30) || isNear(end, BABUSAR, 30)) {
      list.push({ ...NARAN, roadClass: "mixed", corridor: "Kaghan / Babusar" });
    }
    if (isNear(end, BABUSAR, 30)) {
      list.push({ ...BABUSAR, roadClass: "mixed", corridor: "Kaghan / Babusar" });
    }
    return list;
  }

  // Islamabad -> Gilgit / Hunza / Skardu via KKH
  if (
    isNear(start, ISLAMABAD) &&
    (isNear(end, HUNZA, 45) || isNear(end, SKARDU, 45) || isNear(end, GILGIT, 45))
  ) {
    const list: CorridorWaypoint[] = [
      { ...ISLAMABAD, roadClass: "city", corridor: "KKH" },
      { latitude: 34.1688, longitude: 73.2215, roadClass: "mixed", corridor: "KKH" },
      { latitude: 34.3313, longitude: 73.198, roadClass: "mixed", corridor: "KKH" },
      { latitude: 34.9265, longitude: 72.8749, roadClass: "mixed", corridor: "KKH" },
      { latitude: 35.4206, longitude: 74.0964, roadClass: "mixed", corridor: "KKH" },
      { latitude: 35.6761, longitude: 74.6186, roadClass: "mixed", corridor: "KKH" },
      { latitude: 35.9102, longitude: 74.3428, roadClass: "mixed", corridor: "KKH" },
    ];
    if (isNear(end, HUNZA, 45)) {
      list.push({ ...HUNZA, roadClass: "mixed", corridor: "KKH" });
    } else if (isNear(end, SKARDU, 45)) {
      list.push({ ...SKARDU, roadClass: "mixed", corridor: "Skardu Road" });
    }
    return list;
  }

  // Lahore -> Multan / Karachi N-5
  if (isNear(start, LAHORE) && (isNear(end, MULTAN, 45) || isNear(end, KARACHI, 50))) {
    const list: CorridorWaypoint[] = [
      { ...LAHORE, roadClass: "city", corridor: "N-5 Highway" },
      { latitude: 30.6682, longitude: 73.1114, roadClass: "mixed", corridor: "N-5 Highway" },
      { latitude: 30.2584, longitude: 71.4981, roadClass: "mixed", corridor: "N-5 Highway" },
    ];
    if (isNear(end, KARACHI, 50)) {
      list.push(
        { latitude: 29.3956, longitude: 71.6836, roadClass: "mixed", corridor: "N-5 Highway" },
        { latitude: 27.6933, longitude: 68.8942, roadClass: "mixed", corridor: "N-5 Highway" },
        { latitude: 25.396, longitude: 68.3578, roadClass: "motorway", corridor: "N-5 Highway" },
        { latitude: 24.8315, longitude: 67.0338, roadClass: "city", corridor: "N-5 Highway" },
        { ...KARACHI, roadClass: "city", corridor: "N-5 Highway" },
      );
    }
    return list;
  }

  return null;
}

/**
 * Resamples raw coordinates into uniform ~1.5 km RoutePathPoint segments for physics simulation.
 */
export function resampleRoutePoints(
  rawPoints: Array<{ latitude: number; longitude: number; roadClass?: RoadClass }>,
  targetStepKm = 1.5,
  totalDistanceOverrideKm?: number,
): RoutePathPoint[] {
  if (rawPoints.length < 2) {
    return rawPoints.map((p) => ({
      latitude: p.latitude,
      longitude: p.longitude,
      cumulativeKm: 0,
      roadClass: p.roadClass ?? "mixed",
    }));
  }

  // Compute raw cumulative chord lengths
  const chordKm: number[] = [0];
  for (let i = 1; i < rawPoints.length; i++) {
    const d = distanceKmBetweenPoints(
      rawPoints[i - 1].latitude,
      rawPoints[i - 1].longitude,
      rawPoints[i].latitude,
      rawPoints[i].longitude,
    );
    chordKm.push(chordKm[i - 1] + d);
  }
  const rawTotal = Math.max(0.1, chordKm[chordKm.length - 1]);
  const scaleFactor =
    totalDistanceOverrideKm && totalDistanceOverrideKm > 0 ? totalDistanceOverrideKm / rawTotal : 1;

  const totalDistanceKm = rawTotal * scaleFactor;
  const steps = Math.max(2, Math.round(totalDistanceKm / targetStepKm));
  const out: RoutePathPoint[] = [];

  for (let s = 0; s <= steps; s++) {
    const targetKm = (totalDistanceKm * s) / steps;
    const rawTarget = targetKm / scaleFactor;

    let idx = 1;
    while (idx < chordKm.length - 1 && chordKm[idx] < rawTarget) {
      idx++;
    }
    const segStart = chordKm[idx - 1];
    const segEnd = chordKm[idx];
    const ratio = segEnd > segStart ? (rawTarget - segStart) / (segEnd - segStart) : 0;
    const p1 = rawPoints[idx - 1];
    const p2 = rawPoints[idx];

    const defaultRoadClass: RoadClass =
      targetKm < 10 || totalDistanceKm - targetKm < 10 ? "city" : "mixed";

    out.push({
      latitude: Number((p1.latitude + (p2.latitude - p1.latitude) * ratio).toFixed(5)),
      longitude: Number((p1.longitude + (p2.longitude - p1.longitude) * ratio).toFixed(5)),
      cumulativeKm: Number(targetKm.toFixed(2)),
      roadClass: p1.roadClass ?? p2.roadClass ?? defaultRoadClass,
    });
  }

  return out;
}

export class MockRoutingAdapter implements RoutingAdapter {
  readonly providerName = "mock" as const;

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }

  async getRoute(waypoints: Coordinates[]): Promise<RouteResult> {
    if (waypoints.length < 2) {
      throw new Error("At least two waypoints are required for routing.");
    }

    const legPoints: CorridorWaypoint[] = [];
    const corridors = new Set<string>();
    let usedCorridorAnchors = false;

    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const anchors = getKnownCorridorAnchors(a, b);
      if (anchors && anchors.length >= 2) {
        usedCorridorAnchors = true;
        anchors.forEach((pt, idx) => {
          corridors.add(pt.corridor);
          if (i > 0 && idx === 0) return;
          legPoints.push(pt);
        });
      } else {
        if (i === 0) {
          legPoints.push({ ...a, roadClass: "city", corridor: "General" });
        }
        // Add subtle midpoint bend so straight mock routes look natural
        const midLat = (a.latitude + b.latitude) / 2 + 0.015;
        const midLng = (a.longitude + b.longitude) / 2 - 0.015;
        legPoints.push({
          latitude: midLat,
          longitude: midLng,
          roadClass: "mixed",
          corridor: "General",
        });
        legPoints.push({ ...b, roadClass: "city", corridor: "General" });
      }
    }

    // Straight-line * 1.3 baseline, or realistic winding ratio over known corridor anchors
    let straightTotalKm = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      straightTotalKm += distanceKmBetweenPoints(
        waypoints[i].latitude,
        waypoints[i].longitude,
        waypoints[i + 1].latitude,
        waypoints[i + 1].longitude,
      );
    }

    let polyTotalKm = 0;
    for (let i = 0; i < legPoints.length - 1; i++) {
      polyTotalKm += distanceKmBetweenPoints(
        legPoints[i].latitude,
        legPoints[i].longitude,
        legPoints[i + 1].latitude,
        legPoints[i + 1].longitude,
      );
    }

    // Standard mock distance = straight-line x 1.3 (or corridor chord x 1.12 so road detours are realistic)
    const distanceKm = Number(
      Math.max(
        1,
        usedCorridorAnchors
          ? Math.max(polyTotalKm * 1.12, straightTotalKm * 1.25)
          : straightTotalKm * 1.3,
      ).toFixed(1),
    );

    const points = resampleRoutePoints(legPoints, 1.5, distanceKm);
    const coordinates: Array<[number, number]> = points.map((p) => [p.longitude, p.latitude]);
    const avgKph = corridors.has("KKH") || corridors.has("Kaghan / Babusar") ? 48 : 78;
    const durationMinutes = Math.round((distanceKm / avgKph) * 60);

    return {
      distanceKm,
      durationMinutes,
      coordinates,
      points,
      corridors: Array.from(corridors),
      provider: "mock",
      isApproximate: false,
    };
  }
}

export class OsrmRoutingAdapter implements RoutingAdapter {
  readonly providerName = "osrm" as const;
  private readonly baseUrl: string;
  private readonly fallback = new MockRoutingAdapter();

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }

  async getRoute(waypoints: Coordinates[]): Promise<RouteResult> {
    const cacheKey = `osrm:${waypoints.map((w) => `${w.latitude.toFixed(4)},${w.longitude.toFixed(4)}`).join("|")}`;
    const cached = routeCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const coordsParam = waypoints.map((w) => `${w.longitude},${w.latitude}`).join(";");
      const url = `${this.baseUrl}/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) {
        throw new Error(`OSRM HTTP ${res.status}`);
      }
      const json = (await res.json()) as {
        code?: string;
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates: Array<[number, number]> };
        }>;
      };
      const route = json.routes?.[0];
      if (!route || !route.geometry?.coordinates?.length) {
        throw new Error("Empty OSRM route");
      }

      const distanceKm = Number((route.distance / 1000).toFixed(1));
      const durationMinutes = Math.round(route.duration / 60);
      const rawPoints = route.geometry.coordinates.map(([lng, lat]) => ({
        latitude: lat,
        longitude: lng,
      }));
      const points = resampleRoutePoints(rawPoints, 1.5, distanceKm);

      const result: RouteResult = {
        distanceKm,
        durationMinutes,
        coordinates: route.geometry.coordinates,
        points,
        corridors: [],
        provider: "osrm",
        isApproximate: false,
      };
      routeCache.set(cacheKey, result);
      return result;
    } catch {
      const fallbackRoute = await this.fallback.getRoute(waypoints);
      return { ...fallbackRoute, isApproximate: true };
    }
  }
}

export class OrsRoutingAdapter implements RoutingAdapter {
  readonly providerName = "ors" as const;
  private readonly apiKey: string;
  private readonly fallback = new MockRoutingAdapter();

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }

  async getRoute(waypoints: Coordinates[]): Promise<RouteResult> {
    const cacheKey = `ors:${waypoints.map((w) => `${w.latitude.toFixed(4)},${w.longitude.toFixed(4)}`).join("|")}`;
    const cached = routeCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const res = await fetch(
        "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: this.apiKey,
          },
          body: JSON.stringify({
            coordinates: waypoints.map((w) => [w.longitude, w.latitude]),
          }),
          signal: AbortSignal.timeout(7000),
        },
      );
      if (!res.ok) {
        throw new Error(`ORS HTTP ${res.status}`);
      }
      const json = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates: Array<[number, number]> };
          properties?: { summary?: { distance: number; duration: number } };
        }>;
      };
      const feature = json.features?.[0];
      const summary = feature?.properties?.summary;
      const coords = feature?.geometry?.coordinates;
      if (!summary || !coords?.length) {
        throw new Error("Empty ORS response");
      }

      const distanceKm = Number((summary.distance / 1000).toFixed(1));
      const durationMinutes = Math.round(summary.duration / 60);
      const rawPoints = coords.map(([lng, lat]) => ({ latitude: lat, longitude: lng }));
      const points = resampleRoutePoints(rawPoints, 1.5, distanceKm);

      const result: RouteResult = {
        distanceKm,
        durationMinutes,
        coordinates: coords,
        points,
        corridors: [],
        provider: "ors",
        isApproximate: false,
      };
      routeCache.set(cacheKey, result);
      return result;
    } catch {
      const fallbackRoute = await this.fallback.getRoute(waypoints);
      return { ...fallbackRoute, isApproximate: true };
    }
  }
}

export function getRoutingAdapter(): RoutingAdapter {
  const env = getEnv();
  if (env.ROUTING_PROVIDER === "osrm") {
    return new OsrmRoutingAdapter(env.OSRM_BASE_URL);
  }
  if (env.ROUTING_PROVIDER === "ors" && env.ORS_API_KEY) {
    return new OrsRoutingAdapter(env.ORS_API_KEY);
  }
  return new MockRoutingAdapter();
}

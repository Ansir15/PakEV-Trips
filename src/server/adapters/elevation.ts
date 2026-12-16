import { DESTINATION_SEEDS } from "@/db/seed-data";
import { distanceKmBetweenPoints } from "@/features/chargers/queries";
import { MemoryTtlCache } from "@/lib/cache";
import { getEnv } from "@/lib/env";

export interface ElevationResult {
  elevationsM: number[];
  provider: "mock" | "open-meteo";
  isApproximate: boolean;
}

export interface ElevationAdapter {
  readonly providerName: "mock" | "open-meteo";
  getElevations(points: Array<{ latitude: number; longitude: number }>): Promise<ElevationResult>;
}

const elevationCache = new MemoryTtlCache<number[]>(30 * 60 * 1000, 300);

interface ElevationAnchor {
  latitude: number;
  longitude: number;
  altitudeM: number;
}

const CORRIDOR_ELEVATION_ANCHORS: ElevationAnchor[] = [
  ...DESTINATION_SEEDS.map((d) => ({
    latitude: d.latitude,
    longitude: d.longitude,
    altitudeM: d.altitudeM,
  })),
  { latitude: 33.78, longitude: 73.24, altitudeM: 1220 }, // Tret / Murree Expressway climb
  { latitude: 33.855, longitude: 73.33, altitudeM: 1850 }, // Ghora Gali steep climb
  { latitude: 34.1688, longitude: 73.2215, altitudeM: 1256 }, // Abbottabad
  { latitude: 34.3313, longitude: 73.198, altitudeM: 1088 }, // Mansehra
  { latitude: 34.5494, longitude: 73.3536, altitudeM: 992 }, // Balakot
  { latitude: 34.62, longitude: 73.44, altitudeM: 1620 }, // Kawai / Shogran approach
  { latitude: 34.685, longitude: 73.485, altitudeM: 2040 }, // Jared / Kaghan gorge climb
  { latitude: 34.9265, longitude: 72.8749, altitudeM: 650 }, // Besham
  { latitude: 35.4206, longitude: 74.0964, altitudeM: 1265 }, // Chilas
  { latitude: 35.6761, longitude: 74.6186, altitudeM: 1380 }, // Jaglot
  { latitude: 32.7798, longitude: 72.7076, altitudeM: 640 }, // Salt Range Kallar Kahar
  { latitude: 32.4563, longitude: 72.9056, altitudeM: 195 }, // Bhera
  { latitude: 31.9035, longitude: 73.4955, altitudeM: 205 }, // Sukheki
  { latitude: 30.6682, longitude: 73.1114, altitudeM: 172 }, // Sahiwal
  { latitude: 27.6933, longitude: 68.8942, altitudeM: 67 }, // Sukkur
  { latitude: 25.396, longitude: 68.3578, altitudeM: 28 }, // Hyderabad
];

function interpolateMockAltitude(latitude: number, longitude: number): number {
  let weightedSum = 0;
  let weightTotal = 0;

  for (const anchor of CORRIDOR_ELEVATION_ANCHORS) {
    const distKm = distanceKmBetweenPoints(latitude, longitude, anchor.latitude, anchor.longitude);
    if (distKm < 0.8) {
      return anchor.altitudeM;
    }
    const weight = 1 / Math.pow(distKm, 2.4);
    weightedSum += anchor.altitudeM * weight;
    weightTotal += weight;
  }

  const baseAlt = weightTotal > 0 ? weightedSum / weightTotal : 250;
  // Subtle smooth valley undulation in northern mountains (lat > 33.75)
  if (latitude > 33.75 && baseAlt > 800) {
    const ridgeWave = Math.sin(latitude * 48 + longitude * 32) * 85;
    return Math.round(Math.max(200, baseAlt + ridgeWave));
  }
  return Math.round(Math.max(5, baseAlt));
}

export class MockElevationAdapter implements ElevationAdapter {
  readonly providerName = "mock" as const;

  async getElevations(
    points: Array<{ latitude: number; longitude: number }>,
  ): Promise<ElevationResult> {
    const raw = points.map((p) => interpolateMockAltitude(p.latitude, p.longitude));
    // Light 3-point smoothing pass so terrain doesn't create unrealistic 1-step spikes
    const smoothed = raw.map((val, idx) => {
      if (idx === 0 || idx === raw.length - 1) {
        return val;
      }
      return Math.round((raw[idx - 1] + val * 2 + raw[idx + 1]) / 4);
    });

    return {
      elevationsM: smoothed,
      provider: "mock",
      isApproximate: false,
    };
  }
}

export class OpenMeteoElevationAdapter implements ElevationAdapter {
  readonly providerName = "open-meteo" as const;
  private readonly fallback = new MockElevationAdapter();

  async getElevations(
    points: Array<{ latitude: number; longitude: number }>,
  ): Promise<ElevationResult> {
    if (points.length === 0) {
      return { elevationsM: [], provider: "open-meteo", isApproximate: false };
    }

    // Downsample if huge and interpolate back to avoid hammering Open-Meteo URL limits
    const step = Math.max(1, Math.ceil(points.length / 80));
    const sampledIndices: number[] = [];
    for (let i = 0; i < points.length; i += step) {
      sampledIndices.push(i);
    }
    if (sampledIndices[sampledIndices.length - 1] !== points.length - 1) {
      sampledIndices.push(points.length - 1);
    }

    const sampledPoints = sampledIndices.map((idx) => points[idx]);
    const cacheKey = sampledPoints
      .map((p) => `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`)
      .join(";");

    const cached = elevationCache.get(cacheKey);
    if (cached && cached.length === points.length) {
      return { elevationsM: cached, provider: "open-meteo", isApproximate: false };
    }

    try {
      const lats = sampledPoints.map((p) => p.latitude.toFixed(4)).join(",");
      const lngs = sampledPoints.map((p) => p.longitude.toFixed(4)).join(",");
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lngs}`;

      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) {
        throw new Error(`Open-Meteo elevation HTTP ${res.status}`);
      }
      const json = (await res.json()) as { elevation?: number[] };
      const sampledElevs = json.elevation;
      if (!Array.isArray(sampledElevs) || sampledElevs.length !== sampledPoints.length) {
        throw new Error("Invalid Open-Meteo elevation payload");
      }

      // Linearly interpolate back to full point list
      const elevationsM = new Array<number>(points.length).fill(0);
      for (let s = 0; s < sampledIndices.length - 1; s++) {
        const idxA = sampledIndices[s];
        const idxB = sampledIndices[s + 1];
        const altA = sampledElevs[s];
        const altB = sampledElevs[s + 1];
        const span = Math.max(1, idxB - idxA);
        for (let idx = idxA; idx <= idxB; idx++) {
          const t = (idx - idxA) / span;
          elevationsM[idx] = Math.round(altA + (altB - altA) * t);
        }
      }

      elevationCache.set(cacheKey, elevationsM);
      return {
        elevationsM,
        provider: "open-meteo",
        isApproximate: false,
      };
    } catch {
      const fallbackResult = await this.fallback.getElevations(points);
      return {
        ...fallbackResult,
        isApproximate: true,
      };
    }
  }
}

export function getElevationAdapter(): ElevationAdapter {
  const env = getEnv();
  if (env.ELEVATION_PROVIDER === "open-meteo") {
    return new OpenMeteoElevationAdapter();
  }
  return new MockElevationAdapter();
}

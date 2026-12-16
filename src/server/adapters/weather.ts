import { MemoryTtlCache } from "@/lib/cache";
import { getEnv } from "@/lib/env";

export interface WeatherSnapshot {
  temperatureC: number;
  windKph: number;
  source: "mock" | "open-meteo";
}

export interface RouteWeatherResult {
  start: WeatherSnapshot;
  middle: WeatherSnapshot;
  end: WeatherSnapshot;
  isApproximate: boolean;
  provider: "mock" | "open-meteo";
}

export interface RouteWeatherInput {
  start: { latitude: number; longitude: number; altitudeM?: number };
  middle: { latitude: number; longitude: number; altitudeM?: number };
  end: { latitude: number; longitude: number; altitudeM?: number };
  departureAt: string;
}

export interface WeatherAdapter {
  readonly providerName: "mock" | "open-meteo";
  ping(): Promise<{ ok: boolean; provider: string }>;
  getRouteWeather(input: RouteWeatherInput): Promise<RouteWeatherResult>;
}

const weatherCache = new MemoryTtlCache<RouteWeatherResult>(20 * 60 * 1000, 200);

// Average daytime ambient temperatures (C) at plains/valley base altitudes by month (Jan=0..Dec=11)
const MONTHLY_PLAINS_TEMP_C = [13, 16, 22, 28, 34, 38, 35, 33, 31, 26, 20, 15] as const;
const MONTHLY_COASTAL_TEMP_C = [21, 23, 27, 30, 32, 33, 31, 30, 30, 29, 26, 22] as const;
const MONTHLY_NORTHERN_VALLEY_TEMP_C = [2, 4, 9, 15, 20, 24, 26, 25, 21, 15, 9, 4] as const;

export function estimateMonthlyTempC(params: {
  latitude: number;
  longitude: number;
  altitudeM?: number;
  departureAt: string;
}): number {
  const monthIdxRaw = Number.parseInt(params.departureAt.slice(5, 7), 10) - 1;
  const monthIdx =
    Number.isFinite(monthIdxRaw) && monthIdxRaw >= 0 && monthIdxRaw < 12 ? monthIdxRaw : 3;

  // Coastal Sindh / Balochistan
  if (params.latitude < 26.2) {
    return MONTHLY_COASTAL_TEMP_C[monthIdx];
  }

  // Far northern valleys (Gilgit, Hunza, Skardu, Chitral, Naran)
  if (params.latitude > 34.4) {
    const valleyBaseTemp = MONTHLY_NORTHERN_VALLEY_TEMP_C[monthIdx];
    const alt = params.altitudeM ?? 1600;
    const altOffset = ((alt - 1500) / 1000) * 6.2;
    return Math.round(valleyBaseTemp - altOffset);
  }

  // Plains + lower hills (Islamabad, Murree, Lahore, Peshawar)
  const baseTemp = MONTHLY_PLAINS_TEMP_C[monthIdx];
  const alt = params.altitudeM ?? 300;
  const altOffset = (Math.max(0, alt - 350) / 1000) * 6.5;
  return Math.round(baseTemp - altOffset);
}

export class MockWeatherAdapter implements WeatherAdapter {
  readonly providerName = "mock" as const;

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }

  async getRouteWeather(input: RouteWeatherInput): Promise<RouteWeatherResult> {
    return {
      start: {
        temperatureC: estimateMonthlyTempC({
          ...input.start,
          departureAt: input.departureAt,
        }),
        windKph: 6,
        source: "mock",
      },
      middle: {
        temperatureC: estimateMonthlyTempC({
          ...input.middle,
          departureAt: input.departureAt,
        }),
        windKph: 8,
        source: "mock",
      },
      end: {
        temperatureC: estimateMonthlyTempC({
          ...input.end,
          departureAt: input.departureAt,
        }),
        windKph: 8,
        source: "mock",
      },
      isApproximate: false,
      provider: "mock",
    };
  }
}

async function fetchOpenMeteoPointTemp(
  lat: number,
  lng: number,
  departureDate: string,
  departureHour: number,
): Promise<WeatherSnapshot | null> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
    `&hourly=temperature_2m,wind_speed_10m&start_date=${departureDate}&end_date=${departureDate}&timezone=auto`;

  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) {
    return null;
  }
  const json = (await res.json()) as {
    hourly?: { temperature_2m?: number[]; wind_speed_10m?: number[] };
  };
  const temps = json.hourly?.temperature_2m;
  const winds = json.hourly?.wind_speed_10m;
  if (!temps?.length) {
    return null;
  }
  const idx = Math.min(temps.length - 1, Math.max(0, departureHour));
  return {
    temperatureC: Math.round(temps[idx] ?? temps[0]),
    windKph: Math.round(winds?.[idx] ?? winds?.[0] ?? 8),
    source: "open-meteo",
  };
}

export class OpenMeteoWeatherAdapter implements WeatherAdapter {
  readonly providerName = "open-meteo" as const;
  private readonly fallback = new MockWeatherAdapter();

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }

  async getRouteWeather(input: RouteWeatherInput): Promise<RouteWeatherResult> {
    const departureDate = input.departureAt.slice(0, 10);
    const departureHour = Number.parseInt(input.departureAt.slice(11, 13), 10) || 8;
    const cacheKey = `${input.start.latitude.toFixed(2)},${input.start.longitude.toFixed(2)}:${input.end.latitude.toFixed(2)},${input.end.longitude.toFixed(2)}:${departureDate}:${departureHour}`;

    const cached = weatherCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const [startSnap, midSnap, endSnap] = await Promise.all([
        fetchOpenMeteoPointTemp(
          input.start.latitude,
          input.start.longitude,
          departureDate,
          departureHour,
        ),
        fetchOpenMeteoPointTemp(
          input.middle.latitude,
          input.middle.longitude,
          departureDate,
          Math.min(23, departureHour + 2),
        ),
        fetchOpenMeteoPointTemp(
          input.end.latitude,
          input.end.longitude,
          departureDate,
          Math.min(23, departureHour + 4),
        ),
      ]);

      if (!startSnap || !midSnap || !endSnap) {
        throw new Error("Forecast outside Open-Meteo range or unavailable");
      }

      const result: RouteWeatherResult = {
        start: startSnap,
        middle: midSnap,
        end: endSnap,
        isApproximate: false,
        provider: "open-meteo",
      };
      weatherCache.set(cacheKey, result);
      return result;
    } catch {
      const fallbackResult = await this.fallback.getRouteWeather(input);
      return {
        ...fallbackResult,
        isApproximate: true,
      };
    }
  }
}

export function getWeatherAdapter(): WeatherAdapter {
  const env = getEnv();
  if (env.WEATHER_PROVIDER === "open-meteo") {
    return new OpenMeteoWeatherAdapter();
  }
  return new MockWeatherAdapter();
}

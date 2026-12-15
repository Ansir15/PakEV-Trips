export interface WeatherSnapshot {
  temperatureC: number;
  windKph: number;
  source: "mock" | "open-meteo";
}

export interface WeatherAdapter {
  readonly providerName: "mock" | "open-meteo";
  ping(): Promise<{ ok: boolean; provider: string }>;
}

/**
 * Offline mock weather adapter. Live Open-Meteo integration arrives in later phases.
 */
export class MockWeatherAdapter implements WeatherAdapter {
  readonly providerName = "mock" as const;

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }
}

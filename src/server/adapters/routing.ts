export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface RouteSummary {
  distanceKm: number;
  durationMinutes: number;
  provider: "mock" | "osrm" | "ors";
}

export interface RoutingAdapter {
  readonly providerName: "mock" | "osrm" | "ors";
  ping(): Promise<{ ok: boolean; provider: string }>;
}

/**
 * Offline mock routing adapter. Full road-route calculations arrive in Phase 2.
 */
export class MockRoutingAdapter implements RoutingAdapter {
  readonly providerName = "mock" as const;

  async ping(): Promise<{ ok: boolean; provider: string }> {
    return { ok: true, provider: this.providerName };
  }
}

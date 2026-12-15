import { CHARGING_STATION_SEEDS, type ChargingStationSeed } from "@/db/seed-data";

export interface ExternalChargerSourceAdapter {
  readonly sourceName: "mock" | "open-charge-map";
  fetchPakistanStations(): Promise<ChargingStationSeed[]>;
}

export class MockExternalChargerSourceAdapter implements ExternalChargerSourceAdapter {
  readonly sourceName = "mock" as const;

  async fetchPakistanStations(): Promise<ChargingStationSeed[]> {
    return CHARGING_STATION_SEEDS;
  }
}

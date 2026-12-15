import { describe, expect, it } from "vitest";
import {
  CHARGING_STATION_SEEDS,
  DESTINATION_SEEDS,
  VEHICLE_SEEDS,
  chargingStationSeedSchema,
  destinationSeedSchema,
  vehicleSeedSchema,
} from "@/db/seed-data";
import { MockCatalogAdapter } from "@/server/adapters/catalog";

describe("Pakistan EV seed data", () => {
  it("validates every vehicle seed record with Zod", () => {
    expect(VEHICLE_SEEDS.length).toBeGreaterThanOrEqual(10);
    const ids = new Set<string>();

    for (const vehicle of VEHICLE_SEEDS) {
      const parsed = vehicleSeedSchema.parse(vehicle);
      expect(parsed.realWorldRangeKm).toBeLessThanOrEqual(parsed.brochureRangeKm);
      expect(parsed.usableBatteryKwh).toBeLessThanOrEqual(parsed.batteryCapacityKwh);
      expect(ids.has(parsed.id)).toBe(false);
      ids.add(parsed.id);
    }

    const categories = new Set(VEHICLE_SEEDS.map((v) => v.category));
    expect(categories.has("car")).toBe(true);
    expect(categories.has("suv")).toBe(true);
    expect(categories.has("motorbike")).toBe(true);
    expect(categories.has("rickshaw")).toBe(true);
  });

  it("validates every charging station seed record with Zod", () => {
    expect(CHARGING_STATION_SEEDS.length).toBeGreaterThanOrEqual(15);
    const ids = new Set<string>();

    for (const station of CHARGING_STATION_SEEDS) {
      const parsed = chargingStationSeedSchema.parse(station);
      expect(ids.has(parsed.id)).toBe(false);
      ids.add(parsed.id);
    }
  });

  it("validates every destination seed record with Zod", () => {
    expect(DESTINATION_SEEDS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set<string>();

    for (const destination of DESTINATION_SEEDS) {
      const parsed = destinationSeedSchema.parse(destination);
      expect(ids.has(parsed.id)).toBe(false);
      ids.add(parsed.id);
    }
  });

  it("serves seed records cleanly through MockCatalogAdapter", async () => {
    const adapter = new MockCatalogAdapter();
    const [vehicles, stations, destinations] = await Promise.all([
      adapter.listVehicles(),
      adapter.listChargingStations(),
      adapter.listDestinations(),
    ]);

    expect(vehicles).toHaveLength(VEHICLE_SEEDS.length);
    expect(stations).toHaveLength(CHARGING_STATION_SEEDS.length);
    expect(destinations).toHaveLength(DESTINATION_SEEDS.length);
  });
});

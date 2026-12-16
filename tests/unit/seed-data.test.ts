import { describe, expect, it } from "vitest";
import {
  CHARGING_STATION_SEEDS,
  DESTINATION_SEEDS,
  EV_BRAND_SEEDS,
  EV_MODEL_SEEDS,
  EV_VARIANT_SEEDS,
  HOTEL_SEEDS,
  ROAD_STATUS_SEEDS,
  chargingStationSeedSchema,
  destinationSeedSchema,
  evBrandSeedSchema,
  evModelSeedSchema,
  evVariantSeedSchema,
  hotelSeedSchema,
  roadStatusSeedSchema,
} from "@/db/seed-data";
import { MockCatalogAdapter } from "@/server/adapters/catalog";

describe("Pakistan EV seed data", () => {
  it("contains 25+ validated EV variants with referential integrity", () => {
    expect(EV_BRAND_SEEDS.length).toBeGreaterThanOrEqual(10);
    expect(EV_MODEL_SEEDS.length).toBeGreaterThanOrEqual(18);
    expect(EV_VARIANT_SEEDS.length).toBeGreaterThanOrEqual(25);

    const brandIds = new Set(EV_BRAND_SEEDS.map((b) => evBrandSeedSchema.parse(b).id));
    const modelIds = new Set<string>();

    for (const model of EV_MODEL_SEEDS) {
      const parsed = evModelSeedSchema.parse(model);
      expect(brandIds.has(parsed.brandId)).toBe(true);
      expect(modelIds.has(parsed.id)).toBe(false);
      modelIds.add(parsed.id);
    }

    const variantIds = new Set<string>();
    const vehicleTypes = new Set<string>();

    for (const variant of EV_VARIANT_SEEDS) {
      const parsed = evVariantSeedSchema.parse(variant);
      expect(modelIds.has(parsed.modelId)).toBe(true);
      expect(parsed.realWorldRangeKm).toBeLessThanOrEqual(parsed.officialRangeKm);
      expect(variantIds.has(parsed.id)).toBe(false);
      variantIds.add(parsed.id);
      vehicleTypes.add(parsed.vehicleType);
    }

    expect(vehicleTypes.has("car")).toBe(true);
    expect(vehicleTypes.has("bike")).toBe(true);
    expect(vehicleTypes.has("rickshaw")).toBe(true);
    expect(vehicleTypes.has("van")).toBe(true);
  });

  it("contains 20 sample charging stations along M-1, M-2, N-5, and KKH flagged source=sample", () => {
    expect(CHARGING_STATION_SEEDS).toHaveLength(20);

    const stationIds = new Set<string>();
    const corridors = new Set<string>();

    for (const station of CHARGING_STATION_SEEDS) {
      const parsed = chargingStationSeedSchema.parse(station);
      expect(parsed.source).toBe("sample");
      expect(stationIds.has(parsed.id)).toBe(false);
      stationIds.add(parsed.id);
      corridors.add(parsed.corridor);
    }

    expect(corridors.has("M-1 Motorway")).toBe(true);
    expect(corridors.has("M-2 Motorway")).toBe(true);
    expect(corridors.has("N-5 Highway")).toBe(true);
    expect(corridors.has("KKH")).toBe(true);
  });

  it("contains 15+ Pakistani destinations plus hotels and road statuses", () => {
    expect(DESTINATION_SEEDS.length).toBeGreaterThanOrEqual(15);

    const destIds = new Set<string>();
    for (const destination of DESTINATION_SEEDS) {
      const parsed = destinationSeedSchema.parse(destination);
      expect(destIds.has(parsed.id)).toBe(false);
      destIds.add(parsed.id);
    }

    for (const requiredId of [
      "murree",
      "nathia-gali",
      "naran",
      "kaghan",
      "babusar",
      "swat-mingora",
      "kalam",
      "hunza",
      "skardu",
      "fairy-meadows",
      "gilgit",
      "chitral",
      "lahore",
      "islamabad",
      "karachi",
      "multan",
      "quetta",
      "gwadar",
    ]) {
      expect(destIds.has(requiredId)).toBe(true);
    }

    const hotelIds = new Set<string>();
    for (const hotel of HOTEL_SEEDS) {
      const parsed = hotelSeedSchema.parse(hotel);
      expect(hotelIds.has(parsed.id)).toBe(false);
      hotelIds.add(parsed.id);
    }

    const roadIds = new Set<string>();
    for (const road of ROAD_STATUS_SEEDS) {
      const parsed = roadStatusSeedSchema.parse(road);
      expect(roadIds.has(parsed.id)).toBe(false);
      roadIds.add(parsed.id);
    }
  });

  it("serves joined vehicles and all catalog collections via MockCatalogAdapter", async () => {
    const adapter = new MockCatalogAdapter();
    const [vehicles, stations, destinations, hotels, roadStatuses] = await Promise.all([
      adapter.listVehicles(),
      adapter.listChargingStations(),
      adapter.listDestinations(),
      adapter.listHotels(),
      adapter.listRoadStatuses(),
    ]);

    expect(vehicles).toHaveLength(EV_VARIANT_SEEDS.length);
    expect(vehicles[0]?.make).toBeTruthy();
    expect(vehicles[0]?.model).toBeTruthy();
    expect(stations).toHaveLength(CHARGING_STATION_SEEDS.length);
    expect(destinations).toHaveLength(DESTINATION_SEEDS.length);
    expect(hotels).toHaveLength(HOTEL_SEEDS.length);
    expect(roadStatuses).toHaveLength(ROAD_STATUS_SEEDS.length);

    const murree = await adapter.getDestinationBySlug("murree");
    expect(murree?.name).toBe("Murree");
    expect(murree?.altitudeM).toBe(2291);
    expect(await adapter.getDestinationBySlug("does-not-exist")).toBeNull();
  });
});

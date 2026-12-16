import { describe, expect, it } from "vitest";
import { CHARGING_STATION_SEEDS, DESTINATION_SEEDS } from "@/db/seed-data";
import {
  distanceKmBetweenPoints,
  isStationUsable,
  summarizeDestinationsWithChargers,
} from "@/features/chargers/queries";

describe("Charger & destination summary helpers", () => {
  it("calculates approximate straight-line distance between Lahore and Islamabad", () => {
    const lahore = DESTINATION_SEEDS.find((d) => d.id === "lahore");
    const islamabad = DESTINATION_SEEDS.find((d) => d.id === "islamabad");
    expect(lahore).toBeDefined();
    expect(islamabad).toBeDefined();

    const km = distanceKmBetweenPoints(
      lahore!.latitude,
      lahore!.longitude,
      islamabad!.latitude,
      islamabad!.longitude,
    );

    expect(km).toBeGreaterThan(240);
    expect(km).toBeLessThan(310);
  });

  it("identifies operational and limited chargers as usable", () => {
    expect(isStationUsable("operational")).toBe(true);
    expect(isStationUsable("limited")).toBe(true);
    expect(isStationUsable("planned")).toBe(false);
    expect(isStationUsable("offline")).toBe(false);
  });

  it("summarizes nearby usable chargers for each Pakistan destination", () => {
    const destinations = DESTINATION_SEEDS.map((d) => ({ ...d }));
    const stations = CHARGING_STATION_SEEDS.map((s) => ({
      ...s,
      lastVerifiedAt: s.lastVerifiedAt.toISOString(),
    }));

    const summaries = summarizeDestinationsWithChargers(destinations, stations);
    const lahore = summaries.find((d) => d.id === "lahore");
    const naran = summaries.find((d) => d.id === "naran");

    expect(lahore?.nearbyChargerCount).toBeGreaterThanOrEqual(2);
    expect(lahore?.hasFastChargerNearby).toBe(true);
    expect(naran?.nearbyChargerCount).toBe(0);
  });
});

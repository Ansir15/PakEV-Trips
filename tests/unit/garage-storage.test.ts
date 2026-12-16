import { describe, expect, it } from "vitest";
import {
  addGarageVehicleToList,
  removeGarageVehicleFromList,
  setDefaultGarageVehicleInList,
  updateGarageVehicleInList,
} from "@/features/garage/storage";
import { MockGeocodingAdapter } from "@/server/adapters/geocoding";

describe("Garage list helpers and MockGeocodingAdapter", () => {
  it("adds, updates, sets default, and removes vehicles cleanly", () => {
    let list = addGarageVehicleToList([], {
      nickname: "Family Atto 3",
      batteryHealthPercent: 98,
      isDefault: false,
      source: "catalog",
      variantId: "byd-atto-3-extended",
    });

    expect(list).toHaveLength(1);
    expect(list[0]?.isDefault).toBe(true);

    list = addGarageVehicleToList(list, {
      nickname: "City Bike",
      batteryHealthPercent: 92,
      isDefault: false,
      source: "catalog",
      variantId: "jolta-je70l-ebike",
    });

    expect(list).toHaveLength(2);
    expect(list[1]?.isDefault).toBe(false);

    list = setDefaultGarageVehicleInList(list, list[1]!.id);
    expect(list[0]?.isDefault).toBe(false);
    expect(list[1]?.isDefault).toBe(true);

    list = updateGarageVehicleInList(list, list[1]!.id, {
      nickname: "Daily Bike",
      batteryHealthPercent: 90,
    });
    expect(list[1]?.nickname).toBe("Daily Bike");
    expect(list[1]?.batteryHealthPercent).toBe(90);

    list = removeGarageVehicleFromList(list, list[1]!.id);
    expect(list).toHaveLength(1);
    expect(list[0]?.isDefault).toBe(true);
  });

  it("returns Pakistan places from MockGeocodingAdapter", async () => {
    const geocoder = new MockGeocodingAdapter();
    const results = await geocoder.searchPlaces("Lahore");
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.name.includes("Lahore"))).toBe(true);
  });
});

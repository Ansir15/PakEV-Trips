import { describe, expect, it } from "vitest";
import { garageVehicleSchema, manualVehicleSchema } from "@/features/garage/schemas";
import { createDefaultTripInput, tripInputSchema } from "@/features/trip-planner/schemas";
import {
  decodeTripStateFromQuery,
  encodeTripStateToQuery,
} from "@/features/trip-planner/url-state";

describe("Trip planner Zod schemas and URL state encoding", () => {
  it("validates default trip input cleanly", () => {
    const defaults = createDefaultTripInput();
    const parsed = tripInputSchema.safeParse(defaults);
    expect(parsed.success).toBe(true);
  });

  it("rejects trips where start and destination are the same place", () => {
    const samePlace = createDefaultTripInput({
      start: { name: "Lahore", latitude: 31.5204, longitude: 74.3587, slug: "lahore" },
      destination: { name: "Lahore", latitude: 31.5204, longitude: 74.3587, slug: "lahore" },
    });
    const parsed = tripInputSchema.safeParse(samePlace);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.message.includes("cannot be the same place"))).toBe(
        true,
      );
    }
  });

  it("rejects current charge equal to or lower than minimum arrival charge", () => {
    const invalidCharge = createDefaultTripInput({
      currentChargePercent: 10,
      minArrivalPercent: 10,
    });
    const parsed = tripInputSchema.safeParse(invalidCharge);
    expect(parsed.success).toBe(false);
  });

  it("round-trips catalog vehicle, waypoints, and relative house options through URL query", () => {
    const original = createDefaultTripInput({
      variantId: "byd-seal-performance",
      currentChargePercent: 92,
      batteryHealthPercent: 94,
      minArrivalPercent: 15,
      start: { name: "Lahore", latitude: 31.5204, longitude: 74.3587, slug: "lahore" },
      destination: { name: "Naran", latitude: 34.9093, longitude: 73.6507, slug: "naran" },
      waypoints: [
        { name: "Islamabad", latitude: 33.6844, longitude: 73.0479, slug: "islamabad" },
        { name: "Mansehra", latitude: 34.3313, longitude: 73.198 },
      ],
      isRelativeHouse: true,
      relativeHouseCharging: {
        chargingType: "socket_220v",
        socketAmps: 16,
        loadSheddingHours: 4,
      },
      speedStyle: "relaxed",
      acMode: "on",
      passengers: 4,
      luggage: "heavy",
      roofRack: true,
      connectors: ["CCS2", "GB/T"],
      carriesPortableCable: true,
      maxStopMinutes: 45,
    });

    const query = encodeTripStateToQuery(original);
    const decoded = decodeTripStateFromQuery(query);

    expect(decoded.isValid).toBe(true);
    expect(decoded.hasParams).toBe(true);
    expect(decoded.data.variantId).toBe("byd-seal-performance");
    expect(decoded.data.currentChargePercent).toBe(92);
    expect(decoded.data.batteryHealthPercent).toBe(94);
    expect(decoded.data.waypoints).toHaveLength(2);
    expect(decoded.data.isRelativeHouse).toBe(true);
    expect(decoded.data.relativeHouseCharging.socketAmps).toBe(16);
    expect(decoded.data.relativeHouseCharging.loadSheddingHours).toBe(4);
    expect(decoded.data.roofRack).toBe(true);
    expect(decoded.data.connectors).toEqual(["CCS2", "GB/T"]);
    expect(decoded.data.maxStopMinutes).toBe(45);
  });

  it("round-trips manual vehicle entry through URL query", () => {
    const manual = createDefaultTripInput({
      vehicleMode: "manual",
      variantId: undefined,
      manualVehicle: {
        name: "Nissan Leaf 40",
        vehicleType: "car",
        batteryKwhUsable: 36,
        officialRangeKm: 270,
        weightKg: 1580,
      },
    });

    const query = encodeTripStateToQuery(manual);
    const decoded = decodeTripStateFromQuery(query);

    expect(decoded.isValid).toBe(true);
    expect(decoded.data.vehicleMode).toBe("manual");
    expect(decoded.data.manualVehicle?.name).toBe("Nissan Leaf 40");
    expect(decoded.data.manualVehicle?.batteryKwhUsable).toBe(36);
  });

  it("safely flags invalid query strings without throwing", () => {
    const decoded = decodeTripStateFromQuery(
      "?soc=999&from=Lahore&flat=31.5&flng=74.3&to=Lahore&tlat=31.5&tlng=74.3",
    );
    expect(decoded.hasParams).toBe(true);
    expect(decoded.isValid).toBe(false);
    expect(decoded.errors.length).toBeGreaterThan(0);
  });

  it("validates manualVehicleSchema and garageVehicleSchema bounds", () => {
    expect(
      manualVehicleSchema.safeParse({
        name: "Leaf",
        vehicleType: "car",
        batteryKwhUsable: 40,
        officialRangeKm: 270,
        weightKg: 1550,
      }).success,
    ).toBe(true);

    expect(
      manualVehicleSchema.safeParse({
        name: "X",
        vehicleType: "car",
        batteryKwhUsable: 0,
        officialRangeKm: 2,
        weightKg: 10,
      }).success,
    ).toBe(false);

    expect(
      garageVehicleSchema.safeParse({
        id: "g-1",
        nickname: "Family Atto",
        batteryHealthPercent: 95,
        isDefault: true,
        source: "catalog",
        variantId: "byd-atto-3-extended",
        createdAt: new Date().toISOString(),
      }).success,
    ).toBe(true);
  });
});

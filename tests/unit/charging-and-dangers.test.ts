import { describe, expect, it } from "vitest";
import { MockCatalogAdapter } from "@/server/adapters/catalog";
import { calculateRelativeHouseCharging, planChargingStops } from "@/lib/range/charging";
import { computePointOfNoReturn, detectDangerZones } from "@/lib/range/dangers";
import { buildPlanB } from "@/lib/range/plan-b";
import type { RangeSimulationResult } from "@/lib/range/types";

describe("Charging Planner, Relative House Calculator, Dangers & Plan B", () => {
  it("calculates relative's house charging power V x A x 0.9 minus load shedding", () => {
    const lowShed = calculateRelativeHouseCharging({
      chargingType: "socket_220v",
      socketAmps: 16,
      loadSheddingHours: 2,
      usableBatteryKwh: 57.5,
      arrivalSocPercent: 30,
      vehicleMaxAcKw: 7.4,
    });

    const heavyShed = calculateRelativeHouseCharging({
      chargingType: "socket_220v",
      socketAmps: 16,
      loadSheddingHours: 12,
      usableBatteryKwh: 57.5,
      arrivalSocPercent: 30,
      vehicleMaxAcKw: 7.4,
    });

    const none = calculateRelativeHouseCharging({
      chargingType: "none",
      socketAmps: 16,
      loadSheddingHours: 2,
      usableBatteryKwh: 57.5,
      arrivalSocPercent: 30,
      vehicleMaxAcKw: 7.4,
    });

    expect(lowShed.powerKw).toBeCloseTo(3.17, 1);
    expect(lowShed.kwhGainedOvernight).toBeGreaterThan(heavyShed.kwhGainedOvernight);
    expect(heavyShed.hoursTo80Percent).toBeGreaterThan(lowShed.hoursTo80Percent ?? 0);
    expect(none.kwhGainedOvernight).toBe(0);
    expect(none.hoursTo80Percent).toBeNull();
  });

  it("detects long gaps, steep climbs, cold weather, high altitude, and road conflicts", async () => {
    const catalog = new MockCatalogAdapter();
    const [roadStatuses, hotels, destinations, stations] = await Promise.all([
      catalog.listRoadStatuses(),
      catalog.listHotels(),
      catalog.listDestinations(),
      catalog.listChargingStations(),
    ]);

    const fakeSim: RangeSimulationResult = {
      usableBatteryKwh: 45,
      startBatteryKwh: 40,
      totalDistanceKm: 220,
      totalDriveMinutes: 240,
      totalEnergyKwh: 52,
      averageWhPerKm: 236,
      realRangeKm: 190,
      finalSocPercent: -26,
      elevationGainM: 2200,
      elevationLossM: 300,
      segments: [
        {
          index: 0,
          startDistanceKm: 0,
          endDistanceKm: 5,
          distanceKm: 5,
          latitude: 34.8,
          longitude: 73.5,
          elevationM: 1200,
          gradientPercent: 7.5,
          speedKph: 60,
          temperatureC: -3,
          roadClass: "mixed",
          whPerKm: 280,
          energyKwh: 1.4,
          cumulativeKwh: 1.4,
          socPercent: 85,
          usableRemainingKwh: 38.6,
        },
        {
          index: 1,
          startDistanceKm: 5,
          endDistanceKm: 220,
          distanceKm: 215,
          latitude: 35.14,
          longitude: 74.04,
          elevationM: 2900,
          gradientPercent: 2.1,
          speedKph: 60,
          temperatureC: -6,
          roadClass: "mixed",
          whPerKm: 235,
          energyKwh: 50.6,
          cumulativeKwh: 52,
          socPercent: -26,
          usableRemainingKwh: -12,
        },
      ],
    };

    const warnings = detectDangerZones({
      simulation: fakeSim,
      projectedStations: [],
      routeCorridors: ["Kaghan / Babusar"],
      roadStatuses,
      routeTextHaystack: "Islamabad Naran Babusar",
    });

    const kinds = new Set(warnings.map((w) => w.kind));
    expect(kinds.has("gap")).toBe(true);
    expect(kinds.has("steep_climb")).toBe(true);
    expect(kinds.has("cold")).toBe(true);
    expect(kinds.has("high_altitude")).toBe(true);
    expect(kinds.has("road_status")).toBe(true);

    const pnr = computePointOfNoReturn({
      simulation: fakeSim,
      projectedStations: [],
      startCoordinates: { latitude: 34.33, longitude: 73.2, name: "Mansehra" },
    });
    expect(pnr.message).toContain("Mansehra");

    const planB = buildPlanB({
      simulation: fakeSim,
      warnings,
      stops: [],
      projectedStations: [],
      allStations: stations,
      hotels,
      destinations,
      carriesPortableCable: true,
    });
    expect(planB.items.length).toBeGreaterThan(0);
    expect(planB.emergencyContacts.length).toBeGreaterThan(0);
  });

  it("reports cannot_reach safely when a trip exceeds range and no stops exist", () => {
    const sim: RangeSimulationResult = {
      usableBatteryKwh: 30,
      startBatteryKwh: 27,
      totalDistanceKm: 320,
      totalDriveMinutes: 240,
      totalEnergyKwh: 52,
      averageWhPerKm: 162,
      realRangeKm: 185,
      finalSocPercent: -83,
      elevationGainM: 100,
      elevationLossM: 50,
      segments: [
        {
          index: 0,
          startDistanceKm: 0,
          endDistanceKm: 320,
          distanceKm: 320,
          latitude: 27.5,
          longitude: 65.0,
          elevationM: 100,
          gradientPercent: 0,
          speedKph: 80,
          temperatureC: 30,
          roadClass: "mixed",
          whPerKm: 162,
          energyKwh: 52,
          cumulativeKwh: 52,
          socPercent: -83,
          usableRemainingKwh: -25,
        },
      ],
    };

    const result = planChargingStops({
      simulation: sim,
      projectedStations: [],
      startChargePercent: 90,
      minArrivalPercent: 10,
      maxStopMinutes: 30,
    });

    expect(result.outcome).toBe("cannot_reach");
    expect(result.verdict).toBe("red");
    expect(result.blockedReason).toBeTruthy();
  });
});

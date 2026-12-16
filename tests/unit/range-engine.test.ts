import { describe, expect, it } from "vitest";
import { EV_VARIANT_SEEDS, EV_BRAND_SEEDS, EV_MODEL_SEEDS } from "@/db/seed-data";
import { calculateSegmentConsumption, simulateRouteEnergy } from "@/lib/range/engine";
import type { RangeVehicleSpec, RouteSegmentInput } from "@/lib/range/types";
import { vehicleToRangeSpec } from "@/lib/range/vehicle-spec";

function seedToRangeSpec(variantId: string): RangeVehicleSpec {
  const row = EV_VARIANT_SEEDS.find((v) => v.id === variantId);
  if (!row) {
    throw new Error(`Missing variant seed: ${variantId}`);
  }
  const model = EV_MODEL_SEEDS.find((m) => m.id === row.modelId);
  const brand = EV_BRAND_SEEDS.find((b) => b.id === model?.brandId);

  return vehicleToRangeSpec({
    id: row.id,
    slug: row.slug,
    brandId: brand?.id ?? "brand",
    modelId: row.modelId,
    make: brand?.name ?? "EV",
    model: model?.name ?? "Model",
    variant: row.name,
    vehicleType: row.vehicleType,
    batteryKwhUsable: row.batteryKwhUsable,
    officialRangeKm: row.officialRangeKm,
    realWorldRangeKm: row.realWorldRangeKm,
    consumptionWhPerKm: row.consumptionWhPerKm,
    weightKg: row.weightKg,
    dragCoefficient: row.dragCoefficient,
    frontalAreaM2: row.frontalAreaM2,
    maxDcKw: row.maxDcKw,
    maxAcKw: row.maxAcKw,
    connectorTypes: row.connectorTypes,
    drivetrain: row.drivetrain,
    regenEfficiency: row.regenEfficiency,
    hasHeatPump: row.hasHeatPump,
    imageUrl: row.imageUrl,
    yearFrom: row.yearFrom,
    yearTo: row.yearTo,
    notes: row.notes,
  });
}

function makeFlatSegments(
  count: number,
  stepKm = 2,
  elevChangeM = 0,
  tempC = 20,
): RouteSegmentInput[] {
  return Array.from({ length: count }, (_, idx) => ({
    index: idx,
    distanceKm: stepKm,
    startDistanceKm: idx * stepKm,
    endDistanceKm: (idx + 1) * stepKm,
    latitude: 31.5 + idx * 0.01,
    longitude: 74.3,
    elevationM: 220 + idx * elevChangeM,
    elevationChangeM: elevChangeM,
    roadClass: "mixed",
    temperatureC: tempC,
    speedKphOverride: 90,
  }));
}

describe("Range Engine Physics & Calibration", () => {
  it("calibrates within 10% of consumption_wh_per_km at 90 km/h flat, 20 C, no AC, 100% health for 6+ EVs", () => {
    const vehicleIds = [
      "byd-atto-3-extended",
      "byd-dolphin-design",
      "byd-seal-dynamic",
      "kia-niro-ev-64",
      "changan-deepal-s07",
      "kia-ev6-gt-line",
      "jac-m3-ev-passenger",
    ];

    const flatSegment: RouteSegmentInput = {
      index: 0,
      distanceKm: 10,
      startDistanceKm: 0,
      endDistanceKm: 10,
      latitude: 31.5,
      longitude: 74.3,
      elevationM: 217,
      elevationChangeM: 0,
      roadClass: "mixed",
      temperatureC: 20,
      speedKphOverride: 90,
    };

    for (const id of vehicleIds) {
      const spec = seedToRangeSpec(id);
      const calc = calculateSegmentConsumption(flatSegment, spec, {
        startChargePercent: 100,
        batteryHealthPercent: 100,
        speedStyle: "normal",
        acMode: "off",
        passengers: 1,
        luggage: "light",
        roofRack: false,
      });

      const relativeDiff =
        Math.abs(calc.whPerKm - spec.consumptionWhPerKm) / spec.consumptionWhPerKm;
      expect(
        relativeDiff,
        `${id}: predicted ${calc.whPerKm.toFixed(1)} Wh/km vs spec ${spec.consumptionWhPerKm} Wh/km`,
      ).toBeLessThanOrEqual(0.1);
    }
  });

  it("uses more energy with more passengers, steeper elevation gain, and roof rack", () => {
    const spec = seedToRangeSpec("byd-atto-3-extended");
    const flatSegments = makeFlatSegments(20, 2, 0, 22);
    const climbSegments = makeFlatSegments(20, 2, 40, 22); // +800 m climb over 40 km

    const baseline = simulateRouteEnergy(flatSegments, spec, {
      startChargePercent: 90,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "off",
      passengers: 1,
      luggage: "light",
      roofRack: false,
    });

    const heavyPassengers = simulateRouteEnergy(flatSegments, spec, {
      startChargePercent: 90,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "off",
      passengers: 5,
      luggage: "heavy",
      roofRack: false,
    });

    const withRoofRack = simulateRouteEnergy(flatSegments, spec, {
      startChargePercent: 90,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "off",
      passengers: 1,
      luggage: "light",
      roofRack: true,
    });

    const climbing = simulateRouteEnergy(climbSegments, spec, {
      startChargePercent: 90,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "off",
      passengers: 1,
      luggage: "light",
      roofRack: false,
    });

    expect(heavyPassengers.totalEnergyKwh).toBeGreaterThan(baseline.totalEnergyKwh);
    expect(withRoofRack.totalEnergyKwh).toBeGreaterThan(baseline.totalEnergyKwh);
    expect(climbing.totalEnergyKwh).toBeGreaterThan(baseline.totalEnergyKwh);
  });

  it("reduces real range when battery health drops and recovers part of energy on downhills", () => {
    const spec = seedToRangeSpec("mg-zs-ev-long-range");
    const flatSegments = makeFlatSegments(15, 2, 0, 25);
    const downhillSegments = makeFlatSegments(15, 2, -60, 25);

    const healthy = simulateRouteEnergy(flatSegments, spec, {
      startChargePercent: 100,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "auto",
      passengers: 2,
      luggage: "normal",
      roofRack: false,
    });

    const degraded = simulateRouteEnergy(flatSegments, spec, {
      startChargePercent: 100,
      batteryHealthPercent: 75,
      speedStyle: "normal",
      acMode: "auto",
      passengers: 2,
      luggage: "normal",
      roofRack: false,
    });

    const downhill = simulateRouteEnergy(downhillSegments, spec, {
      startChargePercent: 80,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "auto",
      passengers: 2,
      luggage: "normal",
      roofRack: false,
    });

    expect(degraded.usableBatteryKwh).toBeLessThan(healthy.usableBatteryKwh);
    expect(degraded.realRangeKm).toBeLessThan(healthy.realRangeKm);
    expect(downhill.totalEnergyKwh).toBeLessThan(healthy.totalEnergyKwh);
  });

  it("increases energy draw in freezing cold weather and enforces motorway 120 km/h cap", () => {
    const spec = seedToRangeSpec("changan-lumin-28");
    const mildSegs = makeFlatSegments(10, 2, 0, 20);
    const coldSegs = makeFlatSegments(10, 2, 0, -5);

    const mild = simulateRouteEnergy(mildSegs, spec, {
      startChargePercent: 90,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "auto",
      passengers: 2,
      luggage: "normal",
      roofRack: false,
    });

    const cold = simulateRouteEnergy(coldSegs, spec, {
      startChargePercent: 90,
      batteryHealthPercent: 100,
      speedStyle: "normal",
      acMode: "auto",
      passengers: 2,
      luggage: "normal",
      roofRack: false,
    });

    expect(cold.totalEnergyKwh).toBeGreaterThan(mild.totalEnergyKwh);

    const fastMotorway = calculateSegmentConsumption(
      {
        index: 0,
        distanceKm: 5,
        startDistanceKm: 0,
        endDistanceKm: 5,
        latitude: 32.5,
        longitude: 72.9,
        elevationM: 220,
        elevationChangeM: 0,
        roadClass: "motorway",
        temperatureC: 25,
      },
      seedToRangeSpec("byd-atto-3-extended"),
      {
        startChargePercent: 90,
        batteryHealthPercent: 100,
        speedStyle: "fast",
        acMode: "auto",
        passengers: 2,
        luggage: "normal",
        roofRack: false,
      },
    );

    expect(fastMotorway.speedKph).toBeLessThanOrEqual(120);
  });
});

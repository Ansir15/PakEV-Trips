import { describe, expect, it } from "vitest";
import { evaluateTripPlan } from "@/features/trip-planner/engine/compute-trip-plan";
import { createDefaultTripInput } from "@/features/trip-planner/schemas";
import { vehicleToRangeSpec } from "@/lib/range/vehicle-spec";
import { MockCatalogAdapter } from "@/server/adapters/catalog";
import { MockElevationAdapter } from "@/server/adapters/elevation";
import { MockRoutingAdapter } from "@/server/adapters/routing";
import { MockWeatherAdapter } from "@/server/adapters/weather";

async function runMockGoldenTrip(overrides: Parameters<typeof createDefaultTripInput>[0]) {
  const input = createDefaultTripInput(overrides);
  const catalog = new MockCatalogAdapter();
  const routing = new MockRoutingAdapter();
  const elevationAdapter = new MockElevationAdapter();
  const weatherAdapter = new MockWeatherAdapter();

  const [vehicles, stations, destinations, hotels, roadStatuses] = await Promise.all([
    catalog.listVehicles(),
    catalog.listChargingStations(),
    catalog.listDestinations(),
    catalog.listHotels(),
    catalog.listRoadStatuses(),
  ]);

  const vehicle = vehicles.find((v) => v.id === input.variantId)!;
  const vehicleSpec = vehicleToRangeSpec(vehicle);
  const route = await routing.getRoute([
    { latitude: input.start.latitude, longitude: input.start.longitude },
    { latitude: input.destination.latitude, longitude: input.destination.longitude },
  ]);
  const elevation = await elevationAdapter.getElevations(route.points);
  const midIdx = Math.floor(route.points.length / 2);
  const weather = await weatherAdapter.getRouteWeather({
    start: { ...route.points[0], altitudeM: elevation.elevationsM[0] },
    middle: { ...route.points[midIdx], altitudeM: elevation.elevationsM[midIdx] },
    end: {
      ...route.points[route.points.length - 1],
      altitudeM: elevation.elevationsM[elevation.elevationsM.length - 1],
    },
    departureAt: input.departureAt,
  });

  return evaluateTripPlan({
    input,
    vehicleSpec,
    route,
    elevation,
    weather,
    stations,
    hotels,
    destinations,
    roadStatuses,
  });
}

describe("Golden Pakistan EV Routes (Offline Mock Providers)", () => {
  it("Lahore -> Islamabad needs 0-1 stops for a ~400 km EV", async () => {
    const plan = await runMockGoldenTrip({
      variantId: "kia-ev6-gt-line",
      currentChargePercent: 95,
      batteryHealthPercent: 100,
      minArrivalPercent: 10,
      start: { name: "Lahore", latitude: 31.5204, longitude: 74.3587, slug: "lahore" },
      destination: {
        name: "Islamabad",
        latitude: 33.6844,
        longitude: 73.0479,
        slug: "islamabad",
      },
      departureAt: "2026-04-15T08:00",
      speedStyle: "normal",
      connectors: ["CCS2", "Type 2"],
    });

    expect(plan.chargingPlan.verdict).toBe("green");
    expect(plan.chargingPlan.stops.length).toBeLessThanOrEqual(1);
    expect(plan.route.distanceKm).toBeGreaterThan(300);
    expect(plan.route.distanceKm).toBeLessThan(430);
  });

  it("Islamabad -> Naran plans realistic stops, climb warnings, and Plan B hotel", async () => {
    const plan = await runMockGoldenTrip({
      variantId: "byd-atto-3-extended",
      currentChargePercent: 90,
      batteryHealthPercent: 100,
      minArrivalPercent: 10,
      start: { name: "Islamabad", latitude: 33.6844, longitude: 73.0479, slug: "islamabad" },
      destination: { name: "Naran", latitude: 34.9093, longitude: 73.6507, slug: "naran" },
      departureAt: "2026-07-10T07:30",
      speedStyle: "normal",
      connectors: ["CCS2", "Type 2"],
      carriesPortableCable: true,
    });

    expect(plan.simulation.elevationGainM).toBeGreaterThan(1500);
    expect(plan.warnings.length).toBeGreaterThan(0);
    expect(plan.planB.items.length).toBeGreaterThan(0);
  });

  it("Islamabad -> Hunza with a small-battery car warns strongly", async () => {
    const plan = await runMockGoldenTrip({
      variantId: "changan-lumin-28",
      currentChargePercent: 85,
      batteryHealthPercent: 95,
      minArrivalPercent: 10,
      start: { name: "Islamabad", latitude: 33.6844, longitude: 73.0479, slug: "islamabad" },
      destination: {
        name: "Hunza (Karimabad)",
        latitude: 36.3167,
        longitude: 74.65,
        slug: "hunza",
      },
      departureAt: "2026-12-20T08:00",
      connectors: ["Type 2"],
      carriesPortableCable: false,
      maxStopMinutes: 30,
    });

    expect(plan.chargingPlan.verdict).toBe("red");
    expect(plan.chargingPlan.outcome).toBe("cannot_reach");
    expect(plan.warnings.some((w) => w.severity === "danger")).toBe(true);
    expect(plan.pointOfNoReturn).toBeTruthy();
  });
});

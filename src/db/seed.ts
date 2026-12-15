import { sql } from "drizzle-orm";
import { closeDb, getDb, getPool } from "./index";
import { chargingStations, destinations, vehicles } from "./schema";
import {
  toChargingStationInsertRows,
  toDestinationInsertRows,
  toVehicleInsertRows,
} from "./seed-data";

export async function seedDatabase(): Promise<{
  vehiclesCount: number;
  stationsCount: number;
  destinationsCount: number;
}> {
  const pool = getPool();
  await pool.query("CREATE EXTENSION IF NOT EXISTS postgis;");

  const db = getDb();

  const vehicleRows = toVehicleInsertRows();
  const stationRows = toChargingStationInsertRows();
  const destinationRows = toDestinationInsertRows();

  for (const row of vehicleRows) {
    await db
      .insert(vehicles)
      .values(row)
      .onConflictDoUpdate({
        target: vehicles.id,
        set: {
          make: sql`excluded.make`,
          model: sql`excluded.model`,
          variant: sql`excluded.variant`,
          category: sql`excluded.category`,
          batteryCapacityKwh: sql`excluded.battery_capacity_kwh`,
          usableBatteryKwh: sql`excluded.usable_battery_kwh`,
          brochureRangeKm: sql`excluded.brochure_range_km`,
          realWorldRangeKm: sql`excluded.real_world_range_km`,
          efficiencyWhPerKm: sql`excluded.efficiency_wh_per_km`,
          maxDcChargeKw: sql`excluded.max_dc_charge_kw`,
          maxAcChargeKw: sql`excluded.max_ac_charge_kw`,
          connectorTypes: sql`excluded.connector_types`,
          hasHeatPump: sql`excluded.has_heat_pump`,
          popularInPakistan: sql`excluded.popular_in_pakistan`,
          notes: sql`excluded.notes`,
          updatedAt: sql`now()`,
        },
      });
  }

  for (const row of stationRows) {
    await db
      .insert(chargingStations)
      .values(row)
      .onConflictDoUpdate({
        target: chargingStations.id,
        set: {
          name: sql`excluded.name`,
          city: sql`excluded.city`,
          province: sql`excluded.province`,
          corridor: sql`excluded.corridor`,
          address: sql`excluded.address`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          location: sql`excluded.location`,
          connectors: sql`excluded.connectors`,
          maxPowerKw: sql`excluded.max_power_kw`,
          isFastCharger: sql`excluded.is_fast_charger`,
          operator: sql`excluded.operator`,
          status: sql`excluded.status`,
          accessNotes: sql`excluded.access_notes`,
          planBNotes: sql`excluded.plan_b_notes`,
          amenities: sql`excluded.amenities`,
          source: sql`excluded.source`,
          lastVerifiedAt: sql`excluded.last_verified_at`,
          updatedAt: sql`now()`,
        },
      });
  }

  for (const row of destinationRows) {
    await db
      .insert(destinations)
      .values(row)
      .onConflictDoUpdate({
        target: destinations.id,
        set: {
          name: sql`excluded.name`,
          region: sql`excluded.region`,
          category: sql`excluded.category`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          location: sql`excluded.location`,
          elevationMeters: sql`excluded.elevation_meters`,
          typicalLowTempC: sql`excluded.typical_low_temp_c`,
          notes: sql`excluded.notes`,
          updatedAt: sql`now()`,
        },
      });
  }

  return {
    vehiclesCount: vehicleRows.length,
    stationsCount: stationRows.length,
    destinationsCount: destinationRows.length,
  };
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith("seed.ts");

if (isDirectExecution) {
  seedDatabase()
    .then((counts) => {
      console.log(
        `Seeded ${counts.vehiclesCount} vehicles, ${counts.stationsCount} charging stations, and ${counts.destinationsCount} destinations.`,
      );
    })
    .catch((error) => {
      console.error("Failed to seed database:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await closeDb();
    });
}

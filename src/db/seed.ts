import { sql } from "drizzle-orm";
import { loadLocalEnvFile } from "./connection-url";
import { closeDb, getDb, getPool } from "./index";
import {
  chargingStations,
  destinations,
  evBrands,
  evModels,
  evVariants,
  hotels,
  roadStatus,
} from "./schema";
import {
  toChargingStationInsertRows,
  toDestinationInsertRows,
  toEvBrandInsertRows,
  toEvModelInsertRows,
  toEvVariantInsertRows,
  toHotelInsertRows,
  toRoadStatusInsertRows,
} from "./seed-data";

export async function seedDatabase(): Promise<{
  brandsCount: number;
  modelsCount: number;
  variantsCount: number;
  stationsCount: number;
  destinationsCount: number;
  hotelsCount: number;
  roadStatusCount: number;
}> {
  const pool = getPool();
  const extCheck = await pool.query(
    "SELECT 1 FROM pg_extension WHERE extname = 'postgis' LIMIT 1;",
  );
  if (extCheck.rowCount === 0) {
    await pool.query("CREATE EXTENSION IF NOT EXISTS postgis;");
  }

  const db = getDb();

  const brandRows = toEvBrandInsertRows();
  const modelRows = toEvModelInsertRows();
  const variantRows = toEvVariantInsertRows();
  const stationRows = toChargingStationInsertRows();
  const destinationRows = toDestinationInsertRows();
  const hotelRows = toHotelInsertRows();
  const roadRows = toRoadStatusInsertRows();

  for (const row of brandRows) {
    await db
      .insert(evBrands)
      .values(row)
      .onConflictDoUpdate({
        target: evBrands.id,
        set: {
          slug: sql`excluded.slug`,
          name: sql`excluded.name`,
          country: sql`excluded.country`,
          logoUrl: sql`excluded.logo_url`,
          popularInPakistan: sql`excluded.popular_in_pakistan`,
          updatedAt: sql`now()`,
        },
      });
  }

  for (const row of modelRows) {
    await db
      .insert(evModels)
      .values(row)
      .onConflictDoUpdate({
        target: evModels.id,
        set: {
          brandId: sql`excluded.brand_id`,
          slug: sql`excluded.slug`,
          name: sql`excluded.name`,
          vehicleType: sql`excluded.vehicle_type`,
          imageUrl: sql`excluded.image_url`,
          updatedAt: sql`now()`,
        },
      });
  }

  for (const row of variantRows) {
    await db
      .insert(evVariants)
      .values(row)
      .onConflictDoUpdate({
        target: evVariants.id,
        set: {
          modelId: sql`excluded.model_id`,
          slug: sql`excluded.slug`,
          name: sql`excluded.name`,
          batteryKwhUsable: sql`excluded.battery_kwh_usable`,
          officialRangeKm: sql`excluded.official_range_km`,
          realWorldRangeKm: sql`excluded.real_world_range_km`,
          consumptionWhPerKm: sql`excluded.consumption_wh_per_km`,
          weightKg: sql`excluded.weight_kg`,
          dragCoefficient: sql`excluded.drag_coefficient`,
          frontalAreaM2: sql`excluded.frontal_area_m2`,
          maxDcKw: sql`excluded.max_dc_kw`,
          maxAcKw: sql`excluded.max_ac_kw`,
          connectorTypes: sql`excluded.connector_types`,
          drivetrain: sql`excluded.drivetrain`,
          vehicleType: sql`excluded.vehicle_type`,
          regenEfficiency: sql`excluded.regen_efficiency`,
          hasHeatPump: sql`excluded.has_heat_pump`,
          imageUrl: sql`excluded.image_url`,
          yearFrom: sql`excluded.year_from`,
          yearTo: sql`excluded.year_to`,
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
          location: sql`excluded.location`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          name: sql`excluded.name`,
          operator: sql`excluded.operator`,
          address: sql`excluded.address`,
          city: sql`excluded.city`,
          province: sql`excluded.province`,
          corridor: sql`excluded.corridor`,
          connectorTypes: sql`excluded.connector_types`,
          connectors: sql`excluded.connectors`,
          maxPowerKw: sql`excluded.max_power_kw`,
          isFastCharger: sql`excluded.is_fast_charger`,
          pricePerKwh: sql`excluded.price_per_kwh`,
          is24_7: sql`excluded.is_24_7`,
          openingHours: sql`excluded.opening_hours`,
          hasBackupPower: sql`excluded.has_backup_power`,
          status: sql`excluded.status`,
          verifiedLevel: sql`excluded.verified_level`,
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
          slug: sql`excluded.slug`,
          name: sql`excluded.name`,
          region: sql`excluded.region`,
          category: sql`excluded.category`,
          location: sql`excluded.location`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          altitudeM: sql`excluded.altitude_m`,
          typicalLowTempC: sql`excluded.typical_low_temp_c`,
          description: sql`excluded.description`,
          evFriendlyScore: sql`excluded.ev_friendly_score`,
          bestSeason: sql`excluded.best_season`,
          coverImage: sql`excluded.cover_image`,
          gallery: sql`excluded.gallery`,
          updatedAt: sql`now()`,
        },
      });
  }

  for (const row of hotelRows) {
    await db
      .insert(hotels)
      .values(row)
      .onConflictDoUpdate({
        target: hotels.id,
        set: {
          slug: sql`excluded.slug`,
          name: sql`excluded.name`,
          city: sql`excluded.city`,
          region: sql`excluded.region`,
          address: sql`excluded.address`,
          location: sql`excluded.location`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          hasEvCharging: sql`excluded.has_ev_charging`,
          chargerType: sql`excluded.charger_type`,
          powerKw: sql`excluded.power_kw`,
          phone: sql`excluded.phone`,
          notes: sql`excluded.notes`,
          updatedAt: sql`now()`,
        },
      });
  }

  for (const row of roadRows) {
    await db
      .insert(roadStatus)
      .values(row)
      .onConflictDoUpdate({
        target: roadStatus.id,
        set: {
          slug: sql`excluded.slug`,
          segmentName: sql`excluded.segment_name`,
          corridor: sql`excluded.corridor`,
          status: sql`excluded.status`,
          reason: sql`excluded.reason`,
          updatedAt: sql`now()`,
        },
      });
  }

  return {
    brandsCount: brandRows.length,
    modelsCount: modelRows.length,
    variantsCount: variantRows.length,
    stationsCount: stationRows.length,
    destinationsCount: destinationRows.length,
    hotelsCount: hotelRows.length,
    roadStatusCount: roadRows.length,
  };
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith("seed.ts");

if (isDirectExecution) {
  loadLocalEnvFile();
  if (process.env.DIRECT_URL) {
    process.env.DATABASE_URL = process.env.DIRECT_URL;
  }
  seedDatabase()
    .then((counts) => {
      console.log(
        `Seeded ${counts.brandsCount} brands, ${counts.modelsCount} models, ${counts.variantsCount} variants, ${counts.stationsCount} stations, ${counts.destinationsCount} destinations, ${counts.hotelsCount} hotels, and ${counts.roadStatusCount} road statuses.`,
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

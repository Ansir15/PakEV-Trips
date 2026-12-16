import { sql } from "drizzle-orm";
import { getDb, type AppDatabase } from "./index";

export interface NearbyChargingStationRow {
  id: string;
  name: string;
  city: string;
  province: string;
  status: string;
  max_power_kw: number;
  latitude: number;
  longitude: number;
  distance_km: number;
}

export interface SqlExecutor {
  execute: AppDatabase["execute"];
}

/**
 * Calls the PostGIS SQL function `find_charging_stations_within_km` to retrieve
 * charging stations within `radiusKm` of `(latitude, longitude)`, sorted nearest first.
 */
export async function findChargingStationsWithinKm(
  latitude: number,
  longitude: number,
  radiusKm: number,
  db?: SqlExecutor,
): Promise<NearbyChargingStationRow[]> {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new Error(`Invalid latitude: ${latitude}`);
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error(`Invalid longitude: ${longitude}`);
  }
  if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
    throw new Error(`Invalid radiusKm: ${radiusKm}`);
  }

  const executor = db ?? getDb();
  const result = await executor.execute(
    sql`SELECT * FROM find_charging_stations_within_km(${latitude}, ${longitude}, ${radiusKm})`,
  );
  return result.rows as unknown as NearbyChargingStationRow[];
}

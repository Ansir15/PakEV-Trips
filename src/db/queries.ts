import { sql } from "drizzle-orm";
import { getDb } from "./index";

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

/**
 * Calls the PostGIS SQL function `find_charging_stations_within_km` to retrieve
 * charging stations within `radiusKm` of `(latitude, longitude)`, sorted nearest first.
 */
export async function findChargingStationsWithinKm(
  latitude: number,
  longitude: number,
  radiusKm: number,
): Promise<NearbyChargingStationRow[]> {
  const db = getDb();
  const result = await db.execute(
    sql`SELECT * FROM find_charging_stations_within_km(${latitude}, ${longitude}, ${radiusKm})`,
  );
  return result.rows as unknown as NearbyChargingStationRow[];
}

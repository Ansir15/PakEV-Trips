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

/**
 * Finds charging stations within `radiusKm` of a polyline using PostGIS `ST_DWithin`
 * on geography LineString built from GeoJSON `[lng, lat]` coordinates.
 */
export async function findChargingStationsNearPolylineKm(
  coordinates: Array<[number, number]>,
  radiusKm = 5,
  db?: SqlExecutor,
): Promise<NearbyChargingStationRow[]> {
  if (coordinates.length < 2) {
    return [];
  }
  const geoJsonLine = JSON.stringify({
    type: "LineString",
    coordinates,
  });
  const radiusMeters = radiusKm * 1000;
  const executor = db ?? getDb();
  const result = await executor.execute(sql`
    WITH route_line AS (
      SELECT ST_GeomFromGeoJSON(${geoJsonLine})::geography AS geog
    )
    SELECT
      cs.id,
      cs.name,
      cs.city,
      cs.province,
      cs.status::text AS status,
      cs.max_power_kw,
      cs.latitude,
      cs.longitude,
      ROUND((ST_Distance(cs.location, route_line.geog) / 1000.0)::numeric, 2)::double precision AS distance_km
    FROM charging_stations cs, route_line
    WHERE ST_DWithin(cs.location, route_line.geog, ${radiusMeters})
    ORDER BY distance_km ASC
  `);
  return result.rows as unknown as NearbyChargingStationRow[];
}

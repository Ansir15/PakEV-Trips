CREATE OR REPLACE FUNCTION find_charging_stations_within_km(
  origin_lat double precision,
  origin_lng double precision,
  radius_km double precision
)
RETURNS TABLE (
  id text,
  name text,
  city text,
  province text,
  status charger_status,
  max_power_kw double precision,
  latitude double precision,
  longitude double precision,
  distance_km double precision
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    cs.id,
    cs.name,
    cs.city,
    cs.province,
    cs.status,
    cs.max_power_kw,
    cs.latitude,
    cs.longitude,
    ROUND((ST_Distance(
      cs.location,
      ST_SetSRID(ST_MakePoint(origin_lng, origin_lat), 4326)::geography
    ) / 1000.0)::numeric, 2)::double precision AS distance_km
  FROM charging_stations cs
  WHERE ST_DWithin(
    cs.location,
    ST_SetSRID(ST_MakePoint(origin_lng, origin_lat), 4326)::geography,
    radius_km * 1000.0
  )
  ORDER BY distance_km ASC;
$$;

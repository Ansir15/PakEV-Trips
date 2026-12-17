import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const drizzleDir = path.resolve(import.meta.dirname, "../../drizzle");

describe("Drizzle + PostGIS migrations", () => {
  it("registers ordered extension, schema, and spatial function migrations", () => {
    const journal = JSON.parse(
      readFileSync(path.join(drizzleDir, "meta/_journal.json"), "utf8"),
    ) as { entries: Array<{ tag: string }> };

    expect(journal.entries.map((entry) => entry.tag)).toEqual([
      "0000_enable_postgis",
      "0001_initial_schema",
      "0002_spatial_functions",
      "0003_sample_source_default",
    ]);
  });

  it("enables postgis before creating geography columns and GiST indexes", () => {
    const extSql = readFileSync(path.join(drizzleDir, "0000_enable_postgis.sql"), "utf8");
    const schemaSql = readFileSync(path.join(drizzleDir, "0001_initial_schema.sql"), "utf8");
    const fnSql = readFileSync(path.join(drizzleDir, "0002_spatial_functions.sql"), "utf8");

    expect(extSql).toContain("CREATE EXTENSION IF NOT EXISTS postgis;");
    expect(schemaSql).not.toContain('"geography(Point, 4326)"');
    expect(schemaSql).toContain("geography(Point, 4326)");
    expect(schemaSql).toContain('USING gist ("location")');
    expect(schemaSql).toContain('USING gist ("start_point")');
    expect(schemaSql).toContain('USING gist ("end_point")');
    expect(fnSql).toContain("find_charging_stations_within_km");
    expect(fnSql).toContain("ST_DWithin");

    // Ensure no PostgreSQL enum shares a name with a table (PostgreSQL error 42710)
    expect(schemaSql).toContain('CREATE TYPE "public"."road_condition_status"');
    expect(schemaSql).not.toContain('CREATE TYPE "public"."road_status"');
  });
});

import { describe, expect, it } from "vitest";
import { formatPostgisPoint, parsePostgisPoint } from "@/db/postgis";

function encodeEwkbPointWithSrid(longitude: number, latitude: number, srid = 4326): string {
  const buffer = new ArrayBuffer(25);
  const view = new DataView(buffer);
  view.setUint8(0, 1); // little-endian
  view.setUint32(1, 0x20000001, true); // Point + SRID flag
  view.setUint32(5, srid, true);
  view.setFloat64(9, longitude, true);
  view.setFloat64(17, latitude, true);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

describe("PostGIS geography point helpers", () => {
  it("formats a GeoPoint as EWKT with SRID 4326", () => {
    expect(formatPostgisPoint({ latitude: 33.6844, longitude: 73.0479 })).toBe(
      "SRID=4326;POINT(73.0479 33.6844)",
    );
  });

  it("parses WKT and EWKT strings", () => {
    expect(parsePostgisPoint("SRID=4326;POINT(74.3587 31.5204)")).toEqual({
      latitude: 31.5204,
      longitude: 74.3587,
    });
    expect(parsePostgisPoint("POINT(67.0011 24.8607)")).toEqual({
      latitude: 24.8607,
      longitude: 67.0011,
    });
  });

  it("parses PostGIS EWKB hex strings", () => {
    const hex = encodeEwkbPointWithSrid(73.0479, 33.6844);
    const parsed = parsePostgisPoint(hex);
    expect(parsed.longitude).toBeCloseTo(73.0479, 6);
    expect(parsed.latitude).toBeCloseTo(33.6844, 6);
  });

  it("throws on invalid geometry strings", () => {
    expect(() => parsePostgisPoint("not-a-point")).toThrow();
  });
});

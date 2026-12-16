import { customType } from "drizzle-orm/pg-core";

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Parses PostGIS EWKB hex or WKT POINT(lng lat) output into { latitude, longitude }.
 */
export function parsePostgisPoint(value: string): GeoPoint {
  const trimmed = value.trim();
  const wktMatch =
    /^SRID=\d+;POINT\(([-+\d.]+)\s+([-+\d.]+)\)$/i.exec(trimmed) ??
    /^POINT\(([-+\d.]+)\s+([-+\d.]+)\)$/i.exec(trimmed);

  if (wktMatch) {
    const longitude = Number.parseFloat(wktMatch[1]);
    const latitude = Number.parseFloat(wktMatch[2]);
    return { latitude, longitude };
  }

  const bytes = hexToBytes(trimmed);
  if (bytes.length < 21) {
    throw new Error(`Invalid PostGIS point value: ${value}`);
  }

  const littleEndian = bytes[0] === 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const geomType = view.getUint32(1, littleEndian);
  let offset = 5;

  const hasSrid = (geomType & 0x20000000) !== 0;
  if (hasSrid) {
    offset += 4;
  }

  if ((geomType & 0xffff) !== 1 || bytes.length < offset + 16) {
    throw new Error(`Unsupported PostGIS geometry type in point column: ${geomType}`);
  }

  const longitude = view.getFloat64(offset, littleEndian);
  const latitude = view.getFloat64(offset + 8, littleEndian);
  return { latitude, longitude };
}

export function formatPostgisPoint(point: GeoPoint): string {
  return `SRID=4326;POINT(${point.longitude} ${point.latitude})`;
}

export const geographyPoint = customType<{
  data: GeoPoint;
  driverData: string;
}>({
  dataType() {
    return "geography(Point, 4326)";
  },
  toDriver(value: GeoPoint): string {
    return formatPostgisPoint(value);
  },
  fromDriver(value: string): GeoPoint {
    return parsePostgisPoint(value);
  },
});

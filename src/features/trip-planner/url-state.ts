import {
  createDefaultTripInput,
  tripInputSchema,
  type ConnectorTypeOption,
  type PlacePoint,
  type TripInput,
} from "./schemas";

function normalizeSearchParams(
  raw: URLSearchParams | string | Record<string, string | string[] | undefined>,
): URLSearchParams {
  if (raw instanceof URLSearchParams) {
    return raw;
  }
  if (typeof raw === "string") {
    return new URLSearchParams(raw.startsWith("?") ? raw.slice(1) : raw);
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      params.set(key, value);
    } else if (Array.isArray(value) && typeof value[0] === "string") {
      params.set(key, value[0]);
    }
  }
  return params;
}

function encodeWaypoints(waypoints: PlacePoint[]): string {
  return waypoints
    .map((wp) =>
      [wp.name, wp.latitude.toFixed(4), wp.longitude.toFixed(4), wp.slug ?? ""].join("~"),
    )
    .join("|");
}

function decodeWaypoints(raw: string | null): PlacePoint[] {
  if (!raw) {
    return [];
  }
  return raw
    .split("|")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((chunk) => {
      const [name = "", latStr = "", lngStr = "", slug = ""] = chunk.split("~");
      return {
        name,
        latitude: Number.parseFloat(latStr),
        longitude: Number.parseFloat(lngStr),
        ...(slug ? { slug } : {}),
      };
    })
    .filter(
      (wp) => wp.name.length > 0 && Number.isFinite(wp.latitude) && Number.isFinite(wp.longitude),
    );
}

export function encodeTripStateToQuery(input: TripInput): URLSearchParams {
  const params = new URLSearchParams();
  params.set("vm", input.vehicleMode);
  if (input.vehicleMode === "catalog" && input.variantId) {
    params.set("v", input.variantId);
  } else if (input.vehicleMode === "manual" && input.manualVehicle) {
    params.set("mname", input.manualVehicle.name);
    params.set("mtype", input.manualVehicle.vehicleType);
    params.set("mkwh", String(input.manualVehicle.batteryKwhUsable));
    params.set("mrng", String(input.manualVehicle.officialRangeKm));
    params.set("mwt", String(input.manualVehicle.weightKg));
  }

  params.set("soc", String(input.currentChargePercent));
  params.set("soh", String(input.batteryHealthPercent));
  params.set("min", String(input.minArrivalPercent));

  params.set("from", input.start.name);
  params.set("flat", input.start.latitude.toFixed(4));
  params.set("flng", input.start.longitude.toFixed(4));
  if (input.start.slug) {
    params.set("fslug", input.start.slug);
  }

  params.set("to", input.destination.name);
  params.set("tlat", input.destination.latitude.toFixed(4));
  params.set("tlng", input.destination.longitude.toFixed(4));
  if (input.destination.slug) {
    params.set("tslug", input.destination.slug);
  }

  if (input.waypoints.length > 0) {
    params.set("wp", encodeWaypoints(input.waypoints));
  }

  params.set("rel", input.isRelativeHouse ? "1" : "0");
  if (input.isRelativeHouse) {
    params.set("relt", input.relativeHouseCharging.chargingType);
    params.set("rela", String(input.relativeHouseCharging.socketAmps));
    params.set("rell", String(input.relativeHouseCharging.loadSheddingHours));
  }

  params.set("dep", input.departureAt);
  params.set("spd", input.speedStyle);
  params.set("ac", input.acMode);
  params.set("pax", String(input.passengers));
  params.set("lug", input.luggage);
  params.set("rack", input.roofRack ? "1" : "0");
  params.set("conn", input.connectors.join(","));
  params.set("port", input.carriesPortableCable ? "1" : "0");
  params.set("stop", String(input.maxStopMinutes));

  return params;
}

export interface DecodedTripStateResult {
  data: TripInput;
  isValid: boolean;
  hasParams: boolean;
  errors: string[];
}

export function decodeTripStateFromQuery(
  raw: URLSearchParams | string | Record<string, string | string[] | undefined>,
): DecodedTripStateResult {
  const params = normalizeSearchParams(raw);
  const defaults = createDefaultTripInput();
  const hasParams = Array.from(params.keys()).length > 0;

  if (!hasParams) {
    return {
      data: defaults,
      isValid: true,
      hasParams: false,
      errors: [],
    };
  }

  const vehicleMode = params.get("vm") === "manual" ? "manual" : "catalog";
  const manualVehicle =
    vehicleMode === "manual"
      ? {
          name: params.get("mname") ?? "",
          vehicleType: params.get("mtype") ?? "car",
          batteryKwhUsable: params.get("mkwh") ?? "",
          officialRangeKm: params.get("mrng") ?? "",
          weightKg: params.get("mwt") ?? "",
        }
      : undefined;

  const parsedStartLat = Number.parseFloat(params.get("flat") ?? "");
  const parsedStartLng = Number.parseFloat(params.get("flng") ?? "");
  const parsedEndLat = Number.parseFloat(params.get("tlat") ?? "");
  const parsedEndLng = Number.parseFloat(params.get("tlng") ?? "");

  const start: PlacePoint = {
    name: params.get("from") ?? defaults.start.name,
    latitude: Number.isFinite(parsedStartLat) ? parsedStartLat : defaults.start.latitude,
    longitude: Number.isFinite(parsedStartLng) ? parsedStartLng : defaults.start.longitude,
    ...(params.get("fslug") ? { slug: params.get("fslug") ?? undefined } : {}),
  };

  const destination: PlacePoint = {
    name: params.get("to") ?? defaults.destination.name,
    latitude: Number.isFinite(parsedEndLat) ? parsedEndLat : defaults.destination.latitude,
    longitude: Number.isFinite(parsedEndLng) ? parsedEndLng : defaults.destination.longitude,
    ...(params.get("tslug") ? { slug: params.get("tslug") ?? undefined } : {}),
  };

  const rawConnectors = (params.get("conn") ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean) as ConnectorTypeOption[];

  const rawStop = Number.parseInt(params.get("stop") ?? "", 10);
  const maxStopMinutes =
    rawStop === 15 || rawStop === 30 || rawStop === 45 || rawStop === 60
      ? rawStop
      : defaults.maxStopMinutes;

  const rawAmps = Number.parseInt(params.get("rela") ?? "", 10);
  const socketAmps = rawAmps === 10 || rawAmps === 13 || rawAmps === 16 ? rawAmps : 13;

  const candidate = {
    vehicleMode,
    variantId: vehicleMode === "catalog" ? (params.get("v") ?? defaults.variantId) : undefined,
    manualVehicle,
    currentChargePercent: params.get("soc") ?? defaults.currentChargePercent,
    batteryHealthPercent: params.get("soh") ?? defaults.batteryHealthPercent,
    minArrivalPercent: params.get("min") ?? defaults.minArrivalPercent,
    start,
    destination,
    waypoints: decodeWaypoints(params.get("wp")),
    isRelativeHouse: params.get("rel") === "1",
    relativeHouseCharging: {
      chargingType: params.get("relt") ?? "socket_220v",
      socketAmps,
      loadSheddingHours: params.get("rell") ?? 2,
    },
    departureAt: params.get("dep") ?? defaults.departureAt,
    speedStyle: params.get("spd") ?? defaults.speedStyle,
    acMode: params.get("ac") ?? defaults.acMode,
    passengers: params.get("pax") ?? defaults.passengers,
    luggage: params.get("lug") ?? defaults.luggage,
    roofRack: params.get("rack") === "1",
    connectors: rawConnectors.length > 0 ? rawConnectors : defaults.connectors,
    carriesPortableCable: params.has("port") ? params.get("port") === "1" : true,
    maxStopMinutes,
  };

  const parsed = tripInputSchema.safeParse(candidate);
  if (parsed.success) {
    return {
      data: parsed.data,
      isValid: true,
      hasParams: true,
      errors: [],
    };
  }

  return {
    data: defaults,
    isValid: false,
    hasParams: true,
    errors: parsed.error.issues.map((issue) => issue.message),
  };
}

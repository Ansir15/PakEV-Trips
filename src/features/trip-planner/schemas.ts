import { z } from "zod";
import { distanceKmBetweenPoints } from "@/features/chargers/queries";
import { manualVehicleSchema } from "@/features/garage/schemas";

export const connectorTypeSchema = z.enum(["CCS2", "GB/T", "CHAdeMO", "Type 2"]);
export type ConnectorTypeOption = z.infer<typeof connectorTypeSchema>;

export const speedStyleSchema = z.enum(["relaxed", "normal", "fast"]);
export const acModeSchema = z.enum(["off", "on", "auto"]);
export const luggageSchema = z.enum(["light", "normal", "heavy"]);
export const relativeChargingTypeSchema = z.enum(["none", "socket_220v", "wall_charger"]);

export const placePointSchema = z.object({
  name: z.string().trim().min(1, "Choose a place"),
  latitude: z
    .number()
    .min(23, "Place must be inside Pakistan")
    .max(38, "Place must be inside Pakistan"),
  longitude: z
    .number()
    .min(60, "Place must be inside Pakistan")
    .max(78, "Place must be inside Pakistan"),
  slug: z.string().min(1).optional(),
});

export type PlacePoint = z.infer<typeof placePointSchema>;

export const relativeHouseChargingSchema = z.object({
  chargingType: relativeChargingTypeSchema.default("socket_220v"),
  socketAmps: z.union([z.literal(10), z.literal(13), z.literal(16)]).default(13),
  loadSheddingHours: z.coerce.number().int().min(0).max(24).default(2),
});

export function getDefaultDepartureAt(baseDate = new Date()): string {
  const tomorrow = new Date(baseDate.getTime());
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}T08:00`;
}

export function isSamePlace(a: PlacePoint, b: PlacePoint): boolean {
  if (a.slug && b.slug && a.slug === b.slug) {
    return true;
  }
  const distanceKm = distanceKmBetweenPoints(a.latitude, a.longitude, b.latitude, b.longitude);
  if (distanceKm < 0.5) {
    return true;
  }
  return a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
}

export const tripInputSchema = z
  .object({
    // Step 1: Vehicle
    vehicleMode: z.enum(["catalog", "manual"]).default("catalog"),
    variantId: z.string().min(1).optional(),
    manualVehicle: manualVehicleSchema.optional(),

    // Step 2: Battery
    currentChargePercent: z.coerce.number().int().min(5).max(100).default(85),
    batteryHealthPercent: z.coerce.number().int().min(50).max(100).default(100),
    minArrivalPercent: z.coerce.number().int().min(5).max(50).default(10),

    // Step 3: Route
    start: placePointSchema,
    destination: placePointSchema,
    waypoints: z.array(placePointSchema).max(3, "You can add up to 3 stops").default([]),
    isRelativeHouse: z.boolean().default(false),
    relativeHouseCharging: relativeHouseChargingSchema.default({
      chargingType: "socket_220v",
      socketAmps: 13,
      loadSheddingHours: 2,
    }),
    departureAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a valid date and time"),

    // Step 4: Driving
    speedStyle: speedStyleSchema.default("normal"),
    acMode: acModeSchema.default("auto"),
    passengers: z.coerce.number().int().min(1).max(7).default(2),
    luggage: luggageSchema.default("normal"),
    roofRack: z.boolean().default(false),

    // Step 5: Charging
    connectors: z
      .array(connectorTypeSchema)
      .min(1, "Pick at least one plug type")
      .default(["CCS2", "Type 2"]),
    carriesPortableCable: z.boolean().default(true),
    maxStopMinutes: z
      .union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)])
      .default(30),
  })
  .superRefine((data, ctx) => {
    if (data.vehicleMode === "catalog" && !data.variantId) {
      ctx.addIssue({
        code: "custom",
        path: ["variantId"],
        message: "Pick a vehicle to check your trip.",
      });
    }
    if (data.vehicleMode === "manual" && !data.manualVehicle) {
      ctx.addIssue({
        code: "custom",
        path: ["manualVehicle"],
        message: "Enter your vehicle battery and range.",
      });
    }
    if (data.currentChargePercent <= data.minArrivalPercent) {
      ctx.addIssue({
        code: "custom",
        path: ["currentChargePercent"],
        message: "Current charge should be higher than your minimum arrival charge.",
      });
    }
    if (isSamePlace(data.start, data.destination)) {
      ctx.addIssue({
        code: "custom",
        path: ["destination"],
        message: "Start and destination cannot be the same place",
      });
    }
  });

export type TripInput = z.infer<typeof tripInputSchema>;

export function createDefaultTripInput(overrides?: Partial<TripInput>): TripInput {
  return {
    vehicleMode: "catalog",
    variantId: "byd-atto-3-extended",
    currentChargePercent: 85,
    batteryHealthPercent: 100,
    minArrivalPercent: 10,
    start: {
      name: "Islamabad",
      latitude: 33.6844,
      longitude: 73.0479,
      slug: "islamabad",
    },
    destination: {
      name: "Murree",
      latitude: 33.907,
      longitude: 73.3943,
      slug: "murree",
    },
    waypoints: [],
    isRelativeHouse: false,
    relativeHouseCharging: {
      chargingType: "socket_220v",
      socketAmps: 13,
      loadSheddingHours: 2,
    },
    departureAt: getDefaultDepartureAt(),
    speedStyle: "normal",
    acMode: "auto",
    passengers: 2,
    luggage: "normal",
    roofRack: false,
    connectors: ["CCS2", "Type 2"],
    carriesPortableCable: true,
    maxStopMinutes: 30,
    ...overrides,
  };
}

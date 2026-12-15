import {
  boolean,
  doublePrecision,
  geometry,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const vehicleCategoryEnum = pgEnum("vehicle_category", [
  "car",
  "suv",
  "motorbike",
  "rickshaw",
]);

export const chargerStatusEnum = pgEnum("charger_status", [
  "operational",
  "limited",
  "planned",
  "offline",
]);

export const destinationCategoryEnum = pgEnum("destination_category", [
  "city",
  "mountain",
  "motorway_hub",
]);

export interface StationConnector {
  type: string;
  powerKw: number;
  count: number;
}

export const vehicles = pgTable(
  "vehicles",
  {
    id: text("id").primaryKey(),
    make: text("make").notNull(),
    model: text("model").notNull(),
    variant: text("variant").notNull(),
    category: vehicleCategoryEnum("category").notNull(),
    batteryCapacityKwh: doublePrecision("battery_capacity_kwh").notNull(),
    usableBatteryKwh: doublePrecision("usable_battery_kwh").notNull(),
    brochureRangeKm: integer("brochure_range_km").notNull(),
    realWorldRangeKm: integer("real_world_range_km").notNull(),
    efficiencyWhPerKm: integer("efficiency_wh_per_km").notNull(),
    maxDcChargeKw: integer("max_dc_charge_kw").notNull(),
    maxAcChargeKw: doublePrecision("max_ac_charge_kw").notNull(),
    connectorTypes: jsonb("connector_types").$type<string[]>().notNull(),
    hasHeatPump: boolean("has_heat_pump").notNull().default(false),
    popularInPakistan: boolean("popular_in_pakistan").notNull().default(true),
    notes: text("notes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("vehicles_category_idx").on(table.category)],
);

export const chargingStations = pgTable(
  "charging_stations",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    city: text("city").notNull(),
    province: text("province").notNull(),
    corridor: text("corridor").notNull(),
    address: text("address").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    location: geometry("location", { type: "point", mode: "xy", srid: 4326 }).notNull(),
    connectors: jsonb("connectors").$type<StationConnector[]>().notNull(),
    maxPowerKw: integer("max_power_kw").notNull(),
    isFastCharger: boolean("is_fast_charger").notNull().default(false),
    operator: text("operator").notNull(),
    status: chargerStatusEnum("status").notNull().default("operational"),
    accessNotes: text("access_notes").notNull(),
    planBNotes: text("plan_b_notes").notNull(),
    amenities: jsonb("amenities").$type<string[]>().notNull(),
    source: text("source").notNull().default("manual-pakistan"),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("charging_stations_location_gist_idx").using("gist", table.location),
    index("charging_stations_city_idx").on(table.city),
    index("charging_stations_status_idx").on(table.status),
  ],
);

export const destinations = pgTable(
  "destinations",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    region: text("region").notNull(),
    category: destinationCategoryEnum("category").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    location: geometry("location", { type: "point", mode: "xy", srid: 4326 }).notNull(),
    elevationMeters: integer("elevation_meters").notNull(),
    typicalLowTempC: integer("typical_low_temp_c").notNull(),
    notes: text("notes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("destinations_location_gist_idx").using("gist", table.location)],
);

export type VehicleRow = typeof vehicles.$inferSelect;
export type NewVehicleRow = typeof vehicles.$inferInsert;
export type ChargingStationRow = typeof chargingStations.$inferSelect;
export type NewChargingStationRow = typeof chargingStations.$inferInsert;
export type DestinationRow = typeof destinations.$inferSelect;
export type NewDestinationRow = typeof destinations.$inferInsert;

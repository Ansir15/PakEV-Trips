import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { geographyPoint } from "./postgis";

export const vehicleTypeEnum = pgEnum("vehicle_type", ["car", "bike", "rickshaw", "van"]);

export const drivetrainEnum = pgEnum("drivetrain", ["fwd", "rwd", "awd", "chain", "hub_motor"]);

export const chargerStatusEnum = pgEnum("charger_status", [
  "operational",
  "limited",
  "planned",
  "offline",
]);

export const verifiedLevelEnum = pgEnum("verified_level", [
  "unverified",
  "community",
  "partner",
  "field_checked",
]);

export const chargerReportStatusEnum = pgEnum("charger_report_status", [
  "working",
  "broken",
  "queue",
  "no_power",
]);

export const destinationCategoryEnum = pgEnum("destination_category", [
  "city",
  "mountain",
  "motorway_hub",
]);

export const roadStatusEnum = pgEnum("road_condition_status", ["open", "restricted", "closed"]);

export interface StationConnector {
  type: string;
  powerKw: number;
  count: number;
}

export type OpeningHoursMap = Record<string, string>;

export const evBrands = pgTable("ev_brands", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  logoUrl: text("logo_url"),
  popularInPakistan: boolean("popular_in_pakistan").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const evModels = pgTable(
  "ev_models",
  {
    id: text("id").primaryKey(),
    brandId: text("brand_id")
      .notNull()
      .references(() => evBrands.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    vehicleType: vehicleTypeEnum("vehicle_type").notNull(),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("ev_models_brand_idx").on(table.brandId),
    index("ev_models_vehicle_type_idx").on(table.vehicleType),
  ],
);

export const evVariants = pgTable(
  "ev_variants",
  {
    id: text("id").primaryKey(),
    modelId: text("model_id")
      .notNull()
      .references(() => evModels.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    batteryKwhUsable: doublePrecision("battery_kwh_usable").notNull(),
    officialRangeKm: integer("official_range_km").notNull(),
    realWorldRangeKm: integer("real_world_range_km").notNull(),
    consumptionWhPerKm: integer("consumption_wh_per_km").notNull(),
    weightKg: integer("weight_kg").notNull(),
    dragCoefficient: doublePrecision("drag_coefficient").notNull(),
    frontalAreaM2: doublePrecision("frontal_area_m2").notNull(),
    maxDcKw: doublePrecision("max_dc_kw").notNull(),
    maxAcKw: doublePrecision("max_ac_kw").notNull(),
    connectorTypes: text("connector_types").array().notNull(),
    drivetrain: drivetrainEnum("drivetrain").notNull(),
    vehicleType: vehicleTypeEnum("vehicle_type").notNull(),
    regenEfficiency: doublePrecision("regen_efficiency").notNull(),
    hasHeatPump: boolean("has_heat_pump").notNull().default(false),
    imageUrl: text("image_url"),
    yearFrom: integer("year_from").notNull(),
    yearTo: integer("year_to"),
    notes: text("notes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("ev_variants_model_idx").on(table.modelId),
    index("ev_variants_vehicle_type_idx").on(table.vehicleType),
    check("ev_variants_battery_positive", sql`${table.batteryKwhUsable} > 0`),
    check("ev_variants_range_positive", sql`${table.officialRangeKm} > 0`),
    check("ev_variants_consumption_positive", sql`${table.consumptionWhPerKm} > 0`),
    check("ev_variants_weight_positive", sql`${table.weightKg} > 0`),
    check("ev_variants_cd_positive", sql`${table.dragCoefficient} > 0`),
    check("ev_variants_area_positive", sql`${table.frontalAreaM2} > 0`),
    check("ev_variants_dc_nonneg", sql`${table.maxDcKw} >= 0`),
    check("ev_variants_ac_positive", sql`${table.maxAcKw} > 0`),
    check(
      "ev_variants_regen_bounds",
      sql`${table.regenEfficiency} >= 0 AND ${table.regenEfficiency} <= 1`,
    ),
    check(
      "ev_variants_year_bounds",
      sql`${table.yearTo} IS NULL OR ${table.yearTo} >= ${table.yearFrom}`,
    ),
  ],
);

export const chargingStations = pgTable(
  "charging_stations",
  {
    id: text("id").primaryKey(),
    location: geographyPoint("location").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    name: text("name").notNull(),
    operator: text("operator").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    province: text("province").notNull(),
    corridor: text("corridor").notNull(),
    connectorTypes: text("connector_types").array().notNull(),
    connectors: jsonb("connectors").$type<StationConnector[]>().notNull(),
    maxPowerKw: doublePrecision("max_power_kw").notNull(),
    isFastCharger: boolean("is_fast_charger").notNull().default(false),
    pricePerKwh: doublePrecision("price_per_kwh"),
    is24_7: boolean("is_24_7").notNull().default(false),
    openingHours: jsonb("opening_hours").$type<OpeningHoursMap>().notNull(),
    hasBackupPower: boolean("has_backup_power").notNull().default(false),
    status: chargerStatusEnum("status").notNull().default("operational"),
    verifiedLevel: verifiedLevelEnum("verified_level").notNull().default("community"),
    accessNotes: text("access_notes").notNull(),
    planBNotes: text("plan_b_notes").notNull(),
    amenities: text("amenities").array().notNull(),
    source: text("source").notNull().default("sample"),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("charging_stations_location_gist_idx").using("gist", table.location),
    index("charging_stations_city_idx").on(table.city),
    index("charging_stations_province_idx").on(table.province),
    index("charging_stations_status_idx").on(table.status),
    check("charging_stations_lat_bounds", sql`${table.latitude} BETWEEN -90 AND 90`),
    check("charging_stations_lng_bounds", sql`${table.longitude} BETWEEN -180 AND 180`),
    check("charging_stations_power_positive", sql`${table.maxPowerKw} > 0`),
    check(
      "charging_stations_price_nonneg",
      sql`${table.pricePerKwh} IS NULL OR ${table.pricePerKwh} >= 0`,
    ),
  ],
);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const chargerReports = pgTable(
  "charger_reports",
  {
    id: text("id").primaryKey(),
    stationId: text("station_id")
      .notNull()
      .references(() => chargingStations.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    status: chargerReportStatusEnum("status").notNull(),
    note: text("note").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("charger_reports_station_created_idx").on(table.stationId, table.createdAt),
    index("charger_reports_user_idx").on(table.userId),
  ],
);

export const destinations = pgTable(
  "destinations",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    region: text("region").notNull(),
    category: destinationCategoryEnum("category").notNull(),
    location: geographyPoint("location").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    altitudeM: integer("altitude_m").notNull(),
    typicalLowTempC: integer("typical_low_temp_c").notNull(),
    description: text("description").notNull(),
    evFriendlyScore: integer("ev_friendly_score").notNull(),
    bestSeason: text("best_season").notNull(),
    coverImage: text("cover_image").notNull(),
    gallery: jsonb("gallery").$type<string[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("destinations_location_gist_idx").using("gist", table.location),
    index("destinations_region_idx").on(table.region),
    check("destinations_altitude_nonneg", sql`${table.altitudeM} >= 0`),
    check(
      "destinations_score_bounds",
      sql`${table.evFriendlyScore} >= 0 AND ${table.evFriendlyScore} <= 100`,
    ),
  ],
);

export const hotels = pgTable(
  "hotels",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    city: text("city").notNull(),
    region: text("region").notNull(),
    address: text("address").notNull(),
    location: geographyPoint("location").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    hasEvCharging: boolean("has_ev_charging").notNull().default(false),
    chargerType: text("charger_type"),
    powerKw: doublePrecision("power_kw"),
    phone: text("phone"),
    notes: text("notes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("hotels_location_gist_idx").using("gist", table.location),
    index("hotels_city_idx").on(table.city),
    index("hotels_has_ev_charging_idx").on(table.hasEvCharging),
  ],
);

export const roadStatus = pgTable(
  "road_status",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    segmentName: text("segment_name").notNull(),
    corridor: text("corridor").notNull(),
    status: roadStatusEnum("status").notNull().default("open"),
    reason: text("reason").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("road_status_status_idx").on(table.status),
    index("road_status_corridor_idx").on(table.corridor),
  ],
);

export const userVehicles = pgTable(
  "user_vehicles",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    variantId: text("variant_id")
      .notNull()
      .references(() => evVariants.id, { onDelete: "restrict" }),
    batteryHealthPercent: integer("battery_health_percent").notNull().default(100),
    nickname: text("nickname").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("user_vehicles_user_idx").on(table.userId),
    index("user_vehicles_variant_idx").on(table.variantId),
    check(
      "user_vehicles_health_bounds",
      sql`${table.batteryHealthPercent} >= 1 AND ${table.batteryHealthPercent} <= 100`,
    ),
  ],
);

export const savedTrips = pgTable(
  "saved_trips",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    startName: text("start_name").notNull(),
    startLat: doublePrecision("start_lat").notNull(),
    startLng: doublePrecision("start_lng").notNull(),
    startPoint: geographyPoint("start_point").notNull(),
    endName: text("end_name").notNull(),
    endLat: doublePrecision("end_lat").notNull(),
    endLng: doublePrecision("end_lng").notNull(),
    endPoint: geographyPoint("end_point").notNull(),
    variantId: text("variant_id")
      .notNull()
      .references(() => evVariants.id, { onDelete: "restrict" }),
    resultJson: jsonb("result_json").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("saved_trips_start_gist_idx").using("gist", table.startPoint),
    index("saved_trips_end_gist_idx").using("gist", table.endPoint),
    index("saved_trips_user_created_idx").on(table.userId, table.createdAt),
  ],
);

// Relations
export const evBrandsRelations = relations(evBrands, ({ many }) => ({
  models: many(evModels),
}));

export const evModelsRelations = relations(evModels, ({ one, many }) => ({
  brand: one(evBrands, {
    fields: [evModels.brandId],
    references: [evBrands.id],
  }),
  variants: many(evVariants),
}));

export const evVariantsRelations = relations(evVariants, ({ one, many }) => ({
  model: one(evModels, {
    fields: [evVariants.modelId],
    references: [evModels.id],
  }),
  garageEntries: many(userVehicles),
  savedTrips: many(savedTrips),
}));

export const chargingStationsRelations = relations(chargingStations, ({ many }) => ({
  reports: many(chargerReports),
}));

export const usersRelations = relations(users, ({ many }) => ({
  garage: many(userVehicles),
  savedTrips: many(savedTrips),
  chargerReports: many(chargerReports),
}));

export const chargerReportsRelations = relations(chargerReports, ({ one }) => ({
  station: one(chargingStations, {
    fields: [chargerReports.stationId],
    references: [chargingStations.id],
  }),
  user: one(users, {
    fields: [chargerReports.userId],
    references: [users.id],
  }),
}));

export const userVehiclesRelations = relations(userVehicles, ({ one }) => ({
  user: one(users, {
    fields: [userVehicles.userId],
    references: [users.id],
  }),
  variant: one(evVariants, {
    fields: [userVehicles.variantId],
    references: [evVariants.id],
  }),
}));

export const savedTripsRelations = relations(savedTrips, ({ one }) => ({
  user: one(users, {
    fields: [savedTrips.userId],
    references: [users.id],
  }),
  variant: one(evVariants, {
    fields: [savedTrips.variantId],
    references: [evVariants.id],
  }),
}));

export type EvBrandRow = typeof evBrands.$inferSelect;
export type NewEvBrandRow = typeof evBrands.$inferInsert;
export type EvModelRow = typeof evModels.$inferSelect;
export type NewEvModelRow = typeof evModels.$inferInsert;
export type EvVariantRow = typeof evVariants.$inferSelect;
export type NewEvVariantRow = typeof evVariants.$inferInsert;
export type ChargingStationRow = typeof chargingStations.$inferSelect;
export type NewChargingStationRow = typeof chargingStations.$inferInsert;
export type ChargerReportRow = typeof chargerReports.$inferSelect;
export type NewChargerReportRow = typeof chargerReports.$inferInsert;
export type DestinationRow = typeof destinations.$inferSelect;
export type NewDestinationRow = typeof destinations.$inferInsert;
export type HotelRow = typeof hotels.$inferSelect;
export type NewHotelRow = typeof hotels.$inferInsert;
export type RoadStatusRow = typeof roadStatus.$inferSelect;
export type NewRoadStatusRow = typeof roadStatus.$inferInsert;
export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type UserVehicleRow = typeof userVehicles.$inferSelect;
export type NewUserVehicleRow = typeof userVehicles.$inferInsert;
export type SavedTripRow = typeof savedTrips.$inferSelect;
export type NewSavedTripRow = typeof savedTrips.$inferInsert;

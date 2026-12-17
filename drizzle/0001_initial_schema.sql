CREATE TYPE "public"."charger_report_status" AS ENUM('working', 'broken', 'queue', 'no_power');--> statement-breakpoint
CREATE TYPE "public"."charger_status" AS ENUM('operational', 'limited', 'planned', 'offline');--> statement-breakpoint
CREATE TYPE "public"."destination_category" AS ENUM('city', 'mountain', 'motorway_hub');--> statement-breakpoint
CREATE TYPE "public"."drivetrain" AS ENUM('fwd', 'rwd', 'awd', 'chain', 'hub_motor');--> statement-breakpoint
CREATE TYPE "public"."road_condition_status" AS ENUM('open', 'restricted', 'closed');--> statement-breakpoint
CREATE TYPE "public"."vehicle_type" AS ENUM('car', 'bike', 'rickshaw', 'van');--> statement-breakpoint
CREATE TYPE "public"."verified_level" AS ENUM('unverified', 'community', 'partner', 'field_checked');--> statement-breakpoint
CREATE TABLE "charger_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"station_id" text NOT NULL,
	"user_id" text,
	"status" charger_report_status NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "charging_stations" (
	"id" text PRIMARY KEY NOT NULL,
	"location" geography(Point, 4326) NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"name" text NOT NULL,
	"operator" text NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"province" text NOT NULL,
	"corridor" text NOT NULL,
	"connector_types" text[] NOT NULL,
	"connectors" jsonb NOT NULL,
	"max_power_kw" double precision NOT NULL,
	"is_fast_charger" boolean DEFAULT false NOT NULL,
	"price_per_kwh" double precision,
	"is_24_7" boolean DEFAULT false NOT NULL,
	"opening_hours" jsonb NOT NULL,
	"has_backup_power" boolean DEFAULT false NOT NULL,
	"status" charger_status DEFAULT 'operational' NOT NULL,
	"verified_level" "verified_level" DEFAULT 'community' NOT NULL,
	"access_notes" text NOT NULL,
	"plan_b_notes" text NOT NULL,
	"amenities" text[] NOT NULL,
	"source" text DEFAULT 'manual-pakistan' NOT NULL,
	"last_verified_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "charging_stations_lat_bounds" CHECK ("charging_stations"."latitude" BETWEEN -90 AND 90),
	CONSTRAINT "charging_stations_lng_bounds" CHECK ("charging_stations"."longitude" BETWEEN -180 AND 180),
	CONSTRAINT "charging_stations_power_positive" CHECK ("charging_stations"."max_power_kw" > 0),
	CONSTRAINT "charging_stations_price_nonneg" CHECK ("charging_stations"."price_per_kwh" IS NULL OR "charging_stations"."price_per_kwh" >= 0)
);
--> statement-breakpoint
CREATE TABLE "destinations" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"region" text NOT NULL,
	"category" "destination_category" NOT NULL,
	"location" geography(Point, 4326) NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"altitude_m" integer NOT NULL,
	"typical_low_temp_c" integer NOT NULL,
	"description" text NOT NULL,
	"ev_friendly_score" integer NOT NULL,
	"best_season" text NOT NULL,
	"cover_image" text NOT NULL,
	"gallery" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "destinations_slug_unique" UNIQUE("slug"),
	CONSTRAINT "destinations_altitude_nonneg" CHECK ("destinations"."altitude_m" >= 0),
	CONSTRAINT "destinations_score_bounds" CHECK ("destinations"."ev_friendly_score" >= 0 AND "destinations"."ev_friendly_score" <= 100)
);
--> statement-breakpoint
CREATE TABLE "ev_brands" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"country" text NOT NULL,
	"logo_url" text,
	"popular_in_pakistan" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ev_brands_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ev_models" (
	"id" text PRIMARY KEY NOT NULL,
	"brand_id" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"vehicle_type" "vehicle_type" NOT NULL,
	"image_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ev_models_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "ev_variants" (
	"id" text PRIMARY KEY NOT NULL,
	"model_id" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"battery_kwh_usable" double precision NOT NULL,
	"official_range_km" integer NOT NULL,
	"real_world_range_km" integer NOT NULL,
	"consumption_wh_per_km" integer NOT NULL,
	"weight_kg" integer NOT NULL,
	"drag_coefficient" double precision NOT NULL,
	"frontal_area_m2" double precision NOT NULL,
	"max_dc_kw" double precision NOT NULL,
	"max_ac_kw" double precision NOT NULL,
	"connector_types" text[] NOT NULL,
	"drivetrain" "drivetrain" NOT NULL,
	"vehicle_type" "vehicle_type" NOT NULL,
	"regen_efficiency" double precision NOT NULL,
	"has_heat_pump" boolean DEFAULT false NOT NULL,
	"image_url" text,
	"year_from" integer NOT NULL,
	"year_to" integer,
	"notes" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ev_variants_slug_unique" UNIQUE("slug"),
	CONSTRAINT "ev_variants_battery_positive" CHECK ("ev_variants"."battery_kwh_usable" > 0),
	CONSTRAINT "ev_variants_range_positive" CHECK ("ev_variants"."official_range_km" > 0),
	CONSTRAINT "ev_variants_consumption_positive" CHECK ("ev_variants"."consumption_wh_per_km" > 0),
	CONSTRAINT "ev_variants_weight_positive" CHECK ("ev_variants"."weight_kg" > 0),
	CONSTRAINT "ev_variants_cd_positive" CHECK ("ev_variants"."drag_coefficient" > 0),
	CONSTRAINT "ev_variants_area_positive" CHECK ("ev_variants"."frontal_area_m2" > 0),
	CONSTRAINT "ev_variants_dc_nonneg" CHECK ("ev_variants"."max_dc_kw" >= 0),
	CONSTRAINT "ev_variants_ac_positive" CHECK ("ev_variants"."max_ac_kw" > 0),
	CONSTRAINT "ev_variants_regen_bounds" CHECK ("ev_variants"."regen_efficiency" >= 0 AND "ev_variants"."regen_efficiency" <= 1),
	CONSTRAINT "ev_variants_year_bounds" CHECK ("ev_variants"."year_to" IS NULL OR "ev_variants"."year_to" >= "ev_variants"."year_from")
);
--> statement-breakpoint
CREATE TABLE "hotels" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"region" text NOT NULL,
	"address" text NOT NULL,
	"location" geography(Point, 4326) NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"has_ev_charging" boolean DEFAULT false NOT NULL,
	"charger_type" text,
	"power_kw" double precision,
	"phone" text,
	"notes" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hotels_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "road_status" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"segment_name" text NOT NULL,
	"corridor" text NOT NULL,
	"status" "road_condition_status" DEFAULT 'open' NOT NULL,
	"reason" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "road_status_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "saved_trips" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"start_name" text NOT NULL,
	"start_lat" double precision NOT NULL,
	"start_lng" double precision NOT NULL,
	"start_point" geography(Point, 4326) NOT NULL,
	"end_name" text NOT NULL,
	"end_lat" double precision NOT NULL,
	"end_lng" double precision NOT NULL,
	"end_point" geography(Point, 4326) NOT NULL,
	"variant_id" text NOT NULL,
	"result_json" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_vehicles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"variant_id" text NOT NULL,
	"battery_health_percent" integer DEFAULT 100 NOT NULL,
	"nickname" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_vehicles_health_bounds" CHECK ("user_vehicles"."battery_health_percent" >= 1 AND "user_vehicles"."battery_health_percent" <= 100)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "charger_reports" ADD CONSTRAINT "charger_reports_station_id_charging_stations_id_fk" FOREIGN KEY ("station_id") REFERENCES "public"."charging_stations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charger_reports" ADD CONSTRAINT "charger_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ev_models" ADD CONSTRAINT "ev_models_brand_id_ev_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."ev_brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ev_variants" ADD CONSTRAINT "ev_variants_model_id_ev_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."ev_models"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_trips" ADD CONSTRAINT "saved_trips_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_trips" ADD CONSTRAINT "saved_trips_variant_id_ev_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."ev_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_vehicles" ADD CONSTRAINT "user_vehicles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_vehicles" ADD CONSTRAINT "user_vehicles_variant_id_ev_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."ev_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "charger_reports_station_created_idx" ON "charger_reports" USING btree ("station_id","created_at");--> statement-breakpoint
CREATE INDEX "charger_reports_user_idx" ON "charger_reports" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "charging_stations_location_gist_idx" ON "charging_stations" USING gist ("location");--> statement-breakpoint
CREATE INDEX "charging_stations_city_idx" ON "charging_stations" USING btree ("city");--> statement-breakpoint
CREATE INDEX "charging_stations_province_idx" ON "charging_stations" USING btree ("province");--> statement-breakpoint
CREATE INDEX "charging_stations_status_idx" ON "charging_stations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "destinations_location_gist_idx" ON "destinations" USING gist ("location");--> statement-breakpoint
CREATE INDEX "destinations_region_idx" ON "destinations" USING btree ("region");--> statement-breakpoint
CREATE INDEX "ev_models_brand_idx" ON "ev_models" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "ev_models_vehicle_type_idx" ON "ev_models" USING btree ("vehicle_type");--> statement-breakpoint
CREATE INDEX "ev_variants_model_idx" ON "ev_variants" USING btree ("model_id");--> statement-breakpoint
CREATE INDEX "ev_variants_vehicle_type_idx" ON "ev_variants" USING btree ("vehicle_type");--> statement-breakpoint
CREATE INDEX "hotels_location_gist_idx" ON "hotels" USING gist ("location");--> statement-breakpoint
CREATE INDEX "hotels_city_idx" ON "hotels" USING btree ("city");--> statement-breakpoint
CREATE INDEX "hotels_has_ev_charging_idx" ON "hotels" USING btree ("has_ev_charging");--> statement-breakpoint
CREATE INDEX "road_status_status_idx" ON "road_status" USING btree ("status");--> statement-breakpoint
CREATE INDEX "road_status_corridor_idx" ON "road_status" USING btree ("corridor");--> statement-breakpoint
CREATE INDEX "saved_trips_start_gist_idx" ON "saved_trips" USING gist ("start_point");--> statement-breakpoint
CREATE INDEX "saved_trips_end_gist_idx" ON "saved_trips" USING gist ("end_point");--> statement-breakpoint
CREATE INDEX "saved_trips_user_created_idx" ON "saved_trips" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "user_vehicles_user_idx" ON "user_vehicles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_vehicles_variant_idx" ON "user_vehicles" USING btree ("variant_id");
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  chargingStations,
  destinations,
  evBrands,
  evModels,
  evVariants,
  hotels,
  roadStatus,
  type OpeningHoursMap,
  type StationConnector,
} from "@/db/schema";
import {
  CHARGING_STATION_SEEDS,
  DESTINATION_SEEDS,
  EV_BRAND_SEEDS,
  EV_MODEL_SEEDS,
  EV_VARIANT_SEEDS,
  HOTEL_SEEDS,
  ROAD_STATUS_SEEDS,
} from "@/db/seed-data";
import { getEnv } from "@/lib/env";

export type VehicleType = "car" | "bike" | "rickshaw" | "van";
export type Drivetrain = "fwd" | "rwd" | "awd" | "chain" | "hub_motor";
export type ChargerStatus = "operational" | "limited" | "planned" | "offline";
export type VerifiedLevel = "unverified" | "community" | "partner" | "field_checked";
export type DestinationCategory = "city" | "mountain" | "motorway_hub";
export type RoadConditionStatus = "open" | "restricted" | "closed";

export interface EvBrand {
  id: string;
  slug: string;
  name: string;
  country: string;
  logoUrl: string | null;
  popularInPakistan: boolean;
}

export interface EvModel {
  id: string;
  brandId: string;
  slug: string;
  name: string;
  vehicleType: VehicleType;
  imageUrl: string | null;
}

export interface Vehicle {
  id: string;
  slug: string;
  brandId: string;
  modelId: string;
  make: string;
  model: string;
  variant: string;
  vehicleType: VehicleType;
  batteryKwhUsable: number;
  officialRangeKm: number;
  realWorldRangeKm: number;
  consumptionWhPerKm: number;
  weightKg: number;
  dragCoefficient: number;
  frontalAreaM2: number;
  maxDcKw: number;
  maxAcKw: number;
  connectorTypes: string[];
  drivetrain: Drivetrain;
  regenEfficiency: number;
  hasHeatPump: boolean;
  imageUrl: string | null;
  yearFrom: number;
  yearTo: number | null;
  notes: string;
}

export interface ChargingStation {
  id: string;
  name: string;
  operator: string;
  address: string;
  city: string;
  province: string;
  corridor: string;
  latitude: number;
  longitude: number;
  connectorTypes: string[];
  connectors: StationConnector[];
  maxPowerKw: number;
  isFastCharger: boolean;
  pricePerKwh: number | null;
  is24_7: boolean;
  openingHours: OpeningHoursMap;
  hasBackupPower: boolean;
  status: ChargerStatus;
  verifiedLevel: VerifiedLevel;
  accessNotes: string;
  planBNotes: string;
  amenities: string[];
  source: string;
  lastVerifiedAt: string;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  region: string;
  category: DestinationCategory;
  latitude: number;
  longitude: number;
  altitudeM: number;
  typicalLowTempC: number;
  description: string;
  evFriendlyScore: number;
  bestSeason: string;
  coverImage: string;
  gallery: string[];
}

export interface Hotel {
  id: string;
  slug: string;
  name: string;
  city: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  hasEvCharging: boolean;
  chargerType: string | null;
  powerKw: number | null;
  phone: string | null;
  notes: string;
}

export interface RoadStatus {
  id: string;
  slug: string;
  segmentName: string;
  corridor: string;
  status: RoadConditionStatus;
  reason: string;
}

export interface CatalogAdapter {
  listBrands(): Promise<EvBrand[]>;
  listModels(brandId?: string): Promise<EvModel[]>;
  listVehicles(): Promise<Vehicle[]>;
  getVehicleBySlug(slug: string): Promise<Vehicle | null>;
  listChargingStations(): Promise<ChargingStation[]>;
  listDestinations(): Promise<Destination[]>;
  getDestinationBySlug(slug: string): Promise<Destination | null>;
  listHotels(): Promise<Hotel[]>;
  listRoadStatuses(): Promise<RoadStatus[]>;
}

export class MockCatalogAdapter implements CatalogAdapter {
  async listBrands(): Promise<EvBrand[]> {
    return EV_BRAND_SEEDS.map((b) => ({ ...b }));
  }

  async listModels(brandId?: string): Promise<EvModel[]> {
    const filtered = brandId ? EV_MODEL_SEEDS.filter((m) => m.brandId === brandId) : EV_MODEL_SEEDS;
    return filtered.map((m) => ({ ...m }));
  }

  async listVehicles(): Promise<Vehicle[]> {
    const brandMap = new Map(EV_BRAND_SEEDS.map((b) => [b.id, b]));
    const modelMap = new Map(EV_MODEL_SEEDS.map((m) => [m.id, m]));

    return EV_VARIANT_SEEDS.map((variant) => {
      const model = modelMap.get(variant.modelId);
      const brand = model ? brandMap.get(model.brandId) : undefined;
      return {
        id: variant.id,
        slug: variant.slug,
        brandId: brand?.id ?? "",
        modelId: variant.modelId,
        make: brand?.name ?? "",
        model: model?.name ?? "",
        variant: variant.name,
        vehicleType: variant.vehicleType,
        batteryKwhUsable: variant.batteryKwhUsable,
        officialRangeKm: variant.officialRangeKm,
        realWorldRangeKm: variant.realWorldRangeKm,
        consumptionWhPerKm: variant.consumptionWhPerKm,
        weightKg: variant.weightKg,
        dragCoefficient: variant.dragCoefficient,
        frontalAreaM2: variant.frontalAreaM2,
        maxDcKw: variant.maxDcKw,
        maxAcKw: variant.maxAcKw,
        connectorTypes: [...variant.connectorTypes],
        drivetrain: variant.drivetrain,
        regenEfficiency: variant.regenEfficiency,
        hasHeatPump: variant.hasHeatPump,
        imageUrl: variant.imageUrl,
        yearFrom: variant.yearFrom,
        yearTo: variant.yearTo,
        notes: variant.notes,
      };
    });
  }

  async getVehicleBySlug(slug: string): Promise<Vehicle | null> {
    const vehicles = await this.listVehicles();
    return vehicles.find((v) => v.slug === slug || v.id === slug) ?? null;
  }

  async listChargingStations(): Promise<ChargingStation[]> {
    return CHARGING_STATION_SEEDS.map((station) => ({
      ...station,
      connectorTypes: [...station.connectorTypes],
      connectors: station.connectors.map((c) => ({ ...c })),
      openingHours: { ...station.openingHours },
      amenities: [...station.amenities],
      lastVerifiedAt: station.lastVerifiedAt.toISOString(),
    }));
  }

  async listDestinations(): Promise<Destination[]> {
    return DESTINATION_SEEDS.map((d) => ({ ...d, gallery: [...d.gallery] }));
  }

  async getDestinationBySlug(slug: string): Promise<Destination | null> {
    const match = DESTINATION_SEEDS.find((d) => d.slug === slug);
    return match ? { ...match, gallery: [...match.gallery] } : null;
  }

  async listHotels(): Promise<Hotel[]> {
    return HOTEL_SEEDS.map((h) => ({ ...h }));
  }

  async listRoadStatuses(): Promise<RoadStatus[]> {
    return ROAD_STATUS_SEEDS.map((r) => ({ ...r }));
  }
}

export class PostgresCatalogAdapter implements CatalogAdapter {
  async listBrands(): Promise<EvBrand[]> {
    const db = getDb();
    const rows = await db.select().from(evBrands).orderBy(asc(evBrands.name));
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      country: row.country,
      logoUrl: row.logoUrl,
      popularInPakistan: row.popularInPakistan,
    }));
  }

  async listModels(brandId?: string): Promise<EvModel[]> {
    const db = getDb();
    const rows = brandId
      ? await db
          .select()
          .from(evModels)
          .where(eq(evModels.brandId, brandId))
          .orderBy(asc(evModels.name))
      : await db.select().from(evModels).orderBy(asc(evModels.name));

    return rows.map((row) => ({
      id: row.id,
      brandId: row.brandId,
      slug: row.slug,
      name: row.name,
      vehicleType: row.vehicleType,
      imageUrl: row.imageUrl,
    }));
  }

  async listVehicles(): Promise<Vehicle[]> {
    const db = getDb();
    const rows = await db
      .select({
        variant: evVariants,
        model: evModels,
        brand: evBrands,
      })
      .from(evVariants)
      .innerJoin(evModels, eq(evVariants.modelId, evModels.id))
      .innerJoin(evBrands, eq(evModels.brandId, evBrands.id))
      .orderBy(asc(evBrands.name), asc(evModels.name), asc(evVariants.name));

    return rows.map(({ variant, model, brand }) => ({
      id: variant.id,
      slug: variant.slug,
      brandId: brand.id,
      modelId: model.id,
      make: brand.name,
      model: model.name,
      variant: variant.name,
      vehicleType: variant.vehicleType,
      batteryKwhUsable: variant.batteryKwhUsable,
      officialRangeKm: variant.officialRangeKm,
      realWorldRangeKm: variant.realWorldRangeKm,
      consumptionWhPerKm: variant.consumptionWhPerKm,
      weightKg: variant.weightKg,
      dragCoefficient: variant.dragCoefficient,
      frontalAreaM2: variant.frontalAreaM2,
      maxDcKw: variant.maxDcKw,
      maxAcKw: variant.maxAcKw,
      connectorTypes: variant.connectorTypes,
      drivetrain: variant.drivetrain,
      regenEfficiency: variant.regenEfficiency,
      hasHeatPump: variant.hasHeatPump,
      imageUrl: variant.imageUrl,
      yearFrom: variant.yearFrom,
      yearTo: variant.yearTo,
      notes: variant.notes,
    }));
  }

  async getVehicleBySlug(slug: string): Promise<Vehicle | null> {
    const db = getDb();
    const rows = await db
      .select({
        variant: evVariants,
        model: evModels,
        brand: evBrands,
      })
      .from(evVariants)
      .innerJoin(evModels, eq(evVariants.modelId, evModels.id))
      .innerJoin(evBrands, eq(evModels.brandId, evBrands.id))
      .where(eq(evVariants.slug, slug))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.variant.id,
      slug: row.variant.slug,
      brandId: row.brand.id,
      modelId: row.model.id,
      make: row.brand.name,
      model: row.model.name,
      variant: row.variant.name,
      vehicleType: row.variant.vehicleType,
      batteryKwhUsable: row.variant.batteryKwhUsable,
      officialRangeKm: row.variant.officialRangeKm,
      realWorldRangeKm: row.variant.realWorldRangeKm,
      consumptionWhPerKm: row.variant.consumptionWhPerKm,
      weightKg: row.variant.weightKg,
      dragCoefficient: row.variant.dragCoefficient,
      frontalAreaM2: row.variant.frontalAreaM2,
      maxDcKw: row.variant.maxDcKw,
      maxAcKw: row.variant.maxAcKw,
      connectorTypes: row.variant.connectorTypes,
      drivetrain: row.variant.drivetrain,
      regenEfficiency: row.variant.regenEfficiency,
      hasHeatPump: row.variant.hasHeatPump,
      imageUrl: row.variant.imageUrl,
      yearFrom: row.variant.yearFrom,
      yearTo: row.variant.yearTo,
      notes: row.variant.notes,
    };
  }

  async listChargingStations(): Promise<ChargingStation[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(chargingStations)
      .orderBy(asc(chargingStations.city), asc(chargingStations.name));

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      operator: row.operator,
      address: row.address,
      city: row.city,
      province: row.province,
      corridor: row.corridor,
      latitude: row.latitude,
      longitude: row.longitude,
      connectorTypes: row.connectorTypes,
      connectors: row.connectors,
      maxPowerKw: row.maxPowerKw,
      isFastCharger: row.isFastCharger,
      pricePerKwh: row.pricePerKwh,
      is24_7: row.is24_7,
      openingHours: row.openingHours,
      hasBackupPower: row.hasBackupPower,
      status: row.status,
      verifiedLevel: row.verifiedLevel,
      accessNotes: row.accessNotes,
      planBNotes: row.planBNotes,
      amenities: row.amenities,
      source: row.source,
      lastVerifiedAt: row.lastVerifiedAt.toISOString(),
    }));
  }

  async listDestinations(): Promise<Destination[]> {
    const db = getDb();
    const rows = await db.select().from(destinations).orderBy(asc(destinations.name));
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      region: row.region,
      category: row.category,
      latitude: row.latitude,
      longitude: row.longitude,
      altitudeM: row.altitudeM,
      typicalLowTempC: row.typicalLowTempC,
      description: row.description,
      evFriendlyScore: row.evFriendlyScore,
      bestSeason: row.bestSeason,
      coverImage: row.coverImage,
      gallery: row.gallery,
    }));
  }

  async getDestinationBySlug(slug: string): Promise<Destination | null> {
    const db = getDb();
    const rows = await db.select().from(destinations).where(eq(destinations.slug, slug)).limit(1);
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      region: row.region,
      category: row.category,
      latitude: row.latitude,
      longitude: row.longitude,
      altitudeM: row.altitudeM,
      typicalLowTempC: row.typicalLowTempC,
      description: row.description,
      evFriendlyScore: row.evFriendlyScore,
      bestSeason: row.bestSeason,
      coverImage: row.coverImage,
      gallery: row.gallery,
    };
  }

  async listHotels(): Promise<Hotel[]> {
    const db = getDb();
    const rows = await db.select().from(hotels).orderBy(asc(hotels.city), asc(hotels.name));
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      city: row.city,
      region: row.region,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      hasEvCharging: row.hasEvCharging,
      chargerType: row.chargerType,
      powerKw: row.powerKw,
      phone: row.phone,
      notes: row.notes,
    }));
  }

  async listRoadStatuses(): Promise<RoadStatus[]> {
    const db = getDb();
    const rows = await db.select().from(roadStatus).orderBy(asc(roadStatus.segmentName));
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      segmentName: row.segmentName,
      corridor: row.corridor,
      status: row.status,
      reason: row.reason,
    }));
  }
}

export function getCatalogAdapter(): CatalogAdapter {
  const env = getEnv();
  if (env.USE_MOCK_DATA) {
    return new MockCatalogAdapter();
  }
  return new PostgresCatalogAdapter();
}

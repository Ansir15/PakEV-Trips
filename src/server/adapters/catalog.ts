import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { chargingStations, destinations, vehicles, type StationConnector } from "@/db/schema";
import { CHARGING_STATION_SEEDS, DESTINATION_SEEDS, VEHICLE_SEEDS } from "@/db/seed-data";
import { getEnv } from "@/lib/env";

export type VehicleCategory = "car" | "suv" | "motorbike" | "rickshaw";
export type ChargerStatus = "operational" | "limited" | "planned" | "offline";
export type DestinationCategory = "city" | "mountain" | "motorway_hub";

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  variant: string;
  category: VehicleCategory;
  batteryCapacityKwh: number;
  usableBatteryKwh: number;
  brochureRangeKm: number;
  realWorldRangeKm: number;
  efficiencyWhPerKm: number;
  maxDcChargeKw: number;
  maxAcChargeKw: number;
  connectorTypes: string[];
  hasHeatPump: boolean;
  popularInPakistan: boolean;
  notes: string;
}

export interface ChargingStation {
  id: string;
  name: string;
  city: string;
  province: string;
  corridor: string;
  address: string;
  latitude: number;
  longitude: number;
  connectors: StationConnector[];
  maxPowerKw: number;
  isFastCharger: boolean;
  operator: string;
  status: ChargerStatus;
  accessNotes: string;
  planBNotes: string;
  amenities: string[];
  source: string;
  lastVerifiedAt: string;
}

export interface Destination {
  id: string;
  name: string;
  region: string;
  category: DestinationCategory;
  latitude: number;
  longitude: number;
  elevationMeters: number;
  typicalLowTempC: number;
  notes: string;
}

export interface CatalogAdapter {
  listVehicles(): Promise<Vehicle[]>;
  listChargingStations(): Promise<ChargingStation[]>;
  listDestinations(): Promise<Destination[]>;
}

export class MockCatalogAdapter implements CatalogAdapter {
  async listVehicles(): Promise<Vehicle[]> {
    return VEHICLE_SEEDS.map((v) => ({ ...v, connectorTypes: [...v.connectorTypes] }));
  }

  async listChargingStations(): Promise<ChargingStation[]> {
    return CHARGING_STATION_SEEDS.map((station) => ({
      ...station,
      connectors: station.connectors.map((c) => ({ ...c })),
      amenities: [...station.amenities],
      lastVerifiedAt: station.lastVerifiedAt.toISOString(),
    }));
  }

  async listDestinations(): Promise<Destination[]> {
    return DESTINATION_SEEDS.map((d) => ({ ...d }));
  }
}

export class PostgresCatalogAdapter implements CatalogAdapter {
  async listVehicles(): Promise<Vehicle[]> {
    const db = getDb();
    const rows = await db.select().from(vehicles).orderBy(asc(vehicles.make), asc(vehicles.model));
    return rows.map((row) => ({
      id: row.id,
      make: row.make,
      model: row.model,
      variant: row.variant,
      category: row.category,
      batteryCapacityKwh: row.batteryCapacityKwh,
      usableBatteryKwh: row.usableBatteryKwh,
      brochureRangeKm: row.brochureRangeKm,
      realWorldRangeKm: row.realWorldRangeKm,
      efficiencyWhPerKm: row.efficiencyWhPerKm,
      maxDcChargeKw: row.maxDcChargeKw,
      maxAcChargeKw: row.maxAcChargeKw,
      connectorTypes: row.connectorTypes,
      hasHeatPump: row.hasHeatPump,
      popularInPakistan: row.popularInPakistan,
      notes: row.notes,
    }));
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
      city: row.city,
      province: row.province,
      corridor: row.corridor,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      connectors: row.connectors,
      maxPowerKw: row.maxPowerKw,
      isFastCharger: row.isFastCharger,
      operator: row.operator,
      status: row.status,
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
      name: row.name,
      region: row.region,
      category: row.category,
      latitude: row.latitude,
      longitude: row.longitude,
      elevationMeters: row.elevationMeters,
      typicalLowTempC: row.typicalLowTempC,
      notes: row.notes,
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

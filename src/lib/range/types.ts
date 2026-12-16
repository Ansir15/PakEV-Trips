import type { VehicleType } from "@/server/adapters/catalog";

export type RoadClass = "city" | "mixed" | "motorway";
export type SpeedStyle = "relaxed" | "normal" | "fast";
export type AcMode = "off" | "on" | "auto";
export type LuggageLevel = "light" | "normal" | "heavy";

export interface RangeVehicleSpec {
  id: string;
  name: string;
  vehicleType: VehicleType;
  batteryKwhUsable: number;
  consumptionWhPerKm: number;
  weightKg: number;
  dragCoefficient: number;
  frontalAreaM2: number;
  regenEfficiency: number;
  hasHeatPump: boolean;
  maxDcKw: number;
  maxAcKw: number;
  connectorTypes: string[];
}

export interface RangeTripOptions {
  startChargePercent: number;
  batteryHealthPercent: number;
  speedStyle: SpeedStyle;
  acMode: AcMode;
  passengers: number;
  luggage: LuggageLevel;
  roofRack: boolean;
  headwindKph?: number;
}

export interface RouteSegmentInput {
  index: number;
  distanceKm: number;
  startDistanceKm: number;
  endDistanceKm: number;
  latitude: number;
  longitude: number;
  elevationM: number;
  elevationChangeM: number;
  roadClass: RoadClass;
  temperatureC: number;
  headwindKph?: number;
  speedKphOverride?: number;
}

export interface SegmentEnergyResult {
  index: number;
  startDistanceKm: number;
  endDistanceKm: number;
  distanceKm: number;
  latitude: number;
  longitude: number;
  elevationM: number;
  gradientPercent: number;
  speedKph: number;
  temperatureC: number;
  roadClass: RoadClass;
  whPerKm: number;
  energyKwh: number;
  cumulativeKwh: number;
  socPercent: number;
  usableRemainingKwh: number;
}

export interface RangeSimulationResult {
  usableBatteryKwh: number;
  startBatteryKwh: number;
  totalDistanceKm: number;
  totalDriveMinutes: number;
  totalEnergyKwh: number;
  averageWhPerKm: number;
  realRangeKm: number;
  finalSocPercent: number;
  elevationGainM: number;
  elevationLossM: number;
  segments: SegmentEnergyResult[];
}

import type { ManualVehicleInput } from "@/features/garage/schemas";
import type { ConnectorTypeOption } from "@/features/trip-planner/schemas";
import type { Vehicle } from "@/server/adapters/catalog";
import type { RangeVehicleSpec } from "./types";

export function vehicleToRangeSpec(vehicle: Vehicle): RangeVehicleSpec {
  return {
    id: vehicle.id,
    name: `${vehicle.make} ${vehicle.model} — ${vehicle.variant}`,
    vehicleType: vehicle.vehicleType,
    batteryKwhUsable: vehicle.batteryKwhUsable,
    consumptionWhPerKm: vehicle.consumptionWhPerKm,
    weightKg: vehicle.weightKg,
    dragCoefficient: vehicle.dragCoefficient,
    frontalAreaM2: vehicle.frontalAreaM2,
    regenEfficiency: vehicle.regenEfficiency,
    hasHeatPump: vehicle.hasHeatPump,
    maxDcKw: vehicle.maxDcKw,
    maxAcKw: vehicle.maxAcKw,
    connectorTypes: vehicle.connectorTypes,
  };
}

export function manualVehicleToRangeSpec(
  manual: ManualVehicleInput,
  connectors: ConnectorTypeOption[],
): RangeVehicleSpec {
  const defaultsByType = {
    car: { cd: 0.29, area: 2.42, regen: 0.62, maxDc: 60, maxAc: 7.4 },
    van: { cd: 0.35, area: 3.0, regen: 0.55, maxDc: 60, maxAc: 6.6 },
    bike: { cd: 0.6, area: 0.7, regen: 0.2, maxDc: 0, maxAc: 0.8 },
    rickshaw: { cd: 0.58, area: 1.75, regen: 0.2, maxDc: 0, maxAc: 1.5 },
  }[manual.vehicleType];

  const estimatedWhPerKm = Math.round(
    ((manual.batteryKwhUsable * 1000) / Math.max(30, manual.officialRangeKm)) * 1.12,
  );

  return {
    id: "manual-vehicle",
    name: manual.name,
    vehicleType: manual.vehicleType,
    batteryKwhUsable: manual.batteryKwhUsable,
    consumptionWhPerKm: estimatedWhPerKm,
    weightKg: manual.weightKg,
    dragCoefficient: defaultsByType.cd,
    frontalAreaM2: defaultsByType.area,
    regenEfficiency: defaultsByType.regen,
    hasHeatPump: false,
    maxDcKw: defaultsByType.maxDc,
    maxAcKw: defaultsByType.maxAc,
    connectorTypes: connectors,
  };
}

import { z } from "zod";
import { garageVehicleSchema, type GarageVehicle } from "./schemas";

export const GARAGE_STORAGE_KEY = "pakev_garage_v1";

export function readGarageFromStorage(): GarageVehicle[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(GARAGE_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = z.array(garageVehicleSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function writeGarageToStorage(items: GarageVehicle[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function addGarageVehicleToList(
  items: GarageVehicle[],
  newItem: Omit<GarageVehicle, "id" | "createdAt">,
): GarageVehicle[] {
  const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const shouldBeDefault = items.length === 0 || newItem.isDefault;
  const normalized = items.map((item) => (shouldBeDefault ? { ...item, isDefault: false } : item));
  return [
    ...normalized,
    {
      ...newItem,
      id,
      isDefault: shouldBeDefault,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function updateGarageVehicleInList(
  items: GarageVehicle[],
  id: string,
  patch: { nickname?: string; batteryHealthPercent?: number },
): GarageVehicle[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

export function removeGarageVehicleFromList(items: GarageVehicle[], id: string): GarageVehicle[] {
  const remaining = items.filter((item) => item.id !== id);
  if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
    return remaining.map((item, idx) => ({ ...item, isDefault: idx === 0 }));
  }
  return remaining;
}

export function setDefaultGarageVehicleInList(items: GarageVehicle[], id: string): GarageVehicle[] {
  return items.map((item) => ({
    ...item,
    isDefault: item.id === id,
  }));
}

import { z } from "zod";
import { garageVehicleSchema, type GarageVehicle } from "./schemas";

export const GARAGE_STORAGE_KEY = "pakev_garage_v1";

function getScopedStorageKey(userId?: string): string {
  return userId ? `${GARAGE_STORAGE_KEY}:${userId}` : GARAGE_STORAGE_KEY;
}

export function readGarageFromStorage(userId?: string): GarageVehicle[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(getScopedStorageKey(userId));
    if (!raw) {
      return [];
    }
    const parsed = z.array(garageVehicleSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function writeGarageToStorage(items: GarageVehicle[], userId?: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(getScopedStorageKey(userId), JSON.stringify(items));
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

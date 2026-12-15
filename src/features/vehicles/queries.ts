import type { Vehicle } from "@/server/adapters/catalog";

export const vehicleQueryKeys = {
  all: ["vehicles"] as const,
};

export function formatVehicleDisplayName(
  vehicle: Pick<Vehicle, "make" | "model" | "variant">,
): string {
  return `${vehicle.make} ${vehicle.model} — ${vehicle.variant}`;
}

import type { ChargerStatus, ChargingStation } from "@/server/adapters/catalog";

export const chargerQueryKeys = {
  all: ["chargers"] as const,
};

export function isStationUsable(status: ChargerStatus): boolean {
  return status === "operational" || status === "limited";
}

export function formatStationConnectorSummary(
  station: Pick<ChargingStation, "maxPowerKw">,
): string {
  return `${station.maxPowerKw}`;
}

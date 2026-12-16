import type { ChargerStatus, ChargingStation, Destination } from "@/server/adapters/catalog";

export const chargerQueryKeys = {
  all: ["chargers"] as const,
};

export interface DestinationWithChargers extends Destination {
  nearbyChargerCount: number;
  hasFastChargerNearby: boolean;
}

export function isStationUsable(status: ChargerStatus): boolean {
  return status === "operational" || status === "limited";
}

export function formatStationConnectorSummary(
  station: Pick<ChargingStation, "maxPowerKw">,
): string {
  return `${station.maxPowerKw}`;
}

export function distanceKmBetweenPoints(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRadians = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

export function summarizeDestinationsWithChargers(
  destinations: Destination[],
  stations: ChargingStation[],
  radiusKm = 35,
): DestinationWithChargers[] {
  return destinations.map((destination) => {
    const nearbyStations = stations.filter((station) => {
      if (!isStationUsable(station.status)) {
        return false;
      }
      return (
        distanceKmBetweenPoints(
          destination.latitude,
          destination.longitude,
          station.latitude,
          station.longitude,
        ) <= radiusKm
      );
    });

    return {
      ...destination,
      nearbyChargerCount: nearbyStations.length,
      hasFastChargerNearby: nearbyStations.some((station) => station.isFastCharger),
    };
  });
}

import { TRIP_SETTINGS } from "@/config/trip-settings";
import { distanceKmBetweenPoints, isStationUsable } from "@/features/chargers/queries";
import type { ChargingStation, Destination, Hotel } from "@/server/adapters/catalog";
import type { PlannedChargeStop, ProjectedStation } from "./charging";
import type { RouteWarning } from "./dangers";
import type { RangeSimulationResult } from "./types";

export interface PlanBItem {
  id: string;
  sectionTitle: string;
  nearestHotel: {
    name: string;
    city: string;
    chargerType: string | null;
    distanceKm: number;
    notes: string;
  } | null;
  nearestTown: {
    name: string;
    region: string;
    distanceKm: number;
  } | null;
  offRouteCharger: {
    name: string;
    city: string;
    maxPowerKw: number;
    distanceKm: number;
  } | null;
}

export interface PlanBSummary {
  items: PlanBItem[];
  portableChargerTip: string;
  emergencyContacts: typeof TRIP_SETTINGS.emergencyContacts;
}

/**
 * Builds practical Plan B backup options (EV-friendly hotels, nearby towns, off-route chargers)
 * for every risky stretch along the route, plus emergency numbers from central settings.
 */
export function buildPlanB(params: {
  simulation: RangeSimulationResult;
  warnings: RouteWarning[];
  stops: PlannedChargeStop[];
  projectedStations: ProjectedStation[];
  allStations: ChargingStation[];
  hotels: Hotel[];
  destinations: Destination[];
  carriesPortableCable: boolean;
}): PlanBSummary {
  const {
    simulation,
    warnings,
    projectedStations,
    allStations,
    hotels,
    destinations,
    carriesPortableCable,
  } = params;

  const onRouteStationIds = new Set(projectedStations.map((s) => s.station.id));
  const riskyWarnings = warnings.filter((w) => w.severity === "danger" || w.severity === "careful");

  // Focus coordinates: either risky warnings OR route midpoint & destination
  const focusSections: Array<{ id: string; title: string; latitude: number; longitude: number }> =
    riskyWarnings.length > 0
      ? riskyWarnings.slice(0, 4).map((w) => ({
          id: w.id,
          title: w.title,
          latitude: w.latitude,
          longitude: w.longitude,
        }))
      : [
          {
            id: "general-backup",
            title: "Near your destination & last stretch",
            latitude: simulation.segments[simulation.segments.length - 1]?.latitude ?? 33.907,
            longitude: simulation.segments[simulation.segments.length - 1]?.longitude ?? 73.3943,
          },
        ];

  const items: PlanBItem[] = focusSections.map((section) => {
    // 1. Nearest hotel with EV charging
    let nearestHotel: PlanBItem["nearestHotel"] = null;
    let bestHotelDist = Infinity;
    for (const h of hotels) {
      if (!h.hasEvCharging) continue;
      const d = distanceKmBetweenPoints(
        section.latitude,
        section.longitude,
        h.latitude,
        h.longitude,
      );
      if (d < bestHotelDist && d <= 120) {
        bestHotelDist = d;
        nearestHotel = {
          name: h.name,
          city: h.city,
          chargerType: h.chargerType,
          distanceKm: Number(d.toFixed(1)),
          notes: h.notes,
        };
      }
    }

    // 2. Nearest town / destination
    let nearestTown: PlanBItem["nearestTown"] = null;
    let bestTownDist = Infinity;
    for (const dest of destinations) {
      const d = distanceKmBetweenPoints(
        section.latitude,
        section.longitude,
        dest.latitude,
        dest.longitude,
      );
      if (d < bestTownDist && d <= 120) {
        bestTownDist = d;
        nearestTown = {
          name: dest.name,
          region: dest.region,
          distanceKm: Number(d.toFixed(1)),
        };
      }
    }

    // 3. Nearest usable charger slightly off route (>5 km or other usable station)
    let offRouteCharger: PlanBItem["offRouteCharger"] = null;
    let bestStationDist = Infinity;
    for (const st of allStations) {
      if (!isStationUsable(st.status) || onRouteStationIds.has(st.id)) continue;
      const d = distanceKmBetweenPoints(
        section.latitude,
        section.longitude,
        st.latitude,
        st.longitude,
      );
      if (d < bestStationDist && d <= 90) {
        bestStationDist = d;
        offRouteCharger = {
          name: st.name,
          city: st.city,
          maxPowerKw: st.maxPowerKw,
          distanceKm: Number(d.toFixed(1)),
        };
      }
    }

    return {
      id: section.id,
      sectionTitle: section.title,
      nearestHotel,
      nearestTown,
      offRouteCharger,
    };
  });

  return {
    items,
    portableChargerTip: carriesPortableCable
      ? "You carry a portable 16A cable. Any roadside restaurant, hotel, or tire shop with a clean 220V power socket can give about 12–15 km of range per hour."
      : "Carry a portable 220V 16A charger cable on long highway or mountain trips so any hotel or workshop socket can become an emergency slow charger.",
    emergencyContacts: TRIP_SETTINGS.emergencyContacts,
  };
}

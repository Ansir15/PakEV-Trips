import { NextResponse } from "next/server";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export async function GET() {
  const catalog = getCatalogAdapter();
  const [vehicles, chargingStations, destinations, hotels, roadStatuses] = await Promise.all([
    catalog.listVehicles(),
    catalog.listChargingStations(),
    catalog.listDestinations(),
    catalog.listHotels(),
    catalog.listRoadStatuses(),
  ]);

  return NextResponse.json({
    vehicles,
    chargingStations,
    destinations,
    hotels,
    roadStatuses,
  });
}

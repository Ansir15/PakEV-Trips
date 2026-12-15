import { NextResponse } from "next/server";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export async function GET() {
  const catalog = getCatalogAdapter();
  const [vehicles, chargingStations, destinations] = await Promise.all([
    catalog.listVehicles(),
    catalog.listChargingStations(),
    catalog.listDestinations(),
  ]);

  return NextResponse.json({
    vehicles,
    chargingStations,
    destinations,
  });
}

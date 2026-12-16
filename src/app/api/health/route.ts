import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export async function GET() {
  try {
    const env = getEnv();
    const catalog = getCatalogAdapter();
    const [vehicles, stations, destinations, hotels, roadStatuses] = await Promise.all([
      catalog.listVehicles(),
      catalog.listChargingStations(),
      catalog.listDestinations(),
      catalog.listHotels(),
      catalog.listRoadStatuses(),
    ]);

    return NextResponse.json({
      status: "ok",
      mode: env.USE_MOCK_DATA ? "mock" : "database",
      routingProvider: env.ROUTING_PROVIDER,
      counts: {
        vehicles: vehicles.length,
        chargingStations: stations.length,
        destinations: destinations.length,
        hotels: hotels.length,
        roadStatuses: roadStatuses.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

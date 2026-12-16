import { NextResponse } from "next/server";
import { getCatalogAdapter } from "@/server/adapters/catalog";
import { getGeocodingAdapter, type GeocodedPlace } from "@/server/adapters/geocoding";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() || "";
  const normalized = query.toLowerCase();

  const [destinations, geocoded] = await Promise.all([
    getCatalogAdapter().listDestinations(),
    getGeocodingAdapter().searchPlaces(query),
  ]);

  const matchingDestinations: GeocodedPlace[] = destinations
    .filter((destination) => {
      if (!normalized) {
        return true;
      }
      return (
        destination.name.toLowerCase().includes(normalized) ||
        destination.region.toLowerCase().includes(normalized)
      );
    })
    .slice(0, 6)
    .map((destination) => ({
      id: destination.id,
      name: destination.name,
      subtitle: destination.region,
      latitude: destination.latitude,
      longitude: destination.longitude,
      slug: destination.slug,
      source: "destination",
    }));

  const seen = new Set(matchingDestinations.map((place) => place.name.toLowerCase()));
  const combined = [...matchingDestinations];

  for (const place of geocoded) {
    const key = place.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(place);
    }
  }

  return NextResponse.json({
    places: combined.slice(0, 8),
  });
}

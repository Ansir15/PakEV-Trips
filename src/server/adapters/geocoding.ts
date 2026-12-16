import { DESTINATION_SEEDS } from "@/db/seed-data";
import { getEnv } from "@/lib/env";

export interface GeocodedPlace {
  id: string;
  name: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  slug?: string;
  source: "destination" | "sample" | "nominatim";
}

export interface GeocodingAdapter {
  readonly providerName: "mock" | "nominatim";
  searchPlaces(query: string): Promise<GeocodedPlace[]>;
}

const SAMPLE_PAKISTAN_PLACES: GeocodedPlace[] = [
  {
    id: "place-gulberg-lahore",
    name: "Gulberg III, Lahore",
    subtitle: "Punjab, Pakistan",
    latitude: 31.5122,
    longitude: 74.3461,
    source: "sample",
  },
  {
    id: "place-dha-lahore",
    name: "DHA Phase 5, Lahore",
    subtitle: "Punjab, Pakistan",
    latitude: 31.4658,
    longitude: 74.4126,
    source: "sample",
  },
  {
    id: "place-f6-islamabad",
    name: "Sector F-6 Markaz, Islamabad",
    subtitle: "Islamabad Capital Territory",
    latitude: 33.7294,
    longitude: 73.0749,
    source: "sample",
  },
  {
    id: "place-bahria-rawalpindi",
    name: "Bahria Town, Rawalpindi",
    subtitle: "Punjab, Pakistan",
    latitude: 33.5226,
    longitude: 73.0954,
    source: "sample",
  },
  {
    id: "place-clifton-karachi",
    name: "Clifton Block 9, Karachi",
    subtitle: "Sindh, Pakistan",
    latitude: 24.8315,
    longitude: 67.0338,
    source: "sample",
  },
  {
    id: "place-dha-karachi",
    name: "DHA Phase 6, Karachi",
    subtitle: "Sindh, Pakistan",
    latitude: 24.7937,
    longitude: 67.0645,
    source: "sample",
  },
  {
    id: "place-abbottabad",
    name: "Abbottabad",
    subtitle: "KPK, Pakistan",
    latitude: 34.1688,
    longitude: 73.2215,
    source: "sample",
  },
  {
    id: "place-mansehra",
    name: "Mansehra",
    subtitle: "KPK, Pakistan",
    latitude: 34.3313,
    longitude: 73.198,
    source: "sample",
  },
  {
    id: "place-bhera",
    name: "Bhera (M-2 Motorway)",
    subtitle: "Punjab, Pakistan",
    latitude: 32.4563,
    longitude: 72.9056,
    source: "sample",
  },
  {
    id: "place-faisalabad",
    name: "Faisalabad",
    subtitle: "Punjab, Pakistan",
    latitude: 31.4504,
    longitude: 73.135,
    source: "sample",
  },
  {
    id: "place-hyderabad",
    name: "Hyderabad",
    subtitle: "Sindh, Pakistan",
    latitude: 25.396,
    longitude: 68.3578,
    source: "sample",
  },
];

function getBuiltInPlaces(): GeocodedPlace[] {
  const fromDestinations: GeocodedPlace[] = DESTINATION_SEEDS.map((d) => ({
    id: d.id,
    name: d.name,
    subtitle: d.region,
    latitude: d.latitude,
    longitude: d.longitude,
    slug: d.slug,
    source: "destination",
  }));

  return [...fromDestinations, ...SAMPLE_PAKISTAN_PLACES];
}

export class MockGeocodingAdapter implements GeocodingAdapter {
  readonly providerName = "mock" as const;

  async searchPlaces(query: string): Promise<GeocodedPlace[]> {
    const trimmed = query.trim().toLowerCase();
    const all = getBuiltInPlaces();
    if (!trimmed) {
      return all.slice(0, 8);
    }

    return all
      .filter(
        (place) =>
          place.name.toLowerCase().includes(trimmed) ||
          place.subtitle.toLowerCase().includes(trimmed),
      )
      .slice(0, 8);
  }
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export class NominatimGeocodingAdapter implements GeocodingAdapter {
  readonly providerName = "nominatim" as const;
  private lastRequestAt = 0;
  private cache = new Map<string, GeocodedPlace[]>();

  async searchPlaces(query: string): Promise<GeocodedPlace[]> {
    const normalized = query.trim().toLowerCase();
    if (normalized.length < 2) {
      return [];
    }

    const cached = this.cache.get(normalized);
    if (cached) {
      return cached;
    }

    // Respect Nominatim usage policy (max 1 req/sec)
    const now = Date.now();
    const elapsed = now - this.lastRequestAt;
    if (elapsed < 1100) {
      await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
    }
    this.lastRequestAt = Date.now();

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("countrycodes", "pk");
    url.searchParams.set("limit", "6");
    url.searchParams.set("q", query.trim());

    try {
      const response = await fetch(url.toString(), {
        headers: {
          "User-Agent": "PakEV-Trips/1.0 (https://github.com/pakev-trips)",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return [];
      }

      const items = (await response.json()) as NominatimItem[];
      const mapped: GeocodedPlace[] = items.map((item) => {
        const parts = item.display_name.split(",").map((part) => part.trim());
        const name = parts[0] || item.display_name;
        const subtitle = parts.slice(1, 3).join(", ") || "Pakistan";
        return {
          id: `nominatim-${item.place_id}`,
          name,
          subtitle,
          latitude: Number.parseFloat(item.lat),
          longitude: Number.parseFloat(item.lon),
          source: "nominatim",
        };
      });

      this.cache.set(normalized, mapped);
      return mapped;
    } catch {
      return [];
    }
  }
}

export function getGeocodingAdapter(): GeocodingAdapter {
  const env = getEnv();
  if (env.GEOCODING_PROVIDER === "nominatim") {
    return new NominatimGeocodingAdapter();
  }
  return new MockGeocodingAdapter();
}

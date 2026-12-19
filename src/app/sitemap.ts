import type { MetadataRoute } from "next";
import { getSiteOrigin } from "@/lib/site-origin";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();
  const catalog = getCatalogAdapter();
  const [vehicles, destinations] = await Promise.all([
    catalog.listVehicles(),
    catalog.listDestinations(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/plan`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${origin}/vehicles`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/garage`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${origin}/login`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const vehicleRoutes: MetadataRoute.Sitemap = vehicles.map((v) => ({
    url: `${origin}/vehicles/${v.slug}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const destinationRoutes: MetadataRoute.Sitemap = destinations.map((d) => ({
    url: `${origin}/destinations/${d.slug}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...vehicleRoutes, ...destinationRoutes];
}

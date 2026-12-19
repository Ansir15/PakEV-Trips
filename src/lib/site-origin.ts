import { getEnv } from "@/lib/env";

/**
 * Returns the canonical public origin for metadata, sitemaps, and SEO routes.
 */
export function getSiteOrigin(): string {
  const configured = getEnv().NEXT_PUBLIC_APP_URL;
  if (configured !== "http://localhost:3000") {
    return configured.replace(/\/$/, "");
  }
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelHost) {
    return (vercelHost.startsWith("http") ? vercelHost : `https://${vercelHost}`).replace(
      /\/$/,
      "",
    );
  }
  return "https://pak-ev-trips.vercel.app";
}

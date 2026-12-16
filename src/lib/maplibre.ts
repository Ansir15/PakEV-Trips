import "maplibre-gl/dist/maplibre-gl.css";

const MAPLIBRE_WORKER_URL = "/workers/maplibre-gl-worker.mjs";

/**
 * Loads MapLibre GL JS on the client and points its Web Worker to a static
 * bundle under /public/workers so Next.js Turbopack builds resolve it reliably.
 */
export async function loadMapLibre() {
  const maplibre = await import("maplibre-gl");
  if (typeof maplibre.setWorkerUrl === "function") {
    maplibre.setWorkerUrl(MAPLIBRE_WORKER_URL);
  }
  return maplibre;
}

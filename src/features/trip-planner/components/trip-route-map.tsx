"use client";

import * as React from "react";
import { AlertTriangle, Compass, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import type { ComputedTripPlan } from "@/features/trip-planner/engine/compute-trip-plan";
import { loadMapLibre } from "@/lib/maplibre";

interface TripRouteMapProps {
  startName: string;
  destinationName: string;
  startCoords: { latitude: number; longitude: number };
  destinationCoords: { latitude: number; longitude: number };
  plan: ComputedTripPlan;
}

function getSocColor(soc: number): string {
  if (soc >= 30) return "#15803d"; // deep green
  if (soc >= 15) return "#d97706"; // amber/yellow
  return "#dc2626"; // red
}

export function TripRouteMap({
  startName,
  destinationName,
  startCoords,
  destinationCoords,
  plan,
}: TripRouteMapProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [mapFailed, setMapFailed] = React.useState(false);

  const coloredFeatures = React.useMemo(() => {
    const profile = plan.chargingPlan.timelineProfile;
    const segments = plan.simulation.segments;
    if (segments.length === 0) {
      return [
        {
          type: "Feature" as const,
          properties: { color: getSocColor(plan.chargingPlan.arrivalSocPercent) },
          geometry: {
            type: "LineString" as const,
            coordinates: plan.route.coordinates,
          },
        },
      ];
    }

    const features: Array<{
      type: "Feature";
      properties: { color: string };
      geometry: { type: "LineString"; coordinates: Array<[number, number]> };
    }> = [];

    for (let i = 0; i < segments.length; i++) {
      const prevLngLat: [number, number] =
        i === 0
          ? [startCoords.longitude, startCoords.latitude]
          : [segments[i - 1].longitude, segments[i - 1].latitude];
      const currLngLat: [number, number] = [segments[i].longitude, segments[i].latitude];
      const soc = profile[i]?.socPercent ?? segments[i].socPercent;
      features.push({
        type: "Feature",
        properties: { color: getSocColor(soc) },
        geometry: {
          type: "LineString",
          coordinates: [prevLngLat, currLngLat],
        },
      });
    }
    return features;
  }, [plan, startCoords.latitude, startCoords.longitude]);

  React.useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    let isMounted = true;
    let mapInstance: { remove: () => void } | null = null;
    const tileUrl =
      process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

    loadMapLibre()
      .then((maplibre) => {
        if (!isMounted || !containerRef.current) {
          return;
        }

        const lats = [
          startCoords.latitude,
          destinationCoords.latitude,
          ...plan.route.coordinates.map((c) => c[1]),
        ];
        const lngs = [
          startCoords.longitude,
          destinationCoords.longitude,
          ...plan.route.coordinates.map((c) => c[0]),
        ];
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        const map = new maplibre.Map({
          container: containerRef.current,
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: [tileUrl],
                tileSize: 256,
                attribution: "© OpenStreetMap contributors",
              },
            },
            layers: [{ id: "osm-tiles", type: "raster", source: "osm" }],
          },
          center: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
          zoom: 6,
          attributionControl: false,
        });

        map.on("load", () => {
          if (!isMounted) return;

          map.addSource("pakev-route", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: coloredFeatures,
            },
          });

          map.addLayer({
            id: "pakev-route-line",
            type: "line",
            source: "pakev-route",
            layout: {
              "line-cap": "round",
              "line-join": "round",
            },
            paint: {
              "line-width": 5,
              "line-color": ["get", "color"],
            },
          });

          // Start & Destination markers
          new maplibre.Marker({ color: "#15803d" })
            .setLngLat([startCoords.longitude, startCoords.latitude])
            .setPopup(new maplibre.Popup({ offset: 16 }).setText(`Start: ${startName}`))
            .addTo(map);

          new maplibre.Marker({ color: "#0f172a" })
            .setLngLat([destinationCoords.longitude, destinationCoords.latitude])
            .setPopup(new maplibre.Popup({ offset: 16 }).setText(`End: ${destinationName}`))
            .addTo(map);

          // Charging stops
          for (const stop of plan.chargingPlan.stops) {
            new maplibre.Marker({ color: "#0284c7" })
              .setLngLat([stop.longitude, stop.latitude])
              .setPopup(
                new maplibre.Popup({ offset: 16 }).setText(
                  `${stop.name} (~${stop.chargeMinutes} min)`,
                ),
              )
              .addTo(map);
          }

          // Danger spots
          for (const warn of plan.warnings.filter((w) => w.severity !== "info")) {
            new maplibre.Marker({ color: "#dc2626" })
              .setLngLat([warn.longitude, warn.latitude])
              .setPopup(new maplibre.Popup({ offset: 16 }).setText(warn.title))
              .addTo(map);
          }

          // Point of No Return marker
          new maplibre.Marker({ color: "#ea580c" })
            .setLngLat([plan.pointOfNoReturn.longitude, plan.pointOfNoReturn.latitude])
            .setPopup(
              new maplibre.Popup({ offset: 16 }).setText(
                `${COPY.planResult.warnings.pnrTitle}: ${plan.pointOfNoReturn.name}`,
              ),
            )
            .addTo(map);

          map.fitBounds(
            [
              [minLng - 0.15, minLat - 0.15],
              [maxLng + 0.15, maxLat + 0.15],
            ],
            { padding: 36, duration: 0 },
          );
        });

        map.on("error", () => {
          if (isMounted) {
            setMapFailed(true);
          }
        });

        mapInstance = map;
      })
      .catch(() => {
        if (isMounted) {
          setMapFailed(true);
        }
      });

    return () => {
      isMounted = false;
      mapInstance?.remove();
    };
  }, [
    coloredFeatures,
    destinationCoords.latitude,
    destinationCoords.longitude,
    destinationName,
    plan.chargingPlan.stops,
    plan.pointOfNoReturn,
    plan.route.coordinates,
    plan.warnings,
    startCoords.latitude,
    startCoords.longitude,
    startName,
  ]);

  const copy = COPY.planResult.map;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          ref={containerRef}
          aria-label={copy.title}
          className="h-72 w-full overflow-hidden rounded-xl border border-border bg-muted sm:h-80"
        />

        {mapFailed ? (
          <p className="rounded-xl bg-accent-soft/60 px-3 py-2 text-xs text-accent-soft-foreground">
            {copy.offlineFallback}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-full bg-[#15803d]" />
            {copy.legendGood}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-full bg-[#d97706]" />
            {copy.legendCareful}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-full bg-[#dc2626]" />
            {copy.legendDanger}
          </span>
          <Badge variant="outline" className="gap-1">
            <Zap className="h-3 w-3 text-sky-600" />
            {copy.legendStop} ({plan.chargingPlan.stops.length})
          </Badge>
          <Badge variant="outline" className="gap-1">
            <AlertTriangle className="h-3 w-3 text-red-600" />
            {copy.legendWarning} ({plan.warnings.length})
          </Badge>
          <Badge variant="accent" className="gap-1">
            <Compass className="h-3 w-3" />
            {copy.legendPnr}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

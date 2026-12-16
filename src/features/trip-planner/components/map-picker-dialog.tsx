"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COPY } from "@/content/copy";
import type { PlacePoint } from "@/features/trip-planner/schemas";
import { loadMapLibre } from "@/lib/maplibre";

interface MapPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPoint: PlacePoint;
  fallbackCities: PlacePoint[];
  onConfirm: (point: PlacePoint) => void;
}

function MapPickerInner({
  initialPoint,
  fallbackCities,
  onConfirm,
  onClose,
}: {
  initialPoint: PlacePoint;
  fallbackCities: PlacePoint[];
  onConfirm: (point: PlacePoint) => void;
  onClose: () => void;
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = React.useState<PlacePoint>(initialPoint);
  const [customLabel, setCustomLabel] = React.useState(initialPoint.name);
  const [mapFailed, setMapFailed] = React.useState(false);

  React.useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    let isMounted = true;
    let mapInstance: { remove: () => void } | null = null;

    loadMapLibre()
      .then((maplibre) => {
        if (!isMounted || !containerRef.current) {
          return;
        }
        const map = new maplibre.Map({
          container: containerRef.current,
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
                tileSize: 256,
                attribution: "© OpenStreetMap contributors",
              },
            },
            layers: [{ id: "osm-tiles", type: "raster", source: "osm" }],
          },
          center: [initialPoint.longitude || 73.0479, initialPoint.latitude || 33.6844],
          zoom: 6,
          maxBounds: [
            [60, 23],
            [78, 38],
          ],
        });

        const marker = new maplibre.Marker({ color: "#14532d" })
          .setLngLat([initialPoint.longitude || 73.0479, initialPoint.latitude || 33.6844])
          .addTo(map);

        map.on("click", (event) => {
          const lat = Number(event.lngLat.lat.toFixed(4));
          const lng = Number(event.lngLat.lng.toFixed(4));
          marker.setLngLat([lng, lat]);
          const label = `Map spot (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
          setSelected({
            name: label,
            latitude: lat,
            longitude: lng,
          });
          setCustomLabel(label);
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
  }, [initialPoint.latitude, initialPoint.longitude]);

  return (
    <>
      <div className="space-y-4">
        <div
          ref={containerRef}
          className="h-64 w-full overflow-hidden rounded-xl border border-border bg-muted"
        />

        {mapFailed ? (
          <p className="rounded-xl bg-accent-soft/60 px-3 py-2 text-sm text-accent-soft-foreground">
            {COPY.tripForm.mapOfflineFallback}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {fallbackCities.slice(0, 5).map((city) => (
            <Button
              key={city.name}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelected(city);
                setCustomLabel(city.name);
              }}
            >
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{city.name}</span>
            </Button>
          ))}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="map-custom-label">{COPY.tripForm.typePlaceNameLabel}</Label>
            <Input
              id="map-custom-label"
              value={customLabel}
              onChange={(e) => {
                setCustomLabel(e.target.value);
                setSelected((prev) => ({ ...prev, name: e.target.value }));
              }}
            />
          </div>
          <div className="flex flex-col justify-end text-sm text-muted-foreground">
            <span>{COPY.tripForm.mapSelectedCoords}:</span>
            <span className="font-mono text-foreground">
              {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
            </span>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          onClick={() => {
            onConfirm({
              ...selected,
              name: customLabel.trim() || selected.name,
            });
            onClose();
          }}
        >
          {COPY.tripForm.mapModalConfirm}
        </Button>
      </DialogFooter>
    </>
  );
}

export function MapPickerDialog({
  open,
  onOpenChange,
  initialPoint,
  fallbackCities,
  onConfirm,
}: MapPickerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{COPY.tripForm.mapModalTitle}</DialogTitle>
          <DialogDescription>{COPY.tripForm.mapModalDescription}</DialogDescription>
        </DialogHeader>

        {open ? (
          <MapPickerInner
            key={`${initialPoint.latitude}-${initialPoint.longitude}`}
            initialPoint={initialPoint}
            fallbackCities={fallbackCities}
            onConfirm={onConfirm}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

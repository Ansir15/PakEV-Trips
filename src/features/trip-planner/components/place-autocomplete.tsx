"use client";

import * as React from "react";
import { MapPin, Type } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COPY } from "@/content/copy";
import type { PlacePoint } from "@/features/trip-planner/schemas";
import type { Destination } from "@/server/adapters/catalog";
import type { GeocodedPlace } from "@/server/adapters/geocoding";
import { MapPickerDialog } from "./map-picker-dialog";

interface PlaceAutocompleteProps {
  id: string;
  label: string;
  placeholder: string;
  value: PlacePoint;
  destinations: Destination[];
  error?: string;
  onChange: (place: PlacePoint) => void;
}

export function PlaceAutocomplete({
  id,
  label,
  placeholder,
  value,
  destinations,
  error,
  onChange,
}: PlaceAutocompleteProps) {
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const query = draftQuery ?? value.name;
  const [isOpen, setIsOpen] = React.useState(false);
  const [remotePlaces, setRemotePlaces] = React.useState<GeocodedPlace[]>([]);
  const [mapOpen, setMapOpen] = React.useState(false);
  const [typeModalOpen, setTypeModalOpen] = React.useState(false);
  const [typedName, setTypedName] = React.useState("");
  const [typedAnchorSlug, setTypedAnchorSlug] = React.useState(destinations[0]?.slug ?? "");

  const localMatches = React.useMemo<GeocodedPlace[]>(() => {
    const trimmed = query.trim().toLowerCase();
    const filtered = destinations.filter((dest) => {
      if (!trimmed) {
        return true;
      }
      return (
        dest.name.toLowerCase().includes(trimmed) || dest.region.toLowerCase().includes(trimmed)
      );
    });
    return filtered.slice(0, 6).map((dest) => ({
      id: dest.id,
      name: dest.name,
      subtitle: dest.region,
      latitude: dest.latitude,
      longitude: dest.longitude,
      slug: dest.slug,
      source: "destination",
    }));
  }, [query, destinations]);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          return;
        }
        const json = (await res.json()) as { places?: GeocodedPlace[] };
        if (Array.isArray(json.places)) {
          setRemotePlaces(json.places);
        }
      } catch {
        // Ignore aborted or offline lookup errors cleanly
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  const combinedSuggestions = React.useMemo(() => {
    const seen = new Set(localMatches.map((p) => p.name.toLowerCase()));
    const list = [...localMatches];
    const activeRemote = isOpen && query.trim().length >= 2 ? remotePlaces : [];
    for (const remote of activeRemote) {
      const key = remote.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(remote);
      }
    }
    return list.slice(0, 8);
  }, [localMatches, remotePlaces, isOpen, query]);

  const fallbackCities: PlacePoint[] = React.useMemo(
    () =>
      destinations.slice(0, 6).map((d) => ({
        name: d.name,
        latitude: d.latitude,
        longitude: d.longitude,
        slug: d.slug,
      })),
    [destinations],
  );

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>

      <div className="relative">
        <Input
          id={id}
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          aria-expanded={isOpen}
          aria-controls={`${id}-listbox`}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            window.setTimeout(() => {
              setIsOpen(false);
              setDraftQuery(null);
            }, 180);
          }}
          onChange={(e) => {
            setDraftQuery(e.target.value);
            setIsOpen(true);
          }}
        />

        {isOpen && combinedSuggestions.length > 0 ? (
          <ul
            id={`${id}-listbox`}
            role="listbox"
            className="absolute z-30 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-border bg-card p-1.5 shadow-lg"
          >
            {combinedSuggestions.map((place) => (
              <li key={place.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={place.name === value.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const next: PlacePoint = {
                      name: place.name,
                      latitude: place.latitude,
                      longitude: place.longitude,
                      ...(place.slug ? { slug: place.slug } : {}),
                    };
                    onChange(next);
                    setDraftQuery(null);
                    setIsOpen(false);
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary cursor-pointer"
                >
                  <span className="font-medium text-foreground">{place.name}</span>
                  <span className="text-xs text-muted-foreground">{place.subtitle}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setMapOpen(true)}>
          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{COPY.tripForm.pickOnMapButton}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setTypedName(value.name);
            setTypeModalOpen(true);
          }}
        >
          <Type className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{COPY.tripForm.typePlaceButton}</span>
        </Button>
      </div>

      {error ? <p className="text-sm font-medium text-accent-soft-foreground">{error}</p> : null}

      <MapPickerDialog
        open={mapOpen}
        onOpenChange={setMapOpen}
        initialPoint={value}
        fallbackCities={fallbackCities}
        onConfirm={(point) => {
          onChange(point);
          setDraftQuery(null);
        }}
      />

      <Dialog open={typeModalOpen} onOpenChange={setTypeModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{COPY.tripForm.typePlaceModalTitle}</DialogTitle>
            <DialogDescription>{COPY.tripForm.typePlaceModalDescription}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-custom-name`}>{COPY.tripForm.typePlaceNameLabel}</Label>
              <Input
                id={`${id}-custom-name`}
                value={typedName}
                placeholder={COPY.tripForm.typePlaceNamePlaceholder}
                onChange={(e) => setTypedName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-custom-city`}>{COPY.destinationDetail.regionLabel}</Label>
              <Select value={typedAnchorSlug} onValueChange={setTypedAnchorSlug}>
                <SelectTrigger id={`${id}-custom-city`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {destinations.map((dest) => (
                    <SelectItem key={dest.id} value={dest.slug}>
                      {dest.name} ({dest.region})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                const anchor =
                  destinations.find((d) => d.slug === typedAnchorSlug) ?? destinations[0];
                if (anchor) {
                  const finalName = typedName.trim() || anchor.name;
                  onChange({
                    name: finalName,
                    latitude: anchor.latitude,
                    longitude: anchor.longitude,
                  });
                  setDraftQuery(null);
                }
                setTypeModalOpen(false);
              }}
            >
              {COPY.tripForm.typePlaceSaveButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

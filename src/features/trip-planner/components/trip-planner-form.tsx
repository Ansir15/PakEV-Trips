"use client";

import * as React from "react";
import Link from "next/link";
import { type ReadonlyURLSearchParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BookmarkCheck, Plus, Trash2 } from "lucide-react";
import { BatteryGauge } from "@/components/battery-gauge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { COPY } from "@/content/copy";
import { VehiclePicker } from "@/features/garage/components/vehicle-picker";
import type { GarageVehicle } from "@/features/garage/schemas";
import { readGarageFromStorage } from "@/features/garage/storage";
import {
  createDefaultTripInput,
  tripInputSchema,
  type ConnectorTypeOption,
  type TripInput,
} from "@/features/trip-planner/schemas";
import {
  decodeTripStateFromQuery,
  encodeTripStateToQuery,
} from "@/features/trip-planner/url-state";
import type { Destination, EvBrand, EvModel, Vehicle } from "@/server/adapters/catalog";
import { PlaceAutocomplete } from "./place-autocomplete";

const DRAFT_STORAGE_KEY = "pakev_trip_draft_v1";
const CONNECTOR_OPTIONS: ConnectorTypeOption[] = ["CCS2", "GB/T", "CHAdeMO", "Type 2"];
const STOP_MINUTE_OPTIONS = [15, 30, 45, 60] as const;
const AMP_OPTIONS = [10, 13, 16] as const;

interface TripPlannerFormProps {
  brands: EvBrand[];
  models: EvModel[];
  variants: Vehicle[];
  destinations: Destination[];
}

function buildInitialTripInput(
  searchParams: ReadonlyURLSearchParams,
  destinations: Destination[],
  variants: Vehicle[],
): TripInput {
  const urlResult = decodeTripStateFromQuery(searchParams);
  if (urlResult.hasParams) {
    if (urlResult.isValid) {
      return urlResult.data;
    }

    // Apply partial URL values (e.g. ?v=byd-seal&soh=92 from /garage or ?toSlug=murree) cleanly over defaults
    const defaults = createDefaultTripInput();
    const variantParam = searchParams.get("v");
    const sohParam = Number.parseInt(searchParams.get("soh") ?? "", 10);
    const destSlug = searchParams.get("toSlug") ?? searchParams.get("tslug");
    const matchedDest = destSlug ? destinations.find((d) => d.slug === destSlug) : undefined;

    return {
      ...defaults,
      ...(variantParam && variants.some((v) => v.id === variantParam)
        ? { vehicleMode: "catalog", variantId: variantParam }
        : {}),
      ...(Number.isFinite(sohParam) && sohParam >= 50 && sohParam <= 100
        ? { batteryHealthPercent: sohParam }
        : {}),
      ...(matchedDest
        ? {
            destination: {
              name: matchedDest.name,
              latitude: matchedDest.latitude,
              longitude: matchedDest.longitude,
              slug: matchedDest.slug,
            },
          }
        : {}),
    };
  }

  return createDefaultTripInput();
}

export function TripPlannerForm({ brands, models, variants, destinations }: TripPlannerFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hydrated, setHydrated] = React.useState(false);
  const [formState, setFormState] = React.useState<TripInput>(() =>
    buildInitialTripInput(searchParams, destinations, variants),
  );
  const [savedGarage, setSavedGarage] = React.useState<GarageVehicle[]>([]);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [errorSummary, setErrorSummary] = React.useState<string[]>([]);

  // Load client-side draft and garage records asynchronously after mount
  React.useEffect(() => {
    let active = true;
    const urlResult = decodeTripStateFromQuery(searchParams);

    Promise.resolve().then(() => {
      if (!active) {
        return;
      }

      if (!urlResult.hasParams) {
        try {
          const rawDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
          if (rawDraft) {
            const parsedDraft = tripInputSchema.safeParse(JSON.parse(rawDraft));
            if (parsedDraft.success) {
              setFormState(parsedDraft.data);
            }
          }
        } catch {
          // Ignore malformed localStorage draft
        }
      }

      setHydrated(true);
    });

    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then(async (sessionJson: { user?: { id: string } | null } | null) => {
        if (!active || !sessionJson?.user?.id) {
          if (active) {
            setSavedGarage([]);
          }
          return;
        }
        const userId = sessionJson.user.id;
        const scopedManual = readGarageFromStorage(userId).filter(
          (item) => item.source === "manual",
        );

        const garageRes = await fetch("/api/garage").catch(() => null);
        if (!garageRes || !garageRes.ok) {
          if (active) {
            setSavedGarage(scopedManual);
          }
          return;
        }
        const garageJson = (await garageRes.json()) as {
          items?: Array<{
            id: string;
            variantId: string;
            batteryHealthPercent: number;
            nickname: string;
            isDefault: boolean;
            createdAt: string;
          }>;
        };
        if (!active) {
          return;
        }
        const remoteItems: GarageVehicle[] = (garageJson.items ?? []).map((item) => ({
          id: item.id,
          nickname: item.nickname,
          batteryHealthPercent: item.batteryHealthPercent,
          isDefault: item.isDefault,
          source: "catalog",
          variantId: item.variantId,
          createdAt: item.createdAt,
        }));
        setSavedGarage([...remoteItems, ...scopedManual]);
      })
      .catch(() => {
        if (active) {
          setSavedGarage([]);
        }
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  // Auto-save draft + keep URL query string synchronized after hydration
  React.useEffect(() => {
    if (!hydrated) {
      return;
    }
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formState));
    } catch {
      // Ignore storage errors
    }

    const encoded = encodeTripStateToQuery(formState).toString();
    const nextUrl = `${window.location.pathname}?${encoded}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [formState, hydrated]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = tripInputSchema.safeParse(formState);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      const list: string[] = [];
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
        if (!list.includes(issue.message)) {
          list.push(issue.message);
        }
      }
      setFieldErrors(nextErrors);
      setErrorSummary(list);
      return;
    }

    setFieldErrors({});
    setErrorSummary([]);
    const query = encodeTripStateToQuery(parsed.data).toString();
    router.push(`/plan/result?${query}`);
  };

  const applySavedVehicle = (item: GarageVehicle) => {
    if (item.source === "catalog" && item.variantId) {
      const variant = variants.find((v) => v.id === item.variantId);
      const validConnectors = variant?.connectorTypes.filter((c): c is ConnectorTypeOption =>
        (CONNECTOR_OPTIONS as string[]).includes(c),
      );
      setFormState((prev) => ({
        ...prev,
        vehicleMode: "catalog",
        variantId: item.variantId,
        batteryHealthPercent: item.batteryHealthPercent,
        ...(validConnectors && validConnectors.length > 0 ? { connectors: validConnectors } : {}),
      }));
    } else if (item.source === "manual" && item.manualVehicle) {
      setFormState((prev) => ({
        ...prev,
        vehicleMode: "manual",
        manualVehicle: item.manualVehicle,
        batteryHealthPercent: item.batteryHealthPercent,
      }));
    }
  };

  const tf = COPY.tripForm;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Progress steps bar */}
      <nav aria-label={tf.pageTitle} className="flex flex-wrap gap-2">
        {tf.steps.map((step) => (
          <a
            key={step.id}
            href={`#${step.id}`}
            className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            {step.shortLabel}
          </a>
        ))}
      </nav>

      {/* Step 1: Vehicle */}
      <Card id="step-vehicle" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>{tf.steps[0].title}</CardTitle>
          <CardDescription>{tf.draftSavedNote}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Quick-pick from My Garage */}
          <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookmarkCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{tf.useSavedVehicleLabel}</span>
              </span>
              <Link href="/garage" className="text-sm font-medium text-primary hover:underline">
                {tf.manageGarageLink}
              </Link>
            </div>
            {savedGarage.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {savedGarage.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => applySavedVehicle(item)}
                  >
                    <span>{item.nickname}</span>
                    {item.isDefault ? (
                      <Badge variant="primary" className="ml-1 px-2 py-0 text-xs">
                        {COPY.garage.defaultBadge}
                      </Badge>
                    ) : null}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{tf.noSavedVehicleHint}</p>
            )}
          </div>

          <VehiclePicker
            idPrefix="plan-vp"
            brands={brands}
            models={models}
            variants={variants}
            vehicleMode={formState.vehicleMode}
            selectedVariantId={formState.variantId}
            manualVehicle={formState.manualVehicle}
            onSelectCatalogVariant={(variantId) => {
              const found = variants.find((v) => v.id === variantId);
              const matchingConnectors = found?.connectorTypes.filter(
                (c): c is ConnectorTypeOption => (CONNECTOR_OPTIONS as string[]).includes(c),
              );
              setFormState((prev) => ({
                ...prev,
                vehicleMode: "catalog",
                variantId,
                ...(matchingConnectors && matchingConnectors.length > 0
                  ? { connectors: matchingConnectors }
                  : {}),
              }));
            }}
            onSwitchMode={(mode) =>
              setFormState((prev) => ({
                ...prev,
                vehicleMode: mode,
              }))
            }
            onChangeManualVehicle={(manual) =>
              setFormState((prev) => ({
                ...prev,
                vehicleMode: "manual",
                manualVehicle: manual,
              }))
            }
          />
          {fieldErrors.variantId || fieldErrors.manualVehicle ? (
            <p className="text-sm font-medium text-accent-soft-foreground">
              {fieldErrors.variantId ?? fieldErrors.manualVehicle}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Step 2: Battery */}
      <Card id="step-battery" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>{tf.steps[1].title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <BatteryGauge
              chargePercent={formState.currentChargePercent}
              healthPercent={formState.batteryHealthPercent}
              label={tf.currentChargeLabel}
              healthLabel={tf.batteryHealthLabel}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{tf.currentChargeLabel}</Label>
              <span className="text-2xl font-bold text-primary">
                {formState.currentChargePercent}%
              </span>
            </div>
            <Slider
              value={[formState.currentChargePercent]}
              min={5}
              max={100}
              step={1}
              aria-label={tf.currentChargeLabel}
              onValueChange={(values) =>
                setFormState((prev) => ({
                  ...prev,
                  currentChargePercent: values[0] ?? prev.currentChargePercent,
                }))
              }
            />
            {fieldErrors.currentChargePercent ? (
              <p className="text-sm font-medium text-accent-soft-foreground">
                {fieldErrors.currentChargePercent}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{tf.batteryHealthLabel}</Label>
              <span className="text-xl font-bold text-foreground">
                {formState.batteryHealthPercent}%
              </span>
            </div>
            <Slider
              value={[formState.batteryHealthPercent]}
              min={50}
              max={100}
              step={1}
              aria-label={tf.batteryHealthLabel}
              onValueChange={(values) =>
                setFormState((prev) => ({
                  ...prev,
                  batteryHealthPercent: values[0] ?? prev.batteryHealthPercent,
                }))
              }
            />
            <p className="text-sm text-muted-foreground">{tf.batteryHealthHelp}</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{tf.minArrivalLabel}</Label>
              <span className="text-lg font-semibold text-foreground">
                {formState.minArrivalPercent}%
              </span>
            </div>
            <Slider
              value={[formState.minArrivalPercent]}
              min={5}
              max={40}
              step={5}
              aria-label={tf.minArrivalLabel}
              onValueChange={(values) =>
                setFormState((prev) => ({
                  ...prev,
                  minArrivalPercent: values[0] ?? prev.minArrivalPercent,
                }))
              }
            />
            <p className="text-sm text-muted-foreground">{tf.minArrivalHelp}</p>
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Route */}
      <Card id="step-route" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>{tf.steps[2].title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <PlaceAutocomplete
              id="start-place"
              label={tf.startLabel}
              placeholder={tf.startPlaceholder}
              value={formState.start}
              destinations={destinations}
              error={fieldErrors["start.name"] ?? fieldErrors.start}
              onChange={(start) => setFormState((prev) => ({ ...prev, start }))}
            />

            <PlaceAutocomplete
              id="destination-place"
              label={tf.destinationLabel}
              placeholder={tf.destinationPlaceholder}
              value={formState.destination}
              destinations={destinations}
              error={fieldErrors["destination.name"] ?? fieldErrors.destination}
              onChange={(destination) => setFormState((prev) => ({ ...prev, destination }))}
            />
          </div>

          {/* Waypoints (up to 3) */}
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>{tf.waypointsHeading}</Label>
              {formState.waypoints.length < 3 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFormState((prev) => ({
                      ...prev,
                      waypoints: [
                        ...prev.waypoints,
                        {
                          name: "",
                          latitude: prev.start.latitude,
                          longitude: prev.start.longitude,
                        },
                      ],
                    }));
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{tf.addWaypointButton}</span>
                </Button>
              ) : null}
            </div>

            {formState.waypoints.map((wp, index) => (
              <div
                key={`wp-${index}`}
                className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-end"
              >
                <div className="flex-1">
                  <PlaceAutocomplete
                    id={`waypoint-${index}`}
                    label={`${tf.waypointLabelPrefix} ${index + 1}`}
                    placeholder={tf.waypointPlaceholder}
                    value={wp}
                    destinations={destinations}
                    error={
                      fieldErrors[`waypoints.${index}.name`] ?? fieldErrors[`waypoints.${index}`]
                    }
                    onChange={(nextWp) =>
                      setFormState((prev) => {
                        const updated = [...prev.waypoints];
                        updated[index] = nextWp;
                        return { ...prev, waypoints: updated };
                      })
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`${tf.removeWaypointLabel} ${index + 1}`}
                  onClick={() =>
                    setFormState((prev) => ({
                      ...prev,
                      waypoints: prev.waypoints.filter((_, i) => i !== index),
                    }))
                  }
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>{tf.removeWaypointLabel}</span>
                </Button>
              </div>
            ))}
          </div>

          {/* Relative's house option */}
          <div className="space-y-4 border-t border-border pt-4">
            <label className="flex min-h-11 items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.isRelativeHouse}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    isRelativeHouse: e.target.checked,
                  }))
                }
                className="h-5 w-5 rounded border-border accent-primary cursor-pointer"
              />
              <span className="text-base font-medium text-foreground">
                {tf.relativeHouseToggle}
              </span>
            </label>

            {formState.isRelativeHouse ? (
              <div className="grid gap-4 rounded-2xl border border-border bg-muted/40 p-4 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-3">
                  <Label>{tf.relativeChargingTypeLabel}</Label>
                  <div className="flex flex-wrap gap-2">
                    {(["none", "socket_220v", "wall_charger"] as const).map((option) => (
                      <Button
                        key={option}
                        type="button"
                        size="sm"
                        variant={
                          formState.relativeHouseCharging.chargingType === option
                            ? "default"
                            : "outline"
                        }
                        onClick={() =>
                          setFormState((prev) => ({
                            ...prev,
                            relativeHouseCharging: {
                              ...prev.relativeHouseCharging,
                              chargingType: option,
                            },
                          }))
                        }
                      >
                        {tf.relativeChargingOptions[option]}
                      </Button>
                    ))}
                  </div>
                </div>

                {formState.relativeHouseCharging.chargingType !== "none" ? (
                  <>
                    <div className="space-y-2">
                      <Label>{tf.relativeAmpsLabel}</Label>
                      <div className="flex flex-wrap gap-2">
                        {AMP_OPTIONS.map((amps) => (
                          <Button
                            key={amps}
                            type="button"
                            size="sm"
                            variant={
                              formState.relativeHouseCharging.socketAmps === amps
                                ? "default"
                                : "outline"
                            }
                            onClick={() =>
                              setFormState((prev) => ({
                                ...prev,
                                relativeHouseCharging: {
                                  ...prev.relativeHouseCharging,
                                  socketAmps: amps,
                                },
                              }))
                            }
                          >
                            {amps}A
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="load-shedding-hours">{tf.relativeLoadSheddingLabel}</Label>
                        <span className="text-sm font-semibold text-foreground">
                          {formState.relativeHouseCharging.loadSheddingHours}{" "}
                          {tf.relativeHoursSuffix}
                        </span>
                      </div>
                      <Slider
                        id="load-shedding-hours"
                        value={[formState.relativeHouseCharging.loadSheddingHours]}
                        min={0}
                        max={24}
                        step={1}
                        aria-label={tf.relativeLoadSheddingLabel}
                        onValueChange={(values) =>
                          setFormState((prev) => ({
                            ...prev,
                            relativeHouseCharging: {
                              ...prev.relativeHouseCharging,
                              loadSheddingHours: values[0] ?? 0,
                            },
                          }))
                        }
                      />
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Departure date/time */}
          <div className="space-y-1.5 border-t border-border pt-4 sm:max-w-xs">
            <Label htmlFor="departure-at">{tf.departureLabel}</Label>
            <Input
              id="departure-at"
              type="datetime-local"
              value={formState.departureAt}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  departureAt: e.target.value,
                }))
              }
            />
            {fieldErrors.departureAt ? (
              <p className="text-sm font-medium text-accent-soft-foreground">
                {fieldErrors.departureAt}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Step 4: Driving */}
      <Card id="step-driving" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>{tf.steps[3].title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>{tf.speedStyleLabel}</Label>
            <div className="flex flex-wrap gap-2">
              {(["relaxed", "normal", "fast"] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={formState.speedStyle === option ? "default" : "outline"}
                  onClick={() => setFormState((prev) => ({ ...prev, speedStyle: option }))}
                >
                  {tf.speedOptions[option]}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{tf.acModeLabel}</Label>
            <div className="flex flex-wrap gap-2">
              {(["auto", "on", "off"] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={formState.acMode === option ? "default" : "outline"}
                  onClick={() => setFormState((prev) => ({ ...prev, acMode: option }))}
                >
                  {tf.acOptions[option]}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{tf.passengersLabel}</Label>
                <span className="text-lg font-bold text-primary">{formState.passengers}</span>
              </div>
              <Slider
                value={[formState.passengers]}
                min={1}
                max={7}
                step={1}
                aria-label={tf.passengersLabel}
                onValueChange={(values) =>
                  setFormState((prev) => ({
                    ...prev,
                    passengers: values[0] ?? prev.passengers,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>{tf.luggageLabel}</Label>
              <div className="flex flex-wrap gap-2">
                {(["light", "normal", "heavy"] as const).map((option) => (
                  <Button
                    key={option}
                    type="button"
                    size="sm"
                    variant={formState.luggage === option ? "default" : "outline"}
                    onClick={() => setFormState((prev) => ({ ...prev, luggage: option }))}
                  >
                    {tf.luggageOptions[option]}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{tf.roofRackLabel}</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={formState.roofRack ? "default" : "outline"}
                onClick={() => setFormState((prev) => ({ ...prev, roofRack: true }))}
              >
                {tf.yesLabel}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!formState.roofRack ? "default" : "outline"}
                onClick={() => setFormState((prev) => ({ ...prev, roofRack: false }))}
              >
                {tf.noLabel}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Step 5: Charging */}
      <Card id="step-charging" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>{tf.steps[4].title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>{tf.connectorsLabel}</Label>
            <div className="flex flex-wrap gap-2">
              {CONNECTOR_OPTIONS.map((connector) => {
                const selected = formState.connectors.includes(connector);
                return (
                  <Button
                    key={connector}
                    type="button"
                    size="sm"
                    aria-pressed={selected}
                    variant={selected ? "default" : "outline"}
                    onClick={() => {
                      setFormState((prev) => {
                        const exists = prev.connectors.includes(connector);
                        const next = exists
                          ? prev.connectors.filter((c) => c !== connector)
                          : [...prev.connectors, connector];
                        return { ...prev, connectors: next };
                      });
                    }}
                  >
                    {connector}
                  </Button>
                );
              })}
            </div>
            {fieldErrors.connectors ? (
              <p className="text-sm font-medium text-accent-soft-foreground">
                {fieldErrors.connectors}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>{tf.portableCableLabel}</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={formState.carriesPortableCable ? "default" : "outline"}
                onClick={() => setFormState((prev) => ({ ...prev, carriesPortableCable: true }))}
              >
                {tf.yesLabel}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!formState.carriesPortableCable ? "default" : "outline"}
                onClick={() => setFormState((prev) => ({ ...prev, carriesPortableCable: false }))}
              >
                {tf.noLabel}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{tf.maxStopMinutesLabel}</Label>
            <div className="flex flex-wrap gap-2">
              {STOP_MINUTE_OPTIONS.map((minutes) => (
                <Button
                  key={minutes}
                  type="button"
                  size="sm"
                  variant={formState.maxStopMinutes === minutes ? "default" : "outline"}
                  onClick={() => setFormState((prev) => ({ ...prev, maxStopMinutes: minutes }))}
                >
                  {minutes} {tf.minutesUnit}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {errorSummary.length > 0 ? (
        <div
          role="alert"
          className="rounded-2xl border border-accent bg-accent-soft/70 p-4 text-accent-soft-foreground"
        >
          <p className="font-semibold">{tf.validationSummaryTitle}</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {errorSummary.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {tf.shareUrlNote} · {COPY.app.disclaimer}
        </p>
        <Button type="submit" size="lg" className="shrink-0">
          <span>{COPY.buttons.checkMyTrip}</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}

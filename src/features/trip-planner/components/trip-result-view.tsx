"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Compass,
  Fuel,
  Home,
  Hotel as HotelIcon,
  Info,
  MapPin,
  Pencil,
  PhoneCall,
  Share2,
  ShieldAlert,
  Zap,
} from "lucide-react";
import { BatteryGauge } from "@/components/battery-gauge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { COPY } from "@/content/copy";
import type { ComputedTripPlan } from "@/features/trip-planner/engine/compute-trip-plan";
import type { TripInput } from "@/features/trip-planner/schemas";
import { ElevationBatteryChart } from "./elevation-battery-chart";
import { TripRouteMap } from "./trip-route-map";

interface TripResultViewProps {
  trip: TripInput;
  editQuery: string;
  plan: ComputedTripPlan;
}

function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function TripResultView({ trip, editQuery, plan }: TripResultViewProps) {
  const { showToast } = useToast();
  const pr = COPY.planResult;

  const [petrolKmPerLiter, setPetrolKmPerLiter] = React.useState(
    plan.costs.defaultPetrolKmPerLiter,
  );
  const [petrolPrice, setPetrolPrice] = React.useState(plan.costs.defaultPetrolPricePkrPerLiter);
  const [showPetrolEditor, setShowPetrolEditor] = React.useState(false);

  const [signedInEmail, setSignedInEmail] = React.useState<string | null>(null);
  const [savingTrip, setSavingTrip] = React.useState(false);
  const [savedTripOnce, setSavedTripOnce] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { user?: { email: string } | null } | null) => {
        if (active && json?.user?.email) {
          setSignedInEmail(json.user.email);
        }
      })
      .catch(() => {
        // Ignore auth check offline
      });
    return () => {
      active = false;
    };
  }, []);

  const dynamicPetrolCostPkr = React.useMemo(() => {
    const safeMileage = Math.max(4, Math.min(35, petrolKmPerLiter || 12));
    const safePrice = Math.max(50, petrolPrice || 255);
    return Math.round((plan.route.distanceKm / safeMileage) * safePrice);
  }, [petrolKmPerLiter, petrolPrice, plan.route.distanceKm]);

  const savingsPkr = dynamicPetrolCostPkr - plan.costs.evTotalTripCostPkr;

  const handleShareTrip = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      showToast({ title: pr.actions.linkCopied });
    } catch {
      showToast({ title: pr.actions.linkCopied, description: shareUrl });
    }
  };

  const handleSaveTrip = async () => {
    if (!signedInEmail) {
      showToast({ title: pr.actions.signInToSave });
      return;
    }

    setSavingTrip(true);
    try {
      const res = await fetch("/api/trips/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${trip.start.name} to ${trip.destination.name}`,
          startName: trip.start.name,
          startLat: trip.start.latitude,
          startLng: trip.start.longitude,
          endName: trip.destination.name,
          endLat: trip.destination.latitude,
          endLng: trip.destination.longitude,
          variantId: trip.vehicleMode === "catalog" ? trip.variantId : undefined,
          resultJson: {
            verdict: plan.chargingPlan.verdict,
            distanceKm: plan.route.distanceKm,
            stopsCount: plan.chargingPlan.stops.length,
            arrivalSocPercent: plan.chargingPlan.arrivalSocPercent,
          },
        }),
      });
      if (!res.ok) {
        throw new Error("Could not save");
      }
      setSavedTripOnce(true);
      showToast({ title: pr.actions.tripSaved });
    } catch {
      showToast({ title: COPY.errors.genericTitle, description: COPY.errors.genericMessage });
    } finally {
      setSavingTrip(false);
    }
  };

  const verdictStyles = {
    green: {
      card: "border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30",
      badge: "default" as const,
      iconColor: "text-emerald-700 dark:text-emerald-400",
      Icon: CheckCircle2,
    },
    yellow: {
      card: "border-amber-500/50 bg-amber-50/80 dark:bg-amber-950/30",
      badge: "accent" as const,
      iconColor: "text-amber-700 dark:text-amber-400",
      Icon: AlertTriangle,
    },
    red: {
      card: "border-red-500/50 bg-red-50/80 dark:bg-red-950/30",
      badge: "danger" as const,
      iconColor: "text-red-700 dark:text-red-400",
      Icon: AlertOctagon,
    },
  }[plan.chargingPlan.verdict];

  const VerdictIcon = verdictStyles.Icon;

  return (
    <div className="space-y-6">
      {plan.usingApproximateData ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <Info className="h-4 w-4 shrink-0" />
          <span>{pr.approximateDataNotice}</span>
        </div>
      ) : null}

      {/* Top Verdict Card */}
      <Card className={`border-2 shadow-md ${verdictStyles.card}`} data-testid="verdict-card">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={verdictStyles.badge}>
                {pr.verdictBadges[plan.chargingPlan.verdict]}
              </Badge>
              <Badge variant="outline">{pr.outcomeLabels[plan.chargingPlan.outcome]}</Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground">{plan.vehicleSpec.name}</p>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <VerdictIcon className={`mt-1 h-8 w-8 shrink-0 ${verdictStyles.iconColor}`} />
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {plan.verdictHeadline}
                </h1>
                <p className="mt-1 text-base text-foreground/90">{plan.verdictReason}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {[
                    trip.start.name,
                    ...trip.waypoints.map((wp) => `${pr.metrics.viaPrefix} ${wp.name}`),
                    trip.destination.name,
                  ].join(" → ")}{" "}
                  · {COPY.app.disclaimer}
                </p>
              </div>
            </div>

            <div className="shrink-0 space-y-2 rounded-2xl border border-border bg-background/80 p-3 sm:w-60">
              <p className="text-xs font-medium text-muted-foreground">
                {pr.metrics.startedAtLabel}: {trip.currentChargePercent}%
              </p>
              <BatteryGauge
                label={pr.metrics.arrivalChargeLabel}
                chargePercent={Math.max(0, Math.round(plan.chargingPlan.arrivalSocPercent))}
                healthPercent={trip.batteryHealthPercent}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild variant="outline">
              <Link href={`/plan?${editQuery}`}>
                <Pencil className="h-4 w-4" />
                {pr.actions.editTrip}
              </Link>
            </Button>
            <Button type="button" variant="secondary" onClick={handleShareTrip}>
              <Share2 className="h-4 w-4" />
              {pr.actions.shareTrip}
            </Button>
            {signedInEmail ? (
              <Button
                type="button"
                variant="default"
                onClick={handleSaveTrip}
                disabled={savingTrip || savedTripOnce}
              >
                <BookmarkPlus className="h-4 w-4" />
                {savingTrip
                  ? pr.actions.savingTrip
                  : savedTripOnce
                    ? pr.actions.tripSaved
                    : pr.actions.saveTrip}
              </Button>
            ) : (
              <Button asChild variant="ghost">
                <Link href="/garage">
                  <BookmarkPlus className="h-4 w-4" />
                  {pr.actions.signInToSave}
                </Link>
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Key Numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{pr.metrics.distanceLabel}</CardDescription>
            <CardTitle className="text-2xl">{plan.route.distanceKm} km</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            ↑ {plan.simulation.elevationGainM} m / ↓ {plan.simulation.elevationLossM} m
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{pr.metrics.totalTimeLabel}</CardDescription>
            <CardTitle className="text-2xl">{formatDuration(plan.route.totalMinutes)}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {pr.metrics.driveTimeLabel}: {formatDuration(plan.route.driveMinutes)} ·{" "}
            {formatDuration(plan.chargingPlan.totalChargeMinutes)} charging
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{pr.metrics.energyUsedLabel}</CardDescription>
            <CardTitle className="text-2xl">{plan.simulation.totalEnergyKwh} kWh</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {pr.metrics.realRangeLabel}: ~{plan.simulation.realRangeKm} km (
            {Math.round(plan.simulation.averageWhPerKm)} Wh/km)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{pr.metrics.arrivalChargeLabel}</CardDescription>
            <CardTitle className="text-2xl">
              {Math.round(plan.chargingPlan.arrivalSocPercent)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {pr.metrics.weatherLabel}: {plan.weatherSummary.startTempC}°C →{" "}
            {plan.weatherSummary.endTempC}°C
          </CardContent>
        </Card>
      </div>

      {/* EV vs Petrol Cost Comparison */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <Fuel className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-lg">
                {pr.metrics.evCostLabel} vs {pr.metrics.petrolCostLabel}
              </CardTitle>
              <CardDescription>
                {savingsPkr > 0
                  ? `${pr.metrics.savingsLabel}: ${pr.metrics.pkrUnit} ${savingsPkr.toLocaleString()}`
                  : `${pr.metrics.evCostLabel}: ${pr.metrics.pkrUnit} ${plan.costs.evTotalTripCostPkr.toLocaleString()}`}
              </CardDescription>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPetrolEditor((v) => !v)}
          >
            {pr.metrics.petrolSettingsLabel}
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="text-xs text-muted-foreground">{pr.metrics.evCostLabel}</p>
              <p className="mt-1 text-xl font-bold text-primary">
                {pr.metrics.pkrUnit} {plan.costs.evTotalTripCostPkr.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="text-xs text-muted-foreground">
                {pr.metrics.petrolCostLabel} ({petrolKmPerLiter} km/l)
              </p>
              <p className="mt-1 text-xl font-bold">
                {pr.metrics.pkrUnit} {dynamicPetrolCostPkr.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <p className="text-xs text-muted-foreground">{pr.metrics.savingsLabel}</p>
              <p className="mt-1 text-xl font-bold text-primary">
                {pr.metrics.pkrUnit} {Math.max(0, savingsPkr).toLocaleString()}
              </p>
            </div>
          </div>

          {showPetrolEditor ? (
            <div className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="petrol-kmpl">{pr.metrics.petrolKmPerLiterLabel}</Label>
                <Input
                  id="petrol-kmpl"
                  type="number"
                  min={4}
                  max={35}
                  value={petrolKmPerLiter}
                  onChange={(e) => setPetrolKmPerLiter(Number(e.target.value) || 12)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="petrol-price">{pr.metrics.petrolPriceLabel}</Label>
                <Input
                  id="petrol-price"
                  type="number"
                  min={50}
                  max={1000}
                  value={petrolPrice}
                  onChange={(e) => setPetrolPrice(Number(e.target.value) || 255)}
                />
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Map + Elevation/Battery Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        <TripRouteMap
          startName={trip.start.name}
          destinationName={trip.destination.name}
          startCoords={trip.start}
          destinationCoords={trip.destination}
          plan={plan}
        />
        <ElevationBatteryChart data={plan.chargingPlan.timelineProfile} />
      </div>

      {/* Step-by-step Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>{pr.timeline.title}</CardTitle>
          <CardDescription>{pr.timeline.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {plan.timeline.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-border p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                    {item.kind === "charge" ? (
                      <Zap className="h-4 w-4" />
                    ) : (
                      <MapPin className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-muted-foreground">{item.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm sm:justify-end">
                  <Badge variant="outline">{item.distanceKm} km</Badge>
                  <span className="text-muted-foreground">
                    {pr.timeline.arriveLabel} {item.arrivalTimeLabel} (
                    {Math.round(item.socArrivePercent)}%)
                  </span>
                  {item.departureTimeLabel && item.socLeavePercent !== undefined ? (
                    <Badge variant="default">
                      {pr.timeline.leaveLabel} {item.departureTimeLabel} (
                      {Math.round(item.socLeavePercent)}%)
                    </Badge>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Relative's House Charging Card */}
      {plan.relativeHouseEstimate ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                <Home className="h-5 w-5" />
              </span>
              <div>
                <CardTitle>{pr.relativeHouse.title}</CardTitle>
                <CardDescription>{pr.relativeHouse.subtitle}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {plan.relativeHouseEstimate.chargingType === "none" ? (
              <p className="text-sm text-muted-foreground">{pr.relativeHouse.noneNote}</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-muted/50 p-4">
                  <p className="text-xs text-muted-foreground">{pr.relativeHouse.powerLabel}</p>
                  <p className="mt-1 text-xl font-bold">{plan.relativeHouseEstimate.powerKw} kW</p>
                </div>
                <div className="rounded-xl bg-muted/50 p-4">
                  <p className="text-xs text-muted-foreground">
                    {pr.relativeHouse.overnightGainLabel}
                  </p>
                  <p className="mt-1 text-xl font-bold text-primary">
                    +{plan.relativeHouseEstimate.socGainedOvernightPercent}% (+
                    {plan.relativeHouseEstimate.kwhGainedOvernight} kWh)
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {pr.relativeHouse.loadSheddingNotePrefix}{" "}
                    {plan.relativeHouseEstimate.loadSheddingHours}{" "}
                    {pr.relativeHouse.loadSheddingNoteSuffix}
                  </p>
                </div>
                <div className="rounded-xl bg-muted/50 p-4">
                  <p className="text-xs text-muted-foreground">{pr.relativeHouse.timeTo80Label}</p>
                  <p className="mt-1 text-xl font-bold">
                    {plan.relativeHouseEstimate.hoursTo80Percent ?? 0} hrs
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Danger Zones + Point of No Return */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-foreground">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <CardTitle>{pr.warnings.title}</CardTitle>
              <CardDescription>{pr.warnings.subtitle}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-accent bg-accent-soft/50 p-4">
            <div className="flex items-center gap-2 font-semibold text-accent-soft-foreground">
              <Compass className="h-4 w-4" />
              <span>{pr.warnings.pnrTitle}</span>
            </div>
            <p className="mt-1 text-sm text-foreground">{plan.pointOfNoReturn.message}</p>
          </div>

          {plan.warnings.length === 0 ? (
            <div className="rounded-2xl border border-border p-4">
              <p className="font-medium">{pr.warnings.noneTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{pr.warnings.noneBody}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {plan.warnings.map((warning) => (
                <li
                  key={warning.id}
                  className="flex flex-col gap-1 rounded-2xl border border-border p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        warning.severity === "danger"
                          ? "danger"
                          : warning.severity === "careful"
                            ? "accent"
                            : "outline"
                      }
                    >
                      {pr.warnings.severityLabels[warning.severity]}
                    </Badge>
                    <span className="font-semibold">{warning.title}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{warning.message}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Plan B Card */}
      <Card>
        <CardHeader>
          <CardTitle>{pr.planB.title}</CardTitle>
          <CardDescription>{pr.planB.subtitle}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {plan.planB.items.map((item) => (
              <div key={item.id} className="space-y-3 rounded-2xl border border-border p-4">
                <p className="font-semibold">{item.sectionTitle}</p>
                {item.nearestHotel ? (
                  <div className="flex items-start gap-2 text-sm">
                    <HotelIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="font-medium">
                        {pr.planB.hotelLabel}: {item.nearestHotel.name} ({item.nearestHotel.city})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.nearestHotel.chargerType} · {item.nearestHotel.distanceKm} km away ·{" "}
                        {item.nearestHotel.notes}
                      </p>
                    </div>
                  </div>
                ) : null}

                {item.nearestTown ? (
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{pr.planB.townLabel}:</strong>{" "}
                    {item.nearestTown.name} ({item.nearestTown.region},{" "}
                    {item.nearestTown.distanceKm} km)
                  </p>
                ) : null}

                {item.offRouteCharger ? (
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{pr.planB.offRouteChargerLabel}:</strong>{" "}
                    {item.offRouteCharger.name} ({item.offRouteCharger.maxPowerKw} kW,{" "}
                    {item.offRouteCharger.distanceKm} km off route)
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-muted/50 p-4">
              <p className="font-semibold">{pr.planB.portableTipTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{plan.planB.portableChargerTip}</p>
            </div>

            <div className="rounded-2xl bg-muted/50 p-4">
              <div className="flex items-center gap-2 font-semibold">
                <PhoneCall className="h-4 w-4 text-primary" />
                <span>{pr.planB.emergencyTitle}</span>
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {plan.planB.emergencyContacts.map((contact) => (
                  <li key={contact.id}>
                    <strong>{contact.label}:</strong> {contact.number}{" "}
                    <span className="text-xs text-muted-foreground">({contact.note})</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>
    </div>
  );
}

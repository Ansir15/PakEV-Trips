import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Compass, Pencil } from "lucide-react";
import { BatteryGauge } from "@/components/battery-gauge";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import {
  decodeTripStateFromQuery,
  encodeTripStateToQuery,
} from "@/features/trip-planner/url-state";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export const metadata: Metadata = {
  title: `${COPY.planResult.title} — ${COPY.app.name}`,
};

interface PlanResultPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function PlanResultContent({ searchParams }: PlanResultPageProps) {
  await connection();
  const rawParams = await searchParams;
  const decoded = decodeTripStateFromQuery(rawParams);
  const trip = decoded.data;

  const variants = await getCatalogAdapter().listVehicles();
  const matchedVariant =
    trip.vehicleMode === "catalog" && trip.variantId
      ? variants.find((v) => v.id === trip.variantId)
      : undefined;

  const vehicleSummary = matchedVariant
    ? `${matchedVariant.make} ${matchedVariant.model} — ${matchedVariant.variant} (${matchedVariant.batteryKwhUsable} ${COPY.vehiclePicker.kwhUnit})`
    : trip.manualVehicle
      ? `${trip.manualVehicle.name} (${trip.manualVehicle.batteryKwhUsable} ${COPY.vehiclePicker.kwhUnit})`
      : COPY.vehiclePicker.selectedTitle;

  const editQuery = encodeTripStateToQuery(trip).toString();
  const pr = COPY.planResult;
  const tf = COPY.tripForm;

  return (
    <div className="space-y-6">
      {!decoded.isValid && decoded.hasParams ? (
        <div className="rounded-2xl border border-accent bg-accent-soft/70 p-4 text-accent-soft-foreground">
          <p className="font-semibold">{pr.invalidLinkTitle}</p>
          <p className="mt-1 text-sm">{pr.invalidLinkBody}</p>
        </div>
      ) : null}

      <Card className="shadow-md">
        <CardHeader className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </span>
            <Badge variant="accent">{pr.badge}</Badge>
          </div>
          <CardTitle as="h1" className="text-2xl font-bold sm:text-3xl">
            {pr.title}
          </CardTitle>
          <CardDescription className="text-base sm:text-lg">{pr.subtitle}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <BatteryGauge
              chargePercent={trip.currentChargePercent}
              healthPercent={trip.batteryHealthPercent}
              label={tf.currentChargeLabel}
              healthLabel={tf.batteryHealthLabel}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pr.vehicleLabel}</p>
              <p className="mt-1 font-semibold text-foreground">{vehicleSummary}</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pr.batteryLabel}</p>
              <p className="mt-1 font-semibold text-foreground">
                {trip.currentChargePercent}% · {tf.batteryHealthLabel} {trip.batteryHealthPercent}%
                · {tf.minArrivalLabel}: {trip.minArrivalPercent}%
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pr.routeLabel}</p>
              <p className="mt-1 font-semibold text-foreground">
                {trip.start.name} → {trip.destination.name}
              </p>
              {trip.waypoints.length > 0 ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {pr.waypointsLabel}: {trip.waypoints.map((w) => w.name).join(" · ")}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pr.departureLabel}</p>
              <p className="mt-1 font-semibold text-foreground">{trip.departureAt}</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pr.drivingLabel}</p>
              <p className="mt-1 font-semibold text-foreground">
                {tf.speedOptions[trip.speedStyle]} · {tf.acOptions[trip.acMode]} · {trip.passengers}{" "}
                {tf.passengersLabel.toLowerCase()} · {tf.luggageOptions[trip.luggage]}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pr.chargingLabel}</p>
              <p className="mt-1 font-semibold text-foreground">
                {trip.connectors.join(", ")} · {trip.maxStopMinutes} {tf.minutesUnit}
              </p>
              {trip.isRelativeHouse ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {pr.relativeHouseSummary}:{" "}
                  {tf.relativeChargingOptions[trip.relativeHouseCharging.chargingType]} (
                  {trip.relativeHouseCharging.socketAmps}A,{" "}
                  {trip.relativeHouseCharging.loadSheddingHours} {tf.relativeHoursSuffix})
                </p>
              ) : null}
            </div>
          </div>

          <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>

          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={`/plan?${editQuery}`}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>{COPY.buttons.editTripInputs}</span>
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/">
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                <span>{COPY.buttons.backToHome}</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PlanResultPage({ searchParams }: PlanResultPageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-12"
      >
        <Suspense
          fallback={
            <Card className="p-6 space-y-4">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </Card>
          }
        >
          <PlanResultContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

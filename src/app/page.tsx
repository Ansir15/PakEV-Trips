import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  CarFront,
  CloudSun,
  LogIn,
  MapPin,
  Route,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { BatteryGauge } from "@/components/battery-gauge";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { SectionHeader } from "@/components/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import { summarizeDestinationsWithChargers } from "@/features/chargers/queries";
import { getCatalogAdapter } from "@/server/adapters/catalog";

const STEP_ICONS = [CarFront, Route, BatteryCharging] as const;

const FEATURE_ICONS = {
  "real-range": BatteryCharging,
  "charging-stops": Zap,
  "danger-zones": AlertTriangle,
  "plan-b": ShieldCheck,
  "hills-weather": CloudSun,
  "mobile-offline": Smartphone,
} as const;

const FEATURED_DESTINATION_IDS = new Set([
  "lahore",
  "islamabad",
  "murree",
  "naran",
  "hunza",
  "karachi",
]);

async function FeaturedDestinationsContent() {
  const catalog = getCatalogAdapter();
  const [vehicles, stations, destinations] = await Promise.all([
    catalog.listVehicles(),
    catalog.listChargingStations(),
    catalog.listDestinations(),
  ]);

  const enrichedDestinations = summarizeDestinationsWithChargers(destinations, stations);
  const featuredDestinations = enrichedDestinations.filter((destination) =>
    FEATURED_DESTINATION_IDS.has(destination.id),
  );
  const { destinations: destinationsCopy } = COPY.sections;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Badge variant="default">
          {vehicles.length} {destinationsCopy.vehiclesReadyLabel}
        </Badge>
        <Badge variant="default">
          {stations.length} {destinationsCopy.chargersMappedLabel}
        </Badge>
        <Badge variant="default">
          {destinations.length} {destinationsCopy.destinationsLoadedLabel}
        </Badge>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {featuredDestinations.map((destination) => {
          const hasChargers = destination.nearbyChargerCount > 0;
          const chargerUnit =
            destination.nearbyChargerCount === 1
              ? destinationsCopy.chargerSingular
              : destinationsCopy.chargerPlural;

          return (
            <Link
              key={destination.id}
              href={`/destinations/${destination.slug}`}
              className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Card className="flex h-full flex-col justify-between transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={destination.category === "mountain" ? "accent" : "default"}>
                      {destinationsCopy.categories[destination.category]}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {destination.altitudeM} {destinationsCopy.elevationUnit}
                    </span>
                  </div>
                  <CardTitle className="flex items-center justify-between gap-2 pt-1">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{destination.name}</span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </CardTitle>
                  <CardDescription className="text-sm">{destination.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 border-t border-border/70 pt-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {hasChargers
                        ? `${destination.nearbyChargerCount} ${chargerUnit}`
                        : destinationsCopy.noChargerLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-muted-foreground">
                    <span>
                      {destinationsCopy.winterLowPrefix}: {destination.typicalLowTempC}
                      {destinationsCopy.tempUnit}
                    </span>
                    {hasChargers ? (
                      <span className="font-medium text-primary">
                        {destination.hasFastChargerNearby
                          ? destinationsCopy.fastBadge
                          : destinationsCopy.slowBadge}
                      </span>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </>
  );
}

export default function HomePage() {
  const { howItWorks, features, destinations: destinationsCopy, finalCta } = COPY.sections;
  const { sampleCard } = COPY.hero;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-6 lg:col-span-7">
              <Badge variant="accent">{COPY.hero.eyebrow}</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-tight">
                {COPY.hero.title}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                {COPY.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link href="/plan">
                    <span>{COPY.buttons.planTrip}</span>
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/login">
                    <LogIn className="h-5 w-5" aria-hidden="true" />
                    <span>{COPY.buttons.signInOrCreateAccount}</span>
                  </Link>
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">{COPY.hero.secondaryNote}</p>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-border bg-card shadow-md">
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="primary">{sampleCard.badge}</Badge>
                    <span className="text-sm font-medium text-muted-foreground">
                      {sampleCard.vehicleLine}
                    </span>
                  </div>
                  <CardTitle as="h2" className="text-2xl leading-snug">
                    {sampleCard.resultHeadline}
                  </CardTitle>
                  <CardDescription>{sampleCard.stopsLine}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <BatteryGauge
                    chargePercent={34}
                    healthPercent={96}
                    label={sampleCard.chargeLabel}
                    healthLabel={sampleCard.healthLabel}
                  />
                  <div className="rounded-xl bg-accent-soft/60 px-4 py-3 text-sm text-accent-soft-foreground">
                    {sampleCard.planBHint}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* How it works (3 steps) */}
        <section
          id="how-it-works"
          className="scroll-mt-24 border-t border-border bg-card/50 py-14 sm:py-16"
        >
          <div className="mx-auto w-full max-w-5xl space-y-8 px-4 sm:px-6">
            <SectionHeader title={howItWorks.title} description={howItWorks.subtitle} />
            <div className="grid gap-5 md:grid-cols-3">
              {howItWorks.steps.map((item, idx) => {
                const StepIcon = STEP_ICONS[idx] ?? CarFront;
                return (
                  <Card key={item.step} className="h-full">
                    <CardHeader className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-primary-foreground">
                          {item.step}
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                          <StepIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                      </div>
                      <CardTitle>{item.title}</CardTitle>
                      <CardDescription>{item.description}</CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Key features (6 small cards) */}
        <section id="features" className="scroll-mt-24 border-t border-border py-14 sm:py-16">
          <div className="mx-auto w-full max-w-5xl space-y-8 px-4 sm:px-6">
            <SectionHeader title={features.title} description={features.subtitle} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.items.map((item) => {
                const Icon =
                  FEATURE_ICONS[item.id as keyof typeof FEATURE_ICONS] ?? BatteryCharging;
                const isWarning = item.id === "danger-zones";

                return (
                  <Card key={item.id} className="h-full">
                    <CardHeader className="space-y-2.5">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                          isWarning
                            ? "bg-accent-soft text-accent-soft-foreground"
                            : "bg-secondary text-primary"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <CardTitle className="text-lg">{item.title}</CardTitle>
                      <CardDescription className="text-sm sm:text-base">
                        {item.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Popular EV-friendly destinations (preview) */}
        <section
          id="destinations"
          className="scroll-mt-24 border-t border-border bg-card/50 py-14 sm:py-16"
        >
          <div className="mx-auto w-full max-w-5xl space-y-8 px-4 sm:px-6">
            <SectionHeader title={destinationsCopy.title} description={destinationsCopy.subtitle} />

            <Suspense
              fallback={
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <Skeleton className="h-52 rounded-2xl" />
                  <Skeleton className="h-52 rounded-2xl" />
                  <Skeleton className="h-52 rounded-2xl" />
                </div>
              }
            >
              <FeaturedDestinationsContent />
            </Suspense>

            <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>
          </div>
        </section>

        {/* Final call-to-action */}
        <section className="border-t border-border py-14 sm:py-16">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <Card className="border-primary/20 bg-secondary/40 shadow-sm">
              <CardContent className="flex flex-col items-start justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {finalCta.title}
                  </h2>
                  <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                    {finalCta.subtitle}
                  </p>
                  <p className="text-sm font-medium text-muted-foreground">
                    {finalCta.note} · {COPY.app.disclaimer}
                  </p>
                </div>
                <Button asChild size="lg" className="shrink-0">
                  <Link href="/plan">
                    <span>{COPY.buttons.planTrip}</span>
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

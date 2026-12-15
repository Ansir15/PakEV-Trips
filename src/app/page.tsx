import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Compass,
  MapPin,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { BatteryGauge } from "@/components/battery-gauge";
import { FadeIn } from "@/components/fade-in";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import { formatVehicleDisplayName } from "@/features/vehicles/queries";
import { getCatalogAdapter } from "@/server/adapters/catalog";

const HIGHLIGHT_ICONS = {
  "real-range": BatteryCharging,
  "charging-stops": Zap,
  "danger-zones": AlertTriangle,
  "plan-b": ShieldCheck,
} as const;

export default async function HomePage() {
  const catalog = getCatalogAdapter();
  const [vehicles, stations, destinations] = await Promise.all([
    catalog.listVehicles(),
    catalog.listChargingStations(),
    catalog.listDestinations(),
  ]);

  const sampleVehicles = vehicles.slice(0, 4);
  const sampleStations = stations.slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-card/80 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            aria-label={COPY.nav.homeLabel}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-foreground"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>{COPY.app.name}</span>
          </Link>

          <div className="flex items-center gap-3">
            <Badge variant="default" className="hidden sm:inline-flex">
              {COPY.nav.offlineReadyBadge}
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <FadeIn>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-6 lg:col-span-7">
                <Badge variant="accent">{COPY.hero.eyebrow}</Badge>
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-tight">
                  {COPY.hero.title}
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                  {COPY.hero.subtitle}
                </p>

                <div className="flex flex-col items-start gap-3 pt-1 sm:flex-row sm:items-center">
                  <Button asChild size="lg">
                    <a href="#database-preview">
                      <span>{COPY.hero.primaryAction}</span>
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </a>
                  </Button>
                  <p className="text-sm text-muted-foreground">{COPY.hero.secondaryNote}</p>
                </div>
              </div>

              <div className="lg:col-span-5">
                <Card className="border-border/80 bg-card shadow-md">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{COPY.preview.estimateBadge}</Badge>
                      <span className="text-sm font-medium text-muted-foreground">
                        {sampleVehicles[0]?.make} {sampleVehicles[0]?.model}
                      </span>
                    </div>
                    <CardTitle className="pt-2 text-2xl">
                      {sampleVehicles[0]?.realWorldRangeKm} {COPY.preview.realRangeUnit}
                    </CardTitle>
                    <CardDescription>{COPY.app.disclaimer}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <BatteryGauge
                      percent={85}
                      label={`${sampleVehicles[0]?.batteryCapacityKwh ?? 60.5} ${COPY.preview.batteryUnit}`}
                    />
                    <div className="rounded-xl bg-muted/70 p-4 text-sm text-muted-foreground">
                      <p className="font-semibold text-foreground">
                        {COPY.preview.comingSoonBannerTitle}
                      </p>
                      <p className="mt-1 leading-relaxed">{COPY.preview.comingSoonBannerText}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </FadeIn>
        </section>

        {/* Value highlights */}
        <section className="border-t border-border bg-card/50 py-12 sm:py-16">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {COPY.highlights.sectionTitle}
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {COPY.highlights.items.map((item, idx) => {
                const Icon =
                  HIGHLIGHT_ICONS[item.id as keyof typeof HIGHLIGHT_ICONS] ?? BatteryCharging;
                const isDanger = item.id === "danger-zones";

                return (
                  <FadeIn key={item.id} delay={idx * 0.05}>
                    <Card className="h-full">
                      <CardHeader>
                        <div
                          className={`mb-2 flex h-11 w-11 items-center justify-center rounded-xl ${
                            isDanger
                              ? "bg-accent-soft text-accent-soft-foreground"
                              : "bg-secondary text-primary"
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <CardTitle>{item.title}</CardTitle>
                        <CardDescription>{item.description}</CardDescription>
                      </CardHeader>
                    </Card>
                  </FadeIn>
                );
              })}
            </div>
          </div>
        </section>

        {/* Database & Seed Preview */}
        <section id="database-preview" className="border-t border-border py-12 sm:py-16">
          <div className="mx-auto w-full max-w-5xl space-y-10 px-4 sm:px-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {COPY.preview.sectionTitle}
              </h2>
              <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
                {COPY.preview.sectionSubtitle}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardDescription>{COPY.preview.vehiclesLabel}</CardDescription>
                  <CardTitle className="text-4xl font-bold text-primary">
                    {vehicles.length}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{COPY.preview.vehiclesHelper}</p>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>{COPY.preview.chargersLabel}</CardDescription>
                  <CardTitle className="text-4xl font-bold text-primary">
                    {stations.length}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{COPY.preview.chargersHelper}</p>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>{COPY.preview.routesLabel}</CardDescription>
                  <CardTitle className="text-4xl font-bold text-primary">
                    {destinations.length}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{COPY.preview.routesHelper}</p>
                </CardHeader>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Sample Vehicles */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-foreground">
                  {COPY.preview.sampleVehiclesTitle}
                </h3>
                <div className="space-y-3">
                  {sampleVehicles.map((vehicle) => (
                    <Card key={vehicle.id}>
                      <CardContent className="flex items-center justify-between gap-4 p-5">
                        <div className="space-y-1">
                          <p className="font-semibold text-foreground">
                            {formatVehicleDisplayName(vehicle)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {COPY.vehicleCategories[vehicle.category]} ·{" "}
                            {vehicle.batteryCapacityKwh} {COPY.preview.batteryUnit}
                          </p>
                        </div>
                        <Badge variant="default" className="shrink-0">
                          {vehicle.realWorldRangeKm} {COPY.preview.realRangeUnit}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>
              </div>

              {/* Sample Charging Stops */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-foreground">
                  {COPY.preview.sampleChargersTitle}
                </h3>
                <div className="space-y-3">
                  {sampleStations.map((station) => (
                    <Card key={station.id}>
                      <CardContent className="space-y-2 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2">
                            <MapPin
                              className="mt-1 h-4 w-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-semibold text-foreground">{station.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {station.city} · {station.corridor}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant={station.status === "operational" ? "default" : "accent"}
                            className="shrink-0"
                          >
                            {station.maxPowerKw} {COPY.preview.powerUnit} ·{" "}
                            {COPY.status[station.status]}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {COPY.preview.planBPrefix}
                          </span>{" "}
                          {station.planBNotes}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card/60 py-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-semibold text-foreground">{COPY.footer.copyright}</p>
          <p>{COPY.footer.note}</p>
        </div>
      </footer>
    </div>
  );
}

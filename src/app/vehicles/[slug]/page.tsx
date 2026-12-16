import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BatteryCharging, Zap } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleIllustration } from "@/components/vehicle-illustration";
import { COPY } from "@/content/copy";
import { getCatalogAdapter } from "@/server/adapters/catalog";

interface VehicleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const vehicles = await getCatalogAdapter().listVehicles();
  return vehicles.map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: VehicleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getCatalogAdapter().getVehicleBySlug(slug);
  if (!vehicle) {
    return { title: COPY.app.name };
  }
  return {
    title: `${vehicle.make} ${vehicle.model} — ${COPY.app.name}`,
    description: vehicle.notes,
  };
}

async function VehicleDetailContent({ params }: VehicleDetailPageProps) {
  const { slug } = await params;
  const vehicle = await getCatalogAdapter().getVehicleBySlug(slug);

  if (!vehicle) {
    notFound();
  }

  const vp = COPY.vehiclesPage;
  const pickerCopy = COPY.vehiclePicker;

  return (
    <Card className="w-full shadow-md">
      <CardHeader className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <VehicleIllustration
              vehicleType={vehicle.vehicleType}
              imageUrl={vehicle.imageUrl}
              alt={`${vehicle.make} ${vehicle.model}`}
            />
            <div>
              <Badge variant="default">{COPY.vehicleCategories[vehicle.vehicleType]}</Badge>
              <CardTitle as="h1" className="mt-2 text-2xl font-bold sm:text-3xl">
                {vehicle.make} {vehicle.model}
              </CardTitle>
              <p className="text-base font-medium text-muted-foreground">{vehicle.variant}</p>
            </div>
          </div>

          <Badge variant="primary" className="px-4 py-1.5 text-base">
            {vp.realRangePrefix} {vehicle.realWorldRangeKm} {pickerCopy.kmUnit}
          </Badge>
        </div>

        <CardDescription className="text-base">{vehicle.notes}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <BatteryCharging className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{pickerCopy.batterySizeLabel}</span>
            </p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {vehicle.batteryKwhUsable} {pickerCopy.kwhUnit}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{pickerCopy.officialRangeLabel}</p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {vehicle.officialRangeKm} {pickerCopy.kmUnit}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Zap className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{vp.fastChargePrefix}</span>
            </p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {vehicle.maxDcKw} {pickerCopy.kwUnit}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{vp.acChargePrefix}</p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {vehicle.maxAcKw} {pickerCopy.kwUnit}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{vp.drivetrainLabel}</p>
            <p className="mt-1 font-semibold text-foreground">
              {vp.drivetrainLabels[vehicle.drivetrain]}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{vp.weightLabel}</p>
            <p className="mt-1 font-semibold text-foreground">
              {vehicle.weightKg} {pickerCopy.kgUnit}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{vp.heatPumpLabel}</p>
            <p className="mt-1 font-semibold text-foreground">
              {vehicle.hasHeatPump ? COPY.tripForm.yesLabel : COPY.tripForm.noLabel}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{vp.yearsLabel}</p>
            <p className="mt-1 font-semibold text-foreground">
              {vehicle.yearFrom} – {vehicle.yearTo ?? vp.presentLabel}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-foreground">{vp.connectorsHeading}</p>
          <div className="flex flex-wrap gap-2">
            {vehicle.connectorTypes.map((connector) => (
              <Badge key={connector} variant="outline">
                {connector}
              </Badge>
            ))}
          </div>
        </div>

        <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>

        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href={`/plan?vm=catalog&v=${encodeURIComponent(vehicle.id)}`}>
              <span>{COPY.buttons.planWithVehicle}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Button>

          <Button asChild size="lg" variant="outline">
            <Link href="/vehicles">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              <span>{COPY.buttons.backToVehicles}</span>
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function VehicleDetailPage({ params }: VehicleDetailPageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-10 sm:px-6 sm:py-14"
      >
        <Suspense
          fallback={
            <Card className="w-full space-y-4 p-6">
              <Skeleton className="h-16 w-48" />
              <Skeleton className="h-40 w-full" />
            </Card>
          }
        >
          <VehicleDetailContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

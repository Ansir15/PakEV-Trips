import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin, Mountain, ThermometerSnowflake } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import { getCatalogAdapter } from "@/server/adapters/catalog";

interface DestinationPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const destinations = await getCatalogAdapter().listDestinations();
  return destinations.map((destination) => ({ slug: destination.slug }));
}

export async function generateMetadata({ params }: DestinationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const destination = await getCatalogAdapter().getDestinationBySlug(slug);
  if (!destination) {
    return { title: COPY.app.name };
  }
  return {
    title: `${destination.name} — ${COPY.app.name}`,
    description: destination.description,
  };
}

async function DestinationContent({ params }: DestinationPageProps) {
  const { slug } = await params;
  const destination = await getCatalogAdapter().getDestinationBySlug(slug);

  if (!destination) {
    notFound();
  }

  const { destinations: destinationsCopy } = COPY.sections;
  const { destinationDetail } = COPY;

  return (
    <Card className="w-full shadow-md">
      <CardHeader className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant={destination.category === "mountain" ? "accent" : "default"}>
            {destinationsCopy.categories[destination.category]}
          </Badge>
          <span className="text-sm font-medium text-muted-foreground">{destination.region}</span>
        </div>

        <CardTitle as="h1" className="flex items-center gap-2.5 text-2xl font-bold sm:text-3xl">
          <MapPin className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          <span>{destination.name}</span>
        </CardTitle>

        <CardDescription className="text-base sm:text-lg">
          {destination.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{destinationDetail.regionLabel}</p>
            <p className="mt-1 text-base font-semibold text-foreground">{destination.region}</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mountain className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{destinationDetail.altitudeLabel}</span>
            </p>
            <p className="mt-1 text-base font-semibold text-foreground">
              {destination.altitudeM} {destinationsCopy.elevationUnit}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <ThermometerSnowflake className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{destinationDetail.winterLowLabel}</span>
            </p>
            <p className="mt-1 text-base font-semibold text-foreground">
              {destination.typicalLowTempC}
              {destinationsCopy.tempUnit}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">{destinationDetail.bestSeasonLabel}</p>
            <p className="mt-1 text-base font-semibold text-foreground">{destination.bestSeason}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href={`/plan?tslug=${encodeURIComponent(destination.slug)}`}>
              <span>{COPY.buttons.planHere}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Button>

          <Button asChild size="lg" variant="outline">
            <Link href="/#destinations">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              <span>{COPY.buttons.back}</span>
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DestinationDetailPage({ params }: DestinationPageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-14 sm:px-6"
      >
        <Suspense
          fallback={
            <Card className="w-full p-6">
              <div className="space-y-4">
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-9 w-64" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-11 w-32" />
              </div>
            </Card>
          }
        >
          <DestinationContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

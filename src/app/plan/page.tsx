import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { SectionHeader } from "@/components/section-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import { TripPlannerForm } from "@/features/trip-planner/components/trip-planner-form";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export const metadata: Metadata = {
  title: `${COPY.tripForm.pageTitle} — ${COPY.app.name}`,
  description: COPY.tripForm.pageSubtitle,
};

async function PlanFormLoader() {
  const catalog = getCatalogAdapter();
  const [brands, models, variants, destinations] = await Promise.all([
    catalog.listBrands(),
    catalog.listModels(),
    catalog.listVehicles(),
    catalog.listDestinations(),
  ]);

  return (
    <TripPlannerForm
      brands={brands}
      models={models}
      variants={variants}
      destinations={destinations}
    />
  );
}

export default function PlanPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-12"
      >
        <SectionHeader
          as="h1"
          title={COPY.tripForm.pageTitle}
          description={COPY.tripForm.pageSubtitle}
        />

        <Suspense
          fallback={
            <Card className="p-6 space-y-4">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-32 w-full" />
            </Card>
          }
        >
          <PlanFormLoader />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

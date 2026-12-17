import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { SectionHeader } from "@/components/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import { VehiclesCatalogClient } from "@/features/vehicles/components/vehicles-catalog-client";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export const metadata: Metadata = {
  title: `${COPY.vehiclesPage.title} — ${COPY.app.name}`,
  description: COPY.vehiclesPage.subtitle,
};

async function VehiclesCatalogLoader() {
  const catalog = getCatalogAdapter();
  const [brands, vehicles] = await Promise.all([catalog.listBrands(), catalog.listVehicles()]);

  return <VehiclesCatalogClient brands={brands} vehicles={vehicles} />;
}

export default function VehiclesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-12"
      >
        <SectionHeader
          as="h1"
          title={COPY.vehiclesPage.title}
          description={COPY.vehiclesPage.subtitle}
        />
        <Suspense
          fallback={
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-56 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
            </div>
          }
        >
          <VehiclesCatalogLoader />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { SectionHeader } from "@/components/section-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import { GarageManager } from "@/features/garage/components/garage-manager";
import { getAuthAdapter } from "@/server/adapters/auth";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export const metadata: Metadata = {
  title: `${COPY.garage.pageTitle} — ${COPY.app.name}`,
  description: COPY.garage.pageSubtitle,
};

async function GarageLoader() {
  const catalog = getCatalogAdapter();
  const [brands, models, variants, initialUser] = await Promise.all([
    catalog.listBrands(),
    catalog.listModels(),
    catalog.listVehicles(),
    getAuthAdapter().getCurrentUser(),
  ]);

  return (
    <GarageManager brands={brands} models={models} variants={variants} initialUser={initialUser} />
  );
}

export default function GaragePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-12"
      >
        <SectionHeader
          as="h1"
          title={COPY.garage.pageTitle}
          description={COPY.garage.pageSubtitle}
        />

        <Suspense
          fallback={
            <Card className="p-6 space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-24 w-full" />
            </Card>
          }
        >
          <GarageLoader />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

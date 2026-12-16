import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";
import {
  computeServerTripPlan,
  type ComputedTripPlan,
} from "@/features/trip-planner/engine/compute-trip-plan";
import { TripResultView } from "@/features/trip-planner/components/trip-result-view";
import {
  decodeTripStateFromQuery,
  encodeTripStateToQuery,
} from "@/features/trip-planner/url-state";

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
  const editQuery = encodeTripStateToQuery(trip).toString();
  const pr = COPY.planResult;

  let plan: ComputedTripPlan | null = null;
  try {
    plan = await computeServerTripPlan(trip);
  } catch {
    plan = null;
  }

  if (!plan) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <div>
              <CardTitle>{pr.errorTitle}</CardTitle>
              <CardDescription>{pr.errorBody}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href={`/plan?${editQuery}`}>{pr.actions.editTrip}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {!decoded.isValid && decoded.hasParams ? (
        <div className="rounded-2xl border border-accent bg-accent-soft/70 p-4 text-accent-soft-foreground">
          <p className="font-semibold">{pr.invalidLinkTitle}</p>
          <p className="mt-1 text-sm">{pr.invalidLinkBody}</p>
        </div>
      ) : null}

      <TripResultView trip={trip} editQuery={editQuery} plan={plan} />
    </div>
  );
}

function PlanResultSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Card>
        <CardHeader>
          <CardTitle>{COPY.planResult.loadingTitle}</CardTitle>
          <CardDescription>{COPY.planResult.loadingBody}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-4">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </CardContent>
      </Card>
    </div>
  );
}

export default function PlanResultPage(props: PlanResultPageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8"
      >
        <Suspense fallback={<PlanResultSkeleton />}>
          <PlanResultContent searchParams={props.searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

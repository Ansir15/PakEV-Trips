import Link from "next/link";
import { COPY } from "@/content/copy";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/60 py-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="text-base font-semibold text-foreground">{COPY.footer.copyright}</p>
          <p>{COPY.footer.note}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/plan"
            className="inline-flex min-h-10 items-center font-medium hover:text-foreground"
          >
            {COPY.nav.planTrip}
          </Link>
          <Link
            href="/vehicles"
            className="inline-flex min-h-10 items-center font-medium hover:text-foreground"
          >
            {COPY.nav.vehicles}
          </Link>
          <Link
            href="/garage"
            className="inline-flex min-h-10 items-center font-medium hover:text-foreground"
          >
            {COPY.nav.garage}
          </Link>
          <Link
            href="/#how-it-works"
            className="inline-flex min-h-10 items-center font-medium hover:text-foreground"
          >
            {COPY.nav.howItWorks}
          </Link>
          <Link
            href="/#features"
            className="inline-flex min-h-10 items-center font-medium hover:text-foreground"
          >
            {COPY.nav.features}
          </Link>
          <Link
            href="/#destinations"
            className="inline-flex min-h-10 items-center font-medium hover:text-foreground"
          >
            {COPY.nav.destinations}
          </Link>
        </div>
      </div>
    </footer>
  );
}

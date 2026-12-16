import Link from "next/link";
import { Compass } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { COPY } from "@/content/copy";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          aria-label={COPY.nav.homeLabel}
          className="flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>{COPY.app.name}</span>
        </Link>

        <nav aria-label={COPY.nav.primaryNavLabel} className="hidden items-center gap-1 md:flex">
          <Link
            href="/#how-it-works"
            className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {COPY.nav.howItWorks}
          </Link>
          <Link
            href="/#features"
            className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {COPY.nav.features}
          </Link>
          <Link
            href="/#destinations"
            className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {COPY.nav.destinations}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

import Link from "next/link";
import { Compass } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { COPY } from "@/content/copy";

export function Navbar() {
  return (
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
  );
}

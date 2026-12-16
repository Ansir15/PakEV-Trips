"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { COPY } from "@/content/copy";

const SECTION_LINKS = [
  { id: "how-it-works", label: COPY.nav.howItWorks },
  { id: "features", label: COPY.nav.features },
  { id: "destinations", label: COPY.nav.destinations },
] as const;

const PAGE_LINKS = [
  { href: "/plan", label: COPY.nav.planTrip },
  { href: "/vehicles", label: COPY.nav.vehicles },
  { href: "/garage", label: COPY.nav.garage },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [menuOpen, setMenuOpen] = React.useState(false);

  const getSectionHref = (id: string) => (isHome ? `#${id}` : `/#${id}`);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          aria-label={COPY.nav.homeLabel}
          onClick={() => setMenuOpen(false)}
          className="flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>{COPY.app.name}</span>
        </Link>

        <nav aria-label={COPY.nav.primaryNavLabel} className="hidden items-center gap-1 lg:flex">
          {SECTION_LINKS.map((item) =>
            isHome ? (
              <a
                key={item.id}
                href={getSectionHref(item.id)}
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.id}
                href={getSectionHref(item.id)}
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ),
          )}
          {PAGE_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold transition-colors ${
                  active ? "bg-secondary text-primary" : "text-foreground hover:bg-secondary/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? COPY.nav.closeMenuLabel : COPY.nav.openMenuLabel}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="mobile-nav"
          aria-label={COPY.nav.mobileMenuLabel}
          className="border-t border-border bg-card px-4 py-3 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {SECTION_LINKS.map((item) => (
              <li key={item.id}>
                {isHome ? (
                  <a
                    href={getSectionHref(item.id)}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-xl px-3.5 text-base font-medium text-foreground transition-colors hover:bg-secondary"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={getSectionHref(item.id)}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-xl px-3.5 text-base font-medium text-foreground transition-colors hover:bg-secondary"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
            {PAGE_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3.5 text-base font-semibold text-primary transition-colors hover:bg-secondary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

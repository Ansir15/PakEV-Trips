"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Compass, LogIn, LogOut, Menu, User, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COPY } from "@/content/copy";
import type { AuthUser } from "@/server/adapters/auth";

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

async function fetchSessionUser(): Promise<AuthUser | null> {
  try {
    const res = await fetch("/api/auth/session");
    if (!res.ok) {
      return null;
    }
    const json = (await res.json()) as { user?: AuthUser | null };
    return json.user ?? null;
  } catch {
    return null;
  }
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isHome = pathname === "/";
  const [menuOpen, setMenuOpen] = React.useState(false);

  const { data: user } = useQuery({
    queryKey: ["auth-session"],
    queryFn: fetchSessionUser,
    staleTime: 30_000,
  });

  const handleSignOut = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    queryClient.setQueryData(["auth-session"], null);
    await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
    setMenuOpen(false);
    router.refresh();
  };

  const getSectionHref = (id: string) => (isHome ? `#${id}` : `/#${id}`);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          aria-label={COPY.nav.homeLabel}
          onClick={() => setMenuOpen(false)}
          className="flex min-h-11 shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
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
                className="inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.id}
                href={getSectionHref(item.id)}
                className="inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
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
                className={`inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-semibold transition-colors ${
                  active ? "bg-secondary text-primary" : "text-foreground hover:bg-secondary/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/garage"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-3 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <User className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="max-w-[150px] truncate">{user.name || user.email}</span>
              </Link>
              <Button type="button" variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{COPY.nav.signOut}</span>
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="outline" size="sm">
                <Link href="/login">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{COPY.nav.signIn}</span>
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/login?tab=signup">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{COPY.nav.createAccount}</span>
                </Link>
              </Button>
            </div>
          )}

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
            <li className="mt-2 border-t border-border pt-2">
              {user ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 px-3.5 py-1 text-sm font-medium text-muted-foreground">
                    <User className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{COPY.nav.signOut}</span>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button asChild variant="outline" className="w-full justify-start">
                    <Link href="/login" onClick={() => setMenuOpen(false)}>
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>{COPY.nav.signIn}</span>
                    </Link>
                  </Button>
                  <Button asChild className="w-full justify-start">
                    <Link href="/login?tab=signup" onClick={() => setMenuOpen(false)}>
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      <span>{COPY.nav.createAccount}</span>
                    </Link>
                  </Button>
                </div>
              )}
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

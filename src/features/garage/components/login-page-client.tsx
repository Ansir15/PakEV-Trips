"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import { AuthCard, type AuthTabMode } from "@/features/garage/components/auth-card";
import type { AuthUser } from "@/server/adapters/auth";

export function LoginPageClient({ initialUser }: { initialUser: AuthUser | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [user, setUser] = React.useState<AuthUser | null>(initialUser);

  const tabParam = searchParams.get("tab");
  const initialTab: AuthTabMode =
    tabParam === "signup" ? "signup" : tabParam === "magic" ? "magic" : "signin";
  const nextParam = searchParams.get("next");
  const safeNext = nextParam && nextParam.startsWith("/") ? nextParam : "/garage";

  const handleSignOut = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
    await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
    router.refresh();
  };

  if (user) {
    return (
      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>{COPY.loginPage.alreadySignedInTitle}</span>
          </CardTitle>
          <CardDescription>
            {COPY.garage.authSignedInAs} {user.email}. {COPY.loginPage.alreadySignedInBody}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={safeNext}>
              <span>{COPY.loginPage.openGarageButton}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button type="button" variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{COPY.garage.authSignOutButton}</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <AuthCard
      key={initialTab}
      initialTab={initialTab}
      magicRedirectTo={safeNext}
      onAuthSuccess={(signedInUser) => {
        setUser(signedInUser);
        router.push(safeNext);
        router.refresh();
      }}
    />
  );
}

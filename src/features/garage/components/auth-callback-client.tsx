"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COPY } from "@/content/copy";

export function AuthCallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    const completeSignIn = async () => {
      const hashParams = new URLSearchParams(
        window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "",
      );
      const accessToken =
        hashParams.get("access_token") ?? searchParams.get("access_token") ?? undefined;
      const tokenHash = searchParams.get("token_hash") ?? undefined;
      const type = hashParams.get("type") ?? searchParams.get("type") ?? "magiclink";
      const next = searchParams.get("next") ?? "/garage";

      if (!accessToken && !tokenHash) {
        if (active) setHasError(true);
        return;
      }

      const res = await fetch("/api/auth/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken, tokenHash, type, next }),
      });

      if (!res.ok) {
        if (active) setHasError(true);
        return;
      }

      const data = (await res.json()) as { redirectTo?: string };
      if (active) {
        router.replace(data.redirectTo || "/garage");
        router.refresh();
      }
    };

    completeSignIn().catch(() => {
      if (active) setHasError(true);
    });

    return () => {
      active = false;
    };
  }, [router, searchParams]);

  const copy = COPY.garage.authCallback;

  if (hasError) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            <div>
              <CardTitle>{copy.errorTitle}</CardTitle>
              <CardDescription>{copy.errorBody}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/garage">{copy.backToGarageButton}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <div>
            <CardTitle>{copy.signingInTitle}</CardTitle>
            <CardDescription>{copy.signingInBody}</CardDescription>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}

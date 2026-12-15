"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { COPY } from "@/content/copy";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = isMounted && resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={COPY.nav.themeToggleLabel}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="gap-2"
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>{COPY.nav.themeLight}</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>{COPY.nav.themeDark}</span>
        </>
      )}
    </Button>
  );
}

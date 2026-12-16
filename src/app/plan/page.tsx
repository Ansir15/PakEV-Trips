import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COPY } from "@/content/copy";

export const metadata: Metadata = {
  title: `${COPY.planPlaceholder.title} — ${COPY.app.name}`,
};

export default function PlanPlaceholderPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-14 sm:px-6"
      >
        <Card className="w-full shadow-md">
          <CardHeader className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                <Compass className="h-6 w-6" aria-hidden="true" />
              </span>
              <Badge variant="accent">{COPY.planPlaceholder.badge}</Badge>
            </div>
            <CardTitle as="h1" className="text-2xl font-bold sm:text-3xl">
              {COPY.planPlaceholder.title}
            </CardTitle>
            <CardDescription className="text-base sm:text-lg">
              {COPY.planPlaceholder.subtitle}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>
            <Button asChild size="lg">
              <Link href="/">
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                <span>{COPY.buttons.backToHome}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}

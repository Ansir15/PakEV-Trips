"use client";

import * as React from "react";
import { BatteryGauge } from "@/components/battery-gauge";
import { EmptyState } from "@/components/empty-state";
import { RatingStars } from "@/components/rating-stars";
import { SectionHeader } from "@/components/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { COPY } from "@/content/copy";

function ThemeSamplePanel({
  themeMode,
  heading,
}: {
  themeMode: "light" | "dark";
  heading: string;
}) {
  const [charge, setCharge] = React.useState(75);
  const [vehicle, setVehicle] = React.useState<string>(COPY.designSystem.selectOptions[0].value);
  const [cityQuery, setCityQuery] = React.useState("");
  const { showToast } = useToast();

  return (
    <section
      aria-label={heading}
      data-theme-preview={themeMode}
      className={`${themeMode} space-y-6 rounded-3xl border border-border bg-background p-5 text-foreground shadow-sm sm:p-8`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{heading}</h2>
        <Badge variant={themeMode === "dark" ? "accent" : "primary"}>{heading}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Buttons & Badges */}
        <Card>
          <CardHeader>
            <CardTitle>{COPY.designSystem.buttonsTitle}</CardTitle>
            <CardDescription>{COPY.designSystem.buttonsDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button type="button">{COPY.designSystem.primaryButton}</Button>
              <Button type="button" variant="secondary">
                {COPY.designSystem.secondaryButton}
              </Button>
              <Button type="button" variant="outline">
                {COPY.designSystem.outlineButton}
              </Button>
              <Button type="button" variant="accent">
                {COPY.designSystem.accentButton}
              </Button>
              <Button type="button" disabled>
                {COPY.designSystem.disabledButton}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="primary">{COPY.designSystem.badgeGreen}</Badge>
              <Badge variant="accent">{COPY.designSystem.badgeOrange}</Badge>
              <Badge variant="default">{COPY.designSystem.badgeMuted}</Badge>
              <Badge variant="outline">{COPY.app.disclaimer}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Form Controls */}
        <Card>
          <CardHeader>
            <CardTitle>{COPY.designSystem.inputsTitle}</CardTitle>
            <CardDescription>{COPY.designSystem.inputsDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`${themeMode}-city-input`}>{COPY.designSystem.inputLabel}</Label>
              <Input
                id={`${themeMode}-city-input`}
                value={cityQuery}
                onChange={(event) => setCityQuery(event.target.value)}
                placeholder={COPY.designSystem.inputPlaceholder}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${themeMode}-vehicle-select`}>{COPY.designSystem.selectLabel}</Label>
              <Select value={vehicle} onValueChange={setVehicle}>
                <SelectTrigger id={`${themeMode}-vehicle-select`}>
                  <SelectValue placeholder={COPY.designSystem.selectPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {COPY.designSystem.selectOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm font-medium">
                <Label>{COPY.designSystem.sliderLabel}</Label>
                <span className="font-semibold text-primary">{charge}%</span>
              </div>
              <Slider
                value={[charge]}
                min={5}
                max={100}
                step={5}
                aria-label={COPY.designSystem.sliderLabel}
                onValueChange={(values) => setCharge(values[0] ?? 75)}
              />
            </div>
          </CardContent>
        </Card>

        {/* BatteryGauge & RatingStars */}
        <Card>
          <CardHeader>
            <CardTitle>{COPY.designSystem.gaugeTitle}</CardTitle>
            <CardDescription>{COPY.designSystem.gaugeDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <BatteryGauge
                chargePercent={charge}
                healthPercent={94}
                label={COPY.designSystem.gaugeChargeLabel}
                healthLabel={COPY.designSystem.gaugeHealthLabel}
              />
              <BatteryGauge
                chargePercent={18}
                healthPercent={78}
                label={COPY.designSystem.gaugeChargeLabel}
                healthLabel={COPY.designSystem.gaugeHealthLabel}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <RatingStars
                rating={4.5}
                reviewCount={28}
                label={COPY.designSystem.ratingSampleLabel}
              />
              <span className="text-sm text-muted-foreground">{COPY.app.disclaimer}</span>
            </div>
          </CardContent>
        </Card>

        {/* Tabs, Dialog & Toast */}
        <Card>
          <CardHeader>
            <CardTitle>{COPY.designSystem.tabsTitle}</CardTitle>
            <CardDescription>{COPY.designSystem.tabsDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">{COPY.designSystem.tabOverview}</TabsTrigger>
                <TabsTrigger value="stops">{COPY.designSystem.tabStops}</TabsTrigger>
                <TabsTrigger value="planb">{COPY.designSystem.tabPlanB}</TabsTrigger>
              </TabsList>
              <TabsContent value="overview">{COPY.designSystem.tabOverviewBody}</TabsContent>
              <TabsContent value="stops">{COPY.designSystem.tabStopsBody}</TabsContent>
              <TabsContent value="planb">{COPY.designSystem.tabPlanBBody}</TabsContent>
            </Tabs>

            <div className="flex flex-wrap gap-3">
              <Dialog>
                <DialogTrigger asChild>
                  <Button type="button" variant="outline">
                    {COPY.designSystem.dialogTrigger}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{COPY.designSystem.dialogTitle}</DialogTitle>
                    <DialogDescription>{COPY.designSystem.dialogDescription}</DialogDescription>
                  </DialogHeader>
                  <p className="text-base leading-relaxed text-foreground">
                    {COPY.designSystem.dialogBody}
                  </p>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button">{COPY.designSystem.dialogConfirm}</Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  showToast({
                    title: COPY.designSystem.toastTitle,
                    description: COPY.designSystem.toastDescription,
                  })
                }
              >
                {COPY.designSystem.toastTrigger}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Skeleton & EmptyState */}
      <Card>
        <CardHeader>
          <CardTitle>{COPY.designSystem.loadingTitle}</CardTitle>
          <CardDescription>{COPY.designSystem.loadingDescription}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-border p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-11 w-40" />
          </div>
          <EmptyState
            title={COPY.designSystem.emptyTitle}
            message={COPY.designSystem.emptyMessage}
            actionLabel={COPY.designSystem.emptyAction}
            onAction={() => setCityQuery("")}
          />
        </CardContent>
      </Card>
    </section>
  );
}

export function DesignSystemShowcase() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
      <SectionHeader
        as="h1"
        title={COPY.designSystem.title}
        description={COPY.designSystem.subtitle}
      />
      <ThemeSamplePanel themeMode="light" heading={COPY.designSystem.lightModeHeading} />
      <ThemeSamplePanel themeMode="dark" heading={COPY.designSystem.darkModeHeading} />
    </div>
  );
}

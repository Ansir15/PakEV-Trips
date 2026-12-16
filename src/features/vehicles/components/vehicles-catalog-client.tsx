"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VehicleIllustration } from "@/components/vehicle-illustration";
import { COPY } from "@/content/copy";
import type { EvBrand, Vehicle, VehicleType } from "@/server/adapters/catalog";

const ALL_VALUE = "__all__";

interface VehiclesCatalogClientProps {
  brands: EvBrand[];
  vehicles: Vehicle[];
}

export function VehiclesCatalogClient({ brands, vehicles }: VehiclesCatalogClientProps) {
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<string>(ALL_VALUE);
  const [brandFilter, setBrandFilter] = React.useState<string>(ALL_VALUE);
  const [minRange, setMinRange] = React.useState<string>("all");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const minKm = minRange === "all" ? 0 : Number.parseInt(minRange, 10);

    return vehicles.filter((v) => {
      if (typeFilter !== ALL_VALUE && v.vehicleType !== (typeFilter as VehicleType)) {
        return false;
      }
      if (brandFilter !== ALL_VALUE && v.brandId !== brandFilter) {
        return false;
      }
      if (v.realWorldRangeKm < minKm) {
        return false;
      }
      if (q) {
        const text = `${v.make} ${v.model} ${v.variant} ${v.notes}`.toLowerCase();
        if (!text.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [vehicles, search, typeFilter, brandFilter, minRange]);

  const vp = COPY.vehiclesPage;

  const resetFilters = () => {
    setSearch("");
    setTypeFilter(ALL_VALUE);
    setBrandFilter(ALL_VALUE);
    setMinRange("all");
  };

  return (
    <div className="space-y-8">
      {/* Filters */}
      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="vehicles-search">{vp.searchLabel}</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="vehicles-search"
                value={search}
                placeholder={vp.searchPlaceholder}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vehicles-type">{vp.typeFilterLabel}</Label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger id="vehicles-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>{COPY.vehiclePicker.allTypes}</SelectItem>
                {(["car", "bike", "rickshaw", "van"] as const).map((key) => (
                  <SelectItem key={key} value={key}>
                    {COPY.vehicleCategories[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vehicles-brand">{vp.brandFilterLabel}</Label>
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger id="vehicles-brand">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>{vp.allBrands}</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand.id} value={brand.id}>
                    {brand.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vehicles-range">{vp.rangeFilterLabel}</Label>
            <Select value={minRange} onValueChange={setMinRange}>
              <SelectTrigger id="vehicles-range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["all", "150", "250", "350"] as const).map((key) => (
                  <SelectItem key={key} value={key}>
                    {vp.rangeOptions[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          title={vp.emptyTitle}
          message={vp.emptyMessage}
          actionLabel={COPY.buttons.resetSearch}
          onAction={resetFilters}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((vehicle) => (
            <Link
              key={vehicle.id}
              href={`/vehicles/${vehicle.slug}`}
              className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Card className="flex h-full flex-col justify-between transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
                <CardHeader className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <VehicleIllustration
                      vehicleType={vehicle.vehicleType}
                      imageUrl={vehicle.imageUrl}
                      alt={`${vehicle.make} ${vehicle.model}`}
                    />
                    <Badge variant="default">{COPY.vehicleCategories[vehicle.vehicleType]}</Badge>
                  </div>
                  <CardTitle className="flex items-center justify-between gap-2 text-lg">
                    <span>
                      {vehicle.make} {vehicle.model}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </CardTitle>
                  <p className="text-sm font-medium text-muted-foreground">{vehicle.variant}</p>
                </CardHeader>

                <CardContent className="space-y-2 border-t border-border/70 pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {vehicle.batteryKwhUsable} {COPY.vehiclePicker.kwhUnit}
                    </span>
                    <span className="font-semibold text-primary">
                      {vp.realRangePrefix} {vehicle.realWorldRangeKm} {COPY.vehiclePicker.kmUnit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {vp.officialRangePrefix}: {vehicle.officialRangeKm}{" "}
                      {COPY.vehiclePicker.kmUnit}
                    </span>
                    <span>{vehicle.connectorTypes.join(" · ")}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-muted-foreground">{COPY.app.disclaimer}</p>
        <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
          {COPY.buttons.resetSearch}
        </Button>
      </div>
    </div>
  );
}

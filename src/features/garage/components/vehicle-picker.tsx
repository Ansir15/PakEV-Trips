"use client";

import * as React from "react";
import { Search, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { manualVehicleSchema, type ManualVehicleInput } from "@/features/garage/schemas";
import type { EvBrand, EvModel, Vehicle, VehicleType } from "@/server/adapters/catalog";

const ALL_TYPES = "__all__";

interface VehiclePickerProps {
  brands: EvBrand[];
  models: EvModel[];
  variants: Vehicle[];
  vehicleMode: "catalog" | "manual";
  selectedVariantId?: string;
  manualVehicle?: Partial<ManualVehicleInput>;
  onSelectCatalogVariant: (variantId: string) => void;
  onSwitchMode: (mode: "catalog" | "manual") => void;
  onChangeManualVehicle: (manual: ManualVehicleInput, isValid: boolean) => void;
  idPrefix?: string;
}

export function VehiclePicker({
  brands,
  models,
  variants,
  vehicleMode,
  selectedVariantId,
  manualVehicle,
  onSelectCatalogVariant,
  onSwitchMode,
  onChangeManualVehicle,
  idPrefix = "vp",
}: VehiclePickerProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<VehicleType | typeof ALL_TYPES>(ALL_TYPES);
  const [brandOverride, setBrandOverride] = React.useState<string | null>(null);
  const [modelOverride, setModelOverride] = React.useState<string | null>(null);

  const selectedVariant = React.useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? null,
    [variants, selectedVariantId],
  );

  const activeBrandId = brandOverride ?? selectedVariant?.brandId ?? "";
  const activeModelId = modelOverride ?? selectedVariant?.modelId ?? "";

  const [manualName, setManualName] = React.useState(manualVehicle?.name ?? "");
  const [manualType, setManualType] = React.useState<VehicleType>(
    manualVehicle?.vehicleType ?? "car",
  );
  const [manualKwh, setManualKwh] = React.useState(
    manualVehicle?.batteryKwhUsable ? String(manualVehicle.batteryKwhUsable) : "50",
  );
  const [manualRange, setManualRange] = React.useState(
    manualVehicle?.officialRangeKm ? String(manualVehicle.officialRangeKm) : "350",
  );
  const [manualWeight, setManualWeight] = React.useState(
    manualVehicle?.weightKg ? String(manualVehicle.weightKg) : "1650",
  );
  const [manualErrors, setManualErrors] = React.useState<Record<string, string>>({});

  const emitManualUpdate = React.useCallback(
    (
      nextName: string,
      nextType: VehicleType,
      nextKwh: string,
      nextRange: string,
      nextWeight: string,
    ) => {
      const candidate = {
        name: nextName,
        vehicleType: nextType,
        batteryKwhUsable: nextKwh,
        officialRangeKm: nextRange,
        weightKg: nextWeight,
      };
      const parsed = manualVehicleSchema.safeParse(candidate);
      if (parsed.success) {
        setManualErrors({});
        onChangeManualVehicle(parsed.data, true);
      } else {
        const nextErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const field = String(issue.path[0] ?? "");
          if (field && !nextErrors[field]) {
            nextErrors[field] = issue.message;
          }
        }
        setManualErrors(nextErrors);
        onChangeManualVehicle(
          {
            name: nextName,
            vehicleType: nextType,
            batteryKwhUsable: Number(nextKwh) || 50,
            officialRangeKm: Number(nextRange) || 350,
            weightKg: Number(nextWeight) || 1650,
          },
          false,
        );
      }
    },
    [onChangeManualVehicle],
  );

  const filteredBrands = React.useMemo(() => {
    const validBrandIds = new Set(
      variants
        .filter((v) => typeFilter === ALL_TYPES || v.vehicleType === typeFilter)
        .map((v) => v.brandId),
    );
    return brands.filter((b) => validBrandIds.has(b.id));
  }, [brands, variants, typeFilter]);

  const filteredModels = React.useMemo(() => {
    return models.filter((m) => {
      if (typeFilter !== ALL_TYPES && m.vehicleType !== typeFilter) {
        return false;
      }
      if (activeBrandId && m.brandId !== activeBrandId) {
        return false;
      }
      return true;
    });
  }, [models, typeFilter, activeBrandId]);

  const filteredVariants = React.useMemo(() => {
    return variants.filter((v) => {
      if (typeFilter !== ALL_TYPES && v.vehicleType !== typeFilter) {
        return false;
      }
      if (activeBrandId && v.brandId !== activeBrandId) {
        return false;
      }
      if (activeModelId && v.modelId !== activeModelId) {
        return false;
      }
      return true;
    });
  }, [variants, typeFilter, activeBrandId, activeModelId]);

  const quickSearchMatches = React.useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return [];
    }
    return variants
      .filter((v) =>
        `${v.make} ${v.model} ${v.variant} ${v.vehicleType}`.toLowerCase().includes(trimmed),
      )
      .slice(0, 6);
  }, [searchQuery, variants]);

  const handleTypeChange = (nextType: string) => {
    const typed = nextType as VehicleType | typeof ALL_TYPES;
    setTypeFilter(typed);
    const matching = variants.filter((v) => typed === ALL_TYPES || v.vehicleType === typed);
    const first = matching[0];
    if (first) {
      setBrandOverride(first.brandId);
      setModelOverride(first.modelId);
      onSelectCatalogVariant(first.id);
    } else {
      setBrandOverride("");
      setModelOverride("");
    }
  };

  const handleBrandChange = (brandId: string) => {
    setBrandOverride(brandId);
    const matchingModels = models.filter(
      (m) => m.brandId === brandId && (typeFilter === ALL_TYPES || m.vehicleType === typeFilter),
    );
    const nextModel = matchingModels[0];
    if (nextModel) {
      setModelOverride(nextModel.id);
      const nextVariant = variants.find((v) => v.modelId === nextModel.id);
      if (nextVariant) {
        onSelectCatalogVariant(nextVariant.id);
      }
    } else {
      setModelOverride("");
    }
  };

  const handleModelChange = (modelId: string) => {
    setModelOverride(modelId);
    const nextVariant = variants.find((v) => v.modelId === modelId);
    if (nextVariant) {
      onSelectCatalogVariant(nextVariant.id);
    }
  };

  const vp = COPY.vehiclePicker;

  if (vehicleMode === "manual") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>{vp.manualHeading}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => onSwitchMode("catalog")}>
            {vp.backToCatalogButton}
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`${idPrefix}-manual-name`}>{vp.manualNameLabel}</Label>
            <Input
              id={`${idPrefix}-manual-name`}
              value={manualName}
              placeholder={vp.manualNamePlaceholder}
              onChange={(e) => {
                setManualName(e.target.value);
                emitManualUpdate(e.target.value, manualType, manualKwh, manualRange, manualWeight);
              }}
            />
            {manualErrors.name ? (
              <p className="text-sm font-medium text-accent-soft-foreground">{manualErrors.name}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-manual-type`}>{vp.manualTypeLabel}</Label>
            <Select
              value={manualType}
              onValueChange={(val) => {
                const next = val as VehicleType;
                setManualType(next);
                emitManualUpdate(manualName, next, manualKwh, manualRange, manualWeight);
              }}
            >
              <SelectTrigger id={`${idPrefix}-manual-type`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["car", "bike", "rickshaw", "van"] as const).map((typeKey) => (
                  <SelectItem key={typeKey} value={typeKey}>
                    {COPY.vehicleCategories[typeKey]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-manual-kwh`}>{vp.manualBatteryLabel}</Label>
            <Input
              id={`${idPrefix}-manual-kwh`}
              type="number"
              step="0.5"
              value={manualKwh}
              onChange={(e) => {
                setManualKwh(e.target.value);
                emitManualUpdate(manualName, manualType, e.target.value, manualRange, manualWeight);
              }}
            />
            {manualErrors.batteryKwhUsable ? (
              <p className="text-sm font-medium text-accent-soft-foreground">
                {manualErrors.batteryKwhUsable}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-manual-range`}>{vp.manualRangeLabel}</Label>
            <Input
              id={`${idPrefix}-manual-range`}
              type="number"
              value={manualRange}
              onChange={(e) => {
                setManualRange(e.target.value);
                emitManualUpdate(manualName, manualType, manualKwh, e.target.value, manualWeight);
              }}
            />
            {manualErrors.officialRangeKm ? (
              <p className="text-sm font-medium text-accent-soft-foreground">
                {manualErrors.officialRangeKm}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-manual-weight`}>{vp.manualWeightLabel}</Label>
            <Input
              id={`${idPrefix}-manual-weight`}
              type="number"
              value={manualWeight}
              onChange={(e) => {
                setManualWeight(e.target.value);
                emitManualUpdate(manualName, manualType, manualKwh, manualRange, e.target.value);
              }}
            />
            {manualErrors.weightKg ? (
              <p className="text-sm font-medium text-accent-soft-foreground">
                {manualErrors.weightKg}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-search`}>{vp.searchLabel}</Label>
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id={`${idPrefix}-search`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={vp.searchPlaceholder}
              className="pl-10"
            />
          </div>
          {searchQuery ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setSearchQuery("")}>
              {vp.searchClear}
            </Button>
          ) : null}
        </div>

        {searchQuery.trim().length > 0 ? (
          <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {vp.quickResultsTitle}
            </p>
            {quickSearchMatches.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {quickSearchMatches.map((item) => {
                  const isActive = item.id === selectedVariantId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTypeFilter(item.vehicleType);
                        setBrandOverride(null);
                        setModelOverride(null);
                        onSelectCatalogVariant(item.id);
                        setSearchQuery("");
                      }}
                      className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                        isActive
                          ? "border-primary bg-secondary text-foreground"
                          : "border-border bg-card hover:bg-secondary/60"
                      }`}
                    >
                      <span className="font-medium">
                        {item.make} {item.model} ({item.variant})
                      </span>
                      <Badge variant="default" className="shrink-0">
                        {item.batteryKwhUsable} {vp.kwhUnit}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{vp.noSearchMatches}</p>
            )}
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-type`}>{vp.typeLabel}</Label>
          <Select value={typeFilter} onValueChange={handleTypeChange}>
            <SelectTrigger id={`${idPrefix}-type`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_TYPES}>{vp.allTypes}</SelectItem>
              {(["car", "bike", "rickshaw", "van"] as const).map((typeKey) => (
                <SelectItem key={typeKey} value={typeKey}>
                  {COPY.vehicleCategories[typeKey]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-brand`}>{vp.brandLabel}</Label>
          <Select value={activeBrandId} onValueChange={handleBrandChange}>
            <SelectTrigger id={`${idPrefix}-brand`}>
              <SelectValue placeholder={vp.brandPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {filteredBrands.map((brand) => (
                <SelectItem key={brand.id} value={brand.id}>
                  {brand.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-model`}>{vp.modelLabel}</Label>
          <Select value={activeModelId} onValueChange={handleModelChange}>
            <SelectTrigger id={`${idPrefix}-model`}>
              <SelectValue placeholder={vp.modelPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {filteredModels.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-variant`}>{vp.variantLabel}</Label>
          <Select
            value={selectedVariantId ?? ""}
            onValueChange={(variantId) => {
              setBrandOverride(null);
              setModelOverride(null);
              onSelectCatalogVariant(variantId);
            }}
          >
            <SelectTrigger id={`${idPrefix}-variant`}>
              <SelectValue placeholder={vp.variantPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {filteredVariants.map((variant) => (
                <SelectItem key={variant.id} value={variant.id}>
                  {variant.variant}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedVariant ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-secondary/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <VehicleIllustration
              vehicleType={selectedVariant.vehicleType}
              imageUrl={selectedVariant.imageUrl}
              alt={`${selectedVariant.make} ${selectedVariant.model}`}
            />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                {vp.selectedTitle}
              </p>
              <p className="text-lg font-bold text-foreground">
                {selectedVariant.make} {selectedVariant.model} — {selectedVariant.variant}
              </p>
              <p className="text-sm text-muted-foreground">{selectedVariant.notes}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
            <Badge variant="primary">
              {selectedVariant.batteryKwhUsable} {vp.kwhUnit}
            </Badge>
            <Badge variant="outline">
              {vp.officialRangeLabel}: {selectedVariant.officialRangeKm} {vp.kmUnit}
            </Badge>
          </div>
        </div>
      ) : null}

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            onSwitchMode("manual");
            emitManualUpdate(manualName, manualType, manualKwh, manualRange, manualWeight);
          }}
        >
          {vp.notListedButton}
        </Button>
      </div>
    </div>
  );
}

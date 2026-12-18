"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Lock, LogOut, Pencil, Star, Trash2, User } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/components/ui/toast";
import { VehicleIllustration } from "@/components/vehicle-illustration";
import { COPY } from "@/content/copy";
import { AuthCard } from "@/features/garage/components/auth-card";
import { VehiclePicker } from "@/features/garage/components/vehicle-picker";
import type { GarageVehicle, ManualVehicleInput } from "@/features/garage/schemas";
import {
  addGarageVehicleToList,
  readGarageFromStorage,
  removeGarageVehicleFromList,
  setDefaultGarageVehicleInList,
  updateGarageVehicleInList,
  writeGarageToStorage,
} from "@/features/garage/storage";
import { createDefaultTripInput } from "@/features/trip-planner/schemas";
import { encodeTripStateToQuery } from "@/features/trip-planner/url-state";
import type { AuthUser } from "@/server/adapters/auth";
import type { EvBrand, EvModel, Vehicle } from "@/server/adapters/catalog";

interface GarageManagerProps {
  brands: EvBrand[];
  models: EvModel[];
  variants: Vehicle[];
  initialUser: AuthUser | null;
}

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

export function GarageManager({ brands, models, variants, initialUser }: GarageManagerProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: user = initialUser } = useQuery({
    queryKey: ["auth-session"],
    queryFn: fetchSessionUser,
    initialData: initialUser,
    staleTime: 30_000,
  });

  const [items, setItems] = React.useState<GarageVehicle[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  // Add vehicle state
  const [vehicleMode, setVehicleMode] = React.useState<"catalog" | "manual">("catalog");
  const [selectedVariantId, setSelectedVariantId] = React.useState<string>(
    variants[0]?.id ?? "byd-atto-3-extended",
  );
  const [manualVehicle, setManualVehicle] = React.useState<ManualVehicleInput | undefined>(
    undefined,
  );
  const [manualValid, setManualValid] = React.useState(false);
  const [nickname, setNickname] = React.useState("");
  const [healthPercent, setHealthPercent] = React.useState(100);

  // Edit state
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editNickname, setEditNickname] = React.useState("");
  const [editHealth, setEditHealth] = React.useState(100);

  const loadUserGarage = React.useCallback(async (activeUser: AuthUser) => {
    const scopedManualItems = readGarageFromStorage(activeUser.id).filter(
      (item) => item.source === "manual",
    );

    try {
      const res = await fetch("/api/garage");
      if (!res.ok) {
        setItems(scopedManualItems);
        return;
      }
      const json = (await res.json()) as {
        items?: Array<{
          id: string;
          variantId: string;
          batteryHealthPercent: number;
          nickname: string;
          isDefault: boolean;
          createdAt: string;
        }>;
      };
      const remoteItems: GarageVehicle[] = (json.items ?? []).map((item) => ({
        id: item.id,
        nickname: item.nickname,
        batteryHealthPercent: item.batteryHealthPercent,
        isDefault: item.isDefault,
        source: "catalog",
        variantId: item.variantId,
        createdAt: item.createdAt,
      }));
      setItems([...remoteItems, ...scopedManualItems]);
    } catch {
      setItems(scopedManualItems);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(async () => {
        if (!active) {
          return;
        }
        if (user) {
          await loadUserGarage(user);
        } else {
          setItems([]);
        }
      })
      .finally(() => {
        if (active) {
          setHydrated(true);
        }
      });
    return () => {
      active = false;
    };
  }, [user, loadUserGarage]);

  const handleSignOut = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    setItems([]);
    setEditingId(null);
    queryClient.setQueryData(["auth-session"], null);
    await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
    router.refresh();
  };

  const handleAddVehicle = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      return;
    }
    if (vehicleMode === "manual" && (!manualVehicle || !manualValid)) {
      return;
    }

    const chosenVariant = variants.find((v) => v.id === selectedVariantId);
    const defaultNickname =
      nickname.trim() ||
      (vehicleMode === "catalog" && chosenVariant
        ? `${chosenVariant.make} ${chosenVariant.model}`
        : manualVehicle?.name || COPY.garage.defaultNicknameFallback);

    if (vehicleMode === "catalog" && selectedVariantId) {
      const res = await fetch("/api/garage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariantId,
          batteryHealthPercent: healthPercent,
          nickname: defaultNickname,
        }),
      });
      if (res.ok) {
        await loadUserGarage(user);
        setNickname("");
        setHealthPercent(100);
        showToast({ title: COPY.garage.toastAdded });
        return;
      }
    }

    // Manual "not listed" vehicles stay scoped strictly to this user's ID in localStorage
    const existingManual = items.filter((item) => item.id.startsWith("local-"));
    const nextManual = addGarageVehicleToList(existingManual, {
      nickname: defaultNickname,
      batteryHealthPercent: healthPercent,
      isDefault: items.length === 0,
      source: "manual",
      manualVehicle,
    });
    writeGarageToStorage(nextManual, user.id);
    await loadUserGarage(user);
    setNickname("");
    setHealthPercent(100);
    showToast({ title: COPY.garage.toastAdded });
  };

  const handleSaveEdit = async (id: string) => {
    if (!user) {
      return;
    }
    const trimmed = editNickname.trim();
    if (!trimmed) {
      return;
    }

    if (!id.startsWith("local-")) {
      const res = await fetch(`/api/garage/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: trimmed,
          batteryHealthPercent: editHealth,
        }),
      });
      if (res.ok) {
        await loadUserGarage(user);
        setEditingId(null);
        showToast({ title: COPY.garage.toastUpdated });
        return;
      }
    }

    const existingManual = readGarageFromStorage(user.id);
    const nextManual = updateGarageVehicleInList(existingManual, id, {
      nickname: trimmed,
      batteryHealthPercent: editHealth,
    });
    writeGarageToStorage(nextManual, user.id);
    await loadUserGarage(user);
    setEditingId(null);
    showToast({ title: COPY.garage.toastUpdated });
  };

  const handleDelete = async (id: string) => {
    if (!user) {
      return;
    }
    if (!id.startsWith("local-")) {
      const res = await fetch(`/api/garage/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadUserGarage(user);
        showToast({ title: COPY.garage.toastDeleted });
        return;
      }
    }

    const existingManual = readGarageFromStorage(user.id);
    const nextManual = removeGarageVehicleFromList(existingManual, id);
    writeGarageToStorage(nextManual, user.id);
    await loadUserGarage(user);
    showToast({ title: COPY.garage.toastDeleted });
  };

  const handleSetDefault = (id: string) => {
    if (!user) {
      return;
    }
    const next = setDefaultGarageVehicleInList(items, id);
    setItems(next);
    const manualOnly = next.filter((item) => item.id.startsWith("local-"));
    writeGarageToStorage(manualOnly, user.id);
    showToast({ title: COPY.garage.toastDefaultUpdated });
  };

  const buildPlanHref = (item: GarageVehicle) => {
    const base = createDefaultTripInput({
      vehicleMode: item.source,
      variantId: item.variantId,
      manualVehicle: item.manualVehicle,
      batteryHealthPercent: item.batteryHealthPercent,
    });
    return `/plan?${encodeTripStateToQuery(base).toString()}`;
  };

  const g = COPY.garage;

  if (!user) {
    return (
      <div className="space-y-6">
        <AuthCard
          magicRedirectTo="/garage"
          onAuthSuccess={(signedInUser) => {
            queryClient.setQueryData(["auth-session"], signedInUser);
            router.refresh();
          }}
        />
        <Card className="border-dashed border-border bg-muted/30">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="text-lg font-semibold text-foreground">{g.lockedTitle}</p>
            <p className="max-w-md text-sm text-muted-foreground">{g.lockedMessage}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Signed-in user header */}
      <Card className="border-border bg-secondary/40">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>{user.name || user.email}</span>
            </CardTitle>
            <CardDescription>
              {g.authSignedInAs} {user.email}
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{g.authSignOutButton}</span>
          </Button>
        </CardHeader>
      </Card>

      {/* Saved Vehicles List (strictly scoped to this user) */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{g.savedListTitle}</h2>

        {!hydrated ? null : items.length === 0 ? (
          <EmptyState title={g.emptyTitle} message={g.emptyMessage} />
        ) : (
          <div className="grid gap-4">
            {items.map((item) => {
              const variant = item.variantId
                ? variants.find((v) => v.id === item.variantId)
                : undefined;
              const vehicleType = variant?.vehicleType ?? item.manualVehicle?.vehicleType ?? "car";
              const specSummary = variant
                ? `${variant.make} ${variant.model} (${variant.batteryKwhUsable} ${COPY.vehiclePicker.kwhUnit})`
                : `${item.manualVehicle?.name ?? item.nickname} (${item.manualVehicle?.batteryKwhUsable ?? 50} ${COPY.vehiclePicker.kwhUnit})`;
              const isEditing = editingId === item.id;

              return (
                <Card key={item.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <VehicleIllustration
                          vehicleType={vehicleType}
                          imageUrl={variant?.imageUrl}
                          alt={item.nickname}
                        />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-lg font-bold text-foreground">{item.nickname}</p>
                            {item.isDefault ? (
                              <Badge variant="primary">{g.defaultBadge}</Badge>
                            ) : null}
                          </div>
                          <p className="text-sm text-muted-foreground">{specSummary}</p>
                          <p className="text-sm font-medium text-primary">
                            {g.healthLabel}: {item.batteryHealthPercent}%
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button asChild size="sm">
                          <Link href={buildPlanHref(item)}>
                            <span>{COPY.buttons.planWithVehicle}</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </Button>
                        {!item.isDefault ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSetDefault(item.id)}
                          >
                            <Star className="h-4 w-4" aria-hidden="true" />
                            <span>{g.setDefaultButton}</span>
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditNickname(item.nickname);
                            setEditHealth(item.batteryHealthPercent);
                          }}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          <span>{g.editButton}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`${g.deleteButton} ${item.nickname}`}
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>{g.deleteButton}</span>
                        </Button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor={`edit-nick-${item.id}`}>{g.nicknameLabel}</Label>
                          <Input
                            id={`edit-nick-${item.id}`}
                            value={editNickname}
                            onChange={(e) => setEditNickname(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Label>{g.healthLabel}</Label>
                            <span className="text-sm font-semibold text-primary">
                              {editHealth}%
                            </span>
                          </div>
                          <Slider
                            value={[editHealth]}
                            min={50}
                            max={100}
                            step={1}
                            aria-label={g.healthLabel}
                            onValueChange={(values) => setEditHealth(values[0] ?? editHealth)}
                          />
                        </div>
                        <div className="flex gap-2 sm:col-span-2">
                          <Button type="button" size="sm" onClick={() => handleSaveEdit(item.id)}>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>{g.saveEditButton}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingId(null)}
                          >
                            {g.cancelButton}
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Vehicle to Garage */}
      <Card>
        <CardHeader>
          <CardTitle>{g.addVehicleTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddVehicle} className="space-y-6">
            <VehiclePicker
              idPrefix="garage-vp"
              brands={brands}
              models={models}
              variants={variants}
              vehicleMode={vehicleMode}
              selectedVariantId={selectedVariantId}
              manualVehicle={manualVehicle}
              onSelectCatalogVariant={setSelectedVariantId}
              onSwitchMode={setVehicleMode}
              onChangeManualVehicle={(manual, isValid) => {
                setManualVehicle(manual);
                setManualValid(isValid);
              }}
            />

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="garage-nickname">{g.nicknameLabel}</Label>
                <Input
                  id="garage-nickname"
                  value={nickname}
                  placeholder={g.nicknamePlaceholder}
                  onChange={(e) => setNickname(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>{g.healthLabel}</Label>
                  <span className="text-base font-bold text-primary">{healthPercent}%</span>
                </div>
                <Slider
                  value={[healthPercent]}
                  min={50}
                  max={100}
                  step={1}
                  aria-label={g.healthLabel}
                  onValueChange={(values) => setHealthPercent(values[0] ?? 100)}
                />
              </div>
            </div>

            <Button type="submit" size="lg">
              {g.saveButton}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

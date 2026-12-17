"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Mail, Pencil, Star, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { VehicleIllustration } from "@/components/vehicle-illustration";
import { COPY } from "@/content/copy";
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
import { encodeTripStateToQuery } from "@/features/trip-planner/url-state";
import { createDefaultTripInput } from "@/features/trip-planner/schemas";
import type { EvBrand, EvModel, Vehicle } from "@/server/adapters/catalog";
import type { AuthUser } from "@/server/adapters/auth";

interface GarageManagerProps {
  brands: EvBrand[];
  models: EvModel[];
  variants: Vehicle[];
  initialUser: AuthUser | null;
}

export function GarageManager({ brands, models, variants, initialUser }: GarageManagerProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = React.useState<AuthUser | null>(initialUser);
  const [items, setItems] = React.useState<GarageVehicle[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  // Auth form state
  const [authTab, setAuthTab] = React.useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [authLoading, setAuthLoading] = React.useState(false);
  const [authMessage, setAuthMessage] = React.useState<string | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [mockVerifyUrl, setMockVerifyUrl] = React.useState<string | null>(null);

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

  const loadRemoteGarage = React.useCallback(async () => {
    try {
      const res = await fetch("/api/garage");
      if (!res.ok) {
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
      if (json.items) {
        setItems(
          json.items.map((item) => ({
            id: item.id,
            nickname: item.nickname,
            batteryHealthPercent: item.batteryHealthPercent,
            isDefault: item.isDefault,
            source: "catalog",
            variantId: item.variantId,
            createdAt: item.createdAt,
          })),
        );
      }
    } catch {
      // Ignore offline error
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
          await loadRemoteGarage();
        } else {
          setItems(readGarageFromStorage());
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
  }, [user, loadRemoteGarage]);

  const handlePasswordSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthMessage(null);
    setAuthError(null);
    setMockVerifyUrl(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { user?: AuthUser | null; error?: string };
      if (!res.ok || !json.user) {
        setAuthError(json.error ?? COPY.errors.genericMessage);
        return;
      }
      setUser(json.user);
      setPassword("");
      showToast({ title: COPY.garage.authSignedInSuccess });
      router.refresh();
    } catch {
      setAuthError(COPY.errors.genericMessage);
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordSignUp = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthMessage(null);
    setAuthError(null);
    setMockVerifyUrl(null);

    if (password.length < 8) {
      setAuthError(COPY.garage.authPasswordMinLengthError);
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(COPY.garage.authPasswordMismatchError);
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name: fullName }),
      });
      const json = (await res.json()) as {
        user?: AuthUser | null;
        needsEmailConfirmation?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setAuthError(json.error ?? COPY.errors.genericMessage);
        return;
      }
      if (json.user && !json.needsEmailConfirmation) {
        setUser(json.user);
        setPassword("");
        setConfirmPassword("");
        showToast({ title: COPY.garage.authAccountCreatedSuccess });
        router.refresh();
      } else {
        setAuthMessage(COPY.garage.authCheckEmailConfirmMessage);
      }
    } catch {
      setAuthError(COPY.errors.genericMessage);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendMagicLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthMessage(null);
    setAuthError(null);
    setMockVerifyUrl(null);
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, redirectTo: "/garage" }),
      });
      const json = (await res.json()) as {
        mode?: "mock" | "supabase";
        devVerifyUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setAuthError(json.error ?? COPY.errors.genericMessage);
        return;
      }
      if (json.mode === "mock" && json.devVerifyUrl) {
        setAuthMessage(COPY.garage.authMockReadyMessage);
        setMockVerifyUrl(json.devVerifyUrl);
      } else {
        setAuthMessage(COPY.garage.authSupabaseSentMessage);
      }
    } catch {
      setAuthError(COPY.errors.genericMessage);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
    setAuthMessage(null);
    setAuthError(null);
    setItems(readGarageFromStorage());
    router.refresh();
  };

  const handleAddVehicle = async (event: React.FormEvent) => {
    event.preventDefault();
    if (vehicleMode === "manual" && (!manualVehicle || !manualValid)) {
      return;
    }

    const chosenVariant = variants.find((v) => v.id === selectedVariantId);
    const defaultNickname =
      nickname.trim() ||
      (vehicleMode === "catalog" && chosenVariant
        ? `${chosenVariant.make} ${chosenVariant.model}`
        : manualVehicle?.name || COPY.garage.defaultNicknameFallback);

    if (user && vehicleMode === "catalog" && selectedVariantId) {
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
        await loadRemoteGarage();
        setNickname("");
        setHealthPercent(100);
        showToast({ title: COPY.garage.toastAdded });
        return;
      }
    }

    const next = addGarageVehicleToList(items, {
      nickname: defaultNickname,
      batteryHealthPercent: healthPercent,
      isDefault: items.length === 0,
      source: vehicleMode,
      ...(vehicleMode === "catalog" ? { variantId: selectedVariantId } : { manualVehicle }),
    });
    setItems(next);
    writeGarageToStorage(next);
    setNickname("");
    setHealthPercent(100);
    showToast({ title: COPY.garage.toastAdded });
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editNickname.trim();
    if (!trimmed) {
      return;
    }

    if (user && !id.startsWith("local-")) {
      const res = await fetch(`/api/garage/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: trimmed,
          batteryHealthPercent: editHealth,
        }),
      });
      if (res.ok) {
        await loadRemoteGarage();
        setEditingId(null);
        showToast({ title: COPY.garage.toastUpdated });
        return;
      }
    }

    const next = updateGarageVehicleInList(items, id, {
      nickname: trimmed,
      batteryHealthPercent: editHealth,
    });
    setItems(next);
    writeGarageToStorage(next);
    setEditingId(null);
    showToast({ title: COPY.garage.toastUpdated });
  };

  const handleDelete = async (id: string) => {
    if (user && !id.startsWith("local-")) {
      const res = await fetch(`/api/garage/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadRemoteGarage();
        showToast({ title: COPY.garage.toastDeleted });
        return;
      }
    }

    const next = removeGarageVehicleFromList(items, id);
    setItems(next);
    writeGarageToStorage(next);
    showToast({ title: COPY.garage.toastDeleted });
  };

  const handleSetDefault = (id: string) => {
    const next = setDefaultGarageVehicleInList(items, id);
    setItems(next);
    if (!user) {
      writeGarageToStorage(next);
    }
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

  return (
    <div className="space-y-8">
      {/* Saved Vehicles List */}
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

      {/* Account Sign-In / Sign-Up / Magic-Link Card */}
      <Card className="bg-muted/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>{g.authCardTitle}</span>
          </CardTitle>
          <CardDescription>
            {user ? `${g.authSignedInAs} ${user.email}` : g.authSignedOutText}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user ? (
            <Button type="button" variant="outline" onClick={handleSignOut}>
              {g.authSignOutButton}
            </Button>
          ) : (
            <div className="space-y-4">
              <Tabs
                value={authTab}
                onValueChange={(value) => {
                  setAuthTab(value as "signin" | "signup" | "magic");
                  setAuthError(null);
                  setAuthMessage(null);
                  setMockVerifyUrl(null);
                }}
              >
                <TabsList>
                  <TabsTrigger value="signin">{g.authTabSignIn}</TabsTrigger>
                  <TabsTrigger value="signup">{g.authTabSignUp}</TabsTrigger>
                  <TabsTrigger value="magic">{g.authTabMagicLink}</TabsTrigger>
                </TabsList>

                <TabsContent value="signin" className="pt-3">
                  <form onSubmit={handlePasswordSignIn} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="signin-email">{g.authEmailLabel}</Label>
                        <Input
                          id="signin-email"
                          type="email"
                          required
                          value={email}
                          placeholder={g.authEmailPlaceholder}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signin-password">{g.authPasswordLabel}</Label>
                        <Input
                          id="signin-password"
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          placeholder={g.authPasswordPlaceholder}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    </div>
                    <Button type="submit" disabled={authLoading}>
                      {authLoading ? g.authSigningInButton : g.authSignInButton}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup" className="pt-3">
                  <form onSubmit={handlePasswordSignUp} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-name">{g.authNameLabel}</Label>
                        <Input
                          id="signup-name"
                          type="text"
                          value={fullName}
                          placeholder={g.authNamePlaceholder}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-email">{g.authEmailLabel}</Label>
                        <Input
                          id="signup-email"
                          type="email"
                          required
                          value={email}
                          placeholder={g.authEmailPlaceholder}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-password">{g.authPasswordLabel}</Label>
                        <Input
                          id="signup-password"
                          type="password"
                          required
                          minLength={8}
                          value={password}
                          placeholder={g.authPasswordPlaceholder}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-confirm">{g.authConfirmPasswordLabel}</Label>
                        <Input
                          id="signup-confirm"
                          type="password"
                          required
                          minLength={8}
                          value={confirmPassword}
                          placeholder={g.authPasswordPlaceholder}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                      </div>
                    </div>
                    <Button type="submit" disabled={authLoading}>
                      {authLoading ? g.authCreatingAccountButton : g.authSignUpButton}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="magic" className="pt-3">
                  <form onSubmit={handleSendMagicLink} className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <div className="flex-1 space-y-1.5">
                        <Label htmlFor="auth-email">{g.authEmailLabel}</Label>
                        <Input
                          id="auth-email"
                          type="email"
                          required
                          value={email}
                          placeholder={g.authEmailPlaceholder}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                      <Button type="submit" variant="secondary" disabled={authLoading}>
                        {authLoading ? g.authSendingButton : g.authSendLinkButton}
                      </Button>
                    </div>
                  </form>
                </TabsContent>
              </Tabs>

              {authError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-accent bg-accent-soft/70 p-3 text-sm text-accent-soft-foreground"
                >
                  {authError}
                </div>
              ) : null}

              {authMessage ? (
                <div className="space-y-2 rounded-xl border border-border bg-card p-3 text-sm">
                  <p className="text-foreground">{authMessage}</p>
                  {mockVerifyUrl ? (
                    <Button asChild size="sm">
                      <a href={mockVerifyUrl}>{g.authMockVerifyButton}</a>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn, Mail, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { COPY } from "@/content/copy";
import type { AuthUser } from "@/server/adapters/auth";

export type AuthTabMode = "signin" | "signup" | "magic";

interface AuthCardProps {
  initialTab?: AuthTabMode;
  magicRedirectTo?: string;
  onAuthSuccess?: (user: AuthUser) => void;
}

export function AuthCard({
  initialTab = "signin",
  magicRedirectTo = "/garage",
  onAuthSuccess,
}: AuthCardProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [authTab, setAuthTab] = React.useState<AuthTabMode>(initialTab);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [authLoading, setAuthLoading] = React.useState(false);
  const [authMessage, setAuthMessage] = React.useState<string | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [mockVerifyUrl, setMockVerifyUrl] = React.useState<string | null>(null);

  const g = COPY.garage;

  const notifySignedIn = async (user: AuthUser, toastTitle: string) => {
    await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
    showToast({ title: toastTitle });
    onAuthSuccess?.(user);
  };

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
      setPassword("");
      await notifySignedIn(json.user, g.authSignedInSuccess);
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
      setAuthError(g.authPasswordMinLengthError);
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(g.authPasswordMismatchError);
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
        setPassword("");
        setConfirmPassword("");
        await notifySignedIn(json.user, g.authAccountCreatedSuccess);
      } else {
        setAuthMessage(g.authCheckEmailConfirmMessage);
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
        body: JSON.stringify({ email, redirectTo: magicRedirectTo }),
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
        setAuthMessage(g.authMockReadyMessage);
        setMockVerifyUrl(json.devVerifyUrl);
      } else {
        setAuthMessage(g.authSupabaseSentMessage);
      }
    } catch {
      setAuthError(COPY.errors.genericMessage);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <span>{g.authCardTitle}</span>
        </CardTitle>
        <CardDescription>{g.authSignedOutText}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Tabs
            value={authTab}
            onValueChange={(value) => {
              setAuthTab(value as AuthTabMode);
              setAuthError(null);
              setAuthMessage(null);
              setMockVerifyUrl(null);
            }}
          >
            <TabsList>
              <TabsTrigger value="signin" className="gap-1.5">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{g.authTabSignIn}</span>
              </TabsTrigger>
              <TabsTrigger value="signup" className="gap-1.5">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>{g.authTabSignUp}</span>
              </TabsTrigger>
              <TabsTrigger value="magic" className="gap-1.5">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{g.authTabMagicLink}</span>
              </TabsTrigger>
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
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{authLoading ? g.authSigningInButton : g.authSignInButton}</span>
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
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{authLoading ? g.authCreatingAccountButton : g.authSignUpButton}</span>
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
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>{authLoading ? g.authSendingButton : g.authSendLinkButton}</span>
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
      </CardContent>
    </Card>
  );
}

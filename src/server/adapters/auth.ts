import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface MagicLinkResult {
  ok: boolean;
  mode: "mock" | "supabase";
  devVerifyUrl?: string;
}

export interface PasswordAuthResult {
  ok: true;
  user: AuthUser | null;
  needsEmailConfirmation: boolean;
  accessToken?: string;
}

export interface AuthAdapter {
  readonly providerName: "mock" | "supabase";
  getCurrentUser(): Promise<AuthUser | null>;
  sendMagicLink(email: string, redirectTo: string): Promise<MagicLinkResult>;
  signInWithPassword(email: string, password: string): Promise<PasswordAuthResult>;
  signUpWithPassword(email: string, password: string, name?: string): Promise<PasswordAuthResult>;
  signOut(): Promise<void>;
}

export const MOCK_SESSION_COOKIE = "pakev_mock_session";
export const SUPABASE_ACCESS_COOKIE = "pakev_sb_access";

export function encodeMockUser(user: AuthUser): string {
  return Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
}

export function decodeMockUser(raw: string | undefined): AuthUser | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<AuthUser>;
    if (
      typeof parsed.id === "string" &&
      typeof parsed.email === "string" &&
      typeof parsed.name === "string"
    ) {
      return { id: parsed.id, email: parsed.email, name: parsed.name };
    }
    return null;
  } catch {
    return null;
  }
}

export function userFromEmail(email: string, customName?: string): AuthUser {
  const normalized = email.trim().toLowerCase();
  const id = `mock-${Buffer.from(normalized, "utf8").toString("base64url")}`;
  const name = customName?.trim() || normalized.split("@")[0] || "Driver";
  return { id, email: normalized, name };
}

export async function setSessionCookies(params: {
  provider: "mock" | "supabase";
  user?: AuthUser | null;
  accessToken?: string;
}): Promise<void> {
  const env = getEnv();
  const cookieStore = await cookies();
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };

  if (params.provider === "mock" && params.user) {
    cookieStore.set(MOCK_SESSION_COOKIE, encodeMockUser(params.user), cookieOptions);
  } else if (params.provider === "supabase" && params.accessToken) {
    cookieStore.set(SUPABASE_ACCESS_COOKIE, params.accessToken, cookieOptions);
  }
}

interface MockPasswordAccount {
  user: AuthUser;
  saltHex: string;
  hashHex: string;
}

const globalMockAuth = globalThis as typeof globalThis & {
  __pakevMockAccounts?: Map<string, MockPasswordAccount>;
};

function getMockAccounts(): Map<string, MockPasswordAccount> {
  if (!globalMockAuth.__pakevMockAccounts) {
    globalMockAuth.__pakevMockAccounts = new Map();
  }
  return globalMockAuth.__pakevMockAccounts;
}

function hashMockPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 32).toString("hex");
}

export class MockAuthAdapter implements AuthAdapter {
  readonly providerName = "mock" as const;

  async getCurrentUser(): Promise<AuthUser | null> {
    const cookieStore = await cookies();
    const raw = cookieStore.get(MOCK_SESSION_COOKIE)?.value;
    return decodeMockUser(raw);
  }

  async sendMagicLink(email: string, redirectTo: string): Promise<MagicLinkResult> {
    const normalized = email.trim().toLowerCase();
    const params = new URLSearchParams({
      mockEmail: normalized,
      next: redirectTo || "/garage",
    });

    return {
      ok: true,
      mode: "mock",
      devVerifyUrl: `/api/auth/callback?${params.toString()}`,
    };
  }

  async signUpWithPassword(
    email: string,
    password: string,
    name?: string,
  ): Promise<PasswordAuthResult> {
    const normalized = email.trim().toLowerCase();
    const accounts = getMockAccounts();
    if (accounts.has(normalized)) {
      throw new Error("An account with this email already exists. Try signing in instead.");
    }
    const saltHex = crypto.randomBytes(16).toString("hex");
    const hashHex = hashMockPassword(password, saltHex);
    const user = userFromEmail(normalized, name);
    accounts.set(normalized, { user, saltHex, hashHex });

    return {
      ok: true,
      user,
      needsEmailConfirmation: false,
    };
  }

  async signInWithPassword(email: string, password: string): Promise<PasswordAuthResult> {
    const normalized = email.trim().toLowerCase();
    const accounts = getMockAccounts();
    const existing = accounts.get(normalized);
    if (!existing) {
      throw new Error("Wrong email or password. Try creating an account first.");
    }
    const candidateHash = Buffer.from(hashMockPassword(password, existing.saltHex), "hex");
    const storedHash = Buffer.from(existing.hashHex, "hex");
    if (
      candidateHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(candidateHash, storedHash)
    ) {
      throw new Error("Wrong email or password.");
    }

    return {
      ok: true,
      user: existing.user,
      needsEmailConfirmation: false,
    };
  }

  async signOut(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(MOCK_SESSION_COOKIE);
  }
}

interface SupabaseErrorPayload {
  code?: number;
  error_code?: string;
  msg?: string;
  message?: string;
  error_description?: string;
}

export class SupabaseAuthAdapter implements AuthAdapter {
  readonly providerName = "supabase" as const;

  private getConfig(): { url: string; anonKey: string } {
    const env = getEnv();
    if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      throw new Error("Supabase URL and anon key are required when AUTH_PROVIDER=supabase.");
    }
    return {
      url: env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, ""),
      anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    };
  }

  private extractFriendlyError(
    status: number,
    body: SupabaseErrorPayload | null,
    fallback: string,
  ): string {
    const msg = body?.msg ?? body?.message ?? body?.error_description ?? "";
    const code = body?.error_code ?? "";
    if (status === 429 || code === "over_email_send_rate_limit" || /rate limit/i.test(msg)) {
      return "Too many sign-in emails sent right now (Supabase free email limit). Sign in with password, or wait a bit.";
    }
    if (code === "invalid_credentials" || /invalid login credentials/i.test(msg)) {
      return "Wrong email or password. Check your details or create an account.";
    }
    if (code === "email_not_confirmed" || /email not confirmed/i.test(msg)) {
      return "Please confirm your email inbox link first before signing in.";
    }
    if (code === "user_already_exists" || /already registered/i.test(msg)) {
      return "An account with this email already exists. Switch to Sign in.";
    }
    return msg || fallback;
  }

  async verifyAccessToken(token: string): Promise<AuthUser | null> {
    const { url, anonKey } = this.getConfig();
    try {
      const response = await fetch(`${url}/auth/v1/user`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        return null;
      }
      const user = (await response.json()) as {
        id?: string;
        email?: string;
        user_metadata?: { name?: string };
      };
      if (!user.id || !user.email) {
        return null;
      }
      return {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name?.trim() || user.email.split("@")[0] || "Driver",
      };
    } catch {
      return null;
    }
  }

  async verifyOtpTokenHash(tokenHash: string, type = "magiclink"): Promise<string | null> {
    const { url, anonKey } = this.getConfig();
    try {
      const response = await fetch(`${url}/auth/v1/verify`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token_hash: tokenHash, type }),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        return null;
      }
      const json = (await response.json()) as { access_token?: string };
      return typeof json.access_token === "string" ? json.access_token : null;
    } catch {
      return null;
    }
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
    if (!token) {
      return null;
    }
    return this.verifyAccessToken(token);
  }

  private getAppBaseUrl(): string {
    const configured = getEnv().NEXT_PUBLIC_APP_URL;
    if (configured !== "http://localhost:3000") {
      return configured;
    }
    const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
    if (vercelHost) {
      return vercelHost.startsWith("http") ? vercelHost : `https://${vercelHost}`;
    }
    return configured;
  }

  async sendMagicLink(email: string, redirectTo: string): Promise<MagicLinkResult> {
    const { url, anonKey } = this.getConfig();
    const callbackUrl = new URL("/auth/callback", this.getAppBaseUrl());
    callbackUrl.searchParams.set("next", redirectTo || "/garage");

    const otpEndpoint = new URL(`${url}/auth/v1/otp`);
    otpEndpoint.searchParams.set("redirect_to", callbackUrl.toString());

    const response = await fetch(otpEndpoint.toString(), {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        create_user: true,
        options: {
          emailRedirectTo: callbackUrl.toString(),
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      throw new Error(
        this.extractFriendlyError(
          response.status,
          errorBody,
          "Could not send login link. Please try again.",
        ),
      );
    }

    return {
      ok: true,
      mode: "supabase",
    };
  }

  async signUpWithPassword(
    email: string,
    password: string,
    name?: string,
  ): Promise<PasswordAuthResult> {
    const { url, anonKey } = this.getConfig();
    const callbackUrl = new URL("/auth/callback", this.getAppBaseUrl());
    callbackUrl.searchParams.set("next", "/garage");

    const signupEndpoint = new URL(`${url}/auth/v1/signup`);
    signupEndpoint.searchParams.set("redirect_to", callbackUrl.toString());

    const normalized = email.trim().toLowerCase();
    const response = await fetch(signupEndpoint.toString(), {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: normalized,
        password,
        ...(name?.trim() ? { data: { name: name.trim() } } : {}),
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      throw new Error(
        this.extractFriendlyError(
          response.status,
          errorBody,
          "Could not create account. Please try again.",
        ),
      );
    }

    const json = (await response.json()) as {
      access_token?: string;
      user?: { id?: string; email?: string; user_metadata?: { name?: string } };
      id?: string;
      email?: string;
    };

    const accessToken = typeof json.access_token === "string" ? json.access_token : undefined;
    const rawUser =
      json.user ?? (json.id && json.email ? { id: json.id, email: json.email } : null);
    const authUser: AuthUser | null =
      rawUser?.id && rawUser?.email
        ? {
            id: rawUser.id,
            email: rawUser.email,
            name:
              name?.trim() ||
              rawUser.user_metadata?.name?.trim() ||
              rawUser.email.split("@")[0] ||
              "Driver",
          }
        : null;

    return {
      ok: true,
      user: accessToken ? authUser : null,
      needsEmailConfirmation: !accessToken,
      accessToken,
    };
  }

  async signInWithPassword(email: string, password: string): Promise<PasswordAuthResult> {
    const { url, anonKey } = this.getConfig();
    const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      throw new Error(
        this.extractFriendlyError(
          response.status,
          errorBody,
          "Could not sign in. Check your email and password.",
        ),
      );
    }

    const json = (await response.json()) as {
      access_token?: string;
      user?: { id?: string; email?: string; user_metadata?: { name?: string } };
    };

    if (!json.access_token || !json.user?.id || !json.user?.email) {
      throw new Error("Could not complete sign-in. Please try again.");
    }

    const user: AuthUser = {
      id: json.user.id,
      email: json.user.email,
      name: json.user.user_metadata?.name?.trim() || json.user.email.split("@")[0] || "Driver",
    };

    return {
      ok: true,
      user,
      needsEmailConfirmation: false,
      accessToken: json.access_token,
    };
  }

  async signOut(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(SUPABASE_ACCESS_COOKIE);
  }
}

export function getAuthAdapter(): AuthAdapter {
  const env = getEnv();
  if (env.AUTH_PROVIDER === "supabase") {
    return new SupabaseAuthAdapter();
  }
  return new MockAuthAdapter();
}

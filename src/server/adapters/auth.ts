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

export interface AuthAdapter {
  readonly providerName: "mock" | "supabase";
  getCurrentUser(): Promise<AuthUser | null>;
  sendMagicLink(email: string, redirectTo: string): Promise<MagicLinkResult>;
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

export function userFromEmail(email: string): AuthUser {
  const normalized = email.trim().toLowerCase();
  const id = `mock-${Buffer.from(normalized, "utf8").toString("base64url")}`;
  const name = normalized.split("@")[0] || "Driver";
  return { id, email: normalized, name };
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

  async signOut(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(MOCK_SESSION_COOKIE);
  }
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
      const user = (await response.json()) as { id?: string; email?: string };
      if (!user.id || !user.email) {
        return null;
      }
      return {
        id: user.id,
        email: user.email,
        name: user.email.split("@")[0] || "Driver",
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

  async sendMagicLink(email: string, redirectTo: string): Promise<MagicLinkResult> {
    const { url, anonKey } = this.getConfig();
    const env = getEnv();
    const callbackUrl = new URL("/auth/callback", env.NEXT_PUBLIC_APP_URL);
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
      const errorBody = (await response.json().catch(() => null)) as {
        code?: number;
        error_code?: string;
        msg?: string;
        message?: string;
      } | null;
      const errMsg = errorBody?.msg ?? errorBody?.message ?? "";
      if (
        response.status === 429 ||
        errorBody?.error_code === "over_email_send_rate_limit" ||
        /rate limit/i.test(errMsg)
      ) {
        throw new Error(
          "Too many sign-in emails sent recently (Supabase limit). Check your inbox for the email already sent, or wait a bit.",
        );
      }
      throw new Error(errMsg || "Could not send login link. Please try again.");
    }

    return {
      ok: true,
      mode: "supabase",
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

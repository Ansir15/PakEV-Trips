import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import {
  MOCK_SESSION_COOKIE,
  SUPABASE_ACCESS_COOKIE,
  SupabaseAuthAdapter,
  encodeMockUser,
  userFromEmail,
} from "@/server/adapters/auth";

const postCallbackSchema = z.object({
  accessToken: z.string().min(1).optional(),
  tokenHash: z.string().min(1).optional(),
  type: z.string().min(1).optional(),
  next: z.string().optional(),
});

function sanitizeNext(raw: string | null | undefined): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/garage";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const safeNext = sanitizeNext(url.searchParams.get("next"));
  const env = getEnv();

  const mockEmail = url.searchParams.get("mockEmail");
  const accessToken = url.searchParams.get("access_token");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") ?? "magiclink";

  const cookieStore = await cookies();

  if (mockEmail && env.AUTH_PROVIDER === "mock") {
    const user = userFromEmail(mockEmail);
    cookieStore.set(MOCK_SESSION_COOKIE, encodeMockUser(user), {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } else if (env.AUTH_PROVIDER === "supabase") {
    const adapter = new SupabaseAuthAdapter();
    let finalToken = accessToken;
    if (!finalToken && tokenHash) {
      finalToken = await adapter.verifyOtpTokenHash(tokenHash, type);
    }
    if (finalToken) {
      const verified = await adapter.verifyAccessToken(finalToken);
      if (verified) {
        cookieStore.set(SUPABASE_ACCESS_COOKIE, finalToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
      }
    }
  }

  return NextResponse.redirect(new URL(safeNext, url.origin));
}

export async function POST(request: Request) {
  const env = getEnv();
  const body = await request.json().catch(() => null);
  const parsed = postCallbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid callback payload" }, { status: 400 });
  }

  const safeNext = sanitizeNext(parsed.data.next);
  if (env.AUTH_PROVIDER !== "supabase") {
    return NextResponse.json({ ok: true, redirectTo: safeNext });
  }

  const adapter = new SupabaseAuthAdapter();
  let finalToken = parsed.data.accessToken ?? null;
  if (!finalToken && parsed.data.tokenHash) {
    finalToken = await adapter.verifyOtpTokenHash(
      parsed.data.tokenHash,
      parsed.data.type ?? "magiclink",
    );
  }

  if (!finalToken) {
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  }

  const user = await adapter.verifyAccessToken(finalToken);
  if (!user) {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(SUPABASE_ACCESS_COOKIE, finalToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({ ok: true, redirectTo: safeNext });
}

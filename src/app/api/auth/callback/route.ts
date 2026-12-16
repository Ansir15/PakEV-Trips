import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  MOCK_SESSION_COOKIE,
  SUPABASE_ACCESS_COOKIE,
  encodeMockUser,
  userFromEmail,
} from "@/server/adapters/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const nextParam = url.searchParams.get("next");
  const safeNext = nextParam && nextParam.startsWith("/") ? nextParam : "/garage";

  const mockEmail = url.searchParams.get("mockEmail");
  const accessToken = url.searchParams.get("access_token");

  const cookieStore = await cookies();

  if (mockEmail) {
    const user = userFromEmail(mockEmail);
    cookieStore.set(MOCK_SESSION_COOKIE, encodeMockUser(user), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } else if (accessToken) {
    cookieStore.set(SUPABASE_ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return NextResponse.redirect(new URL(safeNext, url.origin));
}

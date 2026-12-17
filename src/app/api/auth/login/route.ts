import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthAdapter, setSessionCookies } from "@/server/adapters/auth";

const loginRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Please enter your password."),
});

export async function POST(request: Request) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = loginRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please enter valid login details." },
        { status: 400 },
      );
    }

    const adapter = getAuthAdapter();
    const result = await adapter.signInWithPassword(parsed.data.email, parsed.data.password);

    await setSessionCookies({
      provider: adapter.providerName,
      user: result.user,
      accessToken: result.accessToken,
    });

    return NextResponse.json({
      ok: true,
      user: result.user,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not sign in." },
      { status: 401 },
    );
  }
}

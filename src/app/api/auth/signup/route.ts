import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthAdapter, setSessionCookies } from "@/server/adapters/auth";

const signupRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters for your password."),
  name: z.string().trim().max(60).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = signupRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please enter valid account details." },
        { status: 400 },
      );
    }

    const adapter = getAuthAdapter();
    const result = await adapter.signUpWithPassword(
      parsed.data.email,
      parsed.data.password,
      parsed.data.name,
    );

    if (!result.needsEmailConfirmation && (result.user || result.accessToken)) {
      await setSessionCookies({
        provider: adapter.providerName,
        user: result.user,
        accessToken: result.accessToken,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        user: result.user,
        needsEmailConfirmation: result.needsEmailConfirmation,
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create account." },
      { status: 400 },
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthAdapter } from "@/server/adapters/auth";

const magicLinkRequestSchema = z.object({
  email: z.string().trim().email(),
  redirectTo: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const json = (await request.json()) as unknown;
    const parsed = magicLinkRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const safeNext =
      parsed.data.redirectTo && parsed.data.redirectTo.startsWith("/")
        ? parsed.data.redirectTo
        : "/garage";

    const result = await getAuthAdapter().sendMagicLink(parsed.data.email, safeNext);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send login link." },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { getAuthAdapter } from "@/server/adapters/auth";

export async function GET() {
  const adapter = getAuthAdapter();
  const user = await adapter.getCurrentUser();
  return NextResponse.json({
    user,
    provider: adapter.providerName,
  });
}

export async function DELETE() {
  await getAuthAdapter().signOut();
  return NextResponse.json({ ok: true });
}

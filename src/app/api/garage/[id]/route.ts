import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthAdapter } from "@/server/adapters/auth";
import { getGarageRepository } from "@/server/adapters/garage";

const updateGarageItemSchema = z.object({
  nickname: z.string().trim().min(1).max(60).optional(),
  batteryHealthPercent: z.number().int().min(50).max(100).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getAuthAdapter().getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { id } = await context.params;
  const json = (await request.json()) as unknown;
  const parsed = updateGarageItemSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vehicle update" }, { status: 400 });
  }

  const updated = await getGarageRepository().update(user, id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }
  return NextResponse.json({ item: updated });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getAuthAdapter().getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await getGarageRepository().remove(user, id);
  if (!deleted) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

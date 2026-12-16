import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthAdapter } from "@/server/adapters/auth";
import { getGarageRepository } from "@/server/adapters/garage";

const createGarageItemSchema = z.object({
  variantId: z.string().min(1),
  batteryHealthPercent: z.number().int().min(50).max(100),
  nickname: z.string().trim().min(1).max(60),
});

export async function GET() {
  const user = await getAuthAdapter().getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const items = await getGarageRepository().listByUser(user);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const user = await getAuthAdapter().getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const json = (await request.json()) as unknown;
  const parsed = createGarageItemSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vehicle details" }, { status: 400 });
  }

  const created = await getGarageRepository().create(user, parsed.data);
  return NextResponse.json({ item: created }, { status: 201 });
}

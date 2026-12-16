import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthAdapter } from "@/server/adapters/auth";
import { getCatalogAdapter } from "@/server/adapters/catalog";
import { getSavedTripsRepository } from "@/server/adapters/saved-trips";

const saveTripRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  startName: z.string().trim().min(1),
  startLat: z.number().min(-90).max(90),
  startLng: z.number().min(-180).max(180),
  endName: z.string().trim().min(1),
  endLat: z.number().min(-90).max(90),
  endLng: z.number().min(-180).max(180),
  variantId: z.string().trim().optional(),
  resultJson: z.record(z.string(), z.unknown()),
});

export async function POST(request: Request) {
  try {
    const user = await getAuthAdapter().getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sign in via My Garage first to save trips to your account." },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = saveTripRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid trip data." }, { status: 400 });
    }

    let variantId = parsed.data.variantId;
    if (!variantId) {
      const vehicles = await getCatalogAdapter().listVehicles();
      variantId = vehicles[0]?.id ?? "byd-atto-3-extended";
    }

    const saved = await getSavedTripsRepository().saveTrip({
      userId: user.id,
      userEmail: user.email,
      title: parsed.data.title,
      startName: parsed.data.startName,
      startLat: parsed.data.startLat,
      startLng: parsed.data.startLng,
      endName: parsed.data.endName,
      endLat: parsed.data.endLat,
      endLng: parsed.data.endLng,
      variantId,
      resultJson: parsed.data.resultJson,
    });

    return NextResponse.json({ item: saved }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save trip." },
      { status: 500 },
    );
  }
}

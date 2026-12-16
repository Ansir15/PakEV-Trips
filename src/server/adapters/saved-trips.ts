import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { savedTrips, users } from "@/db/schema";
import { getEnv } from "@/lib/env";

export interface SavedTripItem {
  id: string;
  userId: string;
  title: string;
  startName: string;
  endName: string;
  variantId: string;
  resultJson: Record<string, unknown>;
  createdAt: string;
}

export interface SaveTripPayload {
  userId: string;
  userEmail: string;
  title: string;
  startName: string;
  startLat: number;
  startLng: number;
  endName: string;
  endLat: number;
  endLng: number;
  variantId: string;
  resultJson: Record<string, unknown>;
}

export interface SavedTripsRepository {
  listByUser(userId: string): Promise<SavedTripItem[]>;
  saveTrip(payload: SaveTripPayload): Promise<SavedTripItem>;
}

const globalSavedTrips = globalThis as typeof globalThis & {
  __mockSavedTripsStore?: Map<string, SavedTripItem[]>;
};

function getMockSavedTripsStore(): Map<string, SavedTripItem[]> {
  if (!globalSavedTrips.__mockSavedTripsStore) {
    globalSavedTrips.__mockSavedTripsStore = new Map();
  }
  return globalSavedTrips.__mockSavedTripsStore;
}

export class MockSavedTripsRepository implements SavedTripsRepository {
  async listByUser(userId: string): Promise<SavedTripItem[]> {
    return getMockSavedTripsStore().get(userId) ?? [];
  }

  async saveTrip(payload: SaveTripPayload): Promise<SavedTripItem> {
    const store = getMockSavedTripsStore();
    const list = store.get(payload.userId) ?? [];
    const created: SavedTripItem = {
      id: `trip-${crypto.randomUUID()}`,
      userId: payload.userId,
      title: payload.title,
      startName: payload.startName,
      endName: payload.endName,
      variantId: payload.variantId,
      resultJson: payload.resultJson,
      createdAt: new Date().toISOString(),
    };
    store.set(payload.userId, [created, ...list]);
    return created;
  }
}

export class PostgresSavedTripsRepository implements SavedTripsRepository {
  async listByUser(userId: string): Promise<SavedTripItem[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(savedTrips)
      .where(eq(savedTrips.userId, userId))
      .orderBy(desc(savedTrips.createdAt));

    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      title: row.title,
      startName: row.startName,
      endName: row.endName,
      variantId: row.variantId,
      resultJson: row.resultJson,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async saveTrip(payload: SaveTripPayload): Promise<SavedTripItem> {
    const db = getDb();
    const existingUsers = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.userId))
      .limit(1);
    if (existingUsers.length === 0) {
      await db
        .insert(users)
        .values({
          id: payload.userId,
          email: payload.userEmail,
          name: payload.userEmail.split("@")[0] || "Driver",
        })
        .onConflictDoNothing();
    }

    const id = `trip-${crypto.randomUUID()}`;
    const [inserted] = await db
      .insert(savedTrips)
      .values({
        id,
        userId: payload.userId,
        title: payload.title,
        startName: payload.startName,
        startLat: payload.startLat,
        startLng: payload.startLng,
        startPoint: { latitude: payload.startLat, longitude: payload.startLng },
        endName: payload.endName,
        endLat: payload.endLat,
        endLng: payload.endLng,
        endPoint: { latitude: payload.endLat, longitude: payload.endLng },
        variantId: payload.variantId,
        resultJson: payload.resultJson,
      })
      .returning();

    return {
      id: inserted.id,
      userId: inserted.userId,
      title: inserted.title,
      startName: inserted.startName,
      endName: inserted.endName,
      variantId: inserted.variantId,
      resultJson: inserted.resultJson,
      createdAt: inserted.createdAt.toISOString(),
    };
  }
}

export function getSavedTripsRepository(): SavedTripsRepository {
  const env = getEnv();
  return env.USE_MOCK_DATA ? new MockSavedTripsRepository() : new PostgresSavedTripsRepository();
}

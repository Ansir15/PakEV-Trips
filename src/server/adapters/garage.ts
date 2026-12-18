import { and, asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { userVehicles, users } from "@/db/schema";
import { getEnv } from "@/lib/env";
import type { AuthUser } from "./auth";

export interface SavedGarageRecord {
  id: string;
  userId: string;
  variantId: string;
  batteryHealthPercent: number;
  nickname: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CreateGarageRecordInput {
  variantId: string;
  batteryHealthPercent: number;
  nickname: string;
}

export interface UpdateGarageRecordInput {
  batteryHealthPercent?: number;
  nickname?: string;
}

export interface GarageRepository {
  listByUser(user: AuthUser): Promise<SavedGarageRecord[]>;
  create(user: AuthUser, input: CreateGarageRecordInput): Promise<SavedGarageRecord>;
  update(
    user: AuthUser,
    id: string,
    input: UpdateGarageRecordInput,
  ): Promise<SavedGarageRecord | null>;
  remove(user: AuthUser, id: string): Promise<boolean>;
}

const globalGarageStore = globalThis as typeof globalThis & {
  __pakevMockGarage?: Map<string, SavedGarageRecord[]>;
};

const mockStore =
  globalGarageStore.__pakevMockGarage ??
  (globalGarageStore.__pakevMockGarage = new Map<string, SavedGarageRecord[]>());

export class MockGarageRepository implements GarageRepository {
  async listByUser(user: AuthUser): Promise<SavedGarageRecord[]> {
    const list = mockStore.get(user.id) ?? [];
    return list.map((item) => ({ ...item }));
  }

  async create(user: AuthUser, input: CreateGarageRecordInput): Promise<SavedGarageRecord> {
    const list = mockStore.get(user.id) ?? [];
    const record: SavedGarageRecord = {
      id: `garage-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: user.id,
      variantId: input.variantId,
      batteryHealthPercent: input.batteryHealthPercent,
      nickname: input.nickname,
      isDefault: list.length === 0,
      createdAt: new Date().toISOString(),
    };
    mockStore.set(user.id, [...list, record]);
    return { ...record };
  }

  async update(
    user: AuthUser,
    id: string,
    input: UpdateGarageRecordInput,
  ): Promise<SavedGarageRecord | null> {
    const list = mockStore.get(user.id) ?? [];
    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) {
      return null;
    }
    const updated: SavedGarageRecord = {
      ...list[idx],
      ...(input.nickname !== undefined ? { nickname: input.nickname } : {}),
      ...(input.batteryHealthPercent !== undefined
        ? { batteryHealthPercent: input.batteryHealthPercent }
        : {}),
    };
    const next = [...list];
    next[idx] = updated;
    mockStore.set(user.id, next);
    return { ...updated };
  }

  async remove(user: AuthUser, id: string): Promise<boolean> {
    const list = mockStore.get(user.id) ?? [];
    const next = list.filter((item) => item.id !== id);
    if (next.length === list.length) {
      return false;
    }
    mockStore.set(user.id, next);
    return true;
  }
}

export class PostgresGarageRepository implements GarageRepository {
  private async ensureUserRow(user: AuthUser): Promise<void> {
    const db = getDb();
    await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email,
        name: user.name,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: sql`excluded.email`,
          name: sql`excluded.name`,
          updatedAt: sql`now()`,
        },
      });
  }

  async listByUser(user: AuthUser): Promise<SavedGarageRecord[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(userVehicles)
      .where(eq(userVehicles.userId, user.id))
      .orderBy(asc(userVehicles.createdAt));

    return rows.map((row, index) => ({
      id: row.id,
      userId: row.userId,
      variantId: row.variantId,
      batteryHealthPercent: row.batteryHealthPercent,
      nickname: row.nickname,
      isDefault: index === 0,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async create(user: AuthUser, input: CreateGarageRecordInput): Promise<SavedGarageRecord> {
    await this.ensureUserRow(user);
    const db = getDb();
    const id = `uv-${crypto.randomUUID()}`;
    const [inserted] = await db
      .insert(userVehicles)
      .values({
        id,
        userId: user.id,
        variantId: input.variantId,
        batteryHealthPercent: input.batteryHealthPercent,
        nickname: input.nickname,
      })
      .returning();

    return {
      id: inserted.id,
      userId: inserted.userId,
      variantId: inserted.variantId,
      batteryHealthPercent: inserted.batteryHealthPercent,
      nickname: inserted.nickname,
      isDefault: false,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  async update(
    user: AuthUser,
    id: string,
    input: UpdateGarageRecordInput,
  ): Promise<SavedGarageRecord | null> {
    const db = getDb();
    const [updated] = await db
      .update(userVehicles)
      .set({
        ...(input.nickname !== undefined ? { nickname: input.nickname } : {}),
        ...(input.batteryHealthPercent !== undefined
          ? { batteryHealthPercent: input.batteryHealthPercent }
          : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(userVehicles.id, id), eq(userVehicles.userId, user.id)))
      .returning();

    if (!updated) {
      return null;
    }

    return {
      id: updated.id,
      userId: updated.userId,
      variantId: updated.variantId,
      batteryHealthPercent: updated.batteryHealthPercent,
      nickname: updated.nickname,
      isDefault: false,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async remove(user: AuthUser, id: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(userVehicles)
      .where(and(eq(userVehicles.id, id), eq(userVehicles.userId, user.id)))
      .returning({ id: userVehicles.id });
    return deleted.length > 0;
  }
}

export function getGarageRepository(): GarageRepository {
  const env = getEnv();
  if (env.USE_MOCK_DATA) {
    return new MockGarageRepository();
  }
  return new PostgresGarageRepository();
}

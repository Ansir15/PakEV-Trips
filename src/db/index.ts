import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import { normalizePostgresUrlForClient } from "./connection-url";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

let pool: Pool | null = null;
let dbInstance: AppDatabase | null = null;

export function getPool(): Pool {
  if (!pool) {
    const env = getEnv();
    if (!env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL is not configured. Set DATABASE_URL in .env.local or enable USE_MOCK_DATA=true.",
      );
    }
    const { connectionString, isRemote } = normalizePostgresUrlForClient(env.DATABASE_URL);
    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ...(isRemote ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }
  return pool;
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    dbInstance = drizzle(getPool(), { schema });
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    dbInstance = null;
  }
}

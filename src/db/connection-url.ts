import fs from "node:fs";
import path from "node:path";

/**
 * Loads `.env.local` in CLI scripts (drizzle-kit, db:seed, db:reset) where Next.js is not running.
 */
export function loadLocalEnvFile(): void {
  if (typeof process === "undefined") {
    return;
  }
  try {
    const envLocalPath = path.resolve(process.cwd(), ".env.local");
    if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(envLocalPath);
    }
  } catch {
    // Ignore if already loaded or inaccessible in test sandboxes
  }
}

export function isLocalDatabaseUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "postgres";
  } catch {
    return false;
  }
}

/**
 * Adjusts remote PostgreSQL connection strings (e.g. Supabase poolers) so Node `pg`
 * connects over TLS cleanly without failing on pooler intermediate certificates.
 */
export function normalizePostgresUrlForClient(rawUrl: string): {
  connectionString: string;
  isRemote: boolean;
} {
  const isRemote = !isLocalDatabaseUrl(rawUrl);
  if (!isRemote) {
    return { connectionString: rawUrl, isRemote: false };
  }

  try {
    const parsed = new URL(rawUrl);
    // Remove strict sslmode=require/verify-* so explicit `ssl` / `sslmode=no-verify` works cleanly
    if (parsed.searchParams.has("sslmode")) {
      const current = parsed.searchParams.get("sslmode");
      if (current === "require" || current === "verify-ca" || current === "verify-full") {
        parsed.searchParams.set("sslmode", "no-verify");
      }
    } else {
      parsed.searchParams.set("sslmode", "no-verify");
    }
    return { connectionString: parsed.toString(), isRemote: true };
  } catch {
    return { connectionString: rawUrl, isRemote };
  }
}

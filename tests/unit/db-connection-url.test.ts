import { describe, expect, it } from "vitest";
import { isLocalDatabaseUrl, normalizePostgresUrlForClient } from "@/db/connection-url";

describe("Supabase & Postgres connection URL helpers", () => {
  it("keeps local Docker Postgres URLs untouched", () => {
    const localUrl = "postgresql://pakev:pakev_dev@localhost:5432/pakev_trips";
    expect(isLocalDatabaseUrl(localUrl)).toBe(true);
    expect(normalizePostgresUrlForClient(localUrl)).toEqual({
      connectionString: localUrl,
      isRemote: false,
    });
  });

  it("enables TLS no-verify mode automatically for remote Supabase pooler URLs", () => {
    const poolerUrl =
      "postgresql://postgres.ipzuxorcqrwlbtthhsjm:pass@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?pgbouncer=true";
    const directUrl =
      "postgresql://postgres.ipzuxorcqrwlbtthhsjm:pass@aws-0-eu-central-1.pooler.supabase.com:5432/postgres";

    expect(isLocalDatabaseUrl(poolerUrl)).toBe(false);
    const normalizedPooler = normalizePostgresUrlForClient(poolerUrl);
    expect(normalizedPooler.isRemote).toBe(true);
    expect(normalizedPooler.connectionString).toContain("pgbouncer=true");
    expect(normalizedPooler.connectionString).toContain("sslmode=no-verify");

    const normalizedDirect = normalizePostgresUrlForClient(directUrl);
    expect(normalizedDirect.isRemote).toBe(true);
    expect(normalizedDirect.connectionString).toContain("sslmode=no-verify");
  });
});

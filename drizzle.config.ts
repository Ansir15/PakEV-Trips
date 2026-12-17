import { defineConfig } from "drizzle-kit";
import { loadLocalEnvFile, normalizePostgresUrlForClient } from "./src/db/connection-url";

loadLocalEnvFile();

const rawMigrationUrl =
  process.env.DIRECT_URL ??
  process.env.DATABASE_URL ??
  "postgresql://pakev:pakev_dev@localhost:5432/pakev_trips";

const { connectionString } = normalizePostgresUrlForClient(rawMigrationUrl);

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
  verbose: true,
  strict: true,
});

import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://pakev:pakev_dev@localhost:5432/pakev_trips",
  },
  verbose: true,
  strict: true,
});

import { sql } from "drizzle-orm";
import { loadLocalEnvFile } from "./connection-url";
import { closeDb, getDb } from "./index";
import { seedDatabase } from "./seed";

export async function resetDatabase(options: { force?: boolean } = {}): Promise<void> {
  if (process.env.NODE_ENV === "production" && !options.force) {
    throw new Error("Refusing to reset database in production without --force.");
  }

  const db = getDb();
  await db.execute(
    sql`TRUNCATE TABLE saved_trips, user_vehicles, charger_reports, users, road_status, hotels, destinations, charging_stations, ev_variants, ev_models, ev_brands RESTART IDENTITY CASCADE`,
  );

  await seedDatabase();
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith("reset.ts");

if (isDirectExecution) {
  loadLocalEnvFile();
  if (process.env.DIRECT_URL) {
    process.env.DATABASE_URL = process.env.DIRECT_URL;
  }
  const force = process.argv.includes("--force");
  resetDatabase({ force })
    .then(() => {
      console.log("Database reset and re-seeded cleanly.");
    })
    .catch((error) => {
      console.error("Failed to reset database:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await closeDb();
    });
}

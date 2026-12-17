import { z } from "zod";

const booleanStringSchema = z
  .enum(["true", "false"])
  .default("true")
  .transform((value) => value === "true");

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    USE_MOCK_DATA: booleanStringSchema,
    DATABASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    DIRECT_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    ROUTING_PROVIDER: z.enum(["mock", "osrm", "ors"]).default("mock"),
    OSRM_BASE_URL: z.preprocess(
      emptyToUndefined,
      z.string().url().default("https://router.project-osrm.org"),
    ),
    ORS_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    ELEVATION_PROVIDER: z.enum(["mock", "open-meteo"]).default("mock"),
    WEATHER_PROVIDER: z.enum(["mock", "open-meteo"]).default("mock"),
    GEOCODING_PROVIDER: z.enum(["mock", "nominatim"]).default("mock"),
    AUTH_PROVIDER: z.enum(["mock", "supabase"]).default("mock"),
    NEXT_PUBLIC_SUPABASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    OPEN_CHARGE_MAP_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    NEXT_PUBLIC_APP_URL: z.preprocess(
      emptyToUndefined,
      z.string().url().default("http://localhost:3000"),
    ),
    NEXT_PUBLIC_MAP_TILE_URL: z.preprocess(
      emptyToUndefined,
      z.string().min(1).default("https://tile.openstreetmap.org/{z}/{x}/{y}.png"),
    ),
  })
  .superRefine((data, ctx) => {
    if (!data.USE_MOCK_DATA && !data.DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required when USE_MOCK_DATA is false.",
      });
    }
    if (data.ROUTING_PROVIDER === "ors" && !data.ORS_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["ORS_API_KEY"],
        message: "ORS_API_KEY is required when ROUTING_PROVIDER is set to ors.",
      });
    }
    if (
      data.AUTH_PROVIDER === "supabase" &&
      (!data.NEXT_PUBLIC_SUPABASE_URL || !data.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_SUPABASE_URL"],
        message:
          "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required when AUTH_PROVIDER is supabase.",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return result.data;
}

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

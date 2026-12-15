import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("accepts minimal offline mock environment", () => {
    const env = parseEnv({
      NODE_ENV: "development",
      USE_MOCK_DATA: "true",
    });

    expect(env.USE_MOCK_DATA).toBe(true);
    expect(env.ROUTING_PROVIDER).toBe("mock");
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it("requires DATABASE_URL when USE_MOCK_DATA is false", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        USE_MOCK_DATA: "false",
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it("requires ORS_API_KEY when ROUTING_PROVIDER is ors", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "development",
        USE_MOCK_DATA: "true",
        ROUTING_PROVIDER: "ors",
      }),
    ).toThrow(/ORS_API_KEY/);
  });

  it("accepts a full database and ORS configuration", () => {
    const env = parseEnv({
      NODE_ENV: "production",
      USE_MOCK_DATA: "false",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/pakev_trips",
      ROUTING_PROVIDER: "ors",
      ORS_API_KEY: "test-key",
    });

    expect(env.USE_MOCK_DATA).toBe(false);
    expect(env.DATABASE_URL).toContain("postgresql://");
    expect(env.ROUTING_PROVIDER).toBe("ors");
  });
});

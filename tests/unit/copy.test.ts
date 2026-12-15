import { describe, expect, it } from "vitest";
import { COPY } from "@/content/copy";

describe("COPY content rules", () => {
  it("contains the mandatory range disclaimer", () => {
    expect(COPY.app.disclaimer).toBe("This is an estimate, not a guarantee.");
  });

  it("avoids charging jargon in user-facing copy", () => {
    const serialized = JSON.stringify(COPY).toLowerCase();
    expect(serialized).not.toContain("dc fast-charging node");
    expect(serialized).not.toContain("kilowatt-hour");
  });
});

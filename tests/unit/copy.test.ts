import { describe, expect, it } from "vitest";
import { COPY } from "@/content/copy";

function collectAllStrings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(collectAllStrings);
  }
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(collectAllStrings);
  }
  return [];
}

describe("COPY content rules", () => {
  it("contains nav, hero, sections, footer, and buttons keys", () => {
    expect(COPY.nav).toBeDefined();
    expect(COPY.hero).toBeDefined();
    expect(COPY.sections).toBeDefined();
    expect(COPY.sections.howItWorks.steps).toHaveLength(3);
    expect(COPY.sections.features.items).toHaveLength(6);
    expect(COPY.hero.sampleCard.resultHeadline).toBe(
      "Lahore to Naran: 3 charging stops, about 5h 40m",
    );
    expect(COPY.footer).toBeDefined();
    expect(COPY.buttons).toBeDefined();
  });

  it("contains the mandatory range disclaimer", () => {
    expect(COPY.app.disclaimer).toBe("This is an estimate, not a guarantee.");
  });

  it("uses non-empty simple English without charging jargon", () => {
    const strings = collectAllStrings(COPY);
    expect(strings.length).toBeGreaterThan(20);
    for (const text of strings) {
      expect(text.trim().length).toBeGreaterThan(0);
    }

    const serialized = JSON.stringify(COPY).toLowerCase();
    expect(serialized).not.toContain("dc fast-charging node");
    expect(serialized).not.toContain("kilowatt-hour");
    expect(serialized).not.toContain("telemetry");
    expect(serialized).not.toContain("state of charge");
  });
});

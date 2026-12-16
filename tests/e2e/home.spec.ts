import { expect, test } from "@playwright/test";
import { COPY } from "../../src/content/copy";

test.describe("PakEV Trips Phase 1 landing page", () => {
  test("renders hero, sample trip card, all landing sections, and zero horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: COPY.hero.title })).toBeVisible();
    await expect(page.getByText(COPY.hero.subtitle)).toBeVisible();
    await expect(page.getByText(COPY.hero.sampleCard.resultHeadline)).toBeVisible();
    await expect(page.getByText(COPY.app.disclaimer).first()).toBeVisible();

    await expect(
      page.getByRole("heading", { level: 2, name: COPY.sections.howItWorks.title }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: COPY.sections.features.title }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: COPY.sections.destinations.title }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: COPY.sections.finalCta.title }),
    ).toBeVisible();

    const planButtons = page.getByRole("link", { name: COPY.buttons.planTrip });
    await expect(planButtons).toHaveCount(2);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test("toggles dark mode cleanly", async ({ page }) => {
    await page.goto("/");

    const toggle = page.getByRole("button", { name: COPY.nav.themeToggleLabel });
    await expect(toggle).toBeVisible();
    await toggle.click();

    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("exposes healthy /api/health endpoint in mock mode", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();

    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.mode).toBe("mock");
    expect(body.counts.vehicles).toBeGreaterThanOrEqual(10);
    expect(body.counts.chargingStations).toBeGreaterThanOrEqual(15);
  });
});

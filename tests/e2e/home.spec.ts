import { expect, test } from "@playwright/test";
import { COPY } from "../../src/content/copy";

test.describe("PakEV Trips Phase 1 home skeleton", () => {
  test("renders hero, primary action, disclaimer, and database preview", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: COPY.hero.title })).toBeVisible();
    await expect(page.getByRole("link", { name: COPY.buttons.startTripCheck })).toBeVisible();
    await expect(page.getByText(COPY.app.disclaimer).first()).toBeVisible();
    await expect(
      page.getByText(COPY.sections.preview.vehiclesLabel, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(COPY.sections.preview.chargersLabel, { exact: true }),
    ).toBeVisible();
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

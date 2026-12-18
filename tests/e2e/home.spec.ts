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

  test("clicks each navbar link, scrolls to each section, and opens /plan from main button", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");

    const navLabels = [
      { label: COPY.nav.howItWorks, sectionId: "#how-it-works" },
      { label: COPY.nav.features, sectionId: "#features" },
      { label: COPY.nav.destinations, sectionId: "#destinations" },
    ];

    for (const item of navLabels) {
      if (isMobile) {
        const menuToggle = page.getByRole("button", { name: COPY.nav.openMenuLabel });
        await menuToggle.click();
        await page.locator("#mobile-nav").getByRole("link", { name: item.label }).click();
      } else {
        await page
          .getByRole("navigation", { name: COPY.nav.primaryNavLabel })
          .getByRole("link", { name: item.label })
          .click();
      }

      await expect(page).toHaveURL(new RegExp(`${item.sectionId}$`));
      await expect(page.locator(item.sectionId)).toBeInViewport();
    }

    await page.getByRole("link", { name: COPY.buttons.planTrip }).first().click();
    await expect(page).toHaveURL(/\/plan/);
    await expect(
      page.getByRole("heading", { level: 1, name: COPY.tripForm.pageTitle }),
    ).toBeVisible();
  });

  test("navigates to destination detail page and back", async ({ page }) => {
    await page.goto("/");

    await page.locator('#destinations a[href="/destinations/murree"]').click();
    await expect(page).toHaveURL(/\/destinations\/murree$/);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "Murree" })).toBeVisible();
    await expect(main.getByText("Punjab", { exact: true }).first()).toBeVisible();
    await expect(main.getByText(`2291 ${COPY.sections.destinations.elevationUnit}`)).toBeVisible();

    await main.getByRole("link", { name: COPY.buttons.back }).click();
    await expect(page).toHaveURL(/\/#destinations$/);
  });

  test("stays in light mode and shows Sign in and Create account in the header", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");

    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.getByRole("button", { name: COPY.nav.themeToggleLabel })).toHaveCount(0);

    if (isMobile) {
      await page.getByRole("button", { name: COPY.nav.openMenuLabel }).click();
      await expect(
        page.locator("#mobile-nav").getByRole("link", { name: COPY.nav.signIn }),
      ).toBeVisible();
      await expect(
        page.locator("#mobile-nav").getByRole("link", { name: COPY.nav.createAccount }),
      ).toBeVisible();
    } else {
      await expect(page.getByRole("link", { name: COPY.nav.signIn }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: COPY.nav.createAccount }).first()).toBeVisible();
    }
  });

  test("exposes healthy /api/health endpoint in mock mode", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();

    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(["mock", "database"]).toContain(body.mode);
    expect(body.counts.vehicles).toBeGreaterThanOrEqual(25);
    expect(body.counts.chargingStations).toBe(20);
  });
});

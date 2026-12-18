import { expect, test } from "@playwright/test";
import { COPY } from "../../src/content/copy";

test.describe("Phase 2A: Trip Planner, Garage & Vehicles", () => {
  test("selects a vehicle, fills trip inputs, submits to /plan/result with URL state", async ({
    page,
  }) => {
    const workerErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && msg.text().includes("Worker failed to load")) {
        workerErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      if (err.message.includes("Worker failed to load")) {
        workerErrors.push(err.message);
      }
    });

    await page.goto("/plan");

    await expect(
      page.getByRole("heading", { level: 1, name: COPY.tripForm.pageTitle }),
    ).toBeVisible();

    // Quick search & select a vehicle
    await page.getByLabel(COPY.vehiclePicker.searchLabel).fill("Seal");
    await page
      .getByRole("button", { name: /BYD Seal/i })
      .first()
      .click();

    // Toggle relative's house option
    await page.getByLabel(COPY.tripForm.relativeHouseToggle).check();
    await expect(page.getByText(COPY.tripForm.relativeChargingTypeLabel)).toBeVisible();

    // Submit form
    await page.getByRole("button", { name: COPY.buttons.checkMyTrip }).click();

    await expect(page).toHaveURL(/\/plan\/result\?/);
    const currentUrl = page.url();
    expect(currentUrl).toContain("v=byd-seal");
    expect(currentUrl).toContain("rel=1");

    const main = page.getByRole("main");
    await expect(main.getByTestId("verdict-card")).toBeVisible({ timeout: 15_000 });
    await expect(
      main.getByRole("heading", {
        level: 1,
        name: /You can make it|Possible, but be careful|Not safe/,
      }),
    ).toBeVisible();
    await expect(main.getByText(COPY.planResult.relativeHouse.title)).toBeVisible();
    await expect(main.getByText(COPY.planResult.timeline.title)).toBeVisible();
    await expect(main.getByText(COPY.planResult.planB.title)).toBeVisible();
    await expect(main.getByText(COPY.app.disclaimer).first()).toBeVisible();
    expect(workerErrors).toEqual([]);

    // Edit trip returns to /plan with preserved state
    await main.getByRole("link", { name: COPY.planResult.actions.editTrip }).click();
    await expect(page).toHaveURL(/\/plan\?/);
    expect(page.url()).toContain("v=byd-seal");
  });

  test("protects My Garage behind sign-in and keeps each user's vehicles isolated", async ({
    page,
    request,
  }) => {
    await page.goto("/garage");

    await expect(
      page.getByRole("heading", { level: 1, name: COPY.garage.pageTitle }),
    ).toBeVisible();

    // Signed-out visitors see Sign in / Create account up front and locked garage message
    await expect(page.getByText(COPY.garage.lockedTitle)).toBeVisible();
    await expect(page.getByRole("tab", { name: COPY.garage.authTabSignIn })).toBeVisible();
    await expect(page.getByRole("tab", { name: COPY.garage.authTabMagicLink })).toBeVisible();

    // Inline password validation works on Create account tab
    await page.getByRole("tab", { name: COPY.garage.authTabSignUp }).click();
    await page.locator("#signup-email").fill("test-driver@example.com");
    await page.locator("#signup-password").fill("Password123");
    await page.locator("#signup-confirm").fill("Mismatch123");
    await page.getByRole("button", { name: COPY.garage.authSignUpButton }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: COPY.garage.authPasswordMismatchError }),
    ).toBeVisible();

    // Verify dedicated /login page is accessible
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: COPY.loginPage.title })).toBeVisible();

    // Full multi-user isolation flow when running with mock auth provider
    const sessionRes = await request.get("/api/auth/session");
    const sessionJson = (await sessionRes.json()) as { provider?: string };
    if (sessionJson.provider === "mock") {
      const userAEmail = `driver-a-${Date.now()}@pakev.test`;
      const userBEmail = `driver-b-${Date.now()}@pakev.test`;

      await page.getByRole("tab", { name: COPY.garage.authTabSignUp }).click();
      await page.locator("#signup-email").fill(userAEmail);
      await page.locator("#signup-password").fill("Password123");
      await page.locator("#signup-confirm").fill("Password123");
      await page.getByRole("button", { name: COPY.garage.authSignUpButton }).click();

      await expect(page).toHaveURL(/\/garage$/);
      await page.getByLabel(COPY.garage.nicknameLabel).fill("User A BYD");
      await page.getByRole("button", { name: COPY.garage.saveButton }).click();
      await expect(page.getByText("User A BYD")).toBeVisible();

      await page.getByRole("button", { name: COPY.garage.authSignOutButton }).click();
      await expect(page.getByText("User A BYD")).toBeHidden();
      await expect(page.getByText(COPY.garage.lockedTitle)).toBeVisible();

      await page.getByRole("tab", { name: COPY.garage.authTabSignUp }).click();
      await page.locator("#signup-email").fill(userBEmail);
      await page.locator("#signup-password").fill("Password123");
      await page.locator("#signup-confirm").fill("Password123");
      await page.getByRole("button", { name: COPY.garage.authSignUpButton }).click();

      await expect(page.getByText(COPY.garage.emptyTitle)).toBeVisible();
      await expect(page.getByText("User A BYD")).toHaveCount(0);
    }
  });

  test("browses /vehicles, opens detail page, and launches /plan with that vehicle", async ({
    page,
  }) => {
    await page.goto("/vehicles");

    await expect(
      page.getByRole("heading", { level: 1, name: COPY.vehiclesPage.title }),
    ).toBeVisible();

    await page.getByLabel(COPY.vehiclesPage.searchLabel).fill("Ioniq");
    await page
      .getByRole("link", { name: /Hyundai Ioniq 5/i })
      .first()
      .click();

    await expect(page).toHaveURL(/\/vehicles\/hyundai-ioniq-5-/);
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: COPY.buttons.planWithVehicle })).toBeVisible();

    await main.getByRole("link", { name: COPY.buttons.planWithVehicle }).click();
    await expect(page).toHaveURL(/\/plan\?vm=catalog&v=hyundai-ioniq-5-/);
  });
});

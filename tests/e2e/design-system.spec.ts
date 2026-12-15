import { expect, test } from "@playwright/test";
import { COPY } from "../../src/content/copy";

test.describe("Hidden /design-system page", () => {
  test("renders both light and dark theme previews with interactive components", async ({
    page,
  }) => {
    await page.goto("/design-system");

    await expect(
      page.getByRole("heading", { level: 1, name: COPY.designSystem.title }),
    ).toBeVisible();

    const lightPanel = page.locator('[data-theme-preview="light"]');
    const darkPanel = page.locator('[data-theme-preview="dark"]');

    await expect(lightPanel).toBeVisible();
    await expect(darkPanel).toBeVisible();

    // Verify Tabs interaction in light panel
    await lightPanel.getByRole("tab", { name: COPY.designSystem.tabPlanB }).click();
    await expect(lightPanel.getByText(COPY.designSystem.tabPlanBBody)).toBeVisible();

    // Verify Dialog opens and closes
    await lightPanel.getByRole("button", { name: COPY.designSystem.dialogTrigger }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: COPY.designSystem.dialogConfirm }).click();
    await expect(page.getByRole("dialog")).toBeHidden();

    // Verify Toast triggers cleanly
    await lightPanel.getByRole("button", { name: COPY.designSystem.toastTrigger }).click();
    await expect(page.getByText(COPY.designSystem.toastTitle)).toBeVisible();
  });
});

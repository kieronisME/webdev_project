import { expect, test } from "@playwright/test";

test("shows the example notes", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Milk, bread, coffee")).toBeVisible();
});
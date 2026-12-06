import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the page loads, shows the hotel name and has no axe violations", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Gościniec Uniejów" })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

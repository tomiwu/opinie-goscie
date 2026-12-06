import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the page loads at 390px with the star picker and has no axe violations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /stay|pobyt|Aufenthalt|перебування/i }),
  ).toBeVisible();
  await expect(page.getByRole("radiogroup")).toBeVisible();
  await expect(page.getByRole("radio", { name: /star|gwiazd|Stern|зір/i })).toHaveCount(5);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

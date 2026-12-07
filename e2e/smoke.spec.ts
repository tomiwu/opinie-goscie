import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";

async function expectMinTap(locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

test("the page loads at 390px with the star picker and has no axe violations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /stay|pobyt|Aufenthalt|перебування/i }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Gościniec Uniejów" })).toBeVisible();
  await expect(page.getByRole("radiogroup")).toBeVisible();
  await expect(page.getByRole("radio", { name: /star|gwiazd|Stern|зір/i })).toHaveCount(5);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

  for (const name of ["PL", "EN", "DE", "UK"]) {
    await expectMinTap(page.getByRole("button", { name, exact: true }));
  }
  for (const radio of await page.getByRole("radio").all()) {
    await expectMinTap(radio);
  }
  await expectMinTap(page.locator("summary"));

  const logoLink = page.getByRole("link", { name: "Gościniec Uniejów" });
  await expect(logoLink).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);

  const header = page.locator(".page-header");
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  await page.keyboard.press("Tab");
  await expect(logoLink).toBeFocused();
  await expect(logoLink).toHaveCSS("outline-color", "rgb(31, 95, 134)");

  await page.keyboard.press("Tab");
  const polish = page.getByRole("button", { name: "PL", exact: true });
  await expect(polish).toBeFocused();
  await expect(polish).toHaveCSS("outline-color", "rgb(31, 95, 134)");
});

test("the guest can switch language, read the place, and score with an arrow key", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?place=reception");
  const place = page.locator(".place-chip");
  await expect(place).toHaveText("Reception");
  await page.getByRole("button", { name: "PL", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jak oceniasz pobyt?");
  await expect(place).toHaveText("Recepcja");
  await page.locator("summary").click();
  await expect(page.locator("details")).toHaveJSProperty("open", true);
  await page.getByRole("radio", { name: "1 gwiazdka" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "Oceń poszczególne obszary" })).toBeVisible();
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { HOTEL_NAME } from "../src/shared/config";
import { t } from "../src/shared/i18n/index";
import type { Lang } from "../src/shared/lang";

const SCREEN_DIR = path.join("test-results", "screens");
const NIGHT_BG = "rgb(14, 26, 34)";

const FIRST_SCREEN_LOCALES = [
  { playwrightLocale: "en-GB", lang: "en" as Lang, placeLabel: "Reception" },
  { playwrightLocale: "pl-PL", lang: "pl" as Lang, placeLabel: "Recepcja" },
] as const;

async function expectNoHorizontalScroll(page: import("@playwright/test").Page): Promise<void> {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function expectPaperHeader(page: import("@playwright/test").Page): Promise<void> {
  const header = page.locator(".page-header");
  await expect(header).toBeVisible();
  const bg = await header.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).not.toBe(NIGHT_BG);
}

async function expectNoAxe(page: import("@playwright/test").Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

for (const { playwrightLocale, lang, placeLabel } of FIRST_SCREEN_LOCALES) {
  test.describe(`first screen (${playwrightLocale})`, () => {
    test.use({ locale: playwrightLocale });

    test("shows logo, chip, title, lead line, and five stars without a dark header", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/?place=reception");

      await expect(page.getByRole("link", { name: HOTEL_NAME })).toBeVisible();
      await expect(page.locator(".place-chip")).toHaveText(placeLabel);
      await expect(
        page.getByRole("heading", { level: 1, name: t(lang, "questionStay") }),
      ).toBeVisible();
      await expect(page.getByText(t(lang, "firstLead"))).toBeVisible();
      await expect(page.getByRole("radio")).toHaveCount(5);

      await expectPaperHeader(page);
      await expectNoHorizontalScroll(page);
      await expectNoAxe(page);
    });
  });
}

test("saves first-screen screenshots at mobile and desktop widths", async ({ page }) => {
  await mkdir(SCREEN_DIR, { recursive: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?place=reception");
  await expectPaperHeader(page);
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: path.join(SCREEN_DIR, "first-390.png"), fullPage: true });

  await page.setViewportSize({ width: 1280, height: 800 });
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: path.join(SCREEN_DIR, "first-1280.png"), fullPage: true });
});

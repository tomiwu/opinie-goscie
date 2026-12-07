import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { HOTEL_NAME, places } from "../src/shared/config";
import { t } from "../src/shared/i18n/index";
import type { Lang } from "../src/shared/lang";

const SCREEN_DIR = path.join("test-results", "screens");

const FIRST_SCREEN_LOCALES = [
  { playwrightLocale: "en-GB", lang: "en" },
  { playwrightLocale: "pl-PL", lang: "pl" },
] as const satisfies readonly { playwrightLocale: string; lang: Lang }[];

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectPaperHeader(page: Page): Promise<void> {
  const header = page.locator(".page-header");
  await expect(header).toBeVisible();
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
}

async function expectNoAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

async function readBox(locator: Locator): Promise<{ x: number; width: number; height: number }> {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("Element has no box.");
  return box;
}

async function expectLogoOnPaper(page: Page): Promise<void> {
  const box = await readBox(page.getByRole("link", { name: HOTEL_NAME }));
  expect(box.width).toBeGreaterThan(124);
  expect(box.width).toBeLessThan(140);
  expect(box.x).toBeLessThan(40);
}

async function expectCenteredColumn(page: Page): Promise<void> {
  const box = await readBox(page.getByRole("link", { name: HOTEL_NAME }));
  expect(box.x).toBeGreaterThan(80);
}

async function expectCenteredStars(page: Page): Promise<void> {
  const viewportWidth = page.viewportSize()?.width ?? 0;
  const first = await readBox(page.getByRole("radio").first());
  const last = await readBox(page.getByRole("radio").nth(4));
  const mid = (first.x + last.x + last.width) / 2;
  expect(Math.abs(mid - viewportWidth / 2)).toBeLessThan(16);
}

for (const { playwrightLocale, lang } of FIRST_SCREEN_LOCALES) {
  test.describe(`first screen (${playwrightLocale})`, () => {
    test.use({ locale: playwrightLocale });

    test("shows logo, chip, title, lead line, and five stars without a dark header", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/?place=reception");

      await expectLogoOnPaper(page);
      await expect(page.locator(".place-chip")).toHaveText(places.reception[lang]);
      await expect(
        page.getByRole("heading", { level: 1, name: t(lang, "questionStay") }),
      ).toBeVisible();
      await expect(page.getByText(t(lang, "firstLead"))).toBeVisible();
      await expect(page.getByRole("radio")).toHaveCount(5);

      await expectPaperHeader(page);
      await expectCenteredStars(page);
      await expectNoHorizontalScroll(page);
      await expectNoAxe(page);

      await page.setViewportSize({ width: 1280, height: 800 });
      await expectCenteredColumn(page);
      await expectCenteredStars(page);
      await expectNoHorizontalScroll(page);
    });
  });
}

test.describe("first screen screenshots", () => {
  test.use({ locale: "en-GB" });

  test("saves first-screen screenshots at mobile and desktop widths", async ({ page }) => {
    await mkdir(SCREEN_DIR, { recursive: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?place=reception");
    await page.getByLabel(t("en", "roomLabel")).fill("101");
    await expectPaperHeader(page);
    await expectNoHorizontalScroll(page);
    const mobileLead = await readBox(page.getByText(t("en", "firstLead")));
    await page.screenshot({ path: path.join(SCREEN_DIR, "first-390.png"), fullPage: true });

    await page.setViewportSize({ width: 1280, height: 800 });
    await expectNoHorizontalScroll(page);
    const desktopLead = await readBox(page.getByText(t("en", "firstLead")));
    expect(mobileLead.height).toBeGreaterThan(desktopLead.height);
    await page.screenshot({ path: path.join(SCREEN_DIR, "first-1280.png"), fullPage: true });
  });
});

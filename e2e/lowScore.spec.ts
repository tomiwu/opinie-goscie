import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { MAX_CONTACT } from "../src/shared/answer";
import { t } from "../src/shared/i18n/index";
import type { Lang } from "../src/shared/lang";
import { HONEYPOT_FIELD_NAME } from "../src/web/honeypot";

const LANGS: readonly Lang[] = ["en", "pl", "de", "uk"];

async function expectMinTap(locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

async function expectNoScroll(page: Page): Promise<void> {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function expectNoAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test("contact step works in every language after a low area score", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("radio", { name: t("en", "starAria2") }).click();
  await page.getByRole("button", { name: t("en", "continueButton") }).click();
  await expect(page.getByLabel(t("en", "contactLabel"))).toHaveAttribute(
    "maxlength",
    String(MAX_CONTACT),
  );
  await expect(page.getByLabel(t("en", "contactLabel"))).toBeDisabled();
  await expectMinTap(page.getByRole("button", { name: t("en", "sendButton") }));
  await expectMinTap(page.getByRole("button", { name: t("en", "contactDecline") }));
  await expectNoScroll(page);
  await expectNoAxe(page);

  for (const lang of LANGS) {
    await page.getByRole("button", { name: lang.toUpperCase(), exact: true }).click();
    await expect(page.getByRole("heading", { name: t(lang, "contactStepTitle") })).toBeVisible();
    await expect(page.getByLabel(t(lang, "contactLabel"))).toBeDisabled();
    await expectNoAxe(page);
  }

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.getByRole("checkbox", { name: t("en", "consentText") }).check();
  await page.getByLabel(t("en", "contactLabel")).fill("test@example.com");
  await page.getByRole("button", { name: t("en", "sendButton") }).click();

  await expect(page.getByRole("heading", { name: t("en", "thanksNoInvite") })).toBeVisible();
  await expect(page.getByRole("link", { name: t("en", "reviewGoogle") })).toHaveCount(0);
  await expectNoScroll(page);
  await expectNoAxe(page);

  await page.goto("/");
  await page.getByRole("radio", { name: t("en", "starAria3") }).click();
  await page.getByRole("button", { name: t("en", "continueButton") }).click();
  const storedBefore = await page.evaluate(() => localStorage.getItem("og-test-answers"));
  await page.locator(`input[name="${HONEYPOT_FIELD_NAME}"]`).fill("bot");
  await page.getByRole("button", { name: t("en", "contactDecline") }).click();
  await expect(page.getByRole("heading", { name: t("en", "thanksNoInvite") })).toBeVisible();
  const storedAfter = await page.evaluate(() => localStorage.getItem("og-test-answers"));
  expect(storedAfter).toBe(storedBefore);
  await expectNoAxe(page);
});

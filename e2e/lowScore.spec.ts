import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { MAX_CONTACT, MAX_DETAILS, MAX_ROOM } from "../src/shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../src/shared/config";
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

test("1-3 star form works in every language and has no axe violations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("radio", { name: t("en", "starAria2") }).click();
  await expectMinTap(page.locator("label.chip").first());
  await page.getByRole("button", { name: t("en", "backToStars") }).focus();
  await page.keyboard.press("Tab");
  const roomChip = page.locator("label.chip").first();
  await expect(page.getByRole("checkbox", { name: t("en", "categoryRoom") })).toBeFocused();
  await expect(roomChip).toHaveCSS("outline-style", "solid");
  await expect(roomChip).toHaveCSS("outline-color", "rgb(31, 95, 134)");
  await expect(page.getByLabel(t("en", "detailsLabel"))).toHaveAttribute(
    "maxlength",
    String(MAX_DETAILS),
  );
  await expect(page.getByLabel(t("en", "roomLabel"))).toHaveAttribute(
    "maxlength",
    String(MAX_ROOM),
  );
  await expect(page.getByLabel(t("en", "contactLabel"))).toHaveAttribute(
    "maxlength",
    String(MAX_CONTACT),
  );
  await expect(page.getByLabel(t("en", "contactLabel"))).toBeDisabled();
  await expectMinTap(page.getByRole("button", { name: t("en", "sendButton") }));
  await expectNoScroll(page);
  await expectNoAxe(page);

  for (const lang of LANGS) {
    await page.getByRole("button", { name: lang.toUpperCase(), exact: true }).click();
    await expect(
      page.getByRole("checkbox", { name: t(lang, "categoryCleanliness") }),
    ).toBeVisible();
    await expect(page.getByLabel(t(lang, "contactLabel"))).toBeDisabled();
    await expectNoAxe(page);
  }

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.getByRole("checkbox", { name: t("en", "categoryNoise") }).check();
  await page.getByLabel(t("en", "detailsLabel")).fill("Loud corridor at night");
  await page.getByLabel(t("en", "roomLabel")).fill("101");
  await page.getByRole("checkbox", { name: t("en", "consentText") }).check();
  await page.getByLabel(t("en", "contactLabel")).fill("test@example.com");
  await page.getByRole("button", { name: t("en", "sendButton") }).click();

  await expect(page.getByRole("heading", { level: 2, name: t("en", "thanksLow") })).toBeVisible();
  await expect(page.getByText(t("en", "publicLinkHint"))).toBeVisible();
  const google = page.getByRole("link", { name: t("en", "reviewGoogle") });
  const facebook = page.getByRole("link", { name: t("en", "reviewFacebook") });
  await expect(google).toHaveAttribute("href", googleReviewUrl);
  await expect(facebook).toHaveAttribute("href", facebookReviewUrl);
  await expectNoScroll(page);
  await expectNoAxe(page);

  await page.goto("/");
  await page.getByRole("radio", { name: t("en", "starAria3") }).click();
  const storedBefore = await page.evaluate(() => localStorage.getItem("og-test-answers"));
  await page.locator(`input[name="${HONEYPOT_FIELD_NAME}"]`).fill("   ");
  await page.getByRole("button", { name: t("en", "sendButton") }).click();
  await expect(page.getByRole("heading", { level: 2, name: t("en", "thanksLow") })).toBeVisible();
  const storedAfter = await page.evaluate(() => localStorage.getItem("og-test-answers"));
  expect(storedAfter).toBe(storedBefore);
  await expectNoAxe(page);
});

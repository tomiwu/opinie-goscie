import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { MAX_DETAILS, MAX_ROOM } from "../src/shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../src/shared/config";
import { t } from "../src/shared/i18n/index";
import type { Lang } from "../src/shared/lang";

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

test("5-star and 4-star screens work in every language and have no axe violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.context().route("https://example.invalid/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/plain", body: "ok" });
  });
  await page.goto("/");

  await page.getByRole("radio", { name: t("en", "starAria5") }).click();
  for (const lang of LANGS) {
    await page.getByRole("button", { name: lang.toUpperCase(), exact: true }).click();
    await expect(
      page.getByRole("heading", { level: 2, name: t(lang, "thanksFive") }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
    await expect(page.getByRole("link", { name: t(lang, "reviewFacebook") })).toBeVisible();
    await expectNoScroll(page);
    await expectNoAxe(page);
  }

  await page.getByRole("button", { name: "EN", exact: true }).click();
  const google = page.getByRole("link", { name: t("en", "reviewGoogle") });
  const facebook = page.getByRole("link", { name: t("en", "reviewFacebook") });
  await expect(google).toHaveAttribute("href", googleReviewUrl);
  await expect(google).toHaveAttribute("target", "_blank");
  await expect(google).toHaveAttribute("rel", "noopener");
  await expect(facebook).toHaveAttribute("href", facebookReviewUrl);
  await expect(facebook).toHaveAttribute("target", "_blank");
  await expect(facebook).toHaveAttribute("rel", "noopener");
  await expectMinTap(google);
  await expectMinTap(facebook);
  await expectMinTap(page.getByRole("button", { name: t("en", "backToStars") }));

  await page.getByRole("button", { name: t("en", "backToStars") }).click();
  await page.getByRole("radio", { name: t("en", "starAria4") }).click();
  const details = page.getByLabel(t("en", "improveQuestion"));
  const room = page.getByLabel(t("en", "roomLabel"));
  await expect(details).toHaveAttribute("maxlength", String(MAX_DETAILS));
  await expect(room).toHaveAttribute("maxlength", String(MAX_ROOM));
  await expect(room).toHaveAttribute("inputmode", "text");
  await expectMinTap(page.getByRole("button", { name: t("en", "sendButton") }));
  await expectMinTap(room);
  await expectMinTap(page.getByRole("button", { name: t("en", "backToStars") }));
  await expectNoScroll(page);
  await expectNoAxe(page);

  await room.fill("101");
  await details.fill("Warmer room");
  await page.getByRole("button", { name: t("en", "sendButton") }).click();
  await expect(page.getByRole("heading", { level: 2, name: t("en", "thanksFour") })).toBeVisible();
  await expectNoScroll(page);
  await expectNoAxe(page);
  await expectMinTap(page.getByRole("link", { name: t("en", "reviewFacebook") }));

  const facebookPopup = page.waitForEvent("popup");
  await page.getByRole("link", { name: t("en", "reviewFacebook") }).click();
  await expect(await facebookPopup).toHaveURL(facebookReviewUrl);

  await page.goto("/");
  await page.getByRole("radio", { name: t("en", "starAria5") }).click();
  const googlePopup = page.waitForEvent("popup");
  await page.getByRole("link", { name: t("en", "reviewGoogle") }).click();
  await expect(await googlePopup).toHaveURL(googleReviewUrl);
});

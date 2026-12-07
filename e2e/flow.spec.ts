import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Answer } from "../src/shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../src/shared/config";
import { t } from "../src/shared/i18n/index";
import type { Lang } from "../src/shared/lang";
import { QUEUE_KEY, TEST_ANSWERS_KEY } from "../src/web/send";
import { ENDPOINT_PREVIEW_PORT, FEEDBACK_ENDPOINT } from "./feedbackEndpoint";

const FLOW_LOCALES = [
  { playwrightLocale: "pl-PL", lang: "pl" },
  { playwrightLocale: "en-GB", lang: "en" },
  { playwrightLocale: "de-DE", lang: "de" },
  { playwrightLocale: "uk-UA", lang: "uk" },
] as const satisfies readonly { playwrightLocale: string; lang: Lang }[];

async function expectNoAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

async function openFresh(page: Page, path = "/"): Promise<void> {
  await page.addInitScript(() => {
    localStorage.clear();
  });
  await page.goto(path);
  await expectNoAxe(page);
}

function readStoredAnswers(raw: string | null): Answer[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed as Answer[];
}

async function fillLowForm(page: Page, lang: Lang, details: string): Promise<void> {
  await page.getByRole("checkbox", { name: t(lang, "categoryNoise") }).check();
  await page.getByLabel(t(lang, "detailsLabel")).fill(details);
  await page.getByLabel(t(lang, "roomLabel")).fill("101");
  await page.getByRole("checkbox", { name: t(lang, "consentText") }).check();
  await page.getByLabel(t(lang, "contactLabel")).fill("test@example.com");
}

function expectLowAnswer(answer: Answer | null | undefined, lang: Lang, details: string): void {
  expect(answer).toMatchObject({
    stars: 2,
    lang,
    place: "reception",
    room: "101",
    contact: "test@example.com",
    contactConsent: true,
    categories: [],
    categoryScores: {},
    details,
  });
}

for (const { playwrightLocale, lang } of FLOW_LOCALES) {
  test.describe(`star flow (${playwrightLocale})`, () => {
    test.use({ locale: playwrightLocale, viewport: { width: 390, height: 844 } });

    test("5-star path shows thanks and public review links from config", async ({ page }) => {
      await openFresh(page);
      await expect(
        page.getByRole("heading", { level: 1, name: t(lang, "questionStay") }),
      ).toBeVisible();
      await page.getByRole("radio", { name: t(lang, "starAria5") }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: t(lang, "thanksFive") }),
      ).toBeVisible();
      const google = page.getByRole("link", { name: t(lang, "reviewGoogle") });
      const facebook = page.getByRole("link", { name: t(lang, "reviewFacebook") });
      await expect(google).toBeVisible();
      await expect(facebook).toBeVisible();
      await expect(google).toHaveAttribute("href", googleReviewUrl);
      await expect(facebook).toHaveAttribute("href", facebookReviewUrl);
      await expectNoAxe(page);
    });

    test("4-star path collects feedback and shows the public choice", async ({ page }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria4") }).click();
      await expect(page.getByLabel(t(lang, "improveQuestion"))).toBeVisible();
      await expect(page.getByLabel(t(lang, "roomLabel"))).toBeVisible();
      await expectNoAxe(page);
      await page.getByLabel(t(lang, "improveQuestion")).fill("E2E warmer room");
      await page.getByLabel(t(lang, "roomLabel")).fill("101");
      await page.getByRole("button", { name: t(lang, "sendButton") }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: t(lang, "thanksFour") }),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewFacebook") })).toBeVisible();
      await expectNoAxe(page);
    });

    test("2-star path stores the answer in test mode and shows small public links", async ({
      page,
    }) => {
      await openFresh(page, "/?place=reception");
      await page.getByRole("radio", { name: t(lang, "starAria2") }).click();
      await expect(
        page.getByRole("checkbox", { name: t(lang, "categoryCleanliness") }),
      ).toBeVisible();
      await expectNoAxe(page);
      const details = "E2E corridor noise";
      await fillLowForm(page, lang, details);
      await page.getByRole("button", { name: t(lang, "sendButton") }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: t(lang, "thanksLow") }),
      ).toBeVisible();
      await expect(page.getByText(t(lang, "publicLinkHint"))).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewFacebook") })).toBeVisible();
      await expectNoAxe(page);
      const raw = await page.evaluate((key) => localStorage.getItem(key), TEST_ANSWERS_KEY);
      const answers = readStoredAnswers(raw);
      expect(answers).toHaveLength(1);
      expectLowAnswer(answers[0], lang, details);
    });

    test("posts the answer to the endpoint @endpoint", async ({ page }) => {
      let posted: Answer | null = null;
      await page.route(FEEDBACK_ENDPOINT, async (route) => {
        expect(route.request().method()).toBe("POST");
        expect(route.request().url()).toBe(FEEDBACK_ENDPOINT);
        posted = JSON.parse(route.request().postData() ?? "null") as Answer;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      });
      await openFresh(page, "/?place=reception");
      expect(new URL(page.url()).port).toBe(String(ENDPOINT_PREVIEW_PORT));
      await expect(page.getByText(t(lang, "testModeBadge"))).toHaveCount(0);
      await page.getByRole("radio", { name: t(lang, "starAria2") }).click();
      const details = "E2E endpoint body";
      await fillLowForm(page, lang, details);
      await page.getByRole("button", { name: t(lang, "sendButton") }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: t(lang, "thanksLow") }),
      ).toBeVisible();
      await expectNoAxe(page);
      expectLowAnswer(posted, lang, details);
      const queued = await page.evaluate((key) => localStorage.getItem(key), QUEUE_KEY);
      expect(readStoredAnswers(queued)).toHaveLength(0);
      const stored = await page.evaluate((key) => localStorage.getItem(key), TEST_ANSWERS_KEY);
      expect(stored).toBeNull();
    });
  });
}

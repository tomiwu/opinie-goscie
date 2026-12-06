import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Answer } from "../src/shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../src/shared/config";
import { t } from "../src/shared/i18n/index";
import type { Lang } from "../src/shared/lang";
import { HONEYPOT_FIELD_NAME } from "../src/web/honeypot";
import { QUEUE_KEY, TEST_ANSWERS_KEY } from "../src/web/send";
import { ENDPOINT_PREVIEW_PORT } from "./feedbackEndpoint";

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
      await page.getByRole("checkbox", { name: t(lang, "categoryNoise") }).check();
      await page.getByLabel(t(lang, "detailsLabel")).fill("E2E corridor noise");
      await page.getByLabel(t(lang, "roomLabel")).fill("101");
      await page.getByRole("checkbox", { name: t(lang, "consentText") }).check();
      await page.getByLabel(t(lang, "contactLabel")).fill("test@example.com");
      await page.locator(`input[name="${HONEYPOT_FIELD_NAME}"]`).fill("");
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
      expect(answers[0]?.stars).toBe(2);
      expect(answers[0]?.lang).toBe(lang);
      expect(answers[0]?.place).toBe("reception");
    });

    test("posts the answer to the endpoint @endpoint", async ({ page }) => {
      test.setTimeout(60_000);
      await page.addInitScript((path) => {
        const realFetch = window.fetch.bind(window);
        Object.defineProperty(window, "__e2ePosted", {
          value: null,
          writable: true,
          configurable: true,
        });
        window.fetch = async (input, init) => {
          const href =
            typeof input === "string" ? input : input instanceof Request ? input.url : input.href;
          const url = new URL(href, window.location.href);
          if (url.pathname === path && init?.method === "POST" && typeof init.body === "string") {
            (window as unknown as { __e2ePosted: unknown }).__e2ePosted = JSON.parse(init.body);
            return new Response("{}", {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
          return realFetch(input, init);
        };
      }, "/api/answers");
      let posted: Answer | null = null;
      await page.route("**/api/answers", async (route) => {
        const request = route.request();
        if (request.method() !== "POST") {
          await route.continue();
          return;
        }
        posted = JSON.parse(request.postData() ?? "null") as Answer;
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
      await page.getByRole("checkbox", { name: t(lang, "categoryOther") }).check();
      await page.getByLabel(t(lang, "detailsLabel")).fill("E2E endpoint body");
      await page.getByLabel(t(lang, "roomLabel")).fill("101");
      await page.getByRole("checkbox", { name: t(lang, "consentText") }).check();
      await page.getByLabel(t(lang, "contactLabel")).fill("test@example.com");
      await page.locator(`input[name="${HONEYPOT_FIELD_NAME}"]`).fill("");
      await page.getByRole("button", { name: t(lang, "sendButton") }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: t(lang, "thanksLow") }),
      ).toBeVisible();
      await expect
        .poll(
          async () => {
            if (posted) return posted;
            return page.evaluate(() => (window as unknown as { __e2ePosted?: Answer }).__e2ePosted);
          },
          { timeout: 15_000 },
        )
        .not.toBeNull();
      if (!posted) {
        posted = await page.evaluate(
          () => (window as unknown as { __e2ePosted?: Answer }).__e2ePosted ?? null,
        );
      }
      await expectNoAxe(page);
      expect(posted).not.toBeNull();
      if (posted === null) return;
      expect(posted.stars).toBe(2);
      expect(posted.lang).toBe(lang);
      expect(posted.place).toBe("reception");
      const queued = await page.evaluate((key) => localStorage.getItem(key), QUEUE_KEY);
      expect(readStoredAnswers(queued)).toHaveLength(0);
      const stored = await page.evaluate((key) => localStorage.getItem(key), TEST_ANSWERS_KEY);
      expect(stored).toBeNull();
    });
  });
}

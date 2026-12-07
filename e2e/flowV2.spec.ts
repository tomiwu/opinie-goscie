import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { Answer } from "../src/shared/answer";
import { t } from "../src/shared/i18n/index";
import type { MessageKey } from "../src/shared/i18n/en";
import type { Lang } from "../src/shared/lang";
import { QUEUE_KEY, TEST_ANSWERS_KEY } from "../src/web/send";
import { ENDPOINT_PREVIEW_PORT, FEEDBACK_ENDPOINT } from "./feedbackEndpoint";
import { createReceiverHarness } from "./receiverHarness";

const SCREEN_DIR = path.join("test-results", "screens");

const FLOW_V2_LOCALES = [
  { playwrightLocale: "en-GB", lang: "en" },
  { playwrightLocale: "pl-PL", lang: "pl" },
] as const satisfies readonly { playwrightLocale: string; lang: Lang }[];

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectNoAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

async function openFresh(page: Page, path = "/"): Promise<void> {
  await page.addInitScript(() => {
    localStorage.clear();
  });
  await page.goto(path);
}

function readStoredAnswers(raw: string | null): Answer[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed as Answer[];
}

async function rateArea(page: Page, lang: Lang, areaKey: MessageKey, star: number): Promise<void> {
  const row = page.locator(".area-row").filter({ hasText: t(lang, areaKey) });
  await row.getByRole("radio", { name: t(lang, `starAria${star}` as "starAria1") }).click();
}

for (const { playwrightLocale, lang } of FLOW_V2_LOCALES) {
  test.describe(`flow v2 (${playwrightLocale})`, () => {
    test.use({ locale: playwrightLocale, viewport: { width: 390, height: 844 } });

    test("5 stars skips the area screen and opens invitation", async ({ page }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria5") }).click();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
      await expect(page.getByText(t(lang, "areasTitle"))).toHaveCount(0);
      await expectNoHorizontalScroll(page);
      await expectNoAxe(page);
    });

    test("3 stars and all rated areas 4-5 leads to invitation", async ({ page }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria3") }).click();
      await rateArea(page, lang, "categoryRoom", 4);
      await rateArea(page, lang, "categoryStaff", 5);
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
      await expectNoAxe(page);
    });

    test("3 stars and one area at 2 shows contact then thanks without public links", async ({
      page,
    }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria3") }).click();
      await rateArea(page, lang, "categoryRoom", 2);
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "contactStepTitle") })).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toHaveCount(0);
      await expect(page.getByRole("link", { name: t(lang, "reviewFacebook") })).toHaveCount(0);
      await page.getByRole("checkbox", { name: t(lang, "consentText") }).check();
      await page.getByLabel(t(lang, "contactLabel")).fill("test@example.com");
      await page.getByRole("button", { name: t(lang, "sendButton") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "thanksNoInvite") })).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toHaveCount(0);
      await expect(page.getByRole("link", { name: t(lang, "reviewFacebook") })).toHaveCount(0);
      await expectNoAxe(page);
    });

    test("3 stars with no area rated goes to contact", async ({ page }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria3") }).click();
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "contactStepTitle") })).toBeVisible();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toHaveCount(0);
      await expect(page.getByRole("link", { name: t(lang, "reviewFacebook") })).toHaveCount(0);
    });

    test("4 stars with no area rated leads to invitation", async ({ page }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria4") }).click();
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
    });

    test("restaurant place shows 4 areas and reception shows 6", async ({ page }) => {
      await openFresh(page, "/?place=restaurant");
      await page.getByRole("radio", { name: t(lang, "starAria3") }).click();
      await expect(page.locator(".area-row")).toHaveCount(4);
      await openFresh(page, "/?place=reception");
      await page.getByRole("radio", { name: t(lang, "starAria3") }).click();
      await expect(page.locator(".area-row")).toHaveCount(6);
    });

    test("room typed on screen 1 is stored in the sent answer", async ({ page }) => {
      await openFresh(page);
      await page.getByLabel(t(lang, "roomLabel")).fill("101");
      await page.getByRole("radio", { name: t(lang, "starAria5") }).click();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
      const raw = await page.evaluate((key) => localStorage.getItem(key), TEST_ANSWERS_KEY);
      const answers = readStoredAnswers(raw);
      expect(answers).toHaveLength(1);
      expect(answers[0]?.room).toBe("101");
    });

    test("a skipped area is absent from categoryScores", async ({ page }) => {
      await openFresh(page);
      await page.getByRole("radio", { name: t(lang, "starAria4") }).click();
      await rateArea(page, lang, "categoryRestaurant", 5);
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await expect(page.getByRole("link", { name: t(lang, "reviewGoogle") })).toBeVisible();
      const raw = await page.evaluate((key) => localStorage.getItem(key), TEST_ANSWERS_KEY);
      const answer = readStoredAnswers(raw)[0];
      expect(answer?.categoryScores).toEqual({ restaurant: 5 });
    });

    test("stores early area answer without contact when the guest reaches contact @endpoint", async ({
      page,
    }) => {
      const receiver = createReceiverHarness();
      await page.route(FEEDBACK_ENDPOINT, async (route) => {
        const out = receiver.fulfill(route.request().postData());
        await route.fulfill({
          status: out.status,
          contentType: "application/json",
          body: out.body ?? "{}",
        });
      });
      await openFresh(page, `/?place=reception`);
      await page.getByRole("radio", { name: t(lang, "starAria2") }).click();
      await rateArea(page, lang, "categoryNoise", 1);
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "contactStepTitle") })).toBeVisible();
      expect(receiver.countRows()).toBe(1);
      expect(receiver.onlyRow()).toMatchObject({
        stars: 2,
        lang,
        place: "reception",
        categoryScores: { noise: 1 },
        contact: "",
        contactConsent: false,
        publicChoice: null,
      });
    });

    test("stores one row with contact after the guest submits contact @endpoint", async ({
      page,
    }) => {
      const receiver = createReceiverHarness();
      await page.route(FEEDBACK_ENDPOINT, async (route) => {
        const out = receiver.fulfill(route.request().postData());
        await route.fulfill({
          status: out.status,
          contentType: "application/json",
          body: out.body ?? "{}",
        });
      });
      await openFresh(page, `/?place=reception`);
      await page.getByRole("radio", { name: t(lang, "starAria2") }).click();
      await rateArea(page, lang, "categoryNoise", 1);
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await page.getByRole("checkbox", { name: t(lang, "consentText") }).check();
      await page.getByLabel(t(lang, "contactLabel")).fill("test@example.com");
      await page.getByRole("button", { name: t(lang, "sendButton") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "thanksNoInvite") })).toBeVisible();
      expect(receiver.countRows()).toBe(1);
      expect(receiver.onlyRow()).toMatchObject({
        contact: "test@example.com",
        contactConsent: true,
        categoryScores: { noise: 1 },
      });
    });

    test("stores one row with google after the guest clicks Google @endpoint", async ({ page }) => {
      const receiver = createReceiverHarness();
      await page.route(FEEDBACK_ENDPOINT, async (route) => {
        const out = receiver.fulfill(route.request().postData());
        await route.fulfill({
          status: out.status,
          contentType: "application/json",
          body: out.body ?? "{}",
        });
      });
      await openFresh(page, `/?place=reception`);
      await page.getByRole("radio", { name: t(lang, "starAria5") }).click();
      await page.getByRole("link", { name: t(lang, "reviewGoogle") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "thanksFive") })).toBeVisible();
      expect(receiver.countRows()).toBe(1);
      expect(receiver.onlyRow()).toMatchObject({
        stars: 5,
        publicChoice: "google",
        contact: "",
      });
    });

    test("posts the contact-path answer to the endpoint @endpoint", async ({ page }) => {
      const receiver = createReceiverHarness();
      await page.route(FEEDBACK_ENDPOINT, async (route) => {
        const out = receiver.fulfill(route.request().postData());
        await route.fulfill({
          status: out.status,
          contentType: "application/json",
          body: out.body ?? "{}",
        });
      });
      await openFresh(page, `/?place=reception`);
      expect(new URL(page.url()).port).toBe(String(ENDPOINT_PREVIEW_PORT));
      await page.getByRole("radio", { name: t(lang, "starAria2") }).click();
      await rateArea(page, lang, "categoryNoise", 1);
      await page.getByRole("button", { name: t(lang, "continueButton") }).click();
      await page.getByRole("button", { name: t(lang, "contactDecline") }).click();
      await expect(page.getByRole("heading", { name: t(lang, "thanksNoInvite") })).toBeVisible();
      expect(receiver.onlyRow()).toMatchObject({
        stars: 2,
        lang,
        place: "reception",
        categoryScores: { noise: 1 },
        publicChoice: null,
      });
      const queued = await page.evaluate((key) => localStorage.getItem(key), QUEUE_KEY);
      expect(readStoredAnswers(queued)).toHaveLength(0);
    });
  });
}

test.describe("flow v2 screenshots", () => {
  test.use({ locale: "en-GB" });

  test("saves screens at 390x844 and 1280x800", async ({ page }) => {
    await mkdir(SCREEN_DIR, { recursive: true });

    const shots: Array<{ name: string; setup: () => Promise<void> }> = [
      {
        name: "first-room",
        async setup() {
          await page.goto("/?place=reception");
          await expect(page.getByLabel(t("en", "roomLabel"))).toBeVisible();
        },
      },
      {
        name: "areas-reception",
        async setup() {
          await page.goto("/?place=reception");
          await page.getByRole("radio", { name: t("en", "starAria3") }).click();
        },
      },
      {
        name: "areas-restaurant",
        async setup() {
          await page.goto("/?place=restaurant");
          await page.getByRole("radio", { name: t("en", "starAria3") }).click();
        },
      },
      {
        name: "invite",
        async setup() {
          await page.goto("/?place=reception");
          await page.getByRole("radio", { name: t("en", "starAria5") }).click();
        },
      },
      {
        name: "contact",
        async setup() {
          await page.goto("/?place=reception");
          await page.getByRole("radio", { name: t("en", "starAria3") }).click();
          await page.getByRole("button", { name: t("en", "continueButton") }).click();
        },
      },
    ];

    for (const { name, setup } of shots) {
      await page.setViewportSize({ width: 390, height: 844 });
      await setup();
      await expectNoHorizontalScroll(page);
      await expectNoAxe(page);
      await page.screenshot({ path: path.join(SCREEN_DIR, `${name}-390.png`), fullPage: true });

      await page.setViewportSize({ width: 1280, height: 800 });
      await expectNoHorizontalScroll(page);
      await expectNoAxe(page);
      await page.screenshot({ path: path.join(SCREEN_DIR, `${name}-1280.png`), fullPage: true });
    }
  });
});

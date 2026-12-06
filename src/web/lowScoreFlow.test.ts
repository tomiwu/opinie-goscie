/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/svelte";
import { MAX_CONTACT, MAX_DETAILS, MAX_ROOM } from "../shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { t } from "../shared/i18n/index";
import type { Lang } from "../shared/lang";
import App from "./App.svelte";
import { HONEYPOT_FIELD_NAME } from "./honeypot";
import { TEST_ANSWERS_KEY } from "./send";

vi.mock("../shared/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../shared/config")>();
  return { ...actual, endpoint: "" };
});

const LANGS: readonly Lang[] = ["pl", "en", "de", "uk"];

function readTestAnswers(): unknown[] {
  const raw = localStorage.getItem(TEST_ANSWERS_KEY);
  if (!raw) return [];
  return JSON.parse(raw) as unknown[];
}

function expectReviewLink(link: HTMLElement, url: string): void {
  expect(link.getAttribute("href")).toBe(url);
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noopener");
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("low score flow", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
    window.history.replaceState({}, "", "/");
    vi.spyOn(crypto, "randomUUID").mockReturnValue("550e8400-e29b-41d4-a716-446655440000");
  });

  async function openLowForm(): Promise<ReturnType<typeof render<typeof App>>> {
    const view = render(App);
    await fireEvent.click(view.getByRole("radio", { name: t("en", "starAria2") }));
    return view;
  }

  it("disables contact until consent is checked", async () => {
    const { getByLabelText, getByRole } = await openLowForm();
    const contact = getByLabelText(t("en", "contactLabel"));
    expect(contact.hasAttribute("disabled")).toBe(true);
    await fireEvent.click(getByRole("checkbox", { name: t("en", "consentText") }));
    expect(contact.hasAttribute("disabled")).toBe(false);
  });

  it("sends a low-score answer with categories and consent contact", async () => {
    const { getByLabelText, getByRole } = await openLowForm();
    await fireEvent.click(getByRole("checkbox", { name: t("en", "categoryNoise") }));
    await fireEvent.input(getByLabelText(t("en", "detailsLabel")), {
      target: { value: "Loud hallway" },
    });
    await fireEvent.input(getByLabelText(t("en", "roomLabel")), { target: { value: "101" } });
    await fireEvent.click(getByRole("checkbox", { name: t("en", "consentText") }));
    await fireEvent.input(getByLabelText(t("en", "contactLabel")), {
      target: { value: "test@example.com" },
    });
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => {
      const answers = readTestAnswers();
      expect(answers).toHaveLength(1);
      expect(answers[0]).toMatchObject({
        stars: 2,
        categories: ["noise"],
        details: "Loud hallway",
        room: "101",
        contact: "test@example.com",
        contactConsent: true,
        publicChoice: null,
      });
    });
    expect(getByRole("heading", { level: 2, name: t("en", "thanksLow") })).toBeTruthy();
    expectReviewLink(getByRole("link", { name: t("en", "reviewGoogle") }), googleReviewUrl);
    expectReviewLink(getByRole("link", { name: t("en", "reviewFacebook") }), facebookReviewUrl);
  });

  it("shows thanks but does not send when the honeypot is filled", async () => {
    const { container, getByRole } = await openLowForm();
    const honeypot = container.querySelector(`input[name="${HONEYPOT_FIELD_NAME}"]`);
    expect(honeypot).not.toBeNull();
    await fireEvent.input(honeypot as HTMLInputElement, {
      target: { value: "http://spam.example" },
    });
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => {
      expect(getByRole("heading", { level: 2, name: t("en", "thanksLow") })).toBeTruthy();
    });
    expect(readTestAnswers()).toHaveLength(0);
  });

  it("shows thanks but does not send when the honeypot is only spaces", async () => {
    const { container, getByRole } = await openLowForm();
    const honeypot = container.querySelector(`input[name="${HONEYPOT_FIELD_NAME}"]`);
    await fireEvent.input(honeypot as HTMLInputElement, { target: { value: "   " } });
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => {
      expect(getByRole("heading", { level: 2, name: t("en", "thanksLow") })).toBeTruthy();
    });
    expect(readTestAnswers()).toHaveLength(0);
  });

  it("uses 44 px chips and field limits", async () => {
    const { getByLabelText, getByRole } = await openLowForm();
    const chip = getByRole("checkbox", { name: t("en", "categoryRoom") }).closest("label");
    expect(chip?.classList.contains("chip")).toBe(true);
    expect(getByLabelText(t("en", "detailsLabel")).getAttribute("maxlength")).toBe(
      String(MAX_DETAILS),
    );
    expect(getByLabelText(t("en", "roomLabel")).getAttribute("maxlength")).toBe(String(MAX_ROOM));
    expect(getByLabelText(t("en", "contactLabel")).getAttribute("maxlength")).toBe(
      String(MAX_CONTACT),
    );
    const honeypot = (chip as Element)
      .closest("form")
      ?.querySelector(`input[name="${HONEYPOT_FIELD_NAME}"]`);
    expect(honeypot?.getAttribute("tabindex")).toBe("-1");
    expect(honeypot?.getAttribute("autocomplete")).toBe("off");
    expect(honeypot?.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows the low form in every language", async () => {
    const { getByRole, getByLabelText } = render(App);
    for (const lang of LANGS) {
      await fireEvent.click(getByRole("button", { name: new RegExp(`^${lang.toUpperCase()}$`) }));
      await fireEvent.click(getByRole("radio", { name: t(lang, "starAria1") }));
      expect(getByRole("checkbox", { name: t(lang, "categoryStaff") })).toBeTruthy();
      expect(getByLabelText(t(lang, "detailsLabel"))).toBeTruthy();
      expect(getByLabelText(t(lang, "contactLabel"))).toBeTruthy();
      expect(getByRole("checkbox", { name: t(lang, "consentText") })).toBeTruthy();
      expect(getByRole("button", { name: t(lang, "sendButton") })).toBeTruthy();
      await fireEvent.click(getByRole("button", { name: t(lang, "backToStars") }));
      expect(getByRole("radiogroup")).toBeTruthy();
    }
  });
});

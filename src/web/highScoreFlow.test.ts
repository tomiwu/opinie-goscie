/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/svelte";
import { MAX_DETAILS, MAX_ROOM } from "../shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { t } from "../shared/i18n/index";
import type { Lang } from "../shared/lang";
import App from "./App.svelte";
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

describe("high score flow", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
    window.history.replaceState({}, "", "/");
    vi.spyOn(window, "open").mockImplementation(() => null);
    vi.spyOn(crypto, "randomUUID").mockReturnValue("550e8400-e29b-41d4-a716-446655440000");
  });

  it("shows thanks and public review buttons after 5 stars", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    const heading = getByRole("heading", { level: 2, name: t("en", "thanksFive") });
    const google = getByRole("link", { name: t("en", "reviewGoogle") });
    const facebook = getByRole("link", { name: t("en", "reviewFacebook") });
    expect(heading.compareDocumentPosition(google) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(google.compareDocumentPosition(facebook) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expectReviewLink(google, googleReviewUrl);
    expectReviewLink(facebook, facebookReviewUrl);
  });

  it("sends the answer with publicChoice when Google is picked for 5 stars", async () => {
    const { getByRole, queryByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await fireEvent.click(getByRole("link", { name: t("en", "reviewGoogle") }));
    await waitFor(() => {
      const answers = readTestAnswers();
      expect(answers).toHaveLength(1);
      expect(answers[0]).toMatchObject({ stars: 5, publicChoice: "google" });
    });
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(window.open).toHaveBeenCalledWith(googleReviewUrl, "_blank", "noopener");
    expect(queryByRole("link", { name: t("en", "reviewGoogle") })).toBeNull();
    expect(getByRole("heading", { level: 2, name: t("en", "thanksFive") })).toBeTruthy();
  });

  it("sends one 5-star answer when the Google link is clicked twice", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    const link = getByRole("link", { name: t("en", "reviewGoogle") });
    await fireEvent.click(link);
    await fireEvent.click(link);
    await waitFor(() => expect(readTestAnswers()).toHaveLength(1));
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(readTestAnswers()[0]).toMatchObject({ stars: 5, publicChoice: "google" });
  });

  it("shows the mid form for 4 stars and sends on Send without publicChoice", async () => {
    const { getByRole, getByLabelText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    const details = getByLabelText(t("en", "improveQuestion"));
    const room = getByLabelText(t("en", "roomLabel"));
    expect(details.tagName).toBe("TEXTAREA");
    expect(details.getAttribute("maxlength")).toBe(String(MAX_DETAILS));
    expect(details.hasAttribute("required")).toBe(false);
    expect(room.getAttribute("maxlength")).toBe(String(MAX_ROOM));
    expect(room.getAttribute("inputmode")).toBe("text");
    expect(room.hasAttribute("required")).toBe(false);
    await fireEvent.input(details, { target: { value: "Warmer room" } });
    await fireEvent.input(room, { target: { value: "101" } });
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => {
      const answers = readTestAnswers();
      expect(answers).toHaveLength(1);
      expect(answers[0]).toMatchObject({
        stars: 4,
        details: "Warmer room",
        room: "101",
        publicChoice: null,
      });
    });
    expect(window.open).not.toHaveBeenCalled();
    expect(getByRole("heading", { level: 2, name: t("en", "thanksFour") })).toBeTruthy();
    expectReviewLink(getByRole("link", { name: t("en", "reviewGoogle") }), googleReviewUrl);
    expectReviewLink(getByRole("link", { name: t("en", "reviewFacebook") }), facebookReviewUrl);
  });

  it("sends one 4-star answer when Send is clicked twice", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    const send = getByRole("button", { name: t("en", "sendButton") });
    await fireEvent.click(send);
    await fireEvent.click(send);
    await waitFor(() => expect(readTestAnswers()).toHaveLength(1));
    expect(readTestAnswers()[0]).toMatchObject({ stars: 4, publicChoice: null });
  });

  it("opens Facebook without a second send for 4 stars", async () => {
    const { getByRole, queryByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => expect(readTestAnswers()).toHaveLength(1));
    await fireEvent.click(getByRole("link", { name: t("en", "reviewFacebook") }));
    expect(readTestAnswers()).toHaveLength(1);
    expect(readTestAnswers()[0]).toMatchObject({ publicChoice: null });
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(window.open).toHaveBeenCalledWith(facebookReviewUrl, "_blank", "noopener");
    expect(queryByRole("link", { name: t("en", "reviewFacebook") })).toBeNull();
    expect(getByRole("heading", { level: 2, name: t("en", "thanksFour") })).toBeTruthy();
  });

  it("returns to the star picker from the back link", async () => {
    const { getByRole, queryByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await fireEvent.click(getByRole("button", { name: t("en", "backToStars") }));
    expect(getByRole("radiogroup")).toBeTruthy();
    expect(queryByRole("link", { name: t("en", "reviewGoogle") })).toBeNull();

    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    await fireEvent.click(getByRole("button", { name: t("en", "backToStars") }));
    expect(getByRole("radiogroup")).toBeTruthy();
    expect(queryByRole("textbox", { name: t("en", "improveQuestion") })).toBeNull();
  });

  it("shows the 5-star and 4-star screens in every language", async () => {
    const { getByRole, getByLabelText, queryByRole } = render(App);
    for (const lang of LANGS) {
      await fireEvent.click(getByRole("button", { name: new RegExp(`^${lang.toUpperCase()}$`) }));
      await fireEvent.click(getByRole("radio", { name: t(lang, "starAria5") }));
      expect(getByRole("heading", { level: 2, name: t(lang, "thanksFive") })).toBeTruthy();
      expect(getByRole("link", { name: t(lang, "reviewGoogle") })).toBeTruthy();
      expect(getByRole("link", { name: t(lang, "reviewFacebook") })).toBeTruthy();
      await fireEvent.click(getByRole("button", { name: t(lang, "backToStars") }));
      expect(queryByRole("link", { name: t(lang, "reviewGoogle") })).toBeNull();

      await fireEvent.click(getByRole("radio", { name: t(lang, "starAria4") }));
      expect(getByLabelText(t(lang, "improveQuestion"))).toBeTruthy();
      expect(getByLabelText(t(lang, "roomLabel"))).toBeTruthy();
      expect(getByRole("button", { name: t(lang, "sendButton") })).toBeTruthy();
      await fireEvent.click(getByRole("button", { name: t(lang, "backToStars") }));
      expect(getByRole("radiogroup")).toBeTruthy();
    }
  });
});

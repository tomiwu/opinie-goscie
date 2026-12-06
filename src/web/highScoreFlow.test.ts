/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/svelte";
import { t } from "../shared/i18n/index";
import App from "./App.svelte";
import { TEST_ANSWERS_KEY } from "./send";

vi.mock("../shared/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../shared/config")>();
  return { ...actual, endpoint: "" };
});

function readTestAnswers(): unknown[] {
  const raw = localStorage.getItem(TEST_ANSWERS_KEY);
  if (!raw) return [];
  return JSON.parse(raw) as unknown[];
}

afterEach(() => {
  cleanup();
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
    expect(getByRole("heading", { level: 2, name: t("en", "thanksFive") })).toBeTruthy();
    expect(getByRole("link", { name: t("en", "reviewGoogle") })).toBeTruthy();
    expect(getByRole("link", { name: t("en", "reviewFacebook") })).toBeTruthy();
  });

  it("sends the answer with publicChoice when Google is picked for 5 stars", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await fireEvent.click(getByRole("link", { name: t("en", "reviewGoogle") }));
    await waitFor(() => {
      const answers = readTestAnswers();
      expect(answers).toHaveLength(1);
      expect(answers[0]).toMatchObject({ stars: 5, publicChoice: "google" });
    });
    expect(window.open).toHaveBeenCalled();
  });

  it("shows the mid form for 4 stars and sends on Send without publicChoice", async () => {
    const { getByRole, getByLabelText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    const details = getByLabelText(t("en", "improveQuestion"));
    await fireEvent.input(details, { target: { value: "Warmer room" } });
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => {
      const answers = readTestAnswers();
      expect(answers).toHaveLength(1);
      expect(answers[0]).toMatchObject({
        stars: 4,
        details: "Warmer room",
        publicChoice: null,
      });
    });
    expect(getByRole("link", { name: t("en", "reviewGoogle") })).toBeTruthy();
  });

  it("opens Facebook without a second send for 4 stars", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    await fireEvent.click(getByRole("button", { name: t("en", "sendButton") }));
    await waitFor(() => expect(readTestAnswers()).toHaveLength(1));
    await fireEvent.click(getByRole("link", { name: t("en", "reviewFacebook") }));
    expect(readTestAnswers()).toHaveLength(1);
    expect(readTestAnswers()[0]).toMatchObject({ publicChoice: null });
    expect(window.open).toHaveBeenCalled();
  });

  it("returns to the star picker from the back link", async () => {
    const { getByRole, queryByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await fireEvent.click(getByRole("button", { name: t("en", "backToStars") }));
    expect(getByRole("radiogroup")).toBeTruthy();
    expect(queryByRole("link", { name: t("en", "reviewGoogle") })).toBeNull();
  });
});

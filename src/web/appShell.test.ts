/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { cleanup, render, fireEvent } from "@testing-library/svelte";

afterEach(() => {
  cleanup();
});
import { LANG_STORAGE_KEY } from "../shared/lang";
import { t } from "../shared/i18n/index";
import App from "./App.svelte";
import { endpoint } from "../shared/config";

vi.mock("../shared/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../shared/config")>();
  return { ...actual, endpoint: "" };
});

describe("App shell", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
  });

  it("shows the question as h1 and the test mode badge when endpoint is empty", () => {
    expect(endpoint).toBe("");
    const { getByRole, getByText } = render(App);
    expect(getByRole("heading", { level: 1, name: t("en", "questionStay") })).toBeTruthy();
    expect(getByText(t("en", "testModeBadge"))).toBeTruthy();
  });

  it("sets html lang when the language switch is used", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("button", { name: "PL" }));
    expect(document.documentElement.lang).toBe("pl");
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe("pl");
    expect(getByRole("heading", { level: 1, name: t("pl", "questionStay") })).toBeTruthy();
  });

  it("shows a collapsible GDPR note in the footer", () => {
    const { getByText } = render(App);
    expect(getByText(t("en", "gdprNote"))).toBeTruthy();
  });
});

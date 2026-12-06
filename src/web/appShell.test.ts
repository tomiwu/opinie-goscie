/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { endpoint, HOTEL_NAME } from "../shared/config";
import { t } from "../shared/i18n/index";
import { LANG_STORAGE_KEY } from "../shared/lang";
import App from "./App.svelte";
import { publicUrl } from "./publicUrl";

vi.mock("../shared/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../shared/config")>();
  return { ...actual, endpoint: "" };
});

afterEach(() => {
  cleanup();
});

describe("App shell", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
    window.history.replaceState({}, "", "/");
  });

  it("shows the question, the logo, and the test mode badge when endpoint is empty", () => {
    expect(endpoint).toBe("");
    const { getByRole, getByText } = render(App);
    expect(getByRole("heading", { level: 1, name: t("en", "questionStay") })).toBeTruthy();
    const logo = getByRole("img", { name: HOTEL_NAME });
    expect(logo.getAttribute("src")).toBe(publicUrl(import.meta.env.BASE_URL, "brand/logo.svg"));
    expect(getByText(t("en", "testModeBadge"))).toBeTruthy();
  });

  it("sets html lang when the language switch is used", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("button", { name: "PL" }));
    expect(document.documentElement.lang).toBe("pl");
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe("pl");
    expect(getByRole("heading", { level: 1, name: t("pl", "questionStay") })).toBeTruthy();
  });

  it("opens in the saved language", () => {
    localStorage.setItem(LANG_STORAGE_KEY, "de");
    const { getByRole } = render(App);
    expect(document.documentElement.lang).toBe("de");
    expect(getByRole("heading", { level: 1, name: t("de", "questionStay") })).toBeTruthy();
  });

  it("shows the place label when the link has a known place", async () => {
    window.history.replaceState({}, "", "/?place=reception");
    const { getByText, getByRole } = render(App);
    expect(getByText("Reception")).toBeTruthy();
    await fireEvent.click(getByRole("button", { name: "PL" }));
    expect(getByText("Recepcja")).toBeTruthy();
  });

  it("shows a collapsible GDPR note in the footer", () => {
    const { getByText } = render(App);
    const summary = getByText(t("en", "gdprSummary"));
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.parentElement?.tagName).toBe("DETAILS");
    expect(getByText(t("en", "gdprNote"))).toBeTruthy();
  });

  it("hides the star picker after a score", async () => {
    const { getByRole, queryByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    expect(queryByRole("radiogroup")).toBeNull();
  });
});

/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/svelte";
import { MAX_ROOM } from "../shared/answer";
import { googleReviewUrl } from "../shared/config";
import { t } from "../shared/i18n/index";
import type { Lang } from "../shared/lang";
import App from "./App.svelte";
import { TEST_ANSWERS_KEY } from "./send";

vi.mock("./feedbackEndpoint", () => ({ endpoint: "" }));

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

describe("guest flow v2", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
    window.history.replaceState({}, "", "/");
    vi.spyOn(window, "open").mockImplementation(() => null);
    vi.spyOn(crypto, "randomUUID").mockReturnValue("550e8400-e29b-41d4-a716-446655440000");
  });

  it("sends on invite entry for 5 stars and updates stored test answer on Google click", async () => {
    const { getByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await waitFor(() => expect(readTestAnswers()).toHaveLength(1));
    expect(readTestAnswers()[0]).toMatchObject({ stars: 5, publicChoice: null });
    await fireEvent.click(getByRole("link", { name: t("en", "reviewGoogle") }));
    await waitFor(() => {
      expect(readTestAnswers()[0]).toMatchObject({ publicChoice: "google" });
    });
    expect(readTestAnswers()).toHaveLength(1);
    expect(window.open).toHaveBeenCalledWith(googleReviewUrl, "_blank", "noopener");
  });

  it("shows the area screen for 4 stars and invites with no area rated", async () => {
    const { getByRole, getByText, queryByText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    expect(getByRole("heading", { level: 1, name: t("en", "areasTitle") })).toBeTruthy();
    expect(getByText(t("en", "areasLead").replace("{n}", "4"))).toBeTruthy();
    expect(queryByText(t("en", "firstLead"))).toBeNull();
    await fireEvent.click(getByRole("button", { name: t("en", "continueButton") }));
    await waitFor(() => expect(readTestAnswers()).toHaveLength(1));
    expect(getByRole("link", { name: t("en", "reviewGoogle") })).toBeTruthy();
    expectReviewLink(getByRole("link", { name: t("en", "reviewGoogle") }), googleReviewUrl);
  });

  it("keeps the room number from screen 1 in the sent answer", async () => {
    const { getByRole, getByLabelText } = render(App);
    await fireEvent.input(getByLabelText(t("en", "roomLabel")), { target: { value: "101" } });
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await waitFor(() => {
      expect(readTestAnswers()[0]).toMatchObject({ room: "101" });
    });
  });

  it("shows contact step when a rated area is low", async () => {
    const { getByRole, getByText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria3") }));
    const roomRow = getByText(t("en", "categoryRoom")).closest(".area-row") as HTMLElement;
    await fireEvent.click(within(roomRow).getByRole("radio", { name: t("en", "starAria2") }));
    await fireEvent.click(getByRole("button", { name: t("en", "continueButton") }));
    expect(getByText(t("en", "contactStepTitle"))).toBeTruthy();
  });

  it("shows the room field on screen 1", () => {
    const { getByLabelText } = render(App);
    const room = getByLabelText(t("en", "roomLabel"));
    expect(room.getAttribute("maxlength")).toBe(String(MAX_ROOM));
    expect(room.getAttribute("inputmode")).toBe("text");
  });

  it("shows invite and area screens in every language", async () => {
    const { getByRole, getByText, queryByRole } = render(App);
    for (const lang of LANGS) {
      await fireEvent.click(getByRole("button", { name: new RegExp(`^${lang.toUpperCase()}$`) }));
      await fireEvent.click(getByRole("radio", { name: t(lang, "starAria5") }));
      expect(getByRole("heading", { level: 1, name: t(lang, "thanksFive") })).toBeTruthy();
      expect(queryByRole("heading", { name: t(lang, "questionStay") })).toBeNull();
      await fireEvent.click(getByRole("button", { name: t(lang, "backToStars") }));

      await fireEvent.click(getByRole("radio", { name: t(lang, "starAria4") }));
      expect(getByText(t(lang, "areasTitle"))).toBeTruthy();
      await fireEvent.click(getByRole("button", { name: t(lang, "backToOverallScore") }));
    }
  });

  it("keeps a space inside the room number in the sent answer", async () => {
    const { getByRole, getByLabelText } = render(App);
    await fireEvent.input(getByLabelText(t("en", "roomLabel")), { target: { value: "12 A" } });
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria5") }));
    await waitFor(() => {
      expect(readTestAnswers()[0]).toMatchObject({ room: "12 A" });
    });
  });

  it("keeps area ratings when the guest goes back from the invitation", async () => {
    const { getByRole, getByLabelText, getByText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria3") }));
    const roomRow = (): HTMLElement =>
      getByText(t("en", "categoryRoom")).closest(".area-row") as HTMLElement;
    await fireEvent.click(within(roomRow()).getByRole("radio", { name: t("en", "starAria5") }));
    await fireEvent.input(getByLabelText(t("en", "detailsLabel")), { target: { value: "Quiet" } });
    await fireEvent.click(getByRole("button", { name: t("en", "continueButton") }));
    await fireEvent.click(getByRole("button", { name: t("en", "backToStars") }));
    expect(
      within(roomRow())
        .getByRole("radio", { name: t("en", "starAria5") })
        .getAttribute("aria-checked"),
    ).toBe("true");
    expect((getByLabelText(t("en", "detailsLabel")) as HTMLTextAreaElement).value).toBe("Quiet");
    await fireEvent.click(getByRole("button", { name: t("en", "continueButton") }));
    expect(getByRole("link", { name: t("en", "reviewGoogle") })).toBeTruthy();
  });

  it("goes back from contact to the saved area rating", async () => {
    const { getByRole, getByText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria3") }));
    const roomRow = (): HTMLElement =>
      getByText(t("en", "categoryRoom")).closest(".area-row") as HTMLElement;
    await fireEvent.click(within(roomRow()).getByRole("radio", { name: t("en", "starAria2") }));
    await fireEvent.click(getByRole("button", { name: t("en", "continueButton") }));
    await fireEvent.click(getByRole("button", { name: t("en", "backToAreas") }));
    expect(getByRole("heading", { level: 1, name: t("en", "areasTitle") })).toBeTruthy();
    expect(
      within(roomRow())
        .getByRole("radio", { name: t("en", "starAria2") })
        .getAttribute("aria-checked"),
    ).toBe("true");
  });

  it("clears one area rating", async () => {
    const { getByRole, getByText } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria3") }));
    const roomRow = (): HTMLElement =>
      getByText(t("en", "categoryRoom")).closest(".area-row") as HTMLElement;
    await fireEvent.click(within(roomRow()).getByRole("radio", { name: t("en", "starAria4") }));
    await fireEvent.click(
      within(roomRow()).getByRole("button", { name: t("en", "areaClearRating") }),
    );
    expect(
      within(roomRow())
        .getByRole("radio", { name: t("en", "starAria4") })
        .getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("shows private thanks when overall 4 has a low area", async () => {
    const { getByRole, getByText, queryByRole } = render(App);
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    const noiseRow = getByText(t("en", "categoryNoise")).closest(".area-row") as HTMLElement;
    await fireEvent.click(within(noiseRow).getByRole("radio", { name: t("en", "starAria2") }));
    await fireEvent.click(getByRole("button", { name: t("en", "continueButton") }));
    await fireEvent.click(getByRole("button", { name: t("en", "contactDecline") }));
    expect(getByRole("heading", { level: 1, name: t("en", "thanksNoInvite") })).toBeTruthy();
    expect(queryByRole("link", { name: t("en", "reviewGoogle") })).toBeNull();
    expect(queryByRole("link", { name: t("en", "reviewFacebook") })).toBeNull();
  });
});

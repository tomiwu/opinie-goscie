/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, render, fireEvent } from "@testing-library/svelte";

afterEach(() => {
  cleanup();
});
import { t } from "../shared/i18n/index";
import StarPicker from "./StarPicker.svelte";
import { starOnArrowKey } from "./starPicker";

describe("starOnArrowKey", () => {
  it("moves selection with horizontal arrows", () => {
    expect(starOnArrowKey(3, "ArrowRight")).toBe(4);
    expect(starOnArrowKey(3, "ArrowLeft")).toBe(2);
  });

  it("moves selection with vertical arrows", () => {
    expect(starOnArrowKey(2, "ArrowDown")).toBe(3);
    expect(starOnArrowKey(4, "ArrowUp")).toBe(3);
  });

  it("clamps at 1 and 5", () => {
    expect(starOnArrowKey(1, "ArrowLeft")).toBe(1);
    expect(starOnArrowKey(5, "ArrowRight")).toBe(5);
  });

  it("starts at 3 when nothing is selected", () => {
    expect(starOnArrowKey(null, "ArrowRight")).toBe(4);
    expect(starOnArrowKey(null, "ArrowLeft")).toBe(2);
  });

  it("ignores unrelated keys", () => {
    expect(starOnArrowKey(3, "Enter")).toBeNull();
  });
});

describe("StarPicker", () => {
  it("renders a radiogroup with five accessible star buttons", () => {
    const label = t("en", "questionStay");
    const { getByRole } = render(StarPicker, { lang: "en", value: null, groupLabel: label });
    const group = getByRole("radiogroup", { name: label });
    expect(group).toBeTruthy();
    for (let n = 1; n <= 5; n += 1) {
      expect(getByRole("radio", { name: t("en", `starAria${n}` as "starAria1") })).toBeTruthy();
    }
  });

  it("calls onSelect when a star is clicked", async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(StarPicker, {
      lang: "en",
      value: null,
      groupLabel: t("en", "questionStay"),
      onSelect,
    });
    await fireEvent.click(getByRole("radio", { name: t("en", "starAria4") }));
    expect(onSelect).toHaveBeenCalledWith(4);
  });

  it("marks stars up to the value as checked", () => {
    const { getByRole } = render(StarPicker, {
      lang: "en",
      value: 3,
      groupLabel: t("en", "questionStay"),
    });
    expect(getByRole("radio", { name: t("en", "starAria3") }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(getByRole("radio", { name: t("en", "starAria4") }).getAttribute("aria-checked")).toBe(
      "false",
    );
  });
});

/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { t } from "../shared/i18n/index";
import StarPicker from "./StarPicker.svelte";
import { starOnArrowKey } from "./starPicker";

afterEach(() => {
  cleanup();
});

describe("starOnArrowKey", () => {
  it("moves one step from the focused star", () => {
    expect(starOnArrowKey(1, "ArrowRight")).toBe(2);
    expect(starOnArrowKey(3, "ArrowRight")).toBe(4);
    expect(starOnArrowKey(3, "ArrowLeft")).toBe(2);
    expect(starOnArrowKey(5, "ArrowLeft")).toBe(4);
  });

  it("moves with vertical arrows", () => {
    expect(starOnArrowKey(2, "ArrowDown")).toBe(3);
    expect(starOnArrowKey(4, "ArrowUp")).toBe(3);
  });

  it("stays on 1 and 5 at the ends", () => {
    expect(starOnArrowKey(1, "ArrowLeft")).toBe(1);
    expect(starOnArrowKey(1, "ArrowUp")).toBe(1);
    expect(starOnArrowKey(5, "ArrowRight")).toBe(5);
    expect(starOnArrowKey(5, "ArrowDown")).toBe(5);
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
    expect(group.getAttribute("tabindex")).toBeNull();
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

  it("selects the next star from the focused star", async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(StarPicker, {
      lang: "en",
      value: null,
      groupLabel: t("en", "questionStay"),
      onSelect,
    });
    await fireEvent.keyDown(getByRole("radio", { name: t("en", "starAria1") }), {
      key: "ArrowRight",
    });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("does not select a score when the arrow stays on the same star", async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(StarPicker, {
      lang: "en",
      value: null,
      groupLabel: t("en", "questionStay"),
      onSelect,
    });
    await fireEvent.keyDown(getByRole("radio", { name: t("en", "starAria1") }), {
      key: "ArrowLeft",
    });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("fills stars up to the score and checks that star", () => {
    const { getByRole } = render(StarPicker, {
      lang: "en",
      value: 3,
      groupLabel: t("en", "questionStay"),
    });
    const one = getByRole("radio", { name: t("en", "starAria1") });
    const three = getByRole("radio", { name: t("en", "starAria3") });
    const four = getByRole("radio", { name: t("en", "starAria4") });
    expect(one.classList.contains("star-btn--filled")).toBe(true);
    expect(one.getAttribute("aria-checked")).toBe("false");
    expect(three.classList.contains("star-btn--filled")).toBe(true);
    expect(three.getAttribute("aria-checked")).toBe("true");
    expect(four.classList.contains("star-btn--filled")).toBe(false);
    expect(four.getAttribute("aria-checked")).toBe("false");
  });
});

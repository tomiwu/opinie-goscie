import { describe, expect, it } from "vitest";
import { publicUrl } from "./publicUrl";

describe("publicUrl", () => {
  it("joins a base that already ends with a slash", () => {
    expect(publicUrl("/opinie-goscie/", "brand/logo.svg")).toBe("/opinie-goscie/brand/logo.svg");
    expect(publicUrl("/", "brand/logo.svg")).toBe("/brand/logo.svg");
  });

  it("adds a slash when the base has none", () => {
    expect(publicUrl("/opinie-goscie", "brand/logo.svg")).toBe("/opinie-goscie/brand/logo.svg");
  });
});

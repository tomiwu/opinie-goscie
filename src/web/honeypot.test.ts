import { describe, expect, it } from "vitest";
import { HONEYPOT_FIELD_NAME, isHoneypotFilled } from "./honeypot";

describe("honeypot", () => {
  it("uses the website field name", () => {
    expect(HONEYPOT_FIELD_NAME).toBe("website");
  });

  it("is empty only when the field has no value", () => {
    expect(isHoneypotFilled("")).toBe(false);
  });

  it("detects any value, including spaces", () => {
    expect(isHoneypotFilled("spam")).toBe(true);
    expect(isHoneypotFilled(" ")).toBe(true);
    expect(isHoneypotFilled("  bot  ")).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { HONEYPOT_FIELD_NAME, isHoneypotFilled } from "./honeypot";

describe("honeypot", () => {
  it("uses the website field name", () => {
    expect(HONEYPOT_FIELD_NAME).toBe("website");
  });

  it("is empty for blank honeypot values", () => {
    expect(isHoneypotFilled("")).toBe(false);
    expect(isHoneypotFilled("  ")).toBe(false);
  });

  it("detects a filled honeypot", () => {
    expect(isHoneypotFilled("spam")).toBe(true);
    expect(isHoneypotFilled("  bot  ")).toBe(true);
  });
});

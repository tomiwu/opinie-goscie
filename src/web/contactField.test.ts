import { describe, expect, it } from "vitest";
import { contactForSubmit, isContactDisabled } from "./contactField";

describe("contact field", () => {
  it("stays disabled until consent is given", () => {
    expect(isContactDisabled(false)).toBe(true);
    expect(isContactDisabled(true)).toBe(false);
  });

  it("clears contact on submit when consent is off", () => {
    expect(contactForSubmit(false, "test@example.com")).toBe("");
    expect(contactForSubmit(true, "test@example.com")).toBe("test@example.com");
  });
});

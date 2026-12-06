import { describe, expect, it } from "vitest";
import { contactForSubmit } from "./contactField";

describe("contact field", () => {
  it("clears contact on submit when consent is off", () => {
    expect(contactForSubmit(false, "test@example.com")).toBe("");
    expect(contactForSubmit(true, "test@example.com")).toBe("test@example.com");
  });
});

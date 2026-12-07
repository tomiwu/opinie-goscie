import { describe, expect, it } from "vitest";
import { envInt, envOptional, envText } from "./env.js";

describe("env helpers", () => {
  it("reads integers with fallback for missing or invalid values", () => {
    expect(envInt({}, "PORT", 8787)).toBe(8787);
    expect(envInt({ PORT: "" }, "PORT", 8787)).toBe(8787);
    expect(envInt({ PORT: "abc" }, "PORT", 8787)).toBe(8787);
    expect(envInt({ PORT: "9090abc" }, "PORT", 8787)).toBe(8787);
    expect(envInt({ PORT: "0x10" }, "PORT", 8787)).toBe(8787);
    expect(envInt({ PORT: "9007199254740993" }, "PORT", 8787)).toBe(8787);
    expect(envInt({ PORT: "-5" }, "PORT", 8787)).toBe(-5);
    expect(envInt({ PORT: "9090" }, "PORT", 8787)).toBe(9090);
  });

  it("reads text and optional values", () => {
    expect(envText({}, "HOST", "127.0.0.1")).toBe("127.0.0.1");
    expect(envText({ HOST: "0.0.0.0" }, "HOST", "127.0.0.1")).toBe("0.0.0.0");
    expect(envOptional({}, "DASHBOARD_TOKEN")).toBeUndefined();
    expect(envOptional({ DASHBOARD_TOKEN: "secret" }, "DASHBOARD_TOKEN")).toBe("secret");
  });
});

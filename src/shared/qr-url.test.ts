import { describe, expect, it } from "vitest";
import { qrUrl } from "./qr-url.js";

describe("qrUrl", () => {
  it("builds the guest page URL with an encoded place parameter", () => {
    expect(qrUrl("https://tomiwu.github.io/opinie-goscie/", "reception")).toBe(
      "https://tomiwu.github.io/opinie-goscie/?place=reception",
    );
    expect(qrUrl("https://tomiwu.github.io/opinie-goscie", "restaurant")).toBe(
      "https://tomiwu.github.io/opinie-goscie/?place=restaurant",
    );
    expect(qrUrl("https://example.com/app?foo=a%20b", "reception")).toBe(
      "https://example.com/app/?foo=a+b&place=reception",
    );
  });

  it("rejects an unknown place", () => {
    expect(() => qrUrl("https://example.com/", "ballroom")).toThrow("unknown_place");
    expect(() => qrUrl("https://example.com/", "")).toThrow("unknown_place");
    expect(() => qrUrl("https://example.com/", "toString")).toThrow("unknown_place");
    expect(() => qrUrl("https://example.com/", "constructor")).toThrow("unknown_place");
  });
});

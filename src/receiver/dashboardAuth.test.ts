import { describe, expect, it } from "vitest";
import { dashboardAuthorized } from "./dashboardAuth.js";

describe("dashboardAuthorized", () => {
  it("allows access when no token is configured", () => {
    const params = new URLSearchParams();
    expect(dashboardAuthorized(undefined, {}, params)).toBe(true);
  });

  it("rejects access when a token is configured but missing", () => {
    const params = new URLSearchParams();
    expect(dashboardAuthorized("secret", {}, params)).toBe(false);
  });

  it("allows a matching query token", () => {
    const params = new URLSearchParams("token=secret");
    expect(dashboardAuthorized("secret", {}, params)).toBe(true);
  });

  it("allows a matching bearer token", () => {
    const params = new URLSearchParams();
    expect(dashboardAuthorized("secret", { authorization: "Bearer secret" }, params)).toBe(true);
  });

  it("rejects a wrong bearer token", () => {
    const params = new URLSearchParams();
    expect(dashboardAuthorized("secret", { authorization: "Bearer other" }, params)).toBe(false);
  });
});

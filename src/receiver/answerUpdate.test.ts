import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { computeUpdatePatch, patchIsEmpty } from "./answerUpdate.js";

const BASE: Answer = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  createdAt: "2026-01-15T10:00:00.000Z",
  place: "reception",
  lang: "en",
  stars: 3,
  categories: [],
  categoryScores: { room: 2 },
  details: "early",
  room: "101",
  contact: "",
  contactConsent: false,
  publicChoice: null,
};

function merge(existing: Answer, incoming: Partial<Answer>): ReturnType<typeof computeUpdatePatch> {
  return computeUpdatePatch(existing, { ...BASE, ...existing, ...incoming });
}

describe("computeUpdatePatch", () => {
  it("adds public choice when incoming is set", () => {
    const patch = merge(BASE, { publicChoice: "google", stars: 1, details: "ignored" });
    expect(patch).toEqual({ publicChoice: "google" });
  });

  it("does not clear public choice when incoming is null", () => {
    const existing = { ...BASE, publicChoice: "google" as const };
    expect(patchIsEmpty(merge(existing, { publicChoice: null }))).toBe(true);
  });

  it("adds contact when incoming is non-empty with consent", () => {
    const patch = merge(BASE, {
      contact: "test@example.com",
      contactConsent: true,
      categoryScores: {},
    });
    expect(patch).toEqual({ contact: "test@example.com", contactConsent: true });
  });

  it("does not clear contact when incoming contact is empty", () => {
    const existing = { ...BASE, contact: "test@example.com", contactConsent: true };
    expect(patchIsEmpty(merge(existing, { contact: "", contactConsent: false }))).toBe(true);
  });

  it("is empty when incoming repeats stored updatable fields", () => {
    const existing = {
      ...BASE,
      contact: "test@example.com",
      contactConsent: true,
      publicChoice: "facebook" as const,
    };
    expect(
      patchIsEmpty(
        merge(existing, {
          contact: "test@example.com",
          contactConsent: true,
          publicChoice: "facebook",
          stars: 5,
        }),
      ),
    ).toBe(true);
  });
});

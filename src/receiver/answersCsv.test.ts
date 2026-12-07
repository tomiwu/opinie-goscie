import { describe, expect, it } from "vitest";
import type { StoredAnswerRow } from "./db.js";
import { renderAnswersCsv } from "./answersCsv.js";

const ROW: StoredAnswerRow = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  createdAt: "2026-01-15T10:00:00.000Z",
  receivedAt: "2026-01-15T12:00:00.000Z",
  place: "reception",
  lang: "pl",
  stars: 3,
  categories: ["room", "noise"],
  categoryScores: {},
  details: "Line;break\nok",
  room: "101",
  contact: "test@example.com",
  contactConsent: true,
  publicChoice: null,
};

describe("renderAnswersCsv", () => {
  it("uses UTF-8 BOM and semicolon separator", () => {
    const csv = renderAnswersCsv([ROW], (iso) => iso);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const body = csv.slice(1);
    expect(body.split("\n")[0]?.includes(";")).toBe(true);
    expect(body).toContain("room, noise");
  });

  it("quotes fields that contain separators or newlines", () => {
    const csv = renderAnswersCsv([ROW], () => "2026-01-15");
    expect(csv).toContain('"Line;break\nok"');
  });

  it("prefixes Excel formula cells and still quotes separators", () => {
    const csv = renderAnswersCsv(
      [{ ...ROW, details: "=1+1", contact: "+48 600 000 000", room: "-1;2" }],
      () => "2026-01-15",
    );
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("'+48 600 000 000");
    expect(csv).toContain('"\'-1;2"');
  });
});

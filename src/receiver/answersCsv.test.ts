import { describe, expect, it } from "vitest";
import { AREAS } from "../shared/config.js";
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

  it("lists area score columns after stars in AREAS order", () => {
    const csv = renderAnswersCsv(
      [
        {
          ...ROW,
          categoryScores: { room: 3, staff: 5 },
        },
      ],
      () => "2026-01-15",
    );
    const header = csv.slice(1).split("\n")[0] ?? "";
    const parts = header.split(";");
    expect(parts.indexOf("stars")).toBe(2);
    const afterStars = parts.slice(3, 3 + AREAS.length);
    expect(afterStars).toEqual([...AREAS]);
    expect(parts[parts.indexOf("categories") - 1]).toBe(AREAS[AREAS.length - 1]);
  });

  it("exports area scores and leaves skipped areas empty", () => {
    const csv = renderAnswersCsv(
      [{ ...ROW, details: "", categoryScores: { room: 3, staff: 5 } }],
      () => "2026-01-15",
    );
    const line = csv.slice(1).split("\n")[1] ?? "";
    const cells = line.split(";");
    const starIdx = 2;
    expect(cells[starIdx + AREAS.indexOf("room") + 1]).toBe("3");
    expect(cells[starIdx + AREAS.indexOf("staff") + 1]).toBe("5");
    expect(cells[starIdx + AREAS.indexOf("spa") + 1]).toBe("");
    expect(cells).toContain("room, noise");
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

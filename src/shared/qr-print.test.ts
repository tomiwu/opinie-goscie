import { describe, expect, it } from "vitest";
import { buildQrIndexHtml } from "./qr-print.js";
import { pl } from "./i18n/pl.js";
import { en } from "./i18n/en.js";

describe("buildQrIndexHtml", () => {
  it("renders A6 cards with PL/EN questions and place assets", () => {
    const html = buildQrIndexHtml(["reception", "restaurant"]);
    expect(html).toContain(pl.questionStay);
    expect(html).toContain(en.questionStay);
    expect(html).toContain('lang="pl"');
    expect(html).toContain('lang="en"');
    expect(html).toContain('src="../static/brand/logo.svg"');
    expect(html).toContain("fraunces-500.woff2");
    expect(html).toContain("var(--serif)");
    expect(html).toContain("var(--ink)");
    expect(html).toContain('src="reception.png"');
    expect(html).toContain('src="restaurant.png"');
    expect(html).toContain("Recepcja / Reception");
    expect(html).toContain("Restauracja / Restaurant");
    expect(html).toContain("@page { size: 105mm 148mm");
  });
});

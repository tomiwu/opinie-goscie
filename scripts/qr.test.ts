import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { places, type PlaceId } from "../src/shared/config.js";
import { qrUrl } from "../src/shared/qr-url.js";
import { runQrGenerator } from "./qr.js";

const BASE = "https://tomiwu.github.io/opinie-goscie";
const QR_OPTS = { errorCorrectionLevel: "M" as const, width: 1024 };

describe("runQrGenerator", () => {
  it("writes a 1024 px code at error correction M for each place", async () => {
    const dir = await mkdtemp(join(tmpdir(), "qr-"));
    try {
      await runQrGenerator(BASE, dir);
      for (const placeId of Object.keys(places) as PlaceId[]) {
        const text = qrUrl(BASE, placeId);
        const png = await QRCode.toBuffer(text, { ...QR_OPTS, type: "png" });
        expect(await readFile(join(dir, `${placeId}.png`))).toEqual(png);
        const svg = await QRCode.toString(text, { ...QR_OPTS, type: "svg" });
        expect(await readFile(join(dir, `${placeId}.svg`), "utf8")).toContain(svg.trim());
      }
      const html = await readFile(join(dir, "index.html"), "utf8");
      expect(html).toContain('src="reception.png"');
      expect(html).toContain('src="restaurant.png"');
      expect(html).toContain("fraunces-500.woff2");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 30_000);
});

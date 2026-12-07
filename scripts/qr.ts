import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import { places, type PlaceId } from "../src/shared/config.js";
import { buildQrIndexHtml } from "../src/shared/qr-print.js";
import { qrUrl } from "../src/shared/qr-url.js";

const QR_DIR = "qr";
const QR_OPTS = { errorCorrectionLevel: "M" as const, width: 1024 };

function readBaseUrl(argv: string[]): string {
  const base = argv[2]?.trim();
  if (!base) {
    throw new Error("usage: npm run qr -- <baseUrl>");
  }
  return base;
}

async function writeQrAsset(dir: string, placeId: PlaceId, text: string): Promise<void> {
  const pngPath = join(dir, `${placeId}.png`);
  const svgPath = join(dir, `${placeId}.svg`);
  await QRCode.toFile(pngPath, text, { ...QR_OPTS, type: "png" });
  await QRCode.toFile(svgPath, text, { ...QR_OPTS, type: "svg" });
}

async function generateForPlace(dir: string, base: string, placeId: PlaceId): Promise<void> {
  const text = qrUrl(base, placeId);
  await writeQrAsset(dir, placeId, text);
}

export async function runQrGenerator(base: string, outDir = QR_DIR): Promise<void> {
  await mkdir(outDir, { recursive: true });
  const ids = Object.keys(places) as PlaceId[];
  for (const placeId of ids) {
    await generateForPlace(outDir, base, placeId);
  }
  const html = buildQrIndexHtml(ids);
  await writeFile(join(outDir, "index.html"), html, "utf8");
}

async function main(): Promise<void> {
  const base = readBaseUrl(process.argv);
  await runQrGenerator(base);
  console.log(`Wrote QR assets to ${QR_DIR}/`);
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  });
}

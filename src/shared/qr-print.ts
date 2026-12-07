import { HOTEL_NAME, places, type PlaceId } from "./config.js";
import { pl } from "./i18n/pl.js";
import { en } from "./i18n/en.js";

const PAGE_STYLE = `
@page { size: 105mm 148mm; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1f1a14; }
.card {
  width: 105mm; height: 148mm; padding: 8mm;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  page-break-after: always; background: #ffffff;
}
.card:last-child { page-break-after: auto; }
.logo { width: 52mm; height: auto; margin-bottom: 4mm; }
.question { margin: 0 0 2mm; font-size: 11pt; line-height: 1.35; }
.question-en { color: #5c5245; margin-bottom: 4mm; }
.qr { width: 52mm; height: 52mm; object-fit: contain; margin-bottom: 4mm; }
.place { margin: 0; font-family: Georgia, serif; font-size: 13pt; font-weight: 500; }
.hotel { margin-top: auto; font-size: 9pt; color: #5c5245; }
`;

function cardMarkup(placeId: PlaceId): string {
  const labels = places[placeId];
  return `<section class="card">
  <img class="logo" src="../static/brand/logo.svg" alt="${HOTEL_NAME}" width="848" height="424" />
  <p class="question">${pl.questionStay}</p>
  <p class="question question-en">${en.questionStay}</p>
  <img class="qr" src="${placeId}.png" alt="" width="1024" height="1024" />
  <p class="place">${labels.pl} / ${labels.en}</p>
  <p class="hotel">${HOTEL_NAME}</p>
</section>`;
}

export function buildQrIndexHtml(placeIds: PlaceId[]): string {
  const cards = placeIds.map(cardMarkup).join("\n");
  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <title>QR cards — ${HOTEL_NAME}</title>
  <style>${PAGE_STYLE}</style>
</head>
<body>
${cards}
</body>
</html>
`;
}

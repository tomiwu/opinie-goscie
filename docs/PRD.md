# PRD: opinie-goscie (guest feedback page, Gościniec Uniejów)

Status: decisions from the grill with Tomasz on 2026-12-05, plus the merge rule and the Cursor CLI switch of 2026-12-06. Tomasz can veto each decision.
Owner bot: the "opinie-goscie" bot. Other bots do not touch this repository.
Language: English, ASD-STE100, in all artifacts. The guest page text is multilingual (PL, EN, DE, UK).

## 1. Problem

The hotel Gościniec Uniejów (country inn in Uniejów, Poland: about 70 rooms, restaurant, spa,
ballroom, 3 conference rooms) has no simple way to collect guest feedback on site.
Happy guests seldom post a public review. Unhappy guests seldom tell the hotel before they leave.

## 2. Goal

A guest scans a QR code with the phone. A simple page opens in the phone language.
The guest gives 1-5 stars. Happy guests get an invitation to post a review on Google or Facebook.
Less happy guests tell the hotel what was wrong. The hotel sees all answers on a dashboard.

## 3. Users

- Guest: on a phone, in a hurry, maybe in a foreign language. Must finish in less than 60 seconds.
- Hotel staff (Tomasz, manager): read answers on the dashboard.

## 4. Flow

Version 2 (decision D23, 7 December 2026). It replaces the 4-star and 1-3 star branches of version 1.

1. The QR code opens `https://<host>/?place=<placeId>`. Example places: `reception`, `restaurant`.
2. Screen 1 shows the logo on the paper background, the place chip, the title "How was your stay?", one short
   lead line, 5 overall stars and an optional room number field below the stars (D25, D26). Contact data is not on
   this screen. A tap on a star goes to the next step. The room number that the guest typed before the tap is kept.
3. Overall 5 stars: no area screen. The guest sees the thanks text and the Google and Facebook invitation
   (same rule as D23).
4. Overall 1-4 stars: a new screen with one row of 5 stars per area (D24). The guest can skip an area. The screen
   also has an optional details box. A button goes on.
5. The decision (D23): invite to Google and Facebook only when every rated area has 4 or 5 stars.
   If the guest rated no area, the overall score decides: overall 4 invites, overall 1-3 does not.
6. Invited guest: thanks text plus the Google and Facebook buttons.
7. Not invited guest (any rated area has 1-3 stars): no public link at all. The guest sees the optional contact
   field (phone or email) with a consent box, then the thanks text. The config flag
   `showPublicLinksAfterLowScore` does not apply to this path. It stays in the config for a later change.
8. The page sends the answer to the receiver (see D11). The page never blocks the guest when the send fails:
   it keeps the answer in localStorage and tries again on the next visit.

## 5. Decisions (veto allowed)

| # | Question | Decision | Reason |
|---|----------|----------|--------|
| D1 | QR places | Reception and restaurant now. Maybe ballroom/wedding later. The place comes from the URL parameter `place`. Places are config (`src/config/places.ts` or JSON), not code. An unknown or missing place is stored as `unknown`. | Tomasz, grill round 2. |
| D2 | Start of the flow | No overall score. The guest selects 1-5 stars. | Tomasz, brief. |
| D3 | 5 stars | Thanks + the guest selects Google or Facebook. | Tomasz, brief. **Superseded by D23.** |
| D4 | 4 stars | "What can we do better?" + room number (both optional), then Google/Facebook choice. | Tomasz, brief. **Superseded by D23.** |
| D5 | 1-3 stars | Easy choices (room, cleanliness, restaurant, staff, noise, other), details, room number, optional contact with consent box, thanks. | Tomasz, brief and Q6. **Superseded by D23 and D24.** |
| D6 | Review gating | A small Google/Facebook link after the low-score form. Config flag `showPublicLinksAfterLowScore`, default `true`. Tomasz knows the Google policy and the EU Omnibus / UOKiK risk and accepts it. | Tomasz, round 2: "we do not care about the Omnibus directive for now", the link is optional. **Superseded by D23 for the new flow. The flag stays in the config.** |
| D7 | Voice memo | NOT in scope. | Tomasz, round 2. |
| D8 | Emails | NO emails. Dashboard only. | Tomasz, round 2. |
| D9 | Dashboard login | Out of scope for v1. Later: own logins (not Google). Until then the receiver listens only on the local hotel network or localhost (see D11). Open item O1. | Tomasz, round 2. |
| D10 | Languages | Browser language (`navigator.languages`): PL, EN, DE, UK. Fallback: EN. A small language switch on the page. | Tomasz, round 1. |
| D11 | Where answers go (Q13) | The page POSTs each answer as JSON to ONE configurable endpoint URL (build-time env `VITE_FEEDBACK_ENDPOINT`). v1 includes a small receiver program (`src/receiver/`, Node + SQLite) that Tomasz runs on his local hotel site. It stores answers and serves the dashboard. Personal data stays local; Tomasz deletes it there. When no endpoint is set, TEST MODE keeps answers in browser localStorage only and the page shows a small "test mode" badge. | Default; Tomasz did not answer Q13 yet. Veto allowed. |
| D12 | Spam protection | Hidden honeypot field in the form + rate limit in the receiver (default 10 answers per IP per hour) + body size limit 8 KB + schema validation. Future option: Cloudflare Turnstile (open item O3). | Default; not answered in the grill. |
| D13 | GDPR | Short note on the page in each language: the hotel is the data controller, purpose, retention, how to ask for deletion. Contact data only with the consent box ticked. Retention defaults: answers 24 months, contact data 12 months. The receiver has a `purge` command that applies the retention. | Default. Veto allowed. |
| D14 | Hosting | GitHub Pages (static) for now, deploy from `main` by GitHub Actions. Hosting decision later (open item O2). Published on 7 December 2026 (D21). | Tomasz, round 2, and 2026-12-07. |
| D15 | Design | Hotel brand from the bot "Strona Hotelu SEO" (repos tomiwu/gosciniec-uniejow-www, tomiwu/gosciniec-design-demo), light theme "Złota godzina". Tokens in section 7. | Tomasz, round 2. |
| D16 | Stack | Vite 8 + Svelte 5 + TypeScript 6 single-page app (no SvelteKit: one page, no routing). Receiver: Node 26 LTS, built-in `node:sqlite` (no native build), plain `node:http`. One npm package. See ADR 0001. | Default; small and static. |
| D17 | CI | Jobs: `format`, `lint`, `typecheck`, `test`, `build`, `e2e` (Playwright, star flow in all 4 languages + axe), `crap` (every unit CRAP < 6). All required on `main`. | Tomasz, round 2 + code rules. |
| D18 | CRAP tool | `@sebassdc/crap4ts` 0.1.1 with vitest v8 coverage, gate `--fail-on-crap 6`, wrapper `scripts/crap.sh` fails on 0 units. Logic lives in `.ts` modules; `.svelte` files stay thin. See ADR 0002. | Already proven in tomiwu/osa and gosciniec-sylwester-gra. |
| D19 | Merge | From 6 December 2026: Tomasz gave standing merge permission. The loop squash-merges a PR when all 7 required checks are green (format, lint, typecheck, test, build, crap, e2e). The loop never bypasses branch protection and never merges a red PR. If CI stays red after the fix attempts, the PR gets the label `needs-validation` and the loop posts `ci_failed`. Set `AUTO_MERGE=0` to wait for Tomasz again. | Tomasz, 2026-12-06: merge until CI is ready, then merge each PR when it is green. Goal: a proof of concept as soon as possible. |
| D20 | Issue order | For the fastest proof of concept, the loop takes the guest page first (#2, #3, #4, #5, #6, #7, #8), then #10 (receiver), then #9, #11, #12. #13 and #14 stay last. The current labels and "Blocked by" lines already give this order. | Tomasz, 2026-12-06. |
| D21 | Publish to Pages | Tomasz said to publish the page on GitHub Pages on 7 December 2026 (09:43 Europe/Warsaw). The live URL is `https://tomiwu.github.io/opinie-goscie/`. The Pages source is GitHub Actions. | Tomasz, 2026-12-07, in his own words: "Publish it on GitHub Pages now." |
| D22 | Loop agents | From 6 December 2026: the loop uses the local Cursor CLI (`agent` / `cursor-agent` on the box) as the only agent (`AGENT_PRIMARY=cursor`). It does not use Cursor cloud agents. Implementer model: `composer-2.5`. Reviewer model: `grok-4.7-high`. The API key is `CURSOR_API_KEY` in `.sandcastle/.env` (gitignored). The 7 CI checks, the CRAP < 6 gate, and auto-merge only when green stay in force. | Tomasz, 2026-12-06: the Claude limit blocked the loop; switch to cheap Cursor CLI models now. |
| D23 | Public review rule (gating) | Invite to Google and Facebook ONLY when every rated area has 4 or 5 stars. An overall 5 skips the area screen and goes straight to the invitation. If any rated area has 1-3 stars, show NO public invitation: show the optional contact field with a consent box, then the thanks text. If the guest rated no area: overall 4 invites, overall 1-3 does not. Tomasz was told about the risk: Google's Maps User Generated Content policy forbids merchants to "selectively solicit positive reviews from customers" (https://support.google.com/contributionpolicy/answer/7400114); the US FTC Endorsement Guides, 16 CFR 255.2(d) and Example 11, say that inviting only very positive raters to third-party sites may be unfair or deceptive (https://www.ecfr.gov/current/title-16/section-255.2); the EU Omnibus rules and UOKiK carry a similar risk. Tomasz chose this rule with this knowledge. The recommended default was the same invitation for every guest. | Tomasz, 7 December 2026 (answer to t8s3): the gating alternative. Research notes: `docs/round2-research.md`. |
| D24 | Areas | Area ids: `room`, `cleanliness`, `restaurant`, `staff`, `spa`, `noise`. Reception and unknown place: Room, Cleanliness, Restaurant, Staff, Spa, Noise (6 rows). Restaurant QR: Food and drink (`restaurant`), Service (`staff`), Cleanliness (`cleanliness`), Atmosphere (`noise`) (4 rows). The guest can skip an area. All 4 languages (PL, EN, DE, UK). The area list per place is config (`src/shared/config.ts`). Ballroom and conference come later with their own place. | Tomasz, 7 December 2026: "use your default". |
| D25 | Optional fields | The optional room number is on screen 1, below the stars. Contact and consent are at the end, after the area ratings, only for a guest who gets no public invitation. The optional details box is on the area screen. | Tomasz, 7 December 2026. |
| D26 | First screen look | The logo sits on the light paper background. No cream plate. No dark night header. Add one short lead line and the place chip (see the mockup `docs/mockups/mock-01-first-screen-390x844.png`; also `mock-02-area-ratings-390x844.png` and `mock-03-public-invite-390x844.png`). | Tomasz, 7 December 2026. |
| D27 | Round 2 delivery | Issues #32-#37 are cut from the round 2 proposal. The loop runs with the local Cursor CLI (D22), AUTO_MERGE=1, state in `/workspace/opinie-goscie-state/`. Each merge to `main` deploys GitHub Pages (approved by Tomasz, D21). After the last merge the owner bot checks the live site and saves screenshots. | Tomasz, 7 December 2026. |
| PS1 | Repo name | `tomiwu/opinie-goscie`. | Tomasz. |
| PS2 | Visibility | PUBLIC, MIT. No guest data, no secrets in the repo. Hotel brand assets (logo) are not under MIT (see README). | Tomasz, round 2: "keep it public". |
| PS3 | GitHub token | Fine-grained PAT for this repo only (Contents, Issues, Pull requests, Workflows, Administration). Stored in `.sandcastle/.env` (gitignored) on the box. | Tomasz. |
| PS4 | Other secrets | None for v1. Loop webhook values (LOOP_WEBHOOK_URL / LOOP_WEBHOOK_KEY) come later from the routine. | Default. |
| PS5 | Stack | See D16. | Default. |
| PS6 | CI jobs | See D17. | Tomasz. |

## 6. Answer data model (v2)

```ts
type Area = "room" | "cleanliness" | "restaurant" | "staff" | "spa" | "noise";

type Answer = {
  id: string;            // UUID made in the browser (idempotent send)
  createdAt: string;     // ISO 8601, UTC
  place: string;         // from ?place=, "unknown" if missing or not in config
  lang: "pl" | "en" | "de" | "uk";
  stars: 1 | 2 | 3 | 4 | 5;               // the overall score. Never an average of the areas.
  categoryScores: Partial<Record<Area, 1 | 2 | 3 | 4 | 5>>; // only the areas the guest rated. Empty when stars is 5.
  categories: string[];  // legacy (version 1). Always empty for new answers. Old rows keep their values.
  details: string;       // max 2000 chars, may be empty
  room: string;          // max 10 chars, may be empty
  contact: string;       // max 200 chars; empty unless consent is true
  contactConsent: boolean;
  publicChoice: "google" | "facebook" | null; // the link the guest clicked, if any
};
```

The receiver rejects an answer with contact data and `contactConsent: false`.
The receiver rejects an unknown area id, a score outside 1-5, and `categoryScores` when `stars` is 5.
An old answer without `categoryScores` stays valid (it reads as an empty object).
The dashboard and the CSV show the overall stars and one column per area id (empty when the guest skipped the area).

## 7. Brand tokens (from tomiwu/gosciniec-uniejow-www `src/app/globals.css`, light theme A "Złota godzina")

| Token | Value | Use |
|-------|-------|-----|
| `--paper` | `#fbf7ef` | page background |
| `--surface` | `#f3ebdd` | alt background |
| `--card` | `#ffffff` | cards |
| `--ink` | `#1f1a14` | text |
| `--muted` | `#5c5245` | secondary text |
| `--gold` | `#d6a317` | stars, buttons (fill only, never text on light) |
| `--gold-text` | `#7a5a0a` | gold text |
| `--on-gold` | `#1f1a14` | text on gold |
| `--link` / `--focus` | `#1f5f86` | links, focus ring |
| `--line` | `#d9cdb8` | borders |
| `--control` | `#7d705b` | input borders, empty stars |
| `--night` | `#0e1a22` | dark band (header/footer) |
| `--night-text` | `#f2eee6` | text on night |
| `--serif` | `'Fraunces', Georgia, serif` | h1, h2 (weight 500 only) |
| `--sans` | `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` | body text |
| radius | `--r-sm 6px`, `--r-md 12px`, `--r-lg 20px` | |
| target | `--target-min 44px` | min tap size |

- Logo: `static/brand/logo.svg` (ink colour `#1f1a14`, 848x424).
- Font: `static/fonts/fraunces-500.woff2` (SIL Open Font License, `static/fonts/LICENSE.txt`), `font-display: optional`.
- Dark theme is not needed in v1 (open item O5). WCAG 2.2 AA, axe must pass.

## 8. Test decisions

- Unit tests (vitest, jsdom only where a component needs it): flow state machine (stars -> step), language pick (`navigator.languages` -> lang), i18n catalog completeness (every key in all 4 languages), place parsing, answer validation (shared by page and receiver), send queue (retry from localStorage), receiver handlers (validation, rate limit, honeypot, store, list, purge, CSV export), retention purge.
- The receiver tests use an in-memory SQLite database (`:memory:`) and a fake clock. No network.
- E2E (Playwright, Chromium, mobile viewport 390x844): for each of PL, EN, DE, UK (set `locale`): 5-star path, 4-star path, 1-3 star path with contact consent; the page in test mode (no endpoint) and with a fake endpoint (Playwright route). axe has 0 violations on each step.
- Test behaviour that the guest or staff can see. Do not test private functions.
- No personal data in tests. Invented data only (example room `101`, contact `test@example.com`, phone `+48 600 000 000`).
- Coverage feeds the CRAP gate; there is no separate coverage percent gate.

## 9. Hard limits (Phase 0 check, 2026-12-05)

- GitHub: public repo, Actions minutes free. PAT has admin on this repo; it cannot read Actions secrets or webhooks (not needed).
- GitHub Pages: enabling Pages may need the "Pages" permission or one click by Tomasz in Settings (open item O2).
- A page on HTTPS (GitHub Pages) can POST only to an HTTPS endpoint with CORS. A receiver on the local hotel network needs an HTTPS address for phones on mobile data (open item O4).
- Box disk: about 18 GB free on /workspace. The loop reuses an existing Sandcastle image (no new build).
- Claude Code plan limit: the loop pauses on a limit until the reset.

## 10. Legal

- Google review policy forbids review gating; EU Omnibus directive / UOKiK: selective collection risk. Accepted by Tomasz (D6).
- GDPR: the hotel is the data controller. Room number and contact are personal data. They stay on the hotel receiver only. Retention D13.
- Fraunces: SIL OFL 1.1. Hotel logo: property of the hotel, not under MIT.

## 11. Open items

- O1 Dashboard login (own logins, not Google). v1: receiver on localhost / hotel LAN only, optional `DASHBOARD_TOKEN` env as a simple guard.
- O2 Final hosting (GitHub Pages now). Pages source is GitHub Actions. The page was published on 7 December 2026 (D21).
- O3 Cloudflare Turnstile as stronger spam protection.
- O4 HTTPS address for the receiver (example: Cloudflare Tunnel or Tailscale Funnel on the hotel machine).
- O5 Dark theme.
- O6 Real Google review URL (Place ID) and Facebook page URL for the config. Placeholders until Tomasz gives them.
- O7 Link to the hotel system (POSitive Hotel / migration research in the bot "Migracja Systemu Hotelowego") - not in v1.

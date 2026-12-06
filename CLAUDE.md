# Rules for agents in this repository

## Language
- Code, comments, docs, issues, PRs and commit messages: English, ASD-STE100 Simplified Technical English. Short sentences.
- Guest page text: Polish, English, German, Ukrainian, in `src/shared/i18n/` catalogs. Correct diacritics (ą ć ę ł ń ó ś ź ż, ä ö ü ß, Ukrainian Cyrillic). Every key must exist in all 4 languages (a unit test checks it).

## Product facts (do not change without a PRD decision)
- Read `docs/PRD.md` sections 4-8. Decisions D1-D21 are fixed. Do not add a GitHub Pages deploy workflow until issue #13 is unblocked by Tomasz in his own words (D21).
- No voice memo. No emails. No Google login. No analytics, no trackers, no cookies.
- Hotel: "Gościniec Uniejów", ul. Sienkiewicza 137, 99-210 Uniejów. Data controller in the GDPR note.
- Never invent review URLs. Use the placeholders in `src/shared/config.ts` (PRD O6).

## Stack (exact versions in the issues)
- Vite + Svelte 5 (runes) + TypeScript strict. No SvelteKit. Receiver: Node 26, `node:http`, `node:sqlite`.
- Folders: `src/shared/` (schema, validation, flow logic, config, i18n), `src/web/` (page), `src/receiver/` (receiver + dashboard).
- Put ALL logic in `.ts` modules. `.svelte` files only bind state and markup. The CRAP gate reads `.ts` files only.
- Every function: CRAP below 6 (`npm run crap`). Keep functions small; split branches into small functions; test them.

## Design
- Brand tokens: `docs/PRD.md` section 7. Use CSS custom properties; no hex colours in components.
- Mobile first (390 px). Tap targets 44 px or more. WCAG 2.2 AA; axe must have 0 violations.
- Logo `static/brand/logo.svg`. Font Fraunces 500 for headings only (`static/fonts/`); body uses the system sans-serif.

## Commands (all must pass before a commit; run `scripts/precommit.sh`)
- `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run crap`, `npm run test:e2e`.
- Use the formatter (`npm run format`). Do not format by hand.

## Tests
- Test behaviour that the guest or the staff can see. No network. In-memory SQLite (`:memory:`). Fake clock.
- No personal data. Invented data only (room `101`, `test@example.com`).
- Do not weaken or skip a test. Do not disable a lint or axe rule to pass.

## Git
- One issue = one branch = one PR. Commit messages start with `RALPH: #<issue>`. End with `## Verification` (command and pasted real output).
- Never commit secrets. `.sandcastle/.env` is git-ignored.
- Do not edit `docs/PRD.md`, `.sandcastle/`, `.claude/` or `.cursor/`. Edit `.github/` only when the issue tells you to.

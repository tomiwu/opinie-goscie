# opinie-goscie

Guest feedback page for the hotel **Gościniec Uniejów**. A guest scans a QR code, gives 1-5 stars (optional room number on the first screen),
rates hotel areas when the overall score is 1-4, and either gets an invitation to post a public review
(Google / Facebook) or an optional contact step at the end. Answers go to a small receiver on the hotel
machine with a dashboard.

- **Visibility: PUBLIC. Licence: MIT** (see `LICENSE`) for the code. The hotel logo
  (`static/brand/`) belongs to Gościniec Uniejów and is NOT under MIT. The Fraunces font is under the
  SIL Open Font License (`static/fonts/LICENSE.txt`).
- No guest data and no secrets in this repository.
- Product requirements: [docs/PRD.md](docs/PRD.md). Terms: [GLOSSARY.md](GLOSSARY.md). Decisions: [docs/adr/](docs/adr/). Agent rules: [CLAUDE.md](CLAUDE.md).
- Work flow: GitHub issues with the label `Sandcastle` -> Sandcastle loop on the box (local Cursor CLI in Podman: implementer `composer-2.5`, reviewer `grok-4.7-high`) -> pull request -> all 7 required CI checks green -> squash merge (standing permission from Tomasz, 6 December 2026).
- Local gate before each commit: `scripts/precommit.sh`.
- Loop on the box: `scripts/start-loop.sh` (state and log in `/workspace/opinie-goscie-state/`).

## Development

Node 26 is needed (`.nvmrc`). Use `npm ci` to install.

| Command                | What it does                                                        |
| ---------------------- | ------------------------------------------------------------------- |
| `npm run dev`          | Start the Vite dev server.                                          |
| `npm run build`        | Build the page to `dist/web/` and the receiver to `dist/receiver/`. |
| `npm run format`       | Format all files with Prettier.                                     |
| `npm run format:check` | Check the format.                                                   |
| `npm run lint`         | ESLint. No warnings allowed.                                        |
| `npm run typecheck`    | `svelte-check` and `tsc` for the receiver.                          |
| `npm test`             | Unit tests (vitest) with coverage.                                  |
| `npm run crap`         | CRAP gate. Every function must have CRAP below 6 (ADR 0002).        |
| `npm run test:e2e`     | Playwright smoke test on the built page (mobile, axe).              |

`BASE_PATH` sets the Vite `base` (default `/`). For GitHub Pages use `BASE_PATH=/opinie-goscie/`.

## Live page (GitHub Pages)

The guest page is at [https://tomiwu.github.io/opinie-goscie/?place=reception](https://tomiwu.github.io/opinie-goscie/?place=reception).

The deploy workflow builds with `BASE_PATH=/opinie-goscie/`. It reads the repository variable `FEEDBACK_ENDPOINT` (`Settings` -> `Secrets and variables` -> `Actions` -> `Variables`). When that variable is empty, the page stays in test mode (answers stay in the browser only). To send answers to a receiver, set `FEEDBACK_ENDPOINT` to the HTTPS URL of the receiver and run the Pages workflow again.

Printable QR codes: `npm run qr -- https://tomiwu.github.io/opinie-goscie/` (writes `qr/<place>.png`, `qr/<place>.svg` and `qr/index.html`; that folder is git-ignored except `.gitkeep`).

Run all gates before a commit: `scripts/precommit.sh`.

# opinie-goscie

Guest feedback page for the hotel **Gościniec Uniejów**. A guest scans a QR code, gives 1-5 stars,
and either gets an invitation to post a public review (Google / Facebook) or tells the hotel what was
wrong. Answers go to a small receiver on the hotel machine with a dashboard.

- **Visibility: PUBLIC. Licence: MIT** (see `LICENSE`) for the code. The hotel logo
  (`static/brand/`) belongs to Gościniec Uniejów and is NOT under MIT. The Fraunces font is under the
  SIL Open Font License (`static/fonts/LICENSE.txt`).
- No guest data and no secrets in this repository.
- Product requirements: [docs/PRD.md](docs/PRD.md). Terms: [GLOSSARY.md](GLOSSARY.md). Decisions: [docs/adr/](docs/adr/). Agent rules: [CLAUDE.md](CLAUDE.md).
- Work flow: GitHub issues with the label `Sandcastle` -> Sandcastle loop on the box (Claude Code in Podman) -> pull request -> all CI checks green -> Tomasz gives the OK -> squash merge.
- Local gate before each commit: `scripts/precommit.sh`.
- Loop on the box: `scripts/start-loop.sh` (log `/tmp/opinie-goscie-loop.log`).

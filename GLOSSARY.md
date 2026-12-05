# Glossary

| Term | Meaning |
|------|---------|
| Answer | One guest feedback record (stars, place, language, optional text, room, contact). See PRD section 6. |
| Place | Where the QR code hangs (`reception`, `restaurant`, later `ballroom`). From the URL parameter `place`. Config, not code. |
| Stars | Score 1-5 that the guest selects. Same scale as Google. |
| High score | 5 stars. Thanks + public review choice. |
| Mid score | 4 stars. Short question + public review choice. |
| Low score | 1-3 stars. Private feedback form. |
| Public review link | Link to the hotel review page on Google or Facebook. |
| Review gating | Showing the public review link only to happy guests. Google forbids it. See PRD D6. |
| Receiver | Small Node program on the hotel machine. It accepts answers (POST), stores them in SQLite and serves the dashboard. |
| Endpoint | The receiver URL that the page POSTs to (`VITE_FEEDBACK_ENDPOINT`). |
| Test mode | No endpoint is set. The page keeps answers in browser localStorage only. |
| Dashboard | Receiver page that lists answers with filters and CSV export. |
| Honeypot | Hidden form field. A real guest leaves it empty; a bot fills it. The receiver drops such answers. |
| Retention | How long the receiver keeps data (answers 24 months, contact 12 months). |
| CRAP | Change Risk Anti-Patterns score: CC^2 * (1 - cov)^3 + CC. Every unit must have CRAP < 6. |
| Sandcastle loop | Host program that takes GitHub issues and lets Claude Code implement them in a Podman sandbox. |

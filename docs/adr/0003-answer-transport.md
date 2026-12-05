# ADR 0003: Answers go to one configurable endpoint; local receiver; test mode

Status: accepted (default for Q13, veto allowed). Date: 2026-12-05.

## Context
GitHub Pages serves static files only. It cannot keep answers. Tomasz wants personal data local,
on his hotel machine, and a dashboard, no emails.

## Decision
- The page POSTs JSON to `VITE_FEEDBACK_ENDPOINT` (build-time). One URL, can change any time.
- The send is idempotent (answer `id` is a UUID). A failed send stays in a localStorage queue and is
  sent again on the next page load.
- No endpoint set: test mode. Answers stay in localStorage. A small badge says "test mode".
- The receiver (`src/receiver/`) accepts `POST /api/answers` with CORS for the page origin
  (`ALLOWED_ORIGIN`), validates with the shared schema, applies honeypot + rate limit, stores in
  SQLite (`DATA_DIR`), and serves `GET /dashboard` and `GET /api/answers.csv`.
- v1 has no login (O1). The receiver binds to `127.0.0.1` by default; `HOST` env changes it.
  Optional `DASHBOARD_TOKEN` env protects the dashboard routes.

## Consequences
- Phones on mobile data can reach the receiver only through an HTTPS address (O4).

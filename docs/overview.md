# Overview

```
QR code (reception / restaurant)
   |  https://<github-pages-host>/opinie-goscie/?place=reception
   v
Guest page (Vite + Svelte, static, PL/EN/DE/UK)
   |  Flow v2: overall stars and optional room -> area stars (1-4 overall only) -> public invite or contact -> thanks
   |  POST JSON  (VITE_FEEDBACK_ENDPOINT)        no endpoint -> test mode (localStorage)
   v
Receiver on the hotel machine (Node 26, node:sqlite)
   |-- SQLite file in DATA_DIR (answers, retention purge)
   '-- /dashboard (list, filters, CSV export)  - login later (O1)
```

- Code: `src/shared/` (schema, validation, flow), `src/web/` (page), `src/receiver/` (receiver).
- Config: `src/shared/config.ts` (places, review URLs, `showPublicLinksAfterLowScore`).
- Work flow: issues with label `Sandcastle` -> loop on the box (local Cursor CLI, implementer `composer-2.5`, reviewer `grok-4.7-high`) -> PR -> all 7 required CI checks green -> squash merge (Tomasz, 2026-12-06). The guest page is on GitHub Pages: https://tomiwu.github.io/opinie-goscie/ (D21, 7 December 2026).

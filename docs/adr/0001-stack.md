# ADR 0001: Stack - Vite + Svelte page, Node receiver, one package

Status: accepted (default, veto allowed). Date: 2026-12-05.

## Context
The guest page is one screen with 3 short flows. It must be static (GitHub Pages). The hotel must
keep personal data on its own machine.

## Decision
- Page: Vite 8.4.1, Svelte 5.60.2, @sveltejs/vite-plugin-svelte 7.3.3, TypeScript 6.0.3 (strict).
  No SvelteKit: one page, no routing, no server.
- Receiver: Node 26 LTS, `node:http`, built-in `node:sqlite` (no native module). Run with `node` on
  the hotel machine. Same TypeScript, built to `dist/receiver/`.
- One npm package. Folders: `src/shared/` (types, validation, i18n keys), `src/web/` (page),
  `src/receiver/` (receiver and dashboard).
- TypeScript 6.0.3, not 7.x: typescript-eslint 8.74.0 and svelte-check 4.7.9 support only TS < 6.1 / ^6.

## Consequences
- Validation code is shared, so page and receiver agree on the answer schema.
- The page can move to any static host later (O2) without code changes.

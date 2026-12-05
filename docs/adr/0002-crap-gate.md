# ADR 0002: CRAP gate with crap4ts

Status: accepted. Date: 2026-12-05.

## Context
Tomasz's rule: every code unit has a CRAP score below 6, checked in CI.

## Decision
- Tool: `@sebassdc/crap4ts` 0.1.1 (Istanbul JSON coverage from vitest v8 + cyclomatic complexity
  per function). Used with vitest 5.1.2 and TypeScript 6.0.3 in tomiwu/osa already.
- `scripts/crap.sh` runs `crap4ts --fail-on-crap 6 --json`, prints each unit, and FAILS when the
  report has 0 units (an empty report is not a pass). Copy from gosciniec-sylwester-gra.
- crap4ts reads `.ts` files. Thus all logic lives in `.ts` modules. `.svelte` components only bind
  state to markup and call `.ts` functions. Excludes: `*.test.ts`, the Vite entry `main.ts`, pure
  i18n catalogs and type-only files.
- CI job id: `crap`. Required on `main`.

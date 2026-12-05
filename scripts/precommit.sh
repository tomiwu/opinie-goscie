#!/usr/bin/env bash
# Run the local gates before each commit. Same commands as .sandcastle/checks.json and the CI jobs.
set -euo pipefail
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run crap
npm run test:e2e

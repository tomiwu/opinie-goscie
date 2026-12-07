#!/usr/bin/env bash
# CRAP gate (ADR 0002). Fails when the report has 0 units or a unit has CRAP >= CRAP_LIMIT (default 6).
set -uo pipefail
cd "$(dirname "$0")/.."
export CRAP_LIMIT="${CRAP_LIMIT:-6}"

# A pipe can drop the end of the JSON. Read the report from a file.
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT
scripts/vitest-coverage-lock.sh npx crap4ts --fail-on-crap "$CRAP_LIMIT" --json \
  --exclude .test --exclude main.ts --exclude types.ts --exclude i18n >"$tmp" 2>&1
tool_status=$?

report_status=0
node scripts/crap-report.mjs <"$tmp" || report_status=$?

if [ "$tool_status" -ne 0 ] || [ "$report_status" -ne 0 ]; then
  echo "CRAP gate failed (crap4ts exit $tool_status, report check exit $report_status)." >&2
  exit 1
fi
echo "CRAP gate passed."

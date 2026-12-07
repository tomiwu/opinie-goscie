#!/usr/bin/env bash
# Serialize Vitest coverage runs. crap4ts and npm test share coverage/.tmp.
set -euo pipefail
LOCK_FILE="${TMPDIR:-/tmp}/opinie-goscie-vitest-coverage.lock"
exec 200>"$LOCK_FILE"
flock -w 900 200 || {
  echo "FAIL: timed out waiting for Vitest coverage lock." >&2
  exit 1
}
exec "$@"
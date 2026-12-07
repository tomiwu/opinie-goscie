#!/usr/bin/env bash
# Start the Sandcastle loop of opinie-goscie one time. Safe to call many times at the same moment.
# Fixed paths (the loop-health routine reads them). Blueprint v0.3:
# keep loop state on the workspace disk, not in /tmp.
#   dir    /workspace/opinie-goscie-state
#   pid    /workspace/opinie-goscie-state/loop.pid
#   status /workspace/opinie-goscie-state/loop.status.json (lastOutputAt)
#   log    /workspace/opinie-goscie-state/loop.log (appended)
set -euo pipefail
NAME=opinie-goscie
DIR="$(cd "$(dirname "$0")/.." && pwd)"
STATE_DIR="${STATE_DIR:-/workspace/${NAME}-state}"
mkdir -p "$STATE_DIR"
exec 9>"${STATE_DIR}/loop.lock"
flock -n 9 || { echo "locked: another start is in progress"; exit 0; }
PIDFILE="${STATE_DIR}/loop.pid"
if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "running: pid $(cat "$PIDFILE")"; exit 0
fi
if pgrep -f "${DIR}/.sandcastle/node_modules/.bin/tsx .sandcastle/main.mts" >/dev/null; then
  echo "running: a loop process exists without a pid file"; exit 0
fi
cd "$DIR"
# shellcheck disable=SC1091
source scripts/podman-env.sh
command -v podman >/dev/null || { echo "podman is missing" >&2; exit 1; }
podman image exists localhost/sandcastle:${NAME} || { echo "image is missing. Run scripts/build-image.sh" >&2; exit 1; }
# The box GH_TOKEN is read-only. Drop it, then load the project file (PAT, Claude token).
unset GH_TOKEN
[ -f .sandcastle/.env ] || { echo ".sandcastle/.env is missing" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
source .sandcastle/.env
set +a
# Webhook values live outside .sandcastle/.env, because Sandcastle copies every key of
# .sandcastle/.env into the agent container. The host process reads them from here.
WEBHOOK_ENV="${WEBHOOK_ENV:-/workspace/opinie-goscie-secrets/loop-webhook.env}"
if [ -f "$WEBHOOK_ENV" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$WEBHOOK_ENV"
  set +a
else
  echo "warning: $WEBHOOK_ENV is missing. Loop events are not sent." >&2
fi
[ -n "${GH_TOKEN:-}" ] || { echo "GH_TOKEN is missing in .sandcastle/.env" >&2; exit 1; }
export GH_PAT_OPINIE_GOSCIE="$GH_TOKEN"
export PROJECT="${PROJECT:-opinie-goscie}"
export STATUS_FILE="${STATE_DIR}/loop.status.json"
# Tomasz, 2026-12-06: squash-merge when all required checks are green. AUTO_MERGE=0 waits.
export AUTO_MERGE="${AUTO_MERGE:-1}"
# Issue #13 (GitHub Pages) is done. Leave SKIP_ISSUES empty unless an issue must stay out of the loop.
export SKIP_ISSUES="${SKIP_ISSUES:-}"
export MAX_ITERATIONS="${MAX_ITERATIONS:-40}"
# Tomasz, 2026-12-06: use the local Cursor CLI now (Claude is at a limit). Not cloud agents.
export AGENT_PRIMARY="${AGENT_PRIMARY:-cursor}"
export CURSOR_MODEL="${CURSOR_MODEL:-composer-2.5}"
export CURSOR_REVIEW_MODEL="${CURSOR_REVIEW_MODEL:-grok-4.7-high}"
export CURSOR_FALLBACK="${CURSOR_FALLBACK:-1}"
if [ "${AGENT_PRIMARY}" = "cursor" ] && [ -z "${CURSOR_API_KEY:-}" ]; then
  echo "CURSOR_API_KEY is missing in .sandcastle/.env" >&2
  exit 1
fi
[ -x .sandcastle/node_modules/.bin/tsx ] || (cd .sandcastle && npm install --no-audit --no-fund)
LOG="${STATE_DIR}/loop.log"
echo "=== start $(date -Is) ===" >>"$LOG"
setsid nohup bash -c "cd '$DIR' && exec '$DIR/.sandcastle/node_modules/.bin/tsx' .sandcastle/main.mts" >>"$LOG" 2>&1 9>&- &
echo $! >"$PIDFILE"
sleep 5
echo "started: pid $(cat "$PIDFILE") log $LOG"

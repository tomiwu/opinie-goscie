#!/usr/bin/env bash
# Build the loop image (thin layer on an existing box image). Check free disk first.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source scripts/podman-env.sh
df -h /home/box | tail -1
podman --cgroup-manager=cgroupfs build --isolation=chroot -t localhost/sandcastle:opinie-goscie \
  --build-arg AGENT_UID="$(id -u)" -f .sandcastle/Containerfile .sandcastle
podman run --rm --userns=keep-id --entrypoint sh localhost/sandcastle:opinie-goscie \
  -c 'touch /tmp/smoke "$HOME/smoke" && node -v && claude --version && gh --version | head -1 && ls /ms-playwright'

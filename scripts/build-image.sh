#!/usr/bin/env bash
# Build the loop image in the own podman store of this project (root disk, see podman-storage.conf).
# The image is a thin layer on the box image localhost/sandcastle:pacholczyk-pogrzeby-www (disk is low).
# When the base is not in the own store, copy it from the default box store (podman save/load).
set -euo pipefail
cd "$(dirname "$0")/.."
BASE=localhost/sandcastle:pacholczyk-pogrzeby-www
# shellcheck disable=SC1091
source scripts/podman-env.sh
df -h / /home/box | tail -2
if ! podman image exists "$BASE"; then
  tar="$TMPDIR/base.tar"
  env -u CONTAINERS_STORAGE_CONF podman save -o "$tar" "$BASE"
  podman load -i "$tar" && rm -f "$tar"
fi
podman --cgroup-manager=cgroupfs build --isolation=chroot -t localhost/sandcastle:opinie-goscie \
  --build-arg BASE="$BASE" --build-arg AGENT_UID="$(id -u)" -f .sandcastle/Containerfile .sandcastle
podman run --rm --userns=keep-id --entrypoint sh localhost/sandcastle:opinie-goscie \
  -c 'touch /tmp/smoke "$HOME/smoke" && node -v && claude --version && agent --version && gh --version | head -1 && ls /ms-playwright'

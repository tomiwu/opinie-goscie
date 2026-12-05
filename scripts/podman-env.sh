# Source this file. It sets a stable podman environment for this project.
# XDG_RUNTIME_DIR: crun keeps container state there. The box default is a desktop-session dir that the
# box can delete, and later "podman exec" calls fail. So use a dir that belongs to this loop only.
# Storage: own store on the root disk (see .sandcastle/podman-storage.conf), because /home/box is full.
# The loop checks out other commits in this work tree, so point podman at a copy outside it.
_repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export XDG_RUNTIME_DIR=/tmp/xdg-runtime-opinie-goscie
mkdir -p "$XDG_RUNTIME_DIR" && chmod 700 "$XDG_RUNTIME_DIR"
export CONTAINERS_STORAGE_CONF="$HOME/.config/containers/opinie-goscie/storage.conf"
install -D -m 644 "$_repo/.sandcastle/podman-storage.conf" "$CONTAINERS_STORAGE_CONF"
export TMPDIR=/var/tmp/opinie-goscie/tmp
mkdir -p "$TMPDIR" /var/tmp/opinie-goscie/worktrees
# Sandcastle worktrees (node_modules for each issue) also live on the root disk.
if [ ! -L "$_repo/.sandcastle/worktrees" ] && [ ! -e "$_repo/.sandcastle/worktrees" ]; then
  ln -s /var/tmp/opinie-goscie/worktrees "$_repo/.sandcastle/worktrees"
fi
unset DBUS_SESSION_BUS_ADDRESS _repo

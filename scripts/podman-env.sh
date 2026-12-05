# Source this file. It sets a stable podman environment for this project.
# XDG_RUNTIME_DIR: crun keeps container state there. The box default is a desktop-session dir that the
# box can delete, and later "podman exec" calls fail. So use a dir that belongs to this loop only.
# Storage: the default rootless store (~/.local/share/containers). The image is a thin layer on the
# existing box image localhost/sandcastle:pacholczyk-pogrzeby-www (disk is low). See .sandcastle/Containerfile.
export XDG_RUNTIME_DIR=/tmp/xdg-runtime-opinie-goscie
mkdir -p "$XDG_RUNTIME_DIR" && chmod 700 "$XDG_RUNTIME_DIR"
unset DBUS_SESSION_BUS_ADDRESS CONTAINERS_STORAGE_CONF

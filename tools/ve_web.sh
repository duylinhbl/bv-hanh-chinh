#!/usr/bin/env bash
# 1.0.2: quay giao diện trên VNETWORK về bản trước (ghi trong /srv/qlhc/web/truoc).
#   sudo bash tools/ve_web.sh
set -euo pipefail
W=${WEB:-/srv/qlhc/web}; T=$(cat "$W/truoc")
[ -d "$W/$T" ] || { echo "DỪNG: không có bản $T"; exit 1; }
ln -sfn "$T" "$W/hien.moi" && mv -Tf "$W/hien.moi" "$W/hien"; echo "ĐẠT: giao diện về $T"

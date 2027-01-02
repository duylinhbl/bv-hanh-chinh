#!/usr/bin/env bash
# 1.0.2: đưa giao diện app lên máy chủ VNETWORK. Chạy ở thư mục gốc mã nguồn đúng commit (có tệp .commit):
#   sudo bash tools/dua_web.sh
# Chép đúng các tệp app tải (danh sách trong sw.js + sw.js) sang /srv/qlhc/web/<commit>/, rồi đổi /srv/qlhc/web/hien sang bản mới.
# Bản trước ghi ở /srv/qlhc/web/truoc; quay lại: sudo bash tools/ve_web.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
W=${WEB:-/srv/qlhc/web}; C=$(cat .commit 2>/dev/null || git rev-parse --short HEAD)
ds=$(grep -o "F=\[[^]]*\]" sw.js | grep -o "'[^']*'" | tr -d "'" | grep -v '^\./$'); ds="$ds sw.js"
mkdir -p "$W/$C.tmp"
for f in $ds; do [ -f "$f" ] || { echo "DỪNG: thiếu $f"; rm -rf "$W/$C.tmp"; exit 1; }; cp "$f" "$W/$C.tmp/"; done
grep -q "const VS='" "$W/$C.tmp/sw.js" || { echo "DỪNG: sw.js lạ"; exit 1; }
rm -rf "${W:?}/$C"; mv "$W/$C.tmp" "$W/$C"; chmod -R a+rX "$W/$C"
[ -L "$W/hien" ] && readlink "$W/hien" > "$W/truoc"
ln -sfn "$C" "$W/hien.moi" && mv -Tf "$W/hien.moi" "$W/hien"
echo "ĐẠT: giao diện $C ($(echo $ds | wc -w) tệp, $(du -sh "$W/$C" | cut -f1)) — trước: $(cat "$W/truoc" 2>/dev/null || echo chưa có)"

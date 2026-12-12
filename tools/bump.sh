#!/bin/bash
# Dùng: tools/bump.sh        -> tự tăng số phiên bản ở index.html, sw.js, app.js (đồng bộ), rồi thu gọn lại mã
set -e; cd "$(dirname "$0")/.."
cur=$(grep -o "const VS='[0-9]*'" sw.js | tr -dc 0-9); n=${1:-$((cur+1))}
sed -i -E "s/\?v=[0-9]+/?v=$n/g; s/var B='[0-9]+'/var B='$n'/" index.html
sed -i -E "s/const VS='[0-9]+'/const VS='$n'/" sw.js
sed -i -E "s/const BAN='[0-9]+'/const BAN='$n'/" src/khung/giao_dien.js
tools/thu_gon.sh
echo "phiên bản -> v$n"; tools/kiemtra.sh

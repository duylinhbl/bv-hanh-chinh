#!/bin/bash
# Số phiên bản theo quy ước chính.phụ.vá (docs/QUY_UOC.md mục "Phiên bản"), vd 2.1.0.
# Dùng: tools/bump.sh va        -> 2.1.0 -> 2.1.1 (đợt chỉ sửa lỗi)
#       tools/bump.sh phu       -> 2.1.3 -> 2.2.0 (đợt có tính năng mới)
#       tools/bump.sh chinh     -> 2.4.1 -> 3.0.0 (đổi lớn)
#       tools/bump.sh 2.1.0     -> đặt thẳng số
# Sửa đồng bộ index.html, sw.js, src/khung/giao_dien.js rồi thu gọn mã. Nhớ ghi docs/NHAT_KY.md cho đợt này.
set -e; cd "$(dirname "$0")/.."
cur=$(grep -o "const VS='[0-9.]*'" sw.js | tr -dc '0-9.')
IFS=. read -r M m p <<<"$cur"; M=${M:-0}; m=${m:-0}; p=${p:-0}
case "${1:-}" in
  va) n="$M.$m.$((p+1))";; phu) n="$M.$((m+1)).0";; chinh) n="$((M+1)).0.0";;
  [0-9]*.[0-9]*.[0-9]*) n="$1";;
  *) echo "Dùng: tools/bump.sh va|phu|chinh|X.Y.Z (hiện $cur)"; exit 1;;
esac
sed -i -E "s/\?v=[0-9.]+/?v=$n/g; s/var B='[0-9.]+'/var B='$n'/" index.html
sed -i -E "s/const VS='[0-9.]+'/const VS='$n'/" sw.js
sed -i -E "s/const BAN='[0-9.]+'/const BAN='$n'/" src/khung/giao_dien.js
tools/thu_gon.sh
echo "phiên bản $cur -> $n"; tools/kiemtra.sh

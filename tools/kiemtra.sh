#!/bin/bash
# Kiểm tra trước khi đẩy: cú pháp JS + các chỗ số phiên bản phải trùng nhau + bản thu gọn khớp mã nguồn (v211)
cd "$(dirname "$0")/.."; ok=1
for f in app.js lich.js ct.js viec.js thongbao.js kh.js tracuu.js vpp.js nd.js sw.js config.js; do node --check $f 2>/dev/null || { echo "LỖI cú pháp: $f"; ok=0; }; done
for f in app lich ct viec thongbao kh tracuu vpp nd; do
  [ -f $f.min.js ] || { echo "thiếu $f.min.js (chạy tools/thu_gon.sh)"; ok=0; continue; }
  node --check $f.min.js 2>/dev/null || { echo "LỖI cú pháp: $f.min.js"; ok=0; }
done
a=$(grep -o "const VS='[0-9.]*'" sw.js | tr -dc '0-9.')
b=$(grep -o "?v=[0-9.]*" index.html | sort -u | tr -dc '0-9.\n' | tr '\n' ' ')
c=$(grep -o "const BAN='[0-9.]*'" app.js | tr -dc '0-9.')
d=$(grep -o "var B='[0-9.]*'" index.html | tr -dc '0-9.')
[ -n "$a" ] && [[ "$a" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] && [ "$a" = "$c" ] && [ "$a" = "$d" ] && [ "$b" = "$a " ] || { echo "LỆCH phiên bản: sw=$a index=$b app=$c kiem_index=$d"; ok=0; }
for f in $(grep -o 'src="[a-z.]*\.js' index.html | sed 's/src="//') $(grep -o 'href="style[a-z.]*\.css' index.html | sed 's/href="//'); do grep -q "'$f'" sw.js || { echo "sw.js thiếu $f"; ok=0; }; done
[ $ok = 1 ] && echo "ĐẠT: cú pháp + phiên bản v$a đồng bộ" || exit 1

#!/usr/bin/env bash
# v211: sinh bản thu gọn để đưa lên (bỏ chú thích, khoảng trắng; KHÔNG đổi tên biến/hàm nên các tệp vẫn gọi nhau như cũ).
# Mã nguồn (app.js, lich.js…) vẫn là bản để đọc và sửa; index.html, service worker và nap() chạy bản *.min.js.
# Mỗi tệp kèm .map để tra dòng:cột trong bảng loi_app về đúng dòng mã nguồn.
# Sửa mã nguồn xong PHẢI chạy lại tệp này (tests/v211.test.js báo lỗi nếu bản thu gọn cũ hơn mã nguồn).
set -euo pipefail
cd "$(dirname "$0")/.."
ESB=${ESBUILD:-"npx --yes esbuild@0.24.0"}
for f in app lich ct kh thuoc tracuu vpp nd; do
  $ESB "$f.js" --minify-whitespace --minify-syntax --legal-comments=none --charset=utf8 --sourcemap --log-level=warning --outfile="$f.min.js"
done
$ESB style.css --minify --charset=utf8 --log-level=warning --outfile=style.min.css

#!/usr/bin/env bash
# v211: sinh bản thu gọn để đưa lên (bỏ chú thích, khoảng trắng; KHÔNG đổi tên biến/hàm nên các tệp vẫn gọi nhau như cũ).
# Mã nguồn (app.js, lich.js…) vẫn là bản để đọc và sửa; index.html, service worker và nap() chạy bản *.min.js.
# Mỗi tệp kèm .map để tra dòng:cột trong bảng loi_app về đúng dòng mã nguồn.
# Sửa mã nguồn xong PHẢI chạy lại tệp này (tests/v211.test.js báo lỗi nếu bản thu gọn cũ hơn mã nguồn).
set -euo pipefail
cd "$(dirname "$0")/.."
ESB=${ESBUILD:-"npx --yes esbuild@0.24.0"}
# v214: màn đã tách 3 lớp (src/<màn>/du_lieu.js, nghiep_vu.js, giao_dien.js) được đóng gói thành 1 tệp
# để trình duyệt chỉ tải 1 tệp/màn. Tệp đóng gói là TỰ SINH — sửa trong src/, đừng sửa lich.js/ct.js/viec.js/thongbao.js.
for cap in "lich_truc:lich" "lich_ct:ct" "viec:viec" "thong_bao:thongbao" "vat_tu:vpp" "tai_khoan:nd" "ke_hoach:kh" "tra_cuu:tracuu" "van_ban:vanban" "cham_cong:chamcong" "van_ban_den:vanbanden" "lich_cong_ty:lichcongty" "quan_tri:quantri" "bao_cao:baocao"; do
  src=${cap%%:*}; out=${cap##*:}
  $ESB "src/$src/giao_dien.js" --bundle --format=iife --charset=utf8 --legal-comments=none --log-level=warning \
    --banner:js="// TỰ SINH từ src/$src/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/$src/" --outfile="$out.js"
done
# v221: khung app. Lớp nghiệp vụ + dữ liệu (src/khung/nghiep_vu.js → du_lieu.js) đóng gói thành biến BVNV,
# rồi ghép NGUYÊN VĂN vi tương tác (src/khung/hieu_ung.js, 2.2.0) + giao diện khung (src/khung/giao_dien.js, script thường) phía sau → app.js. ĐỪNG SỬA app.js.
$ESB src/khung/nghiep_vu.js --bundle --format=iife --global-name=BVNV --charset=utf8 --legal-comments=none --log-level=warning --outfile=.khung_nv.tmp.js
{ echo "// TỰ SINH từ src/khung/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/khung/"; cat .khung_nv.tmp.js src/khung/hieu_ung.js src/khung/giao_dien.js; } > app.js
rm -f .khung_nv.tmp.js
# 1.0.2: các màn đóng gói (iife, chỉ lộ ra ngoài qua window.X) thu gọn hết, đổi cả tên biến bên trong (nhỏ hơn ~7% sau nén).
# app.js có script thường ở ngoài cùng (hàm gọi chéo giữa các tệp) nên chỉ bỏ khoảng trắng, giữ tên.
$ESB app.js --minify-whitespace --minify-syntax --legal-comments=none --charset=utf8 --sourcemap --log-level=warning --outfile=app.min.js
for f in lich ct viec thongbao kh tracuu vpp nd vanban chamcong vanbanden lichcongty quantri baocao; do
  $ESB "$f.js" --minify --legal-comments=none --charset=utf8 --sourcemap --log-level=warning --outfile="$f.min.js"
done
$ESB style.css --minify --charset=utf8 --log-level=warning --outfile=style.min.css

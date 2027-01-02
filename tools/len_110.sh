#!/usr/bin/env bash
# 1.1.0: LÊN THẬT trên máy chủ (báo cáo công tác tháng gửi Công ty trong app). Chạy ở thư mục gốc mã nguồn đúng commit:
#   bash tools/len_110.sh > /srv/qlhc/chuyen/110/len_110.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 1.1.0):
#   0. Kiểm: 1.0.0 đã lên, 1.1.0 chưa lên, tệp đủ.
#   1. Sao lưu toàn CSDL + thư mục functions vào /srv/qlhc/chuyen/110/.
#   2. Chạy thử tệp SQL + kiem_thu (ROLLBACK).
#   3. Chạy thật (psql -1). Chép 3 chức năng nền (dùng chung, báo cáo tuần, báo cáo tháng), khởi động lại functions.
#   4. Kiểm sau: kiem_thu, ra_quyen (0 dòng), đối chiếu bảng công với lịch trực T12, T1, lịch trực không đổi;
#      xem trước báo cáo tháng 12 và báo cáo tuần (dry, KHÔNG gửi thư).
# Đẩy app (main) do thread làm sau khi bước 4 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D110:-/srv/qlhc/chuyen/110}
S=supabase/sql/1.1.0_bao_cao_thang.sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
FN=${FN_DIR:-/srv/qlhc/volumes/functions}
API=${API_URL:-https://api-hanhchinh.benhviencaosudautieng.vn}
TEPFN=(_shared/dong_bao_cao.mjs bao-cao-tuan/lib.ts bao-cao-thang/index.ts bao-cao-thang/lib.mjs bao-cao-thang/mau.ts)
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: bash tools/ve_110.sh (xem đầu tệp)"; exit 1; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
echo "===== 1.1.0 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || git rev-parse --short HEAD 2>/dev/null || echo '?')"

echo; echo "===== 0. Kiểm trước"
[ -f "$S" ] || dung "thiếu $S"
for f in "${TEPFN[@]}"; do [ -f "supabase/functions/$f" ] || dung "thiếu supabase/functions/$f"; done
da=$(echo "select to_regclass('public.sao_luu_100_vt') is not null, to_regclass('public.bc_thang_log') is not null;" | "${PSQL[@]}" -At -F' ') || dung "không vào được CSDL"
[ "$da" = "t f" ] || dung "trạng thái CSDL không đúng (1.0.0 đã lên / 1.1.0 đã lên): $da"
[ -d "$FN" ] || dung "không thấy thư mục functions $FN"
( cd /srv/qlhc && docker compose ps --services ) | grep -qx functions || dung "không thấy dịch vụ functions trong /srv/qlhc"
mkdir -p "$D" || dung "không tạo được $D"
L0=$(lich); echo "lịch trực trước: $L0"

echo; echo "===== 1. Sao lưu"
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_110.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_110.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_110.dump"; sha256sum "$D/truoc_110.dump"
rm -rf "$D/functions_truoc"; cp -a "$FN" "$D/functions_truoc" || dung "sao lưu functions lỗi"
echo "functions: $(find "$D/functions_truoc" -type f | wc -l) tệp đã sao lưu"

echo; echo "===== 2. Chạy thử (ROLLBACK)"
{ echo 'begin;'; cat "$S"; echo; echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"

echo; echo "===== 3. Chạy thật ($(date '+%H:%M:%S'))"
"${PSQL[@]}" -1 -f - < "$S" 2>&1 | loc; [ "${PIPESTATUS[0]}" -eq 0 ] || dung "SQL lỗi (giao dịch đã lùi, CSDL như cũ)"
echo "select jobname, schedule from cron.job where jobname like 'bao-cao-%' order by jobname;" | "${PSQL[@]}"
for f in "${TEPFN[@]}"; do mkdir -p "$FN/$(dirname "$f")"; cp "supabase/functions/$f" "$FN/$f" || dung "chép $f lỗi"; echo "đã chép $f"; done
( cd /srv/qlhc && docker compose restart functions ) || dung "khởi động lại functions lỗi"
sleep 8; ( cd /srv/qlhc && docker compose ps functions )

echo; echo "===== 4. Kiểm sau"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] || echo "CHÚ Ý: lịch trực đổi trong lúc lên (có người sửa?)"
K=$(echo "select v from public.bi_mat where k = 'push_key';" | "${PSQL[@]}" -At)
xem() { curl -sS -m 90 -X POST "$API/functions/v1/$1" -H 'Content-Type: application/json' -H "x-push-key: $K" --data-raw "$2"; echo; }
echo '===== xem trước báo cáo tháng 12 (dry, không gửi)'; xem bao-cao-thang '{"dry":true,"ngay":"2027-01-04"}' | tee "$D/xem_thang.json"
grep -q '"ok":true' "$D/xem_thang.json" || dung "bao-cao-thang xem trước lỗi"
echo '===== xem trước báo cáo tuần (dry, không gửi)'; xem bao-cao-tuan '{"dry":true}' | tee "$D/xem_tuan.json"
grep -q '"ok":true' "$D/xem_tuan.json" || dung "bao-cao-tuan xem trước lỗi"
echo '===== lịch chạy trước ngày gửi phải bỏ qua (giả ngày 02/01, không gửi)'; xem bao-cao-thang '{"ngay":"2027-01-02"}' | tee "$D/xem_cho.json"
grep -q 'Chưa tới ngày gửi' "$D/xem_cho.json" || dung "lịch chạy không bỏ qua trước ngày gửi"
# 1.0.2: giao diện đã chạy trên VNETWORK thì chép bản 1.1.0 vào luôn (đẩy main chỉ đổi GitHub Pages).
if [ -f /srv/nen/caddy/app/01-qlhc-web.caddy ]; then echo '===== giao diện VNETWORK'; WEB=/srv/nen/caddy/app/web bash tools/dua_web.sh || dung "chép giao diện lỗi"; fi
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút."

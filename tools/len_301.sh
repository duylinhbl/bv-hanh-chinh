#!/usr/bin/env bash
# 3.0.1: LÊN THẬT trên máy chủ (anh Linh 30/12: "Ko cần xin, lên đi"). Chạy ở thư mục gốc mã nguồn đúng commit:
#   bash tools/len_301.sh > /srv/qlhc/chuyen/301/len_301.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 3.0.1):
#   0. Kiểm: 3.0.0 đã lên, 3.0.1 chưa lên (không có sao_luu_301, sao_luu_301b), tệp đủ.
#   1. Sao lưu toàn CSDL + 3 chức năng nền sắp sửa vào /srv/qlhc/chuyen/301/.
#   2. Chạy thử 2 tệp SQL + kiem_thu trong một giao dịch rồi ROLLBACK.
#   3. Chạy thật từng tệp (psql -1). Lỗi thì dừng; quay lại bằng tools/ve_301.sh.
#   4. Chức năng nền soan-mau, doi-chieu, ai-file: chỉ thay chữ "Bệnh viện Đa khoa Cao su Dầu Tiếng" trong tệp đang chạy (không chép đè cả tệp), khởi động lại functions.
#   5. Kiểm sau: kiem_thu, ra_quyen (0 dòng), đối chiếu bảng công với lịch trực tháng 12 và tháng 1, lịch trực không đổi.
# Đẩy app (main) do thread làm sau khi bước 5 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D301:-/srv/qlhc/chuyen/301}
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
FN=${FN_DIR:-/srv/qlhc/volumes/functions}
TEP=(ten_benh_vien abc_chuyen_can)
HAM=(soan-mau/index.ts doi-chieu/index.ts ai-file/index.ts)
CU='Bệnh viện Đa khoa Cao su Dầu Tiếng'; MOI='Bệnh viện đa khoa Cao su Dầu Tiếng'
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: bash tools/ve_301.sh (xem đầu tệp)"; exit 1; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
echo "===== 3.0.1 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || echo '?')"

echo; echo "===== 0. Kiểm trước"
for f in "${TEP[@]}"; do [ -f "$S/3.0.1_$f.sql" ] || dung "thiếu $S/3.0.1_$f.sql"; done
da=$(echo "select to_regclass('public.sao_luu_300') is not null, to_regclass('public.sao_luu_301') is not null or to_regclass('public.sao_luu_301b') is not null;" | "${PSQL[@]}" -At -F' ') || dung "không vào được CSDL"
[ "$da" = "t f" ] || dung "trạng thái CSDL không đúng (3.0.0 đã lên / 3.0.1 đã lên): $da"
for h in "${HAM[@]}"; do [ -f "$FN/$h" ] || dung "không thấy $FN/$h"; done
( cd /srv/qlhc && docker compose ps --services ) | grep -qx functions || dung "không thấy dịch vụ functions trong /srv/qlhc"
mkdir -p "$D" || dung "không tạo được $D"

echo; echo "===== 1. Sao lưu"
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_301.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_301.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_301.dump"; sha256sum "$D/truoc_301.dump"
rm -rf "$D/functions_truoc"
for h in "${HAM[@]}"; do mkdir -p "$D/functions_truoc/$(dirname "$h")"; cp -a "$FN/$h" "$D/functions_truoc/$h" || dung "sao lưu $h lỗi"; done
echo "functions: $(find "$D/functions_truoc" -type f | wc -l) tệp đã sao lưu"
L0=$(lich); echo "lịch trực trước: $L0"

echo; echo "===== 2. Chạy thử (ROLLBACK)"
{ echo 'begin;'; for f in "${TEP[@]}"; do echo "\\echo -- $f"; cat "$S/3.0.1_$f.sql"; echo; done
  echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"

echo; echo "===== 3. Chạy thật"
chay() { echo "--- $1 ($(date '+%H:%M:%S'))"; "${PSQL[@]}" -1 -f - < "$S/3.0.1_$1.sql" 2>&1 | loc; return "${PIPESTATUS[0]}"; }
chay ten_benh_vien || dung "ten_benh_vien lỗi (giao dịch đã lùi, CSDL như cũ)"
chay abc_chuyen_can || dung "abc_chuyen_can lỗi (ten_benh_vien đã chạy)"

echo; echo "===== 4. Chức năng nền"
for h in "${HAM[@]}"; do
  n=$(grep -c "$CU" "$FN/$h"); sed -i "s/$CU/$MOI/g" "$FN/$h" || dung "sửa $h lỗi"
  echo "$h: thay $n dòng, còn $(grep -c "$CU" "$FN/$h") dòng chữ cũ; khác bản trong mã: $(diff -q "$FN/$h" "supabase/functions/$h" >/dev/null && echo không || echo có)"; done
( cd /srv/qlhc && docker compose restart functions ) || dung "khởi động lại functions lỗi"
sleep 8; ( cd /srv/qlhc && docker compose ps functions )

echo; echo "===== 5. Kiểm sau"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] && echo "lịch trực không đổi" || echo "CẢNH BÁO: lịch trực khác trước"
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút."

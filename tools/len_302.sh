#!/usr/bin/env bash
# 3.0.2: LÊN THẬT trên máy chủ (theo tools/len_302.sh, bỏ phần chức năng nền). Chạy ở thư mục gốc mã nguồn đúng commit:
#   bash tools/len_302.sh > /srv/qlhc/chuyen/302/len_302.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 3.0.2):
#   0. Kiểm: 3.0.1 đã lên, 3.0.2 chưa lên (có sao_luu_301b, không có sao_luu_302), tệp đủ.
#   1. Sao lưu toàn CSDL vào /srv/qlhc/chuyen/302/.
#   2. Chạy thử tệp SQL + kiem_thu trong một giao dịch rồi ROLLBACK.
#   3. Chạy thật từng tệp (psql -1). Lỗi thì dừng; quay lại bằng tools/ve_302.sh.
#   4. Kiểm sau: kiem_thu, ra_quyen (0 dòng), đối chiếu bảng công với lịch trực tháng 12 và tháng 1, lịch trực không đổi.
# Đẩy app (main) do thread làm sau khi bước 5 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D302:-/srv/qlhc/chuyen/302}
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
TEP=(ngay_le_trung)
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: bash tools/ve_302.sh (xem đầu tệp)"; exit 1; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
echo "===== 3.0.2 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || echo '?')"

echo; echo "===== 0. Kiểm trước"
for f in "${TEP[@]}"; do [ -f "$S/3.0.2_$f.sql" ] || dung "thiếu $S/3.0.2_$f.sql"; done
da=$(echo "select to_regclass('public.sao_luu_301b') is not null, to_regclass('public.sao_luu_302') is not null;" | "${PSQL[@]}" -At -F' ') || dung "không vào được CSDL"
[ "$da" = "t f" ] || dung "trạng thái CSDL không đúng (3.0.1 đã lên / 3.0.2 đã lên): $da"
mkdir -p "$D" || dung "không tạo được $D"

echo; echo "===== 1. Sao lưu"
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_302.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_302.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_302.dump"; sha256sum "$D/truoc_302.dump"
L0=$(lich); echo "lịch trực trước: $L0"

echo; echo "===== 2. Chạy thử (ROLLBACK)"
{ echo 'begin;'; for f in "${TEP[@]}"; do echo "\\echo -- $f"; cat "$S/3.0.2_$f.sql"; echo; done
  echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"

echo; echo "===== 3. Chạy thật"
chay() { echo "--- $1 ($(date '+%H:%M:%S'))"; "${PSQL[@]}" -1 -f - < "$S/3.0.2_$1.sql" 2>&1 | loc; return "${PIPESTATUS[0]}"; }
chay ngay_le_trung || dung "ngay_le_trung lỗi (giao dịch đã lùi, CSDL như cũ)"

echo; echo "===== 4. Kiểm sau"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] && echo "lịch trực không đổi" || echo "CẢNH BÁO: lịch trực khác trước"
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút."

#!/usr/bin/env bash
# 1.0.1: LÊN THẬT trên máy chủ (theo tools/len_311.sh). Chạy ở thư mục gốc mã nguồn đúng commit:
#   bash tools/len_101.sh > /srv/qlhc/chuyen/101/len_101.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 1.0.1):
#   0. Kiểm: 1.0.0 đã lên, 1.0.1 chưa lên (có sao_luu_100_vt, không có sao_luu_101_gio), tệp đủ.
#   1. Sao lưu toàn CSDL vào /srv/qlhc/chuyen/101/.
#   2. Chạy thử tệp SQL + kiem_thu trong một giao dịch rồi ROLLBACK.
#   3. Chạy thật (psql -1). Lỗi thì dừng; quay lại bằng tools/ve_101.sh.
#   4. Kiểm sau: kiem_thu, ra_quyen (0 dòng), đối chiếu bảng công với lịch trực tháng 12 và tháng 1, lịch trực không đổi.
# Đẩy app (main) do thread làm sau khi bước 4 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D101:-/srv/qlhc/chuyen/101}
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
TEP=(so_gio_toi_thieu)
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: bash tools/ve_101.sh (xem đầu tệp)"; exit 1; }
hong() { echo "select x.t_ten from public.kiem_thu() x where not x.t_dat order by 1;" | "${PSQL[@]}" -At; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
echo "===== 1.0.1 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || echo '?')"

echo; echo "===== 0. Kiểm trước"
for f in "${TEP[@]}"; do [ -f "$S/1.0.1_$f.sql" ] || dung "thiếu $S/1.0.1_$f.sql"; done
da=$(echo "select to_regclass('public.sao_luu_100_vt') is not null, to_regclass('public.sao_luu_101_gio') is not null;" | "${PSQL[@]}" -At -F' ') || dung "không vào được CSDL"
[ "$da" = "t f" ] || dung "trạng thái CSDL không đúng (1.0.0 đã lên / 1.0.1 đã lên): $da"
mkdir -p "$D" || dung "không tạo được $D"

echo; echo "===== 1. Sao lưu"
${DUMP_LENH:-docker exec qlhc-db-1 pg_dump -U postgres -d postgres} -Fc > "$D/truoc_101.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_101.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_101.dump"; sha256sum "$D/truoc_101.dump"
L0=$(lich); echo "lịch trực trước: $L0"
H0=$(hong); echo "kiem_thu chưa đạt trước: $(echo "$H0" | grep -c . ) ca"; echo "$H0"

echo; echo "===== 2. Chạy thử (ROLLBACK)"
{ echo 'begin;'; for f in "${TEP[@]}"; do echo "\\echo -- $f"; cat "$S/1.0.1_$f.sql"; echo; done
  echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"

echo; echo "===== 3. Chạy thật"
chay() { echo "--- $1 ($(date '+%H:%M:%S'))"; "${PSQL[@]}" -1 -f - < "$S/1.0.1_$1.sql" 2>&1 | loc; return "${PIPESTATUS[0]}"; }
chay so_gio_toi_thieu || dung "so_gio_toi_thieu lỗi (giao dịch đã lùi, CSDL như cũ)"

echo; echo "===== 4. Kiểm sau"
H1=$(hong); moi=$(comm -13 <(echo "$H0") <(echo "$H1") | grep .)
echo "kiem_thu chưa đạt sau: $(echo "$H1" | grep -c .) ca (trước $(echo "$H0" | grep -c .))"
[ -z "$moi" ] || { echo "ca mới hỏng:"; echo "$moi"; echo "TỰ QUAY LẠI"; bash tools/ve_101.sh; dung "kiem_thu có ca mới hỏng, đã quay lại"; }
rq=$("${PSQL[@]}" -At < tools/ra_quyen.sql | grep -c .)
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
[ "$rq" = 0 ] || { echo "TỰ QUAY LẠI"; bash tools/ve_101.sh; dung "ra_quyen có $rq dòng, đã quay lại"; }
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] && echo "lịch trực không đổi" || echo "CẢNH BÁO: lịch trực khác trước"
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn đẩy app (main) và canh loi_app 10 phút."

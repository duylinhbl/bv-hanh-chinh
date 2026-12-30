#!/usr/bin/env bash
# 3.0.0: LÊN THẬT trên máy chủ (anh Linh đồng ý 30/12: "rồi lên đi"; gom một bản). Chạy ở thư mục gốc mã nguồn đúng commit đã chạy thử:
#   bash tools/len_300.sh > /srv/qlhc/chuyen/300/len_300.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 3.0.0):
#   0. Kiểm: chưa lên lần nào (không có sao_luu_300), tệp đủ.
#   1. Sao lưu toàn CSDL (pg_dump dạng custom) + thư mục functions vào /srv/qlhc/chuyen/300/.
#   2. Chạy thử cả 7 tệp + kiem_thu trong một giao dịch rồi ROLLBACK (lần chót, ngay trước khi chạy thật).
#   3. Chạy thật từng tệp, mỗi tệp một giao dịch (psql -1). Xuất 63 bảng bỏ SAU tệp quyền, TRƯỚC dọn bảng.
#      Tệp nào lỗi thì dừng ngay; các tệp đã chạy giữ nguyên, quay lại bằng tools/ve_300.sh.
#   4. Chép 5 chức năng nền, khởi động lại functions.
#   5. Kiểm sau: kiem_thu, ra_quyen (0 dòng), đối chiếu bảng công với lịch trực tháng 12 và tháng 1.
# Đẩy app (main) do thread làm sau khi bước 5 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D300:-/srv/qlhc/chuyen/300}
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
FN=${FN_DIR:-/srv/qlhc/volumes/functions}
TEP=(quyen_mot_nguon khoa_khach don_bang cham_cong don_nghi_bgd doi_nhan_su dashboard)
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: bash tools/ve_300.sh (xem đầu tệp)"; exit 1; }
echo "===== 3.0.0 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || echo '?')"

echo; echo "===== 0. Kiểm trước"
for f in "${TEP[@]}" hoan_tac; do [ -f "$S/3.0.0_$f.sql" ] || dung "thiếu $S/3.0.0_$f.sql"; done
da=$(echo "select to_regclass('public.sao_luu_300') is not null;" | "${PSQL[@]}" -At) || dung "không vào được CSDL"
[ "$da" = "f" ] || dung "3.0.0 đã lên rồi (có bảng sao_luu_300)"
[ -d "$FN" ] || dung "không thấy thư mục functions $FN"
( cd /srv/qlhc && docker compose ps --services ) | grep -qx functions || dung "không thấy dịch vụ functions trong /srv/qlhc"
mkdir -p "$D" || dung "không tạo được $D"

echo; echo "===== 1. Sao lưu"
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_300.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_300.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_300.dump"; sha256sum "$D/truoc_300.dump"
rm -rf "$D/functions_truoc"; cp -a "$FN" "$D/functions_truoc" || dung "sao lưu functions lỗi"
echo "functions: $(find "$D/functions_truoc" -type f | wc -l) tệp đã sao lưu"
echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}"

echo; echo "===== 2. Chạy thử lần chót (ROLLBACK)"
{ echo 'begin;'; for f in "${TEP[@]}"; do echo "\\echo -- $f"; cat "$S/3.0.0_$f.sql"; echo; done
  echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử lần chót có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử lần chót không tới ROLLBACK"

echo; echo "===== 3. Chạy thật"
chay() { echo "--- $1 ($(date '+%H:%M:%S'))"; "${PSQL[@]}" -1 -f - < "$S/3.0.0_$1.sql" 2>&1 | loc; return "${PIPESTATUS[0]}"; }
chay quyen_mot_nguon || dung "quyen_mot_nguon lỗi (giao dịch đã lùi, CSDL như cũ)"
chay khoa_khach || dung "khoa_khach lỗi"
echo "--- xuất 63 bảng bỏ ($(date '+%H:%M:%S'))"
docker exec -i qlhc-db-1 bash -s < tools/xuat_bang_bo.sh > "$D/bang_bo_3012.sql" || dung "xuất bảng bỏ lỗi (chưa xoá bảng nào)"
[ "$(grep -c '^CREATE TABLE' "$D/bang_bo_3012.sql")" -eq 63 ] || dung "tệp xuất không đủ 63 bảng (chưa xoá bảng nào)"
ls -l "$D/bang_bo_3012.sql"
for f in don_bang cham_cong don_nghi_bgd doi_nhan_su dashboard; do chay "$f" || dung "$f lỗi (các tệp trước đã chạy)"; done
echo "select jobname, schedule from cron.job where jobname = 'doi-nhan-su-hen';" | "${PSQL[@]}"

echo; echo "===== 4. Chức năng nền"
for f in _shared/quyen.ts bao-cao-tuan/index.ts quan-tri-nd/index.ts sao-luu-drive/index.ts thuoc-dong-bo/index.ts; do
  mkdir -p "$FN/$(dirname "$f")"; cp "supabase/functions/$f" "$FN/$f" || dung "chép $f lỗi"; echo "đã chép $f"; done
( cd /srv/qlhc && docker compose restart functions ) || dung "khởi động lại functions lỗi"
sleep 8; ( cd /srv/qlhc && docker compose ps functions )

echo; echo "===== 5. Kiểm sau"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}"
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút."

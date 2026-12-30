#!/usr/bin/env bash
# 3.0.0: QUAY LẠI bản 2.23.3 trên máy chủ. Chạy ở thư mục gốc mã nguồn 3.0.0:
#   bash tools/ve_300.sh > /srv/qlhc/chuyen/300/ve_300.txt 2>&1
# Chỉ dùng TRƯỚC 01/01/2027 00:05 (việc đổi nhân sự chưa chạy; sau đó xem HOÀN TÁC trong 3.0.0_doi_nhan_su.sql).
# Tự nhận tệp nào đã chạy (theo dấu nó để lại), lấy đúng khối của tệp đó trong 3.0.0_hoan_tac.sql, chạy ngược thứ tự trong một giao dịch;
# nếu dọn bảng đã chạy thì nạp lại 63 bảng từ /srv/qlhc/chuyen/300/bang_bo_3012.sql; chép lại functions cũ.
# App: đưa main về 2.23.3 (a5204ed) — thread làm.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D300:-/srv/qlhc/chuyen/300}
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
FN=${FN_DIR:-/srv/qlhc/volumes/functions}
hoi() { echo "$1" | "${PSQL[@]}" -At; }
khoi() { awk -v t="-- ===== 3.0.0_$1.sql" 'index($0, t) == 1 {f=1; next} /^-- ===== 3\.0\.0_/ {f=0} f' supabase/sql/3.0.0_hoan_tac.sql; }
echo "===== 3.0.0 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
declare -A DA
DA[dashboard]=$(hoi "select to_regprocedure('public.quan_tri_mo()') is not null;")
DA[doi_nhan_su]=$(hoi "select to_regclass('public.nhan_su_hen') is not null;")
DA[don_nghi_bgd]=$(hoi "select to_regclass('public.sao_luu_nghi_300') is not null;")
DA[cham_cong]=$(hoi "select to_regclass('public.sao_luu_cc_300') is not null;")
DA[khoa_khach]=$(hoi "select to_regclass('public.sao_luu_300') is not null and exists (select 1 from public.sao_luu_300 where loai = 'khach');" 2>/dev/null || echo f)
DA[quyen_mot_nguon]=$(hoi "select to_regclass('public.sao_luu_300') is not null;")
bo_bang=$(hoi "select to_regclass('public.sao_luu_quyen_cu_260') is null and to_regclass('public.loai_cong_viec') is null;")
for k in dashboard doi_nhan_su don_nghi_bgd cham_cong khoa_khach quyen_mot_nguon; do echo "$k đã chạy: ${DA[$k]}"; done; echo "dọn bảng đã chạy: $bo_bang"
if [ "${DA[doi_nhan_su]}" = t ] && [ "$(hoi "select count(*) from public.nhan_su_hen where da_chay_luc is not null;" 2>/dev/null || echo 0)" != 0 ]; then
  echo "DỪNG: việc đổi nhân sự đã chạy, không hoàn tác tự động (xem 3.0.0_doi_nhan_su.sql)"; exit 1; fi
{ echo 'set constraints all immediate;'
  for k in dashboard doi_nhan_su don_nghi_bgd cham_cong khoa_khach quyen_mot_nguon; do [ "${DA[$k]}" = t ] && { echo "\\echo -- hoàn tác $k"; khoi "$k"; echo; }; done
} > /tmp/ve_300.sql
"${PSQL[@]}" -1 -f - < /tmp/ve_300.sql 2>&1 | grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|NOTIFY\)'
[ "${PIPESTATUS[0]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi, CSDL như trước lúc chạy tệp này)"; exit 1; }
if [ "$bo_bang" = t ]; then
  [ -s "$D/bang_bo_3012.sql" ] || { echo "DỪNG: thiếu $D/bang_bo_3012.sql"; exit 1; }
  "${PSQL[@]}" -1 -f - < "$D/bang_bo_3012.sql" > "$D/ve_nap_bang.txt" 2>&1 || { echo "DỪNG: nạp lại 63 bảng lỗi, xem $D/ve_nap_bang.txt"; exit 1; }
  echo "đã nạp lại $(grep -c '^CREATE TABLE' "$D/bang_bo_3012.sql") bảng"
fi
if [ -d "$D/functions_truoc" ]; then cp -a "$D/functions_truoc/." "$FN/" && rm -f "$FN/_shared/quyen.ts" && ( cd /srv/qlhc && docker compose restart functions ) && echo "functions đã về bản cũ"; fi
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ. Còn: đưa main về a5204ed."

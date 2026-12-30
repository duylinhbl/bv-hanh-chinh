#!/usr/bin/env bash
# 3.0.1: QUAY LẠI bản 3.0.0 trên máy chủ. Chạy ở thư mục gốc mã nguồn 3.0.1:
#   bash tools/ve_301.sh > /srv/qlhc/chuyen/301/ve_301.txt 2>&1
# Tự nhận tệp nào đã chạy, chạy HOÀN TÁC cuối tệp đó (ngược thứ tự) trong một giao dịch; chép lại 3 chức năng nền cũ.
# App: đưa main về 3.0.0 (2b970ca) — thread làm.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D301:-/srv/qlhc/chuyen/301}
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
FN=${FN_DIR:-/srv/qlhc/volumes/functions}
hoi() { echo "$1" | "${PSQL[@]}" -At; }
ht() { sed -n '/^-- ===== HOÀN TÁC/,$p' "supabase/sql/3.0.1_$1.sql" | tail -n +2 | sed 's/^-- //'; }
echo "===== 3.0.1 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
A=$(hoi "select to_regclass('public.sao_luu_301b') is not null;"); B=$(hoi "select to_regclass('public.sao_luu_301') is not null;")
echo "abc_chuyen_can đã chạy: $A"; echo "ten_benh_vien đã chạy: $B"
{ [ "$A" = t ] && { echo '\echo -- hoàn tác abc_chuyen_can'; ht abc_chuyen_can; }
  [ "$B" = t ] && { echo '\echo -- hoàn tác ten_benh_vien'; ht ten_benh_vien; }; } > /tmp/ve_301.sql
if [ -s /tmp/ve_301.sql ]; then
  "${PSQL[@]}" -1 -f - < /tmp/ve_301.sql 2>&1 | grep -v '^\(CREATE\|ALTER\|DROP\|UPDATE\|DO\|COMMENT\)'
  [ "${PIPESTATUS[0]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi, CSDL như trước lúc chạy tệp này)"; exit 1; }
fi
if [ -d "$D/functions_truoc" ]; then cp -a "$D/functions_truoc/." "$FN/" && ( cd /srv/qlhc && docker compose restart functions ) && echo "functions đã về bản cũ"; fi
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ. Còn: đưa main về 2b970ca."

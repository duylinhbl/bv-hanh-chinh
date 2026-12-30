#!/usr/bin/env bash
# 3.1.0: QUAY LẠI bản 3.0.2 trên máy chủ. Chạy bằng sudo ở thư mục gốc mã nguồn 3.1.0:
#   sudo bash tools/ve_310.sh > /srv/qlhc/chuyen/310/ve_310.txt 2>&1
# Dừng lịch lấy văn bản, chạy HOÀN TÁC cuối 3.1.0_van_ban_den_vao_so.sql nếu tệp đã chạy, trả công cụ iOffice cũ, bật lại lịch.
# App: đưa main về 3.0.2 (5afb4c9) — thread làm.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D310:-/srv/qlhc/chuyen/310}
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 3.1.0 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
[ "$(id -u)" = 0 ] || { echo "DỪNG: cần sudo"; exit 1; }
systemctl stop qlhc-ioffice.timer && echo "đã dừng lịch lấy văn bản"
while systemctl is-active --quiet qlhc-ioffice.service; do sleep 5; done
da=$(echo "select to_regclass('public.sao_luu_ham_310_vbd') is not null;" | "${PSQL[@]}" -At); echo "3.1.0 đã chạy: $da"
if [ "$da" = t ]; then
  sed -n '/^-- HOÀN TÁC (chạy tay/,$p' supabase/sql/3.1.0_van_ban_den_vao_so.sql | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\|UPDATE\|DELETE\|ALTER\|REVOKE\|GRANT\|NOTIFY\|BEGIN\|COMMIT\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi). Lịch lấy văn bản vẫn đang dừng."; exit 1; }
fi
if [ -d "$D/ioffice_cu" ]; then
  for f in "$D"/ioffice_cu/*.py; do install -m 700 -o root -g root "$f" /srv/qlhc/ioffice/; done && echo "đã trả công cụ iOffice cũ"
fi
systemctl start qlhc-ioffice.timer && echo "đã bật lại lịch lấy văn bản"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ. Còn: đưa main về 5afb4c9."

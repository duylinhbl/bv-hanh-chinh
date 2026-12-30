#!/usr/bin/env bash
# 3.0.2: QUAY LẠI bản 3.0.1 trên máy chủ. Chạy ở thư mục gốc mã nguồn 3.0.2:
#   bash tools/ve_302.sh > /srv/qlhc/chuyen/302/ve_302.txt 2>&1
# Chạy HOÀN TÁC cuối 3.0.2_ngay_le_trung.sql nếu tệp đã chạy. App: đưa main về 3.0.1 (acfedef) — thread làm.
set -uo pipefail
cd "$(dirname "$0")/.."
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 3.0.2 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
da=$(echo "select to_regclass('public.sao_luu_302') is not null;" | "${PSQL[@]}" -At); echo "ngay_le_trung đã chạy: $da"
if [ "$da" = t ]; then
  sed -n '/^-- ===== HOÀN TÁC/,$p' supabase/sql/3.0.2_ngay_le_trung.sql | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi)"; exit 1; }
fi
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ. Còn: đưa main về acfedef."

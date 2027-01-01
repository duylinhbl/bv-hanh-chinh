#!/usr/bin/env bash
# 1.0.0: QUAY LẠI bản 3.1.1 trên máy chủ. Chạy ở thư mục gốc mã nguồn 1.0.0:
#   bash tools/ve_100.sh > /srv/qlhc/chuyen/100/ve_100.txt 2>&1
# Chạy HOÀN TÁC cuối từng tệp đã chạy, theo thứ tự ngược: vật tư theo tháng → đơn nghỉ theo tháng → đơn nghỉ phạm vi.
# Kỳ vật tư do lịch tự tạo (nếu có) vẫn giữ. App: đưa main về 0bb787a (3.1.0) — thread làm.
set -uo pipefail
cd "$(dirname "$0")/.."
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 1.0.0 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
ve() { local da; da=$(echo "select to_regclass('public.$2') is not null;" | "${PSQL[@]}" -At); echo "--- $1 đã chạy: $da"
  [ "$da" = t ] || return 0
  sed -n '/^-- ===== HOÀN TÁC/,$p' "$S/1.0.0_$1.sql" | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\|UPDATE\|DELETE\|ALTER\|REVOKE\|GRANT\|NOTIFY\|BEGIN\|COMMIT\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] || { echo "DỪNG: hoàn tác $1 lỗi (giao dịch đã lùi)"; exit 1; }; }
ve vat_tu_theo_thang sao_luu_100_vt
ve don_nghi_theo_thang sao_luu_100_dnt
ve don_nghi_pham_vi sao_luu_100_dn
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ. Còn: đưa main về 0bb787a."

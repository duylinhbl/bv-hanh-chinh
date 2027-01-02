#!/usr/bin/env bash
# 1.0.1: QUAY LẠI hàm bang_cong_ghi như trước (chặn ≤ 0 giờ). Chạy ở thư mục gốc mã nguồn 1.0.1:
#   bash tools/ve_101.sh > /srv/qlhc/chuyen/101/ve_101.txt 2>&1
# Chạy HOÀN TÁC cuối 1.0.1_so_gio_toi_thieu.sql. App quay lại: main → b45bb07 (thread làm).
set -uo pipefail
cd "$(dirname "$0")/.."
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 1.0.1 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
da=$(echo "select to_regclass('public.sao_luu_101_gio') is not null;" | "${PSQL[@]}" -At); echo "so_gio_toi_thieu đã chạy: $da"
if [ "$da" = t ]; then
  sed -n '/^-- ===== HOÀN TÁC/,$p' supabase/sql/1.0.1_so_gio_toi_thieu.sql | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi)"; exit 1; }
fi
echo "select pg_get_functiondef('public.bang_cong_ghi(uuid,jsonb)'::regprocedure) like '%v_g <= 0 or v_g > 24%' as da_ve_cu;" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ."

#!/usr/bin/env bash
# 3.1.1: QUAY LẠI số người ĐD Cấp cứu, Phát thuốc như trước. Chạy ở thư mục gốc mã nguồn 3.1.1:
#   bash tools/ve_311.sh > /srv/qlhc/chuyen/311/ve_311.txt 2>&1
# Chạy HOÀN TÁC cuối 3.1.1_them_o_truc.sql; dừng nếu ô mới đã có người. Không có phần app.
set -uo pipefail
cd "$(dirname "$0")/.."
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 3.1.1 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
da=$(echo "select to_regclass('public.sao_luu_311') is not null;" | "${PSQL[@]}" -At); echo "them_o_truc đã chạy: $da"
if [ "$da" = t ]; then
  sed -n '/^-- ===== HOÀN TÁC/,$p' supabase/sql/3.1.1_them_o_truc.sql | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi)"; exit 1; }
fi
echo "select id, ten, so_nguoi from public.vi_tri_truc where ma in ('dd_cap_cuu', 'phat_thuoc');" | "${PSQL[@]}"
echo "===== XONG quay lại máy chủ."

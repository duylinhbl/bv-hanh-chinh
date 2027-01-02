#!/usr/bin/env bash
# 1.1.0: QUAY LẠI bản 1.0.0 trên máy chủ. Chạy ở thư mục gốc mã nguồn 1.1.0:
#   bash tools/ve_110.sh > /srv/qlhc/chuyen/110/ve_110.txt 2>&1
# Chạy HOÀN TÁC cuối tệp 1.1.0_bao_cao_thang.sql, chép lại functions cũ (bao-cao-tuan, bỏ bao-cao-thang), khởi động lại functions.
# App: đưa main về 00f0409 (1.0.2) — thread làm.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D110:-/srv/qlhc/chuyen/110}
S=supabase/sql/1.1.0_bao_cao_thang.sql
FN=${FN_DIR:-/srv/qlhc/volumes/functions}
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 1.1.0 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
da=$(echo "select to_regclass('public.bc_thang_log') is not null;" | "${PSQL[@]}" -At); echo "--- 1.1.0 đã chạy: $da"
if [ "$da" = t ]; then
  sed -n '/^-- ===== HOÀN TÁC/,$p' "$S" | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\|SELECT\|BEGIN\|COMMIT\|CREATE\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] || { echo "DỪNG: hoàn tác lỗi (giao dịch đã lùi)"; exit 1; }
fi
[ -d "$D/functions_truoc" ] || { echo "DỪNG: không thấy $D/functions_truoc"; exit 1; }
cp "$D/functions_truoc/bao-cao-tuan/lib.ts" "$FN/bao-cao-tuan/lib.ts" && echo "đã chép lại bao-cao-tuan/lib.ts"
rm -f "$FN/_shared/dong_bao_cao.mjs"; rm -rf "${FN:?}/bao-cao-thang"; echo "đã bỏ bao-cao-thang, _shared/dong_bao_cao.mjs"
( cd /srv/qlhc && docker compose restart functions )
echo "select jobname from cron.job where jobname like 'bao-cao-%';" | "${PSQL[@]}"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
[ -f /srv/nen/caddy/app/web/truoc ] && [ "$(readlink /srv/nen/caddy/app/web/hien)" = "$(cat .commit 2>/dev/null)" ] && WEB=/srv/nen/caddy/app/web bash tools/ve_web.sh
echo "===== XONG quay lại máy chủ. Còn: đưa main về 00f0409 (1.0.2)."

#!/usr/bin/env bash
# 1.0.2: QUAY LẠI trên máy chủ. Chạy ở thư mục gốc mã nguồn 1.0.2: sudo bash tools/ve_102.sh
# Phần nào đã làm thì trả lại phần đó: luật quyền + lịch tác vụ (HOÀN TÁC cuối 1.0.2_rls_nhanh.sql), kiểm sức khỏe PostgREST,
# cấu hình Caddy giao diện. App (main) về c9236e4 do thread làm. Tệp web để nguyên (không ai mở được khi đã bỏ cấu hình).
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D102:-/srv/qlhc/chuyen/102}; Q=/srv/qlhc; CA=/srv/nen/caddy
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
echo "===== 1.0.2 QUAY LẠI lúc $(date '+%d/%m/%Y %H:%M:%S')"
if [ "$(echo "select to_regclass('public.sao_luu_102_pol') is not null;" | "${PSQL[@]}" -At)" = t ]; then
  sed -n '/^-- ===== HOÀN TÁC/,$p' supabase/sql/1.0.2_rls_nhanh.sql | tail -n +2 | sed 's/^-- //' | "${PSQL[@]}" -1 -f - 2>&1 | grep -v '^\(DO\|DROP\|SET\)'
  [ "${PIPESTATUS[3]}" -eq 0 ] && echo "CSDL: đã trả luật quyền và lịch tác vụ" || echo "LỖI: hoàn tác CSDL (giao dịch đã lùi)"
else echo "CSDL: 1.0.2 chưa chạy, bỏ qua"; fi
if [ -f "$D/override_truoc.yml" ] && ! cmp -s "$D/override_truoc.yml" $Q/docker-compose.override.yml; then
  cp -a "$D/override_truoc.yml" $Q/docker-compose.override.yml && (cd $Q && docker compose up -d --no-deps rest) 2>&1 | tail -2; echo "PostgREST: đã trả cấu hình cũ"; fi
if [ -f $CA/app/01-qlhc-web.caddy ] || [ -f $CA/app/qlhc-web.caddy ]; then
  rm -f $CA/app/01-qlhc-web.caddy $CA/app/qlhc-web.caddy
  docker exec nen-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1 | tail -1; echo "Caddy: đã bỏ cấu hình giao diện"; fi
echo "===== XONG quay lại máy chủ. Còn: main về c9236e4; nếu DNS đã đổi thì trả bản ghi hanhchinh về CNAME duylinhbl.github.io."

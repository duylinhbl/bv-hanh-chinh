#!/usr/bin/env bash
# 1.0.0: CHỈ ĐỌC. Tìm vì sao tự kiểm đơn nghỉ báo "anh Linh thấy sai phạm vi" (mọi thứ chạy trong giao dịch rồi ROLLBACK).
#   bash tools/ra_100.sh > /srv/qlhc/chuyen/100/ra_100.txt 2>&1
set -uo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d)
sed '/^-- ===== Phần 4/,$d' supabase/sql/1.0.0_don_nghi_pham_vi.sql > "$T/phan123.sql"
docker cp "$T/phan123.sql" qlhc-db-1:/tmp/ra100_phan123.sql
docker exec -i qlhc-db-1 psql -U postgres -d postgres -X -P pager=off -v phan123=/tmp/ra100_phan123.sql < tools/ra_100_don_nghi.sql 2>&1 \
  | grep -v '^\(CREATE\|ALTER\|INSERT\|DO\|SET\|GRANT\|REVOKE\)'
docker exec qlhc-db-1 rm -f /tmp/ra100_phan123.sql; rm -rf "$T"

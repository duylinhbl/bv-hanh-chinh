#!/bin/bash
# Dựng CSDL thử cho bộ QA: nền Supabase (nen_supabase.sql) + cấu trúc app (tệp pg_dump --schema-only, KHÔNG dữ liệu) + dữ liệu giả (du_lieu_gia.sql).
# Dùng: tests/qa/sql/dung_csdl_thu.sh <tệp cấu trúc .sql> ; biến PSQL (mặc định psql) trỏ tới CSDL thử TRỐNG. Không chạy với máy chủ thật.
set -euo pipefail
cd "$(dirname "$0")"
CT="${1:?Thiếu tệp cấu trúc}"; PSQL="${PSQL:-psql}"
$PSQL -qX -v ON_ERROR_STOP=1 -c "select 1 from pg_namespace where nspname = 'public'" >/dev/null
if $PSQL -qXtA -c "select count(*) from pg_tables where schemaname = 'public'" | grep -qv '^0$'; then echo "CSDL không trống: dừng (chỉ dựng trên CSDL thử trống)"; exit 1; fi
$PSQL -qX -v ON_ERROR_STOP=1 -f nen_supabase.sql
# Cấu trúc bản PostgreSQL 17 (Supabase) nạp vào PostgreSQL 16: lọc phần nền Supabase và cú pháp PG17 (loc_cau_truc.py).
python3 -I loc_cau_truc.py < "$CT" | $PSQL -qX -v ON_ERROR_STOP=1 >/dev/null
$PSQL -qX -v ON_ERROR_STOP=1 -f du_lieu_gia.sql
echo "ĐẠT: dựng CSDL thử"

#!/bin/bash
# Dựng CSDL thử cho bộ QA: nền Supabase (nen_supabase.sql) + cấu trúc app (tệp pg_dump --schema-only, KHÔNG dữ liệu) + dữ liệu giả (du_lieu_gia.sql).
# Dùng: tests/qa/sql/dung_csdl_thu.sh <tệp cấu trúc .sql> [tệp nâng cấp của bản sắp lên…] ; biến PSQL (mặc định psql) trỏ tới CSDL thử TRỐNG. Không chạy với máy chủ thật.
set -euo pipefail
CT="$(realpath "${1:?Thiếu tệp cấu trúc}")"; shift; NANG=(); for f in "$@"; do NANG+=("$(realpath "$f")"); done; PSQL="${PSQL:-psql}"
cd "$(dirname "$0")"
$PSQL -qX -v ON_ERROR_STOP=1 -c "select 1 from pg_namespace where nspname = 'public'" >/dev/null
if $PSQL -qXtA -c "select count(*) from pg_tables where schemaname = 'public'" | grep -qv '^0$'; then echo "CSDL không trống: dừng (chỉ dựng trên CSDL thử trống)"; exit 1; fi
$PSQL -qX -v ON_ERROR_STOP=1 -f nen_supabase.sql
# Cấu trúc bản PostgreSQL 17 (Supabase) nạp vào PostgreSQL 16: lọc phần nền Supabase và cú pháp PG17 (loc_cau_truc.py).
python3 -I loc_cau_truc.py < "$CT" | $PSQL -qX -v ON_ERROR_STOP=1 >/dev/null
# Tệp nâng cấp của bản sắp lên (supabase/sql/<bản>_*.sql), mỗi tệp một giao dịch như khi lên máy chủ.
for f in "${NANG[@]}"; do $PSQL -qX -1 -v ON_ERROR_STOP=1 -f "$f" >/dev/null; echo "đã chạy $(basename "$f")"; done
$PSQL -qX -v ON_ERROR_STOP=1 -f du_lieu_gia.sql
echo "ĐẠT: dựng CSDL thử"

"""Lọc tệp cấu trúc (pg_dump --schema-only của Supabase, PostgreSQL 17) để nạp vào CSDL thử PostgreSQL 16.
Chỉ bỏ phần của nền Supabase (extension, trigger sự kiện, quyền trên hàm của extension) và cú pháp PG17; không đụng bảng, hàm, RLS của app.
Dùng: python3 -I loc_cau_truc.py < cau-truc.sql > da-loc.sql"""
import re, sys

BO_EXT = re.compile(r'^(CREATE EXTENSION|COMMENT ON EXTENSION) (IF NOT EXISTS )?"?(pg_cron|pg_net|pg_stat_statements|supabase_vault)\b')
BO_QUYEN = re.compile(r'^(GRANT|REVOKE) .* ON (FUNCTION|TABLE) extensions\.(pg_stat_statements|grant_pg|set_graphql|pgrst)')
ra, khoi_su_kien = [], False
for dong in sys.stdin:
    if dong.startswith('-- Name: ') and '; Type: EVENT TRIGGER;' in dong:
        khoi_su_kien = True            # trigger sự kiện của Supabase: bỏ tới khối kế tiếp
    elif dong.startswith('-- Name: '):
        khoi_su_kien = False
    if khoi_su_kien or re.match(r'^\\(un)?restrict ', dong) or dong.startswith('SET transaction_timeout') or BO_EXT.match(dong) or BO_QUYEN.match(dong):
        continue
    if dong.startswith('GRANT '):
        dong = dong.replace(',MAINTAIN', '')
        if dong.startswith('GRANT MAINTAIN ON '):
            continue
    ra.append(dong)
sys.stdout.write(''.join(ra))

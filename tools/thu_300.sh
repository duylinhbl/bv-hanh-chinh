#!/usr/bin/env bash
# 3.0.0: CHẠY THỬ trên CSDL thật trước khi lên. Mọi lượt đều ROLLBACK, không để lại gì trong CSDL.
# Chạy trên máy chủ, ở thư mục gốc mã nguồn nhánh ban-3.0.0:
#   bash tools/thu_300.sh > /srv/qlhc/chuyen/300/thu_300.txt 2>&1
# Lượt 1 — hoàn tác: chụp trạng thái → 6 tệp 3.0.0 (trừ dọn bảng) → 3.0.0_hoan_tac.sql → chụp lại, so từng mục (phải "GIỐNG").
# Lượt 2 — chạy đủ 7 tệp theo thứ tự → kiem_thu (mục chưa đạt) → tools/ra_quyen.sql (phải 0 dòng) → đối chiếu bảng công với lịch
#          trực tháng 12 và tháng 1 → tổng công tháng 12 Khoa Nhi, HSCC, Sản, phòng TCHC (so với bảng giấy).
set -uo pipefail
cd "$(dirname "$0")/.."
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
# Bảng tạm của công cụ đối chiếu (và _khoa của 3.0.0_khoa_khach.sql, còn sống tới hết giao dịch chạy thử): xoá trước mỗi lần đối chiếu.
XOA='drop table if exists _th, _khoa, _ngay, _ca, _ca_ngay, _nghi, _mong, _so;'
bo() { sed '/^begin;$/d;/^rollback;$/d;/^\\echo Đã hoàn tác/d' "$1"; }   # bỏ BEGIN/ROLLBACK riêng của công cụ chỉ đọc
chup() { cat <<SQL
insert into _chup select '$1', x.ten, x.ma from (
  select 'quyen từng người' ten, md5(string_agg(n.id::text || q.ma || public.co_quyen_cua(n.id, q.ma)::text, ',' order by n.id, q.ma)) ma
    from public.nguoi_dung n cross join public.dm_quyen q where q.ma <> 'duyet_thong_bao'
  union all select 'định nghĩa hàm', md5(string_agg(pg_get_functiondef(p.oid), E'\n' order by p.oid::regprocedure::text))
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.prokind = 'f'
  union all select 'quyền gọi hàm', md5(string_agg(p.oid::regprocedure::text || ':' || has_function_privilege('anon', p.oid, 'execute')::text
      || has_function_privilege('authenticated', p.oid, 'execute')::text || has_function_privilege('service_role', p.oid, 'execute')::text
      || (p.proacl is null or exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0))::text, ',' order by p.oid::regprocedure::text))
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public'
  union all select 'cột', md5(string_agg(table_name || '.' || column_name || ':' || data_type || ':' || is_nullable, ',' order by table_name, column_name))
    from information_schema.columns where table_schema = 'public' and table_name not like 'sao\_luu\_%'
  union all select 'quy tắc RLS', md5(string_agg(tablename || policyname || regexp_replace(coalesce(qual, '') || '|' || coalesce(with_check, ''),
      'nd_hien_tai\(\) (\w+)\([^)]*\)', 'nd_hien_tai() \1', 'g'), ',' order by tablename, policyname)) from pg_policies
  union all select 'tác vụ định kỳ', md5(string_agg(jobname || schedule || command, ',' order by jobname)) from cron.job
  union all select 'chức danh, quyền mặc định', md5(string_agg(chuc_danh_ma || quyen_ma, ',' order by chuc_danh_ma, quyen_ma)) from public.chuc_danh_quyen
  union all select 'danh mục quyền', md5(string_agg(ma || ten || coalesce(mo_ta, '') || theo_khoa::text, ',' order by ma)) from public.dm_quyen
  union all select 'nguoi_dung_quyen', md5(string_agg(to_jsonb(t)::text, ',' order by t.id)) from public.nguoi_dung_quyen t
  union all select 'nguoi_dung', md5(string_agg(to_jsonb(t)::text, ',' order by t.id)) from public.nguoi_dung t
  union all select 'lịch trực', md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) from public.lich_truc t
  union all select 'ô bảng công', md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) from public.bang_cong_o t
  union all select 'danh mục ký hiệu công', md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) from public.dm_ky_hieu_cong t
  union all select 'danh mục ca công', md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) from public.dm_ca_cong t) x;
SQL
}
echo "===== 3.0.0 chạy thử lúc $(date '+%d/%m/%Y %H:%M') — mã $(cat .commit 2>/dev/null || echo '?')"
echo; echo "===== LƯỢT 1: chạy rồi hoàn tác (không có dọn bảng)"
{ echo 'begin;'; echo 'create temp table _chup(giai text, ten text, ma text);'; chup truoc
  for f in quyen_mot_nguon khoa_khach cham_cong don_nghi_bgd doi_nhan_su dashboard; do echo "\\echo -- $f"; cat $S/3.0.0_$f.sql; echo; done
  echo '\echo -- hoan_tac'; cat $S/3.0.0_hoan_tac.sql; echo; chup sau
  echo "select a.ten as muc, case when a.ma is not distinct from b.ma then 'GIỐNG' else 'KHÁC' end as ket_qua from _chup a join _chup b on b.ten = a.ten and b.giai = 'sau' where a.giai = 'truoc' order by 1;"
  echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'
echo; echo "===== LƯỢT 2: chạy đủ 7 tệp, kiểm, đối chiếu (rồi ROLLBACK)"
{ echo 'begin;'
  for f in quyen_mot_nguon khoa_khach don_bang cham_cong don_nghi_bgd doi_nhan_su dashboard; do echo "\\echo -- $f"; cat $S/3.0.0_$f.sql; echo; done
  echo '\echo ===== kiem_thu: mục chưa đạt'
  echo "select x.t_ten, left(x.t_ct, 200) chi_tiet from public.kiem_thu() x where not x.t_dat;"
  echo '\echo ===== ra_quyen (phải 0 dòng)'; cat tools/ra_quyen.sql; echo
  echo '\echo ===== ĐỐI CHIẾU THÁNG 12'; echo "\\set thang '2026-12-01'"; echo "$XOA"; bo tools/doi_chieu_cong_lich.sql; echo
  echo '\echo ===== ĐỐI CHIẾU THÁNG 1'; echo "\\set thang '2027-01-01'"; echo "$XOA"; bo tools/doi_chieu_cong_lich.sql; echo
  for k in 'KHOA NHI' 'KHOA HSCC' 'KHOA SẢN' 'PHÒNG TCHC'; do
    echo "\\echo ===== TỔNG CÔNG THÁNG 12: $k"; echo "\\set thang '2026-12-01'"; echo "\\set khoa '$k'"; bo tools/tong_cong_thang.sql; echo; done
  echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'
echo; echo "===== HẾT (CSDL không đổi: mọi lượt đã ROLLBACK)"

-- RÀ PHÂN QUYỀN THEO VAI (2.19.0), CHỈ ĐỌC: đóng vai khách (không đăng nhập) và vài người thật để đếm mỗi bảng thấy bao nhiêu dòng.
-- In thêm mã các hàm mà khách gọi được hoặc không thấy kiểm quyền (mã nguồn, không phải dữ liệu). Không in nội dung dòng nào.
-- Chạy: psql -X -v ON_ERROR_STOP=1 [-v bo_ma=1] -f tools/do_quyen_vai.sql  (bo_ma: không in mã hàm)
set default_transaction_read_only = on;
begin read only;
\pset pager off
\pset tuples_only off
\echo ===== A. Cột của view danh_ba (chạy quyền chủ, mọi người đăng nhập đọc được)
select attname as cot from pg_attribute where attrelid = to_regclass('public.danh_ba') and attnum > 0 and not attisdropped order by attnum;
\if :{?bo_ma}
\echo ===== B. (bỏ qua)
\else
\echo ===== B. Mã hàm security definer khách gọi được, hoặc không thấy kiểm quyền
select '----- ' || p.oid::regprocedure || E'\n' || pg_get_functiondef(p.oid) as ma
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prosecdef and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
   and (has_function_privilege('anon', p.oid, 'execute')
        or (has_function_privilege('authenticated', p.oid, 'execute')
            and pg_get_functiondef(p.oid) !~* '(co_quyen|nd_hien_tai|auth\.uid|duoc_xem|la_lanh_dao|quyen_)'))
 order by 1;
\endif
\pset tuples_only on
\echo ===== C. Khách (không đăng nhập): số dòng thấy được ở từng bảng có quyền đọc (CHẶN = bị từ chối)
set local role anon;
do $d$ declare r record; n bigint; ra text := ''; begin
  for r in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace
            where s.nspname = 'public' and c.relkind in ('r', 'v') and c.relname !~ '^sao_luu' and has_table_privilege(current_user, c.oid, 'select') order by 1 loop
    begin execute format('select count(*) from public.%I', r.relname) into n; ra := ra || r.relname || '=' || n || ', ';
    exception when others then ra := ra || r.relname || '=CHẶN, '; end;
  end loop;
  raise notice '%', ra;
end $d$;
reset role;
\echo ===== D1. Người thử
select n.ho_ten || ' | ' || coalesce(n.chuc_danh_ma, '-') || ' | ' || coalesce(k.ten, '-')
  from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
 where n.hoat_dong and n.auth_id is not null and n.id in (
   (select n2.id from nguoi_dung n2 join khoa_phong k2 on k2.id = n2.khoa_phong_id where n2.chuc_danh_ma = 'nhan_vien' and n2.hoat_dong and n2.auth_id is not null
      and k2.ten ilike 'KHOA%' and not exists (select 1 from nguoi_dung_quyen q where q.nguoi_dung_id = n2.id) order by n2.ho_ten limit 1),
   (select n2.id from nguoi_dung n2 where n2.chuc_danh_ma = 'truong_khoa' and n2.hoat_dong and n2.auth_id is not null order by n2.ho_ten limit 1),
   (select n2.id from nguoi_dung n2 where n2.chuc_danh_ma = 'pho_giam_doc' and n2.hoat_dong and n2.auth_id is not null order by n2.ho_ten limit 1),
   (select n2.id from nguoi_dung n2 join nguoi_dung_quyen q on q.nguoi_dung_id = n2.id and q.quyen_ma = 'soan_van_ban'
     join khoa_phong k2 on k2.id = n2.khoa_phong_id where n2.chuc_danh_ma = 'nhan_vien' and k2.ten ilike '%TCHC%' and n2.hoat_dong and n2.auth_id is not null
       and not exists (select 1 from nguoi_dung_quyen q2 where q2.nguoi_dung_id = n2.id and q2.quyen_ma = 'quan_tri') order by n2.ho_ten limit 1))
 order by 1;
\echo ===== D2. Mỗi người thử: số dòng ở từng bảng người đăng nhập đọc được (dòng >> là tên người thử)
select x.lenh from (
  select n.ho_ten, u.thu, u.lenh
    from nguoi_dung n,
    lateral unnest(array[
      format('select set_config(''request.jwt.claims'', %L, true)', json_build_object('sub', n.auth_id, 'role', 'authenticated')::text),
      'set local role authenticated',
      format('select %L', '>> ' || n.ho_ten || ' | ' || coalesce(n.chuc_danh_ma, '-')),
      $x$do $e$ declare r record; n bigint; ra text := ''; begin
  for r in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace
            where s.nspname = 'public' and c.relkind in ('r', 'v') and c.relname !~ '^sao_luu' and has_table_privilege(current_user, c.oid, 'select') order by 1 loop
    begin execute format('select count(*) from public.%I', r.relname) into n; ra := ra || r.relname || '=' || n || ', ';
    exception when others then ra := ra || r.relname || '=CHẶN, '; end;
  end loop;
  raise notice '%', ra;
end $e$;$x$,
      'reset role']) with ordinality u(lenh, thu)
   where n.hoat_dong and n.auth_id is not null and n.id in (
   (select n2.id from nguoi_dung n2 join khoa_phong k2 on k2.id = n2.khoa_phong_id where n2.chuc_danh_ma = 'nhan_vien' and n2.hoat_dong and n2.auth_id is not null
      and k2.ten ilike 'KHOA%' and not exists (select 1 from nguoi_dung_quyen q where q.nguoi_dung_id = n2.id) order by n2.ho_ten limit 1),
   (select n2.id from nguoi_dung n2 where n2.chuc_danh_ma = 'truong_khoa' and n2.hoat_dong and n2.auth_id is not null order by n2.ho_ten limit 1),
   (select n2.id from nguoi_dung n2 where n2.chuc_danh_ma = 'pho_giam_doc' and n2.hoat_dong and n2.auth_id is not null order by n2.ho_ten limit 1),
   (select n2.id from nguoi_dung n2 join nguoi_dung_quyen q on q.nguoi_dung_id = n2.id and q.quyen_ma = 'soan_van_ban'
     join khoa_phong k2 on k2.id = n2.khoa_phong_id where n2.chuc_danh_ma = 'nhan_vien' and k2.ten ilike '%TCHC%' and n2.hoat_dong and n2.auth_id is not null
       and not exists (select 1 from nguoi_dung_quyen q2 where q2.nguoi_dung_id = n2.id and q2.quyen_ma = 'quan_tri') order by n2.ho_ten limit 1))

) x order by x.ho_ten, x.thu
\gexec
\echo ===== D3. Tổng số dòng thật ở từng bảng (để so)
select format('select %L || ''='' || (select count(*) from public.%I);', c.relname, c.relname)
  from pg_class c join pg_namespace s on s.oid = c.relnamespace
 where s.nspname = 'public' and c.relkind in ('r', 'v') and c.relname !~ '^sao_luu' and has_table_privilege('authenticated', c.oid, 'select') order by c.relname
\gexec
rollback;
\echo Xong. Không ghi gì.

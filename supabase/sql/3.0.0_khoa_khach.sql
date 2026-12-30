-- 3.0.0: KHOÁ KHÁCH. Người chưa đăng nhập (vai anon) không gọi được hàm chạy bằng quyền chủ (security definer).
-- Rà 30/12/2026: 31 hàm quyền chủ khách gọi được (phần lớn nhóm vật tư vpp_*). Đa số tự kiểm người gọi trong thân hàm,
-- nhưng theo QUY_UOC mục 4 hàm phải revoke khỏi public, anon. Chỉ giữ ghi_loi (app ghi lỗi cả lúc chưa đăng nhập).
-- Người đăng nhập (authenticated) và máy chủ (service_role) giữ nguyên quyền gọi: cấp thẳng trước khi bỏ PUBLIC.
-- Chạy SAU 3.0.0_quyen_mot_nguon.sql: psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_khoa_khach.sql. HOÀN TÁC ở cuối tệp.

create temp table _khoa(ham regprocedure primary key, dn boolean, sv boolean, qua_public boolean) on commit drop;
insert into _khoa
select p.oid::regprocedure, has_function_privilege('authenticated', p.oid, 'execute'), has_function_privilege('service_role', p.oid, 'execute'),
       coalesce(p.proacl is null or exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'), true)
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace
 where s.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')
   and p.proname not in ('ghi_loi')
   and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');

-- Sao lưu danh sách để hoàn tác (bảng sao_luu_300 của 3.0.0_quyen_mot_nguon.sql)
do $k$ begin
  if to_regclass('public.sao_luu_300') is null then raise exception 'Chưa chạy 3.0.0_quyen_mot_nguon.sql. Dừng lại'; end if;
  if exists (select 1 from public.sao_luu_300 where loai = 'khach') then raise exception 'Tệp này đã chạy rồi'; end if;
end $k$;
insert into public.sao_luu_300(loai, ten, noi_dung) select 'khach', ham::text, qua_public::text from _khoa;

do $d$
declare r record; n int := 0;
begin
  for r in select * from _khoa loop
    if r.dn then execute format('grant execute on function %s to authenticated', r.ham); end if;
    if r.sv then execute format('grant execute on function %s to service_role', r.ham); end if;
    execute format('revoke execute on function %s from public, anon', r.ham);
    n := n + 1;
  end loop;
  raise notice 'Đã khoá % hàm với khách', n;
end $d$;

-- Tự kiểm
do $k$
declare v text;
begin
  select string_agg(p.oid::regprocedure::text, ', ') into v from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute') and p.proname not in ('ghi_loi')
     and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');
  if v is not null then raise exception 'Khách còn gọi được: %', v; end if;
  select string_agg(k.ham::text, ', ') into v from _khoa k
   where k.dn <> has_function_privilege('authenticated', k.ham, 'execute') or k.sv <> has_function_privilege('service_role', k.ham, 'execute');
  if v is not null then raise exception 'Người đăng nhập hoặc máy chủ bị đổi quyền gọi: %', v; end if;
  raise notice 'Khoá khách đạt: chỉ còn ghi_loi khách gọi được';
end $k$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- Chạy trước HOÀN TÁC của 3.0.0_quyen_mot_nguon.sql (tệp đó xoá bảng sao_luu_300).
-- do $h$ declare r record; begin
--   for r in select ten, noi_dung from public.sao_luu_300 where loai = 'khach' loop
--     if to_regprocedure(r.ten) is not null then execute format('grant execute on function %s to %s', r.ten, case when r.noi_dung = 'true' then 'public' else 'anon' end); end if;
--   end loop;
--   delete from public.sao_luu_300 where loai = 'khach'; end $h$;

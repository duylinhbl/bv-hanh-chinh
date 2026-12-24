-- 2.19.0: siết phân quyền sau đợt rà toàn app (24/12/2026, tools/do_quyen.sql, tools/do_quyen_vai.sql, chỉ đọc).
-- Rà: người chưa đăng nhập không thấy dòng dữ liệu nào; vẫn gọi được vài hàm chạy nền. Anh Linh chốt 24/12 10:41:
--   * Hàm chạy nền (nhắc việc quá hạn, nhắc/khóa kỳ vật tư) và hàm kiểm thử phân quyền: chỉ máy chủ gọi.
--   * Năm sinh trong danh sách người trực (ds_nguoi_truc): chỉ người xếp lịch, người lập đơn nghỉ thấy (để phân biệt người trùng tên).
--   * Mở lại quyền Soạn văn bản cho sếp Quốc (anh Linh 24/12 11:04).
--   * Gỡ quyền Soạn văn bản của tài xế (Võ Thành Thực, Trần Nhật Nam, Nguyễn Văn Lộc), Tô Ngọc Ẩn, Nguyễn Thị Kim Ngọc.
--   * Giá, định mức vật tư (anh Linh 10:45): nhân viên thường không thấy; người lập đơn vật tư thấy giá và định mức khoa mình
--     để lên đơn đúng; người quản lý vật tư, nhập/xem tài chính thấy hết. Danh mục vật tư vẫn ai cũng xem được tên, đơn vị (không có giá).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.19.0_siet_quyen.sql. HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regclass('public.sao_luu_ham_2190') is not null then raise exception 'Đã có sao_luu_ham_2190: tệp này đã chạy rồi'; end if;
  if to_regclass('public.vpp_bao_gia') is null or to_regclass('public.vpp_han_muc') is null or to_regclass('public.vpp_danh_muc') is null then
    raise exception 'Thiếu bảng vật tư. Dừng lại'; end if;
  if to_regprocedure('public.nhac_vat_tu()') is null or to_regprocedure('public.nhac_qua_han_tong_hop()') is null or to_regprocedure('public.ds_nguoi_truc()') is null then
    raise exception 'Thiếu hàm nhac_vat_tu, nhac_qua_han_tong_hop hoặc ds_nguoi_truc. Dừng lại'; end if;
end $k$;

create table public.sao_luu_ham_2190 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2190 enable row level security;
revoke all on public.sao_luu_ham_2190 from public, anon, authenticated;
insert into public.sao_luu_ham_2190(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'ds_nguoi_truc';
create table public.sao_luu_ndq_2190 as select *, now() as luu_luc from public.nguoi_dung_quyen where false;
alter table public.sao_luu_ndq_2190 enable row level security;
revoke all on public.sao_luu_ndq_2190 from public, anon, authenticated;
create table public.sao_luu_ndq_2190_quoc as select *, now() as luu_luc from public.nguoi_dung_quyen where false;
alter table public.sao_luu_ndq_2190_quoc enable row level security;
revoke all on public.sao_luu_ndq_2190_quoc from public, anon, authenticated;

-- ===== 1. Hàm chạy nền, hàm kiểm thử: chỉ máy chủ (lịch pg_cron chạy bằng vai postgres) =====
do $r$ declare f regprocedure; begin
  foreach f in array array['public.nhac_qua_han_tong_hop()', 'public.nhac_vat_tu()']::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname ~ '^kiem_thu_pq_p[0-9]+$' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $r$;

-- ===== 2. Năm sinh trong danh sách người trực =====
create or replace function public.ds_nguoi_truc()
returns table(id uuid, ho_ten text, chuc_vu text, khoa text, khong_truc boolean, chuyen_mon text, ten_goi text, nam_sinh integer, nghe_nghiep_ma text)
language sql stable security definer set search_path to 'public' as $f$
  select n.id, n.ho_ten, n.chuc_vu, k.ten, n.khong_truc, n.chuyen_mon, n.ten_goi,
         case when q.xem_ns then extract(year from n.ngay_sinh)::int end, n.nghe_nghiep_ma
    from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
         cross join (select coalesce(duoc_xep(), false) or coalesce(co_quyen('dieu_chinh_truc'), false) as xem_ns) q
   where n.hoat_dong order by n.ho_ten
$f$;
revoke all on function public.ds_nguoi_truc() from public, anon;
grant execute on function public.ds_nguoi_truc() to authenticated, service_role;

-- ===== 3. Gỡ quyền Soạn văn bản =====
do $g$ declare t text; v_id uuid; v_n int;
begin
  foreach t in array array['Võ Thành Thực', 'Trần Nhật Nam', 'Nguyễn Văn Lộc', 'Tô Ngọc Ẩn', 'Nguyễn Thị Kim Ngọc'] loop
    select count(*), min(n.id::text)::uuid into v_n, v_id from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
     where n.ho_ten = t and k.ten ilike '%TCHC%';
    if v_n <> 1 then raise exception 'Tìm "%" ở phòng TCHC ra % người (cần đúng 1). Dừng lại', t, v_n; end if;
    insert into sao_luu_ndq_2190 select x.*, now() from nguoi_dung_quyen x where x.nguoi_dung_id = v_id and x.quyen_ma = 'soan_van_ban';
    delete from nguoi_dung_quyen where nguoi_dung_id = v_id and quyen_ma = 'soan_van_ban';
    if co_quyen_cua(v_id, 'soan_van_ban') then raise exception '"%" vẫn còn quyền Soạn văn bản (theo chức danh). Dừng lại', t; end if;
  end loop;
end $g$;

-- Mở lại Soạn văn bản cho sếp Quốc (anh Linh 24/12 11:04 "Mở lại"): bỏ dòng thu lại; chức danh không có sẵn thì cấp riêng.
do $q$ declare v_id uuid; v_n int;
begin
  select count(*), min(n.id::text)::uuid into v_n, v_id from nguoi_dung n where n.ho_ten = 'Bùi Minh Quốc' and n.hoat_dong;
  if v_n <> 1 then raise exception 'Tìm "Bùi Minh Quốc" ra % người (cần đúng 1). Dừng lại', v_n; end if;
  insert into sao_luu_ndq_2190_quoc select x.*, now() from nguoi_dung_quyen x where x.nguoi_dung_id = v_id and x.quyen_ma = 'soan_van_ban';
  delete from nguoi_dung_quyen where nguoi_dung_id = v_id and quyen_ma = 'soan_van_ban' and not duoc_cap;
  if not co_quyen_cua(v_id, 'soan_van_ban') then
    insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap) values (v_id, 'soan_van_ban', true);
  end if;
  if not co_quyen_cua(v_id, 'soan_van_ban') then raise exception 'Sếp Quốc chưa có lại quyền Soạn văn bản. Dừng lại'; end if;
  raise notice 'Mở lại Soạn văn bản cho Bùi Minh Quốc';
end $q$;

-- ===== 4. Giá, định mức vật tư =====
alter policy vpp_bao_gia_xem on public.vpp_bao_gia using (la_tchc() or xem_tai_chinh() or co_quyen('lap_don_vat_tu'));
alter policy vpp_han_muc_xem on public.vpp_han_muc using (la_tchc() or xem_tai_chinh() or co_quyen('lap_don_vat_tu', khoa_phong_id));
-- Cột giá trong danh mục: chỉ hàm máy chủ (đã kiểm quyền) đọc; người đăng nhập đọc các cột còn lại.
-- Chặn trước: hàm chạy quyền người gọi (security invoker) hoặc khung nhìn nào còn đọc giá danh mục thì dừng, không để màn hình lỗi.
do $k$ declare d text; begin
  select string_agg(p.proname, ', ') into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and not p.prosecdef and p.prosrc ~* 'vpp_danh_muc'
     and (p.prosrc ~* 'gia_mua' or p.prosrc ~* 'to_jsonb\s*\(\s*dm\s*\)' or p.prosrc ~* 'dm\.\*' or p.prosrc ~* 'select\s+\*\s+from\s+vpp_danh_muc');
  if d is not null then raise exception 'Hàm % (chạy quyền người gọi) đọc giá danh mục vật tư. Dừng lại', d; end if;
  select string_agg(table_name, ', ') into d from information_schema.view_column_usage
   where table_schema = 'public' and view_schema = 'public' and table_name = 'vpp_danh_muc' and column_name = 'gia_mua';
  if d is not null then raise exception 'Khung nhìn đọc giá danh mục vật tư. Dừng lại'; end if;
end $k$;
revoke select on public.vpp_danh_muc from authenticated, anon;
do $c$ declare c text; begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into c from information_schema.columns
   where table_schema = 'public' and table_name = 'vpp_danh_muc' and column_name <> 'gia_mua';
  execute format('grant select (%s) on public.vpp_danh_muc to authenticated', c);
end $c$;

notify pgrst, 'reload schema';

-- ===== 5. Chạy thử (tự lùi) =====
do $t$
declare v_kq int;
begin
  if has_function_privilege('anon', 'public.nhac_vat_tu()', 'execute') or has_function_privilege('authenticated', 'public.nhac_qua_han_tong_hop()', 'execute') then
    raise exception 'LỌT: hàm chạy nền vẫn gọi được từ ngoài'; end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname ~ '^kiem_thu_pq_p[0-9]+$'
              and has_function_privilege('anon', p.oid, 'execute')) then raise exception 'LỌT: hàm kiểm thử vẫn gọi được từ ngoài'; end if;
  select count(*) into v_kq from sao_luu_ndq_2190;
  if v_kq <> 5 then raise exception 'LỌT: phải gỡ đúng 5 quyền Soạn văn bản, gỡ %', v_kq; end if;
  if not co_quyen_cua((select id from nguoi_dung where ho_ten = 'Bùi Minh Quốc' and hoat_dong), 'soan_van_ban') then raise exception 'LỖI: sếp Quốc chưa có quyền Soạn văn bản'; end if;
  if (select count(*) from ds_nguoi_truc() where nam_sinh is not null) > 0 then raise exception 'LỌT: người không xếp lịch vẫn thấy năm sinh'; end if;
  if has_column_privilege('authenticated', 'public.vpp_danh_muc', 'gia_mua', 'select') or not has_column_privilege('authenticated', 'public.vpp_danh_muc', 'ten', 'select') then
    raise exception 'LỌT: cột giá trong danh mục vật tư'; end if;
  if (select qual from pg_policies where schemaname = 'public' and tablename = 'vpp_bao_gia' and policyname = 'vpp_bao_gia_xem') in ('true', '(true)') then
    raise exception 'LỌT: giá vật tư vẫn ai cũng xem'; end if;
  raise exception using errcode = 'KT190', message = 'xong';
exception when sqlstate 'KT190' then raise notice '2.19.0 siết quyền: chạy thử đạt, đã hoàn tác';
end $t$;

-- HOÀN TÁC (chạy tay khi cần quay lại):
-- begin;
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_2190 loop execute r.dinh_nghia; end loop; end $h$;
-- grant execute on function public.nhac_qua_han_tong_hop(), public.nhac_vat_tu() to anon, authenticated;
-- do $h$ declare f regprocedure; begin for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--   where n.nspname = 'public' and p.proname ~ '^kiem_thu_pq_p[0-9]+$' loop execute format('grant execute on function %s to anon, authenticated', f); end loop; end $h$;
-- do $h$ declare c text; begin
--   select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into c from information_schema.columns
--    where table_schema = 'public' and table_name = 'nguoi_dung_quyen' and column_name <> 'id';
--   execute format('insert into public.nguoi_dung_quyen(%s) select %s from public.sao_luu_ndq_2190', c, c);
-- end $h$;
-- do $h$ declare c text; begin
--   delete from public.nguoi_dung_quyen where quyen_ma = 'soan_van_ban' and nguoi_dung_id = (select id from public.nguoi_dung where ho_ten = 'Bùi Minh Quốc' and hoat_dong);
--   select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into c from information_schema.columns
--    where table_schema = 'public' and table_name = 'nguoi_dung_quyen' and column_name <> 'id';
--   execute format('insert into public.nguoi_dung_quyen(%s) select %s from public.sao_luu_ndq_2190_quoc', c, c);
-- end $h$;
-- alter policy vpp_bao_gia_xem on public.vpp_bao_gia using (true);
-- alter policy vpp_han_muc_xem on public.vpp_han_muc using (true);
-- grant select on public.vpp_danh_muc to authenticated;
-- drop table public.sao_luu_ham_2190, public.sao_luu_ndq_2190, public.sao_luu_ndq_2190_quoc;
-- notify pgrst, 'reload schema';
-- commit;

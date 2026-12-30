-- 3.0.0: đơn nghỉ của trưởng, phụ trách khoa/phòng do Ban Giám đốc duyệt.
-- Anh Linh 30/12: "bs Châu nghỉ thì sếp duyệt nhé, do ổng trưởng khoa"; "Ai trong BGĐ cũng được".
-- Trước đây (2.14.0, 2.18.1) đơn của trưởng khoa vào trưởng/phụ trách khác cùng khoa, không có thì vào người Quản trị.
-- Nay:
--   - Người nghỉ là trưởng/phụ trách khoa/phòng: người duyệt = Giám đốc, Phó Giám đốc (dm_chuc_danh.la_ban_giam_doc),
--     trừ chính người nghỉ. Trưởng/phụ trách khác cùng khoa lập đơn cũng không tự duyệt được.
--   - Người khác: giữ như cũ (trưởng/phụ trách cùng khoa; không có ai thì người Quản trị).
--   - Có ca trực: sau khi duyệt vẫn chờ phòng KHTH xác nhận như cũ.
--   - Người duyệt được xem đơn (xem_don_nghi), nên BGĐ thấy đơn ở mục Trực.
--   - Câu báo "Trưởng bộ phận ..." đổi thành "Người duyệt ...".
--
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_don_nghi_bgd.sql (sau 3.0.0_cham_cong.sql). HOÀN TÁC ở cuối tệp; hàm cũ ở sao_luu_nghi_300.

create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 0: đối chiếu =====
do $k$
declare r record; v_n int;
begin
  if to_regclass('public.sao_luu_300') is null then raise exception 'Chưa chạy 3.0.0_quyen_mot_nguon.sql. Dừng lại'; end if;
  if to_regclass('public.sao_luu_nghi_300') is not null then raise exception 'Đã có bảng sao_luu_nghi_300: tệp đã chạy rồi'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'dm_chuc_danh' and column_name = 'la_ban_giam_doc') then
    raise exception 'Đã có cột dm_chuc_danh.la_ban_giam_doc. Dừng lại'; end if;
  if (select count(*) from dm_chuc_danh where ma in ('giam_doc', 'pho_giam_doc')) <> 2 then raise exception 'Thiếu chức danh giam_doc, pho_giam_doc'; end if;
  if not exists (select 1 from nguoi_dung where hoat_dong and auth_id is not null and chuc_danh_ma in ('giam_doc', 'pho_giam_doc')) then
    raise exception 'Chưa có Giám đốc, Phó Giám đốc nào có tài khoản. Dừng lại'; end if;
  for r in select x.f::regprocedure f, x.s from (values
    ('public.ds_duyet_don_nghi(uuid,uuid)', $s$and n.id <> p_nghi and la_truong_bo_phan(n.id, p_khoa)), '{}'),$s$),
    ('public.tao_don_nghi(uuid,text,date,date,text,jsonb)', $s$v_truong := la_truong_bo_phan(v_me, v_khoa) and v_me <> p_nguoi_nghi;$s$),
    ('public.xem_don_nghi(uuid)', $s$or co_quyen('quan_tri')$s$),
    ('public.duyet_don_nghi(uuid,boolean,text)', $s$'Đơn không còn ở bước chờ trưởng bộ phận duyệt'$s$),
    ('public.duyet_don_nghi(uuid,boolean,text)', $s$'Trưởng bộ phận (' || v_ten$s$),
    ('public.duyet_don_nghi(uuid,boolean,text)', $s$E'\nTrưởng bộ phận: ' || v_ten$s$),
    ('public.duyet_don_nghi(uuid,boolean,text)', $s$E'\nTrưởng bộ phận đã duyệt: ' || v_ten$s$),
    ('public.duyet_don_nghi(uuid,boolean,text)', $s$'Trưởng bộ phận đã duyệt đơn nghỉ'$s$)
    ) x(f, s) loop
    v_n := pg_temp._dem(r.f, r.s);
    if v_n <> 1 then raise exception 'Hàm % có % chỗ "%", mong 1. Dừng lại', r.f, v_n, r.s; end if;
  end loop;
  -- Dòng kiểm người duyệt: bản 2.14.0 hoặc bản 2.18.1, đúng một trong hai.
  if pg_temp._dem('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
       $s$if not (la_truong_bo_phan(v_me, v_d.khoa_phong_id) or co_quyen('quan_tri')) then raise exception 'Chỉ trưởng bộ phận duyệt được'; end if;$s$)
   + pg_temp._dem('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
       $s$if not (v_me = any(ds_duyet_don_nghi(v_d.khoa_phong_id, v_d.nguoi_nghi))) then raise exception 'Chỉ trưởng khoa/phòng duyệt được'; end if;$s$) <> 1 then
    raise exception 'duyet_don_nghi: không thấy đúng 1 dòng kiểm người duyệt. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_nghi_300 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_nghi_300 enable row level security;
revoke all on public.sao_luu_nghi_300 from public, anon, authenticated;
insert into public.sao_luu_nghi_300 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.ds_duyet_don_nghi(uuid,uuid)'::regprocedure, 'public.tao_don_nghi(uuid,text,date,date,text,jsonb)'::regprocedure,
                 'public.xem_don_nghi(uuid)'::regprocedure, 'public.duyet_don_nghi(uuid,boolean,text)'::regprocedure);

-- ===== Phần 2: danh mục chức danh =====
alter table public.dm_chuc_danh add column la_ban_giam_doc boolean not null default false;
comment on column public.dm_chuc_danh.la_ban_giam_doc is 'Ban Giám đốc: duyệt đơn nghỉ của trưởng, phụ trách khoa/phòng';
update public.dm_chuc_danh set la_ban_giam_doc = true where ma in ('giam_doc', 'pho_giam_doc');

-- ===== Phần 3: hàm =====
-- Người duyệt đơn nghỉ. Người nghỉ là trưởng/phụ trách: Ban Giám đốc. Người khác: trưởng/phụ trách cùng khoa,
-- không có ai thì người Quản trị. Không bao giờ có chính người nghỉ.
create or replace function public.ds_duyet_don_nghi(p_khoa uuid, p_nghi uuid)
returns uuid[] language sql stable security definer set search_path to 'public' as $f$
  select case when la_truong_bo_phan(p_nghi, p_khoa) then
    coalesce(nullif(array(select n.id from nguoi_dung n join dm_chuc_danh c on c.ma = n.chuc_danh_ma
                           where n.hoat_dong and n.auth_id is not null and n.id <> p_nghi and c.la_ban_giam_doc
                           order by n.ho_ten), '{}'),
             array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.id <> p_nghi
                      and co_quyen_cua(n.id, 'quan_tri')))
  else
    coalesce(nullif(array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null
                           and n.id <> p_nghi and la_truong_bo_phan(n.id, p_khoa)), '{}'),
             array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.id <> p_nghi
                      and co_quyen_cua(n.id, 'quan_tri')))
  end
$f$;
revoke all on function public.ds_duyet_don_nghi(uuid, uuid) from public, anon, authenticated;

select pg_temp._thay('public.tao_don_nghi(uuid,text,date,date,text,jsonb)'::regprocedure,
  $s$v_truong := la_truong_bo_phan(v_me, v_khoa) and v_me <> p_nguoi_nghi;$s$,
  $s$v_truong := la_truong_bo_phan(v_me, v_khoa) and v_me <> p_nguoi_nghi and not la_truong_bo_phan(p_nguoi_nghi, v_khoa);   -- 3.0.0: đơn của trưởng/phụ trách lên BGĐ$s$);

select pg_temp._thay('public.xem_don_nghi(uuid)'::regprocedure,
  $s$or co_quyen('quan_tri')$s$,
  $s$or co_quyen('quan_tri')
      or h.id = any(ds_duyet_don_nghi(d.khoa_phong_id, d.nguoi_nghi))   -- 3.0.0: người duyệt (BGĐ) xem được$s$);

do $d$
declare v_cu text;
begin
  v_cu := case when pg_temp._dem('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure, 'or co_quyen(''quan_tri'')) then raise exception') = 1
    then $s$if not (la_truong_bo_phan(v_me, v_d.khoa_phong_id) or co_quyen('quan_tri')) then raise exception 'Chỉ trưởng bộ phận duyệt được'; end if;$s$
    else $s$if not (v_me = any(ds_duyet_don_nghi(v_d.khoa_phong_id, v_d.nguoi_nghi))) then raise exception 'Chỉ trưởng khoa/phòng duyệt được'; end if;$s$ end;
  perform pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure, v_cu,
    $s$if not (v_me = any(ds_duyet_don_nghi(v_d.khoa_phong_id, v_d.nguoi_nghi))) then raise exception 'Không có quyền duyệt đơn này'; end if;$s$);
end $d$;
select pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$'Đơn không còn ở bước chờ trưởng bộ phận duyệt'$s$, $s$'Đơn không còn ở bước chờ duyệt'$s$);
select pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$'Trưởng bộ phận (' || v_ten$s$, $s$'Người duyệt (' || v_ten$s$);
select pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$E'\nTrưởng bộ phận: ' || v_ten$s$, $s$E'\nNgười duyệt: ' || v_ten$s$);
select pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$E'\nTrưởng bộ phận đã duyệt: ' || v_ten$s$, $s$E'\nNgười duyệt: ' || v_ten$s$);
select pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$'Trưởng bộ phận đã duyệt đơn nghỉ'$s$, $s$'Đơn nghỉ đã được duyệt'$s$);

notify pgrst, 'reload schema';

-- ===== Phần 4: tự kiểm (không ghi dữ liệu) =====
do $t$
declare v_k uuid; v_tk uuid; v_nv uuid; v_ds uuid[]; v_bgd uuid[];
begin
  select array_agg(n.id) into v_bgd from nguoi_dung n join dm_chuc_danh c on c.ma = n.chuc_danh_ma
   where n.hoat_dong and n.auth_id is not null and c.la_ban_giam_doc;
  -- Một trưởng/phụ trách khoa có tài khoản, không thuộc BGĐ.
  select n.id, n.khoa_phong_id into v_tk, v_k from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, n.khoa_phong_id) limit 1;
  if v_tk is null then raise exception '3.0.0 tự kiểm: không có trưởng khoa nào để thử'; end if;
  v_ds := ds_duyet_don_nghi(v_k, v_tk);
  if v_tk = any(v_ds) then raise exception '3.0.0 lỗi: trưởng khoa tự duyệt đơn của mình'; end if;
  if not (v_ds <@ v_bgd) or cardinality(v_ds) = 0 then raise exception '3.0.0 lỗi: đơn của trưởng khoa không lên BGĐ'; end if;
  if exists (select 1 from unnest(v_ds) x where la_truong_bo_phan(x, v_k)) then raise exception '3.0.0 lỗi: trưởng cùng khoa vẫn duyệt đơn của trưởng khoa'; end if;
  -- Nhân viên thường của khoa có trưởng: vẫn trưởng khoa duyệt.
  select n.id into v_nv from nguoi_dung n where n.hoat_dong and n.khoa_phong_id = v_k and not la_truong_bo_phan(n.id, v_k) limit 1;
  if v_nv is not null and not (v_tk = any(ds_duyet_don_nghi(v_k, v_nv))) then raise exception '3.0.0 lỗi: trưởng khoa không còn duyệt đơn nhân viên khoa mình'; end if;
  if pg_temp._dem('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure, 'Trưởng bộ phận') <> 0 then raise exception '3.0.0 lỗi: còn câu Trưởng bộ phận'; end if;
  raise notice '3.0.0 Phần 4: đạt (trưởng thử %, người duyệt %)', v_tk, cardinality(v_ds);
end $t$;

-- ===== HOÀN TÁC (chạy trong 1 giao dịch) =====
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_nghi_300 order by id loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.ds_duyet_don_nghi(uuid, uuid) from public, anon, authenticated;
-- alter table public.dm_chuc_danh drop column la_ban_giam_doc;
-- drop table public.sao_luu_nghi_300;
-- notify pgrst, 'reload schema';
-- commit;
-- (app: main về commit trước 3.0.0)

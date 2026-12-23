-- 2.18.1: đơn nghỉ chỉ người duyệt đúng luật mới thấy nút Duyệt và duyệt được.
-- Anh Linh 23/12: "sao chỗ k nội gửi nghỉ phép mà tui duyệt là sao? Tk duyệt mà".
-- Trước đây (2.14.0) người có quyền Quản trị duyệt được mọi đơn, kể cả khi khoa/phòng có trưởng bộ phận.
-- Nay dùng đúng một luật cho cả nút Duyệt (lich_truc_mo) và hàm duyệt (duyet_don_nghi): người duyệt là
-- ds_duyet_don_nghi(khoa, người nghỉ) = trưởng bộ phận của khoa/phòng trừ người nghỉ; không có ai mới đến Quản trị.
-- Thông báo đơn mới đã dùng luật này từ 2.14.0, không đổi.
--
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.1_duyet_don_nghi.sql (sau 2.18.0). HOÀN TÁC ở cuối tệp; hàm cũ ở sao_luu_ham_2181.

create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;

-- ===== Phần 0: đối chiếu =====
do $k$
declare r record; v_n int;
begin
  if to_regclass('public.sao_luu_ham_2181') is not null then raise exception 'Đã có bảng sao_luu_ham_2181: tệp đã chạy rồi'; end if;
  if to_regprocedure('public.ds_duyet_don_nghi(uuid,uuid)') is null then raise exception 'Thiếu ds_duyet_don_nghi (2.14.0)'; end if;
  for r in select x.f::regprocedure f, x.s from (values
    ('public.lich_truc_mo(date)', $s$and (la_truong_bo_phan(h.id, t.khoa_phong_id) or co_quyen('quan_tri')),$s$),
    ('public.duyet_don_nghi(uuid,boolean,text)', $s$if not (la_truong_bo_phan(v_me, v_d.khoa_phong_id) or co_quyen('quan_tri')) then raise exception 'Chỉ trưởng bộ phận duyệt được'; end if;$s$)
    ) x(f, s) loop
    v_n := pg_temp._dem(r.f, r.s);
    if v_n <> 1 then raise exception 'Hàm % có % chỗ "%", mong 1. Dừng lại', r.f, v_n, r.s; end if;
  end loop;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2181 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2181 enable row level security;
revoke all on public.sao_luu_ham_2181 from public, anon, authenticated;
insert into public.sao_luu_ham_2181 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.lich_truc_mo(date)'::regprocedure, 'public.duyet_don_nghi(uuid,boolean,text)'::regprocedure);

-- ===== Phần 2: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

select pg_temp._thay('public.lich_truc_mo(date)'::regprocedure,
  $s$and (la_truong_bo_phan(h.id, t.khoa_phong_id) or co_quyen('quan_tri')),$s$,
  $s$and h.id = any(ds_duyet_don_nghi(t.khoa_phong_id, t.nguoi_nghi)),$s$);
select pg_temp._thay('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$if not (la_truong_bo_phan(v_me, v_d.khoa_phong_id) or co_quyen('quan_tri')) then raise exception 'Chỉ trưởng bộ phận duyệt được'; end if;$s$,
  $s$if not (v_me = any(ds_duyet_don_nghi(v_d.khoa_phong_id, v_d.nguoi_nghi))) then raise exception 'Chỉ trưởng khoa/phòng duyệt được'; end if;$s$);

-- ===== Phần 3: kiểm =====
do $t$
declare v_k uuid; v_qt uuid; v_nv uuid;
begin
  if pg_temp._dem('public.lich_truc_mo(date)'::regprocedure, 'h.id = any(ds_duyet_don_nghi(t.khoa_phong_id, t.nguoi_nghi))') <> 1
     or pg_temp._dem('public.duyet_don_nghi(uuid,boolean,text)'::regprocedure, 'v_me = any(ds_duyet_don_nghi(v_d.khoa_phong_id, v_d.nguoi_nghi))') <> 1 then
    raise exception 'sai: chưa thay đúng 2 hàm'; end if;
  -- Khoa có trưởng bộ phận có tài khoản: người Quản trị không phải trưởng khoa đó thì không ở danh sách duyệt.
  select k.id into v_k from khoa_phong k
   where exists (select 1 from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, k.id)) order by k.ten limit 1;
  select n.id into v_qt from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'quan_tri') and not la_truong_bo_phan(n.id, v_k) limit 1;
  select n.id into v_nv from nguoi_dung n where n.hoat_dong and n.khoa_phong_id = v_k and not la_truong_bo_phan(n.id, v_k) limit 1;
  if v_k is not null and v_qt is not null and v_nv is not null and v_qt = any(ds_duyet_don_nghi(v_k, v_nv)) then
    raise exception 'sai: Quản trị vẫn ở danh sách duyệt của khoa có trưởng bộ phận'; end if;
  raise notice 'Phần 3: đạt (nút Duyệt và hàm duyệt theo ds_duyet_don_nghi)';
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay, trong một giao dịch):
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2181 order by id loop execute r.dinh_nghia; end loop;
-- end $h$;
-- drop table public.sao_luu_ham_2181;
-- notify pgrst, 'reload schema';
-- commit;

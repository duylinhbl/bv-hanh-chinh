-- 2.17.0: người chấm công ở bảng của khoa/phòng khác khoa mình (Ban Giám đốc).
-- Anh Linh 23/12: "sếp Nữ ở phòng TCKT chấm, sếp Quốc ở KHTH chấm đó nhé".
--   - cham_cong_nguoi.khoa_cham_cong_id: khoa/phòng có bảng công của người đó; để trống = khoa/phòng của người đó.
--   - Hàm khoa_cham_cong(người) dùng chung cho tính bảng, mở bảng, ghi ô, ghi làm thêm, ghi ABC, danh sách bảng.
--   - Trần Bích Nữ -> PHÒNG TCKT; Bùi Minh Quốc -> PHÒNG KHTH (8 ca Trực lãnh đạo T12 lên công ở bảng KHTH).
--
-- Chạy sau 2.17.0_abc_mau.sql, cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.17.0_khoa_cham_cong.sql
-- HOÀN TÁC ở cuối tệp. Định nghĩa hàm cũ lưu ở sao_luu_ham_2170d, dòng cham_cong_nguoi cũ ở sao_luu_ccn_2170.

-- ===== Phần 0: đối chiếu =====
create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;

do $k$
declare r record; v_n int;
begin
  if to_regclass('public.sao_luu_ham_2170d') is not null then raise exception 'Đã có bảng sao_luu_ham_2170d: đổi tên bảng đó trước khi chạy lại'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'cham_cong_nguoi' and column_name = 'khoa_cham_cong_id') then
    raise exception 'Đã có cột cham_cong_nguoi.khoa_cham_cong_id'; end if;
  if not exists (select 1 from public.dm_ky_hieu_cong where ma = '1/2') then raise exception 'Chưa chạy 2.17.0_abc_mau.sql'; end if;
  for r in select * from (values ('Bùi Minh Quốc'), ('Trần Bích Nữ')) x(t) loop
    select count(*) into v_n from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
     where n.ho_ten = r.t and n.hoat_dong and k.loai = 'bgd';
    if v_n <> 1 then raise exception 'Ban Giám đốc có % người tên "%", mong 1', v_n, r.t; end if;
  end loop;
  for r in select * from (values ('PHÒNG KHTH'), ('PHÒNG TCKT')) x(t) loop
    if (select count(*) from public.khoa_phong where ten = r.t) <> 1 then raise exception 'Không thấy đúng 1 "%"', r.t; end if;
  end loop;
  for r in select x.f::regprocedure f, x.s, x.c from (values
    ('public.tinh_bang_cong(uuid)', 'where n.hoat_dong and n.khoa_phong_id = v_b.khoa_phong_id', 1),
    ('public.bang_cong_mo(uuid,date)', 'n.khoa_phong_id = p_khoa', 3),
    ('public.bang_cong_ghi(uuid,jsonb)', 'select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id', 1),
    ('public.bang_cong_ghi_lam_them(uuid,jsonb)', 'select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id', 1),
    ('public.bang_cong_ghi_abc(uuid,jsonb)', 'select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id', 1),
    ('public.bang_cong_ds(date)', 'n.hoat_dong and n.khoa_phong_id = k.id),', 1)
    ) x(f, s, c) loop
    v_n := pg_temp._dem(r.f, r.s);
    if v_n <> r.c then raise exception 'Hàm % có % chỗ "%", mong %. Dừng lại', r.f, v_n, r.s, r.c; end if;
  end loop;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2170d (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
create table public.sao_luu_ccn_2170 (nguoi_id uuid primary key, co_dong_cu boolean not null, nhom_cong_ma text, cham_theo_gio boolean);
alter table public.sao_luu_ham_2170d enable row level security;
alter table public.sao_luu_ccn_2170 enable row level security;
revoke all on public.sao_luu_ham_2170d, public.sao_luu_ccn_2170 from public, anon, authenticated;
insert into public.sao_luu_ham_2170d (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.tinh_bang_cong(uuid)'::regprocedure, 'public.bang_cong_mo(uuid,date)'::regprocedure,
                 'public.bang_cong_ghi(uuid,jsonb)'::regprocedure, 'public.bang_cong_ghi_lam_them(uuid,jsonb)'::regprocedure,
                 'public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure, 'public.bang_cong_ds(date)'::regprocedure);

-- ===== Phần 2: dữ liệu =====
alter table public.cham_cong_nguoi add column khoa_cham_cong_id uuid references public.khoa_phong(id);
comment on column public.cham_cong_nguoi.khoa_cham_cong_id is 'Khoa/phòng có bảng công của người này; để trống = khoa/phòng của người đó';
create index cham_cong_nguoi_khoa_cham_cong_id_idx on public.cham_cong_nguoi(khoa_cham_cong_id);

create function public.khoa_cham_cong(p_nguoi uuid) returns uuid
  language sql stable security definer set search_path = public as $f$
  select coalesce(c.khoa_cham_cong_id, n.khoa_phong_id) from nguoi_dung n left join cham_cong_nguoi c on c.nguoi_id = n.id where n.id = p_nguoi
$f$;
comment on function public.khoa_cham_cong(uuid) is 'Khoa/phòng có bảng công của một người';
revoke all on function public.khoa_cham_cong(uuid) from public, anon, authenticated;

insert into public.sao_luu_ccn_2170
select n.id, c.nguoi_id is not null, c.nhom_cong_ma, c.cham_theo_gio
  from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id left join public.cham_cong_nguoi c on c.nguoi_id = n.id
 where k.loai = 'bgd' and n.ho_ten in ('Bùi Minh Quốc', 'Trần Bích Nữ');

insert into public.cham_cong_nguoi (nguoi_id, nhom_cong_ma, khoa_cham_cong_id)
select n.id, public.nhom_cong_mac_dinh(n.id), (select id from public.khoa_phong where ten = x.k)
  from (values ('Bùi Minh Quốc', 'PHÒNG KHTH'), ('Trần Bích Nữ', 'PHÒNG TCKT')) x(t, k)
  join public.nguoi_dung n on n.ho_ten = x.t join public.khoa_phong kp on kp.id = n.khoa_phong_id and kp.loai = 'bgd'
on conflict (nguoi_id) do update set khoa_cham_cong_id = excluded.khoa_cham_cong_id, sua_luc = now();

-- ===== Phần 3: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

select pg_temp._thay('public.tinh_bang_cong(uuid)'::regprocedure,
  'where n.hoat_dong and n.khoa_phong_id = v_b.khoa_phong_id',
  'where n.hoat_dong and coalesce(c.khoa_cham_cong_id, n.khoa_phong_id) = v_b.khoa_phong_id');
select pg_temp._thay('public.bang_cong_mo(uuid,date)'::regprocedure,
  'n.khoa_phong_id = p_khoa', 'coalesce(cc.khoa_cham_cong_id, n.khoa_phong_id) = p_khoa');
select pg_temp._thay(f::regprocedure,
  'select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id',
  'select 1 from nguoi_dung where id = v_n and khoa_cham_cong(id) = v_b.khoa_phong_id')
  from unnest(array['public.bang_cong_ghi(uuid,jsonb)', 'public.bang_cong_ghi_lam_them(uuid,jsonb)', 'public.bang_cong_ghi_abc(uuid,jsonb)']) f;
select pg_temp._thay('public.bang_cong_ds(date)'::regprocedure,
  'n.hoat_dong and n.khoa_phong_id = k.id),', 'n.hoat_dong and khoa_cham_cong(n.id) = k.id),');

-- ===== Phần 4: kiểm (tự lùi) =====
do $t$
declare v_q uuid; v_kh uuid; v_tckt uuid; v_nu uuid; v_b uuid; v_n int;
begin
  select n.id into v_q from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id where k.loai = 'bgd' and n.ho_ten = 'Bùi Minh Quốc';
  select n.id into v_nu from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id where k.loai = 'bgd' and n.ho_ten = 'Trần Bích Nữ';
  select id into v_kh from khoa_phong where ten = 'PHÒNG KHTH';
  select id into v_tckt from khoa_phong where ten = 'PHÒNG TCKT';
  if khoa_cham_cong(v_q) <> v_kh or khoa_cham_cong(v_nu) <> v_tckt then raise exception 'sai: khoa chấm công của Ban Giám đốc'; end if;
  begin
    insert into bang_cong(khoa_phong_id, thang) values (v_kh, date '2026-12-01') on conflict (khoa_phong_id, thang) do nothing;
    select id into v_b from bang_cong where khoa_phong_id = v_kh and thang = date '2026-12-01';
    perform tinh_bang_cong(v_b);
    select count(*) into v_n from bang_cong_o o
      join lich_truc l on l.nguoi_id = o.nguoi_id and l.ngay = o.ngay
     where o.bang_cong_id = v_b and o.nguoi_id = v_q;
    if v_n = 0 and exists (select 1 from lich_truc where nguoi_id = v_q and ngay between date '2026-12-01' and date '2026-12-31') then
      raise exception 'sai: lịch trực T12 có ca của Bùi Minh Quốc mà bảng KHTH không có ô'; end if;
    raise notice 'Phần 4: bảng KHTH T12 có % ô của Bùi Minh Quốc trùng ngày lịch trực', v_n;
    raise exception using errcode = 'KT172', message = 'lùi';
  exception when sqlstate 'KT172' then null;
  end;
  raise notice 'Phần 4: đạt (khoa chấm công của Ban Giám đốc)';
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay, trong một giao dịch, trước HOÀN TÁC của 2.17.0_abc_mau.sql nếu quay lại cả bản):
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2170d order by id loop execute r.dinh_nghia; end loop;
-- end $h$;
-- delete from public.cham_cong_nguoi c using public.sao_luu_ccn_2170 s where s.nguoi_id = c.nguoi_id and not s.co_dong_cu;
-- drop function public.khoa_cham_cong(uuid);
-- alter table public.cham_cong_nguoi drop column khoa_cham_cong_id;
-- -- Ô tự động của 2 người ở bảng KHTH/TCKT: xóa nếu muốn bảng về như cũ
-- -- delete from public.bang_cong_o o using public.sao_luu_ccn_2170 s where o.nguoi_id = s.nguoi_id and o.nguon = 'tu_dong';
-- drop table public.sao_luu_ham_2170d, public.sao_luu_ccn_2170;
-- notify pgrst, 'reload schema';
-- commit;

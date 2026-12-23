-- 2.18.1: Ban Giám đốc chấm đủ công hành chính, ngày trực lãnh đạo chấm I, không nghỉ bù sau ca trực.
-- Anh Linh 23/12: "Bs Q chấm đủ công hành chính trong tháng. Ngày nào trực chấm I ( trực lãnh đạo ).
--   Cuối trang tổng hợp công hành chính trong tháng vào công trực"; "Bs Quốc e chọn giúp: hai cột riêng (hành chính 23, trực 8)".
--   - Nhóm chấm công mới "Ban Giám đốc" (lanh_dao, 5 ngày/tuần, khong_bu): ngày làm việc sau ca trực vẫn X, không B.
--   - Cột tổng hai cột riêng: Số công = công hành chính (I, T, X ngày làm việc 1 công; T7, CN, lễ 0), cột phiên trực
--     (24/24, NV) đếm ca trực. Vd sếp Quốc T12: số công 23, 24/24 = 8.
--   - Bùi Minh Quốc (bảng KHTH) và Trần Bích Nữ (bảng TCKT) vào nhóm này.
--   - Hàm khong_bu(người) dùng chung cho tính bảng công và công cụ đối chiếu.
--   - Tính lại bảng tháng 12 đang chấm của PHÒNG KHTH và PHÒNG TCKT (chỉ ô tự động; ô sửa tay giữ nguyên).
--
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.1_bgd_khong_bu.sql (sau 2.17.0_khoa_cham_cong.sql). HOÀN TÁC ở cuối tệp.

create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;

-- ===== Phần 0: đối chiếu =====
do $k$
declare v_n int;
begin
  if to_regclass('public.sao_luu_ham_2181b') is not null then raise exception 'Đã có bảng sao_luu_ham_2181b: tệp đã chạy rồi'; end if;
  if exists (select 1 from public.dm_nhom_cong where ma = 'lanh_dao') then raise exception 'Đã có nhóm chấm công lanh_dao'; end if;
  if to_regprocedure('public.khoa_cham_cong(uuid)') is null then raise exception 'Chưa chạy 2.17.0_khoa_cham_cong.sql'; end if;
  v_n := pg_temp._dem('public.tinh_bang_cong(uuid)'::regprocedure, $s$when g.lam and coalesce(h.co_bu, false) then 'B'$s$);
  if v_n <> 1 then raise exception 'tinh_bang_cong có % chỗ ngày bù, mong 1. Dừng lại', v_n; end if;
  select count(*) into v_n from public.nguoi_dung n join public.cham_cong_nguoi c on c.nguoi_id = n.id
   where n.ho_ten in ('Bùi Minh Quốc', 'Trần Bích Nữ') and c.khoa_cham_cong_id is not null;
  if v_n <> 2 then raise exception 'Mong 2 người Ban Giám đốc đã có khoa chấm công, thấy %', v_n; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2181b (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
create table public.sao_luu_nhom_2181b (nguoi_id uuid primary key, nhom_cong_ma text not null);
alter table public.sao_luu_ham_2181b enable row level security;
alter table public.sao_luu_nhom_2181b enable row level security;
revoke all on public.sao_luu_ham_2181b, public.sao_luu_nhom_2181b from public, anon, authenticated;
insert into public.sao_luu_ham_2181b (ham, dinh_nghia) values ('public.tinh_bang_cong(uuid)', pg_get_functiondef('public.tinh_bang_cong(uuid)'::regprocedure));
insert into public.sao_luu_nhom_2181b
select c.nguoi_id, c.nhom_cong_ma from public.cham_cong_nguoi c join public.nguoi_dung n on n.id = c.nguoi_id
 where n.ho_ten in ('Bùi Minh Quốc', 'Trần Bích Nữ') and c.khoa_cham_cong_id is not null;

-- ===== Phần 2: danh mục, dữ liệu =====
alter table public.dm_nhom_cong add column khong_bu boolean not null default false;
comment on column public.dm_nhom_cong.khong_bu is 'Không nghỉ bù sau ca trực: ngày làm việc kế tiếp vẫn chấm X (Ban Giám đốc)';
insert into public.dm_nhom_cong(ma, ten, so_ngay_tuan, thu_tu, khong_bu) values ('lanh_dao', 'Ban Giám đốc (trực không bù)', 5, 50, true);
insert into public.dm_nhom_cong_ky_hieu(nhom_cong_ma, ky_hieu_ma, cong_thuong, cong_t7, cong_cn, cong_le) values
  ('lanh_dao', 'I', 1, 0, 0, 0), ('lanh_dao', 'T', 1, 0, 0, 0), ('lanh_dao', 'X', 1, 0, 0, 0);
update public.cham_cong_nguoi c set nhom_cong_ma = 'lanh_dao', sua_luc = now()
  from public.sao_luu_nhom_2181b s where s.nguoi_id = c.nguoi_id;

create function public.khong_bu(p_nguoi uuid) returns boolean
  language sql stable security definer set search_path = public as $f$
  select exists (select 1 from cham_cong_nguoi c join dm_nhom_cong g on g.ma = c.nhom_cong_ma where c.nguoi_id = p_nguoi and g.khong_bu)
$f$;
comment on function public.khong_bu(uuid) is 'Người không nghỉ bù sau ca trực (nhóm chấm công có khong_bu)';
revoke all on function public.khong_bu(uuid) from public, anon, authenticated;

-- ===== Phần 3: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;
select pg_temp._thay('public.tinh_bang_cong(uuid)'::regprocedure,
  $s$when g.lam and coalesce(h.co_bu, false) then 'B'$s$,
  $s$when g.lam and coalesce(h.co_bu, false) and not khong_bu(t.id) then 'B'$s$);

select public.tinh_bang_cong(b.id) from public.bang_cong b join public.khoa_phong k on k.id = b.khoa_phong_id
 where k.ten in ('PHÒNG KHTH', 'PHÒNG TCKT') and b.thang = date '2026-12-01' and b.trang_thai = 'dang_cham';

-- ===== Phần 4: kiểm =====
do $t$
declare v_q uuid; v_b int; v_i int;
begin
  select n.id into v_q from nguoi_dung n join cham_cong_nguoi c on c.nguoi_id = n.id where n.ho_ten = 'Bùi Minh Quốc' and c.nhom_cong_ma = 'lanh_dao';
  if v_q is null or not khong_bu(v_q) then raise exception 'sai: Bùi Minh Quốc chưa ở nhóm Ban Giám đốc'; end if;
  select count(*) filter (where o.ky_hieu_ma = 'B'), count(*) filter (where o.ky_hieu_ma = 'I')
    into v_b, v_i from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id
   where o.nguoi_id = v_q and b.thang = date '2026-12-01' and o.nguon = 'tu_dong';
  if v_b > 0 then raise exception 'sai: bảng công T12 của Bùi Minh Quốc còn % ngày bù', v_b; end if;
  if (select count(*) from dm_nhom_cong_ky_hieu where nhom_cong_ma = 'lanh_dao' and cong_t7 = 0 and cong_cn = 0 and cong_le = 0) <> 3 then
    raise exception 'sai: số công riêng nhóm Ban Giám đốc'; end if;
  raise notice 'Phần 4: đạt (Bùi Minh Quốc T12: % ngày trực I, 0 ngày bù)', v_i;
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay, trong một giao dịch; sau đó mở lại bảng KHTH, TCKT T12 để tính lại):
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2181b order by id loop execute r.dinh_nghia; end loop;
-- end $h$;
-- update public.cham_cong_nguoi c set nhom_cong_ma = s.nhom_cong_ma from public.sao_luu_nhom_2181b s where s.nguoi_id = c.nguoi_id;
-- delete from public.dm_nhom_cong_ky_hieu where nhom_cong_ma = 'lanh_dao';
-- drop function public.khong_bu(uuid);
-- delete from public.dm_nhom_cong where ma = 'lanh_dao';
-- alter table public.dm_nhom_cong drop column khong_bu;
-- drop table public.sao_luu_ham_2181b, public.sao_luu_nhom_2181b;
-- notify pgrst, 'reload schema';
-- commit;

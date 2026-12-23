-- 2.17.0: ký hiệu 1/2 (nửa công); điểm ABC theo mẫu "Bảng chấm điểm thi đua và xếp hạng A, B, C, K" của bệnh viện (QĐ 440).
-- Anh Linh 23/12: "thêm 1/2 nửa nhé"; "ah thôi, ko cân X1 nhé; 1/2 là đủ";
-- "điều 6 thực hiện chuyên cần (tối đa 30đ) cái này nó dựa vào bảng công nhé, công 1 tháng bao nhiêu thì nó hiện bấy nhiêu điểm,
-- thực hiện nhiệm vụ max 20 mặc định, nhưng ô đó vẫn cho nhập tay … ô hoàn thành nhiệm vụ mặc định 50đ … riêng tài xế ô điều 6 luôn 30đ";
-- "theo 440, 23 công là 23 điểm đúng nhé; mẫu abc trong folder".
--   - Ký hiệu 1/2: nửa công mọi loại ngày (vd viện phí chủ nhật).
--   - Chuyên cần (Điều 6) app tính ở lớp nghiệp vụ: bằng số công tháng, tối đa 30; tài xế luôn 30. Cột trừ chuyên cần của
--     danh mục ký hiệu thôi dùng.
--   - Điều 5 (chuyên môn) chỉ nhận đúng 5 mức của QĐ 440: 50, 40, 30, 20, 0.
--   - Bảng công gửi kèm mã số nhân viên (cột "Mã số nhân viên" của mẫu).
--
-- Chạy sau 2.17.0_quyen_abc.sql, cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.17.0_abc_mau.sql
-- HOÀN TÁC ở cuối tệp. Định nghĩa hàm cũ lưu ở sao_luu_ham_2170c.

-- ===== Phần 0: đối chiếu =====
create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;

do $k$
declare r record; v_n int;
begin
  if to_regclass('public.sao_luu_ham_2170c') is not null then raise exception 'Đã có bảng sao_luu_ham_2170c: đổi tên bảng đó trước khi chạy lại'; end if;
  if exists (select 1 from public.dm_ky_hieu_cong where ma = '1/2') then raise exception 'Đã có ký hiệu 1/2'; end if;
  if not exists (select 1 from public.dm_quyen where ma = 'cham_abc') then raise exception 'Chưa chạy 2.17.0_quyen_abc.sql'; end if;
  for r in select x.f::regprocedure f, x.s from (values
    ('public.bang_cong_mo(uuid,date)', $s$'trong_khoa', n.hoat_dong and n.khoa_phong_id = p_khoa)$s$),
    ('public.bang_cong_ghi_abc(uuid,jsonb)', $s$if v_cm is not null and (v_cm < 0 or v_cm > v_max_cm) then raise exception 'Điểm chuyên môn từ 0 đến %', v_max_cm; end if;$s$)
    ) x(f, s) loop
    v_n := pg_temp._dem(r.f, r.s);
    if v_n <> 1 then raise exception 'Hàm % có % chỗ "%", mong 1. Dừng lại', r.f, v_n, left(r.s, 80); end if;
  end loop;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2170c (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2170c enable row level security;
revoke all on public.sao_luu_ham_2170c from public, anon, authenticated;
insert into public.sao_luu_ham_2170c (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.bang_cong_mo(uuid,date)'::regprocedure, 'public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure);

-- ===== Phần 2: danh mục =====
insert into public.dm_ky_hieu_cong(ma, ten, loai, cong_thuong, cong_t7, cong_cn, cong_le, cong_lan_banh, la_phep_nam, tru_chuyen_can, tinh_vang, thu_tu)
values ('1/2', 'Nửa công', 'lam', 0.5, 0.5, 0.5, 0.5, 0, false, 0, false, 15);
comment on column public.dm_ky_hieu_cong.tru_chuyen_can is 'Không dùng từ 2.17.0: điểm chuyên cần = số công tháng (tối đa 30), tài xế luôn 30';

-- ===== Phần 3: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

select pg_temp._thay('public.bang_cong_mo(uuid,date)'::regprocedure,
  $s$'trong_khoa', n.hoat_dong and n.khoa_phong_id = p_khoa)$s$,
  $s$'trong_khoa', n.hoat_dong and n.khoa_phong_id = p_khoa, 'ma_nv', n.ma_nv)$s$);

select pg_temp._thay('public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure,
  $s$if v_cm is not null and (v_cm < 0 or v_cm > v_max_cm) then raise exception 'Điểm chuyên môn từ 0 đến %', v_max_cm; end if;$s$,
  $s$if v_cm is not null and v_cm not in (50, 40, 30, 20, 0) then raise exception 'Điểm chuyên môn chỉ 50, 40, 30, 20 hoặc 0'; end if;$s$);

-- ===== Phần 4: kiểm =====
do $t$
begin
  if not exists (select 1 from public.dm_ky_hieu_cong where ma = '1/2' and cong_thuong = 0.5 and cong_cn = 0.5 and hoat_dong) then raise exception 'sai: ký hiệu 1/2'; end if;
  if pg_get_functiondef('public.bang_cong_mo(uuid,date)'::regprocedure) not like '%''ma_nv'', n.ma_nv%' then raise exception 'sai: bảng công thiếu mã số nhân viên'; end if;
  if pg_get_functiondef('public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure) not like '%not in (50, 40, 30, 20, 0)%' then raise exception 'sai: mức điểm chuyên môn'; end if;
  raise notice 'Phần 4: đạt (ký hiệu 1/2, mã số nhân viên, 5 mức điểm chuyên môn)';
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay, trong một giao dịch, trước HOÀN TÁC của 2.17.0_quyen_abc.sql nếu quay lại cả bản):
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2170c order by id loop execute r.dinh_nghia; end loop;
-- end $h$;
-- delete from public.dm_ky_hieu_cong where ma = '1/2';   -- chỉ khi chưa ô nào dùng; đã dùng thì đặt hoat_dong = false
-- comment on column public.dm_ky_hieu_cong.tru_chuyen_can is 'Điểm chuyên cần trừ cho mỗi ngày mang ký hiệu này (QĐ 440)';
-- drop table public.sao_luu_ham_2170c;
-- notify pgrst, 'reload schema';
-- commit;

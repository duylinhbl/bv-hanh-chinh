-- 1.0.1: SỐ GIỜ CHẤM THEO GIỜ TỪ 0,5. Bộ kiểm thử QA 02/01/2027 tìm ra: câu báo "Số giờ phải từ 0,5 đến 24" nhưng hàm chỉ chặn ≤ 0,
-- nên 0,1–0,4 giờ vẫn ghi được. Sửa bang_cong_ghi chặn dưới 0,5 (app kiểm cùng luật ở src/cham_cong/nghiep_vu.js kiemO).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 1.0.1_so_gio_toi_thieu.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.sao_luu_101_gio') is not null then raise exception 'Đã có sao_luu_101_gio: tệp này đã chạy rồi'; end if;
end $k$;

-- ===== Phần 0: đối chiếu (có ô nào đang dưới 0,5 giờ thì báo, không sửa dữ liệu) =====
do $d$ declare v_n int; begin
  select count(*) into v_n from public.bang_cong_o where so_gio > 0 and so_gio < 0.5;
  if v_n > 0 then raise notice '1.0.1 lưu ý: có % ô đang ghi dưới 0,5 giờ (giữ nguyên, chỉ chặn ghi mới)', v_n; end if;
end $d$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_101_gio (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_101_gio enable row level security;
revoke all on public.sao_luu_101_gio from public, anon, authenticated;
insert into public.sao_luu_101_gio(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p where p.oid = 'public.bang_cong_ghi(uuid,jsonb)'::regprocedure;

-- ===== Phần 2: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;
select pg_temp._thay('public.bang_cong_ghi(uuid,jsonb)'::regprocedure,
  $s$if v_g is not null and (v_g <= 0 or v_g > 24) then$s$,
  $s$if v_g is not null and (v_g < 0.5 or v_g > 24) then$s$);

-- ===== Phần 3: kiểm =====
do $t$ declare v_d text := pg_get_functiondef('public.bang_cong_ghi(uuid,jsonb)'::regprocedure); begin
  if v_d not like '%v_g < 0.5 or v_g > 24%' or v_d like '%v_g <= 0 or v_g > 24%' then raise exception 'sai: bang_cong_ghi'; end if;
  if has_function_privilege('anon', 'public.bang_cong_ghi(uuid,jsonb)', 'execute') then raise exception 'sai: khách gọi được bang_cong_ghi'; end if;
  if not has_function_privilege('authenticated', 'public.bang_cong_ghi(uuid,jsonb)', 'execute') then raise exception 'sai: mất quyền gọi bang_cong_ghi'; end if;
  raise notice '1.0.1 số giờ tối thiểu: đạt';
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_101_gio loop execute r.dinh_nghia; end loop;
-- end $h$;
-- drop table public.sao_luu_101_gio;

-- 3.0.1: XÉT ABC THEO QĐ 813/QĐ-CSDT. Anh Linh 30/12/2026: "Nghỉ phép đâu có trừ, nghỉ ốm có trừ".
-- Điều 6 chuyên cần (anh Linh 30/12: "Ông nào có trực chuyên cần cho 30 hết đi, còn hành chính vẫn đếm ngày đi làm"): app tính, hành chính = số ngày
-- đi làm tối đa 30, ngày phép năm, lễ, việc riêng tính như đi làm; ngày ký hiệu có tru_chuyen_can > 0 (Ô, TS, KL) không tính.
-- Điều 4 thực hiện nhiệm vụ: trừ 01–04 điểm mỗi nhiệm vụ, nên điểm là số nguyên 0–20 (chặn ở bang_cong_ghi_abc).
-- Điểm đã lưu có số lẻ: giữ nguyên, phần 3 đếm cho xem.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.0.1_abc_chuyen_can.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.sao_luu_301b') is not null then raise exception 'Đã có sao_luu_301b: tệp này đã chạy rồi'; end if;
  if not exists (select 1 from public.dm_ky_hieu_cong where ma in ('Ô', 'TS', 'KL')) then raise exception 'Thiếu ký hiệu Ô, TS, KL'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_301b (loai text not null, khoa text not null, gia_tri text not null, primary key (loai, khoa));
alter table public.sao_luu_301b enable row level security;
revoke all on public.sao_luu_301b from public, anon, authenticated;
insert into public.sao_luu_301b select 'tru', ma, tru_chuyen_can::text from public.dm_ky_hieu_cong;
insert into public.sao_luu_301b select 'ham', 'bang_cong_ghi_abc', pg_get_functiondef('public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure);
insert into public.sao_luu_301b select 'cmt', 'tru_chuyen_can', coalesce(col_description('public.dm_ky_hieu_cong'::regclass,
  (select attnum from pg_attribute where attrelid = 'public.dm_ky_hieu_cong'::regclass and attname = 'tru_chuyen_can')), '');

-- ===== Phần 2: danh mục, hàm =====
update public.dm_ky_hieu_cong set tru_chuyen_can = case when ma in ('Ô', 'TS', 'KL') then 1 else 0 end
 where ma in ('Ô', 'TS', 'KL', 'P', 'R', 'PT', 'L');
comment on column public.dm_ky_hieu_cong.tru_chuyen_can is 'Lớn hơn 0: ngày mang ký hiệu này không tính vào số ngày đi làm khi xét chuyên cần hành chính (QĐ 813 Điều 6, từ 3.0.1). Ô, TS, KL 1; phép, lễ, việc riêng 0';

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;
select pg_temp._thay('public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure,
  $s$if v_ch is not null and (v_ch < 0 or v_ch > v_max_ch) then raise exception 'Điểm chấp hành từ 0 đến %', v_max_ch; end if;$s$,
  $s$if v_ch is not null and (v_ch < 0 or v_ch > v_max_ch or v_ch <> trunc(v_ch)) then raise exception 'Điểm Điều 4 là số nguyên từ 0 đến %', v_max_ch::int; end if;   -- 3.0.1 QĐ 813 Điều 4$s$);

-- ===== Phần 3: kiểm =====
do $t$
declare n bigint;
begin
  if exists (select 1 from public.dm_ky_hieu_cong where (ma in ('Ô', 'TS', 'KL') and tru_chuyen_can <> 1) or (ma in ('P', 'R', 'PT', 'L') and tru_chuyen_can <> 0)) then
    raise exception 'sai: điểm trừ chuyên cần'; end if;
  if pg_get_functiondef('public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure) not like '%v_ch <> trunc(v_ch)%' then raise exception 'sai: điểm Điều 4 số nguyên'; end if;
  select count(*) into n from public.bang_cong_abc where diem_chap_hanh <> trunc(diem_chap_hanh);
  raise notice '3.0.1: % dòng ABC đã lưu có điểm Điều 4 số lẻ (giữ nguyên); ký hiệu có trừ chuyên cần: %', n,
    (select string_agg(ma || ' ' || tru_chuyen_can, ', ' order by ma) from public.dm_ky_hieu_cong where tru_chuyen_can > 0);
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- update public.dm_ky_hieu_cong k set tru_chuyen_can = s.gia_tri::numeric from public.sao_luu_301b s where s.loai = 'tru' and s.khoa = k.ma;
-- do $h$ begin
--   execute (select gia_tri from public.sao_luu_301b where loai = 'ham' and khoa = 'bang_cong_ghi_abc');
--   execute format('comment on column public.dm_ky_hieu_cong.tru_chuyen_can is %L', (select gia_tri from public.sao_luu_301b where loai = 'cmt'));
-- end $h$;
-- drop table public.sao_luu_301b;

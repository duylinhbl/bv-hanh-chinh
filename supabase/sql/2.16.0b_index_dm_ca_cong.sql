-- 2.16.0b: thêm index cho khóa ngoại dm_ca_cong.ky_hieu_ma (kiem_thu A7 "Khóa ngoại đều có index" báo thiếu sau 2.16.0).
-- Máy chủ đã chạy 2.16.0 lúc 23/12/2026 08:39 khi tệp chưa có dòng này; tệp 2.16.0 trong repo đã bổ sung, chạy lại tệp này không lỗi.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.16.0b_index_dm_ca_cong.sql
do $k$ begin
  if to_regclass('public.dm_ca_cong') is null then raise exception 'Chưa chạy 2.16.0. Dừng lại'; end if;
end $k$;
create index if not exists dm_ca_cong_ky_hieu_ma_idx on public.dm_ca_cong(ky_hieu_ma);
do $c$ begin
  if to_regclass('public.dm_ca_cong_ky_hieu_ma_idx') is null then raise exception 'sai: chưa có index'; end if;
  raise notice '2.16.0b: đạt (có index dm_ca_cong_ky_hieu_ma_idx)';
end $c$;

-- HOÀN TÁC (chạy tay): drop index if exists public.dm_ca_cong_ky_hieu_ma_idx;

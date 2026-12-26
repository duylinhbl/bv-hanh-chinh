-- 2.21.0b: index cho khóa ngoại lich_cong_ty.tep_id (thêm ở 2.19.1, thiếu index nên kiem_thu A7 báo lỗi; dò trên máy chủ 26/12/2026).
-- Chạy trước 2.21.0: psql -1 -v ON_ERROR_STOP=1 -f 2.21.0b_index_lich_cong_ty.sql. Chỉ thêm index, không đổi dữ liệu.
do $k$ begin
  if to_regclass('public.lich_cong_ty') is null or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'lich_cong_ty' and column_name = 'tep_id') then
    raise exception 'Chưa có cột lich_cong_ty.tep_id (2.19.1). Dừng lại'; end if;
end $k$;
create index if not exists lich_cong_ty_tep_id_idx on public.lich_cong_ty(tep_id);
do $k$ begin
  if to_regclass('public.lich_cong_ty_tep_id_idx') is null then raise exception '2.21.0b lỗi: chưa có index'; end if;
  raise notice '2.21.0b: đạt (có index lich_cong_ty_tep_id_idx)';
end $k$;
-- HOÀN TÁC (chạy tay): drop index public.lich_cong_ty_tep_id_idx;

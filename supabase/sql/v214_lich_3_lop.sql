-- v214: lớp nghiệp vụ phía máy chủ cho 2 màn Lịch (tách 3 lớp).
-- Cả 3 hàm chạy bằng quyền người gọi (SECURITY INVOKER) nên luật RLS giữ nguyên;
-- mỗi hàm là 1 giao dịch: lỗi giữa chừng thì không mất gì.

-- Lưu cả kỳ lịch trực: trước đây app xóa rồi chèn từng lô 500 dòng bằng nhiều lượt riêng,
-- chèn lỗi sau khi đã xóa là mất lịch. Giờ xóa + chèn trong 1 giao dịch, 1 lượt hỏi.
create or replace function public.luu_lich_truc(p_tu date, p_den date, p_hang jsonb)
returns integer language plpgsql security invoker set search_path = public as $$
declare n integer;
begin
  if not public.duoc_xep() then raise exception 'Bạn không có quyền xếp lịch trực'; end if;
  if p_tu is null or p_den is null or p_den < p_tu then raise exception 'Khoảng ngày không hợp lệ'; end if;
  if exists (select 1 from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(ngay date)
             where h.ngay is null or h.ngay < p_tu or h.ngay > p_den) then
    raise exception 'Có ca trực nằm ngoài kỳ lịch';
  end if;
  delete from public.lich_truc where ngay between p_tu and p_den;
  insert into public.lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)
  select h.ngay, h.vi_tri_id, h.thu_tu, h.nguoi_id
  from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(ngay date, vi_tri_id smallint, thu_tu smallint, nguoi_id uuid)
  where h.nguoi_id is not null;
  get diagnostics n = row_count;
  return n;
end $$;

-- Xóa kỳ lịch cùng các ca trong kỳ: trước đây 2 lượt riêng, lượt sau lỗi thì còn kỳ rỗng.
create or replace function public.xoa_ky_truc(p_ky uuid)
returns void language plpgsql security invoker set search_path = public as $$
declare k record;
begin
  if not public.duoc_xep() then raise exception 'Bạn không có quyền xếp lịch trực'; end if;
  select * into k from public.lich_truc_ky where id = p_ky;
  if not found then raise exception 'Không tìm thấy kỳ lịch'; end if;
  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;
  delete from public.lich_truc_ky where id = p_ky;
end $$;

-- Mở form Lịch công tác: 3 lượt (khoa, người, lãnh đạo khoa) gộp thành 1.
create or replace function public.lich_ct_form()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'khoa',     coalesce((select jsonb_agg(to_jsonb(k)) from public.ds_khoa() k), '[]'::jsonb),
    'nguoi',    coalesce((select jsonb_agg(to_jsonb(p)) from public.ds_nguoi_truc() p), '[]'::jsonb),
    'lanh_dao', coalesce((select jsonb_agg(to_jsonb(l)) from public.ds_lanh_dao() l), '[]'::jsonb));
$$;

revoke all on function public.luu_lich_truc(date, date, jsonb) from public, anon;
revoke all on function public.xoa_ky_truc(uuid) from public, anon;
revoke all on function public.lich_ct_form() from public, anon;
grant execute on function public.luu_lich_truc(date, date, jsonb) to authenticated;
grant execute on function public.xoa_ky_truc(uuid) to authenticated;
grant execute on function public.lich_ct_form() to authenticated;

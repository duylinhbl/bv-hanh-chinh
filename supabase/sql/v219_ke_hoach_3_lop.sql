-- v219: màn Kế hoạch – sử dụng tách 3 lớp. Mở màn 2 lượt (bảng kh_dong + quyền nhập) → 1 lượt.
-- Chạy bằng quyền người gọi: RLS khd_xem (xem_tai_chinh) vẫn quyết định ai thấy dòng nào.
create or replace function public.ke_hoach_mo()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'nhap_tc', coalesce(nhap_tai_chinh(), false),
    'dong', coalesce((select jsonb_agg(jsonb_build_object(
        'id', d.id, 'thu_tu', d.thu_tu, 'stt', d.stt, 'hang_muc', d.hang_muc, 'dvt', d.dvt, 'cap', d.cap,
        'kh_nam', d.kh_nam, 'sd_nam', d.sd_nam, 'thang', d.thang, 'thang_dv', d.thang_dv,
        'ghi_chu', d.ghi_chu, 'cap_nhat', d.cap_nhat) order by d.thu_tu)
      from kh_dong d), '[]'::jsonb));
$$;
revoke all on function public.ke_hoach_mo() from public, anon;
grant execute on function public.ke_hoach_mo() to authenticated;

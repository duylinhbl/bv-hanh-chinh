-- v217: màn Vật tư tách 3 lớp, gộp lượt hỏi. Quyền người gọi (RLS như hỏi lẻ), khách không gọi được.

-- Màn khoa: kỳ (ưu tiên kỳ đang mở, không có thì kỳ mới nhất) + đơn của khoa tôi + dòng đơn
-- + bảng giá kỳ + tổ/khối + định mức năm. Trước: 3 đợt nối đuôi (kỳ → 4 câu → dòng đơn).
create or replace function public.vat_tu_mo()
returns jsonb language sql stable security invoker set search_path = public as $$
  with toi as (select khoa_phong_id from nd_hien_tai()),
  ks as (select * from vpp_ky order by thang desc limit 24),
  k as (select * from ks order by (trang_thai = 'mo') desc, thang desc limit 1),
  d as (select dk.* from vpp_dang_ky dk, k, toi where dk.ky_id = k.id and dk.khoa_phong_id = toi.khoa_phong_id limit 1)
  select jsonb_build_object(
    'ky', (select to_jsonb(k) from k),
    'don', (select to_jsonb(d) from d),
    'dong', coalesce((select jsonb_agg(jsonb_build_object('ma', ct.ma, 'so_luong', ct.so_luong,
                'so_luong_khoa', ct.so_luong_khoa, 'ghi_chu', ct.ghi_chu,
                'ten', dm.ten, 'nhom', dm.nhom, 'dvt', dm.dvt))
              from vpp_dang_ky_ct ct join d on d.id = ct.dang_ky_id
              left join vpp_danh_muc dm on dm.ma = ct.ma), '[]'::jsonb),
    'gia', coalesce((select jsonb_object_agg(bg.ma, bg.don_gia) from vpp_bao_gia bg, k where bg.ky_id = k.id), '{}'::jsonb),
    'to_khoa', (select jsonb_build_object('to_so', vk.to_so, 'khoi', vk.khoi, 'ten', kp.ten)
                from vpp_khoa vk, toi left join khoa_phong kp on kp.id = toi.khoa_phong_id
                where vk.khoa_phong_id = toi.khoa_phong_id),
    'han_muc', coalesce((select jsonb_object_agg(hm.nhom, hm.so_tien_thang) from vpp_han_muc hm, k, toi
                where hm.nam = extract(year from k.thang)::int and hm.khoa_phong_id = toi.khoa_phong_id), '{}'::jsonb));
$$;

-- Màn phòng TCHC quản lý kỳ: quyền TCHC + 12 kỳ gần nhất + kỳ đang chọn + tình hình từng khoa.
-- Trước: 3 đợt nối đuôi (la_tchc → vpp_ky → vpp_tinh_hinh).
create or replace function public.vat_tu_qt(p_ky uuid default null)
returns jsonb language sql stable security invoker set search_path = public as $$
  with ks as (select * from vpp_ky order by thang desc limit 12),
  k as (select * from ks order by (id = p_ky) desc nulls last, thang desc limit 1)
  select jsonb_build_object(
    'la_tchc', la_tchc(),
    'ky_ds', coalesce((select jsonb_agg(to_jsonb(ks) order by ks.thang desc) from ks), '[]'::jsonb),
    'ky', (select to_jsonb(k) from k),
    'tinh_hinh', coalesce((select jsonb_agg(to_jsonb(t)) from k, vpp_tinh_hinh(k.id) t), '[]'::jsonb));
$$;

-- Phòng mở xem đơn một khoa: đơn + dòng đơn + giá theo kỳ của đơn. Trước: 3 câu nối đuôi.
create or replace function public.vat_tu_don(p_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with d as (select * from vpp_dang_ky where id = p_id)
  select case when not exists (select 1 from d) then null else jsonb_build_object(
    'don', (select to_jsonb(d) from d),
    'dong', coalesce((select jsonb_agg(jsonb_build_object('ma', ct.ma, 'so_luong', ct.so_luong,
                'so_luong_khoa', ct.so_luong_khoa, 'ten', dm.ten, 'nhom', dm.nhom, 'dvt', dm.dvt,
                'don_gia', bg.don_gia))
              from vpp_dang_ky_ct ct join d on d.id = ct.dang_ky_id
              left join vpp_danh_muc dm on dm.ma = ct.ma
              left join vpp_bao_gia bg on bg.ky_id = d.ky_id and bg.ma = ct.ma), '[]'::jsonb)) end;
$$;

-- Màn danh mục và giá: 12 kỳ + kỳ đang chọn + danh sách ĐVT + bảng giá kỳ. Trước: 3 đợt nối đuôi.
create or replace function public.vat_tu_gia(p_ky uuid default null, p_ca boolean default false)
returns jsonb language sql stable security invoker set search_path = public as $$
  with ks as (select * from vpp_ky order by thang desc limit 12),
  k as (select * from ks order by (id = p_ky) desc nulls last, thang desc limit 1)
  select jsonb_build_object(
    'ky_ds', coalesce((select jsonb_agg(to_jsonb(ks) order by ks.thang desc) from ks), '[]'::jsonb),
    'ky', (select to_jsonb(k) from k),
    'dvt', coalesce((select jsonb_agg(dvt order by dvt) from vpp_dvt), '[]'::jsonb),
    'bang_gia', coalesce((select jsonb_agg(to_jsonb(g)) from k, vpp_bang_gia(k.id, coalesce(p_ca, false)) g), '[]'::jsonb));
$$;

revoke all on function public.vat_tu_mo(), public.vat_tu_qt(uuid), public.vat_tu_don(uuid), public.vat_tu_gia(uuid, boolean) from public, anon;
grant execute on function public.vat_tu_mo(), public.vat_tu_qt(uuid), public.vat_tu_don(uuid), public.vat_tu_gia(uuid, boolean) to authenticated;

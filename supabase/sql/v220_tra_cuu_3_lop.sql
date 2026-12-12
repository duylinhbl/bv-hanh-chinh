-- v220: màn Tra cứu (đầu mối + ICD-10 + Thuốc & BHYT) tách 3 lớp. Hàm chạy bằng quyền người gọi (RLS giữ nguyên).
-- Từ khoá người dùng đi vào THAM SỐ, không ghép vào chuỗi lọc .or(...) như cũ (gõ dấu phẩy, ngoặc là hỏng câu).

-- Mở Tra cứu thuốc: quyền gắn mã + số thuốc + đã nạp danh mục ICD chưa. 2–3 lượt nối đuôi → 1.
create or replace function public.tra_thuoc_mo()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object('quyen', coalesce(duoc_gan_icd(), false),
    'tong', (select count(*) from dm_thuoc),
    'co_icd', exists (select 1 from icd10));
$$;

-- Chi tiết 1 thuốc + các mã ICD đã gắn (kèm tên bệnh, người gắn). 2 lượt nối đuôi → 1.
create or replace function public.tra_thuoc_ct(p_id bigint)
returns jsonb language sql stable security invoker set search_path = public as $$
  select case when t.id is null then null else jsonb_build_object('thuoc', to_jsonb(t),
    'gan', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'ma_icd', g.ma_icd, 'chi_dinh', g.chi_dinh,
        'nguon', g.nguon, 'gan_luc', g.gan_luc, 'duyet', g.duyet, 'ten_icd', i.ten,
        'nguoi_gan', case when ng.id is null then null else jsonb_build_object('ho_ten', ng.ho_ten) end) order by g.ma_icd)
      from thuoc_icd g left join icd10 i on i.ma = g.ma_icd left join nguoi_dung ng on ng.id = g.nguoi_gan
      where g.thuoc_id = t.id), '[]'::jsonb)) end
  from (select 1) x left join dm_thuoc t on t.id = p_id;
$$;

-- Gợi ý mã khi gắn: mã bắt đầu bằng / tên không dấu chứa từ khoá. 12 dòng.
create or replace function public.goi_y_icd(p_ma text, p_kd text)
returns table (ma text, ten text) language sql stable security invoker set search_path = public as $$
  select i.ma::text, i.ten::text from icd10 i
  where i.ma ilike replace(replace(coalesce(p_ma, ''), '%', ''), '_', '\_') || '%'
     or (coalesce(p_kd, '') <> '' and i.kd ilike '%' || p_kd || '%')
  order by i.ma limit 12;
$$;

-- Tra ICD-10 (TT 06/2026): mã đang hiệu lực + mã ĐÃ HUỶ khớp từ khoá. 2 câu song song → 1.
create or replace function public.tra_icd(p_kd text, p_tho text, p_chinh boolean default false)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'ma', coalesce((select jsonb_agg(to_jsonb(m) order by m.ma) from (
        select ma, ten, ten_en, ten_nhom3, ten_chuong, huong_dan, k_chinh, k_kkhich, k_dung, tu_vong, nu, nam
        from icd10_2026
        where (coalesce(p_kd, '') = '' or kd ilike '%' || p_kd || '%')
          and (not coalesce(p_chinh, false) or (k_chinh = false and k_dung = false))
        order by ma limit 60) m), '[]'::jsonb),
    'huy', coalesce((select jsonb_agg(to_jsonb(h) order by h.ma) from (
        select ma, ten, nhom from icd10_huy
        where coalesce(p_kd, '') = '' or ma ilike '%' || upper(p_kd) || '%' or ten ilike '%' || trim(coalesce(p_tho, '')) || '%'
        order by ma limit 20) h), '[]'::jsonb));
$$;

revoke all on function public.tra_thuoc_mo(), public.tra_thuoc_ct(bigint),
  public.goi_y_icd(text, text), public.tra_icd(text, text, boolean) from public, anon;
grant execute on function public.tra_thuoc_mo(), public.tra_thuoc_ct(bigint),
  public.goi_y_icd(text, text), public.tra_icd(text, text, boolean) to authenticated;

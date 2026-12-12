-- v216: màn Thông báo tách 3 lớp, gộp lượt hỏi. Quyền người gọi (RLS như hỏi lẻ), khách không gọi được.

-- Danh sách: 50 tin mới nhất kèm giờ tôi đọc + số tin chưa đọc. Trước: 2 lượt (+1 lượt đếm).
create or replace function public.thong_bao_ds()
returns jsonb language sql stable security invoker set search_path = public as $$
  with toi as (select id from nd_hien_tai()),
  tb as (select t.* from thong_bao t order by t.tao_luc desc limit 50)
  select jsonb_build_object(
    'tb', coalesce((select jsonb_agg(to_jsonb(tb) || jsonb_build_object(
              'la_nguoi_nhan', r.thong_bao_id is not null, 'da_doc_luc', r.da_doc_luc) order by tb.tao_luc desc)
           from tb left join thong_bao_nguoi_nhan r on r.thong_bao_id = tb.id and r.nguoi_id = (select id from toi)), '[]'::jsonb),
    'chua_doc', (select count(*) from thong_bao_nguoi_nhan where nguoi_id = (select id from toi) and da_doc_luc is null));
$$;

-- Chi tiết: tin + giờ tôi đọc + tình hình đọc + tôi có duyệt được không. Trước: 3–4 lượt.
create or replace function public.thong_bao_mo(p_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with toi as (select id from nd_hien_tai()),
  t as (select * from thong_bao where id = p_id)
  select case when not exists (select 1 from t) then null else jsonb_build_object(
    'tb', (select to_jsonb(t) from t),
    'la_nguoi_nhan', exists (select 1 from thong_bao_nguoi_nhan where thong_bao_id = p_id and nguoi_id = (select id from toi)),
    'da_doc_luc', (select da_doc_luc from thong_bao_nguoi_nhan where thong_bao_id = p_id and nguoi_id = (select id from toi)),
    'tinh_hinh', coalesce((select jsonb_agg(to_jsonb(x)) from tinh_hinh_doc(p_id) x), '[]'::jsonb),
    'duyet_duoc', case when (select trang_thai from t) is distinct from 'da_phat' and (select trang_thai from t) is not null
                       then duyet_duoc_tin_cua((select nguoi_phat from t)) else false end) end;
$$;

-- Form soạn/sửa: danh sách khoa + phạm vi cũ. Trước: 2 lượt nối đuôi.
create or replace function public.thong_bao_form(p_id uuid default null)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'khoa', coalesce((select jsonb_agg(to_jsonb(k) order by k.ten) from ds_khoa() k), '[]'::jsonb),
    'pham_vi', coalesce((select jsonb_agg(khoa_phong_id) from thong_bao_pham_vi where p_id is not null and thong_bao_id = p_id), '[]'::jsonb));
$$;

-- Đã đọc: ghi giờ đọc + trả số tin còn chưa đọc. Trước: 2 lượt.
create or replace function public.doc_thong_bao(p_id uuid)
returns jsonb language plpgsql volatile security invoker set search_path = public as $$
declare v_toi uuid := (select id from nd_hien_tai()); v_luc timestamptz;
begin
  update thong_bao_nguoi_nhan set da_doc_luc = coalesce(da_doc_luc, now())
   where thong_bao_id = p_id and nguoi_id = v_toi returning da_doc_luc into v_luc;
  if v_luc is null then raise exception 'Bạn không có trong danh sách nhận thông báo này'; end if;
  return jsonb_build_object('da_doc_luc', v_luc,
    'chua_doc', (select count(*) from thong_bao_nguoi_nhan where nguoi_id = v_toi and da_doc_luc is null));
end $$;

revoke all on function public.thong_bao_ds(), public.thong_bao_mo(uuid), public.thong_bao_form(uuid), public.doc_thong_bao(uuid) from public, anon;
grant execute on function public.thong_bao_ds(), public.thong_bao_mo(uuid), public.thong_bao_form(uuid), public.doc_thong_bao(uuid) to authenticated;

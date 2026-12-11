-- v211 (11/12/2026): gộp 3 lượt hỏi lúc mở app (hồ sơ, việc của tôi + việc phối hợp, số tin chưa đọc) thành 1.
-- Nhật ký thật: mở app phải chờ 3 lượt nối đuôi, mỗi lượt đầu sau lúc để yên 0,2–1,1 giây ở tầng cổng,
-- trong khi CSDL tự chạy 4–8 ms. SECURITY INVOKER: chạy bằng quyền người gọi, RLS áp y như gọi lẻ từng bảng,
-- nên hàm này không mở thêm quyền đọc nào.
create or replace function public.khoi_dong()
returns jsonb language sql stable security invoker set search_path = public as $$
  with toi as (select n.* from nguoi_dung n where n.auth_id = auth.uid() limit 1)
  select case when not exists (select 1 from toi) then null else jsonb_build_object(
    'me', (select to_jsonb(t) || jsonb_build_object('khoa_phong',
             (select jsonb_build_object('duoc_phat_thong_bao', k.duoc_phat_thong_bao) from khoa_phong k where k.id = t.khoa_phong_id))
           from toi t),
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id)
             from (select * from viec where nguoi_nhan = (select id from toi) and trang_thai <> 'huy'
                   order by han nulls last limit 500) v), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
             where p.nguoi_id = (select id from toi)), '[]'::jsonb),
    'dem', (select count(*) from thong_bao_nguoi_nhan where nguoi_id = (select id from toi) and da_doc_luc is null)
  ) end
$$;
revoke all on function public.khoi_dong() from public, anon;
grant execute on function public.khoi_dong() to authenticated;

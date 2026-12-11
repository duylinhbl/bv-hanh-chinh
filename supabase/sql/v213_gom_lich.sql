-- v213 (11/12/2026): gom các lượt hỏi của 2 màn Lịch thành 1 lượt mỗi màn.
-- Nhật ký thật: lượt hỏi đầu sau khi để yên mất 0,5–1 giây ở tầng cổng; màn Lịch trực hỏi 4 đợt nối đuôi
-- (5 song song → 2 → 1 → 1), màn Lịch công tác 4 đợt (danh bạ+quyền → lịch → thành phần → khoa).
-- SECURITY INVOKER: chạy bằng quyền người gọi, RLS áp y như hỏi lẻ từng bảng; không mở thêm quyền.
create or replace function public.lich_truc_mo(p_tu date)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'nguoi',   coalesce((select jsonb_agg(to_jsonb(x)) from ds_nguoi_truc() x), '[]'::jsonb),
    'vi_tri',  coalesce((select jsonb_agg(to_jsonb(v) order by v.id) from vi_tri_truc v), '[]'::jsonb),
    'cam',     coalesce((select jsonb_agg(jsonb_build_object('a', c.a, 'b', c.b)) from cam_truc_chung c), '[]'::jsonb),
    'duoc_xep', duoc_xep(),
    'nhom',    coalesce((select jsonb_agg(to_jsonb(n) order by n.thu_tu) from nhom_truc n), '[]'::jsonb),
    'mine',    coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu) order by l.ngay)
                 from (select * from lich_truc where nguoi_id = (select id from nguoi_dung where auth_id = auth.uid() limit 1)
                       and ngay >= p_tu order by ngay limit 40) l), '[]'::jsonb),
    'ky',      coalesce((select jsonb_agg(to_jsonb(k) order by k.tu_ngay desc) from (select * from lich_truc_ky order by tu_ngay desc limit 12) k), '[]'::jsonb),
    'doi',     coalesce((select jsonb_agg(to_jsonb(d) order by d.tao_luc desc)
                 from (select * from doi_truc where tao_luc >= now() - interval '45 days' order by tao_luc desc limit 40) d), '[]'::jsonb),
    'doi_duyet', coalesce((select jsonb_agg(to_jsonb(dd)) from doi_truc_duyet dd
                 where dd.doi_id in (select id from doi_truc where tao_luc >= now() - interval '45 days' order by tao_luc desc limit 40)), '[]'::jsonb))
$$;
create or replace function public.lich_ct_mo(p_tu date, p_den date)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'quyen', duoc_phat(),
    'ev', coalesce((select jsonb_agg(to_jsonb(e) order by e.ngay, e.gio_bd) from lich_cong_tac e where e.ngay between p_tu and p_den), '[]'::jsonb),
    'tp', coalesce((select jsonb_agg(jsonb_build_object('lich_id', t.lich_id, 'nguoi_id', t.nguoi_id))
            from lich_cong_tac_tp t join lich_cong_tac e on e.id = t.lich_id where e.ngay between p_tu and p_den), '[]'::jsonb),
    'tk', coalesce((select jsonb_agg(jsonb_build_object('lich_id', k.lich_id, 'khoa_id', k.khoa_id))
            from lich_cong_tac_khoa k join lich_cong_tac e on e.id = k.lich_id where e.ngay between p_tu and p_den), '[]'::jsonb))
$$;
revoke all on function public.lich_truc_mo(date) from public, anon;
revoke all on function public.lich_ct_mo(date, date) from public, anon;
grant execute on function public.lich_truc_mo(date) to authenticated;
grant execute on function public.lich_ct_mo(date, date) to authenticated;

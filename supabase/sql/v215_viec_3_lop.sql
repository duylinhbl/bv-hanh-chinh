-- v215: màn Việc tách 3 lớp — gom lượt hỏi máy chủ.
-- Cả 4 hàm chạy bằng quyền người gọi (SECURITY INVOKER) nên luật RLS của viec, viec_phoi_hop,
-- cap_nhat_hien_trang, nguoi_dung, loai_viec giữ nguyên; trigger thông báo/nhật ký vẫn chạy như cũ.

-- Danh sách việc cả năm: 'toi' = việc mình nhận + việc mình phối hợp; 'giao' = mọi việc mình xem được.
-- Trước: 2 lượt song song (viec + viec_phoi_hop). Nay 1.
create or replace function public.viec_ds(p_pv text)
returns jsonb language sql stable security invoker set search_path = public as $$
  with toi as (select id from nd_hien_tai())
  select jsonb_build_object(
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id) from (
        select * from viec where trang_thai <> 'huy'
          and (p_pv <> 'toi' or nguoi_nhan = (select id from toi))
        order by han nulls last limit 500) v), '[]'::jsonb),
    'ph', case when p_pv = 'toi' then coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
        where p.nguoi_id = (select id from toi)), '[]'::jsonb) else '[]'::jsonb end)
$$;

-- Mở chi tiết một việc: việc + các lần cập nhật + người phối hợp. Trước: 3 lượt. Nay 1.
create or replace function public.viec_mo(p_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'viec', (select to_jsonb(v) from viec v where v.id = p_id),
    'cn', coalesce((select jsonb_agg(to_jsonb(c) order by c.gio_bam desc) from cap_nhat_hien_trang c where c.viec_id = p_id), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(p.nguoi_id) from viec_phoi_hop p where p.viec_id = p_id), '[]'::jsonb))
$$;

-- Form giao việc: người nhận + loại việc. Trước: 2 lượt. Nay 1 (app giữ 10 phút).
create or replace function public.viec_form()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'nguoi', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'chuc_vu', n.chuc_vu,
        'khoa_phong', case when k.id is null then null else jsonb_build_object('ten', k.ten) end) order by n.ho_ten)
      from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.hoat_dong), '[]'::jsonb),
    'loai', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'nhom', l.nhom, 'ten', l.ten, 'buoc', l.buoc, 'can_cu', l.can_cu) order by l.thu_tu)
      from loai_viec l where l.hoat_dong), '[]'::jsonb))
$$;

-- Giao việc: tạo việc + người phối hợp trong MỘT giao dịch, trả luôn số máy bật thông báo của người nhận.
-- Trước: chèn việc, chèn phối hợp (lỗi thì việc đã tạo mà thiếu người), hỏi so_may_push = 3 lượt nối đuôi. Nay 1.
create or replace function public.giao_viec(p_id uuid, p_tieu_de text, p_mo_ta text, p_nguoi_nhan uuid, p_han timestamptz,
  p_uu_tien smallint, p_loai_viec_id bigint, p_thu_muc_dc text, p_cac_buoc jsonb, p_file_path text, p_file_ten text, p_phoi_hop uuid[])
returns jsonb language plpgsql security invoker set search_path = public as $$
declare v_toi uuid := (select id from nd_hien_tai());
begin
  if v_toi is null then raise exception 'Chưa đăng nhập'; end if;
  if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;
  if p_nguoi_nhan is null then raise exception 'Chọn người nhận'; end if;
  if coalesce(array_length(p_phoi_hop, 1), 0) > 5 then raise exception 'Tối đa 5 người phối hợp'; end if;
  insert into viec (id, tieu_de, mo_ta, nguoi_giao, nguoi_nhan, han, uu_tien, loai_viec_id, thu_muc_dc, cac_buoc, file_path, file_ten)
  values (p_id, btrim(p_tieu_de), p_mo_ta, v_toi, p_nguoi_nhan, p_han, coalesce(p_uu_tien, 1), p_loai_viec_id, p_thu_muc_dc, p_cac_buoc, p_file_path, p_file_ten);
  insert into viec_phoi_hop (viec_id, nguoi_id)
    select p_id, x from unnest(coalesce(p_phoi_hop, '{}')) x where x <> p_nguoi_nhan and x <> v_toi group by x;
  return jsonb_build_object('id', p_id, 'so_may', case when p_nguoi_nhan = v_toi then null else so_may_push(p_nguoi_nhan) end);
end $$;

revoke all on function public.viec_ds(text) from public, anon;
revoke all on function public.viec_mo(uuid) from public, anon;
revoke all on function public.viec_form() from public, anon;
revoke all on function public.giao_viec(uuid, text, text, uuid, timestamptz, smallint, bigint, text, jsonb, text, text, uuid[]) from public, anon;
grant execute on function public.viec_ds(text), public.viec_mo(uuid), public.viec_form(),
  public.giao_viec(uuid, text, text, uuid, timestamptz, smallint, bigint, text, jsonb, text, text, uuid[]) to authenticated;

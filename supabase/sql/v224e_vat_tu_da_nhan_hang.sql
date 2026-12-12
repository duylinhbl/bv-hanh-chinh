-- v224e — Chỗ hổng 7: sau "Phòng đã duyệt" không có bước khoa xác nhận đã nhận hàng.
-- Không thêm trạng thái mới (vpp_tong_hop / vpp_phan_bo / vpp_phieu_cap_phat đều lọc 'da_duyet', thêm trạng thái là vỡ 3 hàm đó).
-- Thay vào đó đơn đã duyệt có thêm 3 cột nhận hàng. Khoa bấm "Đã nhận hàng" (ghi chú thiếu/sai nếu có).
-- Có ghi chú thiếu/sai thì báo ngay phòng TCHC. Đã nhận rồi thì đơn đứng yên: không bỏ duyệt, không xoá, không nhận lại
-- (riêng quản trị vẫn sửa được để chữa sai sót).

alter table public.vpp_dang_ky
  add column if not exists nhan_hang_luc timestamptz,
  add column if not exists nguoi_nhan_hang uuid references public.nguoi_dung(id),
  add column if not exists nhan_hang_ghi text;

-- Luật thuần: trả lời lỗi (text) hoặc null nếu được xác nhận
create or replace function public.vpp_nhan_hang_loi(p_tt text, p_da_nhan boolean, p_dung_khoa boolean, p_duoc_len boolean)
returns text language sql immutable set search_path = public as $$
  select case when not (p_dung_khoa and p_duoc_len) then 'Chỉ người lên vật tư của khoa này mới xác nhận nhận hàng được'
              when p_da_nhan then 'Khoa đã xác nhận nhận hàng cho đơn này rồi'
              when p_tt <> 'da_duyet' then 'Phòng chưa duyệt đơn nên chưa có hàng để nhận'
              else null end
$$;

create or replace function public.vpp_da_nhan_hang(p_don uuid, p_ghi text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare d vpp_dang_ky%rowtype; me uuid; loi text; ghi text := nullif(trim(coalesce(p_ghi,'')), ''); tk text; th text;
begin
  select id into me from nd_hien_tai();
  select * into d from vpp_dang_ky where id = p_don for update;
  if not found then raise exception 'Không tìm thấy đơn'; end if;
  loi := vpp_nhan_hang_loi(d.trang_thai, d.nhan_hang_luc is not null, d.khoa_phong_id = khoa_toi(), duoc_len_vt());
  if loi is not null then raise exception '%', loi using errcode = '42501'; end if;
  update vpp_dang_ky set nhan_hang_luc = now(), nguoi_nhan_hang = me, nhan_hang_ghi = left(ghi, 500) where id = p_don;
  insert into nhat_ky(nguoi_id, hanh_dong, doi_tuong, doi_tuong_id, chi_tiet)
    values (me, 'vpp_da_nhan_hang', 'vpp_dang_ky', p_don::text, jsonb_build_object('ghi', ghi));
  if ghi is not null then
    select kp.ten into tk from khoa_phong kp where kp.id = d.khoa_phong_id;
    select to_char(thang, 'MM/YYYY') into th from vpp_ky where id = d.ky_id;
    perform gui_push(array(select id from nguoi_dung where hoat_dong and (la_quan_tri or vai_tro = 'tchc' or nhap_tc)),
      '📦 ' || coalesce(tk, 'Khoa') || ' báo hàng vật tư ' || th || ' chưa đủ/sai', left(ghi, 140), './?t=vt', 'vtnh-' || p_don);
  end if;
end $$;

-- Đã nhận hàng thì đơn đứng yên (trừ quản trị)
create or replace function public.tg_vpp_khoa_sau_nhan()
returns trigger language plpgsql set search_path to 'public' as $$
begin
  if old.nhan_hang_luc is null or coalesce((select la_quan_tri from nd_hien_tai()), false) then
    return coalesce(new, old); end if;
  if tg_op = 'DELETE' then raise exception 'Khoa đã xác nhận nhận hàng, không xoá đơn được' using errcode = '42501'; end if;
  if new.trang_thai is distinct from old.trang_thai or new.nhan_hang_luc is distinct from old.nhan_hang_luc
     or new.nguoi_nhan_hang is distinct from old.nguoi_nhan_hang or new.nhan_hang_ghi is distinct from old.nhan_hang_ghi then
    raise exception 'Khoa đã xác nhận nhận hàng, đơn không đổi được nữa' using errcode = '42501'; end if;
  return new;
end $$;
drop trigger if exists vpp_khoa_sau_nhan on public.vpp_dang_ky;
create trigger vpp_khoa_sau_nhan before update or delete on public.vpp_dang_ky
  for each row execute function public.tg_vpp_khoa_sau_nhan();

do $$
begin
  assert vpp_nhan_hang_loi('da_duyet', false, true, true) is null, 'đơn đã duyệt, đúng khoa: nhận được';
  assert vpp_nhan_hang_loi('da_gui', false, true, true) like 'Phòng chưa duyệt%', 'chưa duyệt: chưa nhận';
  assert vpp_nhan_hang_loi('da_duyet', true, true, true) like '%rồi', 'nhận rồi: không nhận lại';
  assert vpp_nhan_hang_loi('da_duyet', false, false, true) like 'Chỉ người lên vật tư%', 'khoa khác: không được';
  assert vpp_nhan_hang_loi('da_duyet', false, true, false) like 'Chỉ người lên vật tư%', 'người không lên vật tư: không được';
  assert exists(select 1 from pg_trigger where tgname='vpp_khoa_sau_nhan'), 'đã gắn chốt sau nhận hàng';
  assert (select count(*) from information_schema.columns where table_name='vpp_dang_ky' and column_name like '%nhan_hang%') = 3, 'đủ 3 cột nhận hàng';
end $$;

-- HOÀN TÁC: drop trigger vpp_khoa_sau_nhan on public.vpp_dang_ky; drop function tg_vpp_khoa_sau_nhan();
--   drop function vpp_da_nhan_hang(uuid,text); drop function vpp_nhan_hang_loi(text,boolean,boolean,boolean);
--   (3 cột nhận hàng để lại cũng vô hại; muốn bỏ hẳn: alter table vpp_dang_ky drop column nhan_hang_luc, drop column nguoi_nhan_hang, drop column nhan_hang_ghi)

-- (v224e2) khóa ngoại phải có index — kiem_thu A7
create index if not exists vpp_dang_ky_nguoi_nhan_hang_idx on public.vpp_dang_ky(nguoi_nhan_hang);

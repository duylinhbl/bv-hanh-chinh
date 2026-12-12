-- v224a — Chỗ hổng 1 (rà quy trình 12/12): người NHẬN việc sửa được mọi cột của việc
-- (chính sách viec_sua chỉ có USING, không giới hạn cột) → tự dời hạn, đổi tên người giao rồi tự đóng việc.
-- Luật mới (chặn ở máy chủ, giao diện chỉ ẩn nút):
--   * Người giao: sửa được hết như cũ.
--   * Người nhận (việc người khác giao): chỉ được đổi trạng thái (trừ đóng — đã có trigger riêng),
--     các bước, tệp đính kèm, mẫu/loại văn bản soạn; ĐẶT hạn khi việc CHƯA có hạn.
--     Không được: dời hạn đã đặt, đổi người giao/người nhận, tiêu đề, mô tả, ưu tiên, cờ tự giao, ngày tạo, phiếu.
--   * Không có người đăng nhập (cron, hàm hệ thống): không chặn.
-- Phần luật là hàm thuần viec_cot_bi_chan(cu, moi, toi) để tự kiểm được; trigger chỉ gọi nó.

create or replace function public.viec_cot_bi_chan(cu public.viec, moi public.viec, toi uuid)
returns text language sql immutable set search_path = public as $$
  select case
    when toi is null or toi = cu.nguoi_giao then null
    when moi.nguoi_giao is distinct from cu.nguoi_giao or moi.nguoi_nhan is distinct from cu.nguoi_nhan
      then 'Chỉ người giao được đổi người giao/người nhận'
    when cu.han is not null and moi.han is distinct from cu.han
      then 'Chỉ người giao được dời hạn. Cần dời hạn thì nhắn người giao.'
    when moi.tieu_de is distinct from cu.tieu_de or moi.mo_ta is distinct from cu.mo_ta
      or moi.uu_tien is distinct from cu.uu_tien or moi.tu_giao is distinct from cu.tu_giao
      or moi.tao_luc is distinct from cu.tao_luc or moi.phieu_id is distinct from cu.phieu_id
      or moi.can_giao_lai is distinct from cu.can_giao_lai
      then 'Chỉ người giao được sửa nội dung việc'
    else null end
$$;

create or replace function public.tg_viec_bao_ve_cot()
returns trigger language plpgsql set search_path = public as $$
declare loi text;
begin
  loi := viec_cot_bi_chan(old, new, (select id from nd_hien_tai()));
  if loi is not null then raise exception '%', loi using errcode = '42501'; end if;
  return new;
end $$;

drop trigger if exists viec_bao_ve_cot on public.viec;
create trigger viec_bao_ve_cot before update on public.viec
  for each row execute function public.tg_viec_bao_ve_cot();

-- Tự kiểm luật
do $$
declare v public.viec; m public.viec; g uuid := gen_random_uuid(); n uuid := gen_random_uuid(); x uuid := gen_random_uuid();
begin
  v.id := gen_random_uuid(); v.nguoi_giao := g; v.nguoi_nhan := n; v.han := now() + interval '1 day';
  v.tieu_de := 'A'; v.trang_thai := 'moi';
  m := v; m.han := now() + interval '3 day';
  assert viec_cot_bi_chan(v, m, g) is null, 'người giao dời hạn được';
  assert viec_cot_bi_chan(v, m, n) like 'Chỉ người giao được dời hạn%', 'người nhận KHÔNG dời hạn đã đặt';
  assert viec_cot_bi_chan(v, m, null) is null, 'cron không bị chặn';
  m := v; m.nguoi_giao := n;
  assert viec_cot_bi_chan(v, m, n) like 'Chỉ người giao được đổi người%', 'người nhận KHÔNG đổi người giao';
  m := v; m.nguoi_nhan := x;
  assert viec_cot_bi_chan(v, m, n) is not null, 'người nhận KHÔNG chuyển việc cho người khác';
  m := v; m.trang_thai := 'cho_xac_nhan'; m.cac_buoc := '[{"ten":"x"}]'; m.file_path := 'a/b'; m.loai_viec_id := 15;
  assert viec_cot_bi_chan(v, m, n) is null, 'người nhận đổi trạng thái, bước, tệp, loại văn bản được';
  m := v; m.tieu_de := 'B';
  assert viec_cot_bi_chan(v, m, n) like 'Chỉ người giao được sửa nội dung%', 'người nhận KHÔNG sửa tiêu đề';
  v.han := null; m := v; m.han := now() + interval '2 day';
  assert viec_cot_bi_chan(v, m, n) is null, 'việc chưa có hạn: người nhận đặt hạn được';
  v.nguoi_nhan := g; m := v; m.han := now();
  assert viec_cot_bi_chan(v, m, g) is null, 'việc tự giao: tự đổi gì cũng được';
end $$;

-- HOÀN TÁC:
-- drop trigger if exists viec_bao_ve_cot on public.viec;
-- drop function if exists public.tg_viec_bao_ve_cot(); drop function if exists public.viec_cot_bi_chan(public.viec, public.viec, uuid);

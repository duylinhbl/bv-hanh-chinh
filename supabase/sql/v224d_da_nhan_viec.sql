-- v224d — Chỗ hổng 4: không có bước "đã nhận việc", người giao không biết người nhận đã thấy việc chưa.
-- App (v224d): người nhận mở việc "Mới" thấy nút "Đã nhận việc" → ghi 1 dòng cập nhật, việc sang "Đang làm".
-- Máy chủ: khi việc chuyển Mới → Đang làm do NGƯỜI NHẬN bấm (việc giao cho người khác), báo ngay cho người giao.
-- Luật chọn ai được báo là hàm thuần để tự kiểm.

create or replace function public.viec_bao_da_nhan(cu_tt text, moi_tt text, giao uuid, nhan uuid, toi uuid)
returns uuid language sql immutable set search_path = public as $$
  select case when cu_tt = 'moi' and moi_tt = 'dang_lam' and giao is not null and giao is distinct from nhan
                   and toi is not distinct from nhan then giao end
$$;

create or replace function public.tg_viec_da_nhan()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare ng uuid; tn text;
begin
  ng := viec_bao_da_nhan(old.trang_thai::text, new.trang_thai::text, new.nguoi_giao, new.nguoi_nhan,
                         (select id from nd_hien_tai()));
  if ng is null then return new; end if;
  select ho_ten into tn from nguoi_dung where id = new.nguoi_nhan;
  perform gui_push(array[ng], '✋ ' || coalesce(tn, 'Người nhận') || ' đã nhận việc', left(new.tieu_de, 100),
                   './?v=' || new.id, 'viec-' || new.id);
  return new;
end $$;

drop trigger if exists viec_da_nhan on public.viec;
create trigger viec_da_nhan after update of trang_thai on public.viec
  for each row when (old.trang_thai is distinct from new.trang_thai) execute function public.tg_viec_da_nhan();

do $$
declare g uuid := gen_random_uuid(); n uuid := gen_random_uuid();
begin
  assert viec_bao_da_nhan('moi','dang_lam', g, n, n) = g, 'người nhận bấm đã nhận: báo người giao';
  assert viec_bao_da_nhan('moi','dang_lam', g, g, g) is null, 'tự giao: không báo';
  assert viec_bao_da_nhan('moi','dang_lam', g, n, g) is null, 'người giao tự đổi trạng thái: không báo chính mình';
  assert viec_bao_da_nhan('cho_xac_nhan','dang_lam', g, n, g) is null, 'trả lại làm lại: không phải "đã nhận"';
  assert viec_bao_da_nhan('moi','cho_xac_nhan', g, n, n) is null, 'báo hoàn thành luôn: đã có nhắc xác nhận riêng';
  assert viec_bao_da_nhan('moi','dang_lam', null, n, n) is null, 'không có người giao: không báo';
  assert exists(select 1 from pg_trigger where tgname='viec_da_nhan' and tgrelid='public.viec'::regclass), 'đã gắn trigger';
end $$;

-- HOÀN TÁC: drop trigger viec_da_nhan on public.viec; drop function tg_viec_da_nhan(); drop function viec_bao_da_nhan(text,text,uuid,uuid,uuid);

-- v223 (12/12/2026): nhắc việc đúng giờ hạn, nhất là việc tự giao.
--
-- Lỗi thấy trong push_log/nhac_da_gui:
--  1. Việc có hạn trong ngày (vd tạo 08:51, hạn 10:15) bị đẩy ngay lúc tạo câu "Đến hạn ngày mai",
--     rồi tới giờ hạn thì im. Việc tự giao dùng như lời nhắc ("Nhắc học online 19:00") nên người dùng
--     thấy như "không có thông báo". 33/49 việc là việc tự giao.
--  2. Bấm thông báo nhắc hạn mở link ./?viec=..., app chỉ hiểu ./?v=... -> về trang chủ.
--  3. Dời hạn xong không được nhắc lại (khoá chống gửi trùng chỉ theo id việc).
--  4. Việc đã huỷ vẫn được nhắc.
--
-- Luật mới (mỗi việc tối đa 5 lần cho một mốc hạn):
--   v1d : hạn còn ≤ 24 giờ, chỉ khi việc tạo trước hạn hơn 24 giờ (việc gấp đã có push "Việc mới")
--   v30 : còn ≤ 30 phút tới hạn, hoặc vừa quá hạn dưới 15 phút (việc hạn sát giờ tạo)
--   vqh1..3 : 8 giờ sáng 3 ngày đầu quá hạn; ngày 3 báo thêm người giao rồi dừng
--   vxn : chờ xác nhận, báo người giao 1 lần
-- Khoá chống gửi trùng: ref = '<id việc>@<epoch hạn>' -> dời hạn là mốc mới, được nhắc lại.
--
-- HOÀN TÁC: chạy lại định nghĩa nhac_viec cũ (bản sao ở cuối tệp, phần chú thích) và
--   drop function public.nhac_viec_chon(timestamptz,timestamptz,text,timestamptz);
--   delete from nhac_da_gui where ref like '%@%';

create or replace function public.nhac_viec_chon(p_han timestamptz, p_tao timestamptz, p_tt text, p_luc timestamptz)
returns text language plpgsql stable set search_path to 'public' as $$
declare qh int; gio int;
begin
  if p_han is null or p_tt in ('da_dong','huy') then return null; end if;
  if p_tt = 'cho_xac_nhan' then return 'vxn'; end if;
  if p_han > p_luc then
    if p_han - p_luc <= interval '30 minutes' then return 'v30'; end if;
    if p_han - p_luc <= interval '24 hours' and p_tao <= p_han - interval '24 hours' then return 'v1d'; end if;
    return null;
  end if;
  if p_luc - p_han < interval '15 minutes' then return 'v30'; end if;
  qh  := (p_luc at time zone 'Asia/Ho_Chi_Minh')::date - (p_han at time zone 'Asia/Ho_Chi_Minh')::date;
  gio := extract(hour from p_luc at time zone 'Asia/Ho_Chi_Minh');
  if qh between 1 and 3 and gio = 8 then return 'vqh'||qh; end if;
  return null;
end $$;

create or replace function public.nhac_viec()
returns void language plpgsql security definer set search_path to 'public' as $$
-- v223: xem supabase/sql/v223_nhac_viec_dung_gio.sql. Quyết định ở nhac_viec_chon (hàm thuần, có kiểm thử).
declare r record; k text; t text; n text; ref text; ds uuid[]; phut int;
        vn timestamp := (now() at time zone 'Asia/Ho_Chi_Minh');
begin
  for r in select v.id, v.tieu_de, v.han, v.tao_luc, v.nguoi_nhan, v.nguoi_giao, v.trang_thai::text tt from viec v
    where v.han is not null and v.trang_thai not in ('da_dong','huy')
      and v.han <= now() + interval '24 hours'
      and v.han >  now() - interval '4 days' loop
    k := nhac_viec_chon(r.han, r.tao_luc, r.tt, now());
    if k is null then continue; end if;
    ref := r.id::text || '@' || floor(extract(epoch from r.han))::bigint;
    if exists(select 1 from nhac_da_gui g where g.loai=k and g.ref=ref) then continue; end if;

    if k = 'vxn' then ds := array[r.nguoi_giao];
    elsif k = 'vqh3' then ds := array(select distinct x from unnest(array[r.nguoi_nhan,r.nguoi_giao]) x where x is not null);
    else ds := array[r.nguoi_nhan]; end if;

    phut := ceil(extract(epoch from (r.han - now()))/60);
    t := case
      when k = 'vxn'  then '✔ Chờ anh/chị xác nhận hoàn thành: '
      when k = 'vqh3' then '⚠️ Quá hạn 3 ngày (nhắc lần cuối): '
      when k like 'vqh%' then '⚠️ Việc quá hạn: '
      when k = 'v30' and phut > 0 then '⏰ Còn ' || phut || ' phút: '
      when k = 'v30' then '⏰ Đến hạn: '
      when (r.han at time zone 'Asia/Ho_Chi_Minh')::date = vn::date then '📌 Hạn hôm nay: '
      else '📌 Hạn ngày mai: ' end || left(r.tieu_de,80);
    n := 'Hạn ' || to_char(r.han at time zone 'Asia/Ho_Chi_Minh','HH24:MI DD/MM/YYYY');

    perform gui_push(ds, t, n, './?v='||r.id, 'viec-'||r.id);
    insert into nhac_da_gui(loai,ref) values(k, ref);
  end loop;
end $$;

-- Đánh dấu các lần đã nhắc theo khoá mới để việc đang chạy không bị nhắc lại do đổi khoá
insert into nhac_da_gui(loai, ref)
select g.loai, v.id::text || '@' || floor(extract(epoch from v.han))::bigint
from nhac_da_gui g join viec v on v.id::text = g.ref
where v.han is not null and g.loai in ('v1d','vqh1','vqh2','vqh3','vxn')
on conflict do nothing;
-- Việc đã từng được nhắc "đến hạn ngày mai" kiểu cũ trong 30 phút cuối thì coi như đã có v30, khỏi đẩy dồn
insert into nhac_da_gui(loai, ref)
select 'v30', v.id::text || '@' || floor(extract(epoch from v.han))::bigint
from viec v where v.han is not null and v.han < now()
on conflict do nothing;

-- Tự kiểm: sai là huỷ cả bản cập nhật
do $$
declare b timestamptz := '2026-12-14 03:00:00+00'; -- 10:00 VN thứ Hai
begin
  assert nhac_viec_chon(b + interval '2 hours', b - interval '1 hour', 'moi', b) is null, 'việc tạo trong ngày, còn 2 giờ: chưa nhắc';
  assert nhac_viec_chon(b + interval '20 minutes', b - interval '1 hour', 'moi', b) = 'v30', 'còn 20 phút: v30';
  assert nhac_viec_chon(b - interval '5 minutes', b - interval '10 minutes', 'dang_lam', b) = 'v30', 'vừa quá 5 phút: v30';
  assert nhac_viec_chon(b - interval '20 minutes', b - interval '1 hour', 'moi', b) is null, 'quá 20 phút trong ngày: im';
  assert nhac_viec_chon(b + interval '10 hours', b - interval '3 days', 'moi', b) = 'v1d', 'việc dài, còn 10 giờ: v1d';
  assert nhac_viec_chon(b + interval '10 hours', b - interval '5 hours', 'moi', b) is null, 'việc gấp, còn 10 giờ: không v1d';
  assert nhac_viec_chon(b + interval '30 hours', b - interval '3 days', 'moi', b) is null, 'còn 30 giờ: chưa';
  assert nhac_viec_chon('2026-12-13 03:00+00', b - interval '5 days', 'moi', '2026-12-14 01:05+00') = 'vqh1', '8 giờ sáng quá hạn 1 ngày: vqh1';
  assert nhac_viec_chon('2026-12-13 03:00+00', b - interval '5 days', 'moi', '2026-12-14 03:05+00') is null, '10 giờ sáng: không nhắc quá hạn';
  assert nhac_viec_chon('2026-12-10 03:00+00', b - interval '9 days', 'moi', '2026-12-14 01:05+00') is null, 'quá 4 ngày: dừng';
  assert nhac_viec_chon(b + interval '20 minutes', b - interval '1 hour', 'huy', b) is null, 'việc huỷ: không nhắc';
  assert nhac_viec_chon(b + interval '20 minutes', b - interval '1 hour', 'da_dong', b) is null, 'việc đóng: không nhắc';
  assert nhac_viec_chon(b + interval '5 days', b - interval '1 hour', 'cho_xac_nhan', b) = 'vxn', 'chờ xác nhận: vxn';
end $$;

-- ===== BẢN CŨ (v209) ĐỂ HOÀN TÁC =====
-- create or replace function public.nhac_viec() returns void language plpgsql security definer set search_path to 'public' as $f$
-- declare r record; k text; t text; n text; ds uuid[]; qh int; vn timestamp := (now() at time zone 'Asia/Ho_Chi_Minh');
-- begin
--   for r in select v.id, v.tieu_de, v.han, v.nguoi_nhan, v.nguoi_giao, v.trang_thai from viec v
--     where v.han is not null and v.trang_thai <> 'da_dong' and v.han <= now() + interval '24 hours' and v.han > now() - interval '4 days' loop
--     qh := (vn::date - (r.han at time zone 'Asia/Ho_Chi_Minh')::date);
--     if r.trang_thai = 'cho_xac_nhan' then k := 'vxn';
--     elsif qh >= 1 then k := case when qh <= 3 and extract(hour from vn) = 8 then 'vqh'||qh end;
--     elsif r.han > now() then k := 'v1d'; end if;
--     if k is null then continue; end if;
--     if exists(select 1 from nhac_da_gui g where g.loai=k and g.ref=r.id::text) then continue; end if;
--     if r.trang_thai = 'cho_xac_nhan' then ds := array[r.nguoi_giao];
--     elsif k = 'vqh3' then ds := array(select distinct x from unnest(array[r.nguoi_nhan,r.nguoi_giao]) x where x is not null);
--     else ds := array[r.nguoi_nhan]; end if;
--     t := case when k='vxn' then '✔ Chờ anh/chị xác nhận hoàn thành: ' when k='vqh3' then '⚠️ Quá hạn 3 ngày (nhắc lần cuối): '
--       when k like 'vqh%' then '⚠️ Việc quá hạn: ' else '📌 Đến hạn ngày mai: ' end || left(r.tieu_de,80);
--     n := 'Hạn ' || to_char(r.han at time zone 'Asia/Ho_Chi_Minh','HH24:MI DD/MM/YYYY');
--     perform gui_push(ds, t, n, './?viec='||r.id, 'viec-'||r.id);
--     insert into nhac_da_gui(loai,ref) values(k, r.id::text);
--   end loop;
-- end $f$;

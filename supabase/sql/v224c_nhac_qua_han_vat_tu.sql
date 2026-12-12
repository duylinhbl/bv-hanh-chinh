-- v224c — Chỗ hổng 3 + 6 (rà quy trình 12/12).
-- (3) Việc quá hạn > 3 ngày thì im luôn (7 việc đang như vậy), người giao không có bảng tổng hợp.
--     Mới: người nhận được nhắc tiếp mỗi 3 ngày (ngày 6, 9, … tới 30) lúc 8 giờ sáng;
--     người giao (việc giao cho người khác) nhận 1 tin tổng hợp mỗi sáng 8 giờ nếu có việc quá hạn > 3 ngày.
-- (6) Vật tư: không nhắc trước hạn đăng ký, không tự khoá khi tới hạn.
--     Mới: 8 giờ sáng các ngày còn 3, 1, 0 ngày tới hạn → nhắc người được nộp đơn của khoa CHƯA gửi đơn;
--     qua hạn → tự khoá kỳ 1 LẦN (mở lại tay thì không khoá lại nữa) và báo phòng TCHC số khoa đã/chưa gửi.
-- Tất cả chạy trong nhac_viec() (cron 10 phút), chống gửi trùng bằng nhac_da_gui. Luật chọn là hàm thuần để tự kiểm.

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
  if gio <> 8 then return null; end if;
  if qh between 1 and 3 then return 'vqh'||qh; end if;
  if qh between 4 and 30 and qh % 3 = 0 then return 'vqh'||qh; end if;   -- v224c: nhắc tiếp mỗi 3 ngày
  return null;
end $$;

-- Ngày nhắc vật tư: còn 3, 1, 0 ngày tới hạn → 'vt3','vt1','vt0'; qua hạn → 'khoa'; còn lại null
create or replace function public.nhac_vat_tu_chon(p_han date, p_hom date)
returns text language sql immutable set search_path = public as $$
  select case when p_han is null then null
              when p_hom > p_han then 'khoa'
              when p_han - p_hom in (3,1,0) then 'vt' || (p_han - p_hom)
              else null end
$$;

create or replace function public.nhac_vat_tu()
returns void language plpgsql security definer set search_path to 'public' as $$
declare k record; c text; ds uuid[]; da int; tong int; thang text;
        hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  for k in select * from vpp_ky where trang_thai = 'mo' and han_dang_ky is not null loop
    c := nhac_vat_tu_chon(k.han_dang_ky, hom);
    if c is null then continue; end if;
    thang := to_char(k.thang, 'MM/YYYY');
    if c = 'khoa' then
      if exists(select 1 from nhac_da_gui where loai='vtkhoa' and ref=k.id::text) then continue; end if;  -- đã tự khoá 1 lần
      select count(*) filter (where d.trang_thai in ('da_gui','da_duyet')), count(*)
        into da, tong from vpp_khoa vk left join vpp_dang_ky d on d.ky_id = k.id and d.khoa_phong_id = vk.khoa_phong_id;
      update vpp_ky set trang_thai = 'khoa', khoa_luc = now(),
        ghi_chu = trim(coalesce(ghi_chu,'') || ' Tự khoá khi quá hạn đăng ký ' || to_char(k.han_dang_ky,'DD/MM') || '.')
        where id = k.id;
      insert into nhac_da_gui(loai, ref) values('vtkhoa', k.id::text) on conflict do nothing;
      ds := array(select id from nguoi_dung where hoat_dong and (la_quan_tri or vai_tro = 'tchc' or nhap_tc));
      perform gui_push(ds, '📦 Kỳ vật tư ' || thang || ' đã tự khoá',
        da || '/' || tong || ' khoa đã gửi đơn. Cần cho khoa nộp muộn thì mở lại kỳ trong mục Tôi → Quản lý kỳ vật tư.',
        './?t=vt', 'vtkhoa-' || k.id);
    else
      -- người được nộp đơn của các khoa CHƯA gửi đơn
      for ds in
        select array_agg(n.id) from vpp_khoa vk
          join nguoi_dung n on n.khoa_phong_id = vk.khoa_phong_id and n.hoat_dong and coalesce(n.duoc_nop_don,false)
          left join vpp_dang_ky d on d.ky_id = k.id and d.khoa_phong_id = vk.khoa_phong_id
         where coalesce(d.trang_thai,'chua_lap') not in ('da_gui','da_duyet')
           and not exists(select 1 from nhac_da_gui g where g.loai = c and g.ref = k.id::text and g.nguoi_id = n.id)
      loop
        if ds is null then continue; end if;
        perform gui_push(ds, case when c = 'vt0' then '📦 Hôm nay hết hạn đăng ký vật tư ' || thang
                                  else '📦 Còn ' || substr(c,3) || ' ngày đăng ký vật tư ' || thang end,
          'Khoa chưa gửi đơn. Hạn ' || to_char(k.han_dang_ky,'DD/MM') || ', quá hạn kỳ sẽ tự khoá.', './?t=vt', 'vt-' || k.id);
        insert into nhac_da_gui(loai, ref, nguoi_id) select c, k.id::text, unnest(ds) on conflict do nothing;
      end loop;
    end if;
  end loop;
end $$;

-- Tổng hợp việc quá hạn > 3 ngày cho NGƯỜI GIAO, 1 tin mỗi sáng 8 giờ
create or replace function public.nhac_qua_han_tong_hop()
returns void language plpgsql security definer set search_path to 'public' as $$
declare r record; ngay text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD');
begin
  for r in select v.nguoi_giao, count(*) so, string_agg(left(v.tieu_de,40), '; ' order by v.han) filter (where true) ds
             from viec v
            where v.trang_thai not in ('da_dong','huy') and v.han < now() - interval '3 days'
              and v.nguoi_giao is distinct from v.nguoi_nhan and v.nguoi_giao is not null
            group by v.nguoi_giao loop
    if exists(select 1 from nhac_da_gui where loai='tqh' and ref=ngay and nguoi_id=r.nguoi_giao) then continue; end if;
    perform gui_push(array[r.nguoi_giao], '📋 ' || r.so || ' việc anh/chị giao đã quá hạn hơn 3 ngày',
      left(r.ds, 140), './?t=giao', 'tqh');
    insert into nhac_da_gui(loai, ref, nguoi_id) values('tqh', ngay, r.nguoi_giao) on conflict do nothing;
  end loop;
end $$;

create or replace function public.nhac_viec()
returns void language plpgsql security definer set search_path to 'public' as $$
declare r record; k text; t text; n text; ref text; ds uuid[]; phut int; qh int;
        vn timestamp := (now() at time zone 'Asia/Ho_Chi_Minh');
begin
  for r in select v.id, v.tieu_de, v.han, v.tao_luc, v.nguoi_nhan, v.nguoi_giao, v.trang_thai::text tt from viec v
    where v.han is not null and v.trang_thai not in ('da_dong','huy')
      and v.han <= now() + interval '24 hours'
      and v.han >  now() - interval '31 days' loop
    k := nhac_viec_chon(r.han, r.tao_luc, r.tt, now());
    if k is null then continue; end if;
    ref := r.id::text || '@' || floor(extract(epoch from r.han))::bigint;
    if exists(select 1 from nhac_da_gui g where g.loai=k and g.ref=ref) then continue; end if;

    if k = 'vxn' then ds := array[r.nguoi_giao];
    elsif k = 'vqh3' then ds := array(select distinct x from unnest(array[r.nguoi_nhan,r.nguoi_giao]) x where x is not null);
    else ds := array[r.nguoi_nhan]; end if;

    phut := ceil(extract(epoch from (r.han - now()))/60);
    qh := case when k like 'vqh%' then substr(k,4)::int end;
    t := case
      when k = 'vxn'  then '✔ Chờ anh/chị xác nhận hoàn thành: '
      when qh >= 3 then '⚠️ Quá hạn ' || qh || ' ngày: '
      when k like 'vqh%' then '⚠️ Việc quá hạn: '
      when k = 'v30' and phut > 0 then '⏰ Còn ' || phut || ' phút: '
      when k = 'v30' then '⏰ Đến hạn: '
      when (r.han at time zone 'Asia/Ho_Chi_Minh')::date = vn::date then '📌 Hạn hôm nay: '
      else '📌 Hạn ngày mai: ' end || left(r.tieu_de,80);
    n := 'Hạn ' || to_char(r.han at time zone 'Asia/Ho_Chi_Minh','HH24:MI DD/MM/YYYY');

    perform gui_push(ds, t, n, './?v='||r.id, 'viec-'||r.id);
    insert into nhac_da_gui(loai,ref) values(k, ref);
  end loop;
  if extract(hour from vn) = 8 then
    perform nhac_qua_han_tong_hop();
    perform nhac_vat_tu();
  end if;
end $$;

do $$
declare b timestamptz := '2026-12-14 01:05:00+00'; -- 8:05 VN
begin
  assert nhac_viec_chon('2026-12-13 03:00+00', b - interval '9 days', 'moi', b) = 'vqh1', 'quá hạn 1 ngày: vqh1';
  assert nhac_viec_chon('2026-12-11 03:00+00', b - interval '9 days', 'moi', b) = 'vqh3', 'quá hạn 3 ngày: vqh3';
  assert nhac_viec_chon('2026-12-10 03:00+00', b - interval '9 days', 'moi', b) is null, 'quá hạn 4 ngày: im';
  assert nhac_viec_chon('2026-12-08 03:00+00', b - interval '19 days', 'moi', b) = 'vqh6', 'quá hạn 6 ngày: nhắc tiếp';
  assert nhac_viec_chon('2026-11-14 03:00+00', b - interval '49 days', 'moi', b) = 'vqh30', 'quá hạn 30 ngày: nhắc lần cuối';
  assert nhac_viec_chon('2026-11-11 03:00+00', b - interval '49 days', 'moi', b) is null, 'quá hạn 33 ngày: thôi';
  assert nhac_viec_chon('2026-12-08 03:00+00', b - interval '19 days', 'moi', b + interval '2 hours') is null, 'không phải 8 giờ: im';
  assert nhac_viec_chon(b + interval '20 minutes', b - interval '1 hour', 'moi', b) = 'v30', 'v223 giữ nguyên: còn 20 phút';
  assert nhac_vat_tu_chon('2026-12-20', '2026-12-17') = 'vt3', 'còn 3 ngày';
  assert nhac_vat_tu_chon('2026-12-20', '2026-12-18') is null, 'còn 2 ngày: im';
  assert nhac_vat_tu_chon('2026-12-20', '2026-12-19') = 'vt1', 'còn 1 ngày';
  assert nhac_vat_tu_chon('2026-12-20', '2026-12-20') = 'vt0', 'hôm nay hết hạn';
  assert nhac_vat_tu_chon('2026-12-20', '2026-12-21') = 'khoa', 'qua hạn: khoá';
  assert nhac_vat_tu_chon(null, '2026-12-21') is null, 'không đặt hạn: không làm gì';
end $$;

-- HOÀN TÁC: chạy lại phần định nghĩa nhac_viec_chon + nhac_viec trong supabase/sql/v223_nhac_viec_dung_gio.sql
-- (nhac_viec cũ không gọi 2 hàm mới, để nguyên chúng cũng vô hại). Kỳ vật tư bị tự khoá: mở lại tay.

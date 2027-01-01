-- 1.0.0 (bản gom đầu năm 2027): KỲ VẬT TƯ THEO THÁNG. Anh Linh 01/01/2027 11:18: "Ụa vật tư tháng 01 sao ko mở ra vậy?";
-- 11:24: "Sao bị khóa vậy? Tìm nguyên nhân và khắc phục ngay, khóa tháng trước ko dính đến tháng sau."
-- Nguyên nhân: kỳ 01/2027 tạo sẵn từ 06/12/2026 (kỳ đầu chạy app), 07/12 bị khoá tay để khoa thấy kỳ 12/2026 (màn khoa lấy
-- "kỳ đang mở mới nhất", hai kỳ cùng mở thì khoa thấy kỳ tháng sau). Sang tháng 01 không ai mở lại, app không tự tạo kỳ mới,
-- nên khoa chỉ thấy kỳ đã khoá. Dữ liệu đã mở lại tay 01/01/2027 11:24 (/srv/qlhc/chuyen/vt_0101/).
--   1. thang_nay(): ngày 01 của tháng hiện tại theo giờ Việt Nam.
--   2. vpp_tao_ky(p_thang, p_han): phần tạo kỳ tách khỏi vpp_mo_ky (chép giá kỳ trước, chép định mức sang năm mới).
--      Hạn đăng ký không ghi thì lấy ngày 20 của tháng (như kỳ 12/2026, 01/2027). Chỉ máy chủ gọi được.
--      vpp_mo_ky giữ nguyên tham số và kiểm quyền, gọi vpp_tao_ky.
--   3. vpp_tu_mo_ky(): tháng hiện tại chưa có kỳ thì tạo kỳ đang mở. Lịch chạy mỗi ngày 00:05 giờ VN (cron 17:05 GMT), có kỳ
--      rồi thì không làm gì, không mở lại kỳ đã khoá.
--   4. Màn khoa (vat_tu_mo): lấy kỳ theo tháng hiện tại. Thứ tự: kỳ tháng này đang mở → kỳ tháng trước được phòng mở lại →
--      kỳ tháng này đã khoá (chỉ xem) → kỳ gần nhất không quá tháng này. Kỳ tháng sau tạo sẵn không hiện cho khoa,
--      khoá kỳ nào chỉ tác động kỳ đó.
--   5. Màn phòng (vat_tu_qt) và màn giá (vat_tu_gia): không chọn kỳ thì mở kỳ tháng hiện tại (trước: kỳ mới nhất).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 1.0.0_vat_tu_theo_thang.sql. HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$ begin
  if to_regclass('public.sao_luu_100_vt') is not null then raise exception 'Đã có sao_luu_100_vt: tệp này đã chạy rồi'; end if;
  if to_regprocedure('public.thang_nay()') is not null or to_regprocedure('public.vpp_tao_ky(date,date)') is not null
    or to_regprocedure('public.vpp_tu_mo_ky()') is not null then raise exception 'Đã có thang_nay/vpp_tao_ky/vpp_tu_mo_ky. Dừng lại'; end if;
  -- Phần tự kiểm đổi trạng thái kỳ rồi lùi: kỳ mà có trigger (có thể gửi thông báo ra ngoài) thì dừng để rà.
  if exists (select 1 from pg_trigger where tgrelid = 'public.vpp_ky'::regclass and not tgisinternal) then raise exception 'vpp_ky có trigger. Dừng lại để rà'; end if;
  if exists (select 1 from cron.job where jobname = 'vat-tu-mo-ky-thang') then raise exception 'Đã có lịch vat-tu-mo-ky-thang. Dừng lại'; end if;
  if position($s$k as (select * from ks order by (trang_thai = 'mo') desc, thang desc limit 1)$s$ in pg_get_functiondef('public.vat_tu_mo()'::regprocedure)) = 0
    then raise exception 'vat_tu_mo khác bản đã rà. Dừng lại'; end if;
  if position($s$k as (select * from ks order by (id = p_ky) desc nulls last, thang desc limit 1)$s$ in pg_get_functiondef('public.vat_tu_qt(uuid)'::regprocedure)) = 0
    then raise exception 'vat_tu_qt khác bản đã rà. Dừng lại'; end if;
  if position($s$k as (select * from ks order by (id = p_ky) desc nulls last, thang desc limit 1)$s$ in pg_get_functiondef('public.vat_tu_gia(uuid,boolean)'::regprocedure)) = 0
    then raise exception 'vat_tu_gia khác bản đã rà. Dừng lại'; end if;
  if position($s$if not co_quyen('quan_ly_vat_tu') then raise exception 'Chỉ phòng Tổ chức Hành chính mở được kỳ'; end if;$s$
       in pg_get_functiondef('public.vpp_mo_ky(date,date)'::regprocedure)) = 0
    or position($s$insert into vpp_ky(thang, han_dang_ky) values (v_thang, p_han) returning id into v_id;$s$
       in pg_get_functiondef('public.vpp_mo_ky(date,date)'::regprocedure)) = 0
    then raise exception 'vpp_mo_ky khác bản đã rà ngày 01/01/2027. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_100_vt (ten text primary key, noi_dung text not null, luc timestamptz not null default now());
alter table public.sao_luu_100_vt enable row level security;
revoke all on public.sao_luu_100_vt from public, anon, authenticated;
insert into public.sao_luu_100_vt(ten, noi_dung) values
  ('vat_tu_mo', pg_get_functiondef('public.vat_tu_mo()'::regprocedure)),
  ('vat_tu_qt', pg_get_functiondef('public.vat_tu_qt(uuid)'::regprocedure)),
  ('vat_tu_gia', pg_get_functiondef('public.vat_tu_gia(uuid,boolean)'::regprocedure)),
  ('vpp_mo_ky', pg_get_functiondef('public.vpp_mo_ky(date,date)'::regprocedure));

create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $t$;

-- ===== Phần 2: tháng hiện tại, tạo kỳ =====
create function public.thang_nay() returns date language sql stable set search_path to 'public' as $f$
  select date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date $f$;
revoke all on function public.thang_nay() from public, anon;
grant execute on function public.thang_nay() to authenticated;

-- security definer: được gọi từ vpp_mo_ky (đã kiểm quyền) và từ lịch chạy (không có người đăng nhập). Không cấp cho ai.
create function public.vpp_tao_ky(p_thang date, p_han date default null) returns uuid
language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_truoc uuid; v_thang date := date_trunc('month', p_thang)::date; v_nam int;
begin
  select id into v_id from vpp_ky where thang = v_thang;
  if v_id is not null then return v_id; end if;

  select id into v_truoc from vpp_ky where thang < v_thang order by thang desc limit 1;
  insert into vpp_ky(thang, han_dang_ky) values (v_thang, coalesce(p_han, v_thang + 19)) returning id into v_id;

  if v_truoc is null then
    insert into vpp_bao_gia(ky_id, ma, don_gia, nguon)
      select v_id, ma, gia_mua, 'ke_thua' from vpp_danh_muc where dang_dung;
  else
    insert into vpp_bao_gia(ky_id, ma, don_gia, ncc, nguon)
      select v_id, d.ma, coalesce(b.don_gia, d.gia_mua), b.ncc, 'ke_thua'
      from vpp_danh_muc d
      left join vpp_bao_gia b on b.ky_id = v_truoc and b.ma = d.ma
      where d.dang_dung;
  end if;

  -- sang năm mới mà chưa đặt định mức thì chép của năm gần nhất, để cảnh báo vượt không im lặng ngừng chạy.
  v_nam := extract(year from v_thang)::int;
  if not exists(select 1 from vpp_han_muc where nam = v_nam) then
    insert into vpp_han_muc(nam, khoa_phong_id, nhom, so_tien_thang)
      select v_nam, khoa_phong_id, nhom, so_tien_thang from vpp_han_muc
       where nam = (select max(nam) from vpp_han_muc where nam < v_nam)
    on conflict do nothing;
  end if;
  return v_id;
end $f$;
revoke all on function public.vpp_tao_ky(date, date) from public, anon, authenticated;

create or replace function public.vpp_mo_ky(p_thang date, p_han date default null) returns uuid
language plpgsql security definer set search_path to 'public' as $f$
begin
  if not co_quyen('quan_ly_vat_tu') then raise exception 'Chỉ phòng Tổ chức Hành chính mở được kỳ'; end if;
  return vpp_tao_ky(p_thang, p_han);
end $f$;

create function public.vpp_tu_mo_ky() returns uuid language sql security definer set search_path to 'public' as $f$
  select vpp_tao_ky(thang_nay(), null) $f$;
revoke all on function public.vpp_tu_mo_ky() from public, anon, authenticated;

select cron.schedule('vat-tu-mo-ky-thang', '5 17 * * *', $c$select public.vpp_tu_mo_ky()$c$);

-- ===== Phần 3: màn khoa, màn phòng, màn giá lấy kỳ theo tháng =====
select pg_temp._thay('public.vat_tu_mo()'::regprocedure,
  $s$k as (select * from ks order by (trang_thai = 'mo') desc, thang desc limit 1)$s$,
  $s$tn as (select thang_nay() thang),
  k as (select ks.* from ks, tn where ks.thang <= tn.thang
         order by (ks.thang = tn.thang and ks.trang_thai = 'mo') desc, (ks.trang_thai = 'mo') desc, (ks.thang = tn.thang) desc, ks.thang desc
         limit 1)$s$);
select pg_temp._thay('public.vat_tu_qt(uuid)'::regprocedure,
  $s$k as (select * from ks order by (id = p_ky) desc nulls last, thang desc limit 1)$s$,
  $s$k as (select * from ks order by (id = p_ky) desc nulls last, (thang = thang_nay()) desc, (thang <= thang_nay()) desc, thang desc limit 1)$s$);
select pg_temp._thay('public.vat_tu_gia(uuid,boolean)'::regprocedure,
  $s$k as (select * from ks order by (id = p_ky) desc nulls last, thang desc limit 1)$s$,
  $s$k as (select * from ks order by (id = p_ky) desc nulls last, (thang = thang_nay()) desc, (thang <= thang_nay()) desc, thang desc limit 1)$s$);

-- Tháng hiện tại chưa có kỳ thì tạo ngay (01/01/2027 đã có kỳ đang mở: không làm gì).
select public.vpp_tu_mo_ky();

-- ===== Phần 4: tự kiểm (chạy rồi tự lùi, không để lại dữ liệu) =====
do $t$
declare v_tn date := public.thang_nay(); v_ky uuid; v_sau uuid; v_truoc date; v_n int; v_m int;
begin
  begin
    if v_tn <> date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'K1 thang_nay sai'; end if;
    -- K2: tháng này có kỳ; tạo lại không đổi gì
    select id into v_ky from vpp_ky where thang = v_tn;
    if v_ky is null then raise exception 'K2 tháng này chưa có kỳ'; end if;
    if public.vpp_tu_mo_ky() <> v_ky then raise exception 'K2 tạo lại kỳ tháng này ra kỳ khác'; end if;
    -- K3: kỳ tháng sau tạo sẵn, đang mở: khoa vẫn thấy kỳ tháng này; giá chép đủ danh mục đang dùng
    v_sau := public.vpp_tao_ky((v_tn + interval '1 month')::date);
    select count(*) into v_n from vpp_bao_gia where ky_id = v_sau;
    select count(*) into v_m from vpp_danh_muc where dang_dung;
    if v_n <> v_m then raise exception 'K3 kỳ mới chép % giá, danh mục đang dùng %', v_n, v_m; end if;
    if (select han_dang_ky from vpp_ky where id = v_sau) <> (v_tn + interval '1 month')::date + 19 then raise exception 'K3 hạn mặc định không phải ngày 20'; end if;
    update vpp_ky set trang_thai = 'mo' where id in (v_ky, v_sau);
    if (public.vat_tu_mo() -> 'ky' ->> 'id')::uuid <> v_ky then raise exception 'K3 có kỳ tháng sau đang mở thì khoa không thấy kỳ tháng này'; end if;
    -- K4: khoá kỳ tháng sau không dính kỳ tháng này
    update vpp_ky set trang_thai = 'khoa' where id = v_sau;
    if (public.vat_tu_mo() -> 'ky' ->> 'id')::uuid <> v_ky or (public.vat_tu_mo() -> 'ky' ->> 'trang_thai') <> 'mo' then raise exception 'K4 khoá tháng sau làm khoá tháng này'; end if;
    -- K5: kỳ tháng này khoá, phòng mở lại kỳ tháng trước: khoa thấy kỳ mở lại; không có thì thấy kỳ tháng này (chỉ xem)
    select max(thang) into v_truoc from vpp_ky where thang < v_tn;
    update vpp_ky set trang_thai = 'khoa' where thang <= v_tn;
    if (public.vat_tu_mo() -> 'ky' ->> 'id')::uuid <> v_ky then raise exception 'K5 kỳ tháng này khoá mà khoa không thấy kỳ tháng này'; end if;
    if v_truoc is not null then
      update vpp_ky set trang_thai = 'mo' where thang = v_truoc;
      if (public.vat_tu_mo() -> 'ky' ->> 'thang')::date <> v_truoc then raise exception 'K5 phòng mở lại kỳ tháng trước mà khoa không thấy'; end if;
    end if;
    -- K6: màn phòng, màn giá không chọn kỳ thì ra kỳ tháng này; chọn kỳ nào ra kỳ đó
    if (public.vat_tu_qt(null) -> 'ky' ->> 'id')::uuid <> v_ky or (public.vat_tu_gia(null, false) -> 'ky' ->> 'id')::uuid <> v_ky
      then raise exception 'K6 màn phòng/giá không mở kỳ tháng này'; end if;
    if (public.vat_tu_qt(v_sau) -> 'ky' ->> 'id')::uuid <> v_sau then raise exception 'K6 chọn kỳ tháng sau không ra kỳ đó'; end if;
    -- K7: người đăng nhập không gọi được hàm tạo kỳ, vpp_mo_ky vẫn kiểm quyền
    if has_function_privilege('authenticated', 'public.vpp_tao_ky(date,date)', 'execute')
      or has_function_privilege('authenticated', 'public.vpp_tu_mo_ky()', 'execute')
      or has_function_privilege('anon', 'public.vpp_tao_ky(date,date)', 'execute') then raise exception 'K7 người ngoài gọi được hàm tạo kỳ'; end if;
    if position('co_quyen(''quan_ly_vat_tu'')' in pg_get_functiondef('public.vpp_mo_ky(date,date)'::regprocedure)) = 0 then raise exception 'K7 vpp_mo_ky mất kiểm quyền'; end if;
    if not exists (select 1 from cron.job where jobname = 'vat-tu-mo-ky-thang' and active and schedule = '5 17 * * *') then raise exception 'K8 thiếu lịch tự mở kỳ'; end if;
    raise exception 'TU_KIEM_DAT';
  exception when others then
    if sqlerrm <> 'TU_KIEM_DAT' then raise; end if;
  end;
  raise notice '1.0.0 vật tư theo tháng: tự kiểm K1–K8 đạt (đã lùi dữ liệu thử)';
end $t$;

-- Quay lại: kỳ do lịch tự tạo (nếu có) vẫn giữ; chưa có đơn thì xoá tay "delete from vpp_ky where id = …" (giá kỳ xoá theo).
-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- do $h$ declare r record; begin
--   for r in select noi_dung from public.sao_luu_100_vt loop execute r.noi_dung; end loop;
--   perform cron.unschedule('vat-tu-mo-ky-thang');
-- end $h$;
-- drop function public.vpp_tu_mo_ky(); drop function public.vpp_tao_ky(date, date); drop function public.thang_nay();
-- drop table public.sao_luu_100_vt;

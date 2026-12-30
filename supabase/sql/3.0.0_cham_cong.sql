-- 3.0.0: CHẤM CÔNG. Luật công anh Linh chốt 30/12/2026, quá trình công tác, mở ký hiệu cho các khoa.
--
-- 1. Quá trình công tác (bảng qua_trinh_cong_tac): mỗi người thuộc khoa/phòng chấm công nào từ ngày nào đến ngày nào.
--    Bảng công tháng lấy người theo các khoảng này, không theo khoa hiện tại. Đổi khoa, nghỉ việc ngày 01/01 thì bảng tháng 12
--    vẫn đủ người, đủ ô; bảng tháng 1 chỉ có ô từ ngày về khoa. Đổi khoa, nghỉ việc, đổi khoa chấm công thì tự ghi quá trình
--    (chốt trên nguoi_dung, cham_cong_nguoi), ngày hiệu lực là hôm nay (giờ Việt Nam) hoặc ngày tác vụ hẹn giờ đặt.
-- 2. Luật công (QĐ 62/QĐ-BVĐK và anh Linh chốt 30/12):
--    - Trực 24/24 ngày chủ nhật, ngày lễ mà hôm sau là ngày làm việc được bù có công: chuyển 1 công sang ngày bù
--      (chủ nhật 1 công + B thứ 2 1 công; lễ 2 công + B 1 công). Hôm sau vẫn nghỉ: chủ nhật 2, lễ 3 như cũ. 12/24: B không công.
--    - Tài xế: trực chính ngày thường thì B hôm sau hưởng công; trực T7, CN, lễ thì B không công.
--    - 1/2B: tạm tính 1 công cho mọi nhóm (danh mục nhóm × ký hiệu, TCKT sửa lại 0,5 khi lãnh đạo duyệt).
--    - I' (mới): chỉ trực lãnh đạo. Ngày thường 1 công (ngày chế độ), T7, CN, lễ không công, không bù, không tính phiên 24/24.
--      Vị trí Trực lãnh đạo trên lịch đổi từ I sang I'. Cùng ngày có cả Trực lãnh đạo và Trực viện: ô ghi I (như T).
--    - INV: ô I hoặc T kèm Ngoại viện (lịch có ca 24 giờ và ca ngoại viện cùng ngày, vd bs Châu: lãnh đạo + trực viện + siêu âm)
--      giữ công trực viện, đếm cả phiên 24/24 và phiên ngoại viện. Lưu như ô chọn tay: ký hiệu I/T, phiên nv.
--    - Bs siêu âm (vị trí Siêu âm/X-quang ô 1): ngày thường phụ cấp (XNV như cũ); T7, CN phụ cấp + 1 công (X); ngày lễ chỉ phụ cấp.
--    - Sản trực lễ: ca 12 giờ trên lịch 2 công; ca 24 giờ (Tˣ, khoa chấm tay) 3 công. Tˣ ngày lễ đổi 6 → 3 (24 giờ ngày lễ = 3 công).
--    - X-quang: B hưởng công như Nhi, Nội, Ngoại (đã đúng, nhóm 24/24).
-- 3. Mở ký hiệu: bỏ chặn ký hiệu không thuộc khoa và ký hiệu lệch lịch trực khi ghi và khi xác nhận. Ô lệch chỉ tô đỏ.
--    Còn chặn: ký hiệu không có trong danh mục, nghỉ phép ngày T7, CN, lễ. Mọi lần sửa ô ghi nhật ký (người, lúc, cũ, mới).
--    Danh sách ô lệch theo khoa (bang_cong_kiem.lech như cũ) và toàn viện theo tháng (bang_cong_lech_ds, quyền chấm công toàn viện).
--
-- Chạy SAU 3.0.0_don_bang.sql: psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_cham_cong.sql (một giao dịch). Phần 0 dừng nếu hàm khác bản đã rà.
-- Phần 6 tự kiểm. HOÀN TÁC ở cuối tệp (định nghĩa cũ và danh mục cũ lưu ở bảng sao_luu_cc_300).

-- ===== Phần 0: đối chiếu =====
do $k$
declare v text;
begin
  if to_regclass('public.sao_luu_300') is null then raise exception 'Chưa chạy 3.0.0_quyen_mot_nguon.sql. Dừng lại'; end if;
  if to_regclass('public.sao_luu_cc_300') is not null then raise exception 'Đã có sao_luu_cc_300: tệp này đã chạy rồi'; end if;
  if to_regclass('public.qua_trinh_cong_tac') is not null then raise exception 'Đã có bảng qua_trinh_cong_tac. Dừng lại'; end if;
  if exists (select 1 from dm_ky_hieu_cong where ma = 'I''') then raise exception 'Đã có ký hiệu I''. Dừng lại'; end if;
  if (select count(*) from dm_ca_cong where vi_tri_id = 1 and ky_hieu_ma = 'I' and phien = '24' and co_bu) <> 1
    then raise exception 'Vị trí Trực lãnh đạo không còn là I/24 có bù. Dừng lại'; end if;
  if (select count(*) from dm_ca_cong where vi_tri_id = 4 and thu_tu = 0 and ky_hieu_ma is null and phien = 'nv') <> 1
    then raise exception 'Vị trí Siêu âm ô 1 không còn là ngoại viện. Dừng lại'; end if;
  if (select count(*) from dm_ca_cong where vi_tri_id = 9 and ky_hieu_ma = 'T' and phien = '12') <> 1
    then raise exception 'Vị trí Sản không còn là T/12. Dừng lại'; end if;
  if not exists (select 1 from dm_nhom_cong where ma = 'tai_xe') then raise exception 'Thiếu nhóm tài xế. Dừng lại'; end if;
  -- Từ nay tinh_bang_cong tự đặt số công riêng cho ô tay trực chủ nhật, lễ: trước khi chạy chưa ô tay nào có số này.
  if exists (select 1 from bang_cong_o where nguon = 'tay' and cong_rieng is not null) then raise exception 'Có ô nhập tay mang số công riêng. Dừng lại'; end if;
  -- Đúng bản 2.23.2 của các hàm viết lại toàn bộ hoặc thay đoạn
  select string_agg(t.ham, ', ') into v from (values
    ('tinh_bang_cong(uuid)', '2.23.2: ngày lễ tính công lễ'),
    ('tinh_bang_cong(uuid)', 'where n.hoat_dong and coalesce(c.khoa_cham_cong_id, n.khoa_phong_id) = v_b.khoa_phong_id'),
    ('bang_cong_mo(uuid,date)', '''trong_khoa'', n.hoat_dong and coalesce(cc.khoa_cham_cong_id, n.khoa_phong_id) = p_khoa'),
    ('bang_cong_ghi(uuid,jsonb)', 'v_loi := ky_hieu_loi(v_n, v_b.khoa_phong_id, v_d, v_kh);   -- 2.21.0'),
    ('bang_cong_xac_nhan(uuid)', 'select count(*) into v_lech from bang_cong_lech(p_bang);   -- 2.21.0'),
    ('ky_hieu_loi(uuid,uuid,date,text)', 'if p_kh = any(v_ca) or (p_kh = ''Tˣ'' and ''T'' = any(v_ca)) then return null; end if;'),
    ('bang_cong_ds(date)', '(select count(*) from nguoi_dung n where n.hoat_dong and khoa_cham_cong(n.id) = k.id)'),
    ('bang_cong_ghi_abc(uuid,jsonb)', 'id = v_n and khoa_cham_cong(id) = v_b.khoa_phong_id'),
    ('bang_cong_ghi_lam_them(uuid,jsonb)', 'id = v_n and khoa_cham_cong(id) = v_b.khoa_phong_id'),
    ('kiem_khoa_cong(uuid,date)', 'where b.khoa_phong_id = khoa_cham_cong(p_nguoi) and b.trang_thai'),
    ('bang_cong_kiem(uuid)', 'khoa_cham_cong(l.nguoi_id) = v_b.khoa_phong_id'),
    ('nhom_cong_mac_dinh(uuid)', 'from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.id = p_nguoi')
  ) t(ham, doan)
  where to_regprocedure('public.' || t.ham) is null
     or position(t.doan in replace(pg_get_functiondef(to_regprocedure('public.' || t.ham)), E'\r', '')) = 0;
  if v is not null then raise exception 'Hàm khác bản đã rà ngày 30/12, dừng lại: %', v; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_cc_300 (loai text not null, ten text not null, noi_dung text, luc timestamptz not null default now(), primary key (loai, ten));
revoke all on public.sao_luu_cc_300 from public, anon, authenticated;
alter table public.sao_luu_cc_300 enable row level security;   -- kiem_thu A1: mọi bảng bật RLS
insert into public.sao_luu_cc_300(loai, ten, noi_dung)
select 'ham', p.oid::regprocedure::text, pg_get_functiondef(p.oid)
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace
 where s.nspname = 'public' and p.proname in ('tinh_bang_cong', 'bang_cong_mo', 'bang_cong_ghi', 'bang_cong_xac_nhan', 'ky_hieu_loi',
   'bang_cong_ds', 'bang_cong_ghi_abc', 'bang_cong_ghi_lam_them', 'kiem_khoa_cong', 'bang_cong_kiem', 'nhom_cong_mac_dinh');
insert into public.sao_luu_cc_300(loai, ten, noi_dung) values
  ('dm', 'dm_ca_cong', (select jsonb_agg(to_jsonb(x) order by x.id)::text from dm_ca_cong x)),
  ('dm', 'dm_nhom_cong_ky_hieu', (select jsonb_agg(to_jsonb(x))::text from dm_nhom_cong_ky_hieu x)),
  ('dm', 'dm_ky_hieu_cong_tx', (select to_jsonb(x)::text from dm_ky_hieu_cong x where x.ma = 'Tˣ')),
  -- ô tự động các bảng đang chấm (để so trước/sau, hoàn tác thì bảng tự tính lại)
  ('o_truoc', 'bang_cong_o', (select count(*)::text from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id where b.trang_thai = 'dang_cham' and o.nguon = 'tu_dong')),
  -- nguyên các ô tự động đó, để hoàn tác trả đúng từng ô (hàm cũ tính lại không xoá ô mà bản mới sinh thêm)
  ('o', 'bang_cong_o_tu_dong', (select coalesce(jsonb_agg(to_jsonb(o)), '[]'::jsonb)::text from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id
     where b.trang_thai = 'dang_cham' and o.nguon = 'tu_dong'));

-- ===== Phần 2: quá trình công tác =====
create table public.qua_trinh_cong_tac (
  id bigint generated always as identity primary key,
  nguoi_id uuid not null references public.nguoi_dung(id),
  khoa_phong_id uuid not null references public.khoa_phong(id),
  tu_ngay date not null,
  den_ngay date,
  ghi_chu text,
  tao_luc timestamptz not null default now(),
  check (den_ngay is null or den_ngay >= tu_ngay));
create index qua_trinh_cong_tac_nguoi on public.qua_trinh_cong_tac(nguoi_id, tu_ngay);
create index qua_trinh_cong_tac_khoa on public.qua_trinh_cong_tac(khoa_phong_id, tu_ngay);
create unique index qua_trinh_cong_tac_mo on public.qua_trinh_cong_tac(nguoi_id) where den_ngay is null;
alter table public.qua_trinh_cong_tac enable row level security;
revoke all on public.qua_trinh_cong_tac from public, anon, authenticated;
comment on table public.qua_trinh_cong_tac is '3.0.0: khoa/phòng chấm công của từng người theo khoảng ngày. Bảng công lấy người theo bảng này.';

-- Không cho hai khoảng của một người chồng ngày.
-- Chốt hoãn tới cuối giao dịch: đọc lại dòng hiện tại (NEW là giá trị lúc ghi, có thể đã sửa tiếp trong giao dịch).
create or replace function public.tg_qua_trinh_khong_chong() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare r qua_trinh_cong_tac%rowtype;
begin
  select * into r from qua_trinh_cong_tac where id = new.id;
  if not found then return null; end if;
  if exists (select 1 from qua_trinh_cong_tac q where q.nguoi_id = r.nguoi_id and q.id <> r.id
              and q.tu_ngay <= coalesce(r.den_ngay, 'infinity'::date) and coalesce(q.den_ngay, 'infinity'::date) >= r.tu_ngay) then
    raise exception 'Quá trình công tác bị chồng ngày'; end if;
  return null;
end $f$;
revoke all on function public.tg_qua_trinh_khong_chong() from public, anon, authenticated;
create constraint trigger qua_trinh_khong_chong after insert or update on public.qua_trinh_cong_tac
  deferrable initially deferred for each row execute function public.tg_qua_trinh_khong_chong();

-- Khởi đầu: mọi người đang làm việc thuộc khoa chấm công hiện tại từ trước (2000-01-01), chưa có ngày kết thúc.
insert into public.qua_trinh_cong_tac(nguoi_id, khoa_phong_id, tu_ngay, ghi_chu)
select n.id, coalesce(c.khoa_cham_cong_id, n.khoa_phong_id), date '2000-01-01', '3.0.0: khởi đầu theo khoa hiện tại'
  from nguoi_dung n left join cham_cong_nguoi c on c.nguoi_id = n.id
 where n.hoat_dong and coalesce(c.khoa_cham_cong_id, n.khoa_phong_id) is not null;

-- Ngày hiệu lực: tác vụ hẹn giờ đặt qlhc.ngay_hieu_luc; còn lại hôm nay giờ Việt Nam.
create or replace function public.ngay_hieu_luc() returns date language sql stable set search_path to 'public' as $f$
  select coalesce(nullif(current_setting('qlhc.ngay_hieu_luc', true), '')::date, (now() at time zone 'Asia/Ho_Chi_Minh')::date) $f$;
revoke all on function public.ngay_hieu_luc() from public, anon;
grant execute on function public.ngay_hieu_luc() to authenticated;

-- Ghi quá trình theo khoa chấm công hiện tại của một người (gọi từ chốt).
create or replace function public.dong_bo_qua_trinh(p_nguoi uuid) returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_khoa uuid; v_mo qua_trinh_cong_tac%rowtype; v_ngay date := ngay_hieu_luc(); v_truoc qua_trinh_cong_tac%rowtype;
begin
  select case when n.hoat_dong then coalesce(c.khoa_cham_cong_id, n.khoa_phong_id) end into v_khoa
    from nguoi_dung n left join cham_cong_nguoi c on c.nguoi_id = n.id where n.id = p_nguoi;
  select * into v_mo from qua_trinh_cong_tac where nguoi_id = p_nguoi and den_ngay is null;
  if v_mo.id is not null and v_mo.khoa_phong_id is not distinct from v_khoa then return; end if;
  if v_mo.id is not null then
    if v_mo.tu_ngay >= v_ngay then delete from qua_trinh_cong_tac where id = v_mo.id;
    else update qua_trinh_cong_tac set den_ngay = v_ngay - 1 where id = v_mo.id; end if;
  end if;
  -- Dời khoa ngày nào lại về đúng khoa cũ trong ngày: mở lại khoảng cũ thay vì thêm khoảng mới.
  select * into v_truoc from qua_trinh_cong_tac where nguoi_id = p_nguoi and den_ngay = v_ngay - 1 order by tu_ngay desc limit 1;
  delete from qua_trinh_cong_tac where nguoi_id = p_nguoi and tu_ngay > v_ngay;
  if v_khoa is null then return; end if;
  if v_truoc.id is not null and v_truoc.khoa_phong_id = v_khoa and v_mo.tu_ngay >= v_ngay then
    update qua_trinh_cong_tac set den_ngay = null where id = v_truoc.id;
  else
    insert into qua_trinh_cong_tac(nguoi_id, khoa_phong_id, tu_ngay) values (p_nguoi, v_khoa, v_ngay);
  end if;
end $f$;
revoke all on function public.dong_bo_qua_trinh(uuid) from public, anon, authenticated;

create or replace function public.tg_dong_bo_qua_trinh() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if tg_table_name = 'nguoi_dung' then perform dong_bo_qua_trinh(new.id);
  elsif tg_op = 'DELETE' then perform dong_bo_qua_trinh(old.nguoi_id);
  else perform dong_bo_qua_trinh(new.nguoi_id); end if;
  return null;
end $f$;
revoke all on function public.tg_dong_bo_qua_trinh() from public, anon, authenticated;
create trigger dong_bo_qua_trinh after insert or update of khoa_phong_id, hoat_dong on public.nguoi_dung
  for each row execute function public.tg_dong_bo_qua_trinh();
create trigger dong_bo_qua_trinh after insert or delete or update of khoa_cham_cong_id on public.cham_cong_nguoi
  for each row execute function public.tg_dong_bo_qua_trinh();

-- Người thuộc bảng công khoa/phòng tháng p_thang (có ít nhất một ngày trong tháng).
create or replace function public.thuoc_bang_cong(p_nguoi uuid, p_khoa uuid, p_thang date) returns boolean
language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from qua_trinh_cong_tac q where q.nguoi_id = p_nguoi and q.khoa_phong_id = p_khoa
                   and q.tu_ngay <= (date_trunc('month', p_thang) + interval '1 month - 1 day')::date
                   and coalesce(q.den_ngay, 'infinity'::date) >= date_trunc('month', p_thang)::date) $f$;
revoke all on function public.thuoc_bang_cong(uuid, uuid, date) from public, anon;
grant execute on function public.thuoc_bang_cong(uuid, uuid, date) to authenticated;
-- Khoa/phòng chấm công của một người vào một ngày.
create or replace function public.khoa_cham_cong_ngay(p_nguoi uuid, p_ngay date) returns uuid
language sql stable security definer set search_path to 'public' as $f$
  select q.khoa_phong_id from qua_trinh_cong_tac q where q.nguoi_id = p_nguoi
     and p_ngay between q.tu_ngay and coalesce(q.den_ngay, 'infinity'::date) limit 1 $f$;
revoke all on function public.khoa_cham_cong_ngay(uuid, date) from public, anon;
grant execute on function public.khoa_cham_cong_ngay(uuid, date) to authenticated;

-- Nhóm công mặc định theo khoa của bảng (không theo khoa hiện tại): người đã chuyển vẫn tính đúng nhóm ở bảng cũ.
create or replace function public.nhom_cong_mac_dinh(p_nguoi uuid, p_khoa uuid) returns text
language sql stable security definer set search_path to 'public' as $f$
  select case
    when n.nghe_nghiep_ma = 'lai_xe' then 'tai_xe'
    when k.ten in ('KHOA HSCC') and n.nghe_nghiep_ma = 'dieu_duong' then 'truc_12'
    when k.ten in ('KHOA SẢN') and n.nghe_nghiep_ma = 'ho_sinh' then 'truc_12'
    when k.ten in ('KHOA NỘI', 'KHOA NGOẠI', 'KHOA NHI', 'KHOA SẢN', 'KHOA HSCC', 'KHOA CĐHA') then 'truc_24'
    else 'hanh_chinh' end
  from nguoi_dung n left join khoa_phong k on k.id = coalesce(p_khoa, n.khoa_phong_id) where n.id = p_nguoi $f$;
revoke all on function public.nhom_cong_mac_dinh(uuid, uuid) from public, anon;
grant execute on function public.nhom_cong_mac_dinh(uuid, uuid) to authenticated;
create or replace function public.nhom_cong_mac_dinh(p_nguoi uuid) returns text
language sql stable security definer set search_path to 'public' as $f$ select nhom_cong_mac_dinh(p_nguoi, null::uuid) $f$;

-- ===== Phần 3: danh mục =====
alter table public.dm_ca_cong add column cong_rieng_le numeric(3,1);
alter table public.dm_nhom_cong add column bu_ngay_nghi_khong_cong boolean not null default false;
comment on column public.dm_ca_cong.cong_rieng_le is '3.0.0: số công riêng ngày lễ của ca (Sản ca 12 giờ ngày lễ 2 công)';
comment on column public.dm_nhom_cong.bu_ngay_nghi_khong_cong is '3.0.0: trực T7, CN, lễ thì ngày bù không công (tài xế, QĐ 62 mục 3.4)';
update public.dm_nhom_cong set bu_ngay_nghi_khong_cong = true where ma = 'tai_xe';
insert into public.dm_ky_hieu_cong(ma, ten, loai, cong_thuong, cong_t7, cong_cn, cong_le, thu_tu, hoat_dong, dung_chung, kiem_lich)
values ('I''', 'Trực lãnh đạo', 'truc', 1, 0, 0, 0, 31, true, true, 'ca');
update public.dm_ca_cong set ky_hieu_ma = 'I''', phien = null, co_bu = false where vi_tri_id = 1;
update public.dm_ca_cong set cong_rieng_t7 = 1, cong_rieng_cn = 1 where vi_tri_id = 4 and thu_tu = 0;
update public.dm_ca_cong set cong_rieng_le = 2 where vi_tri_id = 9;
update public.dm_ky_hieu_cong set cong_le = 3 where ma = 'Tˣ';
-- B tài xế: ngày thường hưởng công. 1/2B: tạm 1 công mọi nhóm.
update public.dm_nhom_cong_ky_hieu set cong_thuong = 1 where nhom_cong_ma = 'tai_xe' and ky_hieu_ma = 'B';
update public.dm_nhom_cong_ky_hieu set cong_thuong = 1 where ky_hieu_ma = 'B1/2';
update public.dm_ky_hieu_cong set cong_thuong = 1 where ma = 'B1/2';

-- ===== Phần 4: tính bảng công =====
create or replace function public.tinh_bang_cong(p_bang uuid) returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_b bang_cong%rowtype; v_den date;
begin
  select * into v_b from bang_cong where id = p_bang;
  if not found or v_b.trang_thai <> 'dang_cham' then return; end if;
  v_den := (v_b.thang + interval '1 month - 1 day')::date;
  delete from bang_cong_o where bang_cong_id = p_bang and nguon = 'tu_dong';
  insert into bang_cong_o(bang_cong_id, nguoi_id, ngay, ky_hieu_ma, phien, cong_rieng, nguon)
  with v_ngay as (
    select d::date ngay, extract(isodow from d)::int thu,
           exists (select 1 from dm_ngay_le l where l.ngay = d::date) le,
           extract(isodow from d) <= 5 and not exists (select 1 from dm_ngay_le l where l.ngay = d::date) lam
      from generate_series(v_b.thang - 1, v_den + 1, interval '1 day') d),
  -- 3.0.0: người của bảng theo quá trình công tác, chỉ những ngày thuộc khoa/phòng
  v_tv as (
    select q.nguoi_id id, greatest(q.tu_ngay, v_b.thang) tu, least(coalesce(q.den_ngay, v_den), v_den) den,
           coalesce(c.cham_theo_gio, false) theo_gio, coalesce(c.nhom_cong_ma, nhom_cong_mac_dinh(q.nguoi_id, v_b.khoa_phong_id)) nhom
      from qua_trinh_cong_tac q left join cham_cong_nguoi c on c.nguoi_id = q.nguoi_id
     where q.khoa_phong_id = v_b.khoa_phong_id and q.tu_ngay <= v_den and coalesce(q.den_ngay, v_den) >= v_b.thang),
  v_ca as (
    select l.nguoi_id, l.ngay, q.ky_hieu_ma, q.phien, q.co_bu,
           case when exists (select 1 from dm_ngay_le e where e.ngay = l.ngay) then q.cong_rieng_le   -- 2.23.2: lễ tính công lễ; 3.0.0: trừ ca có số riêng ngày lễ
                when extract(isodow from l.ngay) = 6 then q.cong_rieng_t7 when extract(isodow from l.ngay) = 7 then q.cong_rieng_cn end cong_rieng,
           case q.ky_hieu_ma when 'I' then 1 when 'T' then 2 when 'TC' then 3 when 'TP' then 4 when 'X' then 6 else 5 end uu_tien
      from lich_truc l
      join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
     where l.ngay between v_b.thang - 1 and v_den + 1
       and l.nguoi_id in (select id from v_tv)),
  v_ca_ngay as (
    select nguoi_id, ngay,
           -- 3.0.0: cùng ngày Trực lãnh đạo (I') và Trực viện (T) thì ghi I
           case when bool_or(ky_hieu_ma = 'I''') and bool_or(ky_hieu_ma = 'T') then 'I'
                else (array_agg(ky_hieu_ma order by uu_tien) filter (where ky_hieu_ma is not null))[1] end ky_hieu_ma,
           -- 3.0.0: ca 24 giờ (T, I) kèm ca ngoại viện cùng ngày: phiên nv trên ô I/T (INV), giữ công trực viện
           case when bool_or(phien = 'nv') and bool_or(phien = '24' and ky_hieu_ma in ('T', 'I')) then 'nv'
                else (array_agg(phien order by case phien when '24' then 1 when '12' then 2 else 3 end) filter (where phien is not null))[1] end phien,
           bool_or(co_bu) co_bu,
           coalesce((array_agg(cong_rieng order by uu_tien) filter (where ky_hieu_ma is not null))[1],
                    case when bool_and(ky_hieu_ma is null) then max(cong_rieng) end) cong_rieng
      from v_ca group by nguoi_id, ngay),
  v_nghi as (
    select distinct on (d.nguoi_nghi, g.ngay) d.nguoi_nghi nguoi_id, g.ngay, m.ky_hieu_ma
      from don_nghi d join dm_loai_nghi_ky_hieu m on m.loai_nghi_ma = d.loai_nghi_ma
      join v_ngay g on g.ngay between d.tu_ngay and d.den_ngay and g.lam
     where d.trang_thai = 'da_duyet' and d.nguoi_nghi in (select id from v_tv)
     order by d.nguoi_nghi, g.ngay, d.tao_luc desc),
  v12 as (select distinct c.nguoi_id from v_ca c where c.phien = '12' and c.ngay >= v_b.thang),
  v_o as (
    select t.id nguoi_id, g.ngay, g.thu, g.le, t.nhom, c.co_bu,
      case when n.ky_hieu_ma is not null then n.ky_hieu_ma
           when c.ky_hieu_ma is not null then c.ky_hieu_ma
           when (g.lam or v12.nguoi_id is not null) and coalesce(h.co_bu, false) and not khong_bu(t.id) then 'B'
           when not g.lam and not g.le and c.phien = 'nv' and c.cong_rieng is not null then 'X'   -- 3.0.0: siêu âm T7, CN 1 công
           when (g.lam or v12.nguoi_id is not null) and not t.theo_gio then 'X' end ky_hieu_ma,
      case when n.ky_hieu_ma is null then c.phien end phien,
      case when n.ky_hieu_ma is null and (c.ky_hieu_ma is not null or (not g.lam and c.phien = 'nv')) then c.cong_rieng end cong_rieng,
      gt.lam lam_truoc,
      -- Hôm sau có ô B do ca hôm nay (ngày làm việc, không nghỉ, không ca có ký hiệu)
      coalesce(c.co_bu, false) and not khong_bu(t.id) and n.ky_hieu_ma is null and c.ky_hieu_ma is not null
        and gs.lam and ns.nguoi_id is null and cs.ky_hieu_ma is null bu_hom_sau
      from v_tv t
      join v_ngay g on g.ngay between t.tu and t.den
      left join v_nghi n on n.nguoi_id = t.id and n.ngay = g.ngay
      left join v_ca_ngay c on c.nguoi_id = t.id and c.ngay = g.ngay
      left join v_ca_ngay h on h.nguoi_id = t.id and h.ngay = g.ngay - 1
      left join v_ngay gt on gt.ngay = g.ngay - 1
      left join v_ngay gs on gs.ngay = g.ngay + 1
      left join v_nghi ns on ns.nguoi_id = t.id and ns.ngay = g.ngay + 1
      left join v_ca_ngay cs on cs.nguoi_id = t.id and cs.ngay = g.ngay + 1
      left join v12 on v12.nguoi_id = t.id)
  select distinct on (o.nguoi_id, o.ngay) p_bang, o.nguoi_id, o.ngay, o.ky_hieu_ma, o.phien,
    case
      -- 3.0.0 (QĐ 62, chị Hiền): trực chủ nhật, lễ mà hôm sau được bù có công thì chuyển 1 công sang ngày bù
      when o.bu_hom_sau and (o.thu = 7 or o.le) and o.cong_rieng is null and not coalesce(nh.bu_ngay_nghi_khong_cong, false)
           and coalesce(nb.cong_thuong, kb.cong_thuong, 0) > 0 and k.ma is not null
        then greatest(coalesce(case when o.le then nk.cong_le else nk.cong_cn end, case when o.le then k.cong_le else k.cong_cn end) - 1, 0)
      -- 3.0.0 (QĐ 62 mục 3.4): tài xế trực T7, CN, lễ thì ngày bù không công
      when o.ky_hieu_ma = 'B' and coalesce(nh.bu_ngay_nghi_khong_cong, false) and not coalesce(o.lam_truoc, true) then 0
      else o.cong_rieng end,
    'tu_dong'
    from v_o o
    left join dm_ky_hieu_cong k on k.ma = o.ky_hieu_ma
    left join dm_nhom_cong_ky_hieu nk on nk.nhom_cong_ma = o.nhom and nk.ky_hieu_ma = o.ky_hieu_ma
    left join dm_nhom_cong nh on nh.ma = o.nhom
    left join dm_ky_hieu_cong kb on kb.ma = 'B'
    left join dm_nhom_cong_ky_hieu nb on nb.nhom_cong_ma = o.nhom and nb.ky_hieu_ma = 'B'
   where (o.ky_hieu_ma is not null or o.phien is not null)
     and not exists (select 1 from bang_cong_o x where x.bang_cong_id = p_bang and x.nguoi_id = o.nguoi_id and x.ngay = o.ngay)
   order by o.nguoi_id, o.ngay;
  -- 3.0.0: ô khoa chấm tay (vd I chọn Ngoại viện của bs Châu) trực chủ nhật, lễ mà hôm sau có ô B hưởng công cũng chuyển 1 công
  -- sang ngày bù. Ô tay không mang số công riêng nào khác (bang_cong_ghi không ghi), nên tính lại từ đầu mỗi lần.
  update bang_cong_o set cong_rieng = null where bang_cong_id = p_bang and nguon = 'tay' and cong_rieng is not null;
  update bang_cong_o o set cong_rieng = x.c
    from (select t.nguoi_id, t.ngay,
                 greatest(coalesce(case when t.le then nk.cong_le else nk.cong_cn end, case when t.le then k.cong_le else k.cong_cn end) - 1, 0) c
            from (select y.nguoi_id, y.ngay, y.ky_hieu_ma, exists (select 1 from dm_ngay_le l where l.ngay = y.ngay) le,
                         coalesce(cc.nhom_cong_ma, nhom_cong_mac_dinh(y.nguoi_id, v_b.khoa_phong_id)) nhom
                    from bang_cong_o y left join cham_cong_nguoi cc on cc.nguoi_id = y.nguoi_id
                   where y.bang_cong_id = p_bang and y.nguon = 'tay') t
            join dm_ky_hieu_cong k on k.ma = t.ky_hieu_ma and k.loai = 'truc'
            join dm_ky_hieu_cong kb on kb.ma = 'B'
            left join dm_nhom_cong_ky_hieu nk on nk.nhom_cong_ma = t.nhom and nk.ky_hieu_ma = t.ky_hieu_ma
            left join dm_nhom_cong nh on nh.ma = t.nhom
            left join dm_nhom_cong_ky_hieu nb on nb.nhom_cong_ma = t.nhom and nb.ky_hieu_ma = 'B'
           where (extract(isodow from t.ngay) = 7 or t.le)
             and not coalesce(nh.bu_ngay_nghi_khong_cong, false) and not khong_bu(t.nguoi_id)
             and coalesce(nb.cong_thuong, kb.cong_thuong, 0) > 0
             and exists (select 1 from bang_cong_o b2 where b2.bang_cong_id = p_bang and b2.nguoi_id = t.nguoi_id
                           and b2.ngay = t.ngay + 1 and b2.ky_hieu_ma = 'B')) x
   where o.bang_cong_id = p_bang and o.nguoi_id = x.nguoi_id and o.ngay = x.ngay;
  -- 3.0.0: ô B khoa chấm tay của tài xế sau ngày T7, CN, lễ: không công (như ô tự động).
  update bang_cong_o o set cong_rieng = 0
    from cham_cong_nguoi cc right join nguoi_dung n on n.id = cc.nguoi_id
   where o.bang_cong_id = p_bang and o.nguon = 'tay' and o.ky_hieu_ma = 'B' and n.id = o.nguoi_id
     and exists (select 1 from dm_nhom_cong nh where nh.ma = coalesce(cc.nhom_cong_ma, nhom_cong_mac_dinh(o.nguoi_id, v_b.khoa_phong_id)) and nh.bu_ngay_nghi_khong_cong)
     and (extract(isodow from o.ngay - 1) > 5 or exists (select 1 from dm_ngay_le l where l.ngay = o.ngay - 1));
end $function$;

-- Mở bảng: người theo quá trình công tác; "đã chuyển" = không thuộc khoa/phòng ngày nào trong tháng.
do $d$
declare v text := replace(pg_get_functiondef('public.bang_cong_mo(uuid,date)'::regprocedure), E'\r', '');
  a text := '''trong_khoa'', n.hoat_dong and coalesce(cc.khoa_cham_cong_id, n.khoa_phong_id) = p_khoa';
  b text := 'order by (coalesce(cc.khoa_cham_cong_id, n.khoa_phong_id) = p_khoa) desc';
  c text := 'where (n.hoat_dong and coalesce(cc.khoa_cham_cong_id, n.khoa_phong_id) = p_khoa)';
  e text := '''nhom_cong'', coalesce(cc.nhom_cong_ma, nhom_cong_mac_dinh(n.id))';
begin
  if (length(v) - length(replace(v, a, ''))) / length(a) <> 1 or (length(v) - length(replace(v, b, ''))) / length(b) <> 1
     or (length(v) - length(replace(v, c, ''))) / length(c) <> 1 or (length(v) - length(replace(v, e, ''))) / length(e) <> 1 then
    raise exception 'bang_cong_mo khác bản đã rà'; end if;
  v := replace(v, a, '''trong_khoa'', thuoc_bang_cong(n.id, p_khoa, v_thang)');
  v := replace(v, b, 'order by thuoc_bang_cong(n.id, p_khoa, v_thang) desc');
  v := replace(v, c, 'where thuoc_bang_cong(n.id, p_khoa, v_thang)');
  v := replace(v, e, '''nhom_cong'', coalesce(cc.nhom_cong_ma, nhom_cong_mac_dinh(n.id, p_khoa))');
  execute v;
end $d$;

-- Các chỗ hỏi "người thuộc khoa/phòng của bảng": theo quá trình công tác của tháng bảng.
do $d$
declare r record; v text; n int;
begin
  for r in select * from (values
    ('bang_cong_ds(date)', '(select count(*) from nguoi_dung n where n.hoat_dong and khoa_cham_cong(n.id) = k.id)',
       '(select count(distinct q.nguoi_id) from qua_trinh_cong_tac q where q.khoa_phong_id = k.id and q.tu_ngay <= (date_trunc(''month'', p_thang) + interval ''1 month - 1 day'')::date and coalesce(q.den_ngay, ''infinity''::date) >= date_trunc(''month'', p_thang)::date)', 1),
    ('bang_cong_ghi_abc(uuid,jsonb)', 'id = v_n and khoa_cham_cong(id) = v_b.khoa_phong_id', 'id = v_n and thuoc_bang_cong(id, v_b.khoa_phong_id, v_b.thang)', 1),
    ('bang_cong_ghi_lam_them(uuid,jsonb)', 'id = v_n and khoa_cham_cong(id) = v_b.khoa_phong_id', 'id = v_n and thuoc_bang_cong(id, v_b.khoa_phong_id, v_b.thang)', 1),
    ('kiem_khoa_cong(uuid,date)', 'where b.khoa_phong_id = khoa_cham_cong(p_nguoi) and b.trang_thai',
       'where b.khoa_phong_id in (khoa_cham_cong_ngay(p_nguoi, p_ngay), khoa_cham_cong_ngay(p_nguoi, p_ngay + 1)) and b.trang_thai', 1),
    ('bang_cong_kiem(uuid)', 'khoa_cham_cong(l.nguoi_id) = v_b.khoa_phong_id', 'thuoc_bang_cong(l.nguoi_id, v_b.khoa_phong_id, v_b.thang)', 2),
    ('bang_cong_kiem(uuid)', '(n.hoat_dong and khoa_cham_cong(n.id) = v_b.khoa_phong_id)', 'thuoc_bang_cong(n.id, v_b.khoa_phong_id, v_b.thang)', 1),
    ('bang_cong_kiem(uuid)', 'khoa_cham_cong(d.nguoi_nghi) = v_b.khoa_phong_id', 'thuoc_bang_cong(d.nguoi_nghi, v_b.khoa_phong_id, v_b.thang)', 1)
  ) t(ham, cu, moi, so) loop
    v := replace(pg_get_functiondef(r.ham::regprocedure), E'\r', '');
    n := (length(v) - length(replace(v, r.cu, ''))) / length(r.cu);
    if n <> r.so then raise exception '% : đoạn cần thay có % chỗ, cần %', r.ham, n, r.so; end if;
    execute replace(v, r.cu, r.moi);
  end loop;
end $d$;

-- ===== Phần 5: mở ký hiệu, nhật ký sửa ô =====
create table public.bang_cong_o_nhat_ky (
  id bigint generated always as identity primary key,
  bang_cong_id uuid not null references public.bang_cong(id) on delete cascade,
  nguoi_id uuid not null references public.nguoi_dung(id),
  ngay date not null,
  cu jsonb,
  moi jsonb,
  nguoi_sua uuid references public.nguoi_dung(id),
  sua_luc timestamptz not null default now());
create index bang_cong_o_nhat_ky_bang on public.bang_cong_o_nhat_ky(bang_cong_id, sua_luc);
create index bang_cong_o_nhat_ky_nguoi on public.bang_cong_o_nhat_ky(nguoi_id);    -- kiem_thu A7: khoá ngoại có index
create index bang_cong_o_nhat_ky_nguoi_sua on public.bang_cong_o_nhat_ky(nguoi_sua);
alter table public.bang_cong_o_nhat_ky enable row level security;
revoke all on public.bang_cong_o_nhat_ky from public, anon, authenticated;
comment on table public.bang_cong_o_nhat_ky is '3.0.0: nhật ký sửa ô bảng công (người sửa, lúc, ô cũ, ô mới). moi null = trả về tự động theo lịch.';

-- Luật còn chặn khi ghi tay (các luật khác chỉ tô đỏ ô): nghỉ phép ngày T7, CN, lễ.
create or replace function public.ky_hieu_chan(p_ngay date, p_kh text) returns text language sql stable security definer set search_path to 'public' as $f$
  select format('Ngày %s là %s, không chấm được %s', to_char(p_ngay, 'DD/MM'),
           case when exists (select 1 from dm_ngay_le l where l.ngay = p_ngay) then 'ngày lễ' when extract(isodow from p_ngay) = 6 then 'thứ 7' else 'chủ nhật' end, p_kh)
    from dm_ky_hieu_cong k
   where k.ma = p_kh and k.la_phep_nam and (extract(isodow from p_ngay) > 5 or exists (select 1 from dm_ngay_le l where l.ngay = p_ngay)) $f$;
revoke all on function public.ky_hieu_chan(date, text) from public, anon;
grant execute on function public.ky_hieu_chan(date, text) to authenticated;

-- Ô I khớp lịch khi cùng ngày có Trực lãnh đạo (I') và Trực viện (T).
do $d$
declare v text := replace(pg_get_functiondef('public.ky_hieu_loi(uuid,uuid,date,text)'::regprocedure), E'\r', '');
  a text := 'if p_kh = any(v_ca) or (p_kh = ''Tˣ'' and ''T'' = any(v_ca)) then return null; end if;';
begin
  execute replace(v, a, 'if p_kh = any(v_ca) or (p_kh = ''Tˣ'' and ''T'' = any(v_ca)) or (p_kh = ''I'' and ''I'''''' = any(v_ca) and ''T'' = any(v_ca)) then return null; end if;   -- 3.0.0: I = I'' + T');
end $d$;

create or replace function public.bang_cong_ghi(p_bang uuid, p_o jsonb) returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_b bang_cong%rowtype; v_toi uuid := (select id from nd_hien_tai()); r jsonb; v_kh text; v_p text; v_g numeric; v_d date; v_n uuid; v_tl boolean; v_loi text;
  v_cu bang_cong_o%rowtype; v_moi jsonb;
begin
  v_b := kiem_sua_bang_cong(p_bang, 'cham');
  if jsonb_typeof(p_o) <> 'array' or jsonb_array_length(p_o) > 2000 then raise exception 'Dữ liệu ô không hợp lệ'; end if;
  for r in select * from jsonb_array_elements(p_o) loop
    v_n := (r->>'nguoi_id')::uuid; v_d := (r->>'ngay')::date;
    if v_d not between v_b.thang and (v_b.thang + interval '1 month - 1 day')::date then raise exception 'Ngày % không thuộc tháng của bảng', v_d; end if;
    if not thuoc_bang_cong(v_n, v_b.khoa_phong_id, v_b.thang)
       and not exists (select 1 from bang_cong_o where bang_cong_id = p_bang and nguoi_id = v_n) then
      raise exception 'Người này không thuộc khoa/phòng của bảng'; end if;
    select * into v_cu from bang_cong_o where bang_cong_id = p_bang and nguoi_id = v_n and ngay = v_d;
    delete from bang_cong_o where bang_cong_id = p_bang and nguoi_id = v_n and ngay = v_d;
    if coalesce((r->>'tu_dong')::boolean, false) then
      v_moi := null;
    else
      v_kh := nullif(r->>'ky_hieu', ''); v_p := nullif(r->>'phien', ''); v_g := nullif(r->>'so_gio', '')::numeric;
      v_tl := coalesce((r->>'lan_banh')::boolean, false);
      if v_kh is not null and not exists (select 1 from dm_ky_hieu_cong where ma = v_kh and hoat_dong) then raise exception 'Ký hiệu % không có trong danh mục', v_kh; end if;
      if v_p is not null and v_p not in ('24', '12', 'nv') then raise exception 'Phiên trực không hợp lệ'; end if;
      if v_g is not null and (v_g <= 0 or v_g > 24) then raise exception 'Số giờ phải từ 0,5 đến 24'; end if;
      v_loi := ky_hieu_chan(v_d, v_kh);   -- 3.0.0: ký hiệu lệch lịch, không thuộc khoa chỉ tô đỏ, không chặn
      if v_loi is not null then raise exception '%', v_loi; end if;
      -- Ô trống hẳn vẫn ghi (nguon tay) để không tự điền lại.
      insert into bang_cong_o(bang_cong_id, nguoi_id, ngay, ky_hieu_ma, phien, so_gio, co_lan_banh, nguon, nguoi_sua)
      values (p_bang, v_n, v_d, v_kh, v_p, v_g, v_tl and v_kh = 'TP', 'tay', v_toi);
      v_moi := jsonb_strip_nulls(jsonb_build_object('k', v_kh, 'p', v_p, 'g', v_g, 'l', nullif(v_tl and v_kh = 'TP', false)));
    end if;
    if v_cu.nguoi_id is null or v_cu.nguon = 'tay' or v_moi is not null then
      insert into bang_cong_o_nhat_ky(bang_cong_id, nguoi_id, ngay, cu, moi, nguoi_sua)
      values (p_bang, v_n, v_d, case when v_cu.nguoi_id is not null then jsonb_strip_nulls(jsonb_build_object('k', v_cu.ky_hieu_ma, 'p', v_cu.phien,
                'g', v_cu.so_gio, 'l', nullif(v_cu.co_lan_banh, false), 't', v_cu.nguon = 'tay')) end, v_moi, v_toi);
    end if;
  end loop;
  perform tinh_bang_cong(p_bang);
end $function$;

do $d$
declare v text := replace(pg_get_functiondef('public.bang_cong_xac_nhan(uuid)'::regprocedure), E'\r', '');
  a text := E'  select count(*) into v_lech from bang_cong_lech(p_bang);   -- 2.21.0\n  if v_lech > 0 then raise exception ''Còn % ô không khớp lịch trực hoặc danh mục ký hiệu. Sửa các ô đánh dấu đỏ trước khi xác nhận.'', v_lech; end if;\n';
begin
  if position(a in v) = 0 then raise exception 'bang_cong_xac_nhan khác bản đã rà'; end if;
  execute replace(v, a, E'  -- 3.0.0: ô lệch lịch chỉ tô đỏ, không chặn xác nhận (anh Linh 30/12: mở ký hiệu, quan sát vài tháng rồi khoá dần)\n');
end $d$;

-- Nhật ký sửa ô của một bảng (người xem được bảng).
create or replace function public.bang_cong_nhat_ky(p_bang uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_q jsonb;
begin
  if (select id from nd_hien_tai()) is null then raise exception 'Chưa đăng nhập'; end if;
  select * into v_b from bang_cong where id = p_bang;
  if not found then raise exception 'Không có bảng công này'; end if;
  v_q := quyen_bang_cong(v_b.khoa_phong_id);
  if not ((v_q->>'cham')::boolean or (v_q->>'xac_nhan')::boolean or (v_q->>'toan_vien')::boolean) then
    raise exception 'Không có quyền xem bảng công khoa/phòng này'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('n', x.nguoi_id, 'ten', n.ho_ten, 'd', x.ngay, 'cu', x.cu, 'moi', x.moi,
            'nguoi_sua', s.ho_ten, 'luc', x.sua_luc) order by x.sua_luc desc, x.id desc)
     from (select * from bang_cong_o_nhat_ky where bang_cong_id = p_bang order by sua_luc desc, id desc limit 500) x
     join nguoi_dung n on n.id = x.nguoi_id left join nguoi_dung s on s.id = x.nguoi_sua), '[]'::jsonb);
end $f$;
revoke all on function public.bang_cong_nhat_ky(uuid) from public, anon;
grant execute on function public.bang_cong_nhat_ky(uuid) to authenticated;

-- Ô lệch toàn viện một tháng (quyền chấm công toàn viện).
create or replace function public.bang_cong_lech_ds(p_thang date) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if (select id from nd_hien_tai()) is null then raise exception 'Chưa đăng nhập'; end if;
  if not co_quyen('cham_cong_toan_vien') then raise exception 'Không có quyền xem bảng công toàn viện'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('khoa', k.ten, 'khoa_id', k.id, 'ten', n.ho_ten, 'd', x.ngay, 'k', o.ky_hieu_ma, 'loi', x.loi)
            order by k.ten, n.ho_ten, x.ngay)
     from bang_cong b join khoa_phong k on k.id = b.khoa_phong_id
     cross join lateral bang_cong_lech(b.id) x
     join nguoi_dung n on n.id = x.nguoi_id
     join bang_cong_o o on o.bang_cong_id = b.id and o.nguoi_id = x.nguoi_id and o.ngay = x.ngay
    where b.thang = date_trunc('month', p_thang)::date), '[]'::jsonb);
end $f$;
revoke all on function public.bang_cong_lech_ds(date) from public, anon;
grant execute on function public.bang_cong_lech_ds(date) to authenticated;

revoke all on function public.tinh_bang_cong(uuid) from public, anon;
revoke all on function public.bang_cong_ghi(uuid, jsonb) from public, anon;
grant execute on function public.bang_cong_ghi(uuid, jsonb) to authenticated;
revoke all on function public.nhom_cong_mac_dinh(uuid) from public, anon;

-- Tính lại các bảng đang chấm theo luật mới.
select count(*) filter (where tinh_bang_cong(b.id) is null) bang_tinh_lai from bang_cong b where b.trang_thai = 'dang_cham';

notify pgrst, 'reload schema';

-- ===== Phần 6: tự kiểm =====
do $k$
declare v text; n int;
begin
  -- Ai đang làm việc cũng có đúng 1 khoảng mở ở khoa chấm công hiện tại
  select count(*) into n from nguoi_dung u left join cham_cong_nguoi c on c.nguoi_id = u.id
   where u.hoat_dong and coalesce(c.khoa_cham_cong_id, u.khoa_phong_id) is not null
     and not exists (select 1 from qua_trinh_cong_tac q where q.nguoi_id = u.id and q.den_ngay is null and q.khoa_phong_id = coalesce(c.khoa_cham_cong_id, u.khoa_phong_id));
  if n > 0 then raise exception 'Tự kiểm: % người thiếu quá trình công tác', n; end if;
  -- Không còn hàm nào hỏi khoa hiện tại để lấy người của bảng công
  select string_agg(p.proname, ', ') into v from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname in ('bang_cong_mo', 'bang_cong_ds', 'bang_cong_ghi', 'bang_cong_ghi_abc', 'bang_cong_ghi_lam_them', 'bang_cong_kiem', 'tinh_bang_cong', 'kiem_khoa_cong')
     and p.prosrc ~ 'khoa_cham_cong\(';
  if v is not null then raise exception 'Tự kiểm: còn hỏi khoa hiện tại ở %', v; end if;
  if position('bang_cong_lech' in (select prosrc from pg_proc where oid = 'public.bang_cong_xac_nhan(uuid)'::regprocedure)) > 0
    then raise exception 'Tự kiểm: xác nhận còn chặn ô lệch'; end if;
  if position('ky_hieu_loi' in (select prosrc from pg_proc where oid = 'public.bang_cong_ghi(uuid,jsonb)'::regprocedure)) > 0
    then raise exception 'Tự kiểm: ghi ô còn chặn ký hiệu lệch'; end if;
  select string_agg(p.oid::regprocedure::text, ', ') into v from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')
     and p.proname in ('tg_qua_trinh_khong_chong', 'dong_bo_qua_trinh', 'tg_dong_bo_qua_trinh', 'thuoc_bang_cong', 'khoa_cham_cong_ngay',
       'nhom_cong_mac_dinh', 'tinh_bang_cong', 'bang_cong_mo', 'bang_cong_ghi', 'bang_cong_xac_nhan', 'ky_hieu_loi', 'ky_hieu_chan',
       'bang_cong_ds', 'bang_cong_ghi_abc', 'bang_cong_ghi_lam_them', 'kiem_khoa_cong', 'bang_cong_kiem', 'bang_cong_nhat_ky', 'bang_cong_lech_ds');
  if v is not null then raise exception 'Tự kiểm: khách gọi được %', v; end if;
  raise notice '3.0.0 chấm công: đạt (% khoảng công tác, % ô tự động các bảng đang chấm, trước %)',
    (select count(*) from qua_trinh_cong_tac),
    (select count(*) from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id where b.trang_thai = 'dang_cham' and o.nguon = 'tu_dong'),
    (select noi_dung from sao_luu_cc_300 where loai = 'o_truoc');
end $k$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch: psql -1 -v ON_ERROR_STOP=1). Chạy TRƯỚC hoàn tác của 3.0.0_quyen_mot_nguon.sql =====
-- drop trigger dong_bo_qua_trinh on public.nguoi_dung; drop trigger dong_bo_qua_trinh on public.cham_cong_nguoi;
-- do $h$ declare r record; begin
--   for r in select noi_dung from public.sao_luu_cc_300 where loai = 'ham' loop execute r.noi_dung; end loop;
--   update public.dm_ca_cong d set ky_hieu_ma = s.ky_hieu_ma, phien = s.phien, co_bu = s.co_bu, cong_rieng_t7 = s.cong_rieng_t7, cong_rieng_cn = s.cong_rieng_cn
--     from jsonb_populate_recordset(null::public.dm_ca_cong, (select noi_dung::jsonb from public.sao_luu_cc_300 where ten = 'dm_ca_cong')) s where s.id = d.id;
--   delete from public.dm_nhom_cong_ky_hieu;
--   insert into public.dm_nhom_cong_ky_hieu select * from jsonb_populate_recordset(null::public.dm_nhom_cong_ky_hieu, (select noi_dung::jsonb from public.sao_luu_cc_300 where ten = 'dm_nhom_cong_ky_hieu'));
--   update public.dm_ky_hieu_cong set cong_le = (select (noi_dung::jsonb->>'cong_le')::numeric from public.sao_luu_cc_300 where ten = 'dm_ky_hieu_cong_tx') where ma = 'Tˣ';
--   update public.dm_ky_hieu_cong set cong_thuong = 1 where ma = 'B1/2';
--   update public.bang_cong_o set ky_hieu_ma = 'I' where ky_hieu_ma = 'I''';
--   delete from public.dm_ky_hieu_cong where ma = 'I''';
-- end $h$;
-- alter table public.dm_ca_cong drop column cong_rieng_le; alter table public.dm_nhom_cong drop column bu_ngay_nghi_khong_cong;
-- drop function public.bang_cong_nhat_ky(uuid); drop function public.bang_cong_lech_ds(date); drop function public.ky_hieu_chan(date, text);
-- drop function public.nhom_cong_mac_dinh(uuid, uuid); drop function public.thuoc_bang_cong(uuid, uuid, date); drop function public.khoa_cham_cong_ngay(uuid, date);
-- drop function public.tg_dong_bo_qua_trinh(); drop function public.dong_bo_qua_trinh(uuid);
-- drop table public.bang_cong_o_nhat_ky; drop table public.qua_trinh_cong_tac; drop function public.tg_qua_trinh_khong_chong(); drop function public.ngay_hieu_luc();
-- delete from public.bang_cong_o o using public.bang_cong b where b.id = o.bang_cong_id and b.trang_thai = 'dang_cham' and o.nguon = 'tu_dong';
-- update public.bang_cong_o set cong_rieng = null where nguon = 'tay' and cong_rieng is not null;
-- insert into public.bang_cong_o select * from jsonb_populate_recordset(null::public.bang_cong_o, (select noi_dung::jsonb from public.sao_luu_cc_300 where ten = 'bang_cong_o_tu_dong'))
--   on conflict (bang_cong_id, nguoi_id, ngay) do nothing;
-- drop table public.sao_luu_cc_300;
-- notify pgrst, 'reload schema';

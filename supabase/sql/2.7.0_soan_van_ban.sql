-- 2.7.0 — Màn Soạn văn bản: danh mục căn cứ pháp lý, nội dung V/v, bản nháp.
-- Nghiệp vụ lấy từ kho riêng của anh Linh (app-van-ban-tram-y-te), bỏ phần bản quyền và cập nhật GitHub.
-- Đợt này CHƯA có AI: người soạn chọn loại văn bản, chọn căn cứ, điền các ô; app in dòng "Căn cứ ..." đúng thể thức.

-- ===== 1. Quyền mới =====
insert into dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
values ('soan_van_ban', 'Soạn văn bản', 'Mở màn Soạn văn bản, dùng danh mục căn cứ pháp lý', false, 11)
on conflict (ma) do nothing;

-- Ban Giám đốc có sẵn theo chức danh
insert into chuc_danh_quyen(chuc_danh_ma, quyen_ma)
select c.ma, 'soan_van_ban' from dm_chuc_danh c where c.ma in ('giam_doc', 'pho_giam_doc')
on conflict do nothing;

-- Phòng TCHC và Phòng KHTH cấp theo từng người (quản trị thu lại từng người được trong màn Người dùng & phân quyền)
insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap)
select n.id, 'soan_van_ban', true
from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
where n.hoat_dong and n.auth_id is not null and k.ten in ('PHÒNG TCHC', 'PHÒNG KHTH')
on conflict do nothing;

create or replace function public.duoc_soan_vb()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(co_quyen('quan_tri') or co_quyen('soan_van_ban'), false)
$$;
revoke all on function public.duoc_soan_vb() from public, anon;
grant execute on function public.duoc_soan_vb() to authenticated;

-- ===== 2. Danh mục căn cứ pháp lý =====
-- Giá trị cột loai và trang_thai ghi nguyên văn tiếng Việt như trong file Excel anh Linh điền,
-- để nạp vào không phải dịch qua lại (dịch là chỗ dễ sai nhất).
create table if not exists public.dm_can_cu (
  id bigint generated always as identity primary key,
  loai text not null check (loai in ('Luật','Bộ luật','Pháp lệnh','Nghị định','Thông tư','Thông tư liên tịch',
                                    'Văn bản hợp nhất','Quy chuẩn','Quyết định','Nghị quyết','Kế hoạch','Điều lệ','Văn bản khác')),
  so_hieu text,
  ngay date,
  co_quan text,
  trich_yeu text not null,
  noi_dung_ap_dung text,
  linh_vuc text,
  trang_thai text not null default 'Còn hiệu lực'
    check (trang_thai in ('Còn hiệu lực','Cần kiểm tra','Cần đối chiếu','Hết hiệu lực','Chưa có văn bản')),
  thay_the_boi text,
  da_tra boolean not null default false,
  ghi_chu text,
  kd text,
  hoat_dong boolean not null default true,
  tao_luc timestamptz not null default now()
);
create unique index if not exists dm_can_cu_so_hieu_ux on public.dm_can_cu(so_hieu) where so_hieu is not null;
create index if not exists dm_can_cu_kd_ix on public.dm_can_cu(kd);

-- Nhóm nhiệm vụ và nội dung V/v hay soạn
create table if not exists public.dm_nhiem_vu (
  id bigint generated always as identity primary key,
  nhom text not null,
  noi_dung text not null,
  loai_vb text,
  ai_ky text,
  thoi_gian text,
  luu_y text,
  hoat_dong boolean not null default true,
  thu_tu int not null default 0
);
create index if not exists dm_nhiem_vu_nhom_ix on public.dm_nhiem_vu(nhom);

-- Căn cứ gợi ý sẵn cho mỗi nhóm nhiệm vụ
create table if not exists public.dm_doi_chieu (
  nhom text primary key,
  linh_vuc text,
  so_hieu_ds text
);

-- ===== 3. Khung Word: thêm ô nhập và khung mục theo loại =====
alter table public.mau_van_ban add column if not exists ky_hieu text;
alter table public.mau_van_ban add column if not exists o_nhap jsonb not null default '[]'::jsonb;
alter table public.mau_van_ban add column if not exists khung_muc jsonb not null default '[]'::jsonb;

-- ===== 4. Bản nháp văn bản =====
create table if not exists public.van_ban_nhap (
  id uuid primary key default gen_random_uuid(),
  nguoi_id uuid not null references public.nguoi_dung(id),
  mau_ma text references public.mau_van_ban(ma),
  ve_viec text not null default '',
  o_nhap jsonb not null default '{}'::jsonb,
  can_cu_ids bigint[] not null default '{}',
  du_toan jsonb not null default '[]'::jsonb,
  ten_file text,
  storage_path text,
  tao_luc timestamptz not null default now(),
  sua_luc timestamptz
);
create index if not exists van_ban_nhap_nguoi_ix on public.van_ban_nhap(nguoi_id, tao_luc desc);

-- ===== 5. RLS =====
alter table public.dm_can_cu enable row level security;
alter table public.dm_nhiem_vu enable row level security;
alter table public.dm_doi_chieu enable row level security;
alter table public.van_ban_nhap enable row level security;

drop policy if exists dm_can_cu_xem on public.dm_can_cu;
create policy dm_can_cu_xem on public.dm_can_cu for select to authenticated using (duoc_soan_vb());
drop policy if exists dm_can_cu_sua on public.dm_can_cu;
create policy dm_can_cu_sua on public.dm_can_cu for all to authenticated
  using (co_quyen('quan_tri')) with check (co_quyen('quan_tri'));

drop policy if exists dm_nhiem_vu_xem on public.dm_nhiem_vu;
create policy dm_nhiem_vu_xem on public.dm_nhiem_vu for select to authenticated using (duoc_soan_vb());
drop policy if exists dm_nhiem_vu_sua on public.dm_nhiem_vu;
create policy dm_nhiem_vu_sua on public.dm_nhiem_vu for all to authenticated
  using (co_quyen('quan_tri')) with check (co_quyen('quan_tri'));

drop policy if exists dm_doi_chieu_xem on public.dm_doi_chieu;
create policy dm_doi_chieu_xem on public.dm_doi_chieu for select to authenticated using (duoc_soan_vb());
drop policy if exists dm_doi_chieu_sua on public.dm_doi_chieu;
create policy dm_doi_chieu_sua on public.dm_doi_chieu for all to authenticated
  using (co_quyen('quan_tri')) with check (co_quyen('quan_tri'));

-- Bản nháp: của ai người đó thấy; quản trị thấy hết
drop policy if exists van_ban_nhap_xem on public.van_ban_nhap;
create policy van_ban_nhap_xem on public.van_ban_nhap for select to authenticated
  using (nguoi_id = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri'));
drop policy if exists van_ban_nhap_them on public.van_ban_nhap;
create policy van_ban_nhap_them on public.van_ban_nhap for insert to authenticated
  with check (nguoi_id = (select h.id from nd_hien_tai() h) and duoc_soan_vb());
drop policy if exists van_ban_nhap_sua on public.van_ban_nhap;
create policy van_ban_nhap_sua on public.van_ban_nhap for update to authenticated
  using (nguoi_id = (select h.id from nd_hien_tai() h))
  with check (nguoi_id = (select h.id from nd_hien_tai() h));
drop policy if exists van_ban_nhap_xoa on public.van_ban_nhap;
create policy van_ban_nhap_xoa on public.van_ban_nhap for delete to authenticated
  using (nguoi_id = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri'));

-- ===== 5b. Tên khoa/phòng dùng trong văn bản =====
-- Cột ten là tên viết tắt dùng trong app ("PHÒNG TCHC"); văn bản phải ghi đủ ("Phòng Tổ chức Hành chính").
alter table public.khoa_phong add column if not exists ten_vb text;
update public.khoa_phong set ten_vb = case ten
  when 'BAN GIÁM ĐỐC' then 'Ban Giám đốc'
  when 'KHOA CĐHA' then 'Khoa Chẩn đoán hình ảnh'
  when 'KHOA DƯỢC' then 'Khoa Dược'
  when 'KHOA HSCC' then 'Khoa Hồi sức cấp cứu'
  when 'KHOA KHÁM BỆNH' then 'Khoa Khám bệnh'
  when 'KHOA NGOẠI' then 'Khoa Ngoại'
  when 'KHOA NHI' then 'Khoa Nhi'
  when 'KHOA NỘI' then 'Khoa Nội'
  when 'KHOA SẢN' then 'Khoa Sản'
  when 'PHÒNG KHTH' then 'Phòng Kế hoạch Tổng hợp'
  when 'PHÒNG TCHC' then 'Phòng Tổ chức Hành chính'
  when 'PHÒNG TCKT' then 'Phòng Tài chính Kế toán'
  else ten end
where ten_vb is null;

-- ===== 6. Một màn mở = 1 lượt hỏi =====
create or replace function public.van_ban_mo()
returns jsonb language sql stable security invoker set search_path to 'public' as $$
  select jsonb_build_object(
    'duoc_soan', duoc_soan_vb(),
    'la_quan_tri', co_quyen('quan_tri'),
    'khoa_toi', (select coalesce(k.ten_vb, k.ten) from nd_hien_tai() h join khoa_phong k on k.id = h.khoa_phong_id),
    'mau', coalesce((select jsonb_agg(to_jsonb(m) order by m.thu_tu)
                     from (select ma, ten, loai, mo_ta, ky_hieu, o_nhap, khung_muc, thu_tu
                           from mau_van_ban where hoat_dong) m), '[]'::jsonb),
    'can_cu', coalesce((select jsonb_agg(to_jsonb(c) order by c.id)
                        from (select id, loai, so_hieu, ngay, co_quan, trich_yeu, noi_dung_ap_dung,
                                     linh_vuc, trang_thai, thay_the_boi, da_tra, ghi_chu
                              from dm_can_cu where hoat_dong) c), '[]'::jsonb),
    'nhiem_vu', coalesce((select jsonb_agg(to_jsonb(v) order by v.nhom, v.thu_tu, v.id)
                          from (select id, nhom, noi_dung, loai_vb, ai_ky, thoi_gian, luu_y, thu_tu
                                from dm_nhiem_vu where hoat_dong) v), '[]'::jsonb),
    'doi_chieu', coalesce((select jsonb_agg(to_jsonb(d) order by d.nhom)
                           from (select nhom, linh_vuc, so_hieu_ds from dm_doi_chieu) d), '[]'::jsonb)
  )
$$;
revoke all on function public.van_ban_mo() from public, anon;
grant execute on function public.van_ban_mo() to authenticated;

-- ===== 7. Nạp căn cứ từ file Excel (quản trị gọi, thay toàn bộ danh mục) =====
create or replace function public.nap_can_cu(p_ds jsonb)
returns int language plpgsql security invoker set search_path to 'public' as $$
declare v_n int;
begin
  if not co_quyen('quan_tri') then raise exception 'Chỉ quản trị được nạp danh mục căn cứ'; end if;
  delete from dm_can_cu;
  insert into dm_can_cu(loai, so_hieu, ngay, co_quan, trich_yeu, noi_dung_ap_dung,
                        linh_vuc, trang_thai, thay_the_boi, da_tra, ghi_chu, kd)
  select x.loai, nullif(x.so_hieu, ''), x.ngay, nullif(x.co_quan, ''), x.trich_yeu,
         nullif(x.noi_dung_ap_dung, ''), nullif(x.linh_vuc, ''),
         coalesce(nullif(x.trang_thai, ''), 'Còn hiệu lực'), nullif(x.thay_the_boi, ''),
         coalesce(x.da_tra, false), nullif(x.ghi_chu, ''),
         khong_dau(coalesce(x.so_hieu, '') || ' ' || x.trich_yeu || ' ' || coalesce(x.noi_dung_ap_dung, ''))
  from jsonb_to_recordset(p_ds) as x(loai text, so_hieu text, ngay date, co_quan text, trich_yeu text,
                                     noi_dung_ap_dung text, linh_vuc text, trang_thai text,
                                     thay_the_boi text, da_tra boolean, ghi_chu text);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.nap_can_cu(jsonb) from public, anon;
grant execute on function public.nap_can_cu(jsonb) to authenticated;

-- ===== 8. Ô nhập và khung mục cho 3 khung Word đang dùng =====
-- Chỗ thay trong khung mục: {can_cu} các dòng căn cứ (mỗi dòng một đoạn),
-- {don_vi_soan} tên khoa/phòng người soạn, {vv_thuong}/{vv_hoa} nội dung Về việc, còn lại là mã ô nhập.
-- Mục có "bo_khi_trong": true thì mọi ô của mục đó bỏ trống là bỏ luôn mục, không in ra "[...]".

update mau_van_ban set ky_hieu='TTr',
 o_nhap = '[
  {"ma":"tinh_hinh","nhan":"Tình hình thực tế, lý do đề nghị","kieu":"area","goi_y":"Ví dụ: Máy X-quang tại Khoa Chẩn đoán hình ảnh hỏng từ ngày 02/12/2026, đã mời kỹ thuật kiểm tra và báo giá sửa chữa."},
  {"ma":"de_nghi","nhan":"Nội dung đề nghị","kieu":"area","goi_y":"Ví dụ: Cho chủ trương sửa chữa máy X-quang; giao Phòng Tổ chức Hành chính lấy báo giá và thực hiện thủ tục mua sắm."},
  {"ma":"kinh_phi","nhan":"Kinh phí dự kiến","kieu":"text","goi_y":"12.500.000 đồng"},
  {"ma":"nguon_kinh_phi","nhan":"Nguồn kinh phí","kieu":"text","goi_y":"Nguồn chi thường xuyên của bệnh viện"}
 ]'::jsonb,
 khung_muc = '[
  {"tieu_de":"","cau_mau":"{can_cu}"},
  {"tieu_de":"","cau_mau":"{tinh_hinh}"},
  {"tieu_de":"","cau_mau":"Từ tình hình trên, {don_vi_soan} kính trình Giám đốc Bệnh viện xem xét, quyết định các nội dung sau:\n{de_nghi}"},
  {"tieu_de":"","cau_mau":"Kinh phí dự kiến: {kinh_phi}.\nNguồn kinh phí: {nguon_kinh_phi}.","bo_khi_trong":true},
  {"tieu_de":"","cau_mau":"Kính trình Giám đốc Bệnh viện xem xét, quyết định./."}
 ]'::jsonb
where ma='tt_giam_doc';

update mau_van_ban set ky_hieu='TTr',
 mo_ta='Bệnh viện xin Công ty (cấp trên) hỗ trợ, cho chủ trương hoặc phê duyệt (mượn xe, nhân lực, chủ trương…). Văn bản gửi Công ty là văn bản pháp quy: dựng theo đúng bản năm trước, chỉ đổi năm, ngày, số hiệu và số liệu.',
 o_nhap = '[
  {"ma":"tinh_hinh","nhan":"Tình hình thực tế, lý do đề nghị","kieu":"area"},
  {"ma":"de_nghi","nhan":"Nội dung đề nghị Công ty","kieu":"area"},
  {"ma":"kinh_phi","nhan":"Kinh phí dự kiến","kieu":"text"},
  {"ma":"nguon_kinh_phi","nhan":"Nguồn kinh phí","kieu":"text"}
 ]'::jsonb,
 khung_muc = '[
  {"tieu_de":"","cau_mau":"{can_cu}"},
  {"tieu_de":"","cau_mau":"{tinh_hinh}"},
  {"tieu_de":"","cau_mau":"Từ tình hình trên, Bệnh viện Đa khoa Cao su Dầu Tiếng kính trình Tổng Giám đốc Công ty xem xét, cho chủ trương các nội dung sau:\n{de_nghi}"},
  {"tieu_de":"","cau_mau":"Kinh phí dự kiến: {kinh_phi}.\nNguồn kinh phí: {nguon_kinh_phi}.","bo_khi_trong":true},
  {"tieu_de":"","cau_mau":"Kính trình Tổng Giám đốc Công ty xem xét, quyết định./."}
 ]'::jsonb
where ma='tt_tong_giam_doc';

update mau_van_ban set ky_hieu='QĐ',
 o_nhap = '[
  {"ma":"noi_dung_qd","nhan":"Nội dung Điều 1","kieu":"area","goi_y":"Ví dụ: Thành lập Tổ kiểm kê tài sản năm 2026, gồm các ông, bà có tên sau:\n1. Ông/bà …, Trưởng phòng Tổ chức Hành chính - Tổ trưởng"},
  {"ma":"dieu_2","nhan":"Nội dung Điều 2 (nhiệm vụ, trách nhiệm)","kieu":"area"},
  {"ma":"hieu_luc","nhan":"Hiệu lực thi hành","kieu":"text","goi_y":"kể từ ngày ký"}
 ]'::jsonb,
 khung_muc = '[
  {"tieu_de":"","cau_mau":"{can_cu}"},
  {"tieu_de":"","cau_mau":"Xét đề nghị của Phòng Tổ chức Hành chính,"},
  {"tieu_de":"","cau_mau":"QUYẾT ĐỊNH:"},
  {"tieu_de":"","cau_mau":"Điều 1. {noi_dung_qd}"},
  {"tieu_de":"","cau_mau":"Điều 2. {dieu_2}"},
  {"tieu_de":"","cau_mau":"Điều 3. Quyết định này có hiệu lực {hieu_luc}.\nTrưởng các Khoa, Phòng, bộ phận liên quan và các ông, bà có tên tại Điều 1 chịu trách nhiệm thi hành Quyết định này./."}
 ]'::jsonb
where ma='qd_giam_doc';

-- ===== 9. Kiểm trên CSDL thật (chạy rồi tự lùi, không để lại dữ liệu) — 8/8 ĐẠT ngày 15/12/2026 =====
do $$
declare v_tchc uuid; v_thuong uuid; v_auth_tchc uuid; v_auth_thuong uuid; v_n int; v_dat int := 0;
begin
  select n.id, n.auth_id into v_tchc, v_auth_tchc from nguoi_dung n join khoa_phong k on k.id=n.khoa_phong_id
   where k.ten='PHÒNG TCHC' and n.hoat_dong and n.auth_id is not null and not n.la_quan_tri limit 1;
  select n.id, n.auth_id into v_thuong, v_auth_thuong from nguoi_dung n join khoa_phong k on k.id=n.khoa_phong_id
   where k.ten='KHOA NỘI' and n.hoat_dong and n.auth_id is not null limit 1;
  if v_tchc is null or v_thuong is null then raise exception 'Không tìm được người để đóng vai'; end if;

  insert into dm_can_cu(loai, so_hieu, trich_yeu, co_quan, trang_thai, da_tra)
  values ('Nghị định','KIEMTHU/2026/NĐ-CP','Về việc kiểm thử','Chính phủ','Còn hiệu lực',true);

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', v_auth_tchc, 'role','authenticated')::text, true);
  -- P1 người phòng TCHC có quyền soạn văn bản
  if not duoc_soan_vb() then raise exception 'P1 HỎNG'; end if; v_dat := v_dat + 1;
  -- P2 đọc được danh mục căn cứ
  select count(*) into v_n from dm_can_cu;
  if v_n = 0 then raise exception 'P2 HỎNG: không đọc được danh mục căn cứ'; end if; v_dat := v_dat + 1;
  -- P3 hàm gộp trả đúng quyền và tên phòng dùng trong văn bản
  if (van_ban_mo()->>'duoc_soan') <> 'true' or (van_ban_mo()->>'khoa_toi') <> 'Phòng Tổ chức Hành chính'
    then raise exception 'P3 HỎNG: van_ban_mo trả sai (%)', van_ban_mo()->>'khoa_toi'; end if; v_dat := v_dat + 1;
  -- P4 không phải quản trị thì không sửa được danh mục căn cứ
  begin
    update dm_can_cu set ghi_chu='thử sửa' where so_hieu='KIEMTHU/2026/NĐ-CP';
    get diagnostics v_n = row_count;
    if v_n > 0 then raise exception 'P4 HỎNG: sửa được danh mục căn cứ'; end if;
  exception when insufficient_privilege then null; end;
  v_dat := v_dat + 1;
  -- P5 không phải quản trị thì không nạp được danh mục
  begin
    perform nap_can_cu('[]'::jsonb);
    raise exception 'P5 HỎNG: nạp được danh mục';
  exception when others then if sqlerrm like 'P5 HỎNG%' then raise; end if; end;
  v_dat := v_dat + 1;
  -- P6 ghi được bản nháp của chính mình
  insert into van_ban_nhap(nguoi_id, mau_ma, ve_viec) values (v_tchc, 'tt_giam_doc', 'Kiểm thử');
  v_dat := v_dat + 1;
  -- P7 không ghi được bản nháp đứng tên người khác
  begin
    insert into van_ban_nhap(nguoi_id, mau_ma, ve_viec) values (v_thuong, 'tt_giam_doc', 'Mạo danh');
    raise exception 'P7 HỎNG: ghi được bản nháp đứng tên người khác';
  exception when insufficient_privilege then null;
    when others then if sqlerrm like 'P7 HỎNG%' then raise; end if; end;
  v_dat := v_dat + 1;
  -- P8 nhân viên khoa khác: không có quyền, RLS chặn thật chứ không chỉ ẩn nút
  reset role; set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', v_auth_thuong, 'role','authenticated')::text, true);
  if duoc_soan_vb() then raise exception 'P8 HỎNG: nhân viên khoa Nội có quyền soạn'; end if;
  select count(*) into v_n from dm_can_cu;
  if v_n > 0 then raise exception 'P8 HỎNG: đọc được danh mục căn cứ'; end if;
  select count(*) into v_n from van_ban_nhap;
  if v_n > 0 then raise exception 'P8 HỎNG: thấy bản nháp của người khác'; end if;
  v_dat := v_dat + 1;

  reset role;
  raise exception 'KIỂM THỬ 2.7.0 ĐẠT % / 8 mục (tự lùi, không để lại dữ liệu)', v_dat;
end $$;

-- ===== HOÀN TÁC =====
-- drop function if exists public.nap_can_cu(jsonb);
-- drop function if exists public.van_ban_mo();
-- drop function if exists public.duoc_soan_vb();
-- drop table if exists public.van_ban_nhap;
-- drop table if exists public.dm_doi_chieu;
-- drop table if exists public.dm_nhiem_vu;
-- drop table if exists public.dm_can_cu;
-- alter table public.mau_van_ban drop column if exists khung_muc;
-- alter table public.mau_van_ban drop column if exists o_nhap;
-- alter table public.mau_van_ban drop column if exists ky_hieu;
-- alter table public.khoa_phong drop column if exists ten_vb;
-- delete from nguoi_dung_quyen where quyen_ma = 'soan_van_ban';
-- delete from chuc_danh_quyen where quyen_ma = 'soan_van_ban';
-- delete from dm_quyen where ma = 'soan_van_ban';

-- 2.11.0: danh mục nghề nghiệp cho người dùng, để app Xét nghiệm tại nhà biết ai là bác sĩ, ai là kỹ thuật viên.
-- Anh Linh 19/12: "bản nhân sự của mình ko có cột nào ghi chức vụ bác sĩ hay điều dưỡng hết hả?";
-- "Bên xn nó ko biết ai là bs ai là ktv để phân vai vô app nó đc xem kq, vậy này chắc phải sửa lại cột đó 1 chút rồi,
--  để thứ 2 tui nói thảo cập nhật lại cho chuẩn, bồ tạo sẵn đi nhé".
--
-- 1. dm_nghe_nghiep: danh mục nghề nghiệp (chuyên môn người đó đang làm). Tách hẳn khỏi dm_chuc_danh:
--    chức danh là vị trí quản lý (ai là lãnh đạo, quyền mặc định), nghề nghiệp là chuyên môn. Một người có đúng một nghề.
-- 2. nguoi_dung.nghe_nghiep_ma trỏ danh mục, để trống được (chưa cập nhật). chuc_vu, chuyen_mon giữ nguyên làm chữ hiển thị.
-- 3. Điền sẵn nghề cho người có chức vụ và chuyên môn khớp rõ (vd chức vụ Điều dưỡng, chuyên môn Cử nhân điều dưỡng).
--    Chỗ hai ô nói khác nhau (vd chức vụ Điều dưỡng, chuyên môn Y sỹ) thì để trống cho quản trị chọn.
-- 4. luu_nguoi_dung thêm tham số p_nghe_nghiep (không gửi = giữ nguyên, '' = bỏ trống). luu_nghe_nghiep: quản trị thêm, sửa danh mục.
-- 5. ds_nguoi_truc thêm cột nghe_nghiep_ma (lịch trực, lịch công tác nhận ra bác sĩ theo danh mục thay vì dò chữ).
-- 6. View giao_tiep.nhan_su_xn thêm 2 cột cuối nghe_nghiep_ma, ten_nghe_nghiep và trả MỌI người dùng
--    (trước chỉ người đã từng có vai XN), để quản trị app XN thấy bác sĩ, kỹ thuật viên mà cấp vai bên đó.
--    8 cột cũ giữ nguyên tên, kiểu, thứ tự.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.11.0_nghe_nghiep.sql
-- Phần 0 dừng lại nếu hàm trên máy chủ khác bản 2.10.0. HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2110.

-- ===== Phần 0: đối chiếu =====
-- md5 tính trên thân hàm đã bỏ ký tự \r (tệp chép qua máy Windows có thể mang \r\n).
do $k$
declare r record; v_sai text := '';
begin
  for r in select * from (values
    ('public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb)', '40cb0d5b0fc09c5f6a187ee6a266e920'),
    ('public.nd_ho_so(uuid)', 'd660f67fe1c633e2772fa1734409a6ae'),
    ('public.nguoi_dung_ds()', '48eb789585370ee0c7d59ded767314fd'),
    ('public.ds_nguoi_truc()', 'ed9471dad392d8d33c4ff663463efb5b'),
    ('giao_tiep.tinh_nhan_su_xn()', 'a438f33cd5d6396025810e57f4811cec')) t(ham, md5) loop
    if coalesce((select md5(replace(p.prosrc, E'\r', '')) from pg_proc p where p.oid = to_regprocedure(r.ham)) <> r.md5, true) then
      v_sai := v_sai || ' ' || r.ham;
    end if;
  end loop;
  if v_sai <> '' then raise exception 'Hàm trên máy chủ khác bản 2.10.0, dừng lại:%', v_sai; end if;
  if to_regclass('public.dm_nghe_nghiep') is not null then raise exception 'Đã có bảng dm_nghe_nghiep: tệp này đã chạy rồi'; end if;
  if to_regclass('public.sao_luu_ham_2110') is not null then raise exception 'Đã có bảng sao_luu_ham_2110: đổi tên bảng đó trước khi chạy lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2110 (
  id bigint generated always as identity primary key,
  ten text not null,
  dinh_nghia text not null,
  luu_luc timestamptz not null default now()
);
revoke all on public.sao_luu_ham_2110 from anon, authenticated;
alter table public.sao_luu_ham_2110 enable row level security;
insert into public.sao_luu_ham_2110(ten, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
where p.oid in ('public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb)'::regprocedure,
  'public.nd_ho_so(uuid)'::regprocedure, 'public.nguoi_dung_ds()'::regprocedure,
  'public.ds_nguoi_truc()'::regprocedure, 'giao_tiep.tinh_nhan_su_xn()'::regprocedure, 'public.kiem_thu()'::regprocedure);

-- Thay một đoạn trong định nghĩa hàm. Bỏ \r trước khi tìm để không vấp tệp mang \r\n.
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: danh mục nghề nghiệp =====
create table public.dm_nghe_nghiep (
  ma text primary key check (ma ~ '^[a-z][a-z0-9_]{1,39}$'),
  ten text not null check (length(trim(ten)) between 2 and 80),
  mo_ta text,
  hoat_dong boolean not null default true,   -- ẩn khỏi ô chọn; người đang mang nghề này vẫn giữ
  thu_tu smallint not null default 0
);
comment on table public.dm_nghe_nghiep is 'Nghề nghiệp (chuyên môn đang làm) của nhân viên. Mã là khoá app khác dùng: không đổi mã, muốn thôi thì ẩn.';
create unique index dm_nghe_nghiep_ten_uq on public.dm_nghe_nghiep(lower(trim(ten)));
insert into public.dm_nghe_nghiep(ma, ten, mo_ta, thu_tu) values
  ('bac_si',              'Bác sĩ',                       'Bác sĩ đa khoa, chuyên khoa, y học cổ truyền', 10),
  ('y_si',                'Y sĩ',                         'Y sĩ đa khoa, y sĩ y học cổ truyền', 20),
  ('dieu_duong',          'Điều dưỡng',                   null, 30),
  ('ho_sinh',             'Hộ sinh',                      null, 40),
  ('ktv_xet_nghiem',      'Kỹ thuật viên xét nghiệm',     null, 50),
  ('ktv_hinh_anh',        'Kỹ thuật viên hình ảnh',       'X-quang, siêu âm, CT', 60),
  ('ktv_khac',            'Kỹ thuật viên khác',           'Vật lý trị liệu, phục hình răng và các kỹ thuật khác', 70),
  ('duoc_si',             'Dược sĩ',                      null, 80),
  ('ke_toan',             'Kế toán, viện phí',            null, 90),
  ('hanh_chinh',          'Hành chính, văn phòng',        'Văn thư, nhân sự, kế hoạch tổng hợp', 100),
  ('cong_nghe_thong_tin', 'Công nghệ thông tin',          null, 110),
  ('ky_thuat_bao_tri',    'Kỹ thuật, bảo trì',            'Điện, nước, máy móc', 120),
  ('lai_xe',              'Lái xe',                       null, 130),
  ('ho_ly',               'Hộ lý',                        null, 140),
  ('ve_sinh',             'Vệ sinh, tạp vụ',              null, 150),
  ('khac',                'Khác',                         null, 990);
alter table public.dm_nghe_nghiep enable row level security;
create policy dnn_xem on public.dm_nghe_nghiep for select to authenticated using (true);
revoke insert, update, delete, truncate on public.dm_nghe_nghiep from anon, authenticated;
grant select on public.dm_nghe_nghiep to authenticated;

alter table public.nguoi_dung add column nghe_nghiep_ma text references public.dm_nghe_nghiep(ma) on update restrict on delete restrict;
create index nguoi_dung_nghe_nghiep_ma_idx on public.nguoi_dung(nghe_nghiep_ma);
comment on column public.nguoi_dung.nghe_nghiep_ma is 'Nghề nghiệp theo dm_nghe_nghiep. Trống = chưa cập nhật. chuc_vu, chuyen_mon là chữ hiển thị.';

-- ===== Phần 3: điền sẵn nghề cho chỗ khớp rõ =====
-- Chữ không dấu, chỉ còn chữ thường, số và dấu cách: "Đ.Dưỡng Trưởng Bv" → "d duong truong bv".
create or replace function pg_temp._kd(p text) returns text language sql immutable as $f$
  select ' ' || trim(regexp_replace(lower(translate(coalesce(p, ''),
    'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ',
    'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyydaaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd')),
    '[^a-z0-9]+', ' ', 'g')) || ' '
$f$;
-- Các nghề nhận ra được trong một ô chữ (đã qua _kd).
create or replace function pg_temp._nghe_trong(t text) returns text[] language sql immutable as $f$
  select array_remove(array[
    case when t ~ ' (bac s[iy]|bs) ' then 'bac_si' end,
    case when t ~ ' (y s[iy]|ys) ' then 'y_si' end,
    case when t ~ ' (dieu duong|dd|d duong|dduong) ' then 'dieu_duong' end,
    case when t ~ ' (nhs|ho sinh) ' then 'ho_sinh' end,
    case when t ~ ' (xet nghiem|xn) ' then 'ktv_xet_nghiem' end,
    case when t ~ ' (xq|x quang|hinh anh|ha|cdha) ' then 'ktv_hinh_anh' end,
    case when t ~ ' (duoc|phat thuoc)' then 'duoc_si' end,
    case when t ~ ' (ke toan|vien phi) ' then 'ke_toan' end,
    case when t ~ ' (tchc|hanh chinh|hanh chanh|van thu) ' then 'hanh_chinh' end,
    case when t ~ ' (cntt|cong nghe thong tin|chuyen vien mang) ' then 'cong_nghe_thong_tin' end,
    case when t ~ ' (ky su dien|dien nuoc|sua chua) ' then 'ky_thuat_bao_tri' end,
    case when t ~ ' (tai xe|lai xe) ' then 'lai_xe' end,
    case when t ~ ' (ho ly) ' then 'ho_ly' end,
    case when t ~ ' (ve sinh|tap vu) ' then 've_sinh' end], null)
$f$;
-- Đoán nghề từ chức vụ (cv) và chuyên môn (cm). Chỉ trả khi rõ, không rõ trả null:
--  a) chuyên môn ra đúng 1 nghề, và chức vụ cũng nói nghề đó, hoặc chức vụ chỉ là chức quản lý (trưởng, phó, phụ trách, giám đốc);
--  b) chuyên môn chỉ ghi chung "KTV" và chức vụ ra đúng 1 loại kỹ thuật viên;
--  c) chuyên môn không ra nghề nào và chức vụ ra đúng 1 nghề không phải chuyên môn y (kế toán, lái xe, vệ sinh...).
create or replace function pg_temp._doan_nghe(p_cv text, p_cm text) returns text language plpgsql immutable as $f$
declare
  v_cv text := pg_temp._kd(p_cv); v_cm text := pg_temp._kd(p_cm);
  v_ncv text[] := pg_temp._nghe_trong(v_cv); v_ncm text[] := pg_temp._nghe_trong(v_cm);
  v_ql boolean := v_cv ~ ' (truong|pho|phu trach|giam doc|gd) ';
  v_y text[] := array['bac_si','y_si','dieu_duong','ho_sinh','ktv_xet_nghiem','ktv_hinh_anh','ktv_khac','duoc_si'];
begin
  if cardinality(v_ncm) = 1 then
    if v_ncm[1] = any(v_ncv) or (cardinality(v_ncv) = 0 and v_ql) then return v_ncm[1]; end if;
    return null;
  end if;
  if cardinality(v_ncm) > 1 then return null; end if;
  if v_cm ~ ' (ktv|ky thuat vien) ' and cardinality(v_ncv) = 1 and v_ncv[1] like 'ktv\_%' then return v_ncv[1]; end if;
  if cardinality(v_ncv) = 1 and v_ncv[1] <> all(v_y) then return v_ncv[1]; end if;
  return null;
end $f$;

-- Mẫu chữ đang có trên máy chủ (bản 17/12): mỗi dòng phải đoán đúng như cột 3. Sai một dòng là dừng cả bản.
do $m$
declare r record; v_sai text := '';
begin
  for r in select * from (values
    ('Bác sĩ', 'Bác sỹ ĐK', 'bac_si'), ('Bác sĩ', 'BS CK I', 'bac_si'), ('Bác sỹ tr. Khoa', 'BS -CK I', 'bac_si'),
    ('BS Tr. Khoa CĐHA', 'BS CK I', 'bac_si'), ('Bs. P. GĐ (1/7/2021)', 'Bác sĩ CKI', 'bac_si'),
    ('Phụ trách khoa Hồi sức cấp cứu', 'Bác sỹ ĐK', 'bac_si'), ('Phó phụ trách khoa Khám bệnh', 'Bác sỹ ĐK', 'bac_si'),
    ('Bác sỹ Nhi khoa', 'Bác sỹ Nhi Khoa', 'bac_si'), ('Y sỹ', 'Y sỹ', 'y_si'), ('Phụ trách khoa', 'Y sĩ YHCT', 'y_si'),
    ('Điều dưỡng', 'Cử nhân điều dưỡng', 'dieu_duong'), ('Điều dưỡng', 'Điều dưỡng trung học', 'dieu_duong'),
    ('Đ.Dưỡng Trưởng Bv', 'Cử nhân điều dưỡng', 'dieu_duong'), ('ĐDưỡng trưởng khoa', 'Cử nhân điều dưỡng', 'dieu_duong'),
    ('Đ dưỡng tr. Khoa', 'Cử nhân điều dưỡng', 'dieu_duong'), ('ĐD trưởng khoa CC', 'Cử nhân điều dưỡng', 'dieu_duong'),
    ('NHS điều trị', 'NHS TH', 'ho_sinh'), ('NHS - Phụ trách khoa Sản', 'CN NHS', 'ho_sinh'),
    ('KTV xét nghiệm', 'CN KT XN Y', 'ktv_xet_nghiem'), ('KTV xét nghiệm', 'KTV  TC', 'ktv_xet_nghiem'),
    ('Tổ trưởng( 1/9/2021)', 'CN XN Y', 'ktv_xet_nghiem'), ('KTV XQ', 'CĐ KT HA YH', 'ktv_hinh_anh'),
    ('Phát thuốc', 'Dược sỹ đại học', 'duoc_si'), ('Trưởng khoa- 1/9/2021', 'Dược sỹ CKI', 'duoc_si'),
    ('Trưởng P. KHTH (1/10)', 'Dược sỹ CKI', 'duoc_si'), ('Viện phí', 'Cử nhân kế toán', 'ke_toan'),
    ('Nv kế toán', 'Cử nhân quản trị kinh doanh', 'ke_toan'), ('Phó Giám đốc', 'Thạc sĩ Kế toán', 'ke_toan'),
    ('Nhân viên TCHC', 'Cử nhân quản trị kinh doanh', 'hanh_chinh'), ('Chuyên viên mạng', 'CĐ CNTT', 'cong_nghe_thong_tin'),
    ('Sửa chữa điện nước, Vận hành máy đèn', 'Kỹ sư điện', 'ky_thuat_bao_tri'), ('Tài xế', 'khác', 'lai_xe'),
    ('Nhân viên vệ sinh', null, 've_sinh'),
    -- không rõ: để trống cho quản trị chọn
    ('Điều dưỡng', 'Y sỹ ĐK', null), ('Điều dưỡng', 'CN YTCĐ (5.1.2021)', null), ('KTV XQ', 'Y sỹ ĐK', null),
    ('KTV XQ', 'Điều dưỡng trung học', null), ('Nhân viên KHTH', 'Bác sĩ YHCT', null), ('Nhân viên KHTH', 'Y sĩ', null),
    ('Hành chánh', 'Dược sỹ đại học', null), ('Viện phí', 'Dược sỹ cao đẳng', null), ('Trưởng phòng', 'Cử nhân quản trị kinh doanh', null),
    ('Chăm sóc cây cảnh', 'khác', null), ('CN Nha khoa', 'Cử nhân RHM', null), (null, null, null)) t(cv, cm, ky_vong) loop
    if pg_temp._doan_nghe(r.cv, r.cm) is distinct from r.ky_vong then
      v_sai := v_sai || format(' [%s | %s → %s, cần %s]', r.cv, r.cm, coalesce(pg_temp._doan_nghe(r.cv, r.cm), 'trống'), coalesce(r.ky_vong, 'trống'));
    end if;
  end loop;
  if v_sai <> '' then raise exception 'Đoán nghề sai:%', v_sai; end if;
end $m$;

update public.nguoi_dung set nghe_nghiep_ma = pg_temp._doan_nghe(chuc_vu, chuyen_mon)
 where nghe_nghiep_ma is null and pg_temp._doan_nghe(chuc_vu, chuyen_mon) is not null;
insert into public.nhat_ky(nguoi_id, hanh_dong, doi_tuong, doi_tuong_id, chi_tiet)
select null, 'dien_nghe_nghiep', 'nguoi_dung', null,
  jsonb_build_object('ban', '2.11.0', 'da_dien', count(*) filter (where nghe_nghiep_ma is not null),
                     'con_trong', count(*) filter (where nghe_nghiep_ma is null and hoat_dong))
from public.nguoi_dung;

-- ===== Phần 4: hàm =====
-- Lưu hồ sơ + chức danh + nghề nghiệp + quyền của 1 người: 1 hàm, 1 giao dịch.
-- 2.11.0: thêm p_nghe_nghiep. Không gửi (null, app bản cũ) = giữ nguyên; '' = bỏ trống; mã khác = phải có trong danh mục.
-- Phần quyền giữ nguyên như 2.10.0.
drop function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb);
create function public.luu_nguoi_dung(p_id uuid, p_ho_ten text, p_khoa uuid, p_chuc_vu text,
  p_chuc_danh text, p_khong_truc boolean, p_quyen jsonb, p_nghe_nghiep text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_toi uuid := (select h.id from nd_hien_tai() h);
  v_q record;
  v_co boolean;
  v_them uuid;
  v_muon text[] := '{}';   -- khoá 'mã|t/f|khoa' của các dòng cần có
  v_k text;
  v_ten text := trim(regexp_replace(coalesce(p_ho_ten, ''), '\s+', ' ', 'g'));
  v_nghe text := nullif(trim(coalesce(p_nghe_nghiep, '')), '');
begin
  if not co_quyen('quan_tri') then
    raise exception 'Chức năng dành cho quản trị' using errcode = '42501';
  end if;
  if length(v_ten) < 2 then raise exception 'Họ tên quá ngắn' using errcode = 'P0001'; end if;
  if not exists (select 1 from dm_chuc_danh where ma = p_chuc_danh) then
    raise exception 'Chức danh không hợp lệ' using errcode = 'P0001';
  end if;
  if v_nghe is not null and not exists (select 1 from dm_nghe_nghiep where ma = v_nghe) then
    raise exception 'Nghề nghiệp không có trong danh mục' using errcode = 'P0001';
  end if;
  update nguoi_dung set ho_ten = v_ten, khoa_phong_id = p_khoa, chuc_vu = nullif(trim(coalesce(p_chuc_vu, '')), ''),
         chuc_danh_ma = p_chuc_danh, khong_truc = coalesce(p_khong_truc, false),
         nghe_nghiep_ma = case when p_nghe_nghiep is null then nghe_nghiep_ma else v_nghe end
   where id = p_id;
  if not found then raise exception 'Không tìm thấy người dùng' using errcode = 'P0001'; end if;

  for v_q in select q.ma, q.theo_khoa,
                    exists (select 1 from chuc_danh_quyen c where c.chuc_danh_ma = p_chuc_danh and c.quyen_ma = q.ma) as mac_dinh
               from dm_quyen q join dm_phan_he ph on ph.ma = q.phan_he_ma and ph.hoat_dong loop
    v_co := false; v_them := null;
    select true, nullif(e->>'khoa_them', '')::uuid into v_co, v_them
      from jsonb_array_elements(coalesce(p_quyen, '[]'::jsonb)) e where e->>'ma' = v_q.ma limit 1;
    v_co := coalesce(v_co, false);
    if v_co and not v_q.mac_dinh then
      v_muon := v_muon || (v_q.ma || '|t|');
    elsif not v_co and v_q.mac_dinh then
      v_muon := v_muon || (v_q.ma || '|f|');
    end if;
    if v_co and v_q.theo_khoa and v_them is not null and v_them is distinct from p_khoa then
      v_muon := v_muon || (v_q.ma || '|t|' || v_them::text);
    end if;
  end loop;

  -- Đóng dòng đang mở không còn muốn có (chỉ quyền của phân hệ đang hoạt động).
  update nguoi_dung_quyen r set ket_thuc_luc = now(), nguoi_ket_thuc = v_toi
   where r.nguoi_dung_id = p_id and r.ket_thuc_luc is null
     and exists (select 1 from dm_quyen q join dm_phan_he ph on ph.ma = q.phan_he_ma and ph.hoat_dong where q.ma = r.quyen_ma)
     and (r.quyen_ma || '|' || case when r.duoc_cap then 't' else 'f' end || '|' || coalesce(r.khoa_phong_id::text, '')) <> all (v_muon);
  -- Thêm dòng muốn có mà chưa có dòng mở.
  foreach v_k in array v_muon loop
    if not exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = p_id and r.ket_thuc_luc is null
                     and (r.quyen_ma || '|' || case when r.duoc_cap then 't' else 'f' end || '|' || coalesce(r.khoa_phong_id::text, '')) = v_k) then
      insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, nguoi_cap)
        values (p_id, split_part(v_k, '|', 1), split_part(v_k, '|', 2) = 't', nullif(split_part(v_k, '|', 3), '')::uuid, v_toi);
    end if;
  end loop;

  update nguoi_dung n set
    la_quan_tri = co_quyen_cua(n.id, 'quan_tri'), nhap_tc = co_quyen_cua(n.id, 'nhap_tai_chinh'),
    duoc_xep_lich = co_quyen_cua(n.id, 'xep_lich_truc'), duoc_nop_don = co_quyen_cua(n.id, 'lap_don_vat_tu'),
    vai_tro = (case when co_quyen_cua(n.id, 'toan_vien')
                    then case when n.chuc_danh_ma in ('giam_doc','pho_giam_doc') then 'bgd' else 'tchc' end
                    when co_quyen_cua(n.id, 'quan_ly_khoa') then 'truong_khoa' else 'nhan_vien' end)::vai_tro
   where n.id = p_id and n.hoat_dong;

  insert into nhat_ky(nguoi_id, hanh_dong, doi_tuong, doi_tuong_id, chi_tiet)
    values (v_toi, 'luu_quyen', 'nguoi_dung', p_id::text,
            jsonb_build_object('ten', v_ten, 'chuc_danh', p_chuc_danh, 'quyen', quyen_hieu_luc(p_id),
                               'nghe_nghiep', (select nghe_nghiep_ma from nguoi_dung where id = p_id)));
  return nd_ho_so(p_id);
end $f$;
revoke all on function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb, text) from public, anon;
grant execute on function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb, text) to authenticated, service_role;

-- Thêm hoặc sửa một nghề trong danh mục (chỉ quản trị). Mã có rồi thì sửa tên, mô tả, thứ tự, ẩn/hiện; chưa có thì thêm.
-- Mã không đổi được (app XN dùng mã). Ẩn một nghề: người đang mang nghề đó vẫn giữ, chỉ không còn trong ô chọn.
-- Trả danh mục mới, sắp theo thứ tự.
create function public.luu_nghe_nghiep(p_ma text, p_ten text, p_mo_ta text, p_hoat_dong boolean, p_thu_tu integer default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_ma text := lower(trim(coalesce(p_ma, '')));
  v_ten text := trim(regexp_replace(coalesce(p_ten, ''), '\s+', ' ', 'g'));
  v_toi uuid := (select h.id from nd_hien_tai() h);
begin
  if not co_quyen('quan_tri') then
    raise exception 'Chức năng dành cho quản trị' using errcode = '42501';
  end if;
  if v_ma !~ '^[a-z][a-z0-9_]{1,39}$' then raise exception 'Mã nghề nghiệp không hợp lệ' using errcode = 'P0001'; end if;
  if length(v_ten) < 2 then raise exception 'Nhập tên nghề nghiệp' using errcode = 'P0001'; end if;
  if exists (select 1 from dm_nghe_nghiep where lower(ten) = lower(v_ten) and ma <> v_ma) then
    raise exception 'Đã có nghề nghiệp tên "%"', v_ten using errcode = 'P0001';
  end if;
  insert into dm_nghe_nghiep(ma, ten, mo_ta, hoat_dong, thu_tu)
    values (v_ma, v_ten, nullif(trim(coalesce(p_mo_ta, '')), ''), coalesce(p_hoat_dong, true),
            coalesce(p_thu_tu, (select coalesce(max(thu_tu), 0) + 10 from dm_nghe_nghiep where thu_tu < 990)))
  on conflict (ma) do update set ten = excluded.ten, mo_ta = excluded.mo_ta, hoat_dong = excluded.hoat_dong,
    thu_tu = coalesce(p_thu_tu, dm_nghe_nghiep.thu_tu);
  insert into nhat_ky(nguoi_id, hanh_dong, doi_tuong, doi_tuong_id, chi_tiet)
    values (v_toi, 'luu_nghe_nghiep', 'dm_nghe_nghiep', v_ma,
            jsonb_build_object('ten', v_ten, 'hoat_dong', coalesce(p_hoat_dong, true)));
  return coalesce((select jsonb_agg(to_jsonb(d) order by d.thu_tu, d.ten) from dm_nghe_nghiep d), '[]'::jsonb);
end $f$;
revoke all on function public.luu_nghe_nghiep(text, text, text, boolean, integer) from public, anon;
grant execute on function public.luu_nghe_nghiep(text, text, text, boolean, integer) to authenticated, service_role;

-- Hồ sơ 1 người: thêm nghe_nghiep_ma.
select pg_temp._thay('public.nd_ho_so(uuid)'::regprocedure,
  $s$'chuc_vu', n.chuc_vu, 'chuc_danh_ma', n.chuc_danh_ma,$s$,
  $s$'chuc_vu', n.chuc_vu, 'chuc_danh_ma', n.chuc_danh_ma, 'nghe_nghiep_ma', n.nghe_nghiep_ma,$s$);

-- Màn Người dùng: thêm danh mục nghề nghiệp (cả nghề đang ẩn, để hiện đúng tên của người đang mang).
select pg_temp._thay('public.nguoi_dung_ds()'::regprocedure,
  $s$    'phan_he', coalesce($s$,
  $s$    'nghe_nghiep', coalesce((select jsonb_agg(to_jsonb(d) order by d.thu_tu, d.ten) from dm_nghe_nghiep d), '[]'::jsonb),
    'phan_he', coalesce($s$);

-- Người cho lịch trực, lịch công tác: thêm cột cuối nghe_nghiep_ma (đổi kiểu trả về nên phải xoá rồi tạo lại).
-- lich_truc_mo, lich_ct_form đọc hàm này bằng to_jsonb nên tự có thêm khoá nghe_nghiep_ma.
drop function public.ds_nguoi_truc();
create function public.ds_nguoi_truc()
 returns table(id uuid, ho_ten text, chuc_vu text, khoa text, khong_truc boolean, chuyen_mon text, ten_goi text, nam_sinh integer, nghe_nghiep_ma text)
 language sql stable security definer set search_path to 'public' as $f$
 select n.id, n.ho_ten, n.chuc_vu, k.ten, n.khong_truc, n.chuyen_mon, n.ten_goi, extract(year from n.ngay_sinh)::int, n.nghe_nghiep_ma
 from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.hoat_dong order by n.ho_ten
$f$;
revoke all on function public.ds_nguoi_truc() from public, anon;
grant execute on function public.ds_nguoi_truc() to authenticated, service_role;

-- ===== Phần 5: cửa giao tiếp cho app XN =====
-- 10 cột: 8 cột cũ giữ nguyên tên, kiểu, thứ tự; thêm nghe_nghiep_ma, ten_nghe_nghiep ở cuối.
-- Trả MỌI người dùng (cả người chưa có vai XN, cả tài khoản đã khoá với dang_lam = false), để quản trị app XN
-- tìm bác sĩ, kỹ thuật viên mà cấp vai bên đó. Vẫn không có email, mật khẩu, chức danh, quyền QLHC.
drop view giao_tiep.nhan_su_xn;
drop function giao_tiep.tinh_nhan_su_xn();
create function giao_tiep.tinh_nhan_su_xn()
returns table(nguoi_dung_id uuid, auth_id uuid, ho_ten text, so_dien_thoai text, ten_khoa_phong text,
              dang_lam boolean, vai text[], con_lam_xn boolean, nghe_nghiep_ma text, ten_nghe_nghiep text)
language sql stable security definer set search_path to 'public' as $f$
  select n.id, n.auth_id, n.ho_ten, n.so_dien_thoai, k.ten, n.hoat_dong, v.vai, n.hoat_dong and cardinality(v.vai) > 0,
         n.nghe_nghiep_ma, nn.ten
  from nguoi_dung n
  left join khoa_phong k on k.id = n.khoa_phong_id
  left join dm_nghe_nghiep nn on nn.ma = n.nghe_nghiep_ma
  cross join lateral (select coalesce(array_agg(q.ma order by q.thu_tu), '{}'::text[]) as vai
                      from dm_quyen q where q.phan_he_ma = 'xn' and co_quyen_cua(n.id, q.ma)) v
$f$;
revoke all on function giao_tiep.tinh_nhan_su_xn() from public, anon, authenticated;
create view giao_tiep.nhan_su_xn as select * from giao_tiep.tinh_nhan_su_xn();
comment on view giao_tiep.nhan_su_xn is 'Nhân sự app Xét nghiệm tại nhà: mọi nhân viên, kèm vai XN và nghề nghiệp. Giữ nguyên tên và kiểu cột; đổi gì phải báo kênh XN.';
revoke all on giao_tiep.nhan_su_xn from public, anon, authenticated;
grant select on giao_tiep.nhan_su_xn to xn_dong_bo;
grant execute on function giao_tiep.tinh_nhan_su_xn() to xn_dong_bo;

-- ===== Phần 6: kiểm thử trong kiem_thu() =====
-- A31: view nay 10 cột (8 cột cũ + 2 cột nghề nghiệp).
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$t_ten := 'A31 View nhan_su_xn đúng 8 cột đã chốt, cột vai khớp co_quyen_cua';$s$,
  $s$t_ten := 'A31 View nhan_su_xn đúng 10 cột đã chốt (8 cột 2.10.0 + 2 cột nghề nghiệp), cột vai khớp co_quyen_cua';$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$t_dat := v_cot = 'nguoi_dung_id:uuid,auth_id:uuid,ho_ten:text,so_dien_thoai:text,ten_khoa_phong:text,dang_lam:boolean,vai:ARRAY,con_lam_xn:boolean'$s$,
  $s$t_dat := v_cot = 'nguoi_dung_id:uuid,auth_id:uuid,ho_ten:text,so_dien_thoai:text,ten_khoa_phong:text,dang_lam:boolean,vai:ARRAY,con_lam_xn:boolean,nghe_nghiep_ma:text,ten_nghe_nghiep:text'$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$t_ct := case when t_dat then 'OK: 8 cột, vai khớp'$s$,
  $s$t_ct := case when t_dat then 'OK: 10 cột, vai khớp'$s$);
-- A32: luu_nguoi_dung nay có 8 tham số.
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$has_function_privilege('xn_dong_bo', 'public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb)', 'execute')$s$,
  $s$has_function_privilege('xn_dong_bo', 'public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb,text)', 'execute')$s$);

-- A34–A38 nối sau A33.
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$        else 'sai: còn ' || n2 || ' vai XN; quyền QLHC ' || v_so || ' → ' || v_so2 end;
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end;$s$,
  $s$        else 'sai: còn ' || n2 || ' vai XN; quyền QLHC ' || v_so || ' → ' || v_so2 end;
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end;

  -- ===== 2.11.0: nghề nghiệp =====
  declare
    v_qt record; v_nv record; v_kq jsonb; v_so int; v_nghe0 text; v_ds jsonb;
  begin
    t_ten := 'A34 Danh mục nghề nghiệp đủ các nghề app XN dùng, mã đúng dạng';
    select count(*) into v_so from dm_nghe_nghiep
      where ma in ('bac_si', 'y_si', 'dieu_duong', 'ho_sinh', 'ktv_xet_nghiem', 'ktv_hinh_anh', 'ktv_khac', 'duoc_si');
    select count(*) into n2 from dm_nghe_nghiep where ma !~ '^[a-z][a-z0-9_]{1,39}$';
    t_dat := v_so = 8 and n2 = 0;
    t_ct := case when t_dat then 'OK: đủ 8 nghề chuyên môn, mã đúng dạng' else 'sai: có ' || v_so || '/8 nghề chuyên môn, ' || n2 || ' mã sai dạng' end;
    return next;

    select id i, auth_id a into v_qt from nguoi_dung
      where hoat_dong and auth_id is not null and co_quyen_cua(id, 'quan_tri') order by ho_ten limit 1;
    select id i, auth_id a, chuc_danh_ma cd, khoa_phong_id k, ho_ten t, chuc_vu cv, khong_truc kt, nghe_nghiep_ma nn into v_nv from nguoi_dung
      where hoat_dong and auth_id is not null and not co_quyen_cua(id, 'quan_tri') order by ho_ten limit 1;

    if v_qt.i is not null and v_nv.i is not null then
    t_ten := 'A35 Lưu nghề nghiệp: gửi mã thì ghi, không gửi thì giữ, gửi rỗng thì bỏ trống, mã lạ thì báo lỗi';
    begin
      perform _kt_vai(v_qt.a);
      v := null;
      v_ds := (select coalesce(jsonb_agg(jsonb_build_object('ma', x)), '[]'::jsonb) from jsonb_array_elements_text(quyen_hieu_luc(v_nv.i)) x);
      v_kq := luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, v_nv.cv, v_nv.cd, v_nv.kt, v_ds, 'ktv_xet_nghiem');
      if v_kq ->> 'nghe_nghiep_ma' is distinct from 'ktv_xet_nghiem' then v := 'sai: gửi mã mà hồ sơ không ghi nghề'; end if;
      perform luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, v_nv.cv, v_nv.cd, v_nv.kt, v_ds);
      if v is null and (select nghe_nghiep_ma from nguoi_dung where id = v_nv.i) is distinct from 'ktv_xet_nghiem' then
        v := 'sai: app bản cũ (không gửi nghề) làm mất nghề đã có'; end if;
      perform luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, v_nv.cv, v_nv.cd, v_nv.kt, v_ds, '');
      if v is null and (select nghe_nghiep_ma from nguoi_dung where id = v_nv.i) is not null then v := 'sai: gửi rỗng mà không bỏ trống'; end if;
      begin
        perform luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, v_nv.cv, v_nv.cd, v_nv.kt, v_ds, 'khong_co_nghe_nay');
        if v is null then v := 'LỌT: lưu được mã nghề không có trong danh mục'; end if;
      exception when others then null; end;
      reset role;
      raise exception using errcode = 'KT001', message = coalesce(v, 'OK: ghi, giữ, bỏ trống đúng; mã lạ bị chặn');
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;

    t_ten := 'A36 Danh mục nghề nghiệp: quản trị thêm, sửa, ẩn được; người thường không sửa được';
    begin
      v := null;
      perform _kt_vai(v_nv.a);
      begin
        perform luu_nghe_nghiep('kt_nghe_thu', 'Nghề thử A36', null, true);
        v := 'LỌT: người không phải quản trị thêm được nghề';
      exception when others then null; end;
      begin
        insert into dm_nghe_nghiep(ma, ten) values ('kt_nghe_thu2', 'Nghề thử ghi thẳng');
        v := coalesce(v, 'LỌT: ghi thẳng vào danh mục được');
      exception when others then null; end;
      reset role;
      perform _kt_vai(v_qt.a);
      perform luu_nghe_nghiep('kt_nghe_thu', 'Nghề thử A36', 'mô tả', true);
      v_kq := luu_nghe_nghiep('kt_nghe_thu', 'Nghề thử A36 đổi tên', null, false);
      reset role;
      if v is null and not exists (select 1 from dm_nghe_nghiep where ma = 'kt_nghe_thu' and ten = 'Nghề thử A36 đổi tên' and not hoat_dong) then
        v := 'sai: quản trị sửa tên, ẩn nghề không được'; end if;
      if v is null and not exists (select 1 from jsonb_array_elements(v_kq) e where e->>'ma' = 'kt_nghe_thu') then
        v := 'sai: hàm không trả danh mục mới'; end if;
      perform _kt_vai(v_qt.a);
      begin
        perform luu_nghe_nghiep('Sai Mã!', 'Tên', null, true);
        v := coalesce(v, 'LỌT: lưu được mã sai dạng');
      exception when others then null; end;
      begin
        perform luu_nghe_nghiep('kt_nghe_thu3', 'bác sĩ', null, true);
        v := coalesce(v, 'LỌT: thêm được nghề trùng tên Bác sĩ');
      exception when others then null; end;
      reset role;
      raise exception using errcode = 'KT001', message = coalesce(v, 'OK: chỉ quản trị sửa được, mã sai và tên trùng bị chặn');
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
    end if;

    t_ten := 'A37 View nhan_su_xn có đủ mọi người dùng, nghề nghiệp khớp bảng gốc';
    select count(*) into v_so from giao_tiep.nhan_su_xn s
      join nguoi_dung n on n.id = s.nguoi_dung_id
      where s.nghe_nghiep_ma is not distinct from n.nghe_nghiep_ma
        and s.ten_nghe_nghiep is not distinct from (select d.ten from dm_nghe_nghiep d where d.ma = n.nghe_nghiep_ma);
    select count(*) into n2 from nguoi_dung;
    t_dat := v_so = n2 and (select count(*) from giao_tiep.nhan_su_xn) = n2;
    t_ct := case when t_dat then 'OK: ' || n2 || ' người, nghề khớp' else 'sai: view khớp ' || v_so || '/' || n2 || ' người' end;
    return next;

    t_ten := 'A38 ds_nguoi_truc (lịch trực, lịch công tác) có nghề nghiệp khớp bảng gốc';
    select count(*) into v_so from ds_nguoi_truc() d join nguoi_dung n on n.id = d.id
      where d.nghe_nghiep_ma is distinct from n.nghe_nghiep_ma;
    t_dat := v_so = 0;
    t_ct := case when t_dat then 'OK: nghề khớp' else 'sai: lệch ' || v_so || ' người' end;
    return next;
  end;$s$);

-- ===== Phần 7: chạy kiểm thử của bản này và của 2.10.0 (A27–A38) =====
do $t$
declare r record; v_hong text := '';
begin
  for r in select * from public.kiem_thu() where t_ten ~ '^A(2[7-9]|3[0-8]) ' loop
    raise notice '% | % | %', r.t_ten, r.t_dat, r.t_ct;
    if not r.t_dat then v_hong := v_hong || ' ' || split_part(r.t_ten, ' ', 1); end if;
  end loop;
  if v_hong <> '' then raise exception 'Kiểm thử chưa đạt:%', v_hong; end if;
end $t$;

-- Báo PostgREST đọc lại danh sách hàm (hàm luu_nguoi_dung đổi tham số, hàm luu_nghe_nghiep mới).
notify pgrst, 'reload schema';

-- Kết quả điền sẵn (xem trong lúc chạy): mỗi nghề bao nhiêu người, còn bao nhiêu người đang làm chưa có nghề.
do $b$
declare r record;
begin
  for r in select coalesce(d.ten, '(chưa có nghề)') ten, count(*) so from public.nguoi_dung n
             left join public.dm_nghe_nghiep d on d.ma = n.nghe_nghiep_ma where n.hoat_dong
             group by d.ten, d.thu_tu order by d.thu_tu nulls last loop
    raise notice 'Nghề: % = %', r.ten, r.so;
  end loop;
end $b$;

-- =====================================================================
-- HOÀN TÁC (quay lại 2.10.0). Báo kênh XN trước: view nhan_su_xn trở lại 8 cột và chỉ người đã từng có vai XN.
-- Nghề nghiệp quản trị đã nhập sẽ mất (cột bị xoá); muốn giữ thì chép bảng trước:
--   create table public.sao_luu_nghe_2110 as select id, nghe_nghiep_ma from public.nguoi_dung where nghe_nghiep_ma is not null;
-- begin;
-- drop view giao_tiep.nhan_su_xn; drop function giao_tiep.tinh_nhan_su_xn();
-- drop function public.ds_nguoi_truc();
-- drop function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb, text);
-- drop function public.luu_nghe_nghiep(text, text, text, boolean, integer);
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2110 order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- revoke all on function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb) from public, anon;
-- grant execute on function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb) to authenticated, service_role;
-- revoke all on function public.ds_nguoi_truc() from public, anon;
-- grant execute on function public.ds_nguoi_truc() to authenticated, service_role;
-- revoke all on function giao_tiep.tinh_nhan_su_xn() from public, anon, authenticated;
-- create view giao_tiep.nhan_su_xn as select * from giao_tiep.tinh_nhan_su_xn();
-- revoke all on giao_tiep.nhan_su_xn from public, anon, authenticated;
-- grant select on giao_tiep.nhan_su_xn to xn_dong_bo; grant execute on function giao_tiep.tinh_nhan_su_xn() to xn_dong_bo;
-- alter table public.nguoi_dung drop column nghe_nghiep_ma;
-- drop table public.dm_nghe_nghiep;
-- notify pgrst, 'reload schema';
-- commit;
-- (giữ bảng sao_luu_ham_2110; muốn chạy lại tệp này thì đổi tên bảng đó trước; app: main về commit trước 2.11.0)

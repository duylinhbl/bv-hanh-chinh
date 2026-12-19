-- 2.10.0: phân hệ và vai Xét nghiệm tại nhà trên nền phân quyền 2.6.0; cửa chỉ đọc cho app XN.
-- Anh Linh 18/12: "tui đang suy nghĩ db làm sao nó logic nhất có thể thôi, sau này nó phình ra nó lộn xộn là chết chùm";
-- 18/12 "Ok, viết bản chi tiết"; 19/12 chốt: vai XN cấp từng người; chỉ anh và chị Thảo (quản trị) tick;
-- "Phân vai là đủ" (không có ô Từ ngày/Đến ngày, máy tự ghi lúc cấp và lúc thôi).
-- Bản thiết kế: claude.ai/artifact/RJTvbophg3CNebdL1a3BGb
--
-- 1. dm_phan_he: qlhc, xn (sau này ksk, lis...). Mỗi quyền thuộc một phân hệ (dm_quyen.phan_he_ma).
--    Bảng nguoi_dung không thêm cột nào. "Có làm XN" = có ít nhất một quyền phân hệ xn đang hiệu lực.
-- 2. 4 vai XN là 4 quyền phân hệ xn, cấp từng người qua nguoi_dung_quyen; không gán theo chức danh (trigger chặn).
-- 3. nguoi_dung_quyen giữ lịch sử: bỏ tick thì đóng dòng (ket_thuc_luc, nguoi_ket_thuc), không xoá.
--    Dòng đang hiệu lực = ket_thuc_luc trống. luu_nguoi_dung viết lại: so danh sách muốn có với dòng đang mở.
-- 4. Schema giao_tiep (không mở qua API): view giao_tiep.nhan_su_xn + tài khoản CSDL xn_dong_bo chỉ đọc view đó.
--    Không có email đăng nhập, không có mã băm mật khẩu. App XN kiểm mật khẩu qua cổng đăng nhập của QLHC.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.10.0_phan_he_quyen.sql
-- Phần 0 dừng lại nếu hàm trên máy chủ khác bản đã đối chiếu (bản trong 2.6.0_chuc_danh_quyen.sql).
-- Mật khẩu của xn_dong_bo KHÔNG nằm trong tệp này: đặt riêng trên máy chủ sau khi chạy (xem cuối Phần 6).
-- HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2100, dữ liệu quyền cũ ở sao_luu_ndq_2100.

-- ===== Phần 0: đối chiếu =====
do $k$
declare r record; v_sai text := '';
begin
  for r in select * from (values
    -- co_quyen_cua: máy chủ giữ bản 2.6.0 đã bỏ 3 dòng chú thích (eed98881...), phần lệnh giống hệt; nhận cả hai.
    ('public.co_quyen_cua(uuid,text,uuid)', array['89b9e6579f1a3191076cab4ab5060ec2', 'eed988813283a9c1aa385b842da81751']),
    ('public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb)', array['d3c2962a0f8cbb371b9a2350898565b4']),
    ('public.luu_chuc_danh(text,boolean,text[])', array['1cc6e54bfdfdfcebc506a3a74b5bb0ef']),
    ('public.nd_ho_so(uuid)', array['e46b7397e7032bc9c9666ebbf0563934']),
    ('public.nguoi_dung_ds()', array['ef9c1e69d7b1a8c69b2a126e1c5e8ad0'])) t(ham, md5) loop
    if coalesce((select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure(r.ham)) <> all (r.md5), true) then
      v_sai := v_sai || ' ' || r.ham;
    end if;
  end loop;
  if v_sai <> '' then raise exception 'Hàm trên máy chủ khác bản đã đối chiếu, dừng lại:%', v_sai; end if;
  if to_regclass('public.dm_phan_he') is not null then raise exception 'Đã có bảng dm_phan_he: tệp này đã chạy rồi'; end if;
  if exists (select 1 from pg_roles where rolname = 'xn_dong_bo') then raise exception 'Đã có tài khoản CSDL xn_dong_bo'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2100 (
  id bigint generated always as identity primary key,
  ten text not null,
  dinh_nghia text not null,
  luu_luc timestamptz not null default now()
);
revoke all on public.sao_luu_ham_2100 from anon, authenticated;
alter table public.sao_luu_ham_2100 enable row level security;
insert into public.sao_luu_ham_2100(ten, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
where p.oid in ('public.co_quyen_cua(uuid,text,uuid)'::regprocedure,
  'public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb)'::regprocedure,
  'public.luu_chuc_danh(text,boolean,text[])'::regprocedure, 'public.nd_ho_so(uuid)'::regprocedure,
  'public.nguoi_dung_ds()'::regprocedure, 'public.kiem_thu()'::regprocedure);

create table public.sao_luu_ndq_2100 as select *, now() as luu_luc from public.nguoi_dung_quyen;
revoke all on public.sao_luu_ndq_2100 from anon, authenticated;
alter table public.sao_luu_ndq_2100 enable row level security;

-- Ảnh chụp quyền hiệu lực của mọi người × mọi quyền trước khi thay (so ở Phần 5). Bảng tạm, mất khi hết giao dịch.
create temp table _quyen_truoc on commit drop as
select n.id as nguoi_dung_id, q.ma as quyen_ma, public.co_quyen_cua(n.id, q.ma) as co
from public.nguoi_dung n cross join public.dm_quyen q;

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := pg_get_functiondef(p_ham);
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: danh mục phân hệ, quyền XN =====
create table public.dm_phan_he (
  ma text primary key check (ma ~ '^[a-z][a-z0-9]*$'),
  ten text not null,
  mo_ta text,
  hoat_dong boolean not null default true,   -- tắt phân hệ thì mọi quyền của phân hệ hết tác dụng, không phải xoá
  thu_tu smallint not null default 0
);
insert into public.dm_phan_he(ma, ten, mo_ta, thu_tu) values
  ('qlhc', 'Quản lý hành chính', 'App quản lý hành chính bệnh viện', 1),
  ('xn',   'Xét nghiệm tại nhà', 'App xét nghiệm tại nhà: tư vấn, lấy mẫu, đối chiếu thu tiền', 2);
alter table public.dm_phan_he enable row level security;
create policy dph_xem on public.dm_phan_he for select to authenticated using (true);
revoke insert, update, delete, truncate on public.dm_phan_he from anon, authenticated;

alter table public.dm_quyen add column phan_he_ma text not null default 'qlhc' references public.dm_phan_he(ma) on update cascade;
create index dm_quyen_phan_he_ma_idx on public.dm_quyen(phan_he_ma);
-- Quyền của phân hệ khác qlhc mang tiền tố là mã phân hệ: xn_, ksk_...
alter table public.dm_quyen add constraint dm_quyen_ma_theo_phan_he
  check (phan_he_ma = 'qlhc' or ma like phan_he_ma || '\_%');

insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma) values
  ('xn_to_truong', 'Tổ trưởng',          'Phân việc, duyệt lịch, xem báo cáo tổ xét nghiệm tại nhà', false, 101, 'xn'),
  ('xn_tu_van',    'Tư vấn',             'Gọi, tư vấn khách hàng, chốt dịch vụ', false, 102, 'xn'),
  ('xn_lay_mau',   'Lấy mẫu',            'Nhận việc, đến nhà khách hàng lấy mẫu', false, 103, 'xn'),
  ('xn_ke_toan',   'Kế toán đối chiếu',  'Đối chiếu tiền thu với việc đã làm, không thao tác thu chi', false, 104, 'xn');

-- Vai của phân hệ khác qlhc không gán theo chức danh: chức danh là chức vụ ở bệnh viện, vai XN là phân công trong tổ.
create or replace function public.chan_cdq_ngoai_qlhc() returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if exists (select 1 from dm_quyen q where q.ma = new.quyen_ma and q.phan_he_ma <> 'qlhc') then
    raise exception 'Quyền % không gán theo chức danh, cấp riêng từng người', new.quyen_ma using errcode = 'P0001';
  end if;
  return new;
end $f$;
revoke all on function public.chan_cdq_ngoai_qlhc() from public, anon, authenticated;
create trigger tr_cdq_chi_qlhc before insert or update on public.chuc_danh_quyen
  for each row execute function public.chan_cdq_ngoai_qlhc();

-- ===== Phần 3: lịch sử cấp quyền =====
alter table public.nguoi_dung_quyen add column ket_thuc_luc timestamptz;               -- trống = đang hiệu lực
alter table public.nguoi_dung_quyen add column nguoi_ket_thuc uuid references public.nguoi_dung(id);
alter table public.nguoi_dung_quyen add constraint nguoi_dung_quyen_ket_thuc_sau_cap
  check (ket_thuc_luc is null or ket_thuc_luc >= cap_luc);
-- Duy nhất chỉ xét các dòng đang hiệu lực; dòng đã đóng giữ làm lịch sử.
drop index public.nguoi_dung_quyen_uq;
create unique index nguoi_dung_quyen_uq on public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, coalesce(khoa_phong_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where ket_thuc_luc is null;
create index nguoi_dung_quyen_mo_idx on public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma) where ket_thuc_luc is null;
create index nguoi_dung_quyen_nguoi_ket_thuc_idx on public.nguoi_dung_quyen(nguoi_ket_thuc);

-- ===== Phần 4: hàm =====
-- co_quyen_cua: như 2.6.0, chỉ tính dòng đang hiệu lực, và phân hệ của quyền phải đang hoạt động.
create or replace function public.co_quyen_cua(p_nguoi uuid, p_quyen text, p_khoa uuid default null)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  with v_nd as (select n.id, n.khoa_phong_id, n.chuc_danh_ma from nguoi_dung n where n.id = p_nguoi and n.hoat_dong),
  v_q as (select q.theo_khoa from dm_quyen q join dm_phan_he p on p.ma = q.phan_he_ma and p.hoat_dong where q.ma = p_quyen)
  select coalesce((
    select
      -- bị thu lại (không giới hạn khoa) thì thôi
      not exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = d.id and r.quyen_ma = p_quyen
                    and not r.duoc_cap and r.khoa_phong_id is null and r.ket_thuc_luc is null)
      and (
        -- quyền mặc định của chức danh: quyền theo khoa thì chỉ trong khoa của người đó
        (exists (select 1 from chuc_danh_quyen c where c.chuc_danh_ma = d.chuc_danh_ma and c.quyen_ma = p_quyen)
           and (not v.theo_khoa or p_khoa is null or p_khoa = d.khoa_phong_id))
        or
        -- quyền cấp thêm: ghi khoa thì chỉ trong khoa đó, không ghi thì như mặc định
        exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = d.id and r.quyen_ma = p_quyen and r.duoc_cap
                  and r.ket_thuc_luc is null
                  and (not v.theo_khoa or p_khoa is null
                       or p_khoa = coalesce(r.khoa_phong_id, d.khoa_phong_id)))
      )
    from v_nd d cross join v_q v), false)
$f$;

-- Lưu hồ sơ + chức danh + quyền của 1 người: 1 hàm, 1 giao dịch. p_quyen = [{ma, khoa_them}] là quyền HIỆU LỰC muốn có.
-- 2.10.0: không xoá rồi ghi lại nữa. Dòng đang mở không còn muốn có thì đóng (giữ lịch sử); dòng muốn có mà chưa có thì thêm.
-- Chỉ xét quyền của phân hệ đang hoạt động: tắt một phân hệ rồi lưu người thì vai của phân hệ đó vẫn còn nguyên.
create or replace function public.luu_nguoi_dung(p_id uuid, p_ho_ten text, p_khoa uuid, p_chuc_vu text,
  p_chuc_danh text, p_khong_truc boolean, p_quyen jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_toi uuid := (select h.id from nd_hien_tai() h);
  v_q record;
  v_co boolean;
  v_them uuid;
  v_muon text[] := '{}';   -- khoá 'mã|t/f|khoa' của các dòng cần có
  v_k text;
  v_ten text := trim(regexp_replace(coalesce(p_ho_ten, ''), '\s+', ' ', 'g'));
begin
  if not co_quyen('quan_tri') then
    raise exception 'Chức năng dành cho quản trị' using errcode = '42501';
  end if;
  if length(v_ten) < 2 then raise exception 'Họ tên quá ngắn' using errcode = 'P0001'; end if;
  if not exists (select 1 from dm_chuc_danh where ma = p_chuc_danh) then
    raise exception 'Chức danh không hợp lệ' using errcode = 'P0001';
  end if;
  update nguoi_dung set ho_ten = v_ten, khoa_phong_id = p_khoa, chuc_vu = nullif(trim(coalesce(p_chuc_vu, '')), ''),
         chuc_danh_ma = p_chuc_danh, khong_truc = coalesce(p_khong_truc, false)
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
            jsonb_build_object('ten', v_ten, 'chuc_danh', p_chuc_danh, 'quyen', quyen_hieu_luc(p_id)));
  return nd_ho_so(p_id);
end $f$;

-- Quyền mặc định của 1 chức danh: chỉ quyền phân hệ qlhc (trigger tr_cdq_chi_qlhc chặn thêm lần nữa).
create or replace function public.luu_chuc_danh(p_ma text, p_nhan_tb boolean, p_quyen text[])
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
begin
  if not co_quyen('quan_tri') then
    raise exception 'Chức năng dành cho quản trị' using errcode = '42501';
  end if;
  update dm_chuc_danh set duoc_nhan_tb_khoa = coalesce(p_nhan_tb, false) where ma = p_ma;
  if not found then raise exception 'Chức danh không hợp lệ' using errcode = 'P0001'; end if;
  delete from chuc_danh_quyen where chuc_danh_ma = p_ma;
  insert into chuc_danh_quyen(chuc_danh_ma, quyen_ma)
    select p_ma, q.ma from dm_quyen q where q.ma = any(coalesce(p_quyen, '{}')) and q.phan_he_ma = 'qlhc';
  return nguoi_dung_ds();
end $f$;

-- Hồ sơ 1 người cho màn Người dùng & phân quyền. 2.10.0: quyen_them chỉ dòng đang mở; thêm lich_su_vai
-- (vai phân hệ khác qlhc đã thôi, mới nhất trước, tối đa 10 dòng).
create or replace function public.nd_ho_so(p_nguoi uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when p_nguoi = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri') then
    (select jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'ten_goi', n.ten_goi, 'so_dien_thoai', n.so_dien_thoai,
       'chuc_vu', n.chuc_vu, 'chuc_danh_ma', n.chuc_danh_ma, 'khong_truc', n.khong_truc, 'hoat_dong', n.hoat_dong,
       'auth_id', n.auth_id, 'khoa_phong_id', n.khoa_phong_id,
       'quyen', coalesce((select jsonb_agg(q.ma order by q.thu_tu) from dm_quyen q where co_quyen_cua(n.id, q.ma)), '[]'::jsonb),
       'quyen_them', coalesce((select jsonb_agg(jsonb_build_object('ma', r.quyen_ma, 'khoa_phong_id', r.khoa_phong_id))
                                from nguoi_dung_quyen r where r.nguoi_dung_id = n.id and r.duoc_cap and r.khoa_phong_id is not null
                                  and r.ket_thuc_luc is null), '[]'::jsonb),
       'lich_su_vai', coalesce((select jsonb_agg(jsonb_build_object('ma', x.quyen_ma, 'cap_luc', x.cap_luc, 'ket_thuc_luc', x.ket_thuc_luc)
                                        order by x.ket_thuc_luc desc)
                                 from (select r.quyen_ma, r.cap_luc, r.ket_thuc_luc from nguoi_dung_quyen r join dm_quyen q on q.ma = r.quyen_ma
                                        where r.nguoi_dung_id = n.id and r.duoc_cap and r.ket_thuc_luc is not null and q.phan_he_ma <> 'qlhc'
                                        order by r.ket_thuc_luc desc limit 10) x), '[]'::jsonb))
     from nguoi_dung n where n.id = p_nguoi)
  end
$f$;

-- Màn Người dùng & phân quyền: thêm danh mục phân hệ; mỗi quyền trong 'quyen' đã có phan_he_ma (to_jsonb lấy đủ cột).
create or replace function public.nguoi_dung_ds() returns jsonb language sql stable set search_path to 'public' as $f$
  select jsonb_build_object(
    'nguoi', coalesce((select jsonb_agg(nd_ho_so(n.id) order by n.ho_ten) from nguoi_dung n), '[]'::jsonb),
    'chuc_danh', coalesce((select jsonb_agg(jsonb_build_object('ma', c.ma, 'ten', c.ten,
                     'duoc_nhan_tb_khoa', c.duoc_nhan_tb_khoa, 'thu_tu', c.thu_tu,
                     'quyen', coalesce((select jsonb_agg(x.quyen_ma) from chuc_danh_quyen x where x.chuc_danh_ma = c.ma), '[]'::jsonb))
                   order by c.thu_tu) from dm_chuc_danh c), '[]'::jsonb),
    'quyen', coalesce((select jsonb_agg(to_jsonb(q) order by q.thu_tu) from dm_quyen q), '[]'::jsonb),
    'phan_he', coalesce((select jsonb_agg(to_jsonb(p) order by p.thu_tu) from dm_phan_he p where p.hoat_dong), '[]'::jsonb),
    'khoa', coalesce((select jsonb_agg(to_jsonb(k) order by k.ten) from ds_khoa() k), '[]'::jsonb))
$f$;

-- ===== Phần 5: so quyền trước và sau: lệch 1 ô là huỷ cả bản =====
do $do$
declare v_lech int; v_mau text;
begin
  select count(*), string_agg(t.nguoi_dung_id || ':' || t.quyen_ma, ', ') into v_lech, v_mau
  from _quyen_truoc t where public.co_quyen_cua(t.nguoi_dung_id, t.quyen_ma) <> t.co;
  if v_lech > 0 then raise exception 'Quyền sau khi thay lệch quyền trước % ô: %', v_lech, left(v_mau, 500); end if;
end $do$;

-- ===== Phần 6: cửa giao tiếp cho app ngoài =====
-- Schema riêng, KHÔNG thêm vào PGRST_DB_SCHEMAS: trình duyệt và khoá anon không thấy.
create schema giao_tiep;
revoke all on schema giao_tiep from public, anon, authenticated;
comment on schema giao_tiep is 'Cửa chỉ đọc cho app khác dùng chung nhân sự QLHC. Mỗi app một view nhan_su_<phân hệ>, một tài khoản <phân hệ>_dong_bo.';

-- Mỗi dòng là một người đã từng có vai XN (còn hay hết), để app XN biết cả người cần tắt.
-- Liên kết bằng nguoi_dung_id; auth_id để nhận ra người lúc đăng nhập. Không có email, mật khẩu, quyền QLHC.
-- Hàm tính (security definer, chủ là postgres) + view đọc hàm: người đọc view chỉ cần quyền gọi đúng hàm này,
-- không cần quyền gì trên bảng gốc hay trên co_quyen_cua.
create function giao_tiep.tinh_nhan_su_xn()
returns table(nguoi_dung_id uuid, auth_id uuid, ho_ten text, so_dien_thoai text, ten_khoa_phong text,
              dang_lam boolean, vai text[], con_lam_xn boolean)
language sql stable security definer set search_path to 'public' as $f$
  select n.id, n.auth_id, n.ho_ten, n.so_dien_thoai, k.ten, n.hoat_dong, v.vai, n.hoat_dong and cardinality(v.vai) > 0
  from nguoi_dung n
  left join khoa_phong k on k.id = n.khoa_phong_id
  cross join lateral (select coalesce(array_agg(q.ma order by q.thu_tu), '{}'::text[]) as vai
                      from dm_quyen q where q.phan_he_ma = 'xn' and co_quyen_cua(n.id, q.ma)) v
  where exists (select 1 from nguoi_dung_quyen r join dm_quyen q on q.ma = r.quyen_ma
                where r.nguoi_dung_id = n.id and q.phan_he_ma = 'xn')
$f$;
revoke all on function giao_tiep.tinh_nhan_su_xn() from public, anon, authenticated;
create view giao_tiep.nhan_su_xn as select * from giao_tiep.tinh_nhan_su_xn();
comment on view giao_tiep.nhan_su_xn is 'Nhân sự app Xét nghiệm tại nhà. Giữ nguyên tên và kiểu cột; đổi gì phải báo kênh XN.';
revoke all on giao_tiep.nhan_su_xn from public, anon, authenticated;

-- Tài khoản CSDL chỉ đọc view trên. Tạo không mật khẩu (không đăng nhập được) cho đến khi đặt mật khẩu trên máy chủ.
create role xn_dong_bo login connection limit 3;
alter role xn_dong_bo set statement_timeout = '10s';
alter role xn_dong_bo set search_path = giao_tiep;
grant usage on schema giao_tiep to xn_dong_bo;
grant select on giao_tiep.nhan_su_xn to xn_dong_bo;
grant execute on function giao_tiep.tinh_nhan_su_xn() to xn_dong_bo;
-- Đặt mật khẩu SAU khi chạy tệp, ngay trên máy chủ, không dán vào chat, không ghi vào kho mã:
--   MK=$(openssl rand -base64 24 | tr -d '/+='); echo "XN_DONG_BO_MK=$MK" | sudo tee -a /srv/xn/bi-mat-dong-bo.env >/dev/null
--   psql ... -c "alter role xn_dong_bo password '$MK'"
-- Rồi kiểm cổng Postgres của QLHC chỉ nghe trong máy chủ (không mở ra internet).

-- ===== Phần 7: kiểm thử A27–A33 trong kiem_thu() =====
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$  t_dat := n = 6 and n2 = 0; t_ct := n || ' chức danh đúng, ' || n2 || ' chức danh ngoài danh sách'; return next;$s$,
  $s$  t_dat := n = 6 and n2 = 0; t_ct := n || ' chức danh đúng, ' || n2 || ' chức danh ngoài danh sách'; return next;

  -- ===== 2.10.0: phân hệ, vai XN, lịch sử cấp quyền, cửa giao tiếp =====
  declare
    v_qt record; v_nv record; v_kq jsonb; v_so int; v_so2 int; v_cot text;
  begin
    select id i, auth_id a, chuc_danh_ma cd, khoa_phong_id k into v_qt from nguoi_dung
      where hoat_dong and auth_id is not null and co_quyen_cua(id, 'quan_tri') order by ho_ten limit 1;
    select id i, auth_id a, chuc_danh_ma cd, khoa_phong_id k, ho_ten t into v_nv from nguoi_dung
      where hoat_dong and auth_id is not null and not co_quyen_cua(id, 'quan_tri')
        and not exists (select 1 from nguoi_dung_quyen r join dm_quyen q on q.ma = r.quyen_ma where r.nguoi_dung_id = nguoi_dung.id and q.phan_he_ma <> 'qlhc')
      order by ho_ten limit 1;

    if v_qt.i is not null and v_nv.i is not null then
    t_ten := 'A27 Tick vai XN cho một người: có quyền ngay, view nhan_su_xn hiện người đó';
    begin
      perform _kt_vai(v_qt.a);
      v := null;
      v_kq := luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, null, v_nv.cd, false,
                (select coalesce(jsonb_agg(jsonb_build_object('ma', x)), '[]'::jsonb) from jsonb_array_elements_text(quyen_hieu_luc(v_nv.i)) x)
                || '[{"ma":"xn_lay_mau"}]'::jsonb);
      reset role;   -- _kt_vai chuyển sang vai authenticated, vai này không gọi được co_quyen_cua: kiểm bằng vai gốc
      if not co_quyen_cua(v_nv.i, 'xn_lay_mau') then v := 'sai: tick rồi mà chưa có vai lấy mẫu'; end if;
      if v is null and not (v_kq -> 'quyen') ? 'xn_lay_mau' then v := 'sai: hồ sơ trả về thiếu vai lấy mẫu'; end if;
      if v is null and not exists (select 1 from giao_tiep.tinh_nhan_su_xn() s where s.nguoi_dung_id = v_nv.i and s.con_lam_xn and s.vai = array['xn_lay_mau']) then
        v := 'sai: view nhan_su_xn chưa hiện người vừa tick'; end if;
      raise exception using errcode = 'KT001', message = coalesce(v, 'OK: tick là có vai, view hiện đúng vai');
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;

    t_ten := 'A28 Bỏ tick vai XN: mất quyền ngay, dòng được đóng (giữ lịch sử), tick lại thì thêm dòng mới';
    begin
      perform _kt_vai(v_qt.a);
      v := null;
      perform luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, null, v_nv.cd, false,
                (select coalesce(jsonb_agg(jsonb_build_object('ma', x)), '[]'::jsonb) from jsonb_array_elements_text(quyen_hieu_luc(v_nv.i)) x)
                || '[{"ma":"xn_lay_mau"}]'::jsonb);
      perform luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, null, v_nv.cd, false,
                (select coalesce(jsonb_agg(jsonb_build_object('ma', x)), '[]'::jsonb) from jsonb_array_elements_text(quyen_hieu_luc(v_nv.i)) x where x <> 'xn_lay_mau'));
      reset role;
      if co_quyen_cua(v_nv.i, 'xn_lay_mau') then v := 'LỌT: bỏ tick mà vẫn còn vai'; end if;
      select count(*) filter (where ket_thuc_luc is not null and nguoi_ket_thuc = v_qt.i), count(*) into v_so, v_so2
        from nguoi_dung_quyen where nguoi_dung_id = v_nv.i and quyen_ma = 'xn_lay_mau';
      if v is null and not (v_so = 1 and v_so2 = 1) then v := 'sai: bỏ tick phải đóng 1 dòng, không xoá (đóng ' || v_so || '/' || v_so2 || ')'; end if;
      if v is null and exists (select 1 from giao_tiep.tinh_nhan_su_xn() s where s.nguoi_dung_id = v_nv.i and s.con_lam_xn) then v := 'sai: view vẫn báo còn làm XN'; end if;
      perform _kt_vai(v_qt.a);
      if v is null and jsonb_array_length(nd_ho_so(v_nv.i) -> 'lich_su_vai') <> 1 then v := 'sai: hồ sơ không có lịch sử vai'; end if;
      perform luu_nguoi_dung(v_nv.i, v_nv.t, v_nv.k, null, v_nv.cd, false,
                (select coalesce(jsonb_agg(jsonb_build_object('ma', x)), '[]'::jsonb) from jsonb_array_elements_text(quyen_hieu_luc(v_nv.i)) x)
                || '[{"ma":"xn_lay_mau"}]'::jsonb);
      reset role;
      select count(*) into v_so from nguoi_dung_quyen where nguoi_dung_id = v_nv.i and quyen_ma = 'xn_lay_mau';
      if v is null and (v_so <> 2 or not co_quyen_cua(v_nv.i, 'xn_lay_mau')) then v := 'sai: tick lại phải có 2 dòng (1 đóng, 1 mở), có ' || v_so; end if;
      raise exception using errcode = 'KT001', message = coalesce(v, 'OK: bỏ tick đóng dòng, mất vai; tick lại thêm dòng mới');
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;

    t_ten := 'A29 Lưu hồ sơ không đổi quyền thì không đóng, không thêm dòng nào';
    begin
      perform _kt_vai(v_qt.a);
      select count(*), count(*) filter (where ket_thuc_luc is not null) into v_so, v_so2 from nguoi_dung_quyen where nguoi_dung_id = v_qt.i;
      perform luu_nguoi_dung(v_qt.i, (select ho_ten from nguoi_dung where id = v_qt.i), v_qt.k, (select chuc_vu from nguoi_dung where id = v_qt.i), v_qt.cd,
                (select khong_truc from nguoi_dung where id = v_qt.i),
                (select coalesce(jsonb_agg(jsonb_build_object('ma', x)), '[]'::jsonb) from jsonb_array_elements_text(quyen_hieu_luc(v_qt.i)) x));
      select count(*), count(*) filter (where ket_thuc_luc is not null) into n, n2 from nguoi_dung_quyen where nguoi_dung_id = v_qt.i;
      raise exception using errcode = 'KT001', message = case when n = v_so and n2 = v_so2 then 'OK: lưu lại y nguyên không sinh dòng mới'
        else 'sai: lưu lại y nguyên mà số dòng đổi ' || v_so || '/' || v_so2 || ' → ' || n || '/' || n2 end;
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
    end if;

    t_ten := 'A30 Vai XN không gán theo chức danh (luu_chuc_danh bỏ qua, ghi thẳng bị chặn)';
    begin
      v := null;
      begin insert into chuc_danh_quyen(chuc_danh_ma, quyen_ma) values ('nhan_vien', 'xn_tu_van'); v := 'LỌT: ghi thẳng vai XN vào chức danh';
      exception when others then null; end;
      if v is null and exists (select 1 from chuc_danh_quyen c join dm_quyen q on q.ma = c.quyen_ma where q.phan_he_ma <> 'qlhc') then
        v := 'sai: đang có chức danh mang vai ngoài QLHC'; end if;
      raise exception using errcode = 'KT001', message = coalesce(v, 'OK: không chức danh nào mang vai XN');
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;

    t_ten := 'A31 View nhan_su_xn đúng 8 cột đã chốt, cột vai khớp co_quyen_cua';
    select string_agg(column_name || ':' || data_type, ',' order by ordinal_position) into v_cot
      from information_schema.columns where table_schema = 'giao_tiep' and table_name = 'nhan_su_xn';
    select count(*) into v_so from giao_tiep.nhan_su_xn s
      where s.vai is distinct from (select coalesce(array_agg(q.ma order by q.thu_tu), '{}'::text[]) from dm_quyen q
                                    where q.phan_he_ma = 'xn' and co_quyen_cua(s.nguoi_dung_id, q.ma));
    t_dat := v_cot = 'nguoi_dung_id:uuid,auth_id:uuid,ho_ten:text,so_dien_thoai:text,ten_khoa_phong:text,dang_lam:boolean,vai:ARRAY,con_lam_xn:boolean'
             and v_so = 0;
    t_ct := case when t_dat then 'OK: 8 cột, vai khớp' else 'sai: cột ' || coalesce(v_cot, 'không có view') || '; lệch vai ' || v_so || ' người' end;
    return next;

    t_ten := 'A32 Tài khoản xn_dong_bo chỉ đọc được view; anon, authenticated không vào được schema giao_tiep';
    v := null;
    if not has_table_privilege('xn_dong_bo', 'giao_tiep.nhan_su_xn', 'select') then v := 'sai: xn_dong_bo không đọc được view'; end if;
    if has_table_privilege('xn_dong_bo', 'giao_tiep.nhan_su_xn', 'insert,update,delete') then v := 'LỌT: xn_dong_bo ghi được view'; end if;
    if has_table_privilege('xn_dong_bo', 'public.nguoi_dung', 'select') or has_table_privilege('xn_dong_bo', 'public.nguoi_dung_quyen', 'select')
       or has_table_privilege('xn_dong_bo', 'auth.users', 'select') then v := 'LỌT: xn_dong_bo đọc được bảng gốc'; end if;
    if has_schema_privilege('xn_dong_bo', 'public', 'create') then v := 'LỌT: xn_dong_bo tạo được bảng trong public'; end if;
    if has_function_privilege('xn_dong_bo', 'public.co_quyen_cua(uuid,text,uuid)', 'execute')
       or has_function_privilege('xn_dong_bo', 'public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb)', 'execute') then v := 'LỌT: xn_dong_bo gọi được hàm'; end if;
    if has_function_privilege('anon', 'giao_tiep.tinh_nhan_su_xn()', 'execute') or has_function_privilege('authenticated', 'giao_tiep.tinh_nhan_su_xn()', 'execute') then v := 'LỌT: anon/authenticated gọi được hàm giao tiếp'; end if;
    if has_schema_privilege('anon', 'giao_tiep', 'usage') or has_schema_privilege('authenticated', 'giao_tiep', 'usage') then v := 'LỌT: anon/authenticated vào được giao_tiep'; end if;
    if exists (select 1 from pg_roles where rolname = 'xn_dong_bo' and (rolsuper or rolcreaterole or rolcreatedb or rolbypassrls)) then v := 'LỌT: xn_dong_bo có quyền quản trị CSDL'; end if;
    t_dat := v is null; t_ct := coalesce(v, 'OK: chỉ đọc đúng view, không gì khác'); return next;

    t_ten := 'A33 Tắt phân hệ xn thì mọi vai XN hết tác dụng, quyền QLHC không đổi';
    begin
      select count(*) filter (where co_quyen_cua(n.id, q.ma)) into v_so from nguoi_dung n cross join dm_quyen q where q.phan_he_ma = 'qlhc';
      update dm_phan_he set hoat_dong = false where ma = 'xn';
      select count(*) filter (where co_quyen_cua(n.id, q.ma)) into v_so2 from nguoi_dung n cross join dm_quyen q where q.phan_he_ma = 'qlhc';
      select count(*) into n2 from nguoi_dung n cross join dm_quyen q where q.phan_he_ma = 'xn' and co_quyen_cua(n.id, q.ma);
      raise exception using errcode = 'KT001', message = case when n2 = 0 and v_so = v_so2 then 'OK: tắt xn thì 0 vai XN, quyền QLHC giữ nguyên ' || v_so
        else 'sai: còn ' || n2 || ' vai XN; quyền QLHC ' || v_so || ' → ' || v_so2 end;
    exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
      when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end;$s$);

-- ===== Phần 8: chạy kiểm thử mới =====
do $t$
declare r record; v_hong text := '';
begin
  for r in select * from public.kiem_thu() where t_ten ~ '^A(2[6-9]|3[0-3]) ' loop
    raise notice '% | % | %', r.t_ten, r.t_dat, r.t_ct;
    if not r.t_dat then v_hong := v_hong || ' ' || split_part(r.t_ten, ' ', 1); end if;
  end loop;
  if v_hong <> '' then raise exception 'Kiểm thử chưa đạt:%', v_hong; end if;
end $t$;

-- =====================================================================
-- HOÀN TÁC (quay lại 2.9.0). Báo kênh XN tắt đồng bộ đêm và đăng nhập XN TRƯỚC khi chạy.
-- Quyền QLHC sửa sau ngày chuyển vẫn giữ (dòng đang mở không bị đụng); chỉ mất lịch sử và mọi vai XN.
-- begin;
-- drop view giao_tiep.nhan_su_xn; drop function giao_tiep.tinh_nhan_su_xn();
-- drop owned by xn_dong_bo; drop role xn_dong_bo;
-- drop schema giao_tiep;
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2100 order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- drop trigger tr_cdq_chi_qlhc on public.chuc_danh_quyen; drop function public.chan_cdq_ngoai_qlhc();
-- delete from public.nguoi_dung_quyen r using public.dm_quyen q where q.ma = r.quyen_ma and q.phan_he_ma <> 'qlhc';
-- delete from public.nguoi_dung_quyen where ket_thuc_luc is not null;
-- set constraints all immediate;   -- chạy ngay trigger chặn mất quản trị để được đổi chỉ mục
-- drop index public.nguoi_dung_quyen_mo_idx; drop index public.nguoi_dung_quyen_nguoi_ket_thuc_idx; drop index public.nguoi_dung_quyen_uq;
-- create unique index nguoi_dung_quyen_uq on public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, coalesce(khoa_phong_id, '00000000-0000-0000-0000-000000000000'::uuid));
-- alter table public.nguoi_dung_quyen drop constraint nguoi_dung_quyen_ket_thuc_sau_cap, drop column nguoi_ket_thuc, drop column ket_thuc_luc;
-- delete from public.dm_quyen where phan_he_ma <> 'qlhc';
-- alter table public.dm_quyen drop constraint dm_quyen_ma_theo_phan_he, drop column phan_he_ma;
-- drop table public.dm_phan_he;
-- commit;
-- (giữ bảng sao_luu_ham_2100, sao_luu_ndq_2100; muốn chạy lại tệp này thì đổi tên hai bảng đó trước; app: main về commit trước 2.10.0)

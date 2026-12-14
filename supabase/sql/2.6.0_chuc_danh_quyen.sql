-- 2.6.0: tách CHỨC DANH (ai là lãnh đạo khoa/phòng) khỏi QUYỀN (được làm gì trong app).
-- Anh Linh 14/12: "DB nó phải có 1 bảng phân quyền riêng … nghiệp vụ thì ko nhất định ông nhân viên
-- không đc làm các tác vụ của ông trưởng phòng"; "ok chốt vậy đi".
-- Phần 1: danh mục, bảng, hàm kiểm quyền. Phần 2: chuyển dữ liệu, thay hàm và chính sách. Phần 3: kiểm thử. HOÀN TÁC ở cuối tệp.
--
-- Quyền hiệu lực của 1 người = quyền mặc định của chức danh
--                            + quyền được cấp thêm (nguoi_dung_quyen.duoc_cap = true)
--                            - quyền bị thu lại   (nguoi_dung_quyen.duoc_cap = false).
-- Quyền có thể giới hạn trong 1 khoa/phòng (khoa_phong_id); null = theo phạm vi mặc định của quyền.

-- ===== Danh mục chức danh =====
create table if not exists public.dm_chuc_danh (
  ma text primary key,
  ten text not null,
  duoc_nhan_tb_khoa boolean not null default false,  -- tick khoa/phòng ở Lịch công tác thì người giữ chức danh này nhận thông báo
  thu_tu smallint not null default 0
);
insert into public.dm_chuc_danh(ma, ten, duoc_nhan_tb_khoa, thu_tu) values
  ('giam_doc',               'Giám đốc',                     true,  1),
  ('pho_giam_doc',           'Phó Giám đốc',                 true,  2),
  ('truong_khoa',            'Trưởng khoa',                  true,  3),
  ('phu_trach_khoa',         'Phụ trách khoa',               true,  4),
  ('pho_khoa',               'Phó khoa',                     true,  5),
  ('truong_phong',           'Trưởng phòng',                 true,  6),
  ('phu_trach_phong',        'Phụ trách phòng',              true,  7),
  ('pho_phong',              'Phó phòng',                    true,  8),
  ('dieu_duong_truong_khoa', 'Điều dưỡng trưởng khoa',       true,  9),
  ('to_truong',              'Tổ trưởng',                    true,  10),
  ('dieu_duong_truong_bv',   'Điều dưỡng trưởng bệnh viện',  false, 11),
  ('nhan_vien',              'Nhân viên',                    false, 12)
on conflict (ma) do nothing;

-- ===== Danh mục quyền =====
create table if not exists public.dm_quyen (
  ma text primary key,
  ten text not null,
  mo_ta text not null,
  theo_khoa boolean not null default false,  -- true: quyền chỉ có tác dụng trong khoa/phòng của người đó (hoặc khoa ghi khi cấp)
  thu_tu smallint not null default 0
);
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu) values
  ('quan_tri',        'Quản trị hệ thống',         'Quản lý tài khoản, chức danh, quyền, danh mục; xoá, sửa mọi mục; làm được việc xếp lịch, vật tư, tài chính', false, 1),
  ('toan_vien',       'Điều hành toàn viện',       'Giao việc, phát thông báo, xem và duyệt việc, tin của toàn viện',  false, 2),
  ('quan_ly_khoa',    'Điều hành khoa/phòng',      'Giao việc, phát thông báo, xem và duyệt việc, tin trong khoa/phòng', true, 3),
  ('xep_lich_truc',   'Xếp lịch trực',             'Lập, công bố lịch trực; duyệt đổi trực',                          false, 4),
  ('quan_ly_vat_tu',  'Quản lý vật tư',            'Mở kỳ đăng ký, sửa món, giá, số lượng, cấp phát vật tư',          false, 5),
  ('ky_phieu_vat_tu', 'Ký phiếu cấp phát vật tư',  'Tên in ở ô ký trên phiếu cấp phát vật tư',                        false, 6),
  ('lap_don_vat_tu',  'Lập đơn vật tư của khoa',   'Đăng ký vật tư cho khoa/phòng, nhận nhắc hạn đăng ký',            true, 7),
  ('nhap_tai_chinh',  'Nhập số liệu tài chính',    'Nhập số liệu kế hoạch, chi phí',                                  false, 8),
  ('xem_tai_chinh',   'Xem số liệu tài chính',     'Xem giá, tổng hợp chi phí, báo cáo tài chính',                    false, 9),
  ('gan_icd',         'Gán mã ICD',                'Gán, sửa mã ICD trong tra cứu',                                    false, 10)
on conflict (ma) do nothing;

-- ===== Quyền mặc định theo chức danh =====
create table if not exists public.chuc_danh_quyen (
  chuc_danh_ma text not null references public.dm_chuc_danh(ma) on update cascade,
  quyen_ma text not null references public.dm_quyen(ma) on update cascade,
  primary key (chuc_danh_ma, quyen_ma)
);
create index if not exists chuc_danh_quyen_quyen_ma_idx on public.chuc_danh_quyen(quyen_ma);

-- ===== Gán chức danh cho người dùng =====
alter table public.nguoi_dung add column if not exists chuc_danh_ma text references public.dm_chuc_danh(ma) on update cascade;
create index if not exists nguoi_dung_chuc_danh_ma_idx on public.nguoi_dung(chuc_danh_ma);

-- ===== Quyền cấp thêm / thu lại cho từng người =====
create table if not exists public.nguoi_dung_quyen (
  id bigint generated always as identity primary key,
  nguoi_dung_id uuid not null references public.nguoi_dung(id) on delete cascade,
  quyen_ma text not null references public.dm_quyen(ma) on update cascade,
  duoc_cap boolean not null default true,          -- false = thu lại quyền mặc định của chức danh
  khoa_phong_id uuid references public.khoa_phong(id),  -- giới hạn trong 1 khoa/phòng; null = như mặc định
  nguoi_cap uuid references public.nguoi_dung(id),
  cap_luc timestamptz not null default now(),
  ghi_chu text
);
create unique index if not exists nguoi_dung_quyen_uq on public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, coalesce(khoa_phong_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists nguoi_dung_quyen_quyen_ma_idx on public.nguoi_dung_quyen(quyen_ma);
create index if not exists nguoi_dung_quyen_khoa_phong_id_idx on public.nguoi_dung_quyen(khoa_phong_id);
create index if not exists nguoi_dung_quyen_nguoi_cap_idx on public.nguoi_dung_quyen(nguoi_cap);

-- ===== Hàm kiểm quyền: MỘT chỗ duy nhất =====
-- co_quyen_cua(người, mã quyền, khoa cần xét): dùng trong hàm máy chủ và chính sách RLS.
create or replace function public.co_quyen_cua(p_nguoi uuid, p_quyen text, p_khoa uuid default null)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  with v_nd as (select n.id, n.khoa_phong_id, n.chuc_danh_ma from nguoi_dung n where n.id = p_nguoi and n.hoat_dong),
  v_q as (select q.theo_khoa from dm_quyen q where q.ma = p_quyen)
  select coalesce((
    select
      -- bị thu lại (không giới hạn khoa) thì thôi
      not exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = d.id and r.quyen_ma = p_quyen
                    and not r.duoc_cap and r.khoa_phong_id is null)
      and (
        -- quyền mặc định của chức danh: quyền theo khoa thì chỉ trong khoa của người đó
        (exists (select 1 from chuc_danh_quyen c where c.chuc_danh_ma = d.chuc_danh_ma and c.quyen_ma = p_quyen)
           and (not (select theo_khoa from v_q) or p_khoa is null or p_khoa = d.khoa_phong_id))
        or
        -- quyền cấp thêm: ghi khoa thì chỉ trong khoa đó, không ghi thì như mặc định
        exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = d.id and r.quyen_ma = p_quyen and r.duoc_cap
                  and (not (select theo_khoa from v_q) or p_khoa is null
                       or p_khoa = coalesce(r.khoa_phong_id, d.khoa_phong_id)))
      )
    from v_nd d), false)
$f$;

-- co_quyen(mã, khoa): quyền của người đang đăng nhập.
create or replace function public.co_quyen(p_quyen text, p_khoa uuid default null)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select public.co_quyen_cua((select h.id from nd_hien_tai() h), p_quyen, p_khoa)
$f$;

-- la_nhan_tb_khoa: người nhận thông báo khi tick khoa/phòng (thay la_lanh_dao_khoa của 2.5.2).
create or replace function public.la_nhan_tb_khoa(p_nguoi uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select c.duoc_nhan_tb_khoa from nguoi_dung n join dm_chuc_danh c on c.ma = n.chuc_danh_ma
                   where n.id = p_nguoi and n.hoat_dong), false)
$f$;

-- ===== Bảo mật =====
alter table public.dm_chuc_danh enable row level security;
alter table public.dm_quyen enable row level security;
alter table public.chuc_danh_quyen enable row level security;
alter table public.nguoi_dung_quyen enable row level security;
-- Ai đăng nhập cũng đọc được danh mục; chỉ quản trị ghi, và ghi qua hàm máy chủ (phần 2).
create policy dcd_xem on public.dm_chuc_danh for select to authenticated using (true);
create policy dq_xem on public.dm_quyen for select to authenticated using (true);
create policy cdq_xem on public.chuc_danh_quyen for select to authenticated using (true);
create policy ndq_xem on public.nguoi_dung_quyen for select to authenticated using (nguoi_dung_id = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri'));
revoke insert, update, delete, truncate on public.dm_chuc_danh, public.dm_quyen, public.chuc_danh_quyen, public.nguoi_dung_quyen from anon, authenticated;
revoke all on function public.co_quyen_cua(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.co_quyen_cua(uuid, text, uuid) to service_role;
revoke all on function public.co_quyen(text, uuid) from public, anon;
grant execute on function public.co_quyen(text, uuid) to authenticated;
revoke all on function public.la_nhan_tb_khoa(uuid) from public, anon;
grant execute on function public.la_nhan_tb_khoa(uuid) to authenticated;


-- =====================================================================
-- PHẦN 2: chuyển dữ liệu (anh Linh duyệt danh sách 14/12, 17:21)
-- =====================================================================

-- ===== Quyền mặc định theo chức danh =====
insert into public.chuc_danh_quyen(chuc_danh_ma, quyen_ma)
select c, q from (values
  ('giam_doc','toan_vien'), ('giam_doc','xem_tai_chinh'), ('giam_doc','gan_icd'),
  ('pho_giam_doc','toan_vien'), ('pho_giam_doc','xem_tai_chinh'), ('pho_giam_doc','gan_icd'),
  ('truong_khoa','quan_ly_khoa'), ('phu_trach_khoa','quan_ly_khoa'), ('pho_khoa','quan_ly_khoa'),
  ('truong_phong','quan_ly_khoa'), ('phu_trach_phong','quan_ly_khoa'), ('pho_phong','quan_ly_khoa'),
  ('dieu_duong_truong_khoa','quan_ly_khoa'), ('dieu_duong_truong_khoa','lap_don_vat_tu'),
  ('to_truong','quan_ly_khoa'), ('to_truong','lap_don_vat_tu'),
  ('dieu_duong_truong_bv','lap_don_vat_tu')) v(c, q)
on conflict do nothing;

-- ===== Ảnh chụp quyền cũ (để so và để hoàn tác) =====
create table if not exists public.sao_luu_quyen_cu_260 as
  select id, vai_tro, la_quan_tri, nhap_tc, duoc_xep_lich, duoc_nop_don, chuc_vu, khoa_phong_id, now() as luu_luc
  from public.nguoi_dung;
revoke all on public.sao_luu_quyen_cu_260 from anon, authenticated;
alter table public.sao_luu_quyen_cu_260 enable row level security;

-- Quyền cũ của 1 người theo đúng cách các hàm cũ tính (nguồn thô, chưa cộng quản trị).
create or replace function public._quyen_cu_260(p_nguoi uuid, p_quyen text)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select case p_quyen
      when 'quan_tri'        then s.la_quan_tri
      when 'toan_vien'       then s.vai_tro::text in ('tchc','bgd')
      when 'quan_ly_khoa'    then s.vai_tro::text = 'truong_khoa'
      when 'xep_lich_truc'   then coalesce(s.duoc_xep_lich, false)
      when 'nhap_tai_chinh'  then coalesce(s.nhap_tc, false)
      when 'lap_don_vat_tu'  then coalesce(s.duoc_nop_don, false)
      when 'quan_ly_vat_tu'  then s.vai_tro::text = 'tchc'
      when 'xem_tai_chinh'   then s.vai_tro::text in ('tchc','bgd')
      when 'gan_icd'         then s.vai_tro::text = 'bgd'
      when 'ky_phieu_vat_tu' then s.vai_tro::text = 'tchc'
                                  and exists (select 1 from khoa_phong k where k.id = s.khoa_phong_id and k.ten = 'PHÒNG TCHC')
      else false end
    from sao_luu_quyen_cu_260 s where s.id = p_nguoi), false)
$f$;
revoke all on function public._quyen_cu_260(uuid, text) from public, anon, authenticated;

-- ===== Gán chức danh (theo danh sách anh duyệt) =====
update public.nguoi_dung set chuc_danh_ma = 'nhan_vien' where chuc_danh_ma is null;
do $do$
declare v_r record; v_n int;
begin
  for v_r in select * from (values
    ('Bùi Minh Quốc','pho_giam_doc'), ('Trần Bích Nữ','pho_giam_doc'),
    ('Nguyễn Thị Thanh Thuỷ','truong_khoa'), ('Trần Thanh Nam','truong_khoa'), ('Bùi Văn Tình','truong_khoa'),
    ('Tô Văn Châu','truong_khoa'), ('Nguyễn Đắc Lộc','truong_khoa'),
    ('Trần Hoàng Quang','phu_trach_khoa'), ('Nguyễn Hữu Danh','phu_trach_khoa'), ('Ngô Thị Hải Yến','phu_trach_khoa'),
    ('Lại Thị Kim Hoàng','pho_khoa'),
    ('Nguyễn Thu Hương','dieu_duong_truong_khoa'), ('Huỳnh Ngọc Như Anh','dieu_duong_truong_khoa'),
    ('Dư Ngọc Diệu Anh','dieu_duong_truong_khoa'), ('Nguyễn Thị Long','dieu_duong_truong_khoa'),
    ('Nguyễn Thị Phượng','dieu_duong_truong_khoa'),
    ('Nguyễn Kim Ngọc Diệp','to_truong'),
    ('Bùi Lê Duy Linh','truong_phong'), ('Hà Huy Thành','truong_phong'),
    ('Trần Minh Nhật','phu_trach_phong'),
    ('Nguyễn Thị Kim Chi','dieu_duong_truong_bv')) m(v_ten, v_cd)
  loop
    update public.nguoi_dung set chuc_danh_ma = v_r.v_cd where ho_ten = v_r.v_ten and hoat_dong;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception 'Gán chức danh: % khớp % người', v_r.v_ten, v_n; end if;
  end loop;
end $do$;
-- cờ chặn mất quản trị là ràng buộc trì hoãn: chạy ngay để được đổi cột
set constraints all immediate;
alter table public.nguoi_dung alter column chuc_danh_ma set default 'nhan_vien';
alter table public.nguoi_dung alter column chuc_danh_ma set not null;

-- ===== Điền quyền riêng để quyền mới = quyền cũ (cấp thêm phần thiếu, thu lại phần thừa) =====
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
select n.id, q.ma, public._quyen_cu_260(n.id, q.ma), 'Chuyển từ vai trò, cờ quyền cũ (2.6.0)'
from public.nguoi_dung n cross join public.dm_quyen q
where public._quyen_cu_260(n.id, q.ma)
      <> exists (select 1 from public.chuc_danh_quyen c where c.chuc_danh_ma = n.chuc_danh_ma and c.quyen_ma = q.ma);

-- ===== So quyền cũ và mới: lệch 1 ô là huỷ cả bản =====
do $do$
declare v_lech int; v_mau text;
begin
  select count(*), string_agg(n.ho_ten || ':' || q.ma, ', ') into v_lech, v_mau
  from public.nguoi_dung n cross join public.dm_quyen q
  where n.hoat_dong and public.co_quyen_cua(n.id, q.ma) <> public._quyen_cu_260(n.id, q.ma);
  if v_lech > 0 then raise exception 'Quyền mới lệch quyền cũ % ô: %', v_lech, left(v_mau, 500); end if;
end $do$;

-- ===== Sao lưu định nghĩa hàm và chính sách sẽ thay =====
create table if not exists public.sao_luu_ham_260 (
  id bigint generated always as identity primary key,
  loai text not null,            -- 'ham' | 'chinh_sach'
  bang text,
  ten text not null,
  thu_tu int not null default 100,
  dinh_nghia text not null,
  luu_luc timestamptz not null default now()
);
revoke all on public.sao_luu_ham_260 from anon, authenticated;
alter table public.sao_luu_ham_260 enable row level security;

insert into public.sao_luu_ham_260(loai, ten, thu_tu, dinh_nghia)
select 'ham', p.oid::regprocedure::text, case when p.proname = 'la_lanh_dao_khoa' then 1 else 100 end, pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace s on s.oid = p.pronamespace and s.nspname = 'public'
where p.proname in ('la_toan_vien','la_tchc','nhap_tai_chinh','xem_tai_chinh','duoc_xep','duoc_len_vt','duoc_phat',
  'tu_phat_duoc','duoc_gan_icd','trong_pham_vi','duoc_sua_nhom','pham_vi_phat','duyet_duoc_tin_cua','vpp_nguoi_ky',
  'ds_nguoi_duyet','ds_lanh_dao','la_lanh_dao_khoa','luu_lich_cong_tac','khth_duyet_doi','kiem_thu_pq','kiem_thu_va_bao',
  'luu_lich_truc','nguoi_dung_ds','nhac_vat_tu','tai_khoan_mo','tg_viec_phoi_hop','tg_vpp_bao_vuot','tg_vpp_khoa_sau_nhan',
  'tra_loi_doi_b','vpp_da_nhan_hang','xoa_ky_truc','xoa_muc','chan_mat_quan_tri','khoi_dong','kiem_thu');

-- Thay 1 đoạn trong thân hàm; không thấy đoạn cũ thì huỷ cả bản.
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := pg_get_functiondef(p_ham);
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Hàm phụ =====
-- Nhóm "TCHC" cũ (quản trị, quản lý vật tư, nhập tài chính): nhận báo vật tư, sửa vật tư.
create or replace function public.la_tchc_cua(p_nguoi uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen_cua(p_nguoi, 'quan_tri') or co_quyen_cua(p_nguoi, 'quan_ly_vat_tu') or co_quyen_cua(p_nguoi, 'nhap_tai_chinh')
$f$;
revoke all on function public.la_tchc_cua(uuid) from public, anon, authenticated;

-- Danh sách mã quyền hiệu lực của 1 người. Chỉ chính người đó hoặc quản trị xem được.
create or replace function public.quyen_hieu_luc(p_nguoi uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when p_nguoi = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri')
    then coalesce((select jsonb_agg(q.ma order by q.thu_tu) from dm_quyen q where co_quyen_cua(p_nguoi, q.ma)), '[]'::jsonb)
    else '[]'::jsonb end
$f$;
revoke all on function public.quyen_hieu_luc(uuid) from public, anon;
grant execute on function public.quyen_hieu_luc(uuid) to authenticated;

-- Hồ sơ 1 người cho màn Người dùng & phân quyền (chỉ quản trị, hoặc chính mình).
create or replace function public.nd_ho_so(p_nguoi uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when p_nguoi = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri') then
    (select jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'ten_goi', n.ten_goi, 'so_dien_thoai', n.so_dien_thoai,
       'chuc_vu', n.chuc_vu, 'chuc_danh_ma', n.chuc_danh_ma, 'khong_truc', n.khong_truc, 'hoat_dong', n.hoat_dong,
       'auth_id', n.auth_id, 'khoa_phong_id', n.khoa_phong_id,
       'quyen', coalesce((select jsonb_agg(q.ma order by q.thu_tu) from dm_quyen q where co_quyen_cua(n.id, q.ma)), '[]'::jsonb),
       'quyen_them', coalesce((select jsonb_agg(jsonb_build_object('ma', r.quyen_ma, 'khoa_phong_id', r.khoa_phong_id))
                                from nguoi_dung_quyen r where r.nguoi_dung_id = n.id and r.duoc_cap and r.khoa_phong_id is not null), '[]'::jsonb))
     from nguoi_dung n where n.id = p_nguoi)
  end
$f$;
revoke all on function public.nd_ho_so(uuid) from public, anon;
grant execute on function public.nd_ho_so(uuid) to authenticated;

-- ===== Thay các hàm đọc vai trò, cờ quyền cũ =====
create or replace function public.la_toan_vien() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('toan_vien') $f$;
create or replace function public.la_tchc() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select la_tchc_cua((select h.id from nd_hien_tai() h)) $f$;
create or replace function public.nhap_tai_chinh() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('quan_tri') or co_quyen('nhap_tai_chinh') $f$;
create or replace function public.xem_tai_chinh() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('quan_tri') or co_quyen('nhap_tai_chinh') or co_quyen('xem_tai_chinh') $f$;
create or replace function public.duoc_xep() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('quan_tri') or co_quyen('xep_lich_truc') $f$;
create or replace function public.duoc_len_vt() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select la_tchc() or co_quyen('lap_don_vat_tu') $f$;
create or replace function public.duoc_phat() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('toan_vien')
      or coalesce((select k.duoc_phat_thong_bao from nd_hien_tai() h join khoa_phong k on k.id = h.khoa_phong_id), false) $f$;
create or replace function public.tu_phat_duoc() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('quan_tri') or co_quyen('toan_vien') or co_quyen('quan_ly_khoa') $f$;
create or replace function public.duoc_gan_icd() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('quan_tri') or co_quyen('gan_icd')
      or coalesce((select kp.ten in ('KHOA DƯỢC','PHÒNG KHTH')
                   from nd_hien_tai() nd join khoa_phong kp on kp.id = nd.khoa_phong_id), false) $f$;
create or replace function public.trong_pham_vi(nguoi uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select la_toan_vien()
      or nguoi = (select h.id from nd_hien_tai() h)
      or exists (select 1 from nguoi_dung n where n.id = nguoi and n.khoa_phong_id is not null
                   and co_quyen('quan_ly_khoa', n.khoa_phong_id)) $f$;
create or replace function public.duoc_sua_nhom(p_vi_tri integer) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(duoc_xep(), false)
      or exists (select 1 from vi_tri_truc v join khoa_phong k on k.ten = any(v.goi_y_khoa)
                  where v.id = p_vi_tri and coalesce(array_length(v.goi_y_khoa, 1), 0) > 0
                    and co_quyen('quan_ly_khoa', k.id)) $f$;
create or replace function public.pham_vi_phat() returns text language sql stable security definer set search_path to 'public' as $f$
  select coalesce((
    select case
      when co_quyen('quan_tri') or co_quyen('toan_vien') then 'toan_vien'
      when exists (select 1 from khoa_phong k where k.id = h.khoa_phong_id and k.duoc_phat_thong_bao) then 'toan_vien'
      when h.khoa_phong_id is not null and co_quyen('quan_ly_khoa', h.khoa_phong_id) then 'khoa'
      else 'khong' end
    from nd_hien_tai() h), 'khong') $f$;
create or replace function public.duyet_duoc_tin_cua(p_tac_gia uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select co_quyen('quan_tri') or co_quyen('toan_vien')
      or exists (select 1 from nguoi_dung a where a.id = p_tac_gia and a.khoa_phong_id is not null
                   and co_quyen('quan_ly_khoa', a.khoa_phong_id)) $f$;
create or replace function public.vpp_nguoi_ky(p_don uuid default null::uuid)
returns table(tchc_ten text, khoa_ten text) language sql stable security definer set search_path to 'public' as $f$
  select
    (select nd.ho_ten from nguoi_dung nd
      where nd.hoat_dong and co_quyen_cua(nd.id, 'ky_phieu_vat_tu')
      order by (nd.chuc_danh_ma in ('truong_phong','phu_trach_phong')) desc, nd.ho_ten limit 1),
    (select g.ho_ten from vpp_dang_ky d
       join nguoi_dung g on g.id = d.nguoi_gui
      where d.id = p_don
        and (la_tchc() or xem_tai_chinh() or d.khoa_phong_id = khoa_toi()))
$f$;

select pg_temp._thay('public.ds_nguoi_duyet(uuid)'::regprocedure,
  $s$and n.vai_tro in ('truong_khoa','tchc','bgd')$s$,
  $s$and (co_quyen_cua(n.id, 'quan_ly_khoa') or co_quyen_cua(n.id, 'toan_vien'))$s$);
select pg_temp._thay('public.ds_nguoi_duyet(uuid)'::regprocedure,
  $s$and (n.vai_tro in ('bgd','tchc') or n.la_quan_tri)) cap_tren$s$,
  $s$and (co_quyen_cua(n.id, 'toan_vien') or co_quyen_cua(n.id, 'quan_tri'))) cap_tren$s$);

-- Người nhận thông báo khi tick khoa/phòng: theo chức danh (thay la_lanh_dao_khoa của 2.5.2).
select pg_temp._thay('public.ds_lanh_dao()'::regprocedure,
  'la_lanh_dao_khoa(n.vai_tro::text, n.khoa_phong_id)', 'la_nhan_tb_khoa(n.id)');
select pg_temp._thay(p.oid::regprocedure, 'la_lanh_dao_khoa(n.vai_tro::text, n.khoa_phong_id)', 'la_nhan_tb_khoa(n.id)')
  from pg_proc p where p.proname = 'luu_lich_cong_tac' and p.pronamespace = 'public'::regnamespace;
select pg_temp._thay(p.oid::regprocedure, 'select id, la_quan_tri into me, qt from nd_hien_tai();',
  $s$select id, co_quyen('quan_tri') into me, qt from nd_hien_tai();$s$)
  from pg_proc p where p.proname = 'luu_lich_cong_tac' and p.pronamespace = 'public'::regnamespace;
drop function public.la_lanh_dao_khoa(text, uuid);

-- Đổi trực: BGĐ theo chức danh, lãnh đạo 2 khoa theo chức danh.
select pg_temp._thay('public.khth_duyet_doi(uuid, boolean, text)'::regprocedure,
  $s$and (n.vai_tro = 'bgd' or (n.vai_tro in ('truong_khoa','tchc') and n.khoa_phong_id in (ka, kb)))),$s$,
  $s$and (n.chuc_danh_ma in ('giam_doc','pho_giam_doc') or (la_nhan_tb_khoa(n.id) and n.khoa_phong_id in (ka, kb)))),$s$);
select pg_temp._thay('public.tra_loi_doi_b(uuid, boolean, text)'::regprocedure,
  'select id from nguoi_dung where duoc_xep_lich and hoat_dong and id not in',
  $s$select id from nguoi_dung where hoat_dong and co_quyen_cua(id, 'xep_lich_truc') and id not in$s$);
select pg_temp._thay('public.luu_lich_truc(date, date, jsonb)'::regprocedure,
  'select id, coalesce(la_quan_tri,false) into me, qt from nd_hien_tai();',
  $s$select id, co_quyen('quan_tri') into me, qt from nd_hien_tai();$s$);
select pg_temp._thay('public.xoa_ky_truc(uuid)'::regprocedure,
  'not coalesce((select la_quan_tri from nd_hien_tai()), false)', $s$not co_quyen('quan_tri')$s$);
select pg_temp._thay('public.xoa_muc(text, uuid)'::regprocedure,
  'select la_quan_tri into qt from nd_hien_tai();', $s$qt := co_quyen('quan_tri');$s$);

-- Vật tư
select pg_temp._thay('public.nhac_vat_tu()'::regprocedure,
  'join nguoi_dung n on n.khoa_phong_id = vk.khoa_phong_id and n.hoat_dong and coalesce(n.duoc_nop_don,false)',
  $s$join nguoi_dung n on n.hoat_dong and co_quyen_cua(n.id, 'lap_don_vat_tu', vk.khoa_phong_id)$s$);
select pg_temp._thay('public.nhac_vat_tu()'::regprocedure,
  $s$ds := array(select id from nguoi_dung where hoat_dong and (la_quan_tri or vai_tro = 'tchc' or nhap_tc));$s$,
  'ds := array(select id from nguoi_dung where hoat_dong and la_tchc_cua(id));');
select pg_temp._thay('public.tg_vpp_bao_vuot()'::regprocedure,
  $s$where hoat_dong and (la_quan_tri or vai_tro = 'tchc' or nhap_tc);$s$, 'where hoat_dong and la_tchc_cua(id);');
select pg_temp._thay('public.vpp_da_nhan_hang(uuid, text)'::regprocedure,
  $s$where hoat_dong and (la_quan_tri or vai_tro = 'tchc' or nhap_tc)),$s$, 'where hoat_dong and la_tchc_cua(id)),');
select pg_temp._thay('public.tg_vpp_khoa_sau_nhan()'::regprocedure,
  'coalesce((select la_quan_tri from nd_hien_tai()), false)', $s$co_quyen('quan_tri')$s$);

-- Việc
select pg_temp._thay('public.tg_viec_phoi_hop()'::regprocedure,
  $s$(toi.vai_tro='truong_khoa' and trong_pham_vi(new.nguoi_id))$s$,
  $s$(co_quyen('quan_ly_khoa') and trong_pham_vi(new.nguoi_id))$s$);

-- Tài khoản, khởi động, quản trị
select pg_temp._thay('public.tai_khoan_mo()'::regprocedure, 'if v_toi.la_quan_tri then', $s$if co_quyen('quan_tri') then$s$);
select pg_temp._thay('public.khoi_dong()'::regprocedure,
  $s$'me', (select to_jsonb(t) || jsonb_build_object('khoa_phong',$s$,
  $s$'me', (select to_jsonb(t) || jsonb_build_object('quyen', quyen_hieu_luc(t.id), 'khoa_phong',$s$);
select pg_temp._thay('public.chan_mat_quan_tri()'::regprocedure,
  'select count(*) into con from nguoi_dung where la_quan_tri and hoat_dong;',
  $s$select count(*) into con from nguoi_dung where hoat_dong and co_quyen_cua(id, 'quan_tri');$s$);
select pg_temp._thay('public.kiem_thu_pq()'::regprocedure,
  'select count(*) into n from nguoi_dung where la_quan_tri and hoat_dong;',
  $s$select count(*) into n from nguoi_dung where hoat_dong and co_quyen_cua(id, 'quan_tri');$s$);
select pg_temp._thay('public.kiem_thu_va_bao()'::regprocedure,
  'select id from nguoi_dung where la_quan_tri and hoat_dong',
  $s$select id from nguoi_dung where hoat_dong and co_quyen_cua(id, 'quan_tri')$s$);

-- Không để mất quản trị cuối cùng khi đổi quyền riêng hoặc quyền theo chức danh.
-- Kiểm cuối giao dịch (như tr_chan_mat_quan_tri): luu_nguoi_dung xoá rồi ghi lại quyền trong cùng giao dịch.
drop trigger if exists tr_chan_mat_qt_quyen on public.nguoi_dung_quyen;
create constraint trigger tr_chan_mat_qt_quyen after insert or update or delete on public.nguoi_dung_quyen
  deferrable initially deferred for each row execute function public.chan_mat_quan_tri();
drop trigger if exists tr_chan_mat_qt_cdq on public.chuc_danh_quyen;
create constraint trigger tr_chan_mat_qt_cdq after insert or update or delete on public.chuc_danh_quyen
  deferrable initially deferred for each row execute function public.chan_mat_quan_tri();

-- Màn Người dùng & phân quyền: danh sách (RLS nd_xem) + danh mục chức danh, quyền + khoa.
create or replace function public.nguoi_dung_ds() returns jsonb language sql stable set search_path to 'public' as $f$
  select jsonb_build_object(
    'nguoi', coalesce((select jsonb_agg(nd_ho_so(n.id) order by n.ho_ten) from nguoi_dung n), '[]'::jsonb),
    'chuc_danh', coalesce((select jsonb_agg(jsonb_build_object('ma', c.ma, 'ten', c.ten,
                     'duoc_nhan_tb_khoa', c.duoc_nhan_tb_khoa, 'thu_tu', c.thu_tu,
                     'quyen', coalesce((select jsonb_agg(x.quyen_ma) from chuc_danh_quyen x where x.chuc_danh_ma = c.ma), '[]'::jsonb))
                   order by c.thu_tu) from dm_chuc_danh c), '[]'::jsonb),
    'quyen', coalesce((select jsonb_agg(to_jsonb(q) order by q.thu_tu) from dm_quyen q), '[]'::jsonb),
    'khoa', coalesce((select jsonb_agg(to_jsonb(k) order by k.ten) from ds_khoa() k), '[]'::jsonb))
$f$;

-- Lưu hồ sơ + chức danh + quyền của 1 người: 1 hàm, 1 giao dịch. p_quyen = [{ma, khoa_them}] là quyền HIỆU LỰC muốn có.
-- Hàm tự tính phần cấp thêm/thu lại so với quyền mặc định của chức danh. Cột cũ (vai_tro, cờ) ghi theo để hoàn tác được.
create or replace function public.luu_nguoi_dung(p_id uuid, p_ho_ten text, p_khoa uuid, p_chuc_vu text,
  p_chuc_danh text, p_khong_truc boolean, p_quyen jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_toi uuid := (select h.id from nd_hien_tai() h);
  v_q record;
  v_co boolean;
  v_them uuid;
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

  delete from nguoi_dung_quyen where nguoi_dung_id = p_id;
  for v_q in select q.ma, q.theo_khoa,
                    exists (select 1 from chuc_danh_quyen c where c.chuc_danh_ma = p_chuc_danh and c.quyen_ma = q.ma) as mac_dinh
               from dm_quyen q loop
    v_co := false; v_them := null;
    select true, nullif(e->>'khoa_them', '')::uuid into v_co, v_them
      from jsonb_array_elements(coalesce(p_quyen, '[]'::jsonb)) e where e->>'ma' = v_q.ma limit 1;
    v_co := coalesce(v_co, false);
    if v_co and not v_q.mac_dinh then
      insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, nguoi_cap) values (p_id, v_q.ma, true, v_toi);
    elsif not v_co and v_q.mac_dinh then
      insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, nguoi_cap) values (p_id, v_q.ma, false, v_toi);
    end if;
    if v_co and v_q.theo_khoa and v_them is not null and v_them is distinct from p_khoa then
      insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, nguoi_cap) values (p_id, v_q.ma, true, v_them, v_toi);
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
revoke all on function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb) from public, anon;
grant execute on function public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb) to authenticated;

-- Sửa quyền mặc định của 1 chức danh (và có nhận thông báo khoa/phòng hay không). Chỉ quản trị.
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
    select p_ma, q.ma from dm_quyen q where q.ma = any(coalesce(p_quyen, '{}'));
  return nguoi_dung_ds();
end $f$;
revoke all on function public.luu_chuc_danh(text, boolean, text[]) from public, anon;
grant execute on function public.luu_chuc_danh(text, boolean, text[]) to authenticated;

-- ===== Thay chính sách bảo mật (RLS) đọc vai trò, cờ quản trị =====
create or replace function pg_temp._doi_cs(p text) returns text language sql immutable as $f$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(p,
    'COALESCE\(\( SELECT \(nd_hien_tai\.la_quan_tri OR \(nd_hien_tai\.vai_tro = ''bgd''::vai_tro\)\)\s+FROM nd_hien_tai\(\) nd_hien_tai\([^)]*\)\), false\)',
      '((SELECT co_quyen(''quan_tri''::text)) OR (SELECT co_quyen(''gan_icd''::text)))', 'g'),
    '\( SELECT nd_hien_tai\.la_quan_tri\s+FROM nd_hien_tai\(\) nd_hien_tai\([^)]*\)\)',
      '(SELECT co_quyen(''quan_tri''::text))', 'g'),
    '\(\( SELECT nd_hien_tai\.vai_tro\s+FROM nd_hien_tai\(\) nd_hien_tai\([^)]*\)\) = ''truong_khoa''::vai_tro\)',
      '(SELECT co_quyen(''quan_ly_khoa''::text))', 'g'),
    '\(\( SELECT nd_hien_tai\.vai_tro\s+FROM nd_hien_tai\(\) nd_hien_tai\([^)]*\)\) = ''tchc''::vai_tro\)',
      '(SELECT co_quyen(''quan_tri''::text))', 'g'),
    '\(EXISTS \( SELECT 1\s+FROM nguoi_dung n\s+WHERE \(\(n\.auth_id = auth\.uid\(\)\) AND n\.hoat_dong AND \(n\.la_quan_tri OR \(n\.vai_tro = ANY \(ARRAY\[''tchc''::vai_tro, ''bgd''::vai_tro\]\)\)\)\)\)\)',
      '((SELECT co_quyen(''quan_tri''::text)) OR (SELECT la_toan_vien()))', 'g'),
    '\(EXISTS \( SELECT 1\s+FROM nguoi_dung n\s+WHERE \(\(n\.auth_id = auth\.uid\(\)\) AND n\.la_quan_tri\)\)\)',
      '(SELECT co_quyen(''quan_tri''::text))', 'g')
$f$;

do $do$
declare v_r record; v_sql text; v_n int := 0;
begin
  for v_r in select * from pg_policies where schemaname = 'public'
     and regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''), 'nd_hien_tai\(\)\s+\w+\([^)]*\)', '', 'g')
         ~ '(vai_tro|la_quan_tri|duoc_xep_lich|nhap_tc|duoc_nop_don)' loop
    insert into public.sao_luu_ham_260(loai, bang, ten, dinh_nghia) values ('chinh_sach', v_r.tablename, v_r.policyname,
      format('create policy %I on public.%I as %s for %s to %s', v_r.policyname, v_r.tablename, v_r.permissive, v_r.cmd,
             array_to_string(v_r.roles, ', '))
      || coalesce(' using (' || v_r.qual || ')', '') || coalesce(' with check (' || v_r.with_check || ')', ''));
    v_sql := format('alter policy %I on public.%I', v_r.policyname, v_r.tablename)
      || coalesce(' using (' || pg_temp._doi_cs(v_r.qual) || ')', '')
      || coalesce(' with check (' || pg_temp._doi_cs(v_r.with_check) || ')', '');
    execute v_sql;
    v_n := v_n + 1;
  end loop;
  if exists (select 1 from pg_policies where schemaname = 'public'
       and regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''), 'nd_hien_tai\(\)\s+\w+\([^)]*\)', '', 'g')
           ~ '(vai_tro|la_quan_tri|duoc_xep_lich|nhap_tc|duoc_nop_don)') then
    raise exception 'Còn chính sách đọc vai trò, cờ quyền cũ';
  end if;
  raise notice 'Đã thay % chính sách', v_n;
end $do$;

-- Không hàm nào (trừ kiểm thử, hàm lưu quyền ghi cột cũ, hàm so quyền cũ) còn đọc vai trò, cờ quyền cũ.
do $do$
declare v_ds text;
begin
  select string_agg(p.proname, ', ') into v_ds
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
    and p.proname not in ('kiem_thu', 'luu_nguoi_dung', '_quyen_cu_260')
    and pg_get_functiondef(p.oid) ~ '(\.vai_tro|vai_tro\s*(=|in|::)|la_quan_tri|duoc_xep_lich|nhap_tc\M|duoc_nop_don)'
    and pg_get_functiondef(p.oid) !~ '''nhap_tc'', coalesce\(nhap_tai_chinh';
  if v_ds is not null then raise exception 'Còn hàm đọc vai trò, cờ quyền cũ: %', v_ds; end if;
end $do$;

-- =====================================================================
-- PHẦN 3: kiểm thử (kiem_thu): chọn người thử theo quyền mới; A17 sửa; A18–A21 mới
-- =====================================================================
create or replace function pg_temp._thay_doan(p_ham regprocedure, p_tu text, p_den text, p_moi text) returns void language plpgsql as $f$
declare v_d text := pg_get_functiondef(p_ham); v_i int; v_j int;
begin
  v_i := position(p_tu in v_d);
  if v_i = 0 then raise exception 'Không thấy đoạn đầu trong %: %', p_ham, p_tu; end if;
  v_j := position(p_den in substr(v_d, v_i));
  if v_j = 0 then raise exception 'Không thấy đoạn cuối trong %: %', p_ham, p_den; end if;
  execute left(v_d, v_i - 1) || p_moi || substr(v_d, v_i + v_j - 1 + length(p_den));
end $f$;

select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$vai_tro='nhan_vien' and not la_quan_tri and not nhap_tc and not duoc_xep_lich$s$,
  $s$chuc_danh_ma = 'nhan_vien' and not exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = nguoi_dung.id and r.duoc_cap)$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$vai_tro='bgd' order by$s$,
  $s$chuc_danh_ma in ('giam_doc','pho_giam_doc') order by$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$vai_tro='tchc' order by$s$,
  $s$co_quyen_cua(id, 'toan_vien') and chuc_danh_ma not in ('giam_doc','pho_giam_doc') order by$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$nhap_tc and not la_quan_tri order by$s$,
  $s$co_quyen_cua(id, 'nhap_tai_chinh') and not co_quyen_cua(id, 'quan_tri') order by$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$duoc_xep_lich and not la_quan_tri order by$s$,
  $s$co_quyen_cua(id, 'xep_lich_truc') and not co_quyen_cua(id, 'quan_tri') order by$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$vai_tro='truong_khoa' and khoa_phong_id is not null order by$s$,
  $s$co_quyen_cua(id, 'quan_ly_khoa') and khoa_phong_id is not null order by$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$'kiem_thu','kiem_thu_va_bao')$s$,
  $s$'kiem_thu','kiem_thu_va_bao','co_quyen_cua','la_tchc_cua','_quyen_cu_260')$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$update nguoi_dung set la_quan_tri=true, vai_tro='bgd' where id=p1.i; get diagnostics n=row_count;$s$,
  $s$update nguoi_dung set la_quan_tri=true, vai_tro='bgd', chuc_danh_ma='giam_doc' where id=p1.i; get diagnostics n=row_count;
    begin insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma) values (p1.i, 'quan_tri'); n := n + 1; exception when others then null; end;
    begin perform luu_nguoi_dung(p1.i, 'KT', p1.k, null, 'giam_doc', false, '[{"ma":"quan_tri"}]'::jsonb); n := n + 1; exception when others then null; end;
    begin perform luu_chuc_danh('nhan_vien', true, array['quan_tri']); n := n + 1; exception when others then null; end;$s$);

select pg_temp._thay_doan('public.kiem_thu()'::regprocedure, $s$  t_ten := 'A17 Lịch công tác$s$, $s$người tính sai' end; return next;$s$,
$s$  t_ten := 'A17 Lịch công tác: người nhận khi tick khoa/phòng đúng theo chức danh';
  select count(*) into n from nguoi_dung x where x.hoat_dong and x.khoa_phong_id is not null
    and (la_nhan_tb_khoa(x.id) <> (x.id in (select l.id from ds_lanh_dao() l)));
  t_dat := n = 0; t_ct := case when n = 0 then 'OK: đúng lãnh đạo từng khoa/phòng' else 'sai: ' || n || ' người tính sai' end; return next;

  t_ten := 'A18 Mọi người có chức danh, còn ít nhất 1 quản trị';
  select count(*) into n from nguoi_dung where chuc_danh_ma is null or chuc_danh_ma not in (select ma from dm_chuc_danh);
  select count(*) into n2 from nguoi_dung where hoat_dong and co_quyen_cua(id, 'quan_tri');
  t_dat := n = 0 and n2 > 0; t_ct := n || ' người thiếu chức danh, ' || n2 || ' quản trị'; return next;

  t_ten := 'A19 Quyền riêng: cấp thêm, giới hạn khoa, thu lại tính đúng';
  begin
    insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap) values (p1.i, 'toan_vien', true);
    insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id) values (p1.i, 'quan_ly_khoa', true, p2.k);
    v := case when not co_quyen_cua(p1.i, 'toan_vien') then 'sai: cấp thêm không có tác dụng'
              when not co_quyen_cua(p1.i, 'quan_ly_khoa', p2.k) then 'sai: quyền giới hạn khoa không có tác dụng'
              when co_quyen_cua(p1.i, 'quan_ly_khoa', p1.k) then 'sai: quyền giới hạn khoa lan sang khoa khác'
              else null end;
    if v is null then
      delete from nguoi_dung_quyen where nguoi_dung_id = tk.i and quyen_ma = 'quan_ly_khoa';
      insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap) values (tk.i, 'quan_ly_khoa', false);
      v := case when co_quyen_cua(tk.i, 'quan_ly_khoa') then 'sai: thu lại không có tác dụng'
                else 'OK: cấp thêm, giới hạn khoa, thu lại đều đúng' end;
    end if;
    raise exception using errcode='KT001', message=v;
  exception when sqlstate 'KT001' then t_dat:=left(sqlerrm,2)='OK'; t_ct:=sqlerrm; return next;
    when others then t_dat:=false; t_ct:='lỗi chạy test: '||sqlerrm; return next; end;

  t_ten := 'A20 Kiểm quyền chỉ qua bảng quyền, không đọc vai trò, cờ cũ';
  select count(*) into n from pg_policies where schemaname = 'public'
    and regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''), 'nd_hien_tai\(\)\s+\w+\([^)]*\)', '', 'g')
        ~ '(vai_tro|la_quan_tri|duoc_xep_lich|nhap_tc|duoc_nop_don)';
  select count(*) into n2 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
    and p.proname not in ('kiem_thu', 'luu_nguoi_dung', '_quyen_cu_260')
    and pg_get_functiondef(p.oid) ~ '(\.vai_tro|vai_tro\s*(=|in|::)|la_quan_tri|duoc_xep_lich|nhap_tc\M|duoc_nop_don)'
    and pg_get_functiondef(p.oid) !~ '''nhap_tc'', coalesce\(nhap_tai_chinh';
  t_dat := n = 0 and n2 = 0; t_ct := n || ' chính sách, ' || n2 || ' hàm còn đọc cột cũ'; return next;

  t_ten := 'A21 Nhân viên chỉ xem được quyền của chính mình';
  begin perform _kt_vai(p1.a);
    v := case when quyen_hieu_luc(tk.i) <> '[]'::jsonb or nd_ho_so(tk.i) is not null then 'LỌT: xem được quyền người khác'
              else 'OK: chỉ xem quyền của mình' end;
    raise exception using errcode='KT001', message=v;
  exception when sqlstate 'KT001' then t_dat:=left(sqlerrm,2)='OK'; t_ct:=sqlerrm; return next;
    when others then t_dat:=false; t_ct:='lỗi chạy test: '||sqlerrm; return next; end;$s$);

-- =====================================================================
-- HOÀN TÁC (chỉ chạy khi cần quay lại 2.5.2; quyền sửa sau ngày chuyển sẽ không theo, cột cũ giữ như lần lưu cuối):
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_260 where loai = 'ham' order by thu_tu, id loop execute r.dinh_nghia; end loop;
--   for r in select * from public.sao_luu_ham_260 where loai = 'chinh_sach' order by id loop
--     execute format('drop policy if exists %I on public.%I', r.ten, r.bang); execute r.dinh_nghia; end loop;
-- end $u$;
-- drop trigger if exists tr_chan_mat_qt_quyen on public.nguoi_dung_quyen;
-- drop trigger if exists tr_chan_mat_qt_cdq on public.chuc_danh_quyen;
-- drop function if exists public.luu_nguoi_dung(uuid, text, uuid, text, text, boolean, jsonb), public.luu_chuc_danh(text, boolean, text[]),
--   public.nd_ho_so(uuid), public.quyen_hieu_luc(uuid), public.la_tchc_cua(uuid);
-- (giữ bảng dm_chuc_danh, dm_quyen, chuc_danh_quyen, nguoi_dung_quyen, cột chuc_danh_ma để làm lại; app: main về db158e9)

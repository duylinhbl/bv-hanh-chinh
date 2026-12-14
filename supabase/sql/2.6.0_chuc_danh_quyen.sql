-- 2.6.0: tách CHỨC DANH (ai là lãnh đạo khoa/phòng) khỏi QUYỀN (được làm gì trong app).
-- Anh Linh 14/12: "DB nó phải có 1 bảng phân quyền riêng … nghiệp vụ thì ko nhất định ông nhân viên
-- không đc làm các tác vụ của ông trưởng phòng"; "ok chốt vậy đi".
-- BẢN NHÁP: phần 1 (danh mục, bảng, hàm kiểm quyền). Chưa áp, chưa điền dữ liệu người dùng.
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
  ('giam_doc',               'Giám đốc',                        true,  1),
  ('pho_giam_doc',           'Phó Giám đốc',                    true,  2),
  ('truong_khoa',            'Trưởng khoa, phụ trách khoa',     true,  3),
  ('pho_khoa',               'Phó khoa, phó phụ trách khoa',    true,  4),
  ('truong_phong',           'Trưởng phòng',                    true,  5),
  ('pho_phong',              'Phó phòng',                       true,  6),
  ('dieu_duong_truong_khoa', 'Điều dưỡng trưởng khoa',          true,  7),
  ('dieu_duong_truong_bv',   'Điều dưỡng trưởng bệnh viện',     false, 8),
  ('to_truong',              'Tổ trưởng',                       false, 9),
  ('nhan_vien',              'Nhân viên',                       false, 10)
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
  ('quan_tri',        'Quản trị hệ thống',         'Quản lý tài khoản, chức danh, quyền, danh mục; sửa dữ liệu đã khoá', false, 1),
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
revoke all on function public.co_quyen(text, uuid) from public, anon;
grant execute on function public.co_quyen(text, uuid) to authenticated;
revoke all on function public.la_nhan_tb_khoa(uuid) from public, anon;
grant execute on function public.la_nhan_tb_khoa(uuid) to authenticated;

-- PHẦN 2 (chưa viết): quyền mặc định theo chức danh; gán chức danh 102 tài khoản (sau khi anh duyệt);
-- điền nguoi_dung_quyen để quyền mới = quyền cũ; so cũ/mới; thay 23 hàm + 47 chính sách sang co_quyen;
-- hàm quản trị luu_chuc_danh_quyen; kiem_thu A18–A20; HOÀN TÁC.

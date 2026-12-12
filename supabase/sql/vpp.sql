-- =====================================================================
-- Nghiệp vụ đặt hàng Văn phòng phẩm / Dụng cụ hành chính / Biểu mẫu
-- Thay cho KiotViet. Không có kho: mua về phát luôn.
-- Xem docs/NGHIEP_VU.md mục "Nghiệp vụ đặt hàng VPP / Biểu mẫu / DCHC".
-- =====================================================================

-- ---------- hàm trợ giúp ----------
create or replace function la_tchc() returns boolean
  language sql stable security definer set search_path to 'public' as $$
  select coalesce((select la_quan_tri or vai_tro = 'tchc' from nd_hien_tai()), false) $$;

create or replace function khoa_toi() returns uuid
  language sql stable security definer set search_path to 'public' as $$
  select khoa_phong_id from nd_hien_tai() $$;

create or replace function la_truong_khoa_cua(p_khoa uuid) returns boolean
  language sql stable security definer set search_path to 'public' as $$
  select coalesce((select la_quan_tri or (vai_tro = 'truong_khoa' and khoa_phong_id = p_khoa)
                   from nd_hien_tai()), false) $$;

-- ---------- 1. Tổ / khối ----------
create table if not exists vpp_khoa (
  khoa_phong_id uuid primary key references khoa_phong(id) on delete cascade,
  to_so         int  not null unique,
  khoi          text not null check (khoi in ('VP','KHOA'))
);
comment on table vpp_khoa is 'Số tổ và khối (văn phòng / khoa) dùng cho phiếu cấp phát và tỉ lệ phân bổ trên tờ trình';

-- ---------- 2. Đơn vị tính hợp lệ ----------
create table if not exists vpp_dvt (dvt text primary key);
comment on table vpp_dvt is 'Danh sách ĐVT đóng. Form thêm món chỉ cho CHỌN, không gõ tự do - chống bịch/Bịch, xấp/sấp/sắp';

-- ---------- 3. Danh mục hàng ----------
create table if not exists vpp_danh_muc (
  ma         text primary key,
  ten        text not null,
  kd         text,                       -- tên không dấu, trigger sinh
  nhom       text not null check (nhom in ('VPP','DCHC','BM')),
  dvt        text not null references vpp_dvt(dvt),
  gia_mua    numeric(12,2) not null default 0 check (gia_mua >= 0),
  ban_lai    boolean not null default false,   -- bán lại cho khách, không phải hao phí
  mua_chung  boolean not null default false,   -- mua chung toàn viện, không tính định mức khoa
  dang_dung  boolean not null default true,
  gop_vao    text references vpp_danh_muc(ma), -- mã đã gộp thì trỏ về mã giữ lại
  ghi_chu    text,
  tao_luc    timestamptz not null default now()
);
create index if not exists vpp_dm_nhom on vpp_danh_muc(nhom) where dang_dung;
create index if not exists vpp_dm_kd   on vpp_danh_muc(kd);
create index if not exists vpp_dm_gop  on vpp_danh_muc(gop_vao);

create or replace function tg_vpp_dm_kd() returns trigger
  language plpgsql set search_path to 'public' as $$
begin new.kd := khong_dau(new.ten); return new; end $$;
drop trigger if exists vpp_dm_kd_tr on vpp_danh_muc;
create trigger vpp_dm_kd_tr before insert or update of ten on vpp_danh_muc
  for each row execute function tg_vpp_dm_kd();

-- ---------- 4. Hạn mức theo khoa × nhóm × năm ----------
create table if not exists vpp_han_muc (
  nam            int  not null,
  khoa_phong_id  uuid not null references khoa_phong(id) on delete cascade,
  nhom           text not null check (nhom in ('VPP','DCHC','BM')),
  so_tien_thang  numeric(14,2) not null default 0 check (so_tien_thang >= 0),
  primary key (nam, khoa_phong_id, nhom)
);
create index if not exists vpp_hm_khoa on vpp_han_muc(khoa_phong_id);

-- ---------- 5. Kỳ (mỗi tháng một kỳ) ----------
create table if not exists vpp_ky (
  id          uuid primary key default gen_random_uuid(),
  thang       date not null unique,        -- luôn là ngày 01
  han_dang_ky date,
  trang_thai  text not null default 'mo'
              check (trang_thai in ('mo','khoa','da_duyet','da_thanh_toan')),
  nguoi_khoa  uuid references nguoi_dung(id),
  khoa_luc    timestamptz,
  ghi_chu     text,
  tao_luc     timestamptz not null default now()
);
create index if not exists vpp_ky_nk on vpp_ky(nguoi_khoa);

-- ---------- 6. Đơn đăng ký: 1 khoa × 1 kỳ = 1 đơn ----------
create table if not exists vpp_dang_ky (
  id            uuid primary key default gen_random_uuid(),
  ky_id         uuid not null references vpp_ky(id) on delete cascade,
  khoa_phong_id uuid not null references khoa_phong(id) on delete cascade,
  trang_thai    text not null default 'nhap'
                check (trang_thai in ('nhap','da_gui','da_duyet','tra_lai')),
  nguoi_gui     uuid references nguoi_dung(id),
  gui_luc       timestamptz,
  nguoi_duyet   uuid references nguoi_dung(id),
  duyet_luc     timestamptz,
  ly_do_tra     text,
  tao_luc       timestamptz not null default now(),
  unique (ky_id, khoa_phong_id)
);
create index if not exists vpp_dk_khoa on vpp_dang_ky(khoa_phong_id);
create index if not exists vpp_dk_ng   on vpp_dang_ky(nguoi_gui);
create index if not exists vpp_dk_nd   on vpp_dang_ky(nguoi_duyet);

create table if not exists vpp_dang_ky_ct (
  id         uuid primary key default gen_random_uuid(),
  dang_ky_id uuid not null references vpp_dang_ky(id) on delete cascade,
  ma         text not null references vpp_danh_muc(ma),
  so_luong   numeric(12,2) not null check (so_luong > 0),
  ghi_chu    text,
  unique (dang_ky_id, ma)
);
create index if not exists vpp_dkct_ma on vpp_dang_ky_ct(ma);

-- ---------- 7. Báo giá theo kỳ (kế thừa giá kỳ trước) ----------
create table if not exists vpp_bao_gia (
  ky_id     uuid not null references vpp_ky(id) on delete cascade,
  ma        text not null references vpp_danh_muc(ma),
  don_gia   numeric(12,2) not null default 0 check (don_gia >= 0),
  nguon     text not null default 'ke_thua' check (nguon in ('ke_thua','sua')),
  ncc       text,
  nguoi_sua uuid references nguoi_dung(id),
  sua_luc   timestamptz,
  primary key (ky_id, ma)
);
create index if not exists vpp_bg_ma on vpp_bao_gia(ma);
create index if not exists vpp_bg_ns on vpp_bao_gia(nguoi_sua);

-- ---------- 8. Cấp phát ----------
create table if not exists vpp_cap_phat (
  id            uuid primary key default gen_random_uuid(),
  ky_id         uuid not null references vpp_ky(id) on delete cascade,
  khoa_phong_id uuid not null references khoa_phong(id) on delete cascade,
  ma            text not null references vpp_danh_muc(ma),
  so_luong      numeric(12,2) not null check (so_luong >= 0),
  don_gia       numeric(12,2) not null default 0 check (don_gia >= 0),
  ten_nguoi_nhan text,          -- v222a: đổi tên từ nguoi_nhan (quy ước: chữ = ten_*)
  tao_luc       timestamptz not null default now(),
  unique (ky_id, khoa_phong_id, ma)
);
create index if not exists vpp_cp_khoa on vpp_cap_phat(khoa_phong_id);
create index if not exists vpp_cp_ma   on vpp_cap_phat(ma);

-- =====================================================================
-- RLS
-- =====================================================================
alter table vpp_khoa      enable row level security;
alter table vpp_dvt       enable row level security;
alter table vpp_danh_muc  enable row level security;
alter table vpp_han_muc   enable row level security;
alter table vpp_ky        enable row level security;
alter table vpp_dang_ky   enable row level security;
alter table vpp_dang_ky_ct enable row level security;
alter table vpp_bao_gia   enable row level security;
alter table vpp_cap_phat  enable row level security;

-- Bảng tra cứu: ai đăng nhập cũng đọc, chỉ TCHC ghi
do $$
declare t text;
begin
  foreach t in array array['vpp_khoa','vpp_dvt','vpp_danh_muc','vpp_han_muc','vpp_ky','vpp_bao_gia']
  loop
    execute format('drop policy if exists %1$s_xem on %1$s', t);
    execute format('create policy %1$s_xem on %1$s for select to authenticated using (true)', t);
    execute format('drop policy if exists %1$s_them on %1$s', t);
    execute format('create policy %1$s_them on %1$s for insert to authenticated with check (la_tchc())', t);
    execute format('drop policy if exists %1$s_sua on %1$s', t);
    execute format('create policy %1$s_sua on %1$s for update to authenticated using (la_tchc()) with check (la_tchc())', t);
    execute format('drop policy if exists %1$s_xoa on %1$s', t);
    execute format('create policy %1$s_xoa on %1$s for delete to authenticated using (la_tchc())', t);
    execute format('revoke all on %1$s from anon', t);
  end loop;
end $$;

-- Đơn đăng ký: khoa thấy đơn của khoa mình; TCHC/BGĐ thấy hết
drop policy if exists vpp_dk_xem on vpp_dang_ky;
create policy vpp_dk_xem on vpp_dang_ky for select to authenticated
  using (khoa_phong_id = khoa_toi() or la_tchc() or xem_tai_chinh());

-- Tạo/sửa đơn: người trong khoa đó, và chỉ khi đơn chưa gửi
drop policy if exists vpp_dk_them on vpp_dang_ky;
create policy vpp_dk_them on vpp_dang_ky for insert to authenticated
  with check (khoa_phong_id = khoa_toi()
              and exists (select 1 from vpp_ky k where k.id = ky_id and k.trang_thai = 'mo'));

drop policy if exists vpp_dk_sua on vpp_dang_ky;
create policy vpp_dk_sua on vpp_dang_ky for update to authenticated
  using (la_tchc() or (khoa_phong_id = khoa_toi() and trang_thai in ('nhap','tra_lai')))
  with check (la_tchc() or khoa_phong_id = khoa_toi());

drop policy if exists vpp_dk_xoa on vpp_dang_ky;
create policy vpp_dk_xoa on vpp_dang_ky for delete to authenticated
  using (la_tchc() or (khoa_phong_id = khoa_toi() and trang_thai in ('nhap','tra_lai')));
revoke all on vpp_dang_ky from anon;

-- Dòng chi tiết đi theo đơn
drop policy if exists vpp_dkct_xem on vpp_dang_ky_ct;
create policy vpp_dkct_xem on vpp_dang_ky_ct for select to authenticated
  using (exists (select 1 from vpp_dang_ky d where d.id = dang_ky_id
                 and (d.khoa_phong_id = khoa_toi() or la_tchc() or xem_tai_chinh())));

do $$
declare op text;
begin
  foreach op in array array['insert','update','delete'] loop
    execute format('drop policy if exists vpp_dkct_%1$s on vpp_dang_ky_ct', op);
  end loop;
end $$;

create policy vpp_dkct_insert on vpp_dang_ky_ct for insert to authenticated
  with check (exists (select 1 from vpp_dang_ky d where d.id = dang_ky_id
              and (la_tchc() or (d.khoa_phong_id = khoa_toi() and d.trang_thai in ('nhap','tra_lai')))));
create policy vpp_dkct_update on vpp_dang_ky_ct for update to authenticated
  using (exists (select 1 from vpp_dang_ky d where d.id = dang_ky_id
         and (la_tchc() or (d.khoa_phong_id = khoa_toi() and d.trang_thai in ('nhap','tra_lai')))))
  with check (true);
create policy vpp_dkct_delete on vpp_dang_ky_ct for delete to authenticated
  using (exists (select 1 from vpp_dang_ky d where d.id = dang_ky_id
         and (la_tchc() or (d.khoa_phong_id = khoa_toi() and d.trang_thai in ('nhap','tra_lai')))));
revoke all on vpp_dang_ky_ct from anon;

-- Cấp phát: khoa xem của mình, TCHC ghi
drop policy if exists vpp_cp_xem on vpp_cap_phat;
create policy vpp_cp_xem on vpp_cap_phat for select to authenticated
  using (khoa_phong_id = khoa_toi() or la_tchc() or xem_tai_chinh());
drop policy if exists vpp_cp_them on vpp_cap_phat;
create policy vpp_cp_them on vpp_cap_phat for insert to authenticated with check (la_tchc());
drop policy if exists vpp_cp_sua on vpp_cap_phat;
create policy vpp_cp_sua on vpp_cap_phat for update to authenticated using (la_tchc()) with check (la_tchc());
drop policy if exists vpp_cp_xoa on vpp_cap_phat;
create policy vpp_cp_xoa on vpp_cap_phat for delete to authenticated using (la_tchc());
revoke all on vpp_cap_phat from anon;


-- =====================================================================
-- Cảnh báo vượt định mức (v121). Xem docs/NGHIEP_VU.md.
-- MỖI NHÓM MỘT ĐỊNH MỨC RIÊNG, BÁO RIÊNG (anh Linh chốt 06/12:
-- "ko gom cả 3 nhóm, tui chia định mức riêng cho mỗi nhóm, nhóm nào vượt báo nhóm đó").
-- vpp_tinh_hinh() trả chi_vpp/hm_vpp, chi_dchc/hm_dchc, chi_bm/hm_bm —
-- không có con số vượt gộp, vì gộp lại thì nhóm vượt bị nhóm dư che mất.
-- Trigger vpp_bao_vuot: khoa bấm Gửi mà vượt thì đẩy thông báo cho
-- trưởng phòng TCHC, Thảo (nhap_tc) và quản trị. Mỗi đơn nhiều nhất một lần.
-- Bản đầy đủ của hai hàm này nằm trong migration vpp_canh_bao_vuot_dinh_muc.
-- =====================================================================


-- =====================================================================
-- v123 — hai lỗ hổng anh Linh bắt được khi test 06/12
-- 1) Định mức lưu theo NĂM. Kỳ đầu là 01/2027 mà chỉ nạp định mức 2026
--    nên không có dòng nào khớp → cảnh báo vượt IM LẶNG không chạy.
--    Vá: chép định mức sang 2027; vpp_mo_ky() từ nay tự chép khi sang năm mới;
--    kiểm thử V5 đổi sang "mọi kỳ đang chạy đều có đủ định mức".
-- 2) Định mức bằng 0 bị coi là "chưa đặt" nên đơn 3,63 tỷ tiền biểu mẫu
--    của PHÒNG TCHC (định mức BM = 0) không báo gì.
--    Quy ước đúng: NULL = chưa đặt; 0 = KHÔNG được đăng ký nhóm này, chi một
--    đồng cũng là vượt. vpp_tinh_hinh() bỏ coalesce ở cột hm_*; kiểm thử V8 canh.
-- Thêm V7 canh trigger vpp_bao_vuot còn bật.
-- =====================================================================


-- =====================================================================
-- v125 — lỡ gửi nhầm thì sửa thế nào
-- vpp_thu_hoi(p_don): khoa tự chuyển đơn da_gui -> nhap khi PHÒNG CHƯA DUYỆT
-- và kỳ còn mở. Không nới RLS (policy vpp_dk_sua vẫn chỉ cho sửa ở nhap/tra_lai),
-- đi qua hàm này để chỉ mở đúng một đường chuyển. Đã duyệt rồi thì phải nhờ
-- phòng trả lại; kỳ đã khoá thì báo phòng. Kiểm thử V9 canh.
-- =====================================================================

-- ===========================================================================
-- v129 — Phân quyền (xem docs/NGHIEP_VU.md). Để ở đây cho cùng chỗ với các chốt chặn khác.
--
-- Luôn phải còn ít nhất một quản trị đang hoạt động. Không có chốt này thì một cú
-- bấm nhầm là không ai vào được phần phân quyền nữa, phải nhờ người ngoài gõ SQL.
-- create or replace function chan_mat_quan_tri() ... (migration chan_mat_quan_tri)
-- create constraint trigger tr_chan_mat_quan_tri after update or delete on nguoi_dung
--   deferrable initially deferred for each row execute function chan_mat_quan_tri();
--
-- kiem_thu_pq(): P1 còn quản trị · P2 chốt chặn còn bật · P3 quản trị sửa được hồ sơ
--                P4 người đang hoạt động đều có tài khoản đăng nhập
-- Đã nối vào kiem_thu_va_bao() chạy 03:30 mỗi đêm.

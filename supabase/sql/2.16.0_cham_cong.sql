-- 2.16.0: Phân hệ Chấm công cho các khoa phòng.
-- Căn cứ: QĐ 62/QĐ-BVĐK ngày 14/07/2026 (quy định chấm công), thông báo ký hiệu chấm công từ 01/10/2026,
-- QĐ 440/QĐ-CSDT ngày 04/10/2023 (xét ABC, dùng tạm tới khi có QĐ 813/QĐ-CSDT: điểm, ngưỡng hạng để ở danh mục).
-- Anh Linh chốt 22–23/12/2026:
--   * Chỉ chọn ký hiệu chuẩn (T, I, X, B, B1/2, H, XNV/XT tự ghép, P, Ô, TS, PT, BX, TC, TP) + KL, R, L. Ký hiệu là danh mục.
--   * Công tự nhảy theo lịch trực và đơn nghỉ đã duyệt; điều dưỡng trưởng chấm, cuối tháng rà soát; trưởng khoa xác nhận.
--   * T7 = 2 công, CN = 1, lễ = 3 (ca trực); bù có công hay không theo nhóm (ĐD Cấp cứu, hộ sinh Sản 12/24 bù không công);
--     tài xế trực chính T7/CN 2 công; trực phụ tài xế ngày thường 1 công khi lăn bánh. 0B = công 8 giờ.
--   * Cột tổng: số công, 24/24, 12/24, NV (trực ngoại viện), P. App đếm, không tính phụ cấp.
--   * XT trực siêu âm (bs Hoàng, bs Thủy) = 1 công + 1 phiên NV; XT, BT của KT Ngoại (bó bột) = 1 phiên NV.
--   * BS hợp đồng: phòng TCKT đánh dấu "Chấm theo giờ", tiền = số giờ × 60.000.
--   * Làm thêm giờ nhân viên cơ hữu: số công = số giờ × 150% (thường) / 200% (cuối tuần) / 300% (lễ, tết) ÷ 8.
--   * T7, CN app tự biết; ngày lễ phòng TCHC nhập.
--   * TCKT xem toàn viện, xuất Excel. Linh, Thảo chỉ thấy phòng mình.
--   * ABC tháng: trưởng khoa chấm chấp hành (20), chuyên môn (50); app tính chuyên cần (30), xếp hạng;
--     khoa có lịch trực theo ngưỡng 6–7 ngày/tuần, khoa hành chính theo ngưỡng 5 ngày.
-- Phân hệ riêng: không thêm cột vào nguoi_dung. Mọi giá trị công, hệ số, ngưỡng nằm ở danh mục, đổi không cần sửa mã.
-- Bảng chỉ đọc, ghi qua hàm (security definer vì bảng khóa hết quyền trực tiếp; mỗi hàm tự kiểm quyền).
--
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.16.0_cham_cong.sql (sau 2.15.1). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.bang_cong') is not null then raise exception 'Đã có bảng bang_cong: tệp này đã chạy rồi'; end if;
  if to_regclass('public.sao_luu_ham_2151') is null then raise exception 'Chưa chạy 2.15.1. Dừng lại'; end if;
  if to_regprocedure('public.la_truong_bo_phan(uuid,uuid)') is null or to_regclass('public.don_nghi') is null then
    raise exception 'Thiếu đơn nghỉ (2.14.0) hoặc trưởng bộ phận (2.13.0). Dừng lại'; end if;
  if (select count(*) from public.vi_tri_truc where ma in ('lanh_dao','truc_vien','kt_ngoai','sieu_am','dd_cap_cuu','noi','nhi','ngoai','san','xn','tai_xe','it')) <> 12 then
    raise exception 'Danh sách vị trí trực khác bản đã đối chiếu (thiếu vị trí). Dừng lại'; end if;
end $k$;

-- ===== Phần 1: danh mục =====
create table public.dm_ky_hieu_cong (
  ma text primary key check (length(ma) between 1 and 6),
  ten text not null,
  loai text not null check (loai in ('lam', 'truc', 'bu', 'nghi')),
  cong_thuong numeric(3,1) not null default 0 check (cong_thuong between 0 and 5),
  cong_t7 numeric(3,1) not null default 0 check (cong_t7 between 0 and 5),
  cong_cn numeric(3,1) not null default 0 check (cong_cn between 0 and 5),
  cong_le numeric(3,1) not null default 0 check (cong_le between 0 and 5),
  cong_lan_banh numeric(3,1) not null default 0 check (cong_lan_banh between 0 and 5),
  la_phep_nam boolean not null default false,
  tru_chuyen_can numeric(3,1) not null default 0 check (tru_chuyen_can between 0 and 30),
  tinh_vang boolean not null default false,
  thu_tu smallint not null default 0,
  hoat_dong boolean not null default true
);
comment on table public.dm_ky_hieu_cong is 'Ký hiệu chấm công (thông báo ký hiệu từ 01/10/2026) và số công của 1 ngày theo loại ngày. Không đổi mã, muốn thôi thì ẩn';
comment on column public.dm_ky_hieu_cong.cong_lan_banh is 'Công cộng thêm khi xe lăn bánh (trực phụ tài xế), ngày thường và ngày lễ';
comment on column public.dm_ky_hieu_cong.tru_chuyen_can is 'Điểm chuyên cần trừ cho mỗi ngày mang ký hiệu này (QĐ 440)';
comment on column public.dm_ky_hieu_cong.tinh_vang is 'Ngày vắng tính vào ngưỡng không xếp loại ABC (nghỉ chế độ, không lương)';
insert into public.dm_ky_hieu_cong(ma, ten, loai, cong_thuong, cong_t7, cong_cn, cong_le, cong_lan_banh, la_phep_nam, tru_chuyen_can, tinh_vang, thu_tu) values
  ('X',    'Làm việc ban ngày',              'lam',  1, 1, 1, 1, 0, false, 0, false, 10),
  ('T',    'Trực',                           'truc', 1, 2, 1, 3, 0, false, 0, false, 20),
  ('I',    'Trực viện kiêm lãnh đạo',        'truc', 1, 2, 1, 3, 0, false, 0, false, 30),
  ('TC',   'Trực chính (tài xế)',            'truc', 1, 2, 2, 3, 0, false, 0, false, 40),
  ('TP',   'Trực phụ (tài xế)',              'truc', 0, 1, 1, 1, 1, false, 0, false, 50),
  ('B',    'Nghỉ bù',                        'bu',   1, 0, 0, 0, 0, false, 0, false, 60),
  ('B1/2', 'Bù buổi chiều, làm buổi sáng',   'bu',   1, 0, 0, 0, 0, false, 0, false, 70),
  ('BX',   'Bù nhưng làm lại',               'lam',  1, 1, 1, 1, 0, false, 0, false, 80),
  ('H',    'Đi học',                         'lam',  1, 0, 0, 0, 0, false, 0, false, 90),
  ('P',    'Nghỉ phép năm',                  'nghi', 0, 0, 0, 0, 0, true,  0, false, 100),
  ('Ô',    'Nghỉ ốm (có giấy)',              'nghi', 0, 0, 0, 0, 0, false, 1, true,  110),
  ('TS',   'Nghỉ thai sản',                  'nghi', 0, 0, 0, 0, 0, false, 1, true,  120),
  ('PT',   'Nghỉ việc riêng có tang',        'nghi', 0, 0, 0, 0, 0, false, 0, false, 130),
  ('R',    'Nghỉ việc riêng hưởng lương',    'nghi', 0, 0, 0, 0, 0, false, 0, false, 140),
  ('KL',   'Nghỉ không lương',               'nghi', 0, 0, 0, 0, 0, false, 1, true,  150),
  ('L',    'Nghỉ lễ',                        'nghi', 0, 0, 0, 0, 0, false, 0, false, 160);

-- Nhóm chấm công của từng người: số ngày làm/tuần (ngưỡng ABC) và quy tắc riêng của nhóm.
create table public.dm_nhom_cong (
  ma text primary key check (ma ~ '^[a-z][a-z0-9_]{1,39}$'),
  ten text not null,
  so_ngay_tuan smallint not null check (so_ngay_tuan in (5, 7)),
  thu_tu smallint not null default 0
);
comment on table public.dm_nhom_cong is 'Nhóm chấm công (QĐ 62): khoa hành chính 5 ngày/tuần, khoa có lịch trực 6–7 ngày/tuần (ngưỡng ABC theo 7)';
insert into public.dm_nhom_cong(ma, ten, so_ngay_tuan, thu_tu) values
  ('hanh_chinh', 'Hành chính (5 ngày/tuần)', 5, 10),
  ('truc_24', 'Trực 24/24 (ngày bù hưởng công)', 7, 20),
  ('truc_12', 'Trực 12/24 (ngày bù không hưởng công)', 7, 30),
  ('tai_xe', 'Tài xế', 7, 40);

create table public.dm_nhom_cong_ky_hieu (
  nhom_cong_ma text not null references public.dm_nhom_cong(ma) on update cascade,
  ky_hieu_ma text not null references public.dm_ky_hieu_cong(ma),
  cong_thuong numeric(3,1) not null check (cong_thuong between 0 and 5),
  cong_t7 numeric(3,1) not null check (cong_t7 between 0 and 5),
  cong_cn numeric(3,1) not null check (cong_cn between 0 and 5),
  cong_le numeric(3,1) not null check (cong_le between 0 and 5),
  primary key (nhom_cong_ma, ky_hieu_ma)
);
comment on table public.dm_nhom_cong_ky_hieu is 'Số công riêng của một nhóm cho một ký hiệu, thay cho số chung ở dm_ky_hieu_cong';
create index dm_nhom_cong_ky_hieu_ky_hieu_ma_idx on public.dm_nhom_cong_ky_hieu(ky_hieu_ma);
insert into public.dm_nhom_cong_ky_hieu values
  ('truc_12', 'B', 0, 0, 0, 0), ('truc_12', 'B1/2', 0.5, 0, 0, 0),
  ('tai_xe', 'B', 0, 0, 0, 0), ('tai_xe', 'B1/2', 0.5, 0, 0, 0);

-- Ca trực trên lịch → ký hiệu, loại phiên, có ngày bù hôm sau. thu_tu trống = mọi ô của vị trí.
create table public.dm_ca_cong (
  id bigint generated always as identity primary key,
  vi_tri_id smallint not null references public.vi_tri_truc(id),
  thu_tu smallint,
  ky_hieu_ma text references public.dm_ky_hieu_cong(ma),
  phien text check (phien in ('24', '12', 'nv')),
  co_bu boolean not null default false,
  cong_rieng_t7 numeric(3,1) check (cong_rieng_t7 between 0 and 5),
  cong_rieng_cn numeric(3,1) check (cong_rieng_cn between 0 and 5),
  check (ky_hieu_ma is not null or phien is not null)
);
comment on table public.dm_ca_cong is 'Ca trực trên lịch đổi thành ô chấm công: ký hiệu (trống = trực ngoại viện, ngày làm việc ghi X), phiên 24/24, 12/24, NV, ngày bù hôm sau';
create unique index dm_ca_cong_vi_tri_uq on public.dm_ca_cong(vi_tri_id, coalesce(thu_tu, -1));
create index dm_ca_cong_ky_hieu_ma_idx on public.dm_ca_cong(ky_hieu_ma);   -- 2.16.0b: kiem_thu A7 (khóa ngoại có index)
insert into public.dm_ca_cong(vi_tri_id, thu_tu, ky_hieu_ma, phien, co_bu, cong_rieng_t7, cong_rieng_cn)
select v.id, m.thu_tu, m.kh, m.phien, m.bu, m.t7, m.cn from (values
  ('lanh_dao', null::smallint, 'I', '24', true, null::numeric, null::numeric),
  ('truc_vien', null, 'T', '24', true, null, null),
  ('kt_ngoai', null, null, 'nv', false, null, null),
  ('sieu_am', 0, null, 'nv', false, null, null),
  ('sieu_am', 1, 'T', '24', true, null, null),
  ('dd_cap_cuu', null, 'T', '12', true, null, null),
  ('noi', null, 'T', '24', true, null, null),
  ('nhi', null, 'T', '24', true, null, null),
  ('ngoai', null, 'T', '24', true, null, null),
  ('san', null, 'T', '12', true, null, null),
  ('xn', null, 'T', '24', true, null, null),
  ('tai_xe', 0, 'TC', '24', true, null, null),
  ('tai_xe', 1, 'TP', 'nv', false, null, null),
  ('it', null, null, 'nv', false, null, null),
  ('giat_do', null, 'X', null, false, null, null),
  ('tiem_ngua', null, 'X', null, false, 1, null),
  ('vien_phi', null, 'X', null, false, 1, 0.5)) m(ma, thu_tu, kh, phien, bu, t7, cn)
join public.vi_tri_truc v on v.ma = m.ma;

-- Loại nghỉ của đơn nghỉ → ký hiệu.
create table public.dm_loai_nghi_ky_hieu (
  loai_nghi_ma text primary key references public.dm_loai_nghi(ma) on update cascade,
  ky_hieu_ma text not null references public.dm_ky_hieu_cong(ma)
);
create index dm_loai_nghi_ky_hieu_ky_hieu_ma_idx on public.dm_loai_nghi_ky_hieu(ky_hieu_ma);
insert into public.dm_loai_nghi_ky_hieu
select l.ma, m.kh from (values ('phep_nam', 'P'), ('om', 'Ô'), ('viec_rieng', 'R'), ('khong_luong', 'KL')) m(ma, kh)
join public.dm_loai_nghi l on l.ma = m.ma;

create table public.dm_ngay_le (
  ngay date primary key,
  ten text not null check (length(trim(ten)) between 1 and 80),
  nguoi_nhap uuid references public.nguoi_dung(id),
  tao_luc timestamptz not null default now()
);
comment on table public.dm_ngay_le is 'Ngày lễ, tết, nghỉ bù lễ (phòng TCHC nhập). T7, CN app tự tính';
create index dm_ngay_le_nguoi_nhap_idx on public.dm_ngay_le(nguoi_nhap);

create table public.dm_hang_abc (
  so_ngay_tuan smallint not null check (so_ngay_tuan in (5, 7)),
  hang text not null check (length(hang) between 1 and 6),
  diem_tu numeric(4,1) not null check (diem_tu between 0 and 100),
  thu_tu smallint not null default 0,
  primary key (so_ngay_tuan, hang)
);
comment on table public.dm_hang_abc is 'Ngưỡng xếp hạng ABC tháng (QĐ 440; đổi theo QĐ 813 khi có)';
insert into public.dm_hang_abc values
  (5, 'A', 89, 1), (5, 'B', 85, 2), (5, 'C', 80, 3), (5, 'KK', 75, 4),
  (7, 'A', 93, 1), (7, 'B', 89, 2), (7, 'C', 85, 3), (7, 'KK', 81, 4);

create table public.dm_tham_so_cong (
  ma text primary key check (ma ~ '^[a-z][a-z0-9_]{1,39}$'),
  ten text not null,
  gia_tri numeric(12,2) not null check (gia_tri >= 0),
  thu_tu smallint not null default 0
);
insert into public.dm_tham_so_cong values
  ('gio_mot_cong', 'Số giờ một công', 8, 10),
  ('he_so_lam_them_thuong', 'Hệ số làm thêm ngày thường', 1.5, 20),
  ('he_so_lam_them_cuoi_tuan', 'Hệ số làm thêm ngày cuối tuần', 2, 30),
  ('he_so_lam_them_le', 'Hệ số làm thêm ngày lễ, tết', 3, 40),
  ('don_gia_gio_hop_dong', 'Đơn giá một giờ bác sĩ hợp đồng (đồng)', 60000, 50),
  ('diem_chap_hanh', 'Điểm chấp hành tối đa', 20, 60),
  ('diem_chuyen_mon', 'Điểm chuyên môn tối đa', 50, 70),
  ('diem_chuyen_can', 'Điểm chuyên cần tối đa', 30, 80),
  ('ngay_vang_khong_xep_loai', 'Số ngày vắng chế độ, không lương thì không xếp loại', 14, 90);

-- ===== Phần 2: dữ liệu chấm công =====
-- Hồ sơ chấm công từng người (phòng TCKT sửa). Không có dòng thì dùng nhóm mặc định theo khoa, nghề.
create table public.cham_cong_nguoi (
  nguoi_id uuid primary key references public.nguoi_dung(id),
  nhom_cong_ma text not null references public.dm_nhom_cong(ma) on update cascade,
  cham_theo_gio boolean not null default false,
  sua_luc timestamptz not null default now(),
  nguoi_sua uuid references public.nguoi_dung(id)
);
comment on table public.cham_cong_nguoi is 'Nhóm chấm công và dấu chấm theo giờ (bác sĩ hợp đồng) của từng người';
create index cham_cong_nguoi_nhom_cong_ma_idx on public.cham_cong_nguoi(nhom_cong_ma);
create index cham_cong_nguoi_nguoi_sua_idx on public.cham_cong_nguoi(nguoi_sua);

create table public.bang_cong (
  id uuid primary key default gen_random_uuid(),
  khoa_phong_id uuid not null references public.khoa_phong(id),
  thang date not null check (extract(day from thang) = 1),
  trang_thai text not null default 'dang_cham' check (trang_thai in ('dang_cham', 'da_xac_nhan')),
  nguoi_xac_nhan uuid references public.nguoi_dung(id),
  xac_nhan_luc timestamptz,
  tao_luc timestamptz not null default now(),
  unique (khoa_phong_id, thang)
);
comment on table public.bang_cong is 'Bảng chấm công tháng của một khoa/phòng. Đã xác nhận thì khóa, không tự tính lại';
create index bang_cong_thang_idx on public.bang_cong(thang);
create index bang_cong_nguoi_xac_nhan_idx on public.bang_cong(nguoi_xac_nhan);

create table public.bang_cong_o (
  bang_cong_id uuid not null references public.bang_cong(id) on delete cascade,
  nguoi_id uuid not null references public.nguoi_dung(id),
  ngay date not null,
  ky_hieu_ma text references public.dm_ky_hieu_cong(ma),
  phien text check (phien in ('24', '12', 'nv')),
  so_gio numeric(4,1) check (so_gio > 0 and so_gio <= 24),
  cong_rieng numeric(3,1) check (cong_rieng between 0 and 5),
  co_lan_banh boolean not null default false,
  nguon text not null default 'tu_dong' check (nguon in ('tu_dong', 'tay')),
  sua_luc timestamptz not null default now(),
  nguoi_sua uuid references public.nguoi_dung(id),
  primary key (bang_cong_id, nguoi_id, ngay),
  -- ô tay được để trống hẳn (người chấm xóa có chủ ý, không tự điền lại)
  constraint bang_cong_o_co_gia_tri check (nguon = 'tay' or ky_hieu_ma is not null or phien is not null or so_gio is not null)
);
comment on table public.bang_cong_o is 'Ô chấm công một người một ngày. tu_dong: lấy từ lịch trực, đơn nghỉ (tính lại khi mở bảng); tay: người chấm sửa';
create index bang_cong_o_nguoi_ngay_idx on public.bang_cong_o(nguoi_id, ngay);
create index bang_cong_o_ky_hieu_ma_idx on public.bang_cong_o(ky_hieu_ma);
create index bang_cong_o_nguoi_sua_idx on public.bang_cong_o(nguoi_sua);

create table public.bang_cong_lam_them (
  bang_cong_id uuid not null references public.bang_cong(id) on delete cascade,
  nguoi_id uuid not null references public.nguoi_dung(id),
  ngay date not null,
  so_gio numeric(4,1) not null check (so_gio > 0 and so_gio <= 24),
  sua_luc timestamptz not null default now(),
  nguoi_sua uuid references public.nguoi_dung(id),
  primary key (bang_cong_id, nguoi_id, ngay)
);
create index bang_cong_lam_them_nguoi_id_idx on public.bang_cong_lam_them(nguoi_id);
create index bang_cong_lam_them_nguoi_sua_idx on public.bang_cong_lam_them(nguoi_sua);

create table public.bang_cong_abc (
  bang_cong_id uuid not null references public.bang_cong(id) on delete cascade,
  nguoi_id uuid not null references public.nguoi_dung(id),
  diem_chap_hanh numeric(4,1) check (diem_chap_hanh between 0 and 100),
  diem_chuyen_mon numeric(4,1) check (diem_chuyen_mon between 0 and 100),
  ghi_chu text check (ghi_chu is null or length(ghi_chu) <= 200),
  sua_luc timestamptz not null default now(),
  nguoi_sua uuid references public.nguoi_dung(id),
  primary key (bang_cong_id, nguoi_id)
);
comment on table public.bang_cong_abc is 'Điểm chấp hành, chuyên môn do trưởng khoa chấm; chuyên cần và hạng app tính từ bảng công';
create index bang_cong_abc_nguoi_id_idx on public.bang_cong_abc(nguoi_id);
create index bang_cong_abc_nguoi_sua_idx on public.bang_cong_abc(nguoi_sua);

-- Không ai đọc/ghi thẳng: chỉ qua hàm bên dưới.
do $r$
declare v_t text;
begin
  foreach v_t in array array['dm_ky_hieu_cong','dm_nhom_cong','dm_nhom_cong_ky_hieu','dm_ca_cong','dm_loai_nghi_ky_hieu','dm_ngay_le',
                             'dm_hang_abc','dm_tham_so_cong','cham_cong_nguoi','bang_cong','bang_cong_o','bang_cong_lam_them','bang_cong_abc'] loop
    execute format('alter table public.%I enable row level security', v_t);
    execute format('revoke all on public.%I from public, anon, authenticated', v_t);
  end loop;
end $r$;

-- ===== Phần 3: quyền =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
select m.ma, m.ten, m.mo_ta, m.theo_khoa, (select coalesce(max(thu_tu), 0) from public.dm_quyen where phan_he_ma = 'qlhc') + m.n
  from (values
  (1, 'cham_cong', 'Chấm công', 'Chấm công hằng ngày, làm thêm giờ cho người trong khoa/phòng', true),
  (2, 'xac_nhan_cong', 'Xác nhận bảng công', 'Xác nhận bảng chấm công tháng, chấm điểm ABC của khoa/phòng', true),
  (3, 'cham_cong_toan_vien', 'Chấm công toàn viện', 'Xem, xuất bảng chấm công mọi khoa/phòng; nhóm chấm công, chấm theo giờ; danh mục chấm công', false),
  (4, 'ngay_le_cong', 'Ngày lễ', 'Nhập ngày lễ, tết, nghỉ bù lễ cho chấm công', false)) m(n, ma, ten, mo_ta, theo_khoa);
insert into public.chuc_danh_quyen(chuc_danh_ma, quyen_ma)
select c, 'cham_cong' from unnest(array['dieu_duong_truong_khoa', 'truong_phong', 'phu_trach_phong']) c
 where exists (select 1 from public.dm_chuc_danh d where d.ma = c)
union all
select c, 'xac_nhan_cong' from unnest(array['truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong']) c
 where exists (select 1 from public.dm_chuc_danh d where d.ma = c)
on conflict do nothing;

-- Phòng TCKT (trưởng, phụ trách phòng): chấm công toàn viện. Phòng TCHC (trưởng, phụ trách phòng): ngày lễ.
do $c$
declare r record;
begin
  for r in select n.id, n.ho_ten, k.ten khoa, q from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
             cross join lateral (select case k.ten when 'PHÒNG TCKT' then 'cham_cong_toan_vien' when 'PHÒNG TCHC' then 'ngay_le_cong' end q) x
            where n.hoat_dong and n.chuc_danh_ma in ('truong_phong', 'phu_trach_phong') and x.q is not null loop
    insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
    values (r.id, r.q, true, '2.16.0: ' || case r.q when 'cham_cong_toan_vien' then 'phòng TCKT xem, xuất bảng công toàn viện' else 'phòng TCHC nhập ngày lễ' end);
    raise notice 'Cấp % cho % (%)', r.q, r.ho_ten, r.khoa;
  end loop;
end $c$;

-- ===== Phần 4: hàm =====
-- Nhóm mặc định khi người chưa có hồ sơ chấm công (QĐ 62): lái xe → tài xế; khoa hành chính → hành chính;
-- ĐD HSCC, hộ sinh Sản → trực 12/24; còn lại khoa có trực → trực 24/24.
create or replace function public.nhom_cong_mac_dinh(p_nguoi uuid)
returns text language sql stable security definer set search_path to 'public' as $f$
  select case
    when n.nghe_nghiep_ma = 'lai_xe' then 'tai_xe'
    when k.ten in ('KHOA HSCC') and n.nghe_nghiep_ma = 'dieu_duong' then 'truc_12'
    when k.ten in ('KHOA SẢN') and n.nghe_nghiep_ma = 'ho_sinh' then 'truc_12'
    when k.ten in ('KHOA NỘI', 'KHOA NGOẠI', 'KHOA NHI', 'KHOA SẢN', 'KHOA HSCC', 'KHOA CĐHA') then 'truc_24'
    else 'hanh_chinh' end
  from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.id = p_nguoi
$f$;

-- Quyền của người đang đăng nhập trên bảng công một khoa.
create or replace function public.quyen_bang_cong(p_khoa uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object(
    -- quyền theo khoa: chức danh chỉ trong khoa của mình, quyền cấp riêng theo khoa đã ghi (co_quyen_cua)
    'cham', p_khoa is not null and co_quyen('cham_cong', p_khoa),
    'xac_nhan', p_khoa is not null and co_quyen('xac_nhan_cong', p_khoa),
    'toan_vien', co_quyen('cham_cong_toan_vien'),
    'ngay_le', co_quyen('ngay_le_cong'))
$f$;

-- Tính lại các ô tự động của một bảng (không đụng ô người chấm đã sửa). Bảng đã xác nhận thì không tính.
create or replace function public.tinh_bang_cong(p_bang uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_den date;
begin
  select * into v_b from bang_cong where id = p_bang;
  if not found or v_b.trang_thai <> 'dang_cham' then return; end if;
  v_den := (v_b.thang + interval '1 month - 1 day')::date;
  delete from bang_cong_o where bang_cong_id = p_bang and nguon = 'tu_dong';
  insert into bang_cong_o(bang_cong_id, nguoi_id, ngay, ky_hieu_ma, phien, cong_rieng, nguon)
  with v_ngay as (
    select d::date ngay, extract(isodow from d)::int thu,
           extract(isodow from d) <= 5 and not exists (select 1 from dm_ngay_le l where l.ngay = d::date) lam
      from generate_series(v_b.thang, v_den, interval '1 day') d),
  v_tv as (
    select n.id, coalesce(c.cham_theo_gio, false) theo_gio from nguoi_dung n left join cham_cong_nguoi c on c.nguoi_id = n.id
     where n.hoat_dong and n.khoa_phong_id = v_b.khoa_phong_id
    union
    select distinct o.nguoi_id, coalesce(c.cham_theo_gio, false) from bang_cong_o o left join cham_cong_nguoi c on c.nguoi_id = o.nguoi_id
     where o.bang_cong_id = p_bang),
  v_ca as (
    select l.nguoi_id, l.ngay, q.ky_hieu_ma, q.phien, q.co_bu,
           case extract(isodow from l.ngay) when 6 then q.cong_rieng_t7 when 7 then q.cong_rieng_cn end cong_rieng,
           case q.ky_hieu_ma when 'I' then 1 when 'T' then 2 when 'TC' then 3 when 'TP' then 4 when 'X' then 6 else 5 end uu_tien
      from lich_truc l
      join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
     where l.ngay between v_b.thang - 1 and v_den
       and l.nguoi_id in (select id from v_tv)),
  v_ca_ngay as (
    select nguoi_id, ngay,
           (array_agg(ky_hieu_ma order by uu_tien) filter (where ky_hieu_ma is not null))[1] ky_hieu_ma,
           (array_agg(phien order by case phien when '24' then 1 when '12' then 2 else 3 end) filter (where phien is not null))[1] phien,
           bool_or(co_bu) co_bu, max(cong_rieng) cong_rieng
      from v_ca group by nguoi_id, ngay),
  v_nghi as (
    select distinct on (d.nguoi_nghi, g.ngay) d.nguoi_nghi nguoi_id, g.ngay, m.ky_hieu_ma
      from don_nghi d join dm_loai_nghi_ky_hieu m on m.loai_nghi_ma = d.loai_nghi_ma
      join v_ngay g on g.ngay between d.tu_ngay and d.den_ngay
     where d.trang_thai = 'da_duyet' and d.nguoi_nghi in (select id from v_tv)
     order by d.nguoi_nghi, g.ngay, d.tao_luc desc),
  v_o as (
    select t.id nguoi_id, g.ngay,
      case when n.ky_hieu_ma is not null then n.ky_hieu_ma
           when c.ky_hieu_ma is not null then c.ky_hieu_ma
           when g.lam and coalesce(h.co_bu, false) then 'B'
           when g.lam and not t.theo_gio then 'X' end ky_hieu_ma,
      case when n.ky_hieu_ma is null then c.phien end phien,
      case when n.ky_hieu_ma is null and c.ky_hieu_ma is not null then c.cong_rieng end cong_rieng
      from v_tv t cross join v_ngay g
      left join v_nghi n on n.nguoi_id = t.id and n.ngay = g.ngay
      left join v_ca_ngay c on c.nguoi_id = t.id and c.ngay = g.ngay
      left join v_ca_ngay h on h.nguoi_id = t.id and h.ngay = g.ngay - 1)
  select p_bang, o.nguoi_id, o.ngay, o.ky_hieu_ma, o.phien, o.cong_rieng, 'tu_dong' from v_o o
   where (o.ky_hieu_ma is not null or o.phien is not null)
     and not exists (select 1 from bang_cong_o x where x.bang_cong_id = p_bang and x.nguoi_id = o.nguoi_id and x.ngay = o.ngay);
end $f$;

-- Danh mục chấm công gửi kèm khi mở bảng.
create or replace function public.dm_cham_cong()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object(
    'ky_hieu', (select jsonb_agg(to_jsonb(k) order by k.thu_tu) from dm_ky_hieu_cong k),
    'nhom', (select jsonb_agg(to_jsonb(n) order by n.thu_tu) from dm_nhom_cong n),
    'nhom_ky_hieu', coalesce((select jsonb_agg(to_jsonb(x)) from dm_nhom_cong_ky_hieu x), '[]'::jsonb),
    'hang', (select jsonb_agg(to_jsonb(h) order by h.so_ngay_tuan, h.thu_tu) from dm_hang_abc h),
    'tham_so', (select jsonb_object_agg(t.ma, t.gia_tri) from dm_tham_so_cong t),
    'tham_so_ds', (select jsonb_agg(to_jsonb(t) order by t.thu_tu) from dm_tham_so_cong t))
$f$;

-- Danh sách khoa/phòng người đang đăng nhập mở được, kèm trạng thái bảng tháng.
create or replace function public.bang_cong_ds(p_thang date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_toi nguoi_dung%rowtype; v_tv boolean;
begin
  select * into v_toi from nd_hien_tai();
  if v_toi.id is null then raise exception 'Chưa đăng nhập'; end if;
  v_tv := co_quyen('cham_cong_toan_vien');
  return jsonb_build_object(
    'thang', date_trunc('month', p_thang)::date,
    'khoa_toi', v_toi.khoa_phong_id,
    'quyen', quyen_bang_cong(v_toi.khoa_phong_id),
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'ten', k.ten,
              'so_nguoi', (select count(*) from nguoi_dung n where n.hoat_dong and n.khoa_phong_id = k.id),
              'trang_thai', b.trang_thai, 'xac_nhan_luc', b.xac_nhan_luc) order by k.ten)
       from khoa_phong k left join bang_cong b on b.khoa_phong_id = k.id and b.thang = date_trunc('month', p_thang)::date
      where k.loai <> 'bgd' and (v_tv or (quyen_bang_cong(k.id) ->> 'cham')::boolean or (quyen_bang_cong(k.id) ->> 'xac_nhan')::boolean)), '[]'::jsonb));
end $f$;

-- Mở bảng công một khoa/tháng: tạo bảng nếu chưa có, tính lại ô tự động, trả đủ dữ liệu vẽ màn.
create or replace function public.bang_cong_mo(p_khoa uuid, p_thang date)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_q jsonb; v_thang date := date_trunc('month', p_thang)::date; v_b bang_cong%rowtype; v_den date;
begin
  if (select id from nd_hien_tai()) is null then raise exception 'Chưa đăng nhập'; end if;
  if p_khoa is null or not exists (select 1 from khoa_phong where id = p_khoa) then raise exception 'Chưa chọn khoa/phòng'; end if;
  if v_thang < date '2026-01-01' or v_thang > (date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') + interval '1 month')::date then
    raise exception 'Tháng ngoài phạm vi chấm công'; end if;
  v_q := quyen_bang_cong(p_khoa);
  if not ((v_q->>'cham')::boolean or (v_q->>'xac_nhan')::boolean or (v_q->>'toan_vien')::boolean) then
    raise exception 'Không có quyền xem bảng công khoa/phòng này'; end if;
  insert into bang_cong(khoa_phong_id, thang) values (p_khoa, v_thang) on conflict (khoa_phong_id, thang) do nothing;
  select * into v_b from bang_cong where khoa_phong_id = p_khoa and thang = v_thang;
  perform tinh_bang_cong(v_b.id);
  v_den := (v_thang + interval '1 month - 1 day')::date;
  return jsonb_build_object(
    'bang', jsonb_build_object('id', v_b.id, 'thang', v_b.thang, 'den', v_den, 'trang_thai', v_b.trang_thai,
              'xac_nhan_luc', v_b.xac_nhan_luc, 'nguoi_xac_nhan', (select ho_ten from nguoi_dung where id = v_b.nguoi_xac_nhan)),
    'khoa', (select jsonb_build_object('id', k.id, 'ten', k.ten, 'loai', k.loai) from khoa_phong k where k.id = p_khoa),
    'quyen', v_q,
    'nguoi', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten,
                'chuc_danh', (select c.ten from dm_chuc_danh c where c.ma = n.chuc_danh_ma),
                'nghe', (select g.ten from dm_nghe_nghiep g where g.ma = n.nghe_nghiep_ma),
                'nhom_cong', coalesce(cc.nhom_cong_ma, nhom_cong_mac_dinh(n.id)), 'cham_theo_gio', coalesce(cc.cham_theo_gio, false),
                'trong_khoa', n.hoat_dong and n.khoa_phong_id = p_khoa)
              order by (n.khoa_phong_id = p_khoa) desc, c2.thu_tu, n.ho_ten)
       from nguoi_dung n left join cham_cong_nguoi cc on cc.nguoi_id = n.id left join dm_chuc_danh c2 on c2.ma = n.chuc_danh_ma
      where (n.hoat_dong and n.khoa_phong_id = p_khoa)
         or exists (select 1 from bang_cong_o o where o.bang_cong_id = v_b.id and o.nguoi_id = n.id)
         or exists (select 1 from bang_cong_lam_them o where o.bang_cong_id = v_b.id and o.nguoi_id = n.id)), '[]'::jsonb),
    'o', coalesce((select jsonb_agg(jsonb_build_object('n', o.nguoi_id, 'd', o.ngay, 'k', o.ky_hieu_ma, 'p', o.phien, 'g', o.so_gio,
                'c', o.cong_rieng, 'l', o.co_lan_banh, 't', o.nguon = 'tay')) from bang_cong_o o where o.bang_cong_id = v_b.id), '[]'::jsonb),
    'lam_them', coalesce((select jsonb_agg(jsonb_build_object('n', o.nguoi_id, 'd', o.ngay, 'g', o.so_gio))
                 from bang_cong_lam_them o where o.bang_cong_id = v_b.id), '[]'::jsonb),
    'abc', coalesce((select jsonb_agg(jsonb_build_object('n', a.nguoi_id, 'ch', a.diem_chap_hanh, 'cm', a.diem_chuyen_mon, 'gc', a.ghi_chu))
            from bang_cong_abc a where a.bang_cong_id = v_b.id), '[]'::jsonb),
    'ngay_le', coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'ten', l.ten) order by l.ngay)
                from dm_ngay_le l where l.ngay between v_thang - 1 and v_den), '[]'::jsonb),
    'dm', dm_cham_cong());
end $f$;

-- Kiểm bảng còn sửa được và người gọi có quyền: p_vai = 'cham' (người chấm hoặc trưởng khoa) | 'xac_nhan'.
create or replace function public.kiem_sua_bang_cong(p_bang uuid, p_vai text)
returns bang_cong language plpgsql stable security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_q jsonb;
begin
  select * into v_b from bang_cong where id = p_bang;
  if not found then raise exception 'Không tìm thấy bảng công'; end if;
  v_q := quyen_bang_cong(v_b.khoa_phong_id);
  if p_vai = 'cham' and not ((v_q->>'cham')::boolean or (v_q->>'xac_nhan')::boolean) then raise exception 'Không có quyền chấm công khoa/phòng này'; end if;
  if p_vai = 'xac_nhan' and not (v_q->>'xac_nhan')::boolean then raise exception 'Chỉ trưởng khoa/phòng xác nhận, chấm điểm ABC'; end if;
  if v_b.trang_thai <> 'dang_cham' then raise exception 'Bảng công đã xác nhận, muốn sửa thì mở lại'; end if;
  return v_b;
end $f$;

-- Ghi nhiều ô: [{nguoi_id, ngay, ky_hieu, phien, so_gio, lan_banh, tu_dong}]. tu_dong = true: bỏ sửa tay, lấy lại theo lịch trực.
create or replace function public.bang_cong_ghi(p_bang uuid, p_o jsonb)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_toi uuid := (select id from nd_hien_tai()); r jsonb; v_kh text; v_p text; v_g numeric; v_d date; v_n uuid; v_tl boolean;
begin
  v_b := kiem_sua_bang_cong(p_bang, 'cham');
  if jsonb_typeof(p_o) <> 'array' or jsonb_array_length(p_o) > 2000 then raise exception 'Dữ liệu ô không hợp lệ'; end if;
  for r in select * from jsonb_array_elements(p_o) loop
    v_n := (r->>'nguoi_id')::uuid; v_d := (r->>'ngay')::date;
    if v_d not between v_b.thang and (v_b.thang + interval '1 month - 1 day')::date then raise exception 'Ngày % không thuộc tháng của bảng', v_d; end if;
    if not exists (select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id)
       and not exists (select 1 from bang_cong_o where bang_cong_id = p_bang and nguoi_id = v_n) then
      raise exception 'Người này không thuộc khoa/phòng của bảng'; end if;
    delete from bang_cong_o where bang_cong_id = p_bang and nguoi_id = v_n and ngay = v_d;
    if coalesce((r->>'tu_dong')::boolean, false) then continue; end if;
    v_kh := nullif(r->>'ky_hieu', ''); v_p := nullif(r->>'phien', ''); v_g := nullif(r->>'so_gio', '')::numeric;
    v_tl := coalesce((r->>'lan_banh')::boolean, false);
    if v_kh is not null and not exists (select 1 from dm_ky_hieu_cong where ma = v_kh and hoat_dong) then raise exception 'Ký hiệu % không có trong danh mục', v_kh; end if;
    if v_p is not null and v_p not in ('24', '12', 'nv') then raise exception 'Phiên trực không hợp lệ'; end if;
    if v_g is not null and (v_g <= 0 or v_g > 24) then raise exception 'Số giờ phải từ 0,5 đến 24'; end if;
    -- Ô trống hẳn vẫn ghi (nguon tay) để không tự điền lại.
    insert into bang_cong_o(bang_cong_id, nguoi_id, ngay, ky_hieu_ma, phien, so_gio, co_lan_banh, nguon, nguoi_sua)
    values (p_bang, v_n, v_d, v_kh, v_p, v_g, v_tl and v_kh = 'TP', 'tay', v_toi);
  end loop;
  perform tinh_bang_cong(p_bang);
end $f$;
-- Làm thêm giờ: [{nguoi_id, ngay, so_gio}] (so_gio trống hoặc 0 = xóa).
create or replace function public.bang_cong_ghi_lam_them(p_bang uuid, p_o jsonb)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_toi uuid := (select id from nd_hien_tai()); r jsonb; v_g numeric; v_d date; v_n uuid;
begin
  v_b := kiem_sua_bang_cong(p_bang, 'cham');
  if jsonb_typeof(p_o) <> 'array' or jsonb_array_length(p_o) > 2000 then raise exception 'Dữ liệu không hợp lệ'; end if;
  for r in select * from jsonb_array_elements(p_o) loop
    v_n := (r->>'nguoi_id')::uuid; v_d := (r->>'ngay')::date; v_g := coalesce(nullif(r->>'so_gio', '')::numeric, 0);
    if v_d not between v_b.thang and (v_b.thang + interval '1 month - 1 day')::date then raise exception 'Ngày % không thuộc tháng của bảng', v_d; end if;
    if not exists (select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id)
       and not exists (select 1 from bang_cong_lam_them where bang_cong_id = p_bang and nguoi_id = v_n) then
      raise exception 'Người này không thuộc khoa/phòng của bảng'; end if;
    if v_g < 0 or v_g > 24 then raise exception 'Số giờ làm thêm phải từ 0 đến 24'; end if;
    delete from bang_cong_lam_them where bang_cong_id = p_bang and nguoi_id = v_n and ngay = v_d;
    if v_g > 0 then
      insert into bang_cong_lam_them(bang_cong_id, nguoi_id, ngay, so_gio, nguoi_sua) values (p_bang, v_n, v_d, round(v_g, 1), v_toi);
    end if;
  end loop;
end $f$;

-- Điểm ABC: [{nguoi_id, chap_hanh, chuyen_mon, ghi_chu}] (trưởng khoa/phòng).
create or replace function public.bang_cong_ghi_abc(p_bang uuid, p_ds jsonb)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_toi uuid := (select id from nd_hien_tai()); r jsonb; v_ch numeric; v_cm numeric; v_n uuid;
  v_max_ch numeric := (select gia_tri from dm_tham_so_cong where ma = 'diem_chap_hanh');
  v_max_cm numeric := (select gia_tri from dm_tham_so_cong where ma = 'diem_chuyen_mon');
begin
  v_b := kiem_sua_bang_cong(p_bang, 'xac_nhan');
  if jsonb_typeof(p_ds) <> 'array' or jsonb_array_length(p_ds) > 500 then raise exception 'Dữ liệu không hợp lệ'; end if;
  for r in select * from jsonb_array_elements(p_ds) loop
    v_n := (r->>'nguoi_id')::uuid; v_ch := nullif(r->>'chap_hanh', '')::numeric; v_cm := nullif(r->>'chuyen_mon', '')::numeric;
    if not exists (select 1 from nguoi_dung where id = v_n and khoa_phong_id = v_b.khoa_phong_id)
       and not exists (select 1 from bang_cong_o where bang_cong_id = p_bang and nguoi_id = v_n) then
      raise exception 'Người này không thuộc khoa/phòng của bảng'; end if;
    if v_ch is not null and (v_ch < 0 or v_ch > v_max_ch) then raise exception 'Điểm chấp hành từ 0 đến %', v_max_ch; end if;
    if v_cm is not null and (v_cm < 0 or v_cm > v_max_cm) then raise exception 'Điểm chuyên môn từ 0 đến %', v_max_cm; end if;
    insert into bang_cong_abc(bang_cong_id, nguoi_id, diem_chap_hanh, diem_chuyen_mon, ghi_chu, nguoi_sua)
    values (p_bang, v_n, v_ch, v_cm, nullif(trim(r->>'ghi_chu'), ''), v_toi)
    on conflict (bang_cong_id, nguoi_id) do update set diem_chap_hanh = excluded.diem_chap_hanh, diem_chuyen_mon = excluded.diem_chuyen_mon,
      ghi_chu = excluded.ghi_chu, sua_luc = now(), nguoi_sua = excluded.nguoi_sua;
  end loop;
end $f$;

-- Trưởng khoa/phòng xác nhận bảng tháng: khóa bảng, báo phòng TCKT.
create or replace function public.bang_cong_xac_nhan(p_bang uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_toi nguoi_dung%rowtype; v_khoa text;
begin
  v_b := kiem_sua_bang_cong(p_bang, 'xac_nhan');
  select * into v_toi from nd_hien_tai();
  perform tinh_bang_cong(p_bang);
  update bang_cong set trang_thai = 'da_xac_nhan', nguoi_xac_nhan = v_toi.id, xac_nhan_luc = now() where id = p_bang;
  select ten into v_khoa from khoa_phong where id = v_b.khoa_phong_id;
  perform gui_tb_noi_bo(array(select n.id from nguoi_dung n where n.hoat_dong and n.id <> v_toi.id and co_quyen_cua(n.id, 'cham_cong_toan_vien')),
    'Bảng chấm công tháng ' || to_char(v_b.thang, 'MM/YYYY') || ': ' || v_khoa,
    v_toi.ho_ten || ' đã xác nhận bảng chấm công tháng ' || to_char(v_b.thang, 'MM/YYYY') || ' của ' || v_khoa || E'.\nXem tại mục Chấm công.');
end $f$;

-- Mở lại bảng đã xác nhận (trưởng khoa/phòng hoặc phòng TCKT).
create or replace function public.bang_cong_mo_lai(p_bang uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_q jsonb;
begin
  select * into v_b from bang_cong where id = p_bang;
  if not found then raise exception 'Không tìm thấy bảng công'; end if;
  v_q := quyen_bang_cong(v_b.khoa_phong_id);
  if not ((v_q->>'xac_nhan')::boolean or (v_q->>'toan_vien')::boolean) then raise exception 'Chỉ trưởng khoa/phòng hoặc phòng TCKT mở lại bảng công'; end if;
  update bang_cong set trang_thai = 'dang_cham', nguoi_xac_nhan = null, xac_nhan_luc = null where id = p_bang;
end $f$;

-- Hồ sơ chấm công một người (phòng TCKT): nhóm, chấm theo giờ.
create or replace function public.cham_cong_nguoi_luu(p_nguoi uuid, p_nhom text, p_theo_gio boolean)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if not co_quyen('cham_cong_toan_vien') then raise exception 'Chỉ phòng TCKT sửa nhóm chấm công, chấm theo giờ'; end if;
  if not exists (select 1 from nguoi_dung where id = p_nguoi) then raise exception 'Không tìm thấy người'; end if;
  if not exists (select 1 from dm_nhom_cong where ma = p_nhom) then raise exception 'Nhóm chấm công không có trong danh mục'; end if;
  insert into cham_cong_nguoi(nguoi_id, nhom_cong_ma, cham_theo_gio, nguoi_sua) values (p_nguoi, p_nhom, coalesce(p_theo_gio, false), (select id from nd_hien_tai()))
  on conflict (nguoi_id) do update set nhom_cong_ma = excluded.nhom_cong_ma, cham_theo_gio = excluded.cham_theo_gio, sua_luc = now(), nguoi_sua = excluded.nguoi_sua;
  -- Bảng tháng đang chấm có người này: tính lại ô tự động.
  perform tinh_bang_cong(b.id) from bang_cong b where b.trang_thai = 'dang_cham'
    and exists (select 1 from bang_cong_o o where o.bang_cong_id = b.id and o.nguoi_id = p_nguoi);
end $f$;

-- Ngày lễ theo năm; thêm/sửa, xóa (phòng TCHC).
create or replace function public.ngay_le_ds(p_nam int)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('quyen', co_quyen('ngay_le_cong'),
    'ds', coalesce((select jsonb_agg(jsonb_build_object('ngay', ngay, 'ten', ten) order by ngay) from dm_ngay_le
                   where extract(year from ngay) = p_nam), '[]'::jsonb))
$f$;
create or replace function public.ngay_le_luu(p_ngay date, p_ten text, p_xoa boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if not co_quyen('ngay_le_cong') then raise exception 'Chỉ phòng TCHC nhập ngày lễ'; end if;
  if p_ngay is null then raise exception 'Chưa chọn ngày'; end if;
  if coalesce(p_xoa, false) then delete from dm_ngay_le where ngay = p_ngay;
  else
    if length(trim(coalesce(p_ten, ''))) = 0 then raise exception 'Chưa nhập tên ngày lễ'; end if;
    insert into dm_ngay_le(ngay, ten, nguoi_nhap) values (p_ngay, trim(p_ten), (select id from nd_hien_tai()))
    on conflict (ngay) do update set ten = excluded.ten, nguoi_nhap = excluded.nguoi_nhap;
  end if;
  perform tinh_bang_cong(b.id) from bang_cong b where b.trang_thai = 'dang_cham'
    and p_ngay between b.thang - 1 and (b.thang + interval '1 month - 1 day')::date;
end $f$;

-- Danh mục số công, ngưỡng hạng, tham số (phòng TCKT): p_loai 'ky_hieu' [{ma, cong_thuong, cong_t7, cong_cn, cong_le, cong_lan_banh, tru_chuyen_can}],
-- 'hang' [{so_ngay_tuan, hang, diem_tu}], 'tham_so' [{ma, gia_tri}]. Chỉ sửa số của dòng đã có.
create or replace function public.dm_cham_cong_luu(p_loai text, p_ds jsonb)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb;
begin
  if not co_quyen('cham_cong_toan_vien') then raise exception 'Chỉ phòng TCKT sửa danh mục chấm công'; end if;
  if jsonb_typeof(p_ds) <> 'array' then raise exception 'Dữ liệu không hợp lệ'; end if;
  for r in select * from jsonb_array_elements(p_ds) loop
    if p_loai = 'ky_hieu' then
      update dm_ky_hieu_cong set cong_thuong = (r->>'cong_thuong')::numeric, cong_t7 = (r->>'cong_t7')::numeric, cong_cn = (r->>'cong_cn')::numeric,
             cong_le = (r->>'cong_le')::numeric, cong_lan_banh = (r->>'cong_lan_banh')::numeric, tru_chuyen_can = (r->>'tru_chuyen_can')::numeric
       where ma = r->>'ma';
    elsif p_loai = 'hang' then
      update dm_hang_abc set diem_tu = (r->>'diem_tu')::numeric where so_ngay_tuan = (r->>'so_ngay_tuan')::smallint and hang = r->>'hang';
    elsif p_loai = 'tham_so' then
      update dm_tham_so_cong set gia_tri = (r->>'gia_tri')::numeric where ma = r->>'ma';
    else raise exception 'Loại danh mục không hợp lệ'; end if;
    if not found then raise exception 'Không có dòng danh mục %', coalesce(r->>'ma', r->>'hang'); end if;
  end loop;
  perform tinh_bang_cong(b.id) from bang_cong b where b.trang_thai = 'dang_cham';
end $f$;

-- Quyền gọi hàm: hàm nội bộ chỉ máy chủ; hàm màn hình cho người đã đăng nhập.
revoke all on function public.tinh_bang_cong(uuid), public.kiem_sua_bang_cong(uuid, text), public.nhom_cong_mac_dinh(uuid) from public, anon, authenticated;
revoke all on function public.quyen_bang_cong(uuid), public.dm_cham_cong(), public.bang_cong_ds(date), public.bang_cong_mo(uuid, date),
  public.bang_cong_ghi(uuid, jsonb), public.bang_cong_ghi_lam_them(uuid, jsonb), public.bang_cong_ghi_abc(uuid, jsonb),
  public.bang_cong_xac_nhan(uuid), public.bang_cong_mo_lai(uuid), public.cham_cong_nguoi_luu(uuid, text, boolean),
  public.ngay_le_ds(int), public.ngay_le_luu(date, text, boolean), public.dm_cham_cong_luu(text, jsonb) from public, anon;
grant execute on function public.quyen_bang_cong(uuid), public.dm_cham_cong(), public.bang_cong_ds(date), public.bang_cong_mo(uuid, date),
  public.bang_cong_ghi(uuid, jsonb), public.bang_cong_ghi_lam_them(uuid, jsonb), public.bang_cong_ghi_abc(uuid, jsonb),
  public.bang_cong_xac_nhan(uuid), public.bang_cong_mo_lai(uuid), public.cham_cong_nguoi_luu(uuid, text, boolean),
  public.ngay_le_ds(int), public.ngay_le_luu(date, text, boolean), public.dm_cham_cong_luu(text, jsonb) to authenticated, service_role;
grant execute on function public.tinh_bang_cong(uuid), public.kiem_sua_bang_cong(uuid, text), public.nhom_cong_mac_dinh(uuid) to service_role;

-- ===== Phần 5: chạy thử trên khoa thật, tháng 2099 (tự lùi, không để lại dữ liệu) =====
do $t$
declare v_k uuid; v_kten text; v_dd record; v_a uuid; v_b uuid; v_bang uuid; v_r jsonb; v_n int; v_kh text; v_vt smallint;
begin
  -- khoa có ít nhất 2 nhân viên trực, chọn người chấm có quyền cham_cong trong khoa
  select k.id, k.ten into v_k, v_kten from khoa_phong k
   where exists (select 1 from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id = k.id and co_quyen_cua(n.id, 'xac_nhan_cong', k.id))
     and (select count(*) from nguoi_dung n where n.hoat_dong and n.khoa_phong_id = k.id) >= 3
   order by k.ten limit 1;
  if v_k is null then raise notice 'Phần 5 bỏ qua: không có khoa đủ người và trưởng bộ phận đăng nhập được'; return; end if;
  select n.id, n.auth_id a into v_dd from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id = v_k and co_quyen_cua(n.id, 'xac_nhan_cong', v_k) limit 1;
  begin
    select id into v_a from nguoi_dung where hoat_dong and khoa_phong_id = v_k and id <> v_dd.id order by ho_ten limit 1;
    select id into v_b from nguoi_dung where hoat_dong and khoa_phong_id = v_k and id not in (v_dd.id, v_a) order by ho_ten limit 1;
    select id into v_vt from vi_tri_truc where ma = 'truc_vien';
    -- Tháng 2099-01: ngày 1 là thứ Năm. A trực Thứ Sáu 2 (T, không bù vì T7), Chủ nhật 4 (T, bù Thứ Hai 5), lễ Thứ Ba 6 (T, công 3).
    insert into dm_ngay_le values ('2099-01-06', 'Ngày lễ thử', null);
    insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id) values ('2099-01-02', v_vt, 0, v_a), ('2099-01-04', v_vt, 0, v_a), ('2099-01-06', v_vt, 0, v_a);
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, trang_thai, nguoi_lap)
    values (v_b, v_k, 'phep_nam', '2099-01-12', '2099-01-13', 'da_duyet', v_dd.id);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_dd.a, 'role', 'authenticated')::text, true);
    -- bang_cong_mo chặn tháng xa: tạo bảng 2099 trực tiếp rồi tính
    insert into bang_cong(khoa_phong_id, thang) values (v_k, '2099-01-01') returning id into v_bang;
    perform tinh_bang_cong(v_bang);
    select ky_hieu_ma into v_kh from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_a and ngay = '2099-01-02';
    if v_kh is distinct from 'T' then raise exception 'sai: ngày trực ghi %', v_kh; end if;
    if exists (select 1 from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_a and ngay = '2099-01-03') then raise exception 'sai: T7 sau trực thứ Sáu có ô'; end if;
    select ky_hieu_ma into v_kh from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_a and ngay = '2099-01-05';
    if v_kh is distinct from 'B' then raise exception 'sai: thứ Hai sau trực CN ghi % (phải B)', v_kh; end if;
    select ky_hieu_ma into v_kh from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_a and ngay = '2099-01-07';
    if v_kh is distinct from 'B' then raise exception 'sai: sau trực lễ ghi % (phải B)', v_kh; end if;
    if exists (select 1 from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_b and ngay = '2099-01-06') then raise exception 'sai: ngày lễ tự ghi X'; end if;
    select ky_hieu_ma into v_kh from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_b and ngay = '2099-01-12';
    if v_kh is distinct from 'P' then raise exception 'sai: ngày nghỉ phép ghi %', v_kh; end if;
    select ky_hieu_ma into v_kh from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_b and ngay = '2099-01-08';
    if v_kh is distinct from 'X' then raise exception 'sai: ngày làm việc ghi %', v_kh; end if;
    -- sửa tay giữ nguyên khi tính lại; bỏ sửa tay thì về lịch
    perform bang_cong_ghi(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_b, 'ngay', '2099-01-08', 'ky_hieu', 'H')));
    perform tinh_bang_cong(v_bang);
    if (select ky_hieu_ma from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_b and ngay = '2099-01-08') <> 'H' then raise exception 'sai: mất ô sửa tay'; end if;
    perform bang_cong_ghi(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_b, 'ngay', '2099-01-08', 'tu_dong', true)));
    if (select ky_hieu_ma from bang_cong_o where bang_cong_id = v_bang and nguoi_id = v_b and ngay = '2099-01-08') <> 'X' then raise exception 'sai: không về theo lịch'; end if;
    perform bang_cong_ghi_lam_them(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_b, 'ngay', '2099-01-08', 'so_gio', 3.5)));
    perform bang_cong_ghi_abc(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_b, 'chap_hanh', 20, 'chuyen_mon', 50)));
    begin perform bang_cong_ghi_abc(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_b, 'chap_hanh', 25))); raise exception 'LỌT: chấp hành 25 điểm';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    perform bang_cong_xac_nhan(v_bang);
    begin perform bang_cong_ghi(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_b, 'ngay', '2099-01-09', 'ky_hieu', 'X'))); raise exception 'LỌT: sửa bảng đã xác nhận';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    perform bang_cong_mo_lai(v_bang);
    -- người ngoài khoa không mở được
    perform set_config('request.jwt.claims', jsonb_build_object('sub', (select auth_id from nguoi_dung n where n.hoat_dong and n.auth_id is not null
        and n.khoa_phong_id is distinct from v_k and not co_quyen_cua(n.id, 'cham_cong_toan_vien') and not co_quyen_cua(n.id, 'quan_tri') limit 1), 'role', 'authenticated')::text, true);
    begin perform bang_cong_mo(v_k, (now() at time zone 'Asia/Ho_Chi_Minh')::date); raise exception 'LỌT: người khoa khác mở được bảng';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    raise exception using errcode = 'KT160', message = 'xong';
  exception when sqlstate 'KT160' then raise notice 'Phần 5: chạy thử đạt (khoa %), đã hoàn tác', v_kten;
  end;
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại 2.15.1):
-- begin;
-- drop function public.bang_cong_ds(date), public.bang_cong_mo(uuid, date), public.bang_cong_ghi(uuid, jsonb),
--   public.bang_cong_ghi_lam_them(uuid, jsonb), public.bang_cong_ghi_abc(uuid, jsonb), public.bang_cong_xac_nhan(uuid),
--   public.bang_cong_mo_lai(uuid), public.cham_cong_nguoi_luu(uuid, text, boolean), public.ngay_le_ds(int),
--   public.ngay_le_luu(date, text, boolean), public.dm_cham_cong_luu(text, jsonb), public.dm_cham_cong(),
--   public.kiem_sua_bang_cong(uuid, text), public.tinh_bang_cong(uuid), public.quyen_bang_cong(uuid), public.nhom_cong_mac_dinh(uuid);
-- drop table public.bang_cong_abc, public.bang_cong_lam_them, public.bang_cong_o, public.bang_cong, public.cham_cong_nguoi,
--   public.dm_tham_so_cong, public.dm_hang_abc, public.dm_ngay_le, public.dm_loai_nghi_ky_hieu, public.dm_ca_cong,
--   public.dm_nhom_cong_ky_hieu, public.dm_nhom_cong, public.dm_ky_hieu_cong;
-- delete from public.nguoi_dung_quyen where quyen_ma in ('cham_cong', 'xac_nhan_cong', 'cham_cong_toan_vien', 'ngay_le_cong');
-- delete from public.chuc_danh_quyen where quyen_ma in ('cham_cong', 'xac_nhan_cong', 'cham_cong_toan_vien', 'ngay_le_cong');
-- delete from public.dm_quyen where ma in ('cham_cong', 'xac_nhan_cong', 'cham_cong_toan_vien', 'ngay_le_cong');
-- notify pgrst, 'reload schema';
-- commit;
-- (xóa luôn dữ liệu chấm công đã nhập; muốn giữ thì sao lưu các bảng bang_cong* trước. App: main về bản 2.15.1)

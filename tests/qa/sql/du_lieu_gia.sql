-- Dữ liệu GIẢ cho CSDL thử (không có người thật, số điện thoại thật). Danh mục quyền, chức danh dựng theo các tệp nâng cấp trong supabase/sql.
-- Vai thử: trưởng khoa Nhi, nhân viên Nhi, trưởng khoa Ngoại, nhân viên Ngoại, giám đốc, quản trị, nhân viên TCHC quản lý vật tư,
-- người chỉ phát thông báo ĐD trưởng, người thêm lịch công tác toàn viện. Mã cố định để bài kiểm gọi theo tên.
begin;
insert into dm_phan_he(ma, ten, hoat_dong, thu_tu) values ('qlhc', 'Quản lý hành chính', true, 1), ('xn', 'Xét nghiệm tại nhà', true, 2);
insert into dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma, nhom)
select ma, ma, 'thử', ma in ('quan_ly_khoa', 'lap_don_vat_tu', 'cham_cong', 'xac_nhan_cong', 'cham_abc', 'dieu_chinh_truc'), row_number() over (), 'qlhc', 'Thử'
  from unnest(array['quan_tri', 'toan_vien', 'quan_ly_khoa', 'xep_lich_truc', 'quan_ly_vat_tu', 'ky_phieu_vat_tu', 'lap_don_vat_tu', 'nhap_tai_chinh',
    'xem_tai_chinh', 'gan_icd', 'trinh_van_ban', 'cham_cong_toan_vien', 'dieu_chinh_truc', 'xac_nhan_cong', 'phe_van_ban', 'ngay_le_cong',
    'duyet_thong_bao', 'xem_van_ban_den', 'xem_lich_cong_ty', 'soan_vb_viec', 'cham_cong', 'cham_abc', 'xem_don_nghi_toan_vien',
    'xem_abc_toan_vien', 'them_lich_ct', 'soan_van_ban', 'phat_tb_toan_vien', 'phat_tb_dd_truong']) ma;
insert into dm_chuc_danh(ma, ten, duoc_nhan_tb_khoa, thu_tu, la_truong_bo_phan, la_ban_giam_doc) values
  ('truong_khoa', 'Trưởng khoa', true, 1, true, false), ('nhan_vien', 'Nhân viên', false, 9, false, false), ('giam_doc', 'Giám đốc', true, 0, false, true);
insert into chuc_danh_quyen(chuc_danh_ma, quyen_ma) values
  ('truong_khoa', 'quan_ly_khoa'), ('truong_khoa', 'cham_cong'), ('truong_khoa', 'xac_nhan_cong'), ('truong_khoa', 'cham_abc'), ('truong_khoa', 'lap_don_vat_tu'),
  ('giam_doc', 'toan_vien'), ('giam_doc', 'phat_tb_toan_vien');
insert into dm_loai_nghi(ma, ten, hoat_dong, thu_tu) values ('phep_nam', 'Nghỉ phép năm', true, 1), ('om', 'Nghỉ ốm', true, 2);
insert into khoa_phong(id, ten, loai) values
  ('00000000-0000-4000-a000-000000000001', 'KHOA NHI', 'khoa'), ('00000000-0000-4000-a000-000000000002', 'KHOA NGOẠI', 'khoa'),
  ('00000000-0000-4000-a000-000000000003', 'PHÒNG TỔ CHỨC HÀNH CHÍNH', 'phong'), ('00000000-0000-4000-a000-000000000004', 'BAN GIÁM ĐỐC', 'bgd');
-- người: id 0000…b0NN, tài khoản đăng nhập 0000…c0NN
insert into auth.users(id, aud, role, email) select ('00000000-0000-4000-c000-0000000000' || n)::uuid, 'authenticated', 'authenticated', n || '@thu.local'
  from unnest(array['01', '02', '03', '04', '05', '06', '07', '08', '09']) n;
insert into nguoi_dung(id, auth_id, ho_ten, so_dien_thoai, khoa_phong_id, chuc_danh_ma, hoat_dong, dung_app) values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-c000-000000000001', 'Thử Trưởng Khoa Nhi', '0900000001', '00000000-0000-4000-a000-000000000001', 'truong_khoa', true, true),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-c000-000000000002', 'Thử Nhân Viên Nhi', '0900000002', '00000000-0000-4000-a000-000000000001', 'nhan_vien', true, true),
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-c000-000000000003', 'Thử Trưởng Khoa Ngoại', '0900000003', '00000000-0000-4000-a000-000000000002', 'truong_khoa', true, true),
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-c000-000000000004', 'Thử Nhân Viên Ngoại', '0900000004', '00000000-0000-4000-a000-000000000002', 'nhan_vien', true, true),
  ('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-c000-000000000005', 'Thử Giám Đốc', '0900000005', '00000000-0000-4000-a000-000000000004', 'giam_doc', true, true),
  ('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-c000-000000000006', 'Thử Quản Trị', '0900000006', '00000000-0000-4000-a000-000000000003', 'nhan_vien', true, true),
  ('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-c000-000000000007', 'Thử Vật Tư TCHC', '0900000007', '00000000-0000-4000-a000-000000000003', 'nhan_vien', true, true),
  ('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-c000-000000000008', 'Thử Phát Tin ĐD Trưởng', '0900000008', '00000000-0000-4000-a000-000000000003', 'nhan_vien', true, true),
  ('00000000-0000-4000-b000-000000000009', '00000000-0000-4000-c000-000000000009', 'Thử Lịch Công Tác', '0900000009', '00000000-0000-4000-a000-000000000003', 'nhan_vien', true, true);
insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu) values
  ('00000000-0000-4000-b000-000000000006', 'quan_tri', true, 'thử'), ('00000000-0000-4000-b000-000000000007', 'quan_ly_vat_tu', true, 'thử'),
  ('00000000-0000-4000-b000-000000000008', 'phat_tb_dd_truong', true, 'thử'), ('00000000-0000-4000-b000-000000000009', 'them_lich_ct', true, 'thử');
-- vật tư: kỳ tháng này đang mở, 1 món có giá, đơn nháp của khoa Nhi
insert into vpp_dvt(dvt) values ('ram');
insert into vpp_danh_muc(ma, ten, nhom, dvt) values ('THU01', 'Giấy thử A4', 'VPP', 'ram');
insert into vpp_ky(id, thang, han_dang_ky, trang_thai) values ('00000000-0000-4000-d000-000000000001', date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date,
  (date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') + interval '19 days')::date, 'mo');
insert into vpp_bao_gia(ky_id, ma, don_gia) values ('00000000-0000-4000-d000-000000000001', 'THU01', 65000);
insert into vpp_dang_ky(id, ky_id, khoa_phong_id, trang_thai) values ('00000000-0000-4000-d000-000000000002', '00000000-0000-4000-d000-000000000001', '00000000-0000-4000-a000-000000000001', 'nhap');
-- đơn nghỉ của nhân viên Nhi (trưởng khoa Nhi lập), thông báo gửi riêng nhân viên Nhi, việc giao cho nhân viên Nhi
insert into don_nghi(id, nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap) values ('00000000-0000-4000-e000-000000000001',
  '00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000001', 'phep_nam', current_date + 30, current_date + 30, '00000000-0000-4000-b000-000000000001');
insert into thong_bao(id, tieu_de, noi_dung, nguoi_phat, trang_thai) values ('00000000-0000-4000-e000-000000000002', 'Tin thử', 'Nội dung thử', '00000000-0000-4000-b000-000000000001', 'da_phat');
insert into thong_bao_nguoi_nhan(thong_bao_id, nguoi_id) values ('00000000-0000-4000-e000-000000000002', '00000000-0000-4000-b000-000000000002');
insert into viec(id, tieu_de, nguoi_giao, nguoi_nhan, han) values ('00000000-0000-4000-e000-000000000003', 'Việc thử', '00000000-0000-4000-b000-000000000001',
  '00000000-0000-4000-b000-000000000002', now() + interval '3 days');
-- chấm công: ký hiệu tối thiểu để tính bảng công thử (X đi làm, B bù, P phép), nhóm hành chính, BS hợp đồng Nhi chấm theo giờ
insert into dm_nhom_cong(ma, ten, so_ngay_tuan, thu_tu) values ('hanh_chinh', 'Hành chính', 5, 1);
insert into dm_ky_hieu_cong(ma, ten, loai, cong_thuong, cong_t7, cong_cn, cong_le, la_phep_nam, tru_chuyen_can, thu_tu, hoat_dong, dung_chung) values
  ('X', 'Đi làm', 'lam', 1, 0, 0, 0, false, 0, 1, true, true), ('B', 'Bù', 'bu', 1, 0, 0, 0, false, 0, 2, true, true),
  ('P', 'Phép năm', 'nghi', 1, 0, 0, 0, true, 0, 3, true, true);
insert into cham_cong_nguoi(nguoi_id, nhom_cong_ma, cham_theo_gio) values ('00000000-0000-4000-b000-000000000002', 'hanh_chinh', true);
commit;

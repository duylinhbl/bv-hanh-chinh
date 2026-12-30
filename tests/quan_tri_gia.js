// 3.1.0: dữ liệu giả cho bảng điều khiển quản trị (quan_tri_mo) và khung sửa người dùng (nguoi_dung_ds, luu_nguoi_dung).
// Dùng chung cho tests/quan_tri_man.test.js và tools/kham_man_nho.js. Không có dữ liệu thật.
const QT = { data: { luc: new Date().toISOString(), so_bang: 89,
  ds: { nguoi: [
      { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', hoat_dong: true, chuc_danh_ma: 'nhan_vien', khoa_phong_id: 'k1', quyen: ['quan_tri', 'xep_lich_truc'] },
      { id: 'u2', ho_ten: 'Trần Thị Chưa', auth_id: null, hoat_dong: true, chuc_danh_ma: 'truong_khoa', khoa_phong_id: 'k2', quyen: ['quan_ly_khoa'] }],
    quyen: [{ ma: 'quan_tri', ten: 'Quản trị hệ thống', nhom: 'Hệ thống' }, { ma: 'quan_ly_khoa', ten: 'Điều hành khoa/phòng', nhom: 'Điều hành, thông báo', theo_khoa: true },
      { ma: 'xep_lich_truc', ten: 'Xếp lịch trực', nhom: 'Lịch trực, nghỉ' }],
    chuc_danh: [{ ma: 'nhan_vien', ten: 'Nhân viên', quyen: [] }, { ma: 'truong_khoa', ten: 'Trưởng khoa', quyen: ['quan_ly_khoa'] }],
    khoa: [{ id: 'k1', ten: 'PHÒNG TCHC' }, { id: 'k2', ten: 'KHOA NỘI' }], phan_he: [], nghe_nghiep: [] },
  cap: [{ id: 1, nguoi: 'u1', ma: 'xep_lich_truc', cap: true, cap_luc: '2026-12-30T01:00:00Z', ghi_chu: '3.0.0: cấp bù' }],
  push: ['u1'], loi: [{ id: 1, luc: new Date().toISOString(), nguoi: 'Nguyễn Văn Thử', man: 'lt', thong_diep: 'Lỗi thử', so_lan: 2, ver: '3.0.0' }],
  sao_luu: [{ luc: new Date().toISOString(), ok: true, so_bang: 89, so_dong: 1000, so_tep: 10, byte: 3e6 }],
  kiem_thu: [{ luc: new Date().toISOString(), ten: 'A1 RLS', dat: true }, { luc: new Date().toISOString(), ten: 'E2 BGĐ', dat: false, chi_tiet: 'sai' }] }, error: null };
const ND = { data: { nguoi: QT.data.ds.nguoi.map(n => ({ ...n, so_dien_thoai: '0900000000', quyen_them: [] })), chuc_danh: QT.data.ds.chuc_danh,
  quyen: QT.data.ds.quyen.map(q => ({ ...q, phan_he_ma: 'qlhc' })), khoa: QT.data.ds.khoa, phan_he: [], nghe_nghiep: [] }, error: null };
const RPC_QT = { quan_tri_mo: QT, nguoi_dung_ds: ND, luu_nguoi_dung: { data: { ...ND.data.nguoi[1] }, error: null } };
module.exports = { QT, ND, RPC_QT };

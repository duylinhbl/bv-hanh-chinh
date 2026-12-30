// LỚP DỮ LIỆU — Chấm công (2.16.0). Chỉ tệp này hỏi/ghi máy chủ cho màn Chấm công. Lỗi thì ném ra.
import { mayChu, lay } from '../chung/may_chu.js';
const sb = () => mayChu();
const rpc = async (ham, thamSo) => lay(await sb().rpc(ham, thamSo));

// Khoa/phòng mở được trong tháng, kèm trạng thái bảng, quyền của người đang đăng nhập.
export const dsBang = thang => rpc('bang_cong_ds', { p_thang: thang });
// Mở bảng công một khoa/tháng (1 lượt: bảng, người, ô, làm thêm, ABC, ngày lễ, danh mục).
export const moBang = (khoaId, thang) => rpc('bang_cong_mo', { p_khoa: khoaId, p_thang: thang });
export const ghiO = (bangId, ds) => rpc('bang_cong_ghi', { p_bang: bangId, p_o: ds });
export const ghiLamThem = (bangId, ds) => rpc('bang_cong_ghi_lam_them', { p_bang: bangId, p_o: ds });
export const ghiAbc = (bangId, ds) => rpc('bang_cong_ghi_abc', { p_bang: bangId, p_ds: ds });
export const xacNhan = bangId => rpc('bang_cong_xac_nhan', { p_bang: bangId });
export const moLai = bangId => rpc('bang_cong_mo_lai', { p_bang: bangId });
export const luuNguoi = (nguoiId, nhom, theoGio) => rpc('cham_cong_nguoi_luu', { p_nguoi: nguoiId, p_nhom: nhom, p_theo_gio: theoGio });
export const dsNgayLe = nam => rpc('ngay_le_ds', { p_nam: nam });
export const luuNgayLe = (ngay, ten, xoa) => rpc('ngay_le_luu', { p_ngay: ngay, p_ten: ten, p_xoa: !!xoa });
export const luuDanhMuc = (loai, ds) => rpc('dm_cham_cong_luu', { p_loai: loai, p_ds: ds });
// 3.0.0: nhật ký sửa ô một bảng; ô lệch lịch toàn viện một tháng (quyền chấm công toàn viện).
export const nhatKy = bangId => rpc('bang_cong_nhat_ky', { p_bang: bangId });
export const lechToanVien = thang => rpc('bang_cong_lech_ds', { p_thang: thang });

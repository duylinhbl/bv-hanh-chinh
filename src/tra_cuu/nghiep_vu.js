// Nghiệp vụ màn Tra cứu: chuẩn hoá từ khoá, trạng thái mỗi nhánh, luật gắn mã ICD cho thuốc. Không đụng màn hình.
import * as DL from './du_lieu.js';
import { toi } from '../chung/phien.js';

export const GH_ICD = 60, GH_THUOC = 50;
export const khongDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
export const ngayVN = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('vi-VN'); };
export const so = n => Number(n || 0).toLocaleString('vi-VN');
export const tien = n => n == null ? '' : Number(n).toLocaleString('vi-VN') + ' đ';

// Bốn nhánh của đầu mối. Mỗi danh mục phải ghi rõ LẤY TỪ ĐÂU, NGÀY NÀO (bảng tra_cuu_nguon).
export const NHANH = [
  { ma: 'icd10', ten: 'ICD-10', mo: 'Mã bệnh chuẩn — tra theo mã hoặc tên bệnh, gõ không dấu cũng ra', coMan: true },
  { ma: 'thuoc', ten: 'Thuốc & BHYT', mo: 'Thuốc bệnh viện đang dùng, kèm mã ICD-10 thanh toán bảo hiểm', coMan: true },
  { ma: 'phac_do', ten: 'Phác đồ điều trị', mo: 'Phác đồ của bệnh viện', cho: 'phòng KHTH' },
  { ma: 'quy_trinh_kt', ten: 'Quy trình & danh mục kỹ thuật', mo: 'Quy trình kỹ thuật và danh mục kỹ thuật của bệnh viện', cho: 'phòng KHTH' }];
let nguon = null;
export async function napNguon() { if (!nguon) { nguon = {}; (await DL.dsNguon()).forEach(x => { nguon[x.ma_dm] = x; }); } return nguon; }
export const nguonCua = ma => (nguon && nguon[ma]) || {};
// Nhánh bấm được khi đã có màn và có dữ liệu.
export const sanSang = nh => !!nh.coMan && (nguonCua(nh.ma).so_dong || 0) > 0;

// ---- ICD-10 ----
export const ICD = { q: '', bc: false };
export async function traIcd() { const k = khongDau(ICD.q); return DL.traIcd(k, ICD.q, ICD.bc, GH_ICD); }
// Sáu cờ quy tắc của TT 06/2026 (chặn xuất toán) → nhãn hiện trên thẻ.
export const CO_ICD = [
  ['k_chinh', 'red', 'KHÔNG được dùng làm bệnh chính'],
  ['k_dung', 'red', 'KHÔNG dùng — đã có mã 4–5 ký tự cụ thể hơn'],
  ['k_kkhich', 'amb', 'Không khuyến khích làm bệnh chính'],
  ['tu_vong', 'amb', 'Chỉ dùng mã hoá nguyên nhân tử vong'],
  ['nu', 'bq', 'Chỉ/chủ yếu ở nữ'],
  ['nam', 'bq', 'Chỉ/chủ yếu ở nam']];
export const coCua = r => CO_ICD.filter(([k]) => r[k]);

// ---- Thuốc & BHYT ----
// Mã ICD không do app sinh ra: người có quyền CHỌN từ danh mục, mỗi mã ghi người gắn và ngày gắn.
export const DAC_BIET = { 'THUỐC GÂY NGHIỆN': 'Thuốc gây nghiện — kê đơn và quản lý theo quy chế riêng',
  'THUỐC HƯỚNG THẦN': 'Thuốc hướng thần — kê đơn và quản lý theo quy chế riêng' };
export const TH = { q: '', nhom: '', quyen: null, tong: null, coIcd: null, dangXem: null };
export async function moThuoc() {
  if (TH.quyen === null || TH.tong === null) Object.assign(TH, await DL.moThuoc());
  return TH;
}
export const timThuoc = () => DL.timThuoc(khongDau(TH.q), TH.nhom, GH_THUOC);
export async function chiTietThuoc(id) { TH.dangXem = id; return DL.chiTietThuoc(id); }
export async function coIcd() { if (TH.coIcd === null) TH.coIcd = await DL.coIcd(); return TH.coIcd; }
// Gõ ≥ 2 ký tự mới gợi ý; mã viết hoa (bắt đầu bằng), tên so không dấu (chứa).
export async function goiYIcd(v) { v = String(v || '').trim(); if (v.length < 2) return []; return DL.goiYIcd(v.toUpperCase(), khongDau(v)); }
export async function ganIcd(thuoc, chon, chiDinh) {
  try { await DL.ganIcd({ thuoc_id: thuoc.id, ma_icd: chon.ma, chi_dinh: String(chiDinh || '').trim() || chon.ten, nguon: 'khoa Dược', nguoi_gan: toi().id }); return ''; }
  catch (e) { return /duplicate|unique/i.test(e.message || '') ? 'Mã này đã gắn rồi' : 'Lỗi: ' + e.message; }
}
export async function goIcd(id) { try { await DL.goIcd(id); return ''; } catch (e) { return 'Lỗi: ' + e.message; } }

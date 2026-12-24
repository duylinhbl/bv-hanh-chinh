// LỚP NGHIỆP VỤ — Lịch công ty (2.19.1). Chọn tệp để hiện, mẫu tô vàng dòng liên quan, chữ hiển thị.
// Không đụng màn hình, không gọi máy chủ trực tiếp (chỉ qua du_lieu.js).
import * as DL from './du_lieu.js';
import { dm } from '../chung/ngay.js';

export const xem = tuNgay => DL.xem(tuNgay);

// So khớp không phân biệt hoa thường, dấu (đ → d), khoảng trắng thừa.
export const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const thoat = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Cụm từ ngắn (BV, BVĐK) phải đứng riêng một từ; không khớp trong từ khác (BVTV).
export const mauTo = ds => {
  const m = (ds || []).map(boDau).filter(Boolean);
  return m.length ? new RegExp('(?:^|[^a-z0-9])(?:' + m.map(thoat).join('|') + ')(?![a-z0-9])') : null;
};
export const laDong = (chu, mau) => !!mau && mau.test(boDau(chu));

// Tệp để hiện: bản xem PDF (máy chủ đổi sẵn), không có thì tệp gốc nếu là PDF.
export const banXem = t => !t ? null : t.xem_path || (/\.pdf$/i.test(t.file_path || '') ? t.file_path : null);
const NHO = new Map();   // đổi tuần qua lại không tải lại (giữ trong phiên, tối đa 6 tệp)
export async function noiDung(path) {
  if (NHO.has(path)) return NHO.get(path).slice(0);
  const b = await DL.taiTep(path);
  NHO.set(path, b);
  if (NHO.size > 6) NHO.delete(NHO.keys().next().value);
  return b.slice(0);
}

export const nhanTuan = t => t ? 'Từ ' + dm(t.tu_ngay) + ' đến ' + dm(t.den_ngay) + '/' + t.den_ngay.slice(0, 4) : '';
export const ngayVN = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';

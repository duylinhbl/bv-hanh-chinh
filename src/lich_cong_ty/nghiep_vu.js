// LỚP NGHIỆP VỤ — Lịch công ty (2.19.0). Gom mục theo ngày, tìm dòng có Bệnh viện để tô nổi, chữ hiển thị.
// Không đụng màn hình, không gọi máy chủ trực tiếp (chỉ qua du_lieu.js).
import * as DL from './du_lieu.js';
import { dm, thu as thuCuaNgay } from '../chung/ngay.js';

export const xem = tuNgay => DL.xem(tuNgay);

// So khớp không phân biệt hoa thường, dấu (đ → d), khoảng trắng thừa.
export const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const thoat = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Cụm từ ngắn (BV, BVĐK) phải đứng riêng một từ; cụm dài khớp ở bất kỳ đâu.
export const mauTo = ds => {
  const m = (ds || []).map(boDau).filter(Boolean);
  return m.length ? new RegExp('(?:^|[^a-z0-9])(?:' + m.map(thoat).join('|') + ')(?![a-z0-9])') : null;
};
export const laTo = (muc, mau) => !!mau && mau.test(boDau([muc.noi_dung, muc.thanh_phan, muc.dia_diem].join(' ')));

// Mục theo từng ngày, giữ thứ tự trong lịch. Ngày không đọc được để cuối, nhãn trống.
export function theoNgay(muc, mau) {
  const nhom = [];
  for (const m of muc || []) {
    const k = (m.ngay || '') + '|' + (m.ghi_chu_ngay || '');
    let g = nhom.find(x => x.k === k);
    if (!g) nhom.push(g = { k, ngay: m.ngay || null, nhan: nhanNgay(m), muc: [] });
    g.muc.push({ ...m, to: laTo(m, mau) });
  }
  return nhom;
}
export const nhanNgay = m => !m.ngay ? '' : (m.thu || ('Thứ ' + thuCuaNgay(m.ngay).toLowerCase()).replace('Thứ cn', 'Chủ nhật')) + ' ' + dm(m.ngay) + (m.ghi_chu_ngay ? ' (' + m.ghi_chu_ngay + ')' : '');
export const nhanTuan = t => t ? 'Từ ' + dm(t.tu_ngay) + ' đến ' + dm(t.den_ngay) + '/' + t.den_ngay.slice(0, 4) : '';
export const ngayVN = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';

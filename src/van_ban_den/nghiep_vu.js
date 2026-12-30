// LỚP NGHIỆP VỤ — Văn bản đến, trình lãnh đạo (2.18.0). Luật thẻ, kiểm form trình/phê, chữ hiển thị.
// Không đụng màn hình, không gọi máy chủ trực tiếp (chỉ qua du_lieu.js).
import * as DL from './du_lieu.js';
import { homNay } from '../chung/ngay.js';
import { coQuyen } from '../chung/phien.js';

// ---------- Thẻ ----------
// 3.1.0 (như iOffice VNPT): Mới (chưa vào sổ) → Vào sổ cấp số đến → Chờ trình → Trình. Khác: gửi chung, không đọc được Nơi nhận.
// Bỏ qua gộp vào Không liên quan.
const THE = [['moi', 'Mới', 'trinh'], ['cho_trinh', 'Chờ trình', 'trinh'], ['khac', 'Khác', 'trinh'], ['khong_lq', 'Không liên quan', 'trinh'],
  ['cho_phe', 'Chờ phê', 'phe'], ['xem_biet', 'Xem để biết', 'xem'], ['so', 'Sổ văn bản đến', '']];
// Thẻ người này được thấy; người không có quyền nào nhưng đã được trình tới thì thấy Sổ văn bản đến.
// 2.19.0: thẻ Lịch công ty (lịch làm việc tuần của Công ty) cho người có quyền xem_lich_cong_ty, đứng cuối.
export const THE_LICH = 'lich';
export const thayLich = () => coQuyen('xem_lich_cong_ty');
export const dsThe = (q, dem, lich) => THE.filter(([, , cq]) => !cq || (q && q[cq]))
  .map(([ma, ten]) => ({ ma, ten, so: dem && dem[ma] ? +dem[ma] : 0 }))
  .concat(lich ? [{ ma: THE_LICH, ten: 'Lịch công ty', so: 0 }] : []);
export const laThe = ma => ma === THE_LICH || THE.some(([m]) => m === ma);
export const theMacDinh = (q, dem) => {
  if (q && q.phe && dem && +dem.cho_phe) return 'cho_phe';
  if (q && q.trinh) return 'moi';
  if (q && q.phe) return 'cho_phe';
  if (q && q.xem) return 'xem_biet';
  return 'so';
};
export const soTrang = tong => Math.max(1, Math.ceil((+tong || 0) / 20));

// ---------- Chữ ----------
export const KHAN = { thuong: '', khan: 'Khẩn', hoa_toc: 'Hỏa tốc' };
export const TRANG_THAI = { cho_loc: 'Đang lọc', khong_lq: 'Không liên quan', moi: 'Chưa vào sổ', cho_trinh: 'Chờ trình', khac: 'Khác', lich: 'Lịch công ty',
  bo_qua: 'Không liên quan', cho_phe: 'Chờ phê', da_giao: 'Đã giao việc', da_luu: 'Đã xem, lưu' };
// Thẻ Khác: vì sao không vào Mới.
export const LY_DO_KHAC = { chung: 'Gửi chung các đơn vị', khong_doc: 'Không đọc được nơi nhận' };
export const VAI = { xu_ly_chinh: 'Xử lý chính', xem_biet: 'Xem để biết', chu_tri: 'Chủ trì', phoi_hop: 'Phối hợp' };
export const THAO_TAC = { vao_so: 'Vào sổ', trinh: 'Trình', giao: 'Giao việc', luu: 'Đã xem, lưu', bo_qua: 'Không liên quan', dua_lai: 'Đưa lại Mới' };
export const kyHieu = v => [v.hinh_thuc, v.so_ky_hieu].filter(Boolean).join(' ');
export const soDen = v => v.so_den ? v.so_den + '/' + v.nam : '';
export const ngayVN = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
export const ganNhat = l => !l ? null : l.loi ? { loi: true, luc: l.luc, chu: l.loi } : { loi: false, luc: l.luc, so: +l.so_moi || 0 };

// ---------- Danh sách, chi tiết ----------
export const ds = (the, tim, trang) => DL.ds(the, (tim || '').trim(), trang);
export async function mo(id) {
  const r = await DL.mo(id);
  const chuTri = (r.khoa || []).find(k => k.vai === 'chu_tri') || null;
  return { ...r, chuTri, phoiHop: (r.khoa || []).filter(k => k.vai === 'phoi_hop'),
    coTepCho: (r.tep || []).some(t => !t.file_path) };
}

// ---------- Trình ----------
// Mặc định: người phê đầu danh sách làm xử lý chính, mọi người xem để biết (trừ người đã chọn xử lý chính).
export const macDinhTrinh = d => ({ xuLy: (d.nguoi_phe || [])[0] ? d.nguoi_phe[0].id : '', xem: (d.nguoi_xem || []).map(n => n.id), han: d.vb.han_xu_ly || '' });
export function kiemTrinh(f) {
  if (!f.xuLy) return 'Chọn lãnh đạo xử lý chính';
  if (f.han && f.han < homNay()) return 'Hạn xử lý đã qua';
  return null;
}
export async function trinh(id, f) {
  const loi = kiemTrinh(f); if (loi) throw new Error(loi);
  return DL.trinh(id, f.xuLy, (f.xem || []).filter(x => x !== f.xuLy), f.han, (f.ghiChu || '').trim());
}
// 3.1.0: vào sổ cấp số đến (sổ theo năm). Trả { so_den, nam }.
export const vaoSo = id => DL.vaoSo(id);
export const boQua = id => DL.boQua(id, true);
export const duaLai = id => DL.boQua(id, false);

// ---------- Phê ----------
export function kiemPhe(f, giao) {
  if (giao && !f.chuTri) return 'Chọn khoa/phòng chủ trì';
  if (giao && f.han && f.han < homNay()) return 'Hạn đã qua';
  if (!giao && (f.chuTri || (f.phoiHop || []).length)) return 'Bỏ chọn khoa/phòng nếu chỉ lưu';
  return null;
}
export async function phe(id, f, giao) {
  const loi = kiemPhe(f, giao); if (loi) throw new Error(loi);
  return DL.phe(id, (f.yKien || '').trim(), giao ? f.chuTri : null, giao ? (f.phoiHop || []).filter(x => x !== f.chuTri) : [], giao ? f.han : null);
}

// ---------- Tệp ----------
// 2.18.2: xem trong app. Bản xem: xem_path (PDF gốc hoặc bản máy chủ đổi từ Word, Excel); không có thì PDF gốc.
export const banXem = t => t.xem_path || (/\.pdf$/i.test(t.file_path || '') ? t.file_path : null);
const NHO = new Map();   // đóng ra mở lại không tải lại (giữ trong phiên, tối đa 12 tệp)
export async function noiDungXem(path) {
  if (NHO.has(path)) return NHO.get(path).slice(0);
  const b = await DL.taiNoiDung(path);
  NHO.set(path, b);
  if (NHO.size > 12) NHO.delete(NHO.keys().next().value);
  return b.slice(0);
}
export const linkXem = p => DL.linkXem(p);
export const linkTai = (p, ten) => DL.linkTai(p, ten);
// Tên tệp để xem/tải: tên bên tập đoàn không có đuôi thì lấy đuôi của tệp đã lưu.
export const tenTep = t => /\.[a-z0-9]{2,5}$/i.test(t.file_ten || '') ? t.file_ten : (t.file_ten || 'tep') + ((t.file_path || '').match(/\.[a-z0-9]{2,5}$/i) || [''])[0];
// 2.19.0: tệp đầu tiên xem được trong app (để bấm dòng là mở ngay).
export const tepDau = ds => (ds || []).find(t => t.file_path && banXem(t)) || null;
export const coTheXem = t => /\.(pdf|docx|xlsx?|jpe?g|png)$/i.test(tenTep(t));


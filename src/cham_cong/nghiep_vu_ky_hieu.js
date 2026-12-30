// LỚP NGHIỆP VỤ — Kiểm ký hiệu chấm công theo khoa/phòng và lịch trực (2.21.0).
// Cùng luật, cùng câu báo với hàm máy chủ ky_hieu_loi; máy chủ vẫn kiểm lại khi ghi. Không đụng màn hình.
// 3.0.0 (anh Linh 30/12: mở full ký hiệu, quan sát vài tháng rồi khoá dần): chỉ chặn ký hiệu ngoài danh mục và phép ngày T7, CN, lễ
//   (loiChan, cùng hàm máy chủ ky_hieu_chan). Lệch lịch, không thuộc khoa: chỉ báo (loiKyHieu), ô tô đỏ, không chặn ghi, không chặn xác nhận.
// Luật: nghỉ phép chỉ thứ 2 đến thứ 6 (2.23.1); ký hiệu đúng ca của người đó trên lịch ngày đó luôn được; còn lại phải là ký hiệu chung hoặc ký hiệu riêng của khoa/phòng,
// thêm: T, I, TC, TP phải có đúng ca đó trên lịch; B, B1/2, BX phải có ca có bù trong tháng (hoặc ngày cuối tháng trước), không thuộc nhóm trực không bù.
import * as DL from './du_lieu.js';

const ngayThang = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const thangNam = d => d.slice(5, 7) + '/' + d.slice(0, 4);

// Dữ liệu kiểm máy chủ gửi kèm bảng (bang_cong_mo) → mô hình tra nhanh. Máy chủ chưa có 2.21.0 (không gửi kh_rieng): không kiểm ở app.
export function dungKiem(r) {
  const ca = {}, lech = {};
  const nghi = new Set((r.nghi || []).map(x => x.n + '|' + x.d));   // 2.22.0: ngày nghỉ phép đã duyệt
  if (!Array.isArray(r.kh_rieng)) return { co: false, khRieng: new Set(), ca, bu: new Set(), khongBu: new Set(), lech, nghi };
  (r.ca || []).forEach(x => { ca[x.n + '|' + x.d] = x.k || []; });
  (r.lech || []).forEach(x => { lech[x.n + '|' + x.d] = x.loi; });
  return { co: true, khRieng: new Set(r.kh_rieng), ca, bu: new Set(r.bu || []), khongBu: new Set(r.khong_bu || []), lech, nghi };
}

// Lý do không chấm được ký hiệu `ma` cho người `nguoi` ngày `ngay`; null = được.
export function loiKyHieu(S, nguoi, ngay, ma) {
  if (!ma || !S.kiem.co) return null;
  const k = S.kh[ma];
  if (!k || !k.hoat_dong) return `Ký hiệu ${ma} không có trong danh mục`;
  // 2.23.1 (anh Linh 29/12): nghỉ phép chỉ chấm thứ 2 đến thứ 6, không chấm thứ 7, chủ nhật, ngày lễ. Cùng câu máy chủ ky_hieu_loi.
  if (k.la_phep_nam) { const loai = (S.ngay.find(x => x.ngay === ngay) || {}).loai; const ten = { t7: 'thứ 7', cn: 'chủ nhật', le: 'ngày lễ' }[loai];
    if (ten) return `Ngày ${ngayThang(ngay)} là ${ten}, không chấm được ${ma}`; }
  const K = S.kiem, caNgay = K.ca[nguoi.id + '|' + ngay];
  if (caNgay && (caNgay.includes(ma) || (ma === 'Tˣ' && caNgay.includes('T')))) return null;   // 2.23.1: Tˣ = trực 24 giờ trên ca T
  if (caNgay && ma === 'I' && caNgay.includes("I'") && caNgay.includes('T')) return null;   // 3.0.0: I = trực lãnh đạo (I') + trực viện (T)
  if (!k.dung_chung && !K.khRieng.has(ma)) return `${S.khoa.ten} không dùng ký hiệu ${ma}`;
  if (k.kiem_lich === 'ca') {
    if (!caNgay) return `${nguoi.ho_ten} không có ca trực ngày ${ngayThang(ngay)}, không chấm được ${ma}`;
    if (!caNgay.length) return `${nguoi.ho_ten} ngày ${ngayThang(ngay)} trực ngoại viện, không chấm được ${ma}`;
    return `${nguoi.ho_ten} ngày ${ngayThang(ngay)} trực ca ${caNgay.join(', ')}, không chấm được ${ma}`;
  }
  if (k.kiem_lich === 'bu') {
    if (K.khongBu.has(nguoi.id)) return `${nguoi.ho_ten} trực không bù, không chấm được ${ma}`;
    if (!K.bu.has(nguoi.id)) return `${nguoi.ho_ten} không có ca trực trong tháng ${thangNam(ngay)}, không chấm được ${ma}`;
  }
  return null;
}

// 3.0.0: luật còn chặn khi ghi tay. Cùng câu máy chủ ky_hieu_chan.
export function loiChan(S, ngay, ma) {
  if (!ma) return null;
  const k = S.kh[ma] || (S.dm.ky_hieu || []).find(x => x.ma === ma);
  if (!k || !k.hoat_dong) return `Ký hiệu ${ma} không có trong danh mục`;
  if (k.la_phep_nam) { const loai = (S.ngay.find(x => x.ngay === ngay) || {}).loai; const ten = { t7: 'thứ 7', cn: 'chủ nhật', le: 'ngày lễ' }[loai];
    if (ten) return `Ngày ${ngayThang(ngay)} là ${ten}, không chấm được ${ma}`; }
  return null;
}
export function loiChanNhieuNgay(S, ngays, ma) {
  for (const d of ngays) { const l = loiChan(S, d, ma); if (l) return l; }
  return null;
}
// Ký hiệu chọn được ở một ô: mọi ký hiệu trong danh mục, trừ ký hiệu bị chặn ngày đó (phép ngày nghỉ).
export const kyHieuDuoc = (S, nguoi, ngay) => S.dm.ky_hieu.filter(k => k.hoat_dong && !loiChan(S, ngay, k.ma));
// Ký hiệu lệch lịch hoặc không thuộc khoa (chỉ báo, ô tô đỏ).
export const lechKyHieu = (S, nguoi, ngay, ma) => loiChan(S, ngay, ma) ? null : loiKyHieu(S, nguoi, ngay, ma);

// Ô nhập tay không khớp lịch trực hoặc danh mục khoa (máy chủ tính): tô đỏ. 3.0.0: không chặn xác nhận.
export const loiO = (S, nguoiId, ngay) => S.kiem.lech[nguoiId + '|' + ngay] || null;
export const soLech = S => Object.keys(S.kiem.lech).length;
export const loiXacNhan = () => null;
// Danh sách ô lệch của bảng, theo người rồi ngày.
export function dsLech(S) {
  const ten = Object.fromEntries(S.nguoi.map(n => [n.id, n.ho_ten]));
  return Object.entries(S.kiem.lech).map(([kh, loi]) => { const [n, d] = kh.split('|'); return { n, ten: ten[n] || '', d, k: (S.o[kh] || {}).k || '', loi }; })
    .sort((a, b) => a.ten.localeCompare(b.ten, 'vi') || a.d.localeCompare(b.d));
}

// Danh mục ký hiệu riêng của khoa/phòng (phòng TCKT sửa).
export const kyHieuRiengChon = S => S.dm.ky_hieu.filter(k => k.hoat_dong && !k.dung_chung);
export const coRieng = (S, ma) => S.kiem.khRieng.has(ma);
export function luuKyHieuKhoa(S, ds) {
  const sai = ds.find(ma => !kyHieuRiengChon(S).some(k => k.ma === ma));
  if (sai) throw new Error(`Ký hiệu ${sai} không có trong danh mục hoặc là ký hiệu chung`);
  return DL.luuDanhMuc('khoa_ky_hieu', [{ khoa_phong_id: S.khoa.id, ky_hieu: ds }]);
}

// 2.22.0: làm thêm giờ. Ngày nghỉ phép đã duyệt: chặn (cùng câu máy chủ tg_lam_them_nghi). Ngày có ca trực: màn hình hỏi lại.
export const loiLamThem = (S, nguoi, ngay, gio) =>
  gio > 0 && S.kiem.nghi.has(nguoi.id + '|' + ngay) ? `Ngày ${ngayThang(ngay)} ${nguoi.ho_ten} nghỉ phép, không ghi làm thêm giờ` : null;
export const coCaTruc = (S, nguoi, ngay) => !!S.kiem.ca[nguoi.id + '|' + ngay];

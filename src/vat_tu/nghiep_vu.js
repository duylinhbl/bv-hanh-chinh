// Lớp nghiệp vụ màn Vật tư: luật đơn khoa (ai nộp, khi nào sửa), định mức, ghi số lượng gom lượt,
// duyệt/khoá kỳ, bảng giá, số thành chữ. Không đụng màn hình.
//
// Luồng: khoa chọn hàng → người được nộp gửi → TCHC duyệt → khoá kỳ → gom bảng tổng hợp
//        → nhập báo giá (kế thừa giá kỳ trước) → cấp phát. Khoa CHỈ CHỌN hàng có sẵn (anh Linh 06/12).
import * as DL from './du_lieu.js';
import { toi, coQuyen } from '../chung/phien.js';

export const NHOM = { VPP: 'Văn phòng phẩm', DCHC: 'Dụng cụ hành chính', BM: 'Biểu mẫu' };
export const NHOM_MA = ['VPP', 'DCHC', 'BM'];
export const TEN_IN = { VPP: 'VĂN PHÒNG PHẨM', DCHC: 'DỤNG CỤ HÀNH CHÍNH', BM: 'BIỂU MẪU' };
export const GIOI_HAN_TIM = 60;
export const GIOI_HAN_GIA = 150;
const CHO_GHI_MS = 400;

// ---- trình bày (thuần) ----
export const khongDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
export const tien = n => Number(n || 0).toLocaleString('vi-VN') + ' đ';
export const ngayVN = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('vi-VN'); };
export const thangVN = s => { const d = new Date(s); return isNaN(d) ? '' : ('tháng ' + (d.getMonth() + 1) + '/' + d.getFullYear()); };
export const boDvt = (ten, dvt) => {
  const r = new RegExp('\\s*\\(\\s*' + String(dvt || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\)\\s*$', 'i');
  return String(ten || '').replace(r, '').trim() || ten;
};
export const sapXep = ds => ds.sort((a, b) => a.nhom.localeCompare(b.nhom) || a.ten.localeCompare(b.ten, 'vi'));
// "1,5" → 1.5; ô số lượng điện thoại hay gõ dấu phẩy.
export const soLuong = v => Number(String(v).replace(',', '.'));
// "12.500" / "12 500" → 12500.
export const donGia = v => Number(String(v).replace(/[.\s]/g, '').replace(',', '.'));

// ---- định mức ----
// Định mức 0 hoặc chưa có dòng = CHƯA ĐẶT, không phải định mức bằng 0 (màn khoa).
export const dinhMuc = (hanMuc, nhom) => Number(hanMuc[nhom]) > 0 ? Number(hanMuc[nhom]) : null;
export const tongNhom = (dong, nhom) => dong.filter(d => d.nhom === nhom).reduce((s, d) => s + d.so_luong * d.don_gia, 0);
export const tongDon = dong => dong.reduce((s, d) => s + d.so_luong * d.don_gia, 0);
// Màn phòng: định mức 0 nghĩa là khoa KHÔNG được đăng ký nhóm này, chi một đồng cũng là vượt.
export function oDinhMuc(chi, hm) {
  chi = Number(chi || 0);
  const chuaDat = hm === null || hm === undefined;
  const muc = chuaDat ? null : Number(hm);
  return { chi, hm: muc, chuaDat, trong: !chi && chuaDat, vuot: !chuaDat && chi > muc, du: chuaDat ? 0 : chi - muc };
}
export const coVuotNhom = (h, k) => oDinhMuc(h['chi_' + k], h['hm_' + k]).vuot;

// ---- quyền ----
// 2.6.0: quản trị hoặc có quyền Lập đơn vật tư (cấp ở màn Người dùng & phân quyền).
// 3.0.0: cùng điều kiện với máy chủ (duoc_len_vt): quản lý vật tư hoặc lập đơn vật tư của khoa.
export const duocNopDon = (me = toi()) => coQuyen('quan_ly_vat_tu', me) || coQuyen('lap_don_vat_tu', me);
// Kỳ đã chốt thì không ai sửa đơn được nữa, kể cả đơn còn đang nhập dở.
export const kyMo = ky => !!ky && ky.trang_thai === 'mo';
export const suaDuoc = (ky, don) => kyMo(ky) && !!don && ['nhap', 'tra_lai'].includes(don.trang_thai);

// ================================================================ đơn của khoa tôi
// Trạng thái màn khoa. Giao diện đọc qua don(), không tự sửa.
const S = { khoaId: null, ky: null, don: null, dong: [], hanMuc: {}, gia: {}, toKhoa: null };
export const don = () => S;
let nghe = { veLai: () => {}, bao: () => {} };
export const datNghe = n => { nghe = { ...nghe, ...n }; };

export async function napDon() {
  const me = toi();
  const r = await DL.moVatTu(me.khoa_phong_id);
  dangTaoDon = null;
  Object.assign(S, r);
  S.dong = sapXep(r.dong.map(d => ({ ...d, don_gia: r.gia[d.ma] || 0 })));
  return S;
}
export const suaDuocDon = () => suaDuoc(S.ky, S.don);
export const tongNhomDon = n => tongNhom(S.dong, n);
export const tongCaDon = () => tongDon(S.dong);

// 1.2.0: hai lượt thêm món liền nhau lúc chưa có đơn dùng chung một lượt tạo đơn (trước đây tạo 2 lần, lượt sau dính khoá trùng kỳ + khoa, mất món).
let dangTaoDon = null;
function bacDon() {                     // tạo đơn nếu chưa có
  if (S.don) return Promise.resolve(S.don);
  if (!dangTaoDon) dangTaoDon = DL.taoDon(S.ky.id, S.khoaId || toi().khoa_phong_id)
    .then(d => { S.don = d; return d; }).finally(() => { dangTaoDon = null; });
  return dangTaoDon;
}

// Thêm món: hiện ngay trên màn (thong_tin lấy từ dòng vừa bấm, giá từ bảng giá đã nạp), ghi ngầm.
// Hỏng thì gỡ món ra và ném lỗi để giao diện báo.
const dangThem = {};      // {mã: lời hứa câu INSERT đang chạy}
const choGhi = {};        // {mã: {sl: số mới, cu: số trước khi sửa}}
let henGhi = null;
export async function themMon(ma, tt = {}) {
  if (S.dong.some(x => x.ma === ma)) return false;
  S.dong.push({ ma, so_luong: 1, ghi_chu: '', ten: tt.ten || ma, nhom: tt.nhom || '', dvt: tt.dvt || '',
    don_gia: Number(S.gia[ma] || 0), so_luong_khoa: null });
  sapXep(S.dong);
  const viec = (async () => { await bacDon(); await DL.themDong(S.don.id, ma, 1); })();
  dangThem[ma] = viec;
  try { await viec; return true; }
  catch (e) { delete choGhi[ma]; S.dong = S.dong.filter(x => x.ma !== ma); throw e; }
  finally { delete dangThem[ma]; }
}

// Bấm + / − đổi số ngay trên màn, ghi xuống máy chủ sau 400ms: bấm liên tiếp 5 cái chỉ tốn MỘT lượt ghi.
export function doiSL(ma, v) {
  const sl = soLuong(v);
  if (!(sl > 0)) throw new Error('Số lượng phải lớn hơn 0');
  const d = S.dong.find(x => x.ma === ma); if (!d || d.so_luong === sl) return false;
  if (!choGhi[ma]) choGhi[ma] = { cu: d.so_luong };
  choGhi[ma].sl = sl;
  d.so_luong = sl;
  clearTimeout(henGhi); henGhi = setTimeout(ghiNot, CHO_GHI_MS);
  return true;
}
export const conChoGhi = () => Object.keys(choGhi).length > 0;

// Ghi các số đang chờ. Ghi hỏng thì trả số về như cũ, gọi nghe.bao + nghe.veLai.
export async function ghiNot() {
  clearTimeout(henGhi); henGhi = null;
  const viec = Object.entries(choGhi); if (!viec.length) return;
  viec.forEach(([ma]) => delete choGhi[ma]);
  if (!S.don) return;
  for (const [ma, v] of viec) {
    // Câu INSERT thêm món chưa xong mà đã UPDATE thì UPDATE không khớp dòng nào: chờ nó xong đã.
    if (dangThem[ma]) { try { await dangThem[ma]; } catch (_) { continue; } }
    try { await DL.ghiSL(S.don.id, ma, v.sl); }
    catch (e) {
      const d = S.dong.find(x => x.ma === ma); if (d) d.so_luong = v.cu;
      nghe.bao('Không lưu được số lượng: ' + (e.message || e)); nghe.veLai(ma);
    }
  }
}

// Bỏ món: gỡ ngay, xoá ngầm; hỏng thì trả món về và ném lỗi.
export async function boMon(ma) {
  const cu = S.dong.find(x => x.ma === ma); if (!cu) return false;
  delete choGhi[ma];
  S.dong = S.dong.filter(x => x.ma !== ma);
  try { await DL.boDong(S.don.id, ma); return true; }
  catch (e) { S.dong.push(cu); sapXep(S.dong); throw e; }
}

export const thuHoiDon = () => DL.thuHoi(S.don.id);
// v224e: sau khi phòng duyệt, người lên vật tư của khoa bấm "Đã nhận hàng" (ghi thiếu/sai nếu có).
export const nhanHangDuoc = (d = S.don, me = toi()) => !!d && d.trang_thai === 'da_duyet' && !d.nhan_hang_luc && duocNopDon(me);
export const daNhanHang = ghi => DL.daNhanHang(S.don.id, (ghi || '').trim());
export async function guiDon() {
  if (!S.dong.length) throw new Error('Chưa chọn món nào');
  await ghiNot();        // số lượng còn đang chờ ghi thì ghi xong rồi mới gửi
  return DL.guiDon(S.don.id, toi().id);
}
export const timHang = (q, nhom) => {
  const k = khongDau(q);
  return !k && !nhom ? Promise.resolve(null) : DL.timDM(k, nhom, GIOI_HAN_TIM);
};
export async function tenNguoiKy(donId) {
  try { const d = await DL.nguoiKy(donId); const r = Array.isArray(d) ? d[0] : d; return { tchc: r && r.tchc_ten || '', khoa: r && r.khoa_ten || '' }; }
  catch (e) { return { tchc: '', khoa: '' }; }
}

// ================================================================ phòng TCHC: kỳ, duyệt đơn, tổng hợp
export async function moQT(kyId) {
  const r = await DL.moQT(kyId);
  return { ...r, tomTat: tomTatKy(r.tinhHinh) };
}
export function tomTatKy(hang) {
  const vuot = {};
  for (const [k, ten] of [['vpp', 'VPP'], ['dchc', 'DCHC'], ['bm', 'BM']]) {
    const ds = hang.filter(h => coVuotNhom(h, k));
    if (ds.length) vuot[ten] = { so: ds.length, tien: ds.reduce((a, h) => a + oDinhMuc(h['chi_' + k], h['hm_' + k]).du, 0) };
  }
  return { cho: hang.filter(h => h.trang_thai === 'da_gui').length,
    duyet: hang.filter(h => h.trang_thai === 'da_duyet').length,
    chua: hang.filter(h => ['chua_lap', 'nhap'].includes(h.trang_thai)).length,
    tong: hang.reduce((s, h) => s + Number(h.thanh_tien || 0), 0), vuot, coVuot: Object.keys(vuot).length > 0 };
}
export const vuotCuaKhoa = h => !h ? [] : [['vpp', 'VPP'], ['dchc', 'DCHC'], ['bm', 'BM']]
  .filter(([k]) => coVuotNhom(h, k)).map(([k, n]) => ({ nhom: n, du: oDinhMuc(h['chi_' + k], h['hm_' + k]).du }));

// Phòng mở đơn một khoa. Phòng chỉ sửa số được khi khoa đã gửi (khoa hết quyền sửa) và kỳ còn mở.
export async function moDonKhoa(id, ky, laTCHC) {
  const r = await DL.moDon(id);
  if (!r) return null;
  const dong = sapXep(r.dong);
  return { don: r.don, dong, tong: dong.reduce((s, x) => s + x.so_luong * x.don_gia, 0),
    suaSLDuoc: !!laTCHC && ['da_gui', 'da_duyet'].includes(r.don.trang_thai) && !r.don.nhan_hang_luc && kyMo(ky) };
}
// Phòng sửa số lượng rồi nạp lại tình hình để cột chi phí + cảnh báo vượt định mức khớp số mới.
export async function suaSLPhong(donId, ma, v, kyId) {
  const sl = soLuong(v);
  if (!(sl > 0)) throw new Error('Số lượng phải lớn hơn 0');
  await DL.suaSLPhong(donId, ma, sl);
  return DL.tinhHinh(kyId);
}
export const BAO_CHOT = { da_duyet: 'Đã duyệt', tra_lai: 'Đã trả lại khoa', da_gui: 'Đã bỏ duyệt' };
export async function chotDon(id, tt, lyDo) {
  if (!BAO_CHOT[tt]) throw new Error('Trạng thái không hợp lệ');
  const ly = String(lyDo || '').trim();
  if (tt === 'tra_lai' && !ly) throw new Error('Ghi lý do trả lại để khoa biết sửa gì');
  await DL.chotDon(id, { trang_thai: tt, nguoi_duyet: toi().id, duyet_luc: new Date().toISOString(), ly_do_tra: tt === 'tra_lai' ? ly : null });
  return BAO_CHOT[tt];
}
export async function doiKy(ky, tt) {
  if (!['khoa', 'mo'].includes(tt)) throw new Error('Trạng thái kỳ không hợp lệ');
  const u = { trang_thai: tt };
  if (tt === 'khoa') { u.nguoi_khoa = toi().id; u.khoa_luc = new Date().toISOString(); }
  await DL.doiKy(ky.id, u);
  ky.trang_thai = tt;
  return tt === 'khoa' ? 'Đã khoá kỳ' : 'Đã mở lại kỳ';
}
// Bảng tổng hợp gửi đối tác: chia theo nhóm, cộng từng nhóm và cả ba nhóm.
export async function tongHop(kyId) {
  const data = (await DL.tongHop(kyId)) || [];
  const nhom = NHOM_MA.map(n => { const ds = data.filter(x => x.nhom === n);
    return { nhom: n, ds, tong: ds.reduce((s, x) => s + Number(x.thanh_tien), 0) }; }).filter(x => x.ds.length);
  return { data, nhom, tong: data.reduce((s, x) => s + Number(x.thanh_tien), 0) };
}
export const bangDan = data => data.map(x => [x.nhom, x.ma, x.ten, x.dvt, x.so_luong, x.don_gia, x.thanh_tien].join('\t')).join('\n');
// Phiếu cấp phát: mỗi khoa một tờ cho mỗi nhóm.
export async function phieuCapPhat(kyId) {
  const data = (await DL.phieuCapPhat(kyId)) || [];
  const bo = new Map();
  for (const r of data) {
    const k = r.khoa_phong_id + '|' + r.nhom;
    if (!bo.has(k)) bo.set(k, { khoa: r.khoa_ten, to: r.to_so, nhom: r.nhom, ds: [], tong: 0 });
    const t = bo.get(k); t.ds.push(r); t.tong += Number(r.thanh_tien);
  }
  return [...bo.values()];
}

// ================================================================ danh mục và giá theo kỳ
export const moGia = (kyId, caNgung) => DL.moGia(kyId, caNgung);
export function locGia(ds, { q, nhom, chiDoi }) {
  const k = khongDau(q);
  return ds.filter(x => (!k || khongDau(x.ten).includes(k) || khongDau(x.ma).includes(k))
    && (!nhom || x.nhom === nhom) && (!chiDoi || x.nguon === 'sua'));
}
export const demGia = ds => ({ doi: ds.filter(x => x.nguon === 'sua').length, trong: ds.filter(x => !Number(x.don_gia)).length });
export const chenhGia = x => { const g = Number(x.don_gia), t = x.gia_truoc == null ? null : Number(x.gia_truoc);
  return (t != null && g && g !== t) ? g - t : null; };
export async function luuGia(kyId, dong, v) {
  const g = donGia(v);
  if (!(g >= 0)) throw new Error('Đơn giá không hợp lệ');
  await DL.datGia(kyId, dong.ma, g);
  dong.don_gia = g; dong.nguon = 'sua';
  return g;
}
// Thêm món vào danh mục. Trùng tên thì máy chủ báo "trùng tên" — giao diện hỏi "Vẫn thêm" (ep=true).
export async function themMonDM({ ten, nhom, dvt, gia }, ep) {
  ten = String(ten || '').trim();
  if (!ten) throw new Error('Chưa có tên hàng');
  return DL.themMon(ten, nhom, dvt, Number(gia || 0), ep);
}
export const laTrungTen = e => /trùng tên/.test((e && e.message) || '');
export const datDangDung = (ma, dangDung) => DL.datDangDung(ma, dangDung);

// ================================================================ số thành chữ (phiếu cấp phát)
// Viết theo cách ghi trên phiếu giấy đang dùng: "…bốn mươi mốt nghìn đồng chẵn".
const DV = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function baSo(n, daiHon) {             // 0..999, daiHon = có nhóm lớn hơn đứng trước
  const t = Math.floor(n / 100), c = Math.floor(n % 100 / 10), d = n % 10;
  const r = [];
  if (t || daiHon) r.push(DV[t] + ' trăm');
  if (c > 1) { r.push(DV[c] + ' mươi'); if (d === 1) r.push('mốt'); else if (d === 4) r.push('tư'); else if (d === 5) r.push('lăm'); else if (d) r.push(DV[d]); }
  else if (c === 1) { r.push('mười'); if (d === 5) r.push('lăm'); else if (d) r.push(DV[d]); }
  else if (d) { if (t || daiHon) r.push('lẻ'); r.push(DV[d]); }
  return r.join(' ');
}
export function docSo(n) {
  n = Math.round(Number(n) || 0);
  if (n === 0 || !Number.isFinite(n)) return 'Không đồng';   // 1.2.0: Infinity làm vòng chia nhóm không dừng
  if (n < 0) return 'Âm ' + docSo(-n).toLowerCase();
  const DON = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ', ' triệu tỷ'];   // 1.2.0: đủ tới triệu tỷ (số lớn nhất JS giữ đúng ~9 nghìn triệu tỷ)
  const nhom = []; let x = n;
  while (x > 0) { nhom.push(x % 1000); x = Math.floor(x / 1000); }
  const r = [];
  for (let i = nhom.length - 1; i >= 0; i--) { if (nhom[i] === 0) continue; r.push(baSo(nhom[i], i < nhom.length - 1) + DON[i]); }
  const s = r.join(' ').replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng chẵn';
}

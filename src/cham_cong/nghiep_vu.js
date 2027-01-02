// LỚP NGHIỆP VỤ — Chấm công (2.16.0). Tính công, phiên trực, làm thêm giờ, ABC, dựng tệp Excel.
// Không đụng màn hình, không gọi máy chủ trực tiếp (chỉ qua du_lieu.js). Mọi số công, hệ số, ngưỡng lấy từ danh mục máy chủ.
import * as DL from './du_lieu.js';
import * as KH from './nghiep_vu_ky_hieu.js';
import { TH_NGAN, p2, pd, add, iso } from '../chung/ngay.js';

export const PHIEN = [['', 'Không trực'], ['24', '24/24'], ['12', '12/24'], ['nv', 'Ngoại viện']];   // ô I, T chọn Ngoại viện = INV, TNV
const lam1 = x => Math.floor(Math.round(x * 1000) / 100) / 10;   // cắt còn 1 số lẻ như bảng mẫu (19 giờ × 1,5 ÷ 8 = 3,5)
export const so = x => x == null || x === '' ? '' : String(Math.round(x * 10) / 10).replace('.', ',');

// ---------- Tháng ----------
export const dauThang = s => s.slice(0, 7) + '-01';
export const thangTruoc = s => { const d = pd(dauThang(s)); d.setMonth(d.getMonth() - 1); return iso(d); };
export const thangSau = s => { const d = pd(dauThang(s)); d.setMonth(d.getMonth() + 1); return iso(d); };
export const tenThang = s => p2(pd(s).getMonth() + 1) + '/' + pd(s).getFullYear();

// ---------- Mở bảng: dựng mô hình cho giao diện ----------
export function dungBang(r) {
  const dm = r.dm, kh = Object.fromEntries(dm.ky_hieu.map(k => [k.ma, k]));
  const nk = {};
  (dm.nhom_ky_hieu || []).forEach(x => { (nk[x.nhom_cong_ma] = nk[x.nhom_cong_ma] || {})[x.ky_hieu_ma] = x; });
  const le = Object.fromEntries((r.ngay_le || []).map(x => [x.ngay, x.ten]));
  const o = {}, lt = {}, abc = {};
  r.o.forEach(x => { o[x.n + '|' + x.d] = x; });
  r.lam_them.forEach(x => { lt[x.n + '|' + x.d] = +x.g; });
  r.abc.forEach(x => { abc[x.n] = x; });
  const ngay = [];
  for (let d = r.bang.thang; d <= r.bang.den; d = add(d, 1)) {
    const t = pd(d).getDay();
    ngay.push({ ngay: d, so: +d.slice(8), thu: TH_NGAN[t], loai: le[d] ? 'le' : t === 6 ? 't7' : t === 0 ? 'cn' : 'thuong', le: le[d] || '' });
  }
  return { bang: r.bang, khoa: r.khoa, quyen: r.quyen, nguoi: r.nguoi, o, lt, abc, ngay, dm, kh, nk, ts: dm.tham_so,
    nhomMa: Object.fromEntries(dm.nhom.map(n => [n.ma, n])), kiem: KH.dungKiem(r) };
}
export async function moBang(khoaId, thang) { return dungBang(await DL.moBang(khoaId, dauThang(thang))); }
export const dsBang = thang => DL.dsBang(dauThang(thang));

export const daKhoa = S => S.bang.trang_thai === 'da_xac_nhan';
export const suaDuoc = S => !daKhoa(S) && (S.quyen.cham || S.quyen.xac_nhan);
// 2.17.0: chấm ABC theo quyền riêng (trưởng khoa/phòng hoặc người được giao); điểm ABC chỉ người của khoa/phòng thấy.
export const chamAbcDuoc = S => !daKhoa(S) && !!(S.quyen.abc ?? S.quyen.xac_nhan);
export const xemAbc = S => !!(S.quyen.xem_abc ?? true);
export const moLaiDuoc = S => daKhoa(S) && !!S.quyen.xac_nhan;

// ---------- Công một ô ----------
// Số công của một ô theo loại ngày: ưu tiên số riêng của ca (viện phí CN ½ công), rồi số riêng của nhóm, rồi số chung của ký hiệu.
export function congO(S, o, nguoi, loai) {
  if (!o || !o.k || nguoi.cham_theo_gio) return 0;
  if (o.c != null) return +o.c;
  const k = S.kh[o.k]; if (!k) return 0;
  const rieng = (S.nk[nguoi.nhom_cong] || {})[o.k], cot = 'cong_' + loai;
  let v = +((rieng || k)[cot]);
  if (o.l && +k.cong_lan_banh && (loai === 'thuong' || loai === 'le')) v += +k.cong_lan_banh;
  return v;
}
// 3.0.0 (anh Linh 30/12): ô I hoặc T chọn Ngoại viện = trực viện 24 giờ kèm ngoại viện (INV): giữ công trực viện, đếm cả 24/24 và NV.
export const laINV = o => !!o && o.p === 'nv' && (o.k === 'I' || o.k === 'T');
// Chữ hiện trong ô: ký hiệu + dấu trực (XT, XNV, BT, INV…); người chấm theo giờ hiện số giờ.
export function chuO(o, nguoi) {
  if (!o) return '';
  if (nguoi && nguoi.cham_theo_gio && o.g != null && (!o.k || o.k === 'X')) return so(o.g);
  const k = o.k || '', p = o.p;
  if (!p) return k + (o.g != null ? ' ' + so(o.g) : '');
  if (laINV(o) || (k === "I'" && p === 'nv')) return k + 'NV';   // 3.0.0: INV, TNV; I' kèm ngoại viện: I'NV
  if (['T', 'I', 'TC', 'TP', 'Tˣ'].includes(k)) return k;
  if (k === 'X' && p === 'nv') return 'XNV';
  if (!k) return p === 'nv' ? 'NV' : 'T';
  return k + 'T';
}

// ---------- Tổng một người ----------
export function tongNguoi(S, nguoi) {
  const t = { cong: 0, gio: 0, p24: 0, p12: 0, nv: 0, p: 0, lanBanh: 0, vang: 0, tru: 0, ngayCC: 0, dem: {} };
  S.ngay.forEach(n => {
    const o = S.o[nguoi.id + '|' + n.ngay]; if (!o) return;
    t.cong += congO(S, o, nguoi, n.loai);
    if (o.g != null) t.gio += +o.g;
    if (o.p === '24' || laINV(o)) t.p24++; else if (o.p === '12') t.p12++;
    if (o.p === 'nv') t.nv++;
    if (o.l) t.lanBanh++;
    if (o.k) {
      t.dem[o.k] = (t.dem[o.k] || 0) + 1;
      const k = S.kh[o.k];
      if (k) { if (k.la_phep_nam) t.p++; if (k.tinh_vang) t.vang++; t.tru += +k.tru_chuyen_can; if (!(+k.tru_chuyen_can > 0)) t.ngayCC++; }
    }
  });
  t.cong = Math.round(t.cong * 10) / 10; t.gio = Math.round(t.gio * 10) / 10;
  t.tienGio = nguoi.cham_theo_gio ? Math.round(t.gio * +S.ts.don_gia_gio_hop_dong) : 0;
  return t;
}

// ---------- Làm thêm giờ ----------
// Số công = Σ giờ × hệ số (thường 150%, cuối tuần 200%, lễ tết 300%) ÷ giờ một công, cắt 1 số lẻ.
export const heSoLamThem = (S, loai) => +S.ts[loai === 'le' ? 'he_so_lam_them_le' : loai === 'thuong' ? 'he_so_lam_them_thuong' : 'he_so_lam_them_cuoi_tuan'];
export function lamThemNguoi(S, nguoi) {
  let gio = 0, quyDoi = 0;
  S.ngay.forEach(n => { const g = S.lt[nguoi.id + '|' + n.ngay]; if (g) { gio += g; quyDoi += g * heSoLamThem(S, n.loai); } });
  return { gio: Math.round(gio * 10) / 10, cong: lam1(quyDoi / +S.ts.gio_mot_cong) };
}

// ---------- Xét ABC tháng (QĐ 813/QĐ-CSDT) ----------
// Chuyên cần (Điều 6): tài xế, người có ca trực trong tháng 30; hành chính = số ngày đi làm, tối đa 30 (ngày phép, lễ, việc riêng tính như đi làm;
// ngày ký hiệu có điểm trừ chuyên cần như ốm, thai sản, không lương không tính); vắng chế độ/không lương từ ngưỡng thì không xét; tổng tối đa 100.
export function abcNguoi(S, nguoi, t = tongNguoi(S, nguoi)) {
  // 2.17.0: chưa chấm thì để sẵn điểm tối đa (thực hiện nhiệm vụ 20, hoàn thành nhiệm vụ 50); người chấm sửa tay để trừ.
  const a = S.abc[nguoi.id] || {}, ch = a.ch == null ? +S.ts.diem_chap_hanh : +a.ch, cm = a.cm == null ? +S.ts.diem_chuyen_mon : +a.cm;
  // 3.0.1 (anh Linh 30/12): "Nghỉ phép đâu có trừ, nghỉ ốm có trừ"; "Ông nào có trực chuyên cần cho 30 hết đi, còn hành chính vẫn đếm ngày đi làm".
  const maxCC = +S.ts.diem_chuyen_can, coTruc = nguoi.nhom_cong === 'tai_xe' || t.p24 + t.p12 + t.nv > 0;
  const chuyenCan = coTruc ? maxCC : Math.min(maxCC, t.ngayCC);
  const nhom = S.nhomMa[nguoi.nhom_cong] || { so_ngay_tuan: 7 };
  const khongXep = t.vang >= +S.ts.ngay_vang_khong_xep_loai;
  const tong = ch == null || cm == null ? null : Math.min(100, Math.round((ch + cm + chuyenCan) * 10) / 10);
  let hang = '';
  if (khongXep) hang = 'Không xét';
  else if (tong != null) {
    const h = S.dm.hang.filter(x => x.so_ngay_tuan === nhom.so_ngay_tuan).sort((x, y) => y.diem_tu - x.diem_tu).find(x => tong >= +x.diem_tu);
    hang = h ? h.hang : 'Không xét';
  }
  return { chapHanh: ch, chuyenMon: cm, chuyenCan, tong, hang, soNgayTuan: nhom.so_ngay_tuan, ghiChu: a.gc || '' };
}
// Điều 5 QĐ 813: hoàn thành 100% = 50; 95–99% = 40; 90–94% = 30; 85–89% = 20; dưới 85% = 0.
export const MUC_CM = [50, 40, 30, 20, 0];
export const TEN_MUC_CM = ['Hoàn thành nhiệm vụ 100%', 'Hoàn thành nhiệm vụ từ 95 - 99%', 'Hoàn thành nhiệm vụ từ 90 - 94%', 'Hoàn thành nhiệm vụ từ 85 - 89%', 'Hoàn thành nhiệm vụ dưới 85%'];
export function kiemDiem(S, ch, cm) {
  const n = v => v === '' || v == null ? null : Number(String(v).replace(',', '.'));
  const a = n(ch), b = n(cm);
  // Điều 4 QĐ 813: trừ từ 01 đến 04 điểm mỗi nhiệm vụ, nên điểm là số nguyên.
  if (a != null && (isNaN(a) || a < 0 || a > +S.ts.diem_chap_hanh || !Number.isInteger(a))) return 'Điểm Điều 4 là số nguyên từ 0 đến ' + so(+S.ts.diem_chap_hanh);
  if (b != null && !MUC_CM.includes(b)) return 'Điểm chuyên môn chỉ 50, 40, 30, 20 hoặc 0';
  return null;
}
export const docSo = v => v === '' || v == null ? null : Number(String(v).replace(',', '.'));

// ---------- Cộng cả khoa ----------
export function tongKhoa(S) {
  const c = { cong: 0, gio: 0, p24: 0, p12: 0, nv: 0, p: 0, ngay: {} };
  S.nguoi.forEach(n => {
    const t = tongNguoi(S, n);
    ['cong', 'gio', 'p24', 'p12', 'nv', 'p'].forEach(k => { c[k] += t[k]; });
    S.ngay.forEach(d => { const o = S.o[n.id + '|' + d.ngay]; if (o && (o.k || o.p || o.g != null)) c.ngay[d.ngay] = (c.ngay[d.ngay] || 0) + 1; });
  });
  c.cong = Math.round(c.cong * 10) / 10; c.gio = Math.round(c.gio * 10) / 10;
  return c;
}

// ---------- Ghi ----------
export function kiemO(S, nguoi, v) {
  if (v.ky_hieu && !S.kh[v.ky_hieu]) return 'Ký hiệu không có trong danh mục';
  const g = docSo(v.so_gio);
  if (g != null && (isNaN(g) || g < 0.5 || g > 24)) return 'Số giờ từ 0,5 đến 24';   // 1.0.1: trước chỉ chặn ≤ 0, lọt 0,1–0,4
  if (g != null && !nguoi.cham_theo_gio) return 'Người này không chấm theo giờ';
  return null;
}
export async function ghiO(S, nguoi, ngay, v) {
  const loi = kiemO(S, nguoi, v) || (v.tu_dong ? null : KH.loiChan(S, ngay, v.ky_hieu)); if (loi) throw new Error(loi);
  await DL.ghiO(S.bang.id, [{ nguoi_id: nguoi.id, ngay, ky_hieu: v.ky_hieu || null, phien: v.phien || null,
    so_gio: docSo(v.so_gio), lan_banh: !!v.lan_banh, tu_dong: !!v.tu_dong }]);
}
// Chép một ô cho nhiều ngày (cùng người).
export async function ghiNhieuNgay(S, nguoi, ngays, v) {
  const loi = kiemO(S, nguoi, v) || (v.tu_dong ? null : KH.loiChanNhieuNgay(S, ngays, v.ky_hieu)); if (loi) throw new Error(loi);
  await DL.ghiO(S.bang.id, ngays.map(ngay => ({ nguoi_id: nguoi.id, ngay, ky_hieu: v.ky_hieu || null, phien: v.phien || null,
    so_gio: docSo(v.so_gio), lan_banh: !!v.lan_banh, tu_dong: !!v.tu_dong })));
}
export async function ghiLamThem(S, nguoi, ngay, gio) {
  const g = docSo(gio);
  if (g != null && (isNaN(g) || g < 0 || g > 24)) throw new Error('Số giờ làm thêm từ 0 đến 24');
  const loi = KH.loiLamThem(S, nguoi, ngay, g || 0); if (loi) throw new Error(loi);
  await DL.ghiLamThem(S.bang.id, [{ nguoi_id: nguoi.id, ngay, so_gio: g || 0 }]);
}
export async function ghiAbc(S, ds) {
  for (const x of ds) { const loi = kiemDiem(S, x.chap_hanh, x.chuyen_mon); if (loi) throw new Error(loi); }
  await DL.ghiAbc(S.bang.id, ds.map(x => ({ nguoi_id: x.nguoi_id, chap_hanh: docSo(x.chap_hanh), chuyen_mon: docSo(x.chuyen_mon), ghi_chu: x.ghi_chu || null })));
}
export const xacNhan = S => DL.xacNhan(S.bang.id);
// 3.0.0: nhật ký sửa ô (mới trước), ô lệch toàn viện.
const chuNk = x => !x ? 'Theo lịch trực' : (x.k || '') + (x.p ? '/' + ({ 24: '24/24', 12: '12/24', nv: 'NV' }[x.p] || x.p) : '') + (x.g != null ? ' ' + so(x.g) + ' giờ' : '') || 'Trống';
export async function nhatKy(S) {
  return (await DL.nhatKy(S.bang.id)).map(x => ({ ten: x.ten, ngay: x.d, cu: x.cu ? chuNk(x.cu) + (x.cu.t ? '' : ' (theo lịch)') : 'Trống', moi: chuNk(x.moi), nguoiSua: x.nguoi_sua || '', luc: x.luc }));
}
export const lechToanVien = thang => DL.lechToanVien(dauThang(thang));

export const moLai = S => DL.moLai(S.bang.id);
export const luuNguoi = (nguoi, nhom, theoGio) => DL.luuNguoi(nguoi.id, nhom, !!theoGio);
export const dsNgayLe = nam => DL.dsNgayLe(nam);
// 3.0.2 (anh Linh 30/12): ngày đã nhập thì báo trùng, không ghi đè; máy chủ chặn cùng câu (ngay_le_luu).
export function luuNgayLe(ngay, ten, daCo = []) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay || '')) throw new Error('Chưa chọn ngày');
  if (!(ten || '').trim()) throw new Error('Chưa nhập tên ngày lễ');
  if (daCo.some(x => x.ngay === ngay)) throw new Error('Ngày lễ đã có');
  return DL.luuNgayLe(ngay, ten.trim(), false);
}
export const xoaNgayLe = ngay => DL.luuNgayLe(ngay, null, true);
export function luuDanhMuc(loai, ds) {
  const bad = ds.find(x => Object.entries(x).some(([k, v]) => !['ma', 'hang', 'so_ngay_tuan'].includes(k) && (v === '' || v == null || isNaN(+v) || +v < 0)));
  if (bad) throw new Error('Số không hợp lệ ở dòng ' + (bad.ma || bad.hang));
  return DL.luuDanhMuc(loai, ds);
}

// ---------- Xuất Excel theo mẫu bảng chấm công hiện tại ----------
const COT_NGAY = 2;   // cột A = TT, B = Họ tên, C.. = ngày
function tenCot(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
// Một trang "Chấm công" của một khoa. Trả { ten, rows, merges, cols }; ô là { v, s } (s: kiểu, xem STYLE).
export function trangChamCong(S) {
  const N = S.ngay.length, cTong = COT_NGAY + N, w = cTong + 10;
  const r = [], merges = [];
  const dong = () => Array.from({ length: w }, () => null);
  // 3.0.1 (anh Linh 30/12): bảng công cấp bệnh viện, tiêu đề dòng đầu tên bệnh viện, dòng dưới tên khoa/phòng.
  const r1 = dong(); r1[0] = { v: TEN_BV, s: 4 }; r.push(r1);
  const r2 = dong(); r2[0] = { v: S.khoa.ten, s: 4 }; r.push(r2);
  const r3 = dong(); r3[0] = { v: 'BẢNG CHẤM CÔNG', s: 6 }; r.push(r3); merges.push(`A3:${tenCot(w - 1)}3`);
  const t = pd(S.bang.thang);
  const r4 = dong(); r4[0] = { v: `Tháng ${p2(t.getMonth() + 1)} Năm ${t.getFullYear()}`, s: 7 }; r.push(r4); merges.push(`A4:${tenCot(w - 1)}4`);
  const h1 = dong(), h2 = dong();
  h1[0] = { v: 'TT', s: 1 }; h1[1] = { v: 'HỌ TÊN', s: 1 }; h2[0] = { v: '', s: 1 }; h2[1] = { v: '', s: 1 };
  merges.push('A5:A6', 'B5:B6');
  S.ngay.forEach((n, i) => { h1[COT_NGAY + i] = { v: n.so, s: n.loai === 'thuong' ? 1 : 8 }; h2[COT_NGAY + i] = { v: n.thu, s: n.loai === 'thuong' ? 1 : 8 }; });
  const tieu = ['SỐ CÔNG', 'SỐ GIỜ', 'C. TRỰC', '', '', 'P', 'XÉT ABC', '', '', ''];
  const tieu2 = ['', '', '24/24', '12/24', 'NV', '', 'A', 'B', 'C', 'KK'];
  tieu.forEach((v, i) => { h1[cTong + i] = { v, s: 1 }; h2[cTong + i] = { v: tieu2[i], s: 1 }; });
  [0, 1, 5].forEach(i => merges.push(`${tenCot(cTong + i)}5:${tenCot(cTong + i)}6`));
  merges.push(`${tenCot(cTong + 2)}5:${tenCot(cTong + 4)}5`, `${tenCot(cTong + 6)}5:${tenCot(cTong + 9)}5`);
  r.push(h1, h2);
  S.nguoi.forEach((n, i) => {
    const d = dong(), tg = tongNguoi(S, n), a = abcNguoi(S, n, tg);
    d[0] = { v: i + 1, s: 2 }; d[1] = { v: n.ho_ten, s: 3 };
    S.ngay.forEach((x, j) => { d[COT_NGAY + j] = { v: chuO(S.o[n.id + '|' + x.ngay], n), s: x.loai === 'thuong' ? 2 : 5 }; });
    const vals = [n.cham_theo_gio ? '' : tg.cong, tg.gio || '', tg.p24 || '', tg.p12 || '', tg.nv || '', tg.p || ''];
    vals.forEach((v, k) => { d[cTong + k] = { v, s: 2 }; });
    ['A', 'B', 'C', 'KK'].forEach((h, k) => { d[cTong + 6 + k] = { v: a.hang === h ? 'x' : '', s: 2 }; });
    r.push(d);
  });
  const c = tongKhoa(S), dc = dong();
  dc[0] = { v: '', s: 1 }; dc[1] = { v: 'CỘNG', s: 1 };
  S.ngay.forEach((x, j) => { dc[COT_NGAY + j] = { v: c.ngay[x.ngay] || '', s: 1 }; });
  [c.cong, c.gio || '', c.p24 || '', c.p12 || '', c.nv || '', c.p || '', '', '', '', ''].forEach((v, k) => { dc[cTong + k] = { v, s: 1 }; });
  r.push(dc, dong());
  const ky = dong(); ky[1] = { v: S.khoa.loai === 'khoa' ? 'TRƯỞNG KHOA' : 'TRƯỞNG PHÒNG', s: 9 }; ky[cTong] = { v: 'LẬP BẢNG', s: 9 }; r.push(ky);
  const cols = [5, 26, ...S.ngay.map(() => 4.6), 8, 7, 6, 6, 6, 5, 4, 4, 4, 4];
  return { ten: S.khoa.ten, rows: r, merges, cols };
}
export function trangLamThem(S) {
  const N = S.ngay.length, cTong = COT_NGAY + N, w = cTong + 3, r = [], merges = [];
  const dong = () => Array.from({ length: w }, () => null);
  const t = pd(S.bang.thang);
  [[TEN_BV, 4], [S.khoa.ten, 4], ['BẢNG CHẤM CÔNG LÀM THÊM GIỜ', 6],
    [`Tháng ${p2(t.getMonth() + 1)} Năm ${t.getFullYear()}`, 7]].forEach(([v, s], i) => {
    const d = dong(); d[0] = { v, s }; r.push(d); if (s !== 4) merges.push(`A${i + 1}:${tenCot(w - 1)}${i + 1}`);
  });
  const h = dong(); h[0] = { v: 'TT', s: 1 }; h[1] = { v: 'HỌ TÊN', s: 1 };
  S.ngay.forEach((n, i) => { h[COT_NGAY + i] = { v: n.so, s: n.loai === 'thuong' ? 1 : 8 }; });
  h[cTong] = { v: 'TỔNG SỐ GIỜ', s: 1 }; h[cTong + 1] = { v: 'SỐ CÔNG', s: 1 }; h[cTong + 2] = { v: 'KÝ', s: 1 }; r.push(h);
  let i = 0;
  S.nguoi.forEach(n => {
    const lt = lamThemNguoi(S, n); if (!lt.gio) return;
    const d = dong(); d[0] = { v: ++i, s: 2 }; d[1] = { v: n.ho_ten, s: 3 };
    S.ngay.forEach((x, j) => { const g = S.lt[n.id + '|' + x.ngay]; d[COT_NGAY + j] = { v: g ? g : '', s: x.loai === 'thuong' ? 2 : 5 }; });
    d[cTong] = { v: lt.gio, s: 2 }; d[cTong + 1] = { v: lt.cong, s: 2 }; d[cTong + 2] = { v: '', s: 2 }; r.push(d);
  });
  r.push(dong());
  const ky = dong(); ky[1] = { v: 'TRƯỞNG KHOA', s: 9 }; ky[cTong] = { v: 'LẬP BẢNG', s: 9 }; r.push(ky);
  return { ten: 'Làm thêm ' + S.khoa.ten, rows: r, merges, cols: [5, 26, ...S.ngay.map(() => 4.6), 10, 8, 10] };
}
// Trang "Xét ABC" một khoa/phòng để trình ký, theo mẫu "Bảng chấm điểm thi đua và xếp hạng A, B, C, K" của bệnh viện (QĐ 440):
// I/ người làm 6–7 ngày/tuần, II/ người làm 5 ngày/tuần; Điều 4, Điều 6, Điều 5 (5 mức), điểm trừ Điều 12, 13, tổng, hạng, ký tên.
export function trangAbc(S) {
  const w = 22, r = [], merges = [], dong = () => Array.from({ length: w }, () => null), t = pd(S.bang.thang), ts = S.ts;
  const o = (v, s = 2) => ({ v, s });
  const tieu = (v, s) => { const d = dong(); d[0] = o(v, s); r.push(d); merges.push(`A${r.length}:${tenCot(w - 1)}${r.length}`); };
  [[TEN_BV, 4], [(S.khoa.ten_vb || S.khoa.ten).toUpperCase(), 4]].forEach(([v, s]) => { const d = dong(); d[0] = o(v, s); r.push(d); });
  tieu(`BẢNG CHẤM ĐIỂM THI ĐUA VÀ XẾP HẠNG A, B, C, K THÁNG ${p2(t.getMonth() + 1)} NĂM ${t.getFullYear()}`, 6);
  tieu('(Căn cứ Quyết định số 813/QĐ-CSDT ngày 04/12/2025 của Tổng Giám đốc Công ty)', 7);
  const nhom = [[7, 'I/', 'Đối với Người lao động làm việc từ 6-7 ngày trong tuần'], [5, 'II/', 'Đối với Người lao động làm việc từ 5 ngày trong tuần']];
  nhom.forEach(([sn, so_, ten]) => {
    const ds = S.nguoi.filter(n => (S.nhomMa[n.nhom_cong] || { so_ngay_tuan: 7 }).so_ngay_tuan === sn);
    if (!ds.length) return;
    const h = S.dm.hang.filter(x => x.so_ngay_tuan === sn).sort((x, y) => y.diem_tu - x.diem_tu);
    const nguong = h.map((x, i) => `${x.hang} từ ${so(+x.diem_tu)}${i ? ' - ' + so(+h[i - 1].diem_tu - 1) : ''} điểm${i ? '' : ' trở lên'}`);
    const r0 = dong(); r0[0] = o(so_, 4); r0[1] = o(ten, 4); r.push(r0);
    const h1 = dong(), h2 = dong(), i1 = r.length + 1, i2 = i1 + 1;
    [['TT', 0], ['HỌ VÀ TÊN', 1], ['Mã số nhân viên', 2], [`Điều 4: Thực hiện 5 nhiệm vụ (${so(+ts.diem_chap_hanh)} điểm)`, 3],
      [`Điều 6: Thực hiện chuyên cần (tối đa ${so(+ts.diem_chuyen_can)} điểm)`, 4]].forEach(([v, c]) => { h1[c] = o(v, 1); h2[c] = o('', 1); merges.push(`${tenCot(c)}${i1}:${tenCot(c)}${i2}`); });
    h1[5] = o(`Điều 5: Thực hiện nhiệm vụ chuyên môn (${so(+ts.diem_chuyen_mon)} điểm)`, 1); merges.push(`F${i1}:J${i1}`);
    TEN_MUC_CM.forEach((v, k) => { h2[5 + k] = o(`${v} (${MUC_CM[k]} điểm)`, 1); if (k) h1[5 + k] = o('', 1); });
    h1[10] = o('Điều 12: Nghỉ vượt chế độ', 1); h1[12] = o('Điều 13: Nghỉ không lý do', 1); merges.push(`K${i1}:L${i1}`, `M${i1}:O${i1}`);
    ['Nghỉ 1 ngày/năm (-2 điểm)', 'Nghỉ 2 ngày/năm (-4 điểm)', 'Nghỉ 1 ngày (-30 điểm)', 'Nghỉ 2 ngày (-60 điểm)', 'Nghỉ từ 3 - 4 ngày không xếp hạng cả năm']
      .forEach((v, k) => { h2[10 + k] = o(v, 1); if (![0, 2].includes(k)) h1[10 + k] = o('', 1); });
    h1[15] = o('Tổng số điểm', 1); h2[15] = o('', 1); merges.push(`P${i1}:P${i2}`);
    h1[16] = o('XẾP HẠNG', 1); merges.push(`Q${i1}:U${i1}`);
    [...nguong, `Không xét dưới ${so(+h[h.length - 1].diem_tu)} điểm`].forEach((v, k) => { h2[16 + k] = o(v, 1); if (k) h1[16 + k] = o('', 1); });
    h1[21] = o('Cá nhân ký tên', 1); h2[21] = o('', 1); merges.push(`V${i1}:V${i2}`);
    r.push(h1, h2);
    const dem = {};
    ds.forEach((n, i) => {
      const a = abcNguoi(S, n), d = dong();
      [i + 1, n.ho_ten, n.ma_nv || '', a.chapHanh, a.chuyenCan].forEach((v, k) => { d[k] = o(v, k === 1 ? 3 : 2); });
      MUC_CM.forEach((m, k) => { d[5 + k] = o(a.chuyenMon === m ? m : '', 2); });
      for (let k = 10; k < 15; k++) d[k] = o('', 2);
      d[15] = o(a.tong ?? '', 2);
      const vt = h.findIndex(x => x.hang === a.hang), cot = vt >= 0 ? vt : h.length;
      for (let k = 0; k <= h.length; k++) d[16 + k] = o(k === cot ? (vt >= 0 ? a.hang : 'x') : '', 2);
      dem[cot] = (dem[cot] || 0) + 1;
      d[21] = o('', 2); r.push(d);
    });
    const tg = dong(); tg[1] = o('Tổng', 1); for (let k = 0; k <= h.length; k++) tg[16 + k] = o(dem[k] ? String(dem[k]).padStart(2, '0') : '', 1); r.push(tg, dong());
  });
  const ky = dong(); ky[1] = o('GIÁM ĐỐC', 9); ky[8] = o(S.khoa.ten, 9); ky[16] = o('NGƯỜI LẬP BẢNG', 9); r.push(ky);
  return { ten: 'ABC ' + S.khoa.ten, rows: r, merges, cols: [5, 26, 10, 12, 12, 11, 11, 11, 11, 11, 9, 9, 9, 9, 11, 8, 8, 8, 8, 8, 8, 12] };
}
// ---------- Bản in (PDF) theo mẫu giấy của khoa (3.0.0) ----------
export const TEN_BV = 'BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG';
// Dữ liệu cho bản in: cột ngày kèm thứ, mỗi người một dòng (ô theo chữ hiện trên bảng), số công, số giờ, phiên trực kèm ký hiệu
// (vd 7 T, 1 I), NV, P, hạng ABC. Giao diện chỉ dựng trang in từ đây.
export function duLieuIn(S, nguoiLap) {
  const t = pd(S.bang.thang), coGio = S.nguoi.some(n => n.cham_theo_gio), xemHang = xemAbc(S);
  const kyTruc = (n, p) => {
    const d = {};
    S.ngay.forEach(x => { const o = S.o[n.id + '|' + x.ngay]; if (o && o.k && (o.p === p || (p === '24' && laINV(o)))) d[o.k] = (d[o.k] || 0) + 1; });
    return Object.entries(d).map(([k, v]) => v + ' ' + k).join(', ');
  };
  const dong = S.nguoi.map((n, i) => {
    const tg = tongNguoi(S, n), a = xemHang ? abcNguoi(S, n, tg) : { hang: '' };
    return { stt: i + 1, ten: n.ho_ten, chucDanh: n.chuc_danh || '', o: S.ngay.map(x => chuO(S.o[n.id + '|' + x.ngay], n)),
      cong: n.cham_theo_gio ? '' : so(tg.cong), gio: so(tg.gio || ''), p24: tg.p24 || '', k24: kyTruc(n, '24'), p12: tg.p12 || '', k12: kyTruc(n, '12'),
      nv: tg.nv || '', p: tg.p || '', hang: a.hang };
  });
  const c = tongKhoa(S);
  return { benhVien: TEN_BV, khoa: S.khoa.ten, laKhoa: S.khoa.loai === 'khoa', thang: p2(t.getMonth() + 1), nam: t.getFullYear(), coGio, xemHang,
    ngay: S.ngay.map(x => ({ so: p2(x.so), thu: x.thu, nghi: x.loai !== 'thuong' })), dong,
    cong: { cong: so(c.cong), gio: so(c.gio || ''), p24: c.p24 || '', p12: c.p12 || '', nv: c.nv || '', p: c.p || '' },
    nguoiXacNhan: daKhoa(S) ? S.bang.nguoi_xac_nhan || '' : '', nguoiLap: nguoiLap || '' };
}
export const tenTep = (S, toanVien) => `Bang cham cong ${toanVien ? 'toan vien' : S.khoa.ten} ${tenThang(S.bang.thang).replace('/', '-')}.xlsx`;
// Một khoa: trang chấm công + trang làm thêm giờ (nếu có) + trang xét ABC (nếu được thấy). Toàn viện: mỗi khoa các trang như vậy.
export function xuatExcel(dsS) {
  const trang = [];
  dsS.forEach(S => {
    trang.push(trangChamCong(S));
    if (S.nguoi.some(n => lamThemNguoi(S, n).gio)) trang.push(trangLamThem(S));
    if (S.quyen.xem_abc === true && S.nguoi.length) trang.push(trangAbc(S));
  });
  return dungXlsx(trang);
}
// Toàn viện: mở các khoa, mỗi lúc 4 khoa cùng hỏi (1.0.2; trước hỏi lần lượt), giữ đúng thứ tự khoa, rồi dựng 1 tệp.
export async function moToanVien(dsKhoa, thang, cungLuc = 4) {
  const kq = new Array(dsKhoa.length); let i = 0;
  const chay = async () => { while (i < dsKhoa.length) { const j = i++; kq[j] = await moBang(dsKhoa[j].id, thang); } };
  await Promise.all(Array.from({ length: Math.min(cungLuc, dsKhoa.length) }, chay));
  return kq;
}

// ---- Tệp .xlsx tối thiểu (zip không nén + XML), không cần thư viện ngoài ----
const STYLE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font><font><i/><sz val="11"/><name val="Times New Roman"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EDE9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="10">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="2" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function xmlTrang(t) {
  const rows = t.rows.map((d, i) => `<row r="${i + 1}">${d.map((c, j) => {
    if (!c) return '';
    const ref = tenCot(j) + (i + 1), s = c.s ? ` s="${c.s}"` : '';
    if (typeof c.v === 'number') return `<c r="${ref}"${s}><v>${c.v}</v></c>`;
    return c.v === '' ? `<c r="${ref}"${s}/>` : `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(c.v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  const cols = `<cols>${t.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`;
  const mg = t.merges.length ? `<mergeCells count="${t.merges.length}">${t.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${cols}<sheetData>${rows}</sheetData>${mg}<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
const tenTrang = (ten, dung) => { let b = ten.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Trang', s = b, i = 2; while (dung.has(s)) s = b.slice(0, 28) + ' ' + i++; dung.add(s); return s; };
export function dungXlsx(trang) {
  const dung = new Set(), ten = trang.map(t => tenTrang(t.ten, dung));
  const tep = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${trang.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${ten.map((t, i) => `<sheet name="${xmlEsc(t)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${trang.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${trang.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLE],
    ...trang.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, xmlTrang(t)])];
  return zipKhongNen(tep);
}
let BANG_CRC = null;
function crc32(b) {
  if (!BANG_CRC) { BANG_CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; BANG_CRC[n] = c >>> 0; } }
  let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = BANG_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
}
function zipKhongNen(tep) {
  const enc = new TextEncoder(), phan = [], muc = []; let vt = 0;
  const u16 = v => [v & 255, (v >> 8) & 255], u32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
  for (const [ten, noi] of tep) {
    const tn = enc.encode(ten), d = enc.encode(noi), crc = crc32(d);
    const dau = [0x50, 0x4b, 0x03, 0x04, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(tn.length), ...u16(0)];
    phan.push(Uint8Array.from(dau), tn, d);
    muc.push([0x50, 0x4b, 0x01, 0x02, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(tn.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(vt)], tn);
    vt += dau.length + tn.length + d.length;
  }
  const tm = [], dauTm = vt; let lon = 0;
  for (let i = 0; i < muc.length; i += 2) { tm.push(Uint8Array.from(muc[i]), muc[i + 1]); lon += muc[i].length + muc[i + 1].length; }
  const het = Uint8Array.from([0x50, 0x4b, 0x05, 0x06, ...u16(0), ...u16(0), ...u16(tep.length), ...u16(tep.length), ...u32(lon), ...u32(dauTm), ...u16(0)]);
  const all = [...phan, ...tm, het], n = all.reduce((s, x) => s + x.length, 0), out = new Uint8Array(n); let p = 0;
  all.forEach(x => { out.set(x, p); p += x.length; });
  return out;
}

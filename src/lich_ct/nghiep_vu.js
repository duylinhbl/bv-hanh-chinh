// LỚP NGHIỆP VỤ — Lịch công tác. Tách chữ dán nhanh, tìm người, quyền sửa/xóa, chuẩn bị dữ liệu lưu.
// Không đụng DOM, không gọi thẳng máy chủ → kiểm thử được bằng node.
import * as DL from './du_lieu.js';
import { toi } from '../chung/phien.js';
import { iso, add, monday, p2 } from '../chung/ngay.js';

// ---------- Giờ, chữ ----------
const hm = t => t ? t.slice(0, 5) : '';
export const gioTxt = e => e.gio_bd ? hm(e.gio_bd) + (e.gio_kt ? '–' + hm(e.gio_kt) : '') : e.gio_kt ? 'đến ' + hm(e.gio_kt) : 'Cả ngày';
export const gioParse = s => { const m = [...(s || '').toLowerCase().matchAll(/(\d{1,2})\s*(?:h|:|giờ)\s*(\d{1,2})?/g)].map(x => p2(Math.min(23, +x[1])) + ':' + p2(Math.min(59, +(x[2] || 0)))); return { bd: m[0] || null, kt: m[1] || null }; };
export const ngan = (t, n) => { t = (t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };
export const f = s => [...s.normalize('NFC')].map(c => c === 'đ' ? 'd' : c === 'Đ' ? 'D' : c.normalize('NFD')[0]).join('').toLowerCase();
export const khoaNgan = k => (k || '').replace(/^(KHOA|PHÒNG) /, '');

// ---------- Dán nhanh: tách ngày, giờ, địa điểm, thành phần từ 1 dòng văn bản ----------
export function phanTich(raw, homIso) {
  let t = raw.normalize('NFC').replace(/\s+/g, ' ').trim(), n = f(t); const o = {};
  let tpText = ''; const mm = /(thanh phan|\btp\b)\s*[:\-]?\s*/.exec(n);
  if (mm) { tpText = t.slice(mm.index + mm[0].length); t = t.slice(0, mm.index); n = n.slice(0, mm.index); }
  let idx = -1, len = 0; const dd = /(dia diem\s*[:\-]?\s*)/.exec(n);
  if (dd) { idx = dd.index; len = dd[0].length; } else { const re = /\btai\s+/g; let x; while ((x = re.exec(n))) { idx = x.index; len = x[0].length; } }
  if (idx >= 0) { o.dia_diem = t.slice(idx + len).replace(/[\s.,;]+$/, '').trim(); t = t.slice(0, idx); n = n.slice(0, idx); }
  const cut = m => { t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); n = n.slice(0, m.index) + ' ' + n.slice(m.index + m[0].length); };
  let m = /(\d{1,2})\s*(?:h|:|gio)\s*(\d{1,2})?\s*(?:-|–|den|toi)\s*(\d{1,2})\s*(?:h|:|gio)?\s*(\d{1,2})?/.exec(n);
  if (m && +m[1] < 24 && +m[3] < 24) { o.gio_bd = p2(m[1]) + ':' + p2(m[2] || 0); o.gio_kt = p2(m[3]) + ':' + p2(m[4] || 0); cut(m); }
  else { m = /(\d{1,2})\s*(?:h|:|gio)\s*(\d{1,2})?/.exec(n); if (m && +m[1] < 24) { o.gio_bd = p2(m[1]) + ':' + p2(m[2] || 0); cut(m); } }
  const hom = new Date(homIso + 'T00:00:00');
  m = /(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*(\d{4}|\d{2}))?/.exec(n);
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) { const y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : hom.getFullYear(); o.ngay = `${y}-${p2(m[2])}-${p2(m[1])}`; cut(m); }
  else if ((m = /\bngay mai\b/.exec(n))) { const d = new Date(hom); d.setDate(d.getDate() + 1); o.ngay = iso(d); cut(m); }
  else if ((m = /\bhom nay\b/.exec(n))) { o.ngay = homIso; cut(m); }
  else if ((m = /\b(?:thu\s*([2-7])|chu nhat|cn)\b/.exec(n))) { const w = m[1] ? +m[1] - 1 : 0; const d = new Date(hom); while (d.getDay() !== w) d.setDate(d.getDate() + 1); o.ngay = iso(d); cut(m); }
  t = t.replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 3; i++) t = t.replace(/^(lúc|vào|ngày|từ|vào lúc)\s+/i, '').replace(/\s+(lúc|vào|ngày|từ|đến|tới|vào lúc)$/i, '').replace(/^[\s,;:\-–.]+|[\s,;:\-–.]+$/g, '');
  o.noi_dung = t;
  o.tp = tpText.split(/,|;|\n|&|\bvà\b/i).map(x => x.replace(/[\s.]+$/, '').trim()).filter(Boolean);
  return o;
}
const PREFIX = /^(bs|ds|ys|ktv|kt|dd|nhs|cn|ths|cki|ckii|pgd|gd|pho giam doc|giam doc|truong khoa|truong phong|bac si|duoc si|y si|dieu duong|ho sinh|thac si)\.?\s+/;
const HINT = { bs: /bac s|\bbs\b/, 'bac si': /bac s|\bbs\b/, ds: /duoc/, 'duoc si': /duoc/, nhs: /nhs|ho sinh/, 'ho sinh': /nhs|ho sinh/, dd: /dieu duong|\bdd\b/, 'dieu duong': /dieu duong|\bdd\b/, ys: /y s[yi]|\bys\b/, 'y si': /y s[yi]|\bys\b/, ktv: /ky thuat|ktv/, kt: /ky thuat|ktv/ };
// 2.11.0: người đã có nghề nghiệp thì xét theo danh mục; chưa có thì dò chữ chức vụ, chuyên môn như cũ.
const KTV = ['ktv_xet_nghiem', 'ktv_hinh_anh', 'ktv_khac'];
const HINT_NGHE = { bs: ['bac_si'], 'bac si': ['bac_si'], ds: ['duoc_si'], 'duoc si': ['duoc_si'], nhs: ['ho_sinh'], 'ho sinh': ['ho_sinh'],
  dd: ['dieu_duong'], 'dieu duong': ['dieu_duong'], ys: ['y_si'], 'y si': ['y_si'], ktv: KTV, kt: KTV };
export const khopNghe = (p, h, re = HINT[h]) => p.nghe_nghiep_ma ? (HINT_NGHE[h] || []).includes(p.nghe_nghiep_ma)
  : !!re && re.test(f((p.chuc_vu || '') + ' ' + (p.chuyen_mon || '')));
// Bí danh khoa để khớp chữ dán: "khám bệnh", "kb", "ban giám đốc", "bgd"…
export const biDanhKhoa = ks => (ks || []).map(k => { const b = f(k.ten).replace(/^(khoa|phong) /, ''); return { id: k.id, al: [b, f(k.ten), ...(b === 'ban giam doc' ? ['bgd', 'ban giam doc'] : []), ...(b === 'kham benh' ? ['kb'] : [])] }; });
export function timNguoi(tok, PL, khoa) {
  let nt = f(tok).replace(/\./g, ' ').replace(/\s+/g, ' ').trim(); const hints = [];
  for (;;) { const m = PREFIX.exec(nt); if (!m) break; hints.push(m[1]); nt = nt.slice(m[0].length); }
  if (nt === 'toan vien' || nt === 'toan benh vien') return { khoa: khoa.map(k => k.id) };
  const kk = khoa.find(k => k.al.includes(nt)); if (kk) return { khoa: [kk.id] };
  let c = PL.filter(p => { const full = f(p.ho_ten); return full === nt || (' ' + full + ' ').includes(' ' + nt + ' ') || f(p.ten_goi || '') === nt; });
  const ex = c.filter(p => f(p.ho_ten) === nt || f(p.ten_goi || '') === nt); if (ex.length) c = ex;
  for (const h of hints) { const re = HINT[h]; if (!re) continue; const c2 = c.filter(p => khopNghe(p, h, re)); if (c2.length) c = c2; }
  return { ids: c.map(p => p.id) };
}
// Áp kết quả dán nhanh vào lịch đang soạn: trả { e, sel, kh, amb, thieu, ghi } mới.
export function apDanNhanh(txt, e, sel, kh, PL, khoa, homIso) {
  const r = phanTich(txt, homIso), e2 = { ...e }, sel2 = new Set(sel), kh2 = new Set(kh), amb = [], thieu = [];
  for (const k of ['ngay', 'gio_bd', 'gio_kt', 'dia_diem', 'noi_dung']) if (r[k]) e2[k] = r[k];
  let ok = 0;
  for (const tok of r.tp) {
    const x = timNguoi(tok, PL, khoa);
    if (x.khoa) { x.khoa.forEach(i => kh2.add(i)); ok++; }
    else if (x.ids.length === 1) { sel2.add(x.ids[0]); ok++; }
    else if (x.ids.length > 1) amb.push({ tok, ids: x.ids });
    else thieu.push(tok);
  }
  const ghi = `Đã tách: ${r.ngay ? 'ngày ' + r.ngay.split('-').reverse().join('/') : 'chưa thấy ngày'}${r.gio_bd ? ', ' + r.gio_bd + (r.gio_kt ? '–' + r.gio_kt : '') : ', chưa thấy giờ'}; thành phần: ${ok} khớp${amb.length ? ', ' + amb.length + ' cần chọn' : ''}${thieu.length ? ', ' + thieu.length + ' không thấy' : ''}. Kiểm tra lại các ô bên dưới.`;
  return { e: e2, sel: sel2, kh: kh2, amb, thieu, ghi };
}

// ---------- Lịch tháng ----------
// Lưới tháng hiển thị: từ thứ Hai đầu tuần chứa ngày 1 đến Chủ nhật cuối tuần chứa ngày cuối.
export function khungThang(y, m) { const tu = monday(iso(new Date(y, m, 1))), den = add(monday(iso(new Date(y, m + 1, 0))), 6); return { tu, den }; }
export const demTheoNgay = ev => { const co = {}; (ev || []).forEach(e => { if (!e.huy) co[e.ngay] = (co[e.ngay] || 0) + 1; }); return co; };
export const tuanCua = ngay => Array.from({ length: 7 }, (_, i) => add(monday(ngay), i));
// 2.23.0: chỉ người có quyền Lịch công tác (anh Linh, Thảo) thêm, sửa, xóa; sửa được lịch của nhau.
export const duocSuaXoa = (e, t) => !!(e && t && t.quyen);

let TEN = {};                              // id → {ho_ten, chuc_vu} trong phiên
export const tenNguoi = id => (TEN[id] || {}).ho_ten || '?';
export const timTrongDanhBa = (q, boQua) => { q = q.trim().toLowerCase(); return q ? Object.values(TEN).filter(p => p.ho_ten.toLowerCase().includes(q) && !boQua.has(p.id)).slice(0, 8) : []; };

// Mở tháng: danh bạ (bản trên máy, chưa có mới hỏi) + lịch + quyền. Thường chỉ 1 lượt hỏi.
export async function moThang(y, m) {
  if (!Object.keys(TEN).length) {
    const c = DL.danhBaTrenMay() || await DL.danhBaMayChu();
    TEN = {}; c.forEach(p => { TEN[p.id] = p; });
  }
  const { tu, den } = khungThang(y, m), t = toi(), d = await DL.lichTrongKhoang(tu, den);
  const ev = d.ev || [];
  const emap = Object.fromEntries(ev.map(e => [e.id, { ...e, tp: d.tp[e.id] || [], khoa: d.tk[e.id] || [] }]));
  return { tu, den, ev, tp: d.tp, emap, quyen: !!d.quyen, toiId: t.id, co: demTheoNgay(ev) };
}

// Form: khoa/người/lãnh đạo ít đổi → giữ 10 phút trong phiên, mở lại form không phải hỏi.
let FORM = null, FORM_LUC = 0;
export async function moForm() {
  if (!FORM || Date.now() - FORM_LUC > 6e5) { FORM = await DL.duLieuForm(); FORM_LUC = Date.now(); }
  return { ks: FORM.khoa || [], PL: FORM.nguoi || [], LD: FORM.lanh_dao || [], khoa: biDanhKhoa(FORM.khoa) };
}
export const lanhDaoKhoa = (LD, khoaId) => (LD || []).filter(x => x.khoa_id === khoaId).map(x => x.ho_ten).join(', ');
// 2.5.1: Thành phần tham dự chọn khoa/phòng bằng ô tick (thay ô gõ tên).
export const datKhoa = (kh, id, co) => { const s = new Set(kh); if (co) s.add(id); else s.delete(id); return s; };
// Dòng tóm tắt dưới danh sách ô tick: lãnh đạo khoa/phòng sẽ nhận thông báo.
export function nguoiNhanKhoa(LD, ks, kh) {
  const ten = (ks || []).filter(k => kh.has(k.id)).map(k => lanhDaoKhoa(LD, k.id)).filter(Boolean).join(', ');
  return kh.size ? 'Nhận thông báo: ' + (ten || 'khoa/phòng đã chọn chưa có lãnh đạo nhận thông báo') : 'Chưa chọn khoa/phòng';
}

// Lưu (hoặc hủy) lịch và nhắn thành phần. v: giá trị đã đọc từ form.
// 2.22.0: cùng câu báo với chốt máy chủ (tg_lich_cong_tac_gio). Ngày đã qua không chặn, màn hình hỏi lại.
export function kiemLich(v) {
  const g = gioParse(v.gio);
  if (!v.ngay) return 'Chọn ngày';
  if (!String(v.noi_dung || '').trim()) return 'Nhập nội dung';
  if (g.bd && g.kt && g.kt <= g.bd) return 'Giờ kết thúc phải sau giờ bắt đầu';
  return null;
}
export const ngayDaQua = (ngay, hom) => !!ngay && ngay < hom;
export function luu(v, idSua, sel, kh, huy) {
  const g = gioParse(v.gio), loi = huy ? null : kiemLich(v);
  if (loi) throw new Error(loi);
  return DL.luuLich({ p_id: idSua || null, p_ngay: v.ngay, p_gio_bd: g.bd, p_gio_kt: g.kt, p_noi_dung: v.noi_dung, p_dia_diem: v.dia_diem, p_nguoi: [...sel], p_khoa: [...kh], p_rieng: false, p_toan_vien: !!v.toan_vien, p_huy: !!huy });
}
export async function xoa(id) {
  const n = await DL.xoaLich(id);
  if (!n) throw new Error('Không xóa được: chỉ người tạo được xóa');
}

// Nghiệp vụ màn Kế hoạch – sử dụng: luật lọc, gom phiếu, tính biểu đồ. Không đụng màn hình.
import * as DL from './du_lieu.js';

export const S = { dong: [], nhapTC: false };
export const n = x => x == null ? '' : Math.round(x).toLocaleString('vi-VN');
export const ty = (a, b) => b ? Math.round(a / b * 100) : null;
export const khongDau = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const uid = () => (globalThis.crypto && globalThis.crypto.randomUUID) ? globalThis.crypto.randomUUID()
  : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
export const chiaNghin = d => d ? String(d).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
export const chiSo = s => String(s || '').replace(/\D/g, '').replace(/^0+/, '');

export async function mo() { Object.assign(S, await DL.moKeHoach()); return S; }
export async function napLai() { S.dong = await DL.dsDong(); return S.dong; }

const laDem = r => ['Lần', 'Lượt'].includes(r.dvt || '');
// Mục A (khám, điều trị): số đếm chốt cuối tháng, ĐẶT ĐÈ chứ không cộng dồn.
export const dsMucA = (rows = S.dong) => rows.filter(laDem);
// Khoản chi lá nằm giữa nhóm II và mục D (không phải dòng cha có con "x.y").
export function dsNhap(rows = S.dong) {
  const i0 = rows.findIndex(r => r.stt === 'II' && r.cap === 1), i1 = rows.findIndex(r => r.stt === 'D');
  return rows.filter((r, i) => i > i0 && i < i1 && r.cap >= 2 && !laDem(r)
    && !(rows[i + 1] && r.stt && String(rows[i + 1].stt).startsWith(r.stt + '.')));
}
// Tên nhóm cha để xếp tiêu đề: dòng cấp 2 cùng số đầu, không có thì dòng cấp 1 gần nhất.
export function cha(r, rows = S.dong) {
  const k = String(r.stt || '').split('.')[0], i = rows.indexOf(r);
  for (let j = i; j >= 0; j--) { const x = rows[j]; if (x.cap === 1) break; if (x.cap === 2 && x.stt === k && x !== r) return x.hang_muc; }
  for (let j = i; j >= 0; j--) if (rows[j].cap === 1) return rows[j].hang_muc;
  return 'Khác';
}
export function locNhap(ds, tu) { const q = khongDau(tu); return ds.filter(r => !q || khongDau(r.hang_muc + ' ' + (r.stt || '')).includes(q)); }
export const capNhatLuc = (rows = S.dong) => rows.reduce((m, r) => r.cap_nhat && r.cap_nhat > m ? r.cap_nhat : m, '');
export const daDung = r => r.sd_nam != null && r.sd_nam !== 0 ? r.sd_nam : (r.thang ? r.thang.reduce((a, b) => a + (b || 0), 0) : null);
export const dongHien = (chiTiet, rows = S.dong) => rows.filter(r => r.cap <= (chiTiet ? 9 : 2));
export const thuChi = (rows = S.dong) => [rows.find(r => r.stt === 'B'), rows.find(r => r.stt === 'C')].filter(Boolean);
// Biểu đồ chi theo tháng: cộng khoản lá có tiền, bỏ số đếm và khoản "dự kiến"; cắt đến tháng cuối có số.
export function chiTheoThang(rows = S.dong) {
  const la = rows.filter(r => r.thang && !laDem(r) && !/dự kiến/.test(r.ghi_chu || ''));
  const tong = Array.from({ length: 12 }, (_, i) => la.reduce((a, r) => a + (r.thang[i] || 0), 0));
  return tong.slice(0, tong.filter(v => v).length || 10);
}
export const nhomChi = (rows = S.dong) => ['I', 'II', 'III', 'IV'].map(c => rows.find(r => r.stt === c && r.cap === 1)).filter(Boolean);
export const tongNam = r => (r.thang || []).reduce((a, x) => a + (x || 0), 0) + (r.thang_dv || []).reduce((a, x) => a + (x || 0), 0);

// Tệp hồ sơ: Android hay trả file.type rỗng cho .doc/.xlsx, mà kho chặn theo mime → suy từ đuôi tên.
export const TEP_MAX = 25 * 1024 * 1024;
const MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
export const kieuTep = (ten, type) => { const t = MIME[(String(ten).split('.').pop() || '').toLowerCase()];
  return t || (Object.values(MIME).includes(type) ? type : ''); };
export const duongDanTep = ten => uid() + '/' + (String(ten).replace(/[^\w.\-() ]+/g, '_').slice(-120) || 'hoso');
// PDF có lớp chữ đủ dài và có số tiền thì gửi chữ, khỏi chụp ảnh trang.
export const chuDung = t => !!t && t.replace(/\s/g, '').length > 120 && /\d{1,3}[.,]\d{3}/.test(t);

// Tải hồ sơ lên kho rồi nhờ máy chủ đọc số tiền. Trả { tam, cands, best, khop }.
export async function guiHoSo({ tep, ten, mime, b64_doc, text_doc, mime_doc }) {
  const duong_dan = duongDanTep(ten);
  await DL.taiHoSo(duong_dan, tep, mime);
  const { data, loi } = await DL.khGhi({ action: 'doc', ten_file: ten, mime, duong_dan, b64_doc, text_doc, mime_doc });
  if (loi) throw new Error(loi);
  return { tam: data.tam, khop: !!data.khop, best: data.best || 0,
    cands: [data.best, ...(data.cands || [])].filter((c, i, a) => c && a.indexOf(c) === i).slice(0, 3) };
}
// Nhờ AI xếp phiếu vào hạng mục. Trả { id (đúng 1 khoản trong ds) | null, tin, tomTat, thang, so }.
export async function phanLoai(ds, { b64_doc, text_doc, mime_doc }) {
  const { data: pl } = await DL.khGhi({ action: 'phan_loai', text_doc, b64_doc, mime_doc,
    muc: ds.map(r => ({ id: r.id, t: ((r.stt || '') + ' ' + r.hang_muc + ' (' + cha(r) + ')').slice(0, 110) })) });
  const p = pl || {};
  return { id: p.id && ds.some(r => r.id === p.id) ? p.id : null, tin: p.tin_cay, tomTat: p.tom_tat || '',
    thang: p.thang >= 1 && p.thang <= 12 ? p.thang : null, so: p.so > 0 ? p.so : 0 };
}

// Kiểm trước khi ghi. F: hồ sơ đã thả; chon: khoản đang chọn; tay: số nhập tay.
export function kiemGhi(F, chon, tay) {
  if (F.some(x => x.up === 'dang')) return 'Đợi hồ sơ tải lên xong (vài giây)';
  if (F.some(x => x.up === 'loi')) return 'Có hồ sơ chưa tải lên được. Bỏ hồ sơ đó và tải lại';
  if (F.some(x => x.ia === 'dang')) return 'Đang đọc phiếu, chờ vài giây';
  if (F.some(x => !(x.so > 0))) return 'Có hồ sơ chưa có số tiền. Nhập số tiền hoặc bỏ hồ sơ';
  if (F.some(x => !(x.muc || chon))) return 'Có hồ sơ chưa chọn hạng mục';
  if (tay > 0 && !chon) return 'Chọn khoản chi cho số nhập tay';
  if (!F.length && !(tay > 0)) return 'Thả hồ sơ hoặc nhập số tiền';
  return '';
}
// Gom theo (khoản, tháng): mỗi nhóm là 1 phiếu ghi vào 1 ô Sheet.
export function gomPhieu(F, chon, th0, tay, ghiChu, rows = S.dong) {
  const nhom = new Map();
  const them = (id, th, it) => { const k = id + '|' + th; if (!nhom.has(k)) nhom.set(k, { k, id, th, items: [] }); nhom.get(k).items.push(it); };
  F.forEach(x => them(x.muc || chon, x.thang || th0, { so: x.so, tam: x.tam, ten_file: x.name }));
  if (tay > 0) them(chon, th0, { so: tay, ghi_chu: ghiChu });
  return [...nhom.values()].map(g => ({ ...g, r: rows.find(x => x.id == g.id), tong: g.items.reduce((a, x) => a + x.so, 0) }));
}
export const tomTatPhieu = G => G.map(g => '• ' + (g.r.stt || '') + ' ' + g.r.hang_muc + ' · T' + g.th + ': '
  + g.items.map(x => n(x.so)).join(' + ') + ' = ' + n(g.tong) + ' đ').join('\n');
// Ghi lần lượt từng phiếu. Mã phiếu (rq) giữ theo nhóm nên bấm lại khi mất mạng KHÔNG cộng đôi.
export async function ghiPhieu(G, rqs) {
  const xong = []; let loi = '';
  for (const g of G) {
    if (!rqs.has(g.k)) rqs.set(g.k, uid());
    const rq = rqs.get(g.k);
    const r = await DL.khGhi({ id: g.r.id, thang: g.th, items: g.items, rq });
    if (r.loi) {
      if (/Mã phiếu/.test(r.loi)) rqs.delete(g.k);
      loi = r.loi + (r.matMang && !/Mã phiếu/.test(r.loi) ? '. Nếu mất kết nối, bấm lại: hệ thống không ghi trùng' : '');
      break;
    }
    xong.push({ g, rq: r.data.rq || rq, trung: r.data.trung, links: r.data.links, kiem: r.data.kiem });
  }
  const vua = xong.length ? { txt: xong.map(z => z.g.items.map(x => n(x.so)).join(' + ') + ' = ' + n(z.g.tong) + ' đ → '
    + (z.g.r.stt || '') + ' ' + z.g.r.hang_muc + ' (T' + z.g.th + ')').join('; '), rqs: xong.map(z => z.rq), t: Date.now() } : null;
  return { xong, loi, vua };
}
export async function hoanTac(vua) {
  for (const rq of vua.rqs) { const { loi } = await DL.khGhi({ action: 'hoan', rq }); if (loi) return loi; }
  return '';
}
// Mục A: mỗi khoản 1 lượt (Apps Script ghi Sheet tuần tự), rồi đọc lại 1 lượt.
export async function luuMucA(gui, th) {
  const loi = [];
  for (const x of gui) {
    const { data, loi: l } = await DL.khGhi({ action: 'dat', id: x.r.id, thang: th,
      bhyt: x.bhyt === '' ? null : Number(x.bhyt), dv: x.dv === '' ? null : Number(x.dv) });
    if (l || !data) loi.push(x.r.hang_muc + ': ' + (l || 'không ghi được'));
  }
  try { await napLai(); } catch (e) { /* giữ số cũ trên màn */ }
  return loi;
}
export async function dongBo() { const r = await DL.dongBoSheet(); if (!r.loi) await mo(); return r; }

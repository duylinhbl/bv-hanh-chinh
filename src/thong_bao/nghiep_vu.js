// Lớp nghiệp vụ màn Thông báo: quyền phát/duyệt, tách nội dung, kiểm form. Không đụng màn hình.
import * as DL from './du_lieu.js';
import { toi, coQuyen } from '../chung/phien.js';

export const NHAC_KHAN = 2, NHAC_THUONG = 24;     // giờ nhắc lại tin chưa đọc
const PHUT10 = 10 * 60 * 1000;

// Quyền phát tin (chỉ để vẽ nút; máy chủ tự kiểm lại bằng pham_vi_phat()/tu_phat_duoc() khi ghi).
// 2.23.0: phát toàn viện theo quyền riêng phat_tb_toan_vien (không còn theo cờ của khoa);
// phat_tb_dd_truong: chỉ gửi điều dưỡng trưởng các khoa.
// 3.0.0: Quản trị không tự phát toàn viện; người có quyền Duyệt thông báo tự phát được.
export function quyenPhat(me = toi()) {
  const q = m => coQuyen(m, me);
  const pv = q('toan_vien') || q('phat_tb_toan_vien') ? 'toan_vien'
    : q('phat_tb_dd_truong') ? 'dd_truong'
    : q('quan_ly_khoa') && me.khoa_phong_id ? 'khoa' : 'khong';
  return { pv, phat: pv !== 'khong', tuPhat: q('toan_vien') || q('quan_ly_khoa') || q('duyet_thong_bao') };
}

// ---- trình bày tiêu đề, nội dung (thuần chuỗi) ----
export const catTu = (s, n) => { s = String(s || '').trim(); if (s.length <= n) return s; const c = s.slice(0, n).replace(/\s+\S*$/, ''); return (c || s.slice(0, n)) + '…'; };
// Tiêu đề thông báo lịch do máy ghép, bản cũ cắt cứng 140 ký tự nên đứt ngang chữ: dựng lại, cắt theo từ.
export function tieuGon(tt, nd) {
  // 2.1.0: dấu ":" đứng sau ngày/giờ cũng thuộc phần đầu (trước đây lọt vào phần sau thành "15/12: : …").
  const m = String(tt || '').match(/^(Lịch mới|Thay đổi lịch|HỦY lịch)\s*:?\s*(\d{1,2}\/\d{1,2})?\s*(\d{1,2}:\d{2})?\s*:?\s*(.*)$/);
  if (!m) return catTu(tt, 110);
  const raw = m[4] || '', cut = /…$/.test(raw);
  let p = raw.replace(/…$/, '').trim();
  const than = String(nd || '').split('\n')[1] || '';
  // Tiêu đề lưu đã rút gọn: lấy câu đủ từ dòng 2 nội dung rồi cắt theo từ, có dấu … nếu dài.
  if (than && p && than.slice(0, 16) === p.slice(0, 16)) p = than; else if (cut && p) p += '…';
  return m[1] + (m[2] ? ' ' + m[2] : '') + ': ' + catTu(p || than, 64);
}
const NHAN = /^(Địa điểm|Thành phần|Thời gian|Chủ trì|Chuẩn bị|Ghi chú|Lưu ý)\s*[:：]\s*(.+)$/i;
// Nội dung máy ghép nhiều dòng → { than: 'đoạn chính', muc: [[nhãn, giá trị | [tên…]]] }. Thành phần tách thành danh sách tên.
export function tachNoiDung(s) {
  const dong = String(s || '').replace(/\r/g, '').split('\n').map(x => x.trim()).filter(Boolean);
  const muc = [], than = [];
  dong.forEach((l, i) => {
    const m = l.match(NHAN);
    if (m) return muc.push([m[1], /^thành phần$/i.test(m[1]) ? m[2].split(/\s*,\s*/).filter(Boolean) : m[2]]);
    if (i === 0 && /^\d{1,2}\/\d{1,2}(\/\d{2,4})?/.test(l)) return muc.unshift(['Thời gian', l]);
    than.push(l);
  });
  return { than: than.join(' '), muc };
}

// ---- danh sách ----
export const chuaDoc = t => !!t.la_nguoi_nhan && !t.da_doc_luc;
export const daPhat = t => !t.trang_thai || t.trang_thai === 'da_phat';
// Tin chưa phát (chờ duyệt / bị trả lại) đưa lên đầu: người duyệt thấy ngay, tác giả biết tin mình đang ở đâu.
export const chiaDS = ds => ({ cho: ds.filter(t => !daPhat(t)), daPhat: ds.filter(daPhat) });
export const moDanhSach = () => DL.dsTB(toi().id);

// ---- chi tiết ----
export const moChiTiet = id => DL.moTB(id, toi().id);
// 2.19.0: chỗ đến trong app của tin máy gửi (vd: '?t=vd&the=moi'). Chỉ nhận dạng ?t=, ?v=, ?tb=, ?ct= nội bộ.
export const diDen = t => (t && typeof t.di_den === 'string' && /^\?(t|v|tb|ct)=[\w-]+(&[\w]+=[\w-]+)*$/.test(t.di_den)) ? t.di_den : null;
// Việc của tôi với tin đang chờ: 'duyet' (tôi duyệt được) | 'sua' (tin tôi bị trả lại) | 'cho' (tin tôi đang chờ) | null.
export function vaiDuyet(ct, me = toi()) {
  const t = ct.tb; if (daPhat(t)) return null;
  const laToi = t.nguoi_phat === me.id;
  if (ct.duyetDuoc && !laToi && t.trang_thai === 'cho_duyet') return 'duyet';
  if (laToi) return t.trang_thai === 'tra_lai' ? 'sua' : 'cho';
  return null;
}
export const laQuanTri = (me = toi()) => coQuyen('quan_tri', me);
export const xoaDuoc = (t, me = toi()) => laQuanTri(me) || t.nguoi_phat === me.id;
export const docTin = id => DL.docTB(id, toi().id);
export async function duyet(id, dongY, yKien) {
  const y = String(yKien || '').trim();
  if (!dongY && !y) throw new Error('Ghi ý kiến để người soạn biết sửa gì');
  await DL.duyetTB(id, dongY, y);
}
export async function xoa(id) {
  if (!(await DL.xoaTB(id))) throw new Error('Không xóa được: chỉ người tạo được xóa');
}

// ---- form ----
let KHOA = null;   // danh sách khoa ít đổi: giữ 10 phút
export async function moForm(suaId, bay = Date.now()) {
  if (KHOA && bay - KHOA.luc < PHUT10 && !suaId) return { khoa: KHOA.ds, phamVi: [] };
  const f = await DL.formTB(suaId);
  KHOA = { ds: f.khoa, luc: bay };
  return f;
}
export const quenForm = () => { KHOA = null; };
// Kiểm + dựng tham số phat_thong_bao. Trưởng khoa chỉ gửi trong khoa mình (máy chủ chặn lần hai).
export function thamSoPhat(f, q = quyenPhat(), me = toi()) {
  const tieuDe = String(f.tieuDe || '').trim(), noiDung = String(f.noiDung || '').trim();
  if (!tieuDe) throw new Error('Nhập tiêu đề');
  if (!noiDung) throw new Error('Nhập nội dung');
  if (!q.phat) throw new Error('Tài khoản chưa có quyền phát thông báo');
  const chiKhoa = q.pv === 'khoa';
  const toanVien = chiKhoa ? false : !!f.toanVien;
  const khoa = chiKhoa ? [me.khoa_phong_id] : (f.khoa || []);
  if (!toanVien && !khoa.length) throw new Error('Chọn ít nhất một khoa/phòng nhận');
  const p = { p_tieu_de: tieuDe, p_noi_dung: noiDung, p_khan: !!f.khan, p_nhac_gio: f.khan ? NHAC_KHAN : NHAC_THUONG,
    p_toan_vien: toanVien, p_khoa: toanVien ? [] : khoa, p_sua_id: f.suaId || null };
  // 2.13.0: không tick "Toàn bộ nhân viên" thì máy chủ chỉ gửi lãnh đạo khoa/phòng. Chỉ gửi tham số khi tick,
  // để máy chủ cũ (chưa có tham số này) vẫn phát được tin thường.
  if (f.toanBo && q.pv !== 'dd_truong') p.p_toan_bo = true;
  return p;
}
export const phat = f => DL.phatTB(thamSoPhat(f));

// v226: người nhận mở tin là tính đã đọc (chỉ lần đầu, chỉ người nhận).
export const tuGhiDaDoc = ct => !!ct && !!ct.laNguoiNhan && !ct.daDocLuc;

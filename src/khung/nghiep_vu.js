// Nghiệp vụ của KHUNG app: luật mở app, đăng nhập/đổi mật khẩu, hàng đợi gửi cập nhật khi mất mạng,
// luật tệp, lọc nhật ký lỗi, dịch lỗi trợ lý AI. Không đụng màn hình; gọi máy chủ qua du_lieu.js.
// Đóng gói thành biến BVNV ở đầu app.js (tools/thu_gon.sh); giao diện khung (src/khung/giao_dien.js) dùng qua đó.
import * as DL from './du_lieu.js';
import { toi, coQuyen, laLanhDao } from '../chung/phien.js';
export { coQuyen, laLanhDao };
// 2.6.0: thấy menu Vật tư: quản trị, quản lý vật tư, nhập chi phí, lập đơn vật tư.
export const thayVatTu = m => !!m && ['quan_tri', 'quan_ly_vat_tu', 'nhap_tai_chinh', 'lap_don_vat_tu'].some(q => coQuyen(q, m));
// 2.7.0: màn Soạn văn bản — quyền soan_van_ban (TCHC, KHTH, BGĐ) hoặc quản trị.
export const thaySoanVB = m => !!m && coQuyen('soan_van_ban', m);   // 3.0.0: Quản trị không tự có
// 2.16.0: màn Chấm công cho người chấm, trưởng khoa/phòng, phòng TCKT, người nhập ngày lễ.
export const thayChamCong = m => !!m && ['cham_cong', 'xac_nhan_cong', 'cham_cong_toan_vien', 'ngay_le_cong'].some(q => coQuyen(q, m));
// 2.18.0: màn Văn bản đến cho người trình, lãnh đạo phê, người xem để biết.
export const thayQuanTri = m => !!m && coQuyen('quan_tri', m);   // 3.0.0: bảng điều khiển quản trị
export const thayVanBanDen = m => !!m && ['trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den', 'xem_lich_cong_ty'].some(q => coQuyen(q, m));

export const ketNoi = DL.ketNoi;

// ---- tệp đính kèm ----
export const TEP_DUOI = ['doc', 'docx', 'xls', 'xlsx', 'pdf'], TEP_MAX = 25 * 1024 * 1024;
export const TEP_MIME = { doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf' };
export const duoiTep = n => { const s = String(n || ''); return s.includes('.') ? s.split('.').pop().toLowerCase() : ''; };   // 1.2.0: tên "pdf" không đuôi
export const kiemTep = f => !f ? null : !TEP_DUOI.includes(duoiTep(f.name)) ? 'Chỉ nhận file Word (.doc, .docx), Excel (.xls, .xlsx) hoặc PDF' : f.size > TEP_MAX ? 'File quá 25 MB' : null;
export const linkTep = DL.linkTep, linkXem = DL.linkXem;

// ---- bản lưu trên máy (v211): hồ sơ + việc của tôi + số tin, chỉ dùng khi đúng người đang đăng nhập ----
export const KDB = 'bv_danhba_v1', KVC = 'bv_khoi_v1';
const tokUid = () => { try { const k = Object.keys(localStorage).find(x => /^sb-.+-auth-token$/.test(x)); const t = k && JSON.parse(localStorage.getItem(k)); return (t && t.user && t.user.id) || null; } catch (_) { return null; } };
export const docKhoi = () => { try { const c = JSON.parse(localStorage.getItem(KVC) || 'null'), u = tokUid(); return c && u && c.uid === u && c.me ? c : null; } catch (_) { return null; } };
export const luuKhoi = o => { try { const u = tokUid(); if (!u) return; const c = docKhoi() || {}; localStorage.setItem(KVC, JSON.stringify({ ...c, ...o, uid: u })); } catch (_) {} };
export const xoaKhoi = () => { try { localStorage.removeItem(KVC); localStorage.removeItem(KDB); } catch (_) {} };
export const docDanhBaMay = () => { try { return JSON.parse(localStorage.getItem(KDB) || 'null'); } catch (_) { return null; } };
// Danh bạ đổi rất ít: hỏi máy chủ rồi lưu lại trên máy. Lỗi thì trả null (giữ bản cũ).
export async function napDanhBa() {
  let d; try { d = await DL.dsDanhBa(); } catch (_) { return null; }
  try { localStorage.setItem(KDB, JSON.stringify(d)); } catch (_) {}
  return d;
}

// ---- mở app ----
export const phien = DL.phien;
// Hỏi máy chủ 1 lượt khoi_dong(); không có kết quả thì hỏi hồ sơ kiểu cũ cho chắc rồi mới quyết đăng xuất.
// Trả { k: {me, viec, ph, dem} | null, loiMang }.
export async function taiKhoiDong(authId) {
  const r = await DL.khoiDong();
  let k = r.error ? null : r.data, loiMang = false;
  if (!k || !k.me) { const f = await DL.hoSoTheoTaiKhoan(authId); if (f.error) loiMang = true; else k = f.data ? { me: f.data } : null; }
  return { k, loiMang };
}
export const demChuaDoc = () => DL.demChuaDoc(toi().id);
// 2.20.0: số trên nút Văn bản đến ở đầu trang; quá 99 hiện 99+.
export const demVanBanDen = async () => +(await DL.demVanBanDen()) || 0;
export const chuSoVbd = n => !n ? '' : n > 99 ? '99+' : String(n);
// Đăng xuất: bỏ phiên + xoá bản lưu (máy dùng chung ở khoa).
export async function dangXuat() { await DL.dangXuat(); xoaKhoi(); }

// ---- đăng nhập, đổi mật khẩu ----
export const emailTu = sdt => String(sdt || '').replace(/\D/g, '') + '@bv.local';
export async function dangNhap(sdt, matKhau) { const { error } = await DL.dangNhap(emailTu(sdt), matKhau); return error ? 'Sai số điện thoại hoặc mật khẩu' : ''; }
export const kiemMatKhau = (a, b) => a.length < 8 ? 'Ít nhất 8 ký tự' : a !== b ? 'Hai mật khẩu chưa khớp' : '';
export async function doiMatKhau(a) { try { await DL.doiMatKhau(a); return ''; } catch (e) { return e.message || String(e); } }

// ---- nhật ký lỗi ----
// Không phải lỗi của app: script Zalo tự chèn, "Script error." rỗng từ script khác miền (không có vết mã).
export const boQua = (m, ct) => /\b(zaloJSV2|isReCreate)\b/.test(m + ' ' + ct) || (/^js: Script error\.?$/.test(m) && !/\.js:\d/.test(ct || ''));
export const chuKy = (m, stack) => {
  const dong = String(stack || '').split('\n').find(x => /(app|kh|lich|ct|viec|thongbao|tracuu|vpp|nd)(\.min)?\.js/.test(x)) || '';
  const noi = (dong.match(/(\w+(?:\.min)?\.js)[^:]*:(\d+)(?::(\d+))?/) || []).slice(1, 4).filter(Boolean).join(':');
  return (String(m).replace(/^(promise|js): /, '').slice(0, 90) + (noi ? ' @' + noi : '')).slice(0, 120);
};
let loiCuoi = '';
// o = { m, ct, ver, man, thaoTac, ua }. Cùng một lỗi trong một phiên chỉ ghi 1 lần.
export function ghiLoi(o) {
  try {
    const m = String(o.m), ct = String(o.ct || '');
    if (boQua(m, ct)) return;
    const k = chuKy(m, ct); if (loiCuoi === k) return; loiCuoi = k;
    DL.ghiLoi({ p_chu_ky: k, p_thong_diep: m.slice(0, 300), p_chi_tiet: ct.slice(0, 1500), p_ver: o.ver, p_man_hinh: o.man || '', p_thao_tac: o.thaoTac || '', p_ua: o.ua || '' });
  } catch (_) {}
}

// ---- hàng đợi gửi cập nhật (IndexedDB) ----
// Safari iPhone đóng kết nối IndexedDB khi app treo nền: mở lại rồi thử LẠI MỘT LẦN.
// Kho hỏng hẳn (loi_app #26, v208) thì chuyển sang hàng đợi trong bộ nhớ: vẫn gửi được khi có mạng.
const moIdb = () => new Promise((res, rej) => { let r; try { r = indexedDB.open('bv', 1); } catch (e) { return rej(e); }
  const tre = setTimeout(() => rej(new Error('IndexedDB không phản hồi')), 3000);   // có máy treo hẳn, không báo lỗi
  r.onupgradeneeded = () => r.result.createObjectStore('q', { keyPath: 'ma_khach' });
  r.onsuccess = () => { clearTimeout(tre); const db = r.result; db.onclose = () => { idb = moIdbAnToan(); }; res(db); }; r.onerror = () => { clearTimeout(tre); rej(r.error); }; });
// .catch rỗng để lỗi mở kho không thành 'unhandledrejection'; nơi nào await idb vẫn nhận lỗi như thường.
const moIdbAnToan = () => { const p = moIdb(); p.catch(() => {}); return p; };
let idb = null;
const qMem = new Map(); let idbHong = false;
const qopMem = (m, f) => { const s = { put: o => (qMem.set(o.ma_khach, o), {}), getAll: () => ({ result: [...qMem.values()] }), delete: k => (qMem.delete(k), {}) }; const r = f(s); return r && r.result; };
const qop1 = async (m, f) => { if (idbHong) return qopMem(m, f); if (!idb) idb = moIdbAnToan(); const db = await idb; return new Promise((res, rej) => { const t = db.transaction('q', m), s = t.objectStore('q'), r = f(s); t.oncomplete = () => res(r.result); t.onerror = () => rej(t.error); }); };
const qop = async (m, f) => { try { return await qop1(m, f); } catch (e) { idb = moIdbAnToan();
  try { return await qop1(m, f); } catch (e2) { idbHong = true; console.warn('IndexedDB hỏng, dùng hàng đợi tạm', e2); return qopMem(m, f); } } };
export const qAdd = o => qop('readwrite', s => s.put(o)), qAll = () => qop('readonly', s => s.getAll()), qDel = k => qop('readwrite', s => s.delete(k));

// Gửi một cập nhật: ảnh, tệp, dòng cập nhật (trùng mã = đã gửi rồi), rồi trạng thái việc.
// chiTien: chỉ đổi trạng thái khi việc còn ở bước trước (dùng khi gửi lại mục cũ).
export const THU_TU_TT = ['moi', 'dang_lam', 'cho_xac_nhan', 'da_dong'];
export const truocTT = t => { const i = THU_TU_TT.indexOf(t); return i > 0 ? THU_TU_TT.slice(0, i) : []; };
export const maGoc = o => String(o.ma_khach).replace(/^hong-/, '');
export async function guiMot(o, chiTien = false) {
  let anh = null, tep = null;
  if (o.anh) { anh = `${o.viec_id}/${o.ma_khach}.jpg`; await DL.taiLen(anh, o.anh, 'image/jpeg'); }
  if (o.tep) { const d = duoiTep(o.tep_ten); tep = `${o.viec_id}/${o.ma_khach}-f.${d}`; await DL.taiLen(tep, o.tep, TEP_MIME[d]); }
  await DL.ghiCapNhat({ viec_id: o.viec_id, nguoi_id: toi().id, trang_thai: o.trang_thai, buoc: Number.isInteger(o.buoc) ? o.buoc : null, ghi_chu: o.ghi_chu, anh_path: anh, file_path: tep, file_ten: o.tep ? o.tep_ten : null, vi_do: o.vi_do, kinh_do: o.kinh_do, vi_tri_loi: o.vi_tri_loi || null, do_chinh_xac: o.do_chinh_xac || null, gio_bam: o.gio_bam, ma_khach: o.ma_khach });
  if (!o.trang_thai) return;
  const sua = { trang_thai: o.trang_thai, ...(o.trang_thai === 'da_dong' ? { dong_luc: new Date().toISOString() } : {}) };
  if (!chiTien) return DL.suaViec(o.viec_id, sua);
  const ds = truocTT(o.trang_thai);
  if (ds.length) await DL.suaViecNeuTruoc(o.viec_id, sua, ds);
}
// Đẩy cả hàng đợi theo giờ bấm. Một mục lỗi 3 lần thì đánh dấu hỏng (không chặn các mục sau).
// 2.7.1: mục hỏng vẫn được gửi lại (giữ nguyên mã để không ghi trùng, chỉ đổi trạng thái tiến lên),
// tự động khi mở app hoặc có mạng lại (cách lần thử trước ≥ 5 phút), hoặc ngay khi caHong.
export const THU_LAI_HONG_MS = 5 * 60 * 1000;
let dangDay = false;
export async function day(tuy = {}) {
  if (dangDay || !toi().id || !navigator.onLine) return null; dangDay = true;
  let loi = '';
  try {
    const ds = (await qAll()).sort((x, y) => String(x.gio_bam || '').localeCompare(String(y.gio_bam || '')));
    for (const o of ds) {
      if (o.hong && !(tuy && tuy.caHong) && Date.now() - (o.thu_luc || 0) < THU_LAI_HONG_MS) continue;
      try { await guiMot(o.hong ? { ...o, ma_khach: maGoc(o) } : o, !!o.hong); await qDel(o.ma_khach); }
      catch (e) { const m = String((e && e.message) || e); console.warn(m); loi = m;
        if (o.hong) await qAdd({ ...o, loi: m, thu_luc: Date.now() });
        else { const n = (o.so_loi || 0) + 1;
          await qAdd(n >= 3 ? { ...o, so_loi: n, hong: true, loi: m, thu_luc: Date.now() } : { ...o, so_loi: n }); }
        if (!navigator.onLine) break; }
    }
  } finally { dangDay = false; }
  return loi;
}
export async function tinhHang() { const ds = await qAll(); return { ds, cho: ds.filter(o => !o.hong), hong: ds.filter(o => o.hong) }; }

// ---- xoá mục do mình tạo ----
// Trả '' nếu xoá được, hoặc câu báo. Xoá việc thì dọn luôn tệp của việc (lỗi thì để lượt quét đêm nhặt).
export async function xoaMuc(bang, id) {
  let n; try { n = await DL.xoaMuc(bang, id); } catch (e) { return 'Lỗi: ' + e.message; }
  if (!n) return 'Không xóa được: chỉ người tạo được xóa';
  if (bang === 'viec') try { await DL.xoaTep((await DL.dsTepCua(String(id))).map(f => id + '/' + f.name)); } catch (_) {}
  return '';
}

// ---- thông báo đẩy: thiết bị do giao diện lo, ở đây chỉ ghi/huỷ đăng ký ----
export const dangKyPush = (j, ua) => DL.dangKyPush(j, ua);
export const huyPush = DL.huyPush;

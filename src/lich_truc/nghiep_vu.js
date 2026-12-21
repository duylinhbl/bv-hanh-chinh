// LỚP NGHIỆP VỤ — Lịch trực. Luật xếp trực, quyền thao tác, ghép dữ liệu cho giao diện.
// Không đụng DOM, không gọi thẳng máy chủ (chỉ qua du_lieu.js) → kiểm thử được bằng node.
import * as DL from './du_lieu.js';
import { toi, coQuyen } from '../chung/phien.js';
import { add, pd, dm, days, homNay } from '../chung/ngay.js';

// ---------- Danh bạ trực (giữ trong lớp này suốt phiên mở màn) ----------
export const BS3 = ['Nguyễn Đắc Lộc', 'Nguyễn Hữu Danh', 'Tô Văn Châu'];   // trực lãnh đạo thì kiêm trực viện
export const CHAU = 'Tô Văn Châu';                                          // trực viện thì kiêm Siêu âm
// 2.11.0: người đã có nghề nghiệp thì theo danh mục (bác sĩ = bac_si); chưa có thì đoán theo chữ chức vụ, chuyên môn như cũ.
export const laBS = p => !!p && (p.nghe_nghiep_ma ? p.nghe_nghiep_ma === 'bac_si'
  : /\bbs\b|bác s/i.test((p.chuc_vu || '') + ' ' + (p.chuyen_mon || '')));

export function dungDanhBa(o) {
  const C = { P: o.nguoi || [], PM: {}, VT: o.vi_tri || [], CAM: o.cam || [], NAME: {}, NHOM: {}, duocXep: !!o.duoc_xep };
  (o.nhom || []).forEach(g => (C.NHOM[g.vi_tri_id] = C.NHOM[g.vi_tri_id] || []).push(g));
  C.P.forEach(p => { C.PM[p.id] = p; });
  // Tên gọi ngắn: tên riêng; trùng tên riêng (giữa người có trực) thì lấy 2 chữ cuối.
  const chu = p => p.ho_ten.trim().split(/\s+/), dem = {};
  C.P.filter(p => !p.khong_truc).forEach(p => { const k = chu(p).slice(-1)[0]; dem[k] = (dem[k] || 0) + 1; });
  C.P.forEach(p => { const w = chu(p), k = w.slice(-1)[0]; C.NAME[p.id] = p.ten_goi || (dem[k] > 1 && !p.khong_truc ? w.slice(-2).join(' ') : k); });
  C.tenViTri = Object.fromEntries(C.VT.map(v => [v.id, v.ten]));
  return C;
}
let C = dungDanhBa({});
export const danhBa = () => C;
export const datDanhBa = c => { C = c; };
const idTen = (t, c = C) => (c.P.find(p => p.ho_ten === t) || {}).id;
export const tenNgan = (id, c = C) => { const p = c.PM[id]; return p ? (laBS(p) ? 'BS ' : '') + c.NAME[id] : '?'; };
export const hoTen = (id, c = C) => (c.PM[id] || {}).ho_ten || '?';
export const khoaNgan = k => (k || '').replace(/^(KHOA|PHÒNG) /, '');

// ---------- Luật xếp trực cho 1 ngày ----------
// m: { 'ngay|vi_tri_id|thu_tu': nguoi_id }. Trả danh sách câu cảnh báo (không trùng).
export function canhBao(m, ngay, c = C) {
  const w = [], ids = [0, 1].map(i => m[`${ngay}|2|${i}`]).filter(Boolean);
  for (const [k, v] of Object.entries(m)) if (k.startsWith(ngay) && v && c.PM[v] && c.PM[v].khong_truc) w.push(`${c.NAME[v]} không tham gia trực`);
  if (ids.length === 2) {
    const [x, y] = ids;
    if (x === y) w.push('Trực viện: trùng một người');
    else {
      if (c.CAM.some(p => (p.a === x && p.b === y) || (p.a === y && p.b === x))) w.push(`Trực viện: ${c.NAME[x]} và ${c.NAME[y]} không trực chung`);
      const kx = c.PM[x] && c.PM[x].khoa, ky = c.PM[y] && c.PM[y].khoa;
      if (kx && kx === ky && kx !== 'KHOA KHÁM BỆNH') w.push(`Trực viện: cùng ${kx} (chỉ Khoa Khám bệnh được 2 bác sĩ)`);
    }
  }
  const ld = m[`${ngay}|1|0`], bs3 = BS3.map(t => idTen(t, c)), ch = idTen(CHAU, c);
  if (ld && bs3.includes(ld) && !ids.includes(ld)) w.push(`${c.NAME[ld]} trực lãnh đạo thì cũng là bác sĩ trực viện (cột 1)`);
  if (ch && ids.includes(ch) && ![0, 1].map(i => m[`${ngay}|4|${i}`]).includes(ch)) w.push('Châu trực viện thì trực luôn Siêu âm');
  return [...new Set(w)];
}
export const ngaySai = (m, dsNgay, c = C) => dsNgay.filter(n => canhBao(m, n, c).length);

// Chọn 1 ô thì app tự điền các ô kéo theo. Trả [[ô, người], …] cần điền (không sửa m).
export function tuDong(m, key, c = C) {
  const [n, vt] = key.split('|'), out = [];
  if (vt === '1') { const v = m[key]; if (v && BS3.map(t => idTen(t, c)).includes(v)) out.push([`${n}|2|0`, v]); }
  if (vt === '1' || vt === '2') {
    const ch = idTen(CHAU, c), m2 = { ...m }; out.forEach(([k, v]) => { m2[k] = v; });
    if (ch && [0, 1].some(i => m2[`${n}|2|${i}`] === ch) && ![0, 1].some(i => m2[`${n}|4|${i}`] === ch)) out.push([`${n}|4|0`, ch]);
  }
  return out;
}

// Người được đưa vào ô chọn của 1 vị trí (gợi ý theo khoa / danh sách cho phép / bác sĩ).
export function ungVien(vt, cur, tatCa, c = C) {
  let g = c.P.filter(p => !p.khong_truc);
  if (!tatCa && vt.nhom !== 'cbvc') {
    const gy = vt.goi_y_khoa || [];
    if (gy.length) g = g.filter(p => gy.includes(p.khoa));
    if (vt.nguoi_cho_phep && vt.nguoi_cho_phep.length) g = g.filter(p => vt.nguoi_cho_phep.includes(p.id));
    else if (vt.ma === 'truc_vien') g = g.filter(laBS);
  }
  if (cur && c.PM[cur] && !g.some(p => p.id === cur)) g = [c.PM[cur], ...g];
  return g;
}
export const nhomCuaViTri = (vtId, c = C) => c.NHOM[vtId] || null;
// 2.13.0: tên từng ô của vị trí (vi_tri_truc.nhan_o), vd Tài xế: Trực chính, Trực phụ. Vị trí không đặt tên ô thì rỗng.
export const tenO = (vtId, thuTu, c = C) => { const v = c.VT.find(x => x.id === +vtId); return (v && v.nhan_o && v.nhan_o[+thuTu]) || ''; };
export const moTaCa = (vtId, thuTu, c = C) => { const t = tenO(vtId, thuTu, c); return (c.tenViTri[vtId] || '') + (t ? ' · ' + t : ''); };
// Người của 1 ô kèm tên ô: "Trực chính Lộc"; ô không có tên thì chỉ tên người.
export const nguoiTrongO = (vtId, thuTu, id, c = C) => { const t = tenO(vtId, thuTu, c); return (t ? t + ' ' : '') + tenNgan(id, c); };
export const viTriTrongNgay = (ngay, c = C) => { const d = pd(ngay).getDay(), cb = d === 0 || d === 6; return c.VT.filter(v => v.nhom === 'truc' || (cb && v.nhom === 'cbvc')); };

// ---------- Kỳ lịch ----------
export const kyMoiMacDinh = ds => { const tu = ds.length ? add(ds[0].den_ngay, 1) : homNay(); return { tu, den: add(tu, 13) }; };
export const thanhBang = hang => { const m = {}; (hang || []).forEach(r => { m[`${r.ngay}|${r.vi_tri_id}|${r.thu_tu}`] = r.nguoi_id; }); return m; };
export const thanhHang = m => Object.entries(m).filter(([, v]) => v).map(([k, v]) => { const [ngay, vt, tt] = k.split('|'); return { ngay, vi_tri_id: +vt, thu_tu: +tt, nguoi_id: v }; });
// Chép lịch kỳ trước sang kỳ mới: dời đúng số ngày, bỏ người đã thôi trực, bỏ ngày vượt kỳ.
export function chepLich(src, tuCu, tuMoi, denMoi, c = C) {
  const off = Math.round((pd(tuMoi) - pd(tuCu)) / 864e5), m = {};
  for (const [k, v] of Object.entries(src)) { const [n, vt, tt] = k.split('|'), nn = add(n, off); if (nn <= denMoi && !(c.PM[v] && c.PM[v].khong_truc)) m[`${nn}|${vt}|${tt}`] = v; }
  return m;
}
// Người có ca thay đổi giữa 2 bản lịch (để báo khi sửa lịch đã công bố).
export function nguoiThayDoi(m0, m1) {
  const ca = mm => { const r = {}; for (const [k, v] of Object.entries(mm)) { if (!v) continue; const [n, vt] = k.split('|'); (r[v] = r[v] || new Set()).add(n + '|' + vt); } return r; };
  const a = ca(m0), b = ca(m1), ids = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...ids].filter(i => [...(a[i] || [])].sort().join() !== [...(b[i] || [])].sort().join());
}
export function nhatKyThayDoi(ky, m0, m1, c = C) {
  const kk = mm => Object.fromEntries(Object.entries(mm).filter(([, v]) => v)), a0 = kk(m0), a1 = kk(m1), them = [], bo = [], doi = [];
  for (const [k, v] of Object.entries(a1)) { if (!(k in a0)) them.push([k, v]); else if (a0[k] !== v) doi.push([k, a0[k], v]); }
  for (const [k, v] of Object.entries(a0)) if (!(k in a1)) bo.push([k, v]);
  const ng = [...new Set(Object.keys(a1).map(k => k.split('|')[0]))];
  return { tu: ky.tu_ngay, den: ky.den_ngay, trang_thai: ky.trang_thai, anh_chup: Object.entries(a1), them, bo, doi, ngay_con_canh_bao: ng.filter(n => canhBao(m1, n, c).length) };
}

// ---------- Đổi trực ----------
/* Quy trình đổi trực 2.5.0 (anh Duy Linh 14/12/2026): người được đề nghị đồng ý → phòng KHTH duyệt → lịch đổi ngay.
   Lãnh đạo khoa/phòng của hai người (theo chức danh) và Ban Giám đốc chỉ nhận thông báo (máy chủ gửi khi duyệt). */
export const TRANG_THAI_DOI = { cho_b: ['Chờ người được đề nghị trả lời', 'amb'], cho_khth: ['Chờ phòng KHTH duyệt', 'amb'], da_doi: ['Đã đổi', 'grn'], tu_choi: ['Không đồng ý', 'red'], huy: ['Đã hủy', ''] };
export const DANG_CHO_DOI = ['cho_b', 'cho_khth'];
export const QUY_TRINH_DOI = 'Người được đề nghị đồng ý, phòng KHTH duyệt thì lịch đổi ngay. Lãnh đạo khoa/phòng và Ban Giám đốc nhận thông báo.';
// Đề nghị đổi trực người này được thấy: hai bên, người xếp lịch (KHTH), quản trị.
export function doiDuocThay(dts, me, duocXep, laQT) {
  return dts.filter(x => x.nguoi_a === me || x.nguoi_b === me || duocXep || laQT);
}
// Nút người này được bấm trên 1 đề nghị: [mã, nhãn, kiểu]. Mã: b1/b0 k1/k0 h.
export function hanhDongDoi(x, me, duocXep) {
  const act = [];
  if (x.trang_thai === 'cho_b' && x.nguoi_b === me) act.push(['b1', 'Đồng ý', ''], ['b0', 'Không đồng ý', 'sec']);
  if (x.trang_thai === 'cho_khth' && duocXep) act.push(['k1', 'Duyệt đổi trực', ''], ['k0', 'Không đồng ý', 'sec']);
  if (x.nguoi_a === me && DANG_CHO_DOI.includes(x.trang_thai)) act.push(['h', 'Hủy đề nghị', 'sec']);
  return act;
}
export const boDau = t => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
// Người có thể đổi trực với tôi, lọc theo chữ gõ (không dấu, theo tên + khoa), tối đa 60.
export function nguoiDoiDuoc(q, me, c = C) {
  const x = boDau(q);
  return c.P.filter(p => p.id !== me && !p.khong_truc).filter(p => !x || boDau(p.ho_ten + ' ' + (p.khoa || '')).includes(x)).slice(0, 60);
}

// ---------- Thao tác (gọi lớp dữ liệu) ----------
export async function moManHinh() {
  const hom = homNay(), t = toi(), o = await DL.moManHinh(hom, t.id);
  C = dungDanhBa(o);
  return {
    hom, laQT: coQuyen('quan_tri', t), duocXep: C.duocXep, caCuaToi: o.mine || [], ky: o.ky || [],
    doi: doiDuocThay(o.doi || [], t.id, C.duocXep, coQuyen('quan_tri', t)), toiId: t.id,
    dieuChinh: o.dieu_chinh || [], nghiPhep: o.nghi_phep || [],
  };
}

/* ---------- Nghỉ phép, điều chỉnh ca (2.13.0) ----------
   Anh Duy Linh 21/12: người có quyền của khoa/phòng phụ trách vị trí xếp lại ca → trưởng bộ phận duyệt
   → phòng KHTH xác nhận thì lịch mới đổi. Người lập là trưởng bộ phận thì bỏ bước duyệt.
   Máy chủ quyết định quyền và người duyệt (tao_nghi_phep_truc…); ở đây chỉ dựng bảng, kiểm form, chọn nút. */
export const TRANG_THAI_NP = { cho_truong: ['Chờ trưởng bộ phận duyệt', 'amb'], cho_khth: ['Chờ phòng KHTH xác nhận', 'amb'], da_doi: ['Đã đổi', 'grn'], tu_choi: ['Không đồng ý', 'red'], huy: ['Đã hủy', ''] };
export const DANG_CHO_NP = ['cho_truong', 'cho_khth'];
export const LY_DO_MAC_DINH = 'Nghỉ phép';
export const TOI_DA_NGAY_NP = 31;
// Nút trên 1 đề nghị: [mã, nhãn, kiểu]. Mã: d1/d0 trưởng bộ phận, x1/x0 phòng KHTH, h người lập hủy.
// duyet_duoc, xac_nhan_duoc do máy chủ tính (lich_truc_mo).
export function hanhDongNghiPhep(x, me) {
  const act = [];
  if (x.duyet_duoc) act.push(['d1', 'Duyệt', ''], ['d0', 'Không đồng ý', 'sec']);
  if (x.xac_nhan_duoc) act.push(['x1', 'Xác nhận đổi lịch', ''], ['x0', 'Không đồng ý', 'sec']);
  if (x.nguoi_xep === me && DANG_CHO_NP.includes(x.trang_thai)) act.push(['h', 'Hủy', 'sec']);
  return act;
}
// Vị trí người này được lập nghỉ phép, theo thứ tự danh mục.
export const viTriNghiPhep = (dieuChinh, c = C) => {
  const ids = new Set((dieuChinh || []).map(d => d.vi_tri_id));
  return c.VT.filter(v => ids.has(v.id));
};
// Người chọn làm người nghỉ / người thay: người tham gia trực, người của khoa phụ trách vị trí lên trước.
export const nguoiNghiDuoc = (vt, c = C) => ungVienNhom(vt, c);
// Các ca theo ngày của 1 đề nghị: ["23/12: Trực chính Lộc, Trực phụ Nam", …].
export function dongCaNghiPhep(x, c = C) {
  const theoNgay = {};
  (x.ca_moi || []).forEach(r => { (theoNgay[r.ngay] = theoNgay[r.ngay] || []).push(r); });
  return Object.keys(theoNgay).sort().map(n => dm(n) + ': ' + theoNgay[n].sort((a, b) => a.thu_tu - b.thu_tu)
    .map(r => nguoiTrongO(x.vi_tri_id, r.thu_tu, r.nguoi_id, c)).join(', '));
}
// Bảng ca của 1 vị trí trong các ngày nghỉ, lấy từ lịch hiện tại; ô của người nghỉ để trống để xếp người thay.
export function bangNghiPhep(mAll, vt, dsNgay, nguoiNghi) {
  const goc = {}, m = {};
  dsNgay.forEach(n => {
    for (let i = 0; i < vt.so_nguoi; i++) {
      const k = `${n}|${vt.id}|${i}`, v = mAll[k] || null;
      goc[k] = v; m[k] = v === nguoiNghi ? null : v;
    }
  });
  return { goc, m };
}
// Ca gửi máy chủ: mọi ô có người của vị trí trong các ngày đã chọn.
export const thanhCaNghiPhep = (m, vt) => Object.entries(m).filter(([k, v]) => v && +k.split('|')[1] === vt.id)
  .map(([k, v]) => { const [ngay, , tt] = k.split('|'); return { ngay, thu_tu: +tt, nguoi_id: v }; });
// Kiểm form trước khi gửi. Trả câu báo lỗi, hoặc null khi được. Máy chủ kiểm lại lần nữa.
export function kiemNghiPhep(f, hom = homNay(), c = C) {
  if (!f.vt) return 'Chọn vị trí trực';
  if (!f.nguoiNghi) return 'Chọn người nghỉ';
  if (!f.tu || !f.den) return 'Chọn ngày';
  if (f.den < f.tu) return 'Đến ngày phải sau từ ngày';
  if (f.tu < hom) return 'Không điều chỉnh được ca của ngày đã qua';
  const ds = days(f.tu, f.den);
  if (ds.length > TOI_DA_NGAY_NP) return `Mỗi lần điều chỉnh tối đa ${TOI_DA_NGAY_NP} ngày`;
  if (!String(f.lyDo || '').trim()) return 'Nhập lý do';
  const m = f.m || {}, goc = f.goc || {}, o = (mm, n) => Array.from({ length: f.vt.so_nguoi }, (_, i) => mm[`${n}|${f.vt.id}|${i}`]).filter(Boolean);
  if (!ds.some(n => o(goc, n).includes(f.nguoiNghi))) return `${hoTen(f.nguoiNghi, c)} không có ca ${f.vt.ten} trong các ngày đã chọn`;
  for (const n of ds) {
    const ids = o(m, n);
    if (ids.includes(f.nguoiNghi)) return `${hoTen(f.nguoiNghi, c)} nghỉ, không xếp ca ngày ${dm(n)}`;
    if (new Set(ids).size !== ids.length) return `Ngày ${dm(n)} có một người trực hai ô`;
  }
  if (!nguoiThayDoi(goc, m).length) return 'Lịch chưa thay đổi';
  return null;
}
// Cảnh báo quy tắc trực MỚI phát sinh do điều chỉnh (không chặn): [[ngày, [câu…]], …].
export function canhBaoNghiPhep(mAll, m, dsNgay, c = C) {
  const moi = { ...mAll, ...m };
  return dsNgay.map(n => [n, canhBao(moi, n, c).filter(w => !canhBao(mAll, n, c).includes(w))]).filter(([, w]) => w.length);
}
// Lịch toàn viện các ngày nghỉ (để dựng bảng và soát quy tắc). 1 lượt hỏi.
export const moCaNghiPhep = async (tu, den) => thanhBang(await DL.caTrongKy(tu, den));
export function guiNghiPhep(f) {
  const loi = kiemNghiPhep(f);
  if (loi) throw new Error(loi);
  return DL.taoNghiPhep({ p_vi_tri: f.vt.id, p_nguoi_nghi: f.nguoiNghi, p_tu: f.tu, p_den: f.den,
    p_ly_do: String(f.lyDo).trim(), p_ca: thanhCaNghiPhep(f.m, f.vt) });
}
// ma: d1/d0 x1/x0 h (xem hanhDongNghiPhep).
export const xuLyNghiPhep = (ma, id, yKien) => DL.xuLyNghiPhep(ma[0], id, ma[1] === '1', yKien);
/* ---------- Nhóm tua trực (2.4.0) ----------
   Anh Duy Linh 14/12: khoa sắp xếp lại nhân sự tua thì tự điều chỉnh, không báo lại KHTH.
   Ẩn/hiện ở đây chỉ cho gọn mắt; chặn thật nằm ở RLS nhom_truc (hàm duoc_sua_nhom). */

// Vị trí trực mà người đang đăng nhập được sửa nhóm.
export function viTriSuaDuoc(c = C, me = toi()) {
  if (!me) return [];
  const coNhom = c.VT.filter(v => v.nhom === 'truc');
  if (c.duocXep) return coNhom;                       // KHTH và quản trị: tất cả
  // Hồ sơ đăng nhập chỉ có khoa_phong_id; TÊN khoa lấy từ danh bạ trực (ds_nguoi_truc).
  const khoaToi = (c.PM[me.id] || {}).khoa;
  if (!coQuyen('quan_ly_khoa', me) || !khoaToi) return [];
  return coNhom.filter(v => (v.goi_y_khoa || []).includes(khoaToi));
}
export const suaNhomDuoc = (c = C, me = toi()) => viTriSuaDuoc(c, me).length > 0;

// Người có thể xếp vào tua của một vị trí: còn làm, không để "không xếp trực".
// Ưu tiên người của khoa mà vị trí đó phục vụ, còn lại xếp sau để vẫn chọn được khi thiếu người.
export function ungVienNhom(vt, c = C) {
  const khoa = vt.goi_y_khoa || [];
  const duoc = c.P.filter(p => !p.khong_truc);
  const trong = duoc.filter(p => khoa.includes(p.khoa));
  return trong.length ? [...trong, ...duoc.filter(p => !khoa.includes(p.khoa))] : duoc;
}

// Kiểm trước khi gửi: báo ngay tại màn thay vì để máy chủ ném lỗi khó hiểu.
export function kiemNhom(ten, ids, vt) {
  const t = String(ten || '').trim();
  if (!t) return 'Nhóm phải có tên';
  const ds = (ids || []).filter(Boolean);
  if (!ds.length) return 'Nhóm phải có ít nhất một người';
  if (new Set(ds).size !== ds.length) return 'Một người có tên hai lần trong nhóm';
  if (vt && ds.length > vt.so_nguoi) return `Vị trí ${vt.ten} mỗi ca chỉ xếp ${vt.so_nguoi} người`;
  return null;
}

export async function moNhom() {
  const nhom = await DL.dsNhom();
  const vt = viTriSuaDuoc();
  return {
    viTri: vt,
    nhomTheoViTri: Object.fromEntries(vt.map(v => [v.id, nhom.filter(g => g.vi_tri_id === v.id)])),
  };
}
export async function luuNhom(id, viTriId, ten, ids) {
  const vt = C.VT.find(v => v.id === viTriId);
  const loi = kiemNhom(ten, ids, vt);
  if (loi) throw new Error(loi);
  const t = String(ten).trim(), ds = ids.filter(Boolean);
  return id ? DL.suaNhom(id, t, ds) : DL.themNhom(viTriId, t, ds);
}
export const xoaNhom = id => DL.xoaNhom(id);

export const moKy = async ky => thanhBang(await DL.caTrongKy(ky.tu_ngay, ky.den_ngay));
export const taoKy = (tu, den) => DL.taoKy(tu, den);
export async function xoaKy(ky) {
  if (!coQuyen('quan_tri')) throw new Error('Chỉ quản trị được xóa kỳ lịch');
  return DL.xoaKy(ky.id);
}
// Lưu kỳ. Kỳ đã công bố: MÁY CHỦ (luu_lich_truc, v224b) tự báo người bị đổi ca và ghi nhật ký trong cùng giao dịch,
// app không gọi báo riêng nữa (tránh báo trùng / sót khi rớt mạng). Trả số người bị đổi ca để hiện cho người xếp.
export async function luuKy(ky, m0, m1) {
  await DL.luuCa(ky.tu_ngay, ky.den_ngay, thanhHang(m1));
  const bao = ky.trang_thai === 'cong_bo' ? nguoiThayDoi(m0, m1).length : 0;
  DL.ghiNhatKy(toi().id, nhatKyThayDoi(ky, m0, m1));
  return bao;
}
export const congBo = ky => DL.congBo(ky.id);
export async function chepTuKyTruoc(ky) {
  const truoc = await DL.kyLienTruoc(ky.tu_ngay);
  if (!truoc) return null;
  return chepLich(await moKy(truoc), truoc.tu_ngay, ky.tu_ngay, ky.den_ngay);
}
export const caSapToi = nguoiId => DL.caSapToi(nguoiId, homNay());
export function guiDoi(caA, nguoiB, caB, lyDo) {
  if (!nguoiB) throw new Error('Chọn người đổi');
  const [ng, vt, tt] = caA.split('|'), c = caB ? caB.split('|') : [null, null, null];
  return DL.taoDoi({ p_ngay_a: ng, p_vt_a: +vt, p_tt_a: +tt, p_nguoi_b: nguoiB, p_ngay_b: c[0], p_vt_b: c[1] ? +c[1] : null, p_tt_b: c[2] ? +c[2] : null, p_ly_do: lyDo });
}
// ma: b1/b0 d1/d0 k1/k0 h (xem hanhDongDoi).
export const xuLyDoi = (ma, id, yKien) => DL.xuLyDoi(ma[0], id, ma[1] === '1', yKien);
export { days, add };

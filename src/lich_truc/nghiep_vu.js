// LỚP NGHIỆP VỤ — Lịch trực. Luật xếp trực, quyền thao tác, ghép dữ liệu cho giao diện.
// Không đụng DOM, không gọi thẳng máy chủ (chỉ qua du_lieu.js) → kiểm thử được bằng node.
import * as DL from './du_lieu.js';
import { toi, coQuyen } from '../chung/phien.js';
import { add, pd, dm, days, homNay, laNgay } from '../chung/ngay.js';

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
  C.LE = {};   // 2.23.2: ngày lễ trong kỳ đang mở: ngày → tên (dm_ngay_le)
  return C;
}
let C = dungDanhBa({});
let LOAI = {};   // mã loại nghỉ → tên (dm_loai_nghi), nạp khi mở màn
export const danhBa = () => C;
export const datDanhBa = c => { C = c; };
const idTen = (t, c = C) => (c.P.find(p => p.ho_ten === t) || {}).id;
// 2.23.2: ô CBVC làm ngày ghi người ngoài danh sách (người thuê ngoài) dạng '~Tên'.
export const laNgoai = v => typeof v === 'string' && v.startsWith('~');
export const tenNgoai = v => laNgoai(v) ? v.slice(1) : '';
export const tenNgan = (id, c = C) => { if (laNgoai(id)) return tenNgoai(id); const p = c.PM[id]; return p ? (laBS(p) ? 'BS ' : '') + c.NAME[id] : '?'; };
export const hoTen = (id, c = C) => (c.PM[id] || {}).ho_ten || '?';
export const khoaNgan = k => (k || '').replace(/^(KHOA|PHÒNG) /, '');

// ---------- Luật xếp trực cho 1 ngày ----------
// m: { 'ngay|vi_tri_id|thu_tu': nguoi_id }. Trả danh sách câu cảnh báo (không trùng).
export function canhBao(m, ngay, c = C) {
  const w = [], ids = [0, 1].map(i => m[`${ngay}|2|${i}`]).filter(Boolean);
  for (const [k, v] of Object.entries(m)) if (k.startsWith(ngay) && v && c.PM[v] && c.PM[v].khong_truc && laViTriTruc(k.split('|')[1], c)) w.push(`${c.NAME[v]} không tham gia trực`);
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
  // 2.23.2: CBVC làm ngày, trực báo cáo chọn được cả người làm hành chính (không tham gia trực).
  let g = vt.nhom === 'truc' ? c.P.filter(p => !p.khong_truc) : c.P.slice();
  if (!tatCa && vt.nhom !== 'cbvc') {
    const gy = vt.goi_y_khoa || [];
    if (gy.length) g = g.filter(p => gy.includes(p.khoa));
    if (vt.nguoi_cho_phep && vt.nguoi_cho_phep.length) g = g.filter(p => vt.nguoi_cho_phep.includes(p.id));
    else if (vt.ma === 'truc_vien') g = g.filter(laBS);
  }
  if (cur && c.PM[cur] && !g.some(p => p.id === cur)) g = [c.PM[cur], ...g];   // ô người ngoài danh sách ('~Tên') giao diện tự thêm
  return g;
}
export const viTri = (id, c = C) => c.VT.find(v => v.id === +id);
export const nhomCuaViTri = (vtId, c = C) => c.NHOM[vtId] || null;
// 2.13.0: tên từng ô của vị trí (vi_tri_truc.nhan_o), vd Tài xế: Trực chính, Trực phụ. Vị trí không đặt tên ô thì rỗng.
export const tenO = (vtId, thuTu, c = C) => { const v = c.VT.find(x => x.id === +vtId); return (v && v.nhan_o && v.nhan_o[+thuTu]) || ''; };
export const moTaCa = (vtId, thuTu, c = C) => { const t = tenO(vtId, thuTu, c); return (c.tenViTri[vtId] || '') + (t ? ' · ' + t : ''); };
// Người của 1 ô kèm tên ô: "Trực chính Lộc"; ô không có tên thì chỉ tên người.
export const nguoiTrongO = (vtId, thuTu, id, c = C) => { const t = tenO(vtId, thuTu, c); return (t ? t + ' ' : '') + tenNgan(id, c); };
// 2.23.2: CBVC làm ngày hiện thứ 7, chủ nhật và ngày lễ, Tết. Trực báo cáo không nằm trong thẻ ngày: xếp theo khoảng ngày (dienBaoCao).
export const laLe = (ngay, c = C) => !!(c.LE || {})[ngay];
export const tenLe = (ngay, c = C) => (c.LE || {})[ngay] || '';
export const coLamNgay = (ngay, c = C) => { const d = pd(ngay).getDay(); return d === 0 || d === 6 || laLe(ngay, c); };
export const laViTriTruc = (vtId, c = C) => { const v = c.VT.find(x => x.id === +vtId); return !v || v.nhom === 'truc'; };
export const viTriTrongNgay = (ngay, c = C) => { const cb = coLamNgay(ngay, c); return c.VT.filter(v => v.nhom === 'truc' || (cb && v.nhom === 'cbvc')); };
export const viTriBaoCao = (c = C) => c.VT.find(v => v.nhom === 'bao_cao') || null;
// Điền trực báo cáo cho các ngày từ tu đến den (trong kỳ): ids là người theo thứ tự ô; ids rỗng thì bỏ trực báo cáo các ngày đó.
export function dienBaoCao(m, tu, den, ids, dsNgay, c = C) {
  const v = viTriBaoCao(c), out = { ...m };
  if (!v) return out;
  const ds = (ids || []).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).slice(0, v.so_nguoi);
  dsNgay.filter(n => n >= tu && n <= den).forEach(n => { for (let i = 0; i < v.so_nguoi; i++) out[`${n}|${v.id}|${i}`] = ds[i] || null; });
  return out;
}
// Gom trực báo cáo thành các khoảng ngày liền nhau cùng người: [{ tu, den, ids }].
export function tomTatBaoCao(m, dsNgay, c = C) {
  const v = viTriBaoCao(c), out = [];
  if (!v) return out;
  dsNgay.forEach(n => {
    const ids = Array.from({ length: v.so_nguoi }, (_, i) => m[`${n}|${v.id}|${i}`]).filter(Boolean), k = ids.join(',');
    const t = out[out.length - 1];
    if (!ids.length) return;
    if (t && t.k === k && add(t.den, 1) === n) t.den = n; else out.push({ tu: n, den: n, ids, k });
  });
  return out.map(({ tu, den, ids }) => ({ tu, den, ids }));
}

// ---------- Kỳ lịch ----------
export const kyMoiMacDinh = ds => { const tu = ds.length ? add(ds[0].den_ngay, 1) : homNay(); return { tu, den: add(tu, 13) }; };
export const thanhBang = (hang, ngoai) => {
  const m = {};
  (hang || []).forEach(r => { m[`${r.ngay}|${r.vi_tri_id}|${r.thu_tu}`] = r.nguoi_id; });
  (ngoai || []).forEach(r => { m[`${r.ngay}|${r.vi_tri_id}|${r.thu_tu}`] = '~' + r.ten; });   // 2.23.2
  return m;
};
export const thanhHang = m => Object.entries(m).filter(([, v]) => v && v !== '~').map(([k, v]) => {
  const [ngay, vt, tt] = k.split('|');
  return laNgoai(v) ? { ngay, vi_tri_id: +vt, thu_tu: +tt, ten_ngoai: tenNgoai(v) } : { ngay, vi_tri_id: +vt, thu_tu: +tt, nguoi_id: v };
});
// Chép lịch kỳ trước sang kỳ mới: dời đúng số ngày, bỏ người đã thôi trực, bỏ ngày vượt kỳ.
export function chepLich(src, tuCu, tuMoi, denMoi, c = C) {
  const off = Math.round((pd(tuMoi) - pd(tuCu)) / 864e5), m = {};
  for (const [k, v] of Object.entries(src)) {
    const [n, vt, tt] = k.split('|'), nn = add(n, off), x = c.VT.find(q => q.id === +vt) || { nhom: 'truc' };
    if (nn > denMoi || !v) continue;
    // 2.23.2: không chép trực báo cáo, người ngoài danh sách; CBVC làm ngày chỉ chép sang thứ 7, chủ nhật, lễ.
    if (x.nhom === 'bao_cao' || laNgoai(v) || (x.nhom === 'cbvc' && !coLamNgay(nn, c))) continue;
    if (x.nhom === 'truc' && c.PM[v] && c.PM[v].khong_truc) continue;
    m[`${nn}|${vt}|${tt}`] = v;
  }
  return m;
}
// Người có ca thay đổi giữa 2 bản lịch (để báo khi sửa lịch đã công bố).
export function nguoiThayDoi(m0, m1) {
  const ca = mm => { const r = {}; for (const [k, v] of Object.entries(mm)) { if (!v || laNgoai(v)) continue; const [n, vt] = k.split('|'); (r[v] = r[v] || new Set()).add(n + '|' + vt); } return r; };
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
  LOAI = Object.fromEntries((o.loai_nghi || []).map(l => [l.ma, l.ten]));
  return {
    hom, laQT: coQuyen('quan_tri', t), duocXep: C.duocXep, caCuaToi: o.mine || [], ky: o.ky || [],
    doi: doiDuocThay(o.doi || [], t.id, C.duocXep, coQuyen('quan_tri', t)), toiId: t.id,
    lapNghi: !!o.lap_nghi, loaiNghi: o.loai_nghi || [], ...dongThangDon(o.don_nghi, o.don_nghi_ds_thang, dauThang(hom), hom),
  };
}

/* ---------- Đơn nghỉ (2.14.0) ----------
   Anh Duy Linh 21/12: nghỉ ghi cho mọi nhân viên (bảng công đọc sau), có ca trực thì xếp người thay;
   ai lập cũng chỉ thấy người khoa/phòng mình; chọn người thay đúng nghề của vị trí.
   Máy chủ quyết định quyền, người duyệt và các ô phải xếp lại (tao_don_nghi…); ở đây chỉ dựng bảng, kiểm form, chọn nút. */
export const TRANG_THAI_DN = { cho_truong: ['Chờ duyệt', 'amb'], cho_khth: ['Chờ phòng KHTH xác nhận', 'amb'], da_duyet: ['Đã duyệt', 'grn'], tu_choi: ['Không đồng ý', 'red'], huy: ['Đã hủy', ''] };
export const DANG_CHO_DN = ['cho_truong', 'cho_khth'];
export const LUI_TOI_DA_DN = 31;   // ghi bù đơn nghỉ tối đa 31 ngày đã qua (máy chủ kiểm lại)
// Nút trên 1 đơn: [mã, nhãn, kiểu]. Mã: d1/d0 trưởng bộ phận, x1/x0 phòng KHTH, h người lập hủy.
// duyet_duoc, xac_nhan_duoc do máy chủ tính (lich_truc_mo).
export function hanhDongDon(x, me) {
  const act = [];
  if (x.duyet_duoc) act.push(['d1', 'Duyệt', ''], ['d0', 'Không đồng ý', 'sec']);
  if (x.xac_nhan_duoc) act.push(['x1', 'Xác nhận đổi lịch', ''], ['x0', 'Không đồng ý', 'sec']);
  if (x.nguoi_lap === me && DANG_CHO_DN.includes(x.trang_thai)) act.push(['h', 'Hủy', 'sec']);
  return act;
}
export const khoaCua = (id, c = C) => (c.PM[id] || {}).khoa || null;
// Người được lập đơn nghỉ: người cùng khoa/phòng với người lập (kể cả người không trực).
export const nguoiNghiDuoc = (me, c = C) => { const k = khoaCua(me, c); return k ? c.P.filter(p => p.khoa === k) : []; };
// Người thay 1 ô: cùng khoa/phòng người lập, có tham gia trực, đúng nghề của vị trí (vi_tri_truc.nghe_nghiep),
// trong danh sách cho phép nếu vị trí có. Người đang có tên ở ô đó luôn có trong danh sách.
export function nguoiThayDuoc(vt, cur, nguoiNghi, me, c = C) {
  const k = khoaCua(me, c), nghe = vt.nghe_nghiep || [], cho = vt.nguoi_cho_phep || [];
  const g = c.P.filter(p => p.khoa === k && !p.khong_truc && p.id !== nguoiNghi
    && (!nghe.length || nghe.includes(p.nghe_nghiep_ma)) && (!cho.length || cho.includes(p.id)));
  return cur && cur !== nguoiNghi && c.PM[cur] && !g.some(p => p.id === cur) ? [c.PM[cur], ...g] : g;
}
const ngayKhoang = (tu, den) => tu === den ? dm(tu) : `${dm(tu)} – ${dm(den)}`;
export const moTaDon = (x, c = C) => `${hoTen(x.nguoi_nghi, c)} · ${tenLoai(x.loai_nghi_ma)} ${ngayKhoang(x.tu_ngay, x.den_ngay)}`;
export const tenLoai = ma => LOAI[ma] || 'Nghỉ';
// Ca sau điều chỉnh của 1 đơn: ["Tài xế 23/12: Trực chính Lộc, Trực phụ Nam", …].
export function dongCaDon(x, c = C) {
  const out = [];
  (x.ca || []).forEach(v => {
    const theoNgay = {};
    (v.ca_moi || []).forEach(r => { (theoNgay[r.ngay] = theoNgay[r.ngay] || []).push(r); });
    Object.keys(theoNgay).sort().forEach(n => out.push(`${c.tenViTri[v.vi_tri_id] || ''} ${dm(n)}: ` + theoNgay[n].sort((a, b) => a.thu_tu - b.thu_tu)
      .map(r => nguoiTrongO(v.vi_tri_id, r.thu_tu, r.nguoi_id, c)).join(', ')));
  });
  return out;
}
// Các ô phải xếp lại: vị trí người nghỉ có ca trong các ngày nghỉ (từ hôm nay), mỗi vị trí đủ mọi ngày của đơn
// từ hôm nay tới ngày cuối, nằm trong kỳ lịch đã tạo (anh Linh 22/12: ngày người nghỉ không trực, người khác vẫn đổi).
// ky: [{tu_ngay, den_ngay}]; trống thì lấy mọi ngày. Trả [[vtId, [ngày…]], …] theo thứ tự vị trí.
export function caCuaNguoiNghi(mAll, nguoiNghi, tu, den, hom = homNay(), ky = []) {
  const bd = tu > hom ? tu : hom, vts = new Set();
  if (bd > den) return [];
  for (const [k, v] of Object.entries(mAll)) {
    const [n, vt] = k.split('|');
    if (v === nguoiNghi && n >= bd && n <= den) vts.add(+vt);
  }
  const ds = days(bd, den).filter(n => !ky.length || ky.some(x => n >= x.tu_ngay && n <= x.den_ngay));
  return [...vts].sort((a, b) => a - b).map(vt => [vt, ds]);
}
// Gợi ý cho vị trí 2 người xoay vòng (tài xế): người nghỉ vắng thì 2 người còn lại chạy đôi, đổi chính phụ mỗi ngày.
// Ngày đầu người nghỉ có ca: người còn lại giữ ô của mình, người kia vào ô người nghỉ; các ngày sau đổi ô xen kẽ.
// Ngày trước đó giữ nguyên. Không đúng 2 người còn lại thì không gợi ý. Trả bảng m mới (không sửa bảng cũ).
export function goiYChayDoi(m, goc, vt, ds, nguoiNghi) {
  if (!vt || vt.so_nguoi !== 2) return m;
  const k = (n, i) => `${n}|${vt.id}|${i}`;
  const con = new Set(ds.flatMap(n => [goc[k(n, 0)], goc[k(n, 1)]]).filter(x => x && x !== nguoiNghi));
  const moc = ds.find(n => goc[k(n, 0)] === nguoiNghi || goc[k(n, 1)] === nguoiNghi);
  if (con.size !== 2 || !moc) return m;
  const oNghi = goc[k(moc, 0)] === nguoiNghi ? 0 : 1, giu = goc[k(moc, 1 - oNghi)];
  if (!giu || !con.has(giu)) return m;
  const kia = [...con].find(x => x !== giu), dau = oNghi === 0 ? [kia, giu] : [giu, kia], r = { ...m };
  ds.filter(n => n >= moc).forEach(n => {
    const le = Math.round((pd(n) - pd(moc)) / 864e5) % 2 === 1, cap = le ? [dau[1], dau[0]] : dau;
    r[k(n, 0)] = cap[0]; r[k(n, 1)] = cap[1];
  });
  return r;
}
// Gợi ý cho mọi vị trí của đơn.
export function goiYDon(m, goc, ca, nguoiNghi, c = C) {
  return ca.reduce((r, [vtId, ds]) => goiYChayDoi(r, goc, c.VT.find(v => v.id === vtId), ds, nguoiNghi), m);
}
// Bảng các ô phải xếp lại: lấy từ lịch hiện tại, ô của người nghỉ để trống.
export function bangDon(mAll, ca, nguoiNghi, c = C) {
  const goc = {}, m = {};
  ca.forEach(([vtId, ds]) => {
    const vt = c.VT.find(v => v.id === vtId), so = vt ? vt.so_nguoi : 1;
    ds.forEach(n => { for (let i = 0; i < so; i++) { const k = `${n}|${vtId}|${i}`, v = mAll[k] || null; goc[k] = v; m[k] = v === nguoiNghi ? null : v; } });
  });
  return { goc, m };
}
// Ca gửi máy chủ: đủ mọi ô đã dựng (ô trống gửi null).
export const thanhCaDon = m => Object.keys(m).sort().map(k => { const [ngay, vt, tt] = k.split('|'); return { vi_tri_id: +vt, ngay, thu_tu: +tt, nguoi_id: m[k] || null }; });
// Kiểm form trước khi gửi. Trả câu báo lỗi, hoặc null khi được. Máy chủ kiểm lại lần nữa.
export function kiemDon(f, hom = homNay(), c = C) {
  if (!f.nguoiNghi) return 'Chọn người nghỉ';
  if (!f.loai) return 'Chọn loại nghỉ';
  if (!laNgay(f.tu) || !laNgay(f.den)) return 'Chọn ngày';
  if (f.den < f.tu) return 'Đến ngày phải sau từ ngày';
  if (f.tu < add(hom, -LUI_TOI_DA_DN)) return `Chỉ ghi đơn nghỉ trong vòng ${LUI_TOI_DA_DN} ngày đã qua`;
  if (days(f.tu, f.den).length > 366) return 'Mỗi đơn tối đa 366 ngày';
  if (String(f.lyDo || '').length > 300) return 'Lý do tối đa 300 ký tự';
  const m = f.m || {}, nhom = {};
  for (const [k, v] of Object.entries(m)) {
    if (!v) continue;
    const [n, vt] = k.split('|');
    if (v === f.nguoiNghi) return `${hoTen(f.nguoiNghi, c)} nghỉ, không xếp ca ngày ${dm(n)}`;
    const g = n + '|' + vt;
    if ((nhom[g] = nhom[g] || new Set()).has(v)) return `Ngày ${dm(n)} có một người trực hai ô`;
    nhom[g].add(v);
  }
  return null;
}
// Cảnh báo quy tắc trực MỚI phát sinh do điều chỉnh (không chặn): [[ngày, [câu…]], …].
export function canhBaoDon(mAll, m, c = C) {
  const moi = { ...mAll, ...m }, ds = [...new Set(Object.keys(m).map(k => k.split('|')[0]))].sort();
  return ds.map(n => [n, canhBao(moi, n, c).filter(w => !canhBao(mAll, n, c).includes(w))]).filter(([, w]) => w.length);
}
// Lịch toàn viện các ngày nghỉ còn tới (để dựng bảng và soát quy tắc). 1 lượt hỏi; ngày đã qua thì không hỏi.
export async function moCaDon(tu, den, hom = homNay()) {
  const bd = tu > hom ? tu : hom;
  return bd > den ? {} : thanhBang(await DL.caTrongKy(bd, den));
}
export function guiDon(f) {
  const loi = kiemDon(f);
  if (loi) throw new Error(loi);
  return DL.taoDonNghi({ p_nguoi_nghi: f.nguoiNghi, p_loai: f.loai, p_tu: f.tu, p_den: f.den,
    p_ly_do: String(f.lyDo || '').trim() || null, p_ca: thanhCaDon(f.m || {}) });
}
// ma: d1/d0 x1/x0 h (xem hanhDongDon).
/* 1.0.0: đơn nghỉ xem theo tháng (anh Linh 31/12 "chỉ hiện trong tháng thôi, qua tháng là thành tháng 1-2-3-4-5").
   Tháng của đơn = các tháng có ngày nghỉ; đơn đang chờ chính mình duyệt/xác nhận luôn hiện (máy chủ lọc, don_nghi_ds). */
export const dauThang = n => n.slice(0, 8) + '01';
export const tenThang = t => `Tháng ${+t.slice(5, 7)}/${t.slice(0, 4)}`;
// Các tháng để chọn: tháng có đơn (máy chủ) và tháng hiện tại, mới nhất trên.
export const dsThangDon = (ds, hom) => [...new Set([...(ds || []), dauThang(hom)])].sort().reverse();
function dongThangDon(don, ds, thang, hom) {
  return { donNghi: don || [], thangDon: thang, dsThangDon: dsThangDon(ds, hom), coDonNghi: !!((ds && ds.length) || (don && don.length)) };
}
export async function donNghiThang(thang) {
  const o = await DL.donNghiThang(thang);
  return dongThangDon(o.don, o.ds_thang, o.thang || dauThang(thang), homNay());
}
export const xuLyDon = (ma, id, yKien) => DL.xuLyDonNghi(ma[0], id, ma[1] === '1', yKien);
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

// 2.23.2: đọc kèm người ngoài danh sách và ngày lễ của kỳ (lich_truc_phu); lỗi thì vẫn mở được lịch như cũ.
export async function moKy(ky) {
  const [hang, phu] = await Promise.all([DL.caTrongKy(ky.tu_ngay, ky.den_ngay), DL.phuTrongKy(ky.tu_ngay, ky.den_ngay).catch(() => null)]);
  C.LE = Object.fromEntries(((phu && phu.le) || []).map(l => [l.ngay, l.ten]));
  return thanhBang(hang, phu && phu.ngoai);
}

/* ---------- 2.15.0: ghi chú nghỉ phép trên lịch trực ----------
   Anh Linh 22/12: chỉ người có trực, chỉ đơn đã duyệt xong, ghi "nghỉ phép"; ngày không ai nghỉ thì không ghi. */
const NGHE_NGAN = { bac_si: 'BS', y_si: 'YS', dieu_duong: 'ĐD', ho_sinh: 'HS', ktv_xet_nghiem: 'KTV', ktv_hinh_anh: 'KTV', ktv_khac: 'KTV', lai_xe: 'TX', cong_nghe_thong_tin: 'CNTT' };
const THU_NGHE = ['bac_si', 'y_si', 'dieu_duong', 'ho_sinh', 'ktv_xet_nghiem', 'ktv_hinh_anh', 'ktv_khac', 'lai_xe', 'cong_nghe_thong_tin'];
export const tenNghi = (id, c = C) => {
  const p = c.PM[id]; if (!p) return '?';
  const t = p.nghe_nghiep_ma ? NGHE_NGAN[p.nghe_nghiep_ma] : (laBS(p) ? 'BS' : '');
  return (t ? t + ' ' : '') + c.NAME[id];
};
// ds: [{ ngay, nguoi_id }] → { ngay: 'BS An, TX Thực nghỉ phép' }; ngày không ai nghỉ thì không có khóa.
export function ghiChuNghi(ds, c = C) {
  const theoNgay = {};
  (ds || []).forEach(r => { const a = theoNgay[r.ngay] = theoNgay[r.ngay] || []; if (!a.includes(r.nguoi_id)) a.push(r.nguoi_id); });
  const hang = id => { const i = THU_NGHE.indexOf((c.PM[id] || {}).nghe_nghiep_ma); return i < 0 ? THU_NGHE.length : i; };
  return Object.fromEntries(Object.entries(theoNgay).map(([n, ids]) =>
    [n, ids.slice().sort((x, y) => hang(x) - hang(y) || tenNghi(x, c).localeCompare(tenNghi(y, c), 'vi')).map(id => tenNghi(id, c)).join(', ') + ' nghỉ phép']));
}
// 2.23.3: bản in theo mẫu lịch Tết: mỗi người nghỉ một dòng theo khoảng ngày liền nhau.
// ds: [{ ngay, nguoi_id }] → [{ id, tu, den }], xếp theo ngày bắt đầu rồi nghề, tên như ghi chú.
export function nghiTheoKhoang(ds, c = C) {
  const theoNguoi = {};
  (ds || []).forEach(r => { const a = theoNguoi[r.nguoi_id] = theoNguoi[r.nguoi_id] || []; if (!a.includes(r.ngay)) a.push(r.ngay); });
  const hang = id => { const i = THU_NGHE.indexOf((c.PM[id] || {}).nghe_nghiep_ma); return i < 0 ? THU_NGHE.length : i; }, out = [];
  Object.entries(theoNguoi).forEach(([id, ngay]) => ngay.sort().forEach(n => {
    const t = out.find(x => x.id === id && add(x.den, 1) === n);
    if (t) t.den = n; else out.push({ id, tu: n, den: n });
  }));
  return out.sort((x, y) => (x.tu < y.tu ? -1 : x.tu > y.tu ? 1 : 0) || hang(x.id) - hang(y.id) || tenNghi(x.id, c).localeCompare(tenNghi(y.id, c), 'vi'));
}
// Khoảng ngày kiểu văn bản: "09 - 22/02/2026", "28/01 - 05/02/2026", "30/12/2026 - 02/01/2027"; một ngày: "05/02/2026".
export function khoangNgay(tu, den) {
  const [y1, m1, d1] = tu.split('-'), [y2, m2, d2] = den.split('-'), cuoi = `${d2}/${m2}/${y2}`;
  if (tu === den) return cuoi;
  return (y1 !== y2 ? `${d1}/${m1}/${y1}` : m1 !== m2 ? `${d1}/${m1}` : d1) + ' - ' + cuoi;
}
export const dongNghi = (x, c = C) => `${tenNghi(x.id, c)} nghỉ phép ${x.tu === x.den ? 'ngày' : 'từ'} ${khoangNgay(x.tu, x.den)}`;
// Máy chủ chưa có hàm hoặc lỗi mạng thì lịch vẫn mở, chỉ không có ghi chú.
// 2.22.0: giữ lại danh sách nghỉ của kỳ vừa mở để kiểm trước khi lưu (nghiep_vu_kiem.js).
let NGHI = [];
export async function nghiTrongKy(ky) {
  NGHI = [];
  try { NGHI = await DL.nghiTrongKy(ky.tu_ngay, ky.den_ngay) || []; return ghiChuNghi(NGHI); } catch (_) { return {}; }
}
export const nghiDaNap = () => NGHI;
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
  const le = C.LE;   // moKy kỳ trước đổi C.LE: giữ ngày lễ của kỳ đang soạn
  const src = await moKy(truoc);
  C.LE = le;
  return chepLich(src, truoc.tu_ngay, ky.tu_ngay, ky.den_ngay);
}
export const caSapToi = nguoiId => DL.caSapToi(nguoiId, homNay());
// 2.18.1: đổi chéo là mặc định (anh Linh 23/12: "a trực 24 đổi b trực 25 thì 2 bạn này đổi cho nhau"): phải chọn ca nhận lại,
// hoặc chọn rõ "trực thay" (CA_TRUC_THAY). Một đề nghị đổi cả hai ca; không gửi đề nghị ngược lại.
export const CA_TRUC_THAY = 'thay';
export function guiDoi(caA, nguoiB, caB, lyDo) {
  if (!nguoiB) throw new Error('Chọn người đổi');
  if (!caB) throw new Error('Chọn ca nhận lại');
  const [ng, vt, tt] = caA.split('|'), c = caB !== CA_TRUC_THAY ? caB.split('|') : [null, null, null];
  return DL.taoDoi({ p_ngay_a: ng, p_vt_a: +vt, p_tt_a: +tt, p_nguoi_b: nguoiB, p_ngay_b: c[0], p_vt_b: c[1] ? +c[1] : null, p_tt_b: c[2] ? +c[2] : null, p_ly_do: lyDo });
}
// ma: b1/b0 d1/d0 k1/k0 h (xem hanhDongDoi).
export const xuLyDoi = (ma, id, yKien) => DL.xuLyDoi(ma[0], id, ma[1] === '1', yKien);
export { days, add };

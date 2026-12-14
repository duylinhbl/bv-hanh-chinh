// Lớp nghiệp vụ màn Việc: lọc, tìm, xếp, đếm, quyền, quy trình theo bước, gia hạn, kiểm form giao việc.
// Không đụng màn hình, không biết bảng nào: chạy được bằng node (tests/viec_nghiep_vu.test.js).
import * as DL from './du_lieu.js';
import { toi, coQuyen, laLanhDao } from '../chung/phien.js';

export const NGAY = 864e5, TOI_DA_THE = 6, TOI_DA_PH = 5;
const DONG = ['da_dong', 'huy'];

// ---- Danh sách ----
export const qua = (v, bay = Date.now()) => !!v.han && Date.parse(v.han) < bay && !DONG.includes(v.trang_thai);
// 2.2.1: mô tả hạn cho màn chi tiết: "10:00 · 11/12/2026" + "Quá hạn 2 ngày" / "Còn 3 giờ" / "Còn 5 ngày".
// muc: 'qua' (đỏ), 'gan' (≤ 24 giờ, vàng), '' (thường). Việc đã xong/đã đóng thì không nhắc còn/quá.
export function moTaHan(v, bay = Date.now()) {
  if (!v || !v.han) return null;
  const d = new Date(v.han), h2 = n => String(n).padStart(2, '0');
  const chu = `${h2(d.getHours())}:${h2(d.getMinutes())} · ${h2(d.getDate())}/${h2(d.getMonth() + 1)}/${d.getFullYear()}`;
  if (DONG.includes(v.trang_thai)) return { chu, muc: '', con: '' };
  const ms = d.getTime() - bay, gio = Math.abs(ms) / 36e5, ngay = Math.floor(gio / 24);
  const bao = ngay >= 1 ? ngay + ' ngày' : Math.max(1, Math.floor(gio)) + ' giờ';
  return ms < 0 ? { chu, muc: 'qua', con: 'Quá hạn ' + bao } : { chu, muc: gio <= 24 ? 'gan' : '', con: 'Còn ' + bao };
}
export const thuHan = v => v.han ? Date.parse(v.han) : 9e15;
// Việc mình PHỐI HỢP (chủ trì là người khác).
export const chuanPH = (d, toiId) => (d || []).filter(v => v && v.trang_thai !== 'huy' && v.nguoi_nhan !== toiId).map(v => ({ ...v, ph: true }));
export const gopPH = (d, ph) => { const co = new Set((d || []).map(v => v.id)); return (d || []).concat((ph || []).filter(v => !co.has(v.id) && v.trang_thai !== 'huy')).sort((a, b) => thuHan(a) - thuHan(b)); };
// Việc nhân viên TỰ GIAO cho mình là việc riêng của họ (anh Linh chốt 08/12) — màn Giao không hiện.
export const locTuGiao = (d, toiId) => (d || []).filter(v => !(v.tu_giao && v.nguoi_giao !== toiId));
// Chỉ hiện việc gần tới hạn, hạn gần nhất lên trước, cắt ở 6 thẻ; phần còn lại ở bảng cả năm.
export function locGan(data, soNgay, bay = Date.now()) {
  const moc = bay + soNgay * NGAY;
  const g = data.filter(v => !v.han || Date.parse(v.han) <= moc).sort((a, b) => thuHan(a) - thuHan(b));
  return { sap: g.slice(0, TOI_DA_THE), xa: data.length - Math.min(g.length, TOI_DA_THE) };
}
export function dem(data, bay = Date.now()) {
  const nay = new Date(bay).toDateString();
  return { qua: data.filter(v => qua(v, bay)).length, homNay: data.filter(v => v.han && new Date(v.han).toDateString() === nay).length, mo: data.length };
}
// 2.3.0: đầu màn Việc ghi thứ, ngày (văn phong hành chính), thay câu chào.
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const ngayHomNay = (bay = Date.now()) => { const d = new Date(bay), z = n => String(n).padStart(2, '0'); return `${THU[d.getDay()]}, ${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const namCua = v => new Date(v.han || v.tao_luc).getFullYear();
export function bangNam(data, nam, namNay = new Date().getFullYear()) {
  const nams = [...new Set((data || []).map(namCua))].sort((x, y) => y - x), n = nam || namNay;
  if (!nams.includes(n)) { nams.push(n); nams.sort((x, y) => y - x); }
  const ds = (data || []).filter(v => namCua(v) === n);
  return { nams, nam: n, ds, mo: ds.filter(v => v.trang_thai !== 'da_dong').length };
}
// 2.3.0: tìm và lọc việc trong bảng cả năm. tu: từ khóa (không dấu cũng được, nhiều từ thì khớp đủ các từ)
// trên tên việc, nội dung, người chủ trì, người giao. tt: một trong LOC_TT. tenFn(id) → họ tên.
export const LOC_TT = [['', 'Tất cả'], ['chua_xong', 'Chưa hoàn thành'], ['qua_han', 'Quá hạn'], ['cho_xac_nhan', 'Chờ xác nhận'], ['gia_han', 'Đề nghị gia hạn'], ['da_dong', 'Đã hoàn thành']];
export function khopTT(v, tt, bay = Date.now()) {
  switch (tt || '') {
    case '': return true;
    case 'chua_xong': return !DONG.includes(v.trang_thai);
    case 'qua_han': return qua(v, bay);
    case 'cho_xac_nhan': return v.trang_thai === 'cho_xac_nhan';
    case 'gia_han': return !!v.ghCho;
    case 'da_dong': return v.trang_thai === 'da_dong';
    default: return true;
  }
}
export function locViec(ds, { tu = '', tt = '' } = {}, tenFn = () => '', bay = Date.now()) {
  const tus = boDau(tu).split(/\s+/).filter(Boolean);
  return (ds || []).filter(v => {
    if (!khopTT(v, tt, bay)) return false;
    if (!tus.length) return true;
    const chu = boDau([v.tieu_de, v.mo_ta, tenFn(v.nguoi_nhan), tenFn(v.nguoi_giao)].filter(Boolean).join(' '));
    return tus.every(t => chu.includes(t));
  });
}
// Gắn cờ "đang có đề nghị gia hạn chờ duyệt" lên việc (danh sách id từ viec_ds.gh).
export const ganGiaHan = (ds, gh) => { const c = new Set(gh || []); return (ds || []).map(v => c.has(v.id) ? { ...v, ghCho: true } : v); };

// ---- Quy trình theo bước: [{ten,goi_y,nut,xong,luc,boi,ghi,bo_qua}] ----
export const dsBuoc = v => Array.isArray(v && v.cac_buoc) && v.cac_buoc.length ? v.cac_buoc : null;
export const buocDang = B => { const i = B.findIndex(b => !b.xong); return i < 0 ? B.length : i; };
export const buocTuLoai = l => { const B = (l && Array.isArray(l.buoc) ? l.buoc : []).map(b => ({ ten: b.ten, goi_y: b.goi_y || '', nut: b.nut || null, xong: false })); return B.length ? B : null; };
// Ghi xong / bỏ qua bước đang làm. Bỏ qua phải có lý do. Xong bước cuối → báo hoàn thành.
export function ghiBuoc(v, boQua, ghi, toiId, luc = new Date().toISOString()) {
  const B = dsBuoc(v); if (!B) throw new Error('Việc này không chạy theo bước');
  const i = buocDang(B); if (i >= B.length) throw new Error('Đã xong cả các bước');
  ghi = (ghi || '').trim();
  if (boQua && !ghi) throw new Error('Bỏ qua bước thì ghi lý do vào ô ghi chú');
  const M = B.map(x => ({ ...x })); M[i] = { ...M[i], xong: true, bo_qua: !!boQua, luc, boi: toiId, ghi: ghi || null };
  const xongHet = M.every(x => x.xong);
  return { M, i, xongHet, trangThai: xongHet && v.trang_thai !== 'da_dong' ? 'cho_xac_nhan' : null,
    ghiChu: (boQua ? 'Bỏ qua bước ' : 'Hoàn thành bước ') + (i + 1) + '. ' + M[i].ten + (ghi ? ': ' + ghi : '') };
}

// ---- Quyền trên 1 việc (máy chủ vẫn là chốt chặn cuối bằng RLS) ----
export function quyen(v, me, PHs = [], GH = []) {
  const mo = !DONG.includes(v.trang_thai), B = dsBuoc(v);
  const laNhan = v.nguoi_nhan === me.id, laNguoiGiao = v.nguoi_giao === me.id;
  const laGiao = laNguoiGiao || coQuyen('toan_vien', me);
  const laPH = PHs.includes(me.id), phMo = laPH && mo;
  const ghCho = (GH || []).find(g => g.trang_thai === 'cho_duyet') || null;
  const opts = [];
  if (laNhan && !B) opts.push(['dang_lam', 'Đang thực hiện'], ['cho_xac_nhan', 'Báo hoàn thành']);
  if (laNguoiGiao && !B) opts.push(['da_dong', 'Xác nhận hoàn thành']);
  return { laNhan, laNguoiGiao, laGiao, laPH, phMo, opts, ghCho,
    duocLam: (laNhan || laNguoiGiao) && v.trang_thai !== 'da_dong',
    capNhat: (laNhan || opts.length > 0 || phMo) && !B,
    ghiThemBuoc: !!B && (((laNhan || laNguoiGiao) && v.trang_thai !== 'da_dong') || phMo),
    // v224: chỉ người giao dời hạn; người nhận chỉ ĐẶT hạn khi việc chưa có hạn (máy chủ chặn y vậy: viec_cot_bi_chan)
    doiHan: (laNguoiGiao || (laNhan && !v.han)) && v.trang_thai !== 'da_dong',
    soanAI: v.trang_thai !== 'da_dong' && (laNhan || laNguoiGiao) && !B,
    xacNhan: v.trang_thai === 'cho_xac_nhan' && laNguoiGiao,
    // v224d: người nhận báo "đã nhận việc" (moi → dang_lam); máy chủ báo lại cho người giao
    nhanViec: laNhan && !laNguoiGiao && v.trang_thai === 'moi',
    suaPH: laNguoiGiao && mo,
    // 2.3.0: chủ trì (không phải tự giao) đề nghị gia hạn khi việc có hạn, đang mở, chưa báo hoàn thành, chưa có đề nghị chờ.
    xinGiaHan: laNhan && !laNguoiGiao && !!v.han && ['moi', 'dang_lam'].includes(v.trang_thai) && !ghCho,
    duyetGiaHan: laNguoiGiao && mo && !!ghCho,
    rutGiaHan: !!ghCho && ghCho.nguoi_xin === me.id,
    xoa: coQuyen('quan_tri', me) || laNguoiGiao };
}

// ---- Form giao việc ----
export const boDau = t => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const khoaNgan = u => ((u.khoa_phong && u.khoa_phong.ten) || '').replace(/^(KHOA|PHÒNG) /, '');
// 2.6.0: lãnh đạo (điều hành toàn viện hoặc khoa/phòng) giao cho người khác; còn lại tự giao. Máy chủ kiểm phạm vi.
export { laLanhDao };
export const laQuanTri = (me = toi()) => coQuyen('quan_tri', me);
export const nguoiNhanDuoc = (ds, me) => ds.filter(u => laLanhDao(me) || u.id === me.id);
export const locNguoi = (ds, q) => { const x = boDau(q); return ds.filter(u => !x || boDau(u.ho_ten + ' ' + khoaNgan(u)).includes(x)); };
export const ungVienPH = (ds, me, nn, PH) => ds.filter(u => u.id !== me.id && u.id !== nn && !PH.includes(u.id));
// 2.1.1: chọn người phối hợp 2 bước, khoa/phòng trước rồi người trong khoa/phòng đó (danh sách ~100 người, rà tên lâu).
export const KHONG_KHOA = '(Chưa xếp khoa/phòng)';
export const tenKhoa = u => (u && u.khoa_phong && u.khoa_phong.ten) || KHONG_KHOA;
// Các khoa/phòng còn người chọn được (bỏ người trong loaiTru), kèm số người, xếp theo tên.
export function dsKhoaPH(ds, loaiTru = []) {
  const dem = new Map();
  (ds || []).forEach(u => { if (!loaiTru.includes(u.id)) dem.set(tenKhoa(u), (dem.get(tenKhoa(u)) || 0) + 1); });
  return [...dem].sort((a, b) => a[0].localeCompare(b[0], 'vi')).map(([ten, so]) => ({ ten, so }));
}
export const nguoiTrongKhoa = (ds, khoa, loaiTru = []) => (ds || []).filter(u => tenKhoa(u) === khoa && !loaiTru.includes(u.id));
export const duPH = PHs => PHs.length >= TOI_DA_PH;
const oNgay = d => { const z = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
// Hạn mặc định: sau n ngày, lúc 17h; đã quá 17h hôm nay thì sang ngày sau. Dạng ô datetime-local.
export function hanSau(n, bay = new Date()) {
  const d = new Date(bay); d.setDate(d.getDate() + n); d.setHours(17, 0, 0, 0); if (d < bay) d.setDate(d.getDate() + 1);
  return oNgay(d);
}
// Giá trị sẵn cho ô đổi hạn: hạn hiện tại, chưa có thì giờ này ngày mai.
export const oNgayGio = (iso, bay = Date.now()) => oNgay(new Date(iso ? Date.parse(iso) : bay + NGAY));
export function kiemForm(F) {
  if (!F.tt) return 'Nhập tên công việc';
  if (!F.nn) return 'Chọn người chủ trì';
  if (!F.han) return 'Chọn hạn hoàn thành';
  if ((F.ph || []).length > TOI_DA_PH) return 'Tối đa ' + TOI_DA_PH + ' người phối hợp';
  return null;
}
export const laAnh = f => !!f && (/^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name));

// ---- Thao tác (gọi lớp dữ liệu) ----
export async function moDanhSach(pv, san) {
  const me = toi();
  const d = san ? { viec: san.viec || [], ph: san.ph || [], gh: san.gh || [] } : await DL.dsViec(pv, me.id);
  const ca = ganGiaHan(pv === 'toi' ? gopPH(d.viec, chuanPH(d.ph, me.id)) : locTuGiao(d.viec, me.id), d.gh);
  return { tho: d, ca, mo: ca.filter(v => !DONG.includes(v.trang_thai)) };
}
export async function moChiTiet(id) {
  const d = await DL.moViec(id);
  if (!d.viec) return null;
  const GH = d.gh || [];
  return { v: d.viec, cn: d.cn, PHs: d.ph, GH, q: quyen(d.viec, toi(), d.ph, GH) };
}
let FORM = null;   // người nhận + loại việc đổi ít: giữ 10 phút
export async function moForm(bay = Date.now()) {
  if (!FORM || bay - FORM.luc > 10 * 60e3) FORM = { luc: bay, ...(await DL.duLieuForm()) };
  return { nguoi: nguoiNhanDuoc(FORM.nguoi, toi()), loai: FORM.loai };
}
export const quenForm = () => { FORM = null; };
// Danh sách người để chọn phối hợp ở chi tiết việc: dùng chung bản viec_form đã lưu 10 phút (không lấy danh bạ trên máy).
export async function moChonPH(bay = Date.now()) { if (!FORM || bay - FORM.luc > 10 * 60e3) FORM = { luc: bay, ...(await DL.duLieuForm()) }; return FORM.nguoi; }
export const nhomLoai = LV => { const g = {}; (LV || []).forEach(l => { (g[l.nhom] = g[l.nhom] || []).push(l); }); return g; };
export const soMayPush = id => DL.soMayPush(id);

// Giao việc. F đã chụp từ form TRƯỚC mọi await. Trả câu báo kết quả.
export async function giao(F, tep, LV, uid, mime, duoi) {
  const loi = kiemForm(F); if (loi) throw new Error(loi);
  const me = toi(), vid = uid(), fp = tep ? `${vid}/giao-${uid()}.${duoi(tep.name)}` : null;
  const l = (LV || []).find(x => String(x.id) === String(F.lcv)) || null;
  const kq = await DL.giaoViec({ p_id: vid, p_tieu_de: F.tt, p_mo_ta: F.ms || null, p_nguoi_nhan: F.nn,
    p_han: new Date(F.han).toISOString(), p_uu_tien: F.ut, p_loai_viec_id: l ? l.id : null, p_thu_muc_dc: l ? (l.can_cu || null) : null,
    p_cac_buoc: buocTuLoai(l), p_file_path: fp, p_file_ten: tep ? tep.name : null, p_phoi_hop: F.ph || [] });
  let canhTep = '';
  if (tep) try { await DL.taiTep(fp, tep, mime); }
  catch (_) { canhTep = ' Tệp đính kèm chưa tải lên được, gửi lại tệp ở mục Cập nhật tiến độ.'; await DL.boTepKhoiViec(vid).catch(() => {}); }
  const canh = F.nn !== me.id && !(kq && kq.so_may) ? ' Người chủ trì chưa bật nhận thông báo trên thiết bị.' : '';
  return 'Đã giao việc' + ((F.ph || []).length ? ' cho ' + (F.ph.length + 1) + ' người.' : '.') + canh + canhTep;
}

// Cập nhật hiện trạng. GPS chỉ lấy khi báo hoàn thành (anh Linh 11/12). layViTri/nen do giao diện đưa vào (thiết bị).
export async function capNhat(id, { trangThai, ghiChu, f }, { uid, layViTri, nen }) {
  const anh = laAnh(f), tep = anh ? null : f;
  if (!ghiChu && !f && !trangThai) throw new Error('Chưa nhập nội dung cập nhật');
  const hoanTat = trangThai === 'cho_xac_nhan', gio = new Date().toISOString();
  const [gps, anhN] = await Promise.all([hoanTat ? layViTri() : { vi_tri_loi: 'Cập nhật thường, không lấy vị trí' }, anh ? nen(f) : null]);
  const con = await DL.guiCapNhat({ ma_khach: uid(), viec_id: id, trang_thai: trangThai, ghi_chu: ghiChu, anh: anhN, tep, tep_ten: tep ? tep.name : null, gio_bam: gio, ...gps });
  return con ? 'Đã lưu, tự gửi khi có kết nối' : !hoanTat ? 'Đã gửi cập nhật' : gps.vi_do ? 'Đã báo hoàn thành (có vị trí)' : 'Đã báo hoàn thành, không lấy được vị trí: ' + (gps.vi_tri_loi || '');
}
// Người nhận bấm "Đã nhận việc": 1 dòng cập nhật chuyển sang Đang làm, không lấy GPS.
// v226: tự gọi khi người nhận mở việc; mỗi việc chỉ gửi 1 lần trong phiên (mất mạng mở lại nhiều lần không ghi trùng).
const DA_NHAN = new Set();
export function nhanViec(id, tb) {
  if (DA_NHAN.has(id)) return Promise.resolve(null);
  DA_NHAN.add(id);
  return capNhat(id, { trangThai: 'dang_lam', ghiChu: 'Đã nhận việc' }, tb).catch(e => { DA_NHAN.delete(id); throw e; });
}
// Xong / bỏ qua bước: lưu bước rồi gửi 1 dòng cập nhật (bước cuối thì lấy GPS).
export async function lamBuoc(v, boQua, ghi, f, { uid, layViTri, nen }) {
  const me = toi(), r = ghiBuoc(v, boQua, ghi, me.id);
  await DL.luuBuoc(v.id, r.M);
  const anh = laAnh(f), gio = new Date().toISOString();
  const [gps, anhN] = await Promise.all([r.trangThai ? layViTri() : { vi_tri_loi: 'Không lấy vị trí khi ghi bước' }, anh ? nen(f) : null]);
  await DL.guiCapNhat({ ma_khach: uid(), viec_id: v.id, trang_thai: r.trangThai, buoc: r.i, ghi_chu: r.ghiChu, anh: anhN, tep: f && !anh ? f : null, tep_ten: f && !anh ? f.name : null, gio_bam: gio, ...gps });
  return r.xongHet ? 'Đã hoàn thành các bước và báo hoàn thành' : 'Đã ghi bước ' + (r.i + 1);
}
// Người giao xác nhận đóng / trả lại làm lại; kết thúc việc khi hồ sơ đủ. Trả false nếu còn kẹt trong hàng đợi.
export async function chotViec(id, trangThai, ghiChu, uid, viTriLoi) {
  const con = await DL.guiCapNhat({ ma_khach: uid(), viec_id: id, trang_thai: trangThai, ghi_chu: ghiChu, anh: null, tep: null, tep_ten: null, gio_bam: new Date().toISOString(), ...(viTriLoi ? { vi_tri_loi: viTriLoi } : {}) });
  return con === 0;
}
export async function doiHan(id, oGiaTri) { if (!oGiaTri) throw new Error('Chọn hạn'); await DL.doiHan(id, new Date(oGiaTri).toISOString()); }
// 2.3.0: đề nghị gia hạn. Kiểm ở máy trước cho nhanh; máy chủ (viec_xin_gia_han) kiểm lại đủ.
export function kiemGiaHan(v, oGiaTri, lyDo, bay = Date.now()) {
  if (!oGiaTri) return 'Chọn hạn đề nghị';
  const t = new Date(oGiaTri).getTime();
  if (!(t > bay) || (v.han && !(t > Date.parse(v.han)))) return 'Hạn đề nghị phải sau hạn hiện tại';
  if (!(lyDo || '').trim()) return 'Nhập lý do gia hạn';
  return null;
}
export async function xinGiaHan(v, oGiaTri, lyDo) {
  const loi = kiemGiaHan(v, oGiaTri, lyDo); if (loi) throw new Error(loi);
  await DL.xinGiaHan(v.id, new Date(oGiaTri).toISOString(), lyDo.trim());
}
export async function duyetGiaHan(id, dongY, yKien) {
  if (!dongY && !(yKien || '').trim()) throw new Error('Nhập lý do không đồng ý');
  await DL.duyetGiaHan(id, !!dongY, (yKien || '').trim() || null);
}
export const huyGiaHan = id => DL.huyGiaHan(id);
export const TEN_GH = { cho_duyet: 'Chờ duyệt', dong_y: 'Đồng ý', tu_choi: 'Không đồng ý', huy: 'Đã rút' };
export async function themPH(id, nguoiId, PHs) { if (duPH(PHs)) throw new Error('Việc này đã đủ ' + TOI_DA_PH + ' người phối hợp (tối đa ' + TOI_DA_PH + ')'); if (PHs.includes(nguoiId)) throw new Error('Người này đã phối hợp'); await DL.themPhoiHop(id, nguoiId); }
export const boPH = (id, nguoiId) => DL.boPhoiHop(id, nguoiId);
export async function xoa(id) { if (!(await DL.xoaViec(id))) throw new Error('Không xóa được: chỉ người giao việc được xóa'); }
// Đối chiếu báo cáo: báo cáo Word mới nhất trong các cập nhật, không có thì tệp của việc.
export const baoCaoWord = (v, cn) => (cn || []).find(c => c.file_path && /\.docx$/i.test(c.file_ten || '')) || (v.file_path && /\.docx$/i.test(v.file_ten || '') ? v : null);
export const kyAnh = paths => DL.kyAnh(paths);
export const kyTep = (p, t) => DL.kyTep(p, t);

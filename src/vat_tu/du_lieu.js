// Lớp dữ liệu màn Vật tư: chỗ DUY NHẤT hỏi/ghi máy chủ cho kỳ, đơn khoa, dòng đơn, bảng giá, danh mục.
import { mayChu as sb, lay } from '../chung/may_chu.js';

// Hàm gộp chưa có trên máy chủ (lùi bản) thì quay về cách hỏi cũ, không để trắng màn.
const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));
const soHoa = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, Number(v)]));
const dongDon = x => ({ ma: x.ma, so_luong: Number(x.so_luong),
  so_luong_khoa: x.so_luong_khoa == null ? null : Number(x.so_luong_khoa), ghi_chu: x.ghi_chu || '',
  ten: x.ten || x.ma, nhom: x.nhom || '', dvt: x.dvt || '' });
const dmPhang = x => ({ ...x, ten: x.vpp_danh_muc?.ten, nhom: x.vpp_danh_muc?.nhom, dvt: x.vpp_danh_muc?.dvt });
// 1.0.0: cách hỏi cũ chọn kỳ giống máy chủ (thang_nay, vat_tu_mo/vat_tu_qt/vat_tu_gia): tháng hiện tại theo giờ Việt Nam.
const thangNay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit' }).format(new Date());
const thangKy = ky => String(ky.thang).slice(0, 7);
// Màn khoa: kỳ tháng này đang mở → kỳ tháng trước phòng mở lại → kỳ tháng này (chỉ xem) → kỳ gần nhất; kỳ tháng sau không hiện.
const kyKhoa = ks => { const tn = thangNay(), dc = ks.filter(x => thangKy(x) <= tn), mo = x => x.trang_thai === 'mo';
  return dc.find(x => thangKy(x) === tn && mo(x)) || dc.find(mo) || dc.find(x => thangKy(x) === tn) || dc[0] || null; };
// Màn phòng, màn giá: kỳ đang chọn, không chọn thì kỳ tháng này, không có thì kỳ gần nhất.
const kyPhong = (ks, kyId) => { const tn = thangNay();
  return ks.find(k => k.id === kyId) || ks.find(k => thangKy(k) === tn) || ks.find(k => thangKy(k) <= tn) || ks[0] || null; };

// Màn khoa: kỳ (ưu tiên kỳ mở) + đơn của khoa + dòng đơn + giá kỳ + tổ/khối + định mức. 1 lượt (lùi: 3 đợt).
export async function moVatTu(khoaId) {
  const r = await sb().rpc('vat_tu_mo');
  if (!r.error && r.data) {
    const d = r.data;
    // 2.23.1: khoaId = khoa lập vật tư máy chủ trả về (quyền ghi khoa, ví dụ Quỳnh Anh lập cho khoa Dược).
    return { khoaId: d.khoa_id || khoaId || null, ky: d.ky || null, don: d.don || null, dong: (d.dong || []).map(dongDon), gia: soHoa(d.gia),
      toKhoa: d.to_khoa || null, hanMuc: soHoa(d.han_muc) };
  }
  if (r.error && !thieuHam(r.error)) throw r.error;
  const ks = lay(await sb().from('vpp_ky').select('*').order('thang', { ascending: false }).limit(24)) || [];
  const ky = kyKhoa(ks);
  const kq = { khoaId: khoaId || null, ky, don: null, dong: [], gia: {}, toKhoa: null, hanMuc: {} };
  if (!ky || !khoaId) return kq;
  const nam = new Date(ky.thang).getFullYear();
  const [d, bg, vk, hm] = await Promise.all([
    sb().from('vpp_dang_ky').select('*').eq('ky_id', ky.id).eq('khoa_phong_id', khoaId).maybeSingle(),
    sb().from('vpp_bao_gia').select('ma,don_gia').eq('ky_id', ky.id),
    sb().from('vpp_khoa').select('to_so,khoi,khoa_phong(ten)').eq('khoa_phong_id', khoaId).maybeSingle(),
    sb().from('vpp_han_muc').select('nhom,so_tien_thang').eq('nam', nam).eq('khoa_phong_id', khoaId)]);
  kq.don = lay(d) || null;
  kq.gia = Object.fromEntries((bg.data || []).map(x => [x.ma, Number(x.don_gia)]));
  kq.toKhoa = vk.data ? { to_so: vk.data.to_so, khoi: vk.data.khoi, ten: vk.data.khoa_phong?.ten || '' } : null;
  (hm.data || []).forEach(x => { kq.hanMuc[x.nhom] = Number(x.so_tien_thang); });
  if (kq.don) {
    const ct = lay(await sb().from('vpp_dang_ky_ct')
      .select('ma,so_luong,so_luong_khoa,ghi_chu,vpp_danh_muc(ten,nhom,dvt)').eq('dang_ky_id', kq.don.id)) || [];
    kq.dong = ct.map(x => dongDon(dmPhang(x)));
  }
  return kq;
}

// Tìm hàng trong danh mục đang dùng. kd: tên không dấu.
export async function timDM(kd, nhom, gioiHan) {
  let q = sb().from('vpp_danh_muc').select('ma,ten,nhom,dvt').eq('dang_dung', true).order('ten').limit(gioiHan);
  if (kd) q = q.ilike('kd', '%' + kd + '%');
  if (nhom) q = q.eq('nhom', nhom);
  return lay(await q) || [];
}

// Ghi đơn của khoa (RLS: chỉ người được nộp đơn của khoa đó, đơn còn sửa được).
export const taoDon = (kyId, khoaId) => sb().from('vpp_dang_ky').insert({ ky_id: kyId, khoa_phong_id: khoaId }).select().single().then(lay);
export const themDong = (donId, ma, sl) => sb().from('vpp_dang_ky_ct').insert({ dang_ky_id: donId, ma, so_luong: sl }).then(lay);
export const ghiSL = (donId, ma, sl) => sb().from('vpp_dang_ky_ct').update({ so_luong: sl }).eq('dang_ky_id', donId).eq('ma', ma).then(lay);
export const boDong = (donId, ma) => sb().from('vpp_dang_ky_ct').delete().eq('dang_ky_id', donId).eq('ma', ma).then(lay);
// v224e: khoa xác nhận đã nhận hàng (máy chủ kiểm đúng khoa, đơn đã duyệt, chưa nhận lần nào)
export const daNhanHang = (donId, ghi) => sb().rpc('vpp_da_nhan_hang', { p_don: donId, p_ghi: ghi || null }).then(lay);
export const thuHoi = donId => sb().rpc('vpp_thu_hoi', { p_don: donId }).then(lay);
export const guiDon = (donId, toiId) => sb().from('vpp_dang_ky')
  .update({ trang_thai: 'da_gui', nguoi_gui: toiId, gui_luc: new Date().toISOString(), ly_do_tra: null }).eq('id', donId).then(lay);
export const nguoiKy = donId => sb().rpc('vpp_nguoi_ky', { p_don: donId || null }).then(lay);

// Màn phòng TCHC: quyền TCHC + 12 kỳ + kỳ đang chọn + tình hình từng khoa. 1 lượt (lùi: 3 đợt).
export async function moQT(kyId) {
  const r = await sb().rpc('vat_tu_qt', { p_ky: kyId || null });
  if (!r.error && r.data) return { laTCHC: !!r.data.la_tchc, kyDs: r.data.ky_ds || [], ky: r.data.ky || null, tinhHinh: r.data.tinh_hinh || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const laTCHC = !!(await sb().rpc('co_quyen', { p_quyen: 'quan_ly_vat_tu', p_khoa: null })).data;
  const kyDs = lay(await sb().from('vpp_ky').select('*').order('thang', { ascending: false }).limit(12)) || [];
  const ky = kyPhong(kyDs, kyId);
  return { laTCHC, kyDs, ky, tinhHinh: ky ? await tinhHinh(ky.id) : [] };
}
export const tinhHinh = async kyId => lay(await sb().rpc('vpp_tinh_hinh', { p_ky: kyId })) || [];

// Phòng mở đơn một khoa: đơn + dòng đơn kèm giá theo kỳ của đơn. 1 lượt (lùi: 3).
export async function moDon(id) {
  const r = await sb().rpc('vat_tu_don', { p_id: id });
  if (!r.error) return r.data ? { don: r.data.don, dong: (r.data.dong || []).map(x => ({ ...dongDon(x), don_gia: Number(x.don_gia || 0) })) } : null;
  if (!thieuHam(r.error)) throw r.error;
  const don = lay(await sb().from('vpp_dang_ky').select('*').eq('id', id).maybeSingle());
  if (!don) return null;
  const [ct, bg] = await Promise.all([
    sb().from('vpp_dang_ky_ct').select('ma,so_luong,so_luong_khoa,vpp_danh_muc(ten,nhom,dvt)').eq('dang_ky_id', id),
    sb().from('vpp_bao_gia').select('ma,don_gia').eq('ky_id', don.ky_id)]);
  const gia = Object.fromEntries((bg.data || []).map(x => [x.ma, Number(x.don_gia)]));
  return { don, dong: (lay(ct) || []).map(x => ({ ...dongDon(dmPhang(x)), don_gia: gia[x.ma] || 0 })) };
}
export const suaSLPhong = (donId, ma, sl) => sb().rpc('vpp_sua_sl', { p_don: donId, p_ma: ma, p_sl: sl }).then(lay);
export const chotDon = (id, thayDoi) => sb().from('vpp_dang_ky').update(thayDoi).eq('id', id).then(lay);
export const doiKy = (id, thayDoi) => sb().from('vpp_ky').update(thayDoi).eq('id', id).then(lay);
export const tongHop = kyId => sb().rpc('vpp_tong_hop', { p_ky: kyId }).then(lay);
export const phieuCapPhat = kyId => sb().rpc('vpp_phieu_cap_phat', { p_ky: kyId }).then(lay);

// Màn danh mục và giá: 12 kỳ + kỳ đang chọn + ĐVT + bảng giá kỳ. 1 lượt (lùi: 3 đợt).
export async function moGia(kyId, caNgung) {
  const r = await sb().rpc('vat_tu_gia', { p_ky: kyId || null, p_ca: !!caNgung });
  if (!r.error && r.data) return { kyDs: r.data.ky_ds || [], ky: r.data.ky || null, dvt: r.data.dvt || [], bangGia: r.data.bang_gia || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const kyDs = lay(await sb().from('vpp_ky').select('*').order('thang', { ascending: false }).limit(12)) || [];
  const ky = kyPhong(kyDs, kyId);
  const [dv, bg] = await Promise.all([sb().from('vpp_dvt').select('dvt').order('dvt'),
    ky ? sb().rpc('vpp_bang_gia', { p_ky: ky.id, p_ca: !!caNgung }) : { data: [] }]);
  return { kyDs, ky, dvt: (dv.data || []).map(x => x.dvt), bangGia: lay(bg) || [] };
}
export const datGia = (kyId, ma, gia) => sb().rpc('vpp_dat_gia', { p_ky: kyId, p_ma: ma, p_gia: gia }).then(lay);
export const themMon = (ten, nhom, dvt, gia, ep) => sb().rpc('vpp_them_mon', { p_ten: ten, p_nhom: nhom, p_dvt: dvt, p_gia: gia, p_ep: !!ep }).then(lay);
export const datDangDung = (ma, dangDung) => sb().from('vpp_danh_muc').update({ dang_dung: !!dangDung }).eq('ma', ma).then(lay);

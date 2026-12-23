// Lớp dữ liệu màn Việc: chỗ DUY NHẤT hỏi/ghi máy chủ cho việc, cập nhật, phối hợp, tệp đính kèm.
import { mayChu as sb, lay, hangDoi } from '../chung/may_chu.js';

const KHO = 'anh';   // kho tệp trên Supabase Storage
// Hàm mới chưa có trên máy chủ (hoặc trả rỗng bất thường) thì lùi về cách hỏi cũ, không để trắng màn.
const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));

// Danh sách việc chưa hoàn thành ('toi' | 'giao'): 1 lượt viec_ds (từ 2.12.0 máy chủ không trả việc đã đóng; máy chủ cũ còn trả). Máy chủ chưa có hàm thì lùi về 2 lượt song song.
export async function dsViec(pv, toiId) {
  const r = await sb().rpc('viec_ds', { p_pv: pv });
  if (!r.error && r.data) return { viec: r.data.viec || [], ph: r.data.ph || [], gh: r.data.gh || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  let q = sb().from('viec').select('*').neq('trang_thai', 'huy').order('han', { nullsFirst: false }).limit(500);
  if (pv === 'toi') q = q.eq('nguoi_nhan', toiId);
  const [a, b] = await Promise.all([q, pv === 'toi' ? sb().from('viec_phoi_hop').select('viec(*)').eq('nguoi_id', toiId) : { data: [] }]);
  return { viec: lay(a) || [], ph: b.error ? [] : (b.data || []).map(x => x.viec), gh: [] };
}

// 2.12.0: một trang của bảng việc theo năm; tìm, lọc, đếm ở máy chủ (viec_trang). Máy chủ chưa có hàm thì trả null.
export async function trangViec(pv, { nam, tu, tt, trang, co }) {
  const r = await sb().rpc('viec_trang', { p_pv: pv, p_nam: nam || null, p_tu: tu || '', p_tt: tt || '', p_trang: trang || 1, p_co: co });
  if (!r.error && r.data) return r.data;
  if (r.error && !thieuHam(r.error)) throw r.error;
  return null;
}

// Chi tiết 1 việc: việc + cập nhật + người phối hợp + đề nghị gia hạn, 1 lượt viec_mo (lùi: 3 lượt song song).
export async function moViec(id) {
  const r = await sb().rpc('viec_mo', { p_id: id });
  if (!r.error && r.data) return { viec: r.data.viec || null, cn: r.data.cn || [], ph: r.data.ph || [], gh: r.data.gh || [], nhap: r.data.nhap || [], vbd: r.data.vbd || null };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [v, cn, ph] = await Promise.all([
    sb().from('viec').select('*').eq('id', id).maybeSingle(),
    sb().from('cap_nhat_hien_trang').select('*').eq('viec_id', id).order('gio_bam', { ascending: false }),
    sb().from('viec_phoi_hop').select('nguoi_id').eq('viec_id', id)]);
  return { viec: v.data || null, cn: cn.data || [], ph: (ph.data || []).map(x => x.nguoi_id), gh: [], nhap: [] };
}

// Dữ liệu form giao việc: người nhận, loại việc, khoa/phòng và lãnh đạo từng khoa/phòng (2.9.0), 1 lượt viec_form (lùi: 2 lượt).
export async function duLieuForm() {
  const r = await sb().rpc('viec_form');
  if (!r.error && r.data) return { nguoi: r.data.nguoi || [], loai: r.data.loai || [], khoa: r.data.khoa || [], lanhDao: r.data.lanh_dao || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [a, b] = await Promise.all([
    sb().from('nguoi_dung').select('id,ho_ten,chuc_vu,khoa_phong(ten)').eq('hoat_dong', true).order('ho_ten'),
    sb().from('loai_viec').select('id,nhom,ten,buoc,can_cu').eq('hoat_dong', true).order('thu_tu')]);
  return { nguoi: lay(a) || [], loai: b.data || [], khoa: [], lanhDao: [] };
}

// Giao việc + người phối hợp trong 1 giao dịch; trả số máy bật thông báo của người nhận.
// 2.9.0: p_khoa (mảng khoa/phòng) thì máy chủ tạo mỗi khoa/phòng một việc, trả thêm ids, khoa_trong.
export const giaoViec = p => sb().rpc('giao_viec', p).then(lay);
export const soMayPush = nguoiId => sb().rpc('so_may_push', { p_nguoi: nguoiId }).then(lay);

export async function taiTep(duongDan, tep, mime) {
  const { error } = await sb().storage.from(KHO).upload(duongDan, tep, { contentType: mime, upsert: true });
  if (error) throw error;
}
export const boTepKhoiViec = ids => sb().from('viec').update({ file_path: null, file_ten: null }).in('id', [].concat(ids)).then(lay);
export const doiHan = (id, han) => sb().from('viec').update({ han }).eq('id', id).then(lay);
// Gia hạn (2.3.0): chủ trì đề nghị / rút; người giao duyệt. Quyền kiểm ở máy chủ.
export const xinGiaHan = (viecId, han, lyDo) => sb().rpc('viec_xin_gia_han', { p_viec_id: viecId, p_han_de_nghi: han, p_ly_do: lyDo }).then(lay);
export const huyGiaHan = id => sb().rpc('viec_huy_gia_han', { p_id: id }).then(lay);
export const duyetGiaHan = (id, dongY, yKien) => sb().rpc('viec_duyet_gia_han', { p_id: id, p_dong_y: dongY, p_y_kien: yKien || null }).then(lay);
export const luuBuoc = (id, buoc) => sb().from('viec').update({ cac_buoc: buoc }).eq('id', id).then(lay);
export const themPhoiHop = (id, nguoiId) => sb().from('viec_phoi_hop').insert({ viec_id: id, nguoi_id: nguoiId }).then(lay);
export const boPhoiHop = (id, nguoiId) => sb().from('viec_phoi_hop').delete().eq('viec_id', id).eq('nguoi_id', nguoiId).then(lay);

// Xóa việc: trả số dòng đã xóa (0 = không phải người tạo, RLS chặn). Xóa được thì dọn tệp; lỗi dọn bỏ qua (quét đêm nhặt).
export async function xoaViec(id) {
  const n = (lay(await sb().from('viec').delete().eq('id', id).select('id')) || []).length;
  if (n) try {
    const { data } = await sb().storage.from(KHO).list(String(id), { limit: 1000 });
    let ds = (data || []).map(f => id + '/' + f.name);
    // 2.9.0: giao nhiều khoa/phòng một lượt thì các việc cùng đợt dùng chung tệp giao kèm; tệp còn việc khác dùng thì giữ.
    if (ds.length) { const dung = new Set((lay(await sb().from('viec').select('file_path').in('file_path', ds)) || []).map(x => x.file_path)); ds = ds.filter(p => !dung.has(p)); }
    if (ds.length) await sb().storage.from(KHO).remove(ds);
  } catch (_) { /* bỏ qua */ }
  return n;
}

// Ký link xem ảnh (1 lượt cho mọi ảnh) / link tải 1 tệp.
export const kyAnh = paths => sb().storage.from(KHO).createSignedUrls(paths, 3600).then(r => r.data || []);
export const kyTep = (path, ten) => sb().storage.from(KHO).createSignedUrl(path, 3600, { download: ten || true }).then(r => (r.data && r.data.signedUrl) || null);
// 2.18.0: tệp của văn bản đến giao thành việc (kho riêng, quyền xem theo văn bản).
export const kyTepVbd = (path, ten) => sb().storage.from('van-ban-den').createSignedUrl(path, 3600, ten === null ? undefined : { download: ten || true }).then(r => (r.data && r.data.signedUrl) || null);

// Gửi cập nhật hiện trạng qua hàng đợi (mất mạng thì giữ lại, có mạng tự gửi). Trả số mục của việc này còn chờ.
export async function guiCapNhat(o) {
  const h = hangDoi();
  await h.them(o); await h.day();
  return (await h.tatCa()).filter(x => x.viec_id === o.viec_id).length;
}
export const conCho = async () => (await hangDoi().tatCa()).length;

// 2.9.0: tải file Word của văn bản soạn từ việc (hàm soan-mau kiểm quyền xem bằng phiên người dùng).
export async function taiVanBan(nhapId) {
  const r = await sb().functions.invoke('soan-mau', { body: { action: 'tai_nhap', nhap_id: nhapId } });
  if (!r.error) return r.data || { loi: 'Máy chủ không trả kết quả' };
  let m = r.error.message || 'Không tải được file Word';
  try { const j = await r.error.context.json(); if (j && j.loi) m = j.loi; } catch (_) { /* giữ câu gốc */ }
  return { loi: m };
}

// Lớp dữ liệu màn Tài khoản + Người dùng & phân quyền + Danh mục loại việc:
// chỗ DUY NHẤT hỏi/ghi máy chủ cho các màn này.
import { mayChu as sb, lay } from '../chung/may_chu.js';

// Hàm gộp chưa có trên máy chủ (lùi bản) thì quay về cách hỏi cũ, không để trắng màn.
const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));
const COT_ND = 'id,ho_ten,ten_goi,so_dien_thoai,chuc_vu,vai_tro,la_quan_tri,nhap_tc,duoc_xep_lich,duoc_nop_don,khong_truc,hoat_dong,auth_id,khoa_phong_id';

// Màn Tài khoản: quyền xem tài chính + ai chưa bật thông báo (TCHC/BGĐ) + sức khỏe hệ thống (quản trị).
// 1 lượt tai_khoan_mo (lùi: tối đa 5 câu song song). quyen: { toanVien, quanTri } chỉ dùng khi lùi.
export async function moTaiKhoan(quyen) {
  const r = await sb().rpc('tai_khoan_mo');
  if (!r.error && r.data) return {
    xemTC: !!r.data.xem_tc,
    chuaBat: Array.isArray(r.data.chua_bat_push) ? r.data.chua_bat_push : null,
    sucKhoe: r.data.suc_khoe ? { saoLuu: r.data.suc_khoe.sao_luu || null, kiemThu: r.data.suc_khoe.kiem_thu || [],
      baoCao: r.data.suc_khoe.bao_cao || null } : null };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [tc, cb, sl, kt, bc] = await Promise.all([
    sb().rpc('xem_tai_chinh'),
    quyen.toanVien ? sb().rpc('ds_chua_bat_push') : null,
    quyen.quanTri ? sb().from('sao_luu_log').select('luc,so_bang,so_dong,so_tep,byte,ok,loi').order('luc', { ascending: false }).limit(1) : null,
    quyen.quanTri ? sb().from('kiem_thu_log').select('dot,luc,ten,dat').order('luc', { ascending: false }).limit(60) : null,
    quyen.quanTri ? sb().from('bc_tuan_log').select('tu,luc,ok,so_viec,loi').eq('dry', false).order('luc', { ascending: false }).limit(1) : null]);
  return {
    xemTC: !!(tc && tc.data),
    chuaBat: cb && !cb.error ? cb.data || [] : null,
    sucKhoe: quyen.quanTri ? { saoLuu: (sl.data || [])[0] || null, kiemThu: kt.data || [], baoCao: (bc.data || [])[0] || null } : null };
}

// Người dùng & phân quyền: danh sách người (RLS: quản trị thấy hết) + danh sách khoa. 1 lượt (lùi: 2 song song).
export async function dsNguoi() {
  const r = await sb().rpc('nguoi_dung_ds');
  if (!r.error && r.data) return { nguoi: r.data.nguoi || [], khoa: r.data.khoa || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [a, b] = await Promise.all([sb().from('nguoi_dung').select(COT_ND).order('ho_ten'), sb().rpc('ds_khoa')]);
  return { nguoi: lay(a) || [], khoa: lay(b) || [] };
}

// Sửa hồ sơ + cờ quyền (RLS nd_sua_u: chỉ quản trị). Trả về dòng đã lưu để vẽ lại tại chỗ, không hỏi lại cả danh sách.
export const suaNguoi = (id, sua) => sb().from('nguoi_dung').update(sua).eq('id', id).select(COT_ND).single().then(lay);

// Tạo tài khoản, đặt lại mật khẩu, khoá, đổi số → Edge Function quan-tri-nd (cần service role, máy chủ tự kiểm quản trị).
// Máy chủ trả 4xx kèm lý do tiếng Việt trong thân; supabase-js để thân đó ở error.context.
export async function quanTriND(action, than) {
  let { data, error } = await sb().functions.invoke('quan-tri-nd', { body: { action, ...than } });
  if (error && error.context && typeof error.context.json === 'function') { try { data = await error.context.json(); } catch (e) { /* thân không phải JSON */ } }
  return { data: data || null, loi: (data && data.loi) || (error && error.message) || null };
}

// Danh mục loại việc (đọc: mọi người; sửa: quản trị, TCHC, BGĐ theo RLS).
export const dsLoaiViec = async () => lay(await sb().from('loai_viec').select('*').order('thu_tu')) || [];
export const luuLoaiViec = (id, dong) => (id
  ? sb().from('loai_viec').update(dong).eq('id', id)
  : sb().from('loai_viec').insert({ ...dong, thu_tu: 200 })).select().single().then(lay);
export const xoaLoaiViec = id => sb().from('loai_viec').delete().eq('id', id).then(lay);

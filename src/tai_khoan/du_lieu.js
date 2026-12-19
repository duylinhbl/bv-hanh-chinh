// Lớp dữ liệu màn Tài khoản + Người dùng & phân quyền + Danh mục loại việc:
// chỗ DUY NHẤT hỏi/ghi máy chủ cho các màn này.
import { mayChu as sb, lay } from '../chung/may_chu.js';

// Hàm gộp chưa có trên máy chủ (lùi bản) thì quay về cách hỏi cũ, không để trắng màn.
const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));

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

// Người dùng & phân quyền (2.6.0): người (mỗi người kèm chức danh, quyền hiệu lực), danh mục chức danh, quyền, khoa. 1 lượt.
// 2.10.0: thêm danh mục phân hệ (máy chủ cũ chưa có thì trả mảng rỗng, nghiệp vụ coi mọi quyền là của QLHC).
// 2.11.0: thêm danh mục nghề nghiệp (máy chủ cũ chưa có thì mảng rỗng, màn ẩn ô nghề nghiệp).
export async function dsNguoi() {
  const d = lay(await sb().rpc('nguoi_dung_ds')) || {};
  return { nguoi: d.nguoi || [], chucDanh: d.chuc_danh || [], quyen: d.quyen || [], phanHe: d.phan_he || [], khoa: d.khoa || [],
    ngheNghiep: d.nghe_nghiep || [] };
}

// Lưu hồ sơ + chức danh + nghề nghiệp + quyền trong 1 hàm máy chủ (kiểm quản trị, ghi bảng quyền, nhật ký). Trả hồ sơ đã lưu.
// nghe_nghiep_ma: null = giữ nguyên, '' = bỏ trống. Máy chủ chưa lên 2.11.0 (chưa có tham số này) thì lưu lại không kèm nghề.
export async function luuNguoi(id, f) {
  const than = { p_id: id, p_ho_ten: f.ho_ten, p_khoa: f.khoa_phong_id, p_chuc_vu: f.chuc_vu, p_chuc_danh: f.chuc_danh_ma,
    p_khong_truc: f.khong_truc, p_quyen: f.quyen };
  if (f.nghe_nghiep_ma === null || f.nghe_nghiep_ma === undefined) return lay(await sb().rpc('luu_nguoi_dung', than));
  const r = await sb().rpc('luu_nguoi_dung', { ...than, p_nghe_nghiep: f.nghe_nghiep_ma });
  if (r.error && thieuHam(r.error)) return lay(await sb().rpc('luu_nguoi_dung', than));
  return lay(r);
}

// Thêm hoặc sửa một nghề trong danh mục (máy chủ kiểm quản trị). Trả cả danh mục mới.
export const luuNgheNghiep = d => sb().rpc('luu_nghe_nghiep', { p_ma: d.ma, p_ten: d.ten, p_mo_ta: d.mo_ta,
  p_hoat_dong: d.hoat_dong, p_thu_tu: d.thu_tu ?? null }).then(lay);

// Quyền mặc định của một chức danh (áp cho mọi người giữ chức danh đó). Trả lại cả danh sách như dsNguoi.
export const luuChucDanh = (ma, nhanTB, quyen) => sb().rpc('luu_chuc_danh', { p_ma: ma, p_nhan_tb: nhanTB, p_quyen: quyen }).then(lay);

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

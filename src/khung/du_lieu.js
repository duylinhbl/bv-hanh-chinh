// Lớp dữ liệu của KHUNG app (đăng nhập, mở app, danh bạ, hàng đợi gửi cập nhật, tệp, trợ lý AI, thông báo đẩy):
// chỗ DUY NHẤT của khung hỏi/ghi máy chủ. Trả dữ liệu thô; lỗi thì ném (trừ chỗ ghi rõ trả {data,error}).
import { mayChu as sb, lay, ketNoi as noi } from '../chung/may_chu.js';

// Tạo kết nối Supabase một lần khi mở app (các màn khác dùng chung kết nối này qua chung/may_chu.js).
export const ketNoi = cfg => noi(cfg);

// ---- phiên đăng nhập ----
export const phien = () => sb().auth.getSession();
export const dangNhap = (email, matKhau) => sb().auth.signInWithPassword({ email, password: matKhau });
export const dangXuat = () => sb().auth.signOut();
// Đổi mật khẩu: đặt mật khẩu mới rồi báo máy chủ bỏ cờ "phải đổi mật khẩu".
export async function doiMatKhau(matKhau) {
  const a = await sb().auth.updateUser({ password: matKhau }); if (a.error) throw a.error;
  lay(await sb().rpc('doi_mat_khau_xong'));
}

// ---- mở app ----
// 1 lượt khoi_dong(): hồ sơ + việc của tôi + việc phối hợp + số tin chưa đọc. Lỗi thì trả {error} để lớp trên lùi.
export const khoiDong = () => sb().rpc('khoi_dong');
// Cách cũ (v210): hỏi hồ sơ theo tài khoản đăng nhập.
export const hoSoTheoTaiKhoan = authId => sb().from('nguoi_dung').select('*,khoa_phong(duoc_phat_thong_bao)').eq('auth_id', authId).maybeSingle();
export const dsDanhBa = async () => lay(await sb().from('danh_ba').select('id,ho_ten,chuc_vu').order('ho_ten')) || [];
export async function demChuaDoc(nguoiId) {
  const r = await sb().from('thong_bao_nguoi_nhan').select('*', { count: 'exact', head: true }).eq('nguoi_id', nguoiId).is('da_doc_luc', null);
  if (r.error) throw r.error; return r.count || 0;
}

// ---- nhật ký lỗi (không chờ, không ném) ----
export const ghiLoi = p => { sb().rpc('ghi_loi', p).then(() => {}, () => {}); };

// ---- tệp trong kho 'anh' ----
export async function linkTep(duongDan, ten) { const r = await sb().storage.from('anh').createSignedUrl(duongDan, 3600, { download: ten || true }); return (r.data && r.data.signedUrl) || null; }
export async function linkXem(duongDan) { const r = await sb().storage.from('anh').createSignedUrl(duongDan, 3600); return (r.data && r.data.signedUrl) || null; }
export async function taiLen(duongDan, tep, mime) { const { error } = await sb().storage.from('anh').upload(duongDan, tep, { contentType: mime, upsert: true }); if (error) throw error; }
export async function dsTepCua(thuMuc) { const { data } = await sb().storage.from('anh').list(thuMuc, { limit: 1000 }); return data || []; }
export async function xoaTep(ds) { if (ds.length) await sb().storage.from('anh').remove(ds); }

// ---- cập nhật hiện trường (hàng đợi gửi) ----
// Trả mã lỗi trùng (23505 = đã gửi rồi) thay vì ném, để hàng đợi coi là xong.
export async function ghiCapNhat(dong) { const { error } = await sb().from('cap_nhat_hien_trang').insert(dong); if (error && error.code !== '23505') throw error; }
export async function suaViec(id, o) { const { error } = await sb().from('viec').update(o).eq('id', id); if (error) throw error; }

// ---- xoá một mục do mình tạo (RLS chặn người khác): trả số dòng đã xoá ----
export async function xoaMuc(bang, id) { const r = await sb().from(bang).delete().eq('id', id).select('id'); if (r.error) throw r.error; return (r.data || []).length; }

// ---- làm việc cùng AI, soạn văn bản, đối chiếu ----
export const viecThuMucDC = async id => (await sb().from('viec').select('thu_muc_dc').eq('id', id).single()).data;
export async function moTroLy(id) {
  const [v, cn, loai] = await Promise.all([
    sb().from('viec').select('*').eq('id', id).single(),
    sb().from('cap_nhat_hien_trang').select('file_path,file_ten,anh_path,gio_bam').eq('viec_id', id).order('gio_bam', { ascending: false }),
    sb().from('loai_viec').select('*').eq('hoat_dong', true).order('thu_tu')]);
  return { viec: v.data, capNhat: cn.data || [], loai: loai.data || [] };
}
export async function moSoan(id) {
  const [m, v] = await Promise.all([
    sb().from('mau_van_ban').select('ma,ten,loai,mo_ta').eq('hoat_dong', true).order('thu_tu'),
    sb().from('viec').select('nguoi_giao,trang_thai').eq('id', id).single()]);
  return { mau: m.data || [], viec: v.data };
}
// Gọi Edge Function. Trả {data, loi, chiTiet (JSON lỗi máy chủ trả, nếu có), trangThai}.
export async function goiHam(ten, body) {
  const { data, error } = await sb().functions.invoke(ten, { body });
  if (!error) return { data };
  let chiTiet = null; try { chiTiet = await error.context.json(); } catch (_) {}
  return { loi: error.message, chiTiet, trangThai: error.context && error.context.status };
}

// ---- thông báo đẩy ----
export async function dangKyPush(j, ua) { lay(await sb().rpc('dang_ky_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: ua })); }
export const huyPush = endpoint => sb().rpc('huy_dang_ky_push', { p_endpoint: endpoint });

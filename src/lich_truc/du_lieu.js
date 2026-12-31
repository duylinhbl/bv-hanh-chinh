// LỚP DỮ LIỆU — Lịch trực. Chỉ tệp này hỏi/ghi máy chủ cho màn Lịch trực.
// Mỗi hàm = 1 lượt hỏi (trừ đường lùi khi hàm gộp lỗi). Lỗi thì ném ra.
import { mayChu, lay, baoLui } from '../chung/may_chu.js';
const sb = () => mayChu();

// Mở màn: 1 lượt lich_truc_mo (người, vị trí, cặp cấm, quyền xếp, nhóm, ca của tôi, kỳ, đổi trực).
// Hàm gộp lỗi thì lùi về cách hỏi lẻ cũ để màn vẫn mở được.
export async function moManHinh(hom, toiId) {
  try {
    const r = await sb().rpc('lich_truc_mo', { p_tu: hom });
    if (!r.error && r.data && r.data.nguoi) return r.data;
    baoLui('lich_truc_mo', r.error);
  } catch (e) { baoLui('lich_truc_mo', e); }
  const [a, b, c, d, e, mine, ky] = await Promise.all([
    sb().rpc('ds_nguoi_truc'), sb().from('vi_tri_truc').select('*').order('id'),
    sb().from('cam_truc_chung').select('a,b'), sb().rpc('duoc_xep'),
    sb().from('nhom_truc').select('*').order('thu_tu'),
    sb().from('lich_truc').select('ngay,vi_tri_id,thu_tu').eq('nguoi_id', toiId).gte('ngay', hom).order('ngay').limit(40),
    sb().from('lich_truc_ky').select('*').order('tu_ngay', { ascending: false }).limit(12)]);
  const doi = lay(await sb().from('doi_truc').select('*')
    .gte('tao_luc', new Date(Date.now() - 45 * 864e5).toISOString()).order('tao_luc', { ascending: false }).limit(40)) || [];
  // Đường lùi không có đơn nghỉ: không hiện nút, không hiện danh sách.
  return { nguoi: lay(a), vi_tri: lay(b), cam: lay(c), duoc_xep: lay(d), nhom: lay(e), mine: lay(mine), ky: lay(ky), doi, lap_nghi: false, loai_nghi: [], don_nghi: [], don_nghi_ds_thang: [] };
}

// Các ca trong 1 kỳ.
export async function caTrongKy(tu, den) {
  return lay(await sb().from('lich_truc').select('ngay,vi_tri_id,thu_tu,nguoi_id').gte('ngay', tu).lte('ngay', den).limit(5000)) || [];
}
// 2.23.2: người ngoài danh sách ở ô CBVC làm ngày và ngày lễ trong kỳ { ngoai: [{ ngay, vi_tri_id, thu_tu, ten }], le: [{ ngay, ten }] }.
export async function phuTrongKy(tu, den) {
  return lay(await sb().rpc('lich_truc_phu', { p_tu: tu, p_den: den })) || { ngoai: [], le: [] };
}
// 2.15.0: người có trực nghỉ theo đơn đã duyệt, từng ngày trong khoảng [{ ngay, nguoi_id }].
export async function nghiTrongKy(tu, den) {
  return lay(await sb().rpc('nghi_phep_tren_lich', { p_tu: tu, p_den: den })) || [];
}
// Lưu cả kỳ: 1 lượt, 1 giao dịch phía máy chủ (xóa + chèn cùng lúc, lỗi thì không mất gì).
export async function luuCa(tu, den, hang) {
  return lay(await sb().rpc('luu_lich_truc', { p_tu: tu, p_den: den, p_hang: hang }));
}
export async function kyLienTruoc(tu) {
  return (lay(await sb().from('lich_truc_ky').select('*').lt('tu_ngay', tu).order('tu_ngay', { ascending: false }).limit(1)) || [])[0] || null;
}
export async function taoKy(tu, den) {
  return lay(await sb().from('lich_truc_ky').insert({ tu_ngay: tu, den_ngay: den }).select().single());
}
export async function xoaKy(kyId) { return lay(await sb().rpc('xoa_ky_truc', { p_ky: kyId })); }
export async function congBo(kyId) { return lay(await sb().rpc('cong_bo_lich_truc', { p_ky: kyId })); }
// Nhật ký học thói quen xếp lịch: không chặn người dùng, lỗi thì bỏ qua.
export function ghiNhatKy(nguoiLuu, duLieu) {
  try { sb().from('nhat_ky_hoc').insert({ loai: 'lich_truc', nguoi_luu: nguoiLuu, du_lieu: duLieu }).then(() => {}, () => {}); } catch (_) {}
}
// Ca sắp tới của 1 người (để chọn ca nhận lại khi đổi trực).
export async function caSapToi(nguoiId, hom) {
  return lay(await sb().from('lich_truc').select('ngay,vi_tri_id,thu_tu').eq('nguoi_id', nguoiId).gt('ngay', hom).order('ngay').limit(30)) || [];
}
// ---------- Nhóm tua trực (2.4.0) ----------
// Quyền thật nằm ở RLS của nhom_truc (hàm duoc_sua_nhom): khoa chỉ sửa được nhóm của
// vị trí trực thuộc khoa mình, KHTH và quản trị sửa được tất cả.
export async function dsNhom() {
  return lay(await sb().from('nhom_truc').select('id,vi_tri_id,ten,thanh_vien,thu_tu').order('vi_tri_id').order('thu_tu')) || [];
}
export async function themNhom(viTriId, ten, thanhVien) {
  return lay(await sb().from('nhom_truc').insert({ vi_tri_id: viTriId, ten, thanh_vien: thanhVien }).select().single());
}
export async function suaNhom(id, ten, thanhVien) {
  return lay(await sb().from('nhom_truc').update({ ten, thanh_vien: thanhVien }).eq('id', id).select().single());
}
export async function xoaNhom(id) {
  const r = await sb().from('nhom_truc').delete().eq('id', id).select('id');
  const d = lay(r);
  if (!d || !d.length) throw new Error('Không xóa được nhóm này: nhóm không còn, hoặc không thuộc khoa được phân công');
  return d;
}

export async function taoDoi(p) { return lay(await sb().rpc('tao_doi_truc', p)); }
// Trả lời / duyệt / hủy 1 đề nghị đổi trực (2.5.0). buoc: b (người được đề nghị), k (phòng KHTH duyệt), h (hủy).
// Lãnh đạo khoa/phòng (theo chức danh), BGĐ chỉ nhận thông báo do máy chủ gửi khi KHTH duyệt, không có bước duyệt.
export async function xuLyDoi(buoc, id, dongY, yKien) {
  const goi = { b: 'tra_loi_doi_b', k: 'khth_duyet_doi' }[buoc];
  if (buoc === 'h') return lay(await sb().rpc('huy_doi_truc', { p_id: id }));
  if (!goi) throw new Error('Bước không hợp lệ');
  const p = { p_id: id, p_dong_y: dongY };
  if (!dongY) p.p_y_kien = yKien;
  return lay(await sb().rpc(goi, p));
}

// ---------- Đơn nghỉ (2.14.0) ----------
// Lập: máy chủ kiểm quyền, chụp lịch các ô phải xếp lại, gửi trưởng bộ phận (hoặc thẳng phòng KHTH / xong ngay nếu người lập là trưởng bộ phận).
// 1.0.0: đơn nghỉ của 1 tháng { thang, don, ds_thang } (RLS lọc người được xem).
export async function donNghiThang(thang) { return lay(await sb().rpc('don_nghi_ds', { p_thang: thang })) || { don: [], ds_thang: [] }; }
export async function taoDonNghi(p) { return lay(await sb().rpc('tao_don_nghi', p)); }
// buoc: d (trưởng bộ phận duyệt), x (phòng KHTH xác nhận, lịch đổi ngay), h (người lập hủy).
export async function xuLyDonNghi(buoc, id, dongY, yKien) {
  if (buoc === 'h') return lay(await sb().rpc('huy_don_nghi', { p_id: id }));
  const goi = { d: 'duyet_don_nghi', x: 'khth_xac_nhan_don_nghi' }[buoc];
  if (!goi) throw new Error('Bước không hợp lệ');
  const p = { p_id: id, p_dong_y: dongY };
  if (!dongY) p.p_y_kien = yKien;
  return lay(await sb().rpc(goi, p));
}

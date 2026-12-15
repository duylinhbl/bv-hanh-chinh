// Lớp dữ liệu màn Soạn văn bản: chỗ DUY NHẤT hỏi/ghi máy chủ cho căn cứ, nhiệm vụ, khung mẫu, bản nháp.
import { mayChu as sb, lay } from '../chung/may_chu.js';

// Một màn mở = 1 lượt hỏi. Máy chủ chưa có hàm gộp (lùi bản) thì quay về hỏi từng bảng.
const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));

export async function moVanBan() {
  try {
    const r = await sb().rpc('van_ban_mo');
    if (r.error) throw r.error;
    const d = r.data || {};
    return { duocSoan: !!d.duoc_soan, khoaToi: d.khoa_toi || '',
      mau: d.mau || [], canCu: d.can_cu || [], nhiemVu: d.nhiem_vu || [], doiChieu: d.doi_chieu || [] };
  } catch (e) {
    if (!thieuHam(e)) throw e;
    const [m, c, v, d] = await Promise.all([
      sb().from('mau_van_ban').select('ma,ten,loai,mo_ta,ky_hieu,o_nhap,khung_muc,thu_tu').eq('hoat_dong', true).order('thu_tu'),
      sb().from('dm_can_cu').select('id,loai,so_hieu,ngay,co_quan,trich_yeu,noi_dung_ap_dung,linh_vuc,trang_thai,thay_the_boi,da_tra,ghi_chu').eq('hoat_dong', true).order('id'),
      sb().from('dm_nhiem_vu').select('id,nhom,noi_dung,loai_vb,ai_ky,thoi_gian,luu_y,thu_tu').eq('hoat_dong', true).order('nhom'),
      sb().from('dm_doi_chieu').select('nhom,linh_vuc,so_hieu_ds').order('nhom')]);
    return { duocSoan: true, khoaToi: '', mau: lay(m) || [], canCu: lay(c) || [],
      nhiemVu: lay(v) || [], doiChieu: lay(d) || [] };
  }
}

// Bản nháp của chính mình (RLS lọc sẵn), mới nhất trước.
export async function dsNhap(soLuong = 20) {
  return lay(await sb().from('van_ban_nhap')
    .select('id,mau_ma,ve_viec,o_nhap,can_cu_ids,du_toan,ten_file,storage_path,tao_luc,sua_luc')
    .order('tao_luc', { ascending: false }).limit(soLuong)) || [];
}

export async function themNhap(nguoiId, o) {
  const r = lay(await sb().from('van_ban_nhap').insert({
    nguoi_id: nguoiId, mau_ma: o.mauMa, ve_viec: o.veViec, o_nhap: o.oNhap || {},
    can_cu_ids: o.canCuIds || [], du_toan: o.duToan || [] }).select('id').single());
  if (!r || !r.id) throw new Error('Máy chủ không trả về mã bản nháp');
  return r.id;
}

export async function suaNhap(id, o) {
  lay(await sb().from('van_ban_nhap').update({
    mau_ma: o.mauMa, ve_viec: o.veViec, o_nhap: o.oNhap || {},
    can_cu_ids: o.canCuIds || [], du_toan: o.duToan || [], sua_luc: new Date().toISOString() }).eq('id', id));
}

export async function xoaNhap(id) {
  const r = lay(await sb().from('van_ban_nhap').delete().eq('id', id).select('id'));
  if (!r || !r.length) throw new Error('Không xóa được bản nháp này');
}

// Ghép thân văn bản vào khung Word của bệnh viện. Trả {ten, url, text} hoặc {loi}.
export async function ghepWord(body) {
  const r = await sb().functions.invoke('soan-mau', { body: { action: 'ghep', ...body } });
  if (!r.error) return r.data || { loi: 'Máy chủ không trả kết quả' };
  let m = r.error.message || 'Lỗi không rõ';
  try { const j = await r.error.context.json(); if (j && j.loi) m = j.loi; } catch (_) { /* giữ câu gốc */ }
  return { loi: m };
}

export async function taiNhap(nhapId) {
  const r = await sb().functions.invoke('soan-mau', { body: { action: 'tai_nhap', nhap_id: nhapId } });
  if (r.error) return { loi: r.error.message || 'Không tải được file' };
  return r.data || { loi: 'Máy chủ không trả kết quả' };
}

// Nạp lại toàn bộ danh mục căn cứ từ file Excel (chỉ quản trị). Trả số dòng đã nạp.
export async function napCanCu(ds) {
  return lay(await sb().rpc('nap_can_cu', { p_ds: ds }));
}

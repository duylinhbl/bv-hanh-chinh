// Lớp dữ liệu màn Tra cứu (đầu mối, ICD-10, Thuốc & BHYT): chỗ DUY NHẤT hỏi/ghi máy chủ cho màn này.
// Từ khoá người dùng đi vào tham số hàm SQL, không ghép vào chuỗi lọc .or(...).
import { mayChu as sb, lay } from '../chung/may_chu.js';

const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));
const laDoiTuong = d => d && typeof d === 'object' && !Array.isArray(d);
// Ký tự làm hỏng chuỗi lọc PostgREST khi phải lùi về cách cũ.
const sach = s => String(s || '').replace(/[,()*%\\]/g, ' ');

// Nguồn từng danh mục (đọc 1 lần mỗi phiên).
export const dsNguon = async () => lay(await sb().from('tra_cuu_nguon').select('ma_dm,ban,cap_nhat,so_dong')) || [];

// ICD-10 TT 06/2026: mã đang hiệu lực + mã đã huỷ khớp từ khoá. 1 lượt tra_icd (lùi: 2 câu song song).
export async function traIcd(kd, tho, chinhOnly, gh = 60) {
  const r = await sb().rpc('tra_icd', { p_kd: kd, p_tho: tho, p_chinh: !!chinhOnly });
  if (!r.error && laDoiTuong(r.data) && Array.isArray(r.data.ma)) return { ma: r.data.ma, huy: r.data.huy || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  let q = sb().from('icd10_2026').select('ma,ten,ten_en,ten_nhom3,ten_chuong,huong_dan,k_chinh,k_kkhich,k_dung,tu_vong,nu,nam').order('ma').limit(gh);
  if (kd) q = q.ilike('kd', '%' + kd + '%');
  if (chinhOnly) q = q.eq('k_chinh', false).eq('k_dung', false);
  let h = sb().from('icd10_huy').select('ma,ten,nhom').order('ma').limit(20);
  if (kd) h = h.or(`ma.ilike.%${sach(kd).toUpperCase()}%,ten.ilike.%${sach(tho).trim()}%`);
  const [a, b] = await Promise.all([q, h]);
  return { ma: lay(a) || [], huy: (b && b.data) || [] };
}

// Mở Tra cứu thuốc: quyền gắn mã + tổng số thuốc + đã nạp ICD chưa. 1 lượt tra_thuoc_mo (lùi: 2 câu).
export async function moThuoc() {
  const r = await sb().rpc('tra_thuoc_mo');
  if (!r.error && laDoiTuong(r.data) && 'tong' in r.data) return { quyen: !!r.data.quyen, tong: r.data.tong || 0, coIcd: r.data.co_icd !== false };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [q, d] = await Promise.all([sb().rpc('duoc_gan_icd'), sb().from('dm_thuoc').select('id', { count: 'exact', head: true })]);
  if (d.error) throw d.error;
  return { quyen: !!(q && q.data), tong: d.count || 0, coIcd: null };
}
// Tìm thuốc đang dùng (chữ không dấu, nhóm), tối đa gh dòng.
export async function timThuoc(kd, nhom, gh = 50) {
  let q = sb().from('dm_thuoc').select('*').eq('hoat_dong', true).order('ten').limit(gh);
  if (kd) q = q.ilike('kd', '%' + kd + '%');
  if (nhom) q = q.eq('nhom', nhom);
  return lay(await q) || [];
}
// Chi tiết thuốc + mã ICD đã gắn (kèm tên bệnh). 1 lượt tra_thuoc_ct (lùi: 2 song song + 1 nối đuôi).
export async function chiTietThuoc(id) {
  const r = await sb().rpc('tra_thuoc_ct', { p_id: Number(id) });
  if (!r.error && laDoiTuong(r.data) && r.data.thuoc) return { thuoc: r.data.thuoc, gan: r.data.gan || [] };
  if (!r.error && r.data === null) return { thuoc: null, gan: [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [t, g] = await Promise.all([
    sb().from('dm_thuoc').select('*').eq('id', id).maybeSingle(),
    sb().from('thuoc_icd').select('id,ma_icd,chi_dinh,nguon,gan_luc,duyet,nguoi_gan(ho_ten),nguoi_duyet(ho_ten)').eq('thuoc_id', id).order('ma_icd')]);
  if (t.error || !t.data) return { thuoc: null, gan: [] };
  const gan = g.data || [], ma = gan.map(x => x.ma_icd);
  if (ma.length) {
    const ic = await sb().from('icd10').select('ma,ten').in('ma', ma);
    const ten = {}; (ic.data || []).forEach(x => { ten[x.ma] = x.ten; });
    gan.forEach(x => { x.ten_icd = ten[x.ma_icd] || null; });
  }
  return { thuoc: t.data, gan };
}
// Đã nạp danh mục ICD (cho thuoc_icd) chưa — chỉ hỏi khi máy chủ cũ không trả sẵn.
export async function coIcd() { const r = await sb().from('icd10').select('ma', { count: 'exact', head: true }); return !!r.count; }
// Gợi ý mã khi gắn (12 dòng). 1 lượt goi_y_icd (lùi: câu cũ, đã lọc ký tự phá chuỗi lọc).
export async function goiYIcd(ma, kd) {
  const r = await sb().rpc('goi_y_icd', { p_ma: ma, p_kd: kd });
  if (!r.error && Array.isArray(r.data)) return r.data;
  if (r.error && !thieuHam(r.error)) throw r.error;
  return lay(await sb().from('icd10').select('ma,ten').or(`ma.ilike.${sach(ma)}%,kd.ilike.%${sach(kd)}%`).order('ma').limit(12)) || [];
}
// Gắn / gỡ mã (RLS: chỉ người có quyền duoc_gan_icd).
export async function ganIcd(dong) { const { error } = await sb().from('thuoc_icd').insert(dong); if (error) throw error; }
export async function goIcd(id) { const { error } = await sb().from('thuoc_icd').delete().eq('id', id); if (error) throw error; }

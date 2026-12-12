// Lớp dữ liệu màn Thông báo: chỗ DUY NHẤT hỏi/ghi máy chủ cho thông báo, giờ đọc, duyệt, phạm vi.
import { mayChu as sb, lay } from '../chung/may_chu.js';

// Hàm gộp chưa có trên máy chủ (lùi bản) thì quay về cách hỏi cũ, không để trắng màn.
const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));
const demChuaDoc = async toiId => (await sb().from('thong_bao_nguoi_nhan')
  .select('*', { count: 'exact', head: true }).eq('nguoi_id', toiId).is('da_doc_luc', null)).count || 0;

// Danh sách 50 tin mới nhất, mỗi tin kèm la_nguoi_nhan + da_doc_luc của tôi; kèm số tin chưa đọc. 1 lượt.
export async function dsTB(toiId) {
  const r = await sb().rpc('thong_bao_ds');
  if (!r.error && r.data) return { tb: r.data.tb || [], chuaDoc: r.data.chua_doc || 0 };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [a, b] = await Promise.all([
    sb().from('thong_bao').select('*').order('tao_luc', { ascending: false }).limit(50),
    sb().from('thong_bao_nguoi_nhan').select('thong_bao_id,da_doc_luc').eq('nguoi_id', toiId)]);
  const doc = new Map((b.data || []).map(x => [x.thong_bao_id, x.da_doc_luc]));
  const tb = (lay(a) || []).map(t => ({ ...t, la_nguoi_nhan: doc.has(t.id), da_doc_luc: doc.get(t.id) || null }));
  return { tb, chuaDoc: [...doc.values()].filter(x => !x).length };
}

// Chi tiết 1 tin: tin + giờ tôi đọc + tình hình đọc + tôi duyệt được không. 1 lượt (lùi: 3–4 lượt).
export async function moTB(id, toiId) {
  const r = await sb().rpc('thong_bao_mo', { p_id: id });
  if (!r.error) return r.data ? { tb: r.data.tb, laNguoiNhan: !!r.data.la_nguoi_nhan, daDocLuc: r.data.da_doc_luc || null,
    tinhHinh: r.data.tinh_hinh || [], duyetDuoc: !!r.data.duyet_duoc } : null;
  if (!thieuHam(r.error)) throw r.error;
  const [t, d, th] = await Promise.all([
    sb().from('thong_bao').select('*').eq('id', id).maybeSingle(),
    sb().from('thong_bao_nguoi_nhan').select('da_doc_luc').eq('thong_bao_id', id).eq('nguoi_id', toiId).maybeSingle(),
    sb().rpc('tinh_hinh_doc', { p_tb: id })]);
  if (!t.data) return null;
  const cho = t.data.trang_thai && t.data.trang_thai !== 'da_phat';
  const dd = cho ? (await sb().rpc('duyet_duoc_tin_cua', { p_tac_gia: t.data.nguoi_phat })).data : false;
  return { tb: t.data, laNguoiNhan: !!d.data, daDocLuc: d.data ? d.data.da_doc_luc : null, tinhHinh: th.data || [], duyetDuoc: !!dd };
}

// Form soạn/sửa: danh sách khoa + phạm vi cũ của tin đang sửa. 1 lượt (lùi: 2).
export async function formTB(suaId) {
  const r = await sb().rpc('thong_bao_form', { p_id: suaId || null });
  if (!r.error && r.data) return { khoa: r.data.khoa || [], phamVi: r.data.pham_vi || [] };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [k, pv] = await Promise.all([sb().rpc('ds_khoa'),
    suaId ? sb().from('thong_bao_pham_vi').select('khoa_phong_id').eq('thong_bao_id', suaId) : { data: [] }]);
  return { khoa: lay(k) || [], phamVi: (pv.data || []).map(x => x.khoa_phong_id) };
}

// Đánh dấu đã đọc, trả giờ đọc + số tin còn chưa đọc. 1 lượt (lùi: 2).
export async function docTB(id, toiId) {
  const r = await sb().rpc('doc_thong_bao', { p_id: id });
  if (!r.error && r.data) return { daDocLuc: r.data.da_doc_luc, chuaDoc: r.data.chua_doc || 0 };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const luc = new Date().toISOString();
  lay(await sb().from('thong_bao_nguoi_nhan').update({ da_doc_luc: luc }).eq('thong_bao_id', id).eq('nguoi_id', toiId));
  return { daDocLuc: luc, chuaDoc: await demChuaDoc(toiId) };
}

// Phát (hoặc gửi duyệt) — máy chủ tự kiểm quyền và phạm vi (phat_thong_bao).
export const phatTB = thamSo => sb().rpc('phat_thong_bao', thamSo).then(lay);
export const duyetTB = (id, dongY, yKien) => sb().rpc('duyet_thong_bao', { p_id: id, p_dong_y: dongY, p_y_kien: yKien }).then(lay);
// Xoá: trả số dòng đã xoá (0 = không phải tin của mình, RLS chặn).
export const xoaTB = async id => (lay(await sb().from('thong_bao').delete().eq('id', id).select('id')) || []).length;

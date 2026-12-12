// Lớp dữ liệu màn Kế hoạch – sử dụng: chỗ DUY NHẤT hỏi/ghi máy chủ cho màn này.
import { mayChu as sb, lay } from '../chung/may_chu.js';

const thieuHam = e => e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || ''));
const COT_KH = 'id,thu_tu,stt,hang_muc,dvt,cap,kh_nam,sd_nam,thang,thang_dv,ghi_chu,cap_nhat';

// Mở màn: các dòng kế hoạch + quyền nhập tài chính. 1 lượt ke_hoach_mo (lùi: 2 câu song song).
export async function moKeHoach() {
  const r = await sb().rpc('ke_hoach_mo');
  if (!r.error && r.data && Array.isArray(r.data.dong)) return { dong: r.data.dong, nhapTC: !!r.data.nhap_tc };
  if (r.error && !thieuHam(r.error)) throw r.error;
  const [a, b] = await Promise.all([sb().from('kh_dong').select(COT_KH).order('thu_tu'), sb().rpc('nhap_tai_chinh')]);
  return { dong: lay(a) || [], nhapTC: !!(b && b.data) };
}

// Đọc lại các dòng sau khi ghi (quyền nhập không đổi trong lúc đang ở màn).
export const dsDong = async () => lay(await sb().from('kh_dong').select(COT_KH).order('thu_tu')) || [];

// Hồ sơ đi thẳng lên kho Storage ở dạng nhị phân (không xuyên Edge Function bằng base64).
export async function taiHoSo(duongDan, tep, mime) {
  const { error } = await sb().storage.from('ho-so-chi').upload(duongDan, tep, { contentType: mime, upsert: false });
  if (error) throw new Error(/exceeded|too large/i.test(error.message || '') ? 'Tệp vượt mức 25 MB của kho' : error.message);
}

// Edge Function kh-ghi (đọc phiếu, xếp hạng mục, cộng vào Sheet, đặt mục A, hoàn tác).
// Máy chủ trả lý do tiếng Việt trong thân; lỗi 4xx thì thân nằm ở error.context.
export async function khGhi(than) {
  let { data, error } = await sb().functions.invoke('kh-ghi', { body: than });
  let loi = error ? (data && data.loi) || error.message : data && data.loi;
  if (error && error.context && typeof error.context.json === 'function') {
    try { loi = (await error.context.json()).loi || loi; } catch (e) { /* thân không phải JSON */ }
  }
  return { data: data || null, loi: loi || null, matMang: !!error && !(data && data.loi) };
}

// Edge Function kh-dong-bo: kéo số mới từ Sheet về bảng kh_dong.
export async function dongBoSheet() {
  const { data, error } = await sb().functions.invoke('kh-dong-bo', { body: {} });
  return { data: data || null, loi: error || !data || data.loi ? (data && data.loi) || 'Chưa làm mới được, thử lại sau' : null };
}

// LỚP DỮ LIỆU — Báo cáo tháng gửi Công ty (1.1.0), mở trong Quản trị > Báo cáo. Chỉ tệp này hỏi máy chủ cho màn này. Lỗi thì ném ra.
import { mayChu, lay } from '../chung/may_chu.js';

// Chức năng nền bao-cao-thang. Máy chủ trả lý do tiếng Việt trong thân; lỗi 4xx/5xx thì thân nằm ở error.context.
async function goi(than) {
  const { data, error } = await mayChu().functions.invoke('bao-cao-thang', { body: than });
  if (!error && data && data.ok !== false) return data;
  let loi = (data && data.loi) || (error && error.message) || 'Máy chủ không trả lời';
  if (error && error.context && typeof error.context.json === 'function') {
    try { loi = (await error.context.json()).loi || loi; } catch (e) { /* thân không phải JSON */ }
  }
  throw new Error(loi);
}
// Bản xem trước của kỳ (ky 'YYYY-MM', bỏ trống = kỳ sắp gửi).
export const xemTruoc = ky => goi({ dry: true, ...(ky ? { ky } : {}) });
// Gửi thử riêng hộp thư anh Linh (không ghi là đã gửi Công ty).
export const guiThu = ky => goi({ thu: true, ...(ky ? { ky } : {}) });
// Bỏ hoặc lấy lại một dòng kế hoạch chuyển tiếp của kỳ (ngày 01 của tháng báo cáo).
export const boDong = async (ky, dong, bo) => { lay(await mayChu().rpc('bc_thang_bo_dong', { p_ky: ky, p_dong: dong, p_bo: bo })); };
// 12 lần gửi gần nhất.
export const lichSu = async () => lay(await mayChu().from('bc_thang_log').select('ky,luc,nguon,ok,thu,ten_file,loi')
  .eq('dry', false).order('luc', { ascending: false }).limit(12)) || [];

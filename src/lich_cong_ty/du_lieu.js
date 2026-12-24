// LỚP DỮ LIỆU — Lịch công ty (2.19.1). Chỉ tệp này hỏi máy chủ cho thẻ Lịch công ty. Lỗi thì ném ra.
import { mayChu, lay } from '../chung/may_chu.js';
const sb = () => mayChu();
const KHO = 'van-ban-den';   // tệp lịch nằm trong kho văn bản đến (công cụ máy chủ tải từ iOffice tập đoàn)

// Một tuần lịch (bản ban hành sau cùng): tuần, tệp để hiện, tuần trước/sau có lịch, cụm từ tô vàng.
// Không truyền ngày thì máy chủ chọn tuần có hôm nay, chưa có thì tuần gần nhất. Quyền xem kiểm ở máy chủ.
export const xem = async tuNgay => lay(await sb().rpc('lich_cong_ty_xem', { p_tu_ngay: tuNgay || null }));
// Nội dung tệp lịch (PDF). Kho kiểm quyền xem (người có quyền xem lịch công ty xem được tệp văn bản lịch).
export const taiTep = async path => { const r = await sb().storage.from(KHO).download(path); if (r.error) throw r.error; return r.data.arrayBuffer(); };

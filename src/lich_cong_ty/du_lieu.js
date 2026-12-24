// LỚP DỮ LIỆU — Lịch công ty (2.19.0). Chỉ tệp này hỏi máy chủ cho thẻ Lịch công ty. Lỗi thì ném ra.
import { mayChu, lay } from '../chung/may_chu.js';
const sb = () => mayChu();

// Một tuần lịch làm việc của Công ty (bản ban hành mới nhất), tuần trước/sau có lịch, danh sách cụm từ tô nổi.
// Không truyền ngày thì lấy tuần có ngày hôm nay, chưa có thì tuần gần nhất. Quyền xem kiểm ở máy chủ.
export const xem = async tuNgay => lay(await sb().rpc('lich_cong_ty_xem', { p_tu_ngay: tuNgay || null }));

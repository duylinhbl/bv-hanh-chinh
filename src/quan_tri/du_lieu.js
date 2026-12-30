// LỚP DỮ LIỆU — Bảng điều khiển quản trị (3.0.0). Chỉ tệp này hỏi máy chủ cho màn này. Lỗi thì ném ra.
// Sửa người dùng, quyền, chức danh: khung sửa dùng chung của src/tai_khoan (nd.js) tự ghi qua lớp dữ liệu của nó.
import { mayChu, lay } from '../chung/may_chu.js';

// 1 lượt quan_tri_mo: người dùng và quyền, lịch sử cấp/thu, thông báo, lỗi app, sao lưu, kiểm thử đêm. Máy chủ kiểm quản trị.
export const mo = async () => lay(await mayChu().rpc('quan_tri_mo')) || {};

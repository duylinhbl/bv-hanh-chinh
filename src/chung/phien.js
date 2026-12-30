// Người đang đăng nhập (id, quyen…). Lớp nghiệp vụ đọc từ đây, không đọc window.
let _toi = null;
export const datToi = x => { _toi = x; };                   // kiểm thử gắn người giả
export const toi = () => _toi || (typeof window !== 'undefined' && window.BVAPP && window.BVAPP.me) || {};

// Quyền là danh sách mã máy chủ tính sẵn (me.quyen = chức danh + quyền cấp riêng - quyền thu lại).
// Máy chủ là chốt thật; ở đây chỉ để vẽ nút. Mọi chỗ trong app hỏi quyền qua coQuyen.
// 3.0.0: bỏ cách suy tạm từ cột cũ (vai_tro, la_quan_tri...), các cột đó đã xoá khỏi CSDL.
export const coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);
// Lãnh đạo (giao việc cho người khác, phát thông báo): điều hành toàn viện hoặc điều hành khoa/phòng.
export const laLanhDao = (me = toi()) => coQuyen('toan_vien', me) || coQuyen('quan_ly_khoa', me);

// Người đang đăng nhập (id, la_quan_tri…). Lớp nghiệp vụ đọc từ đây, không đọc window.
let _toi = null;
export const datToi = x => { _toi = x; };                   // kiểm thử gắn người giả
export const toi = () => _toi || (typeof window !== 'undefined' && window.BVAPP && window.BVAPP.me) || {};

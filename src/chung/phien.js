// Người đang đăng nhập (id, quyen…). Lớp nghiệp vụ đọc từ đây, không đọc window.
let _toi = null;
export const datToi = x => { _toi = x; };                   // kiểm thử gắn người giả
export const toi = () => _toi || (typeof window !== 'undefined' && window.BVAPP && window.BVAPP.me) || {};

// 2.6.0: quyền là danh sách mã máy chủ tính sẵn (me.quyen = chức danh + quyền cấp riêng - quyền thu lại).
// Máy chủ là chốt thật; ở đây chỉ để vẽ nút. Mọi chỗ trong app hỏi quyền qua coQuyen, không đọc cột cũ.
// Dữ liệu khởi động cũ còn trong bộ nhớ máy (chưa có me.quyen) thì suy tạm từ cột cũ cho tới lần nạp sau.
const QUYEN_CU = {
  quan_tri: m => m.la_quan_tri,
  toan_vien: m => ['tchc', 'bgd'].includes(m.vai_tro),
  quan_ly_khoa: m => m.vai_tro === 'truong_khoa',
  xep_lich_truc: m => m.duoc_xep_lich,
  quan_ly_vat_tu: m => m.vai_tro === 'tchc',
  lap_don_vat_tu: m => m.duoc_nop_don,
  nhap_tai_chinh: m => m.nhap_tc,
  xem_tai_chinh: m => ['tchc', 'bgd'].includes(m.vai_tro),
  gan_icd: m => m.vai_tro === 'bgd',
};
export const coQuyen = (ma, me = toi()) => !!me && (Array.isArray(me.quyen)
  ? me.quyen.includes(ma) : !!(QUYEN_CU[ma] && QUYEN_CU[ma](me)));
// Lãnh đạo (giao việc cho người khác, phát thông báo): điều hành toàn viện hoặc điều hành khoa/phòng.
export const laLanhDao = (me = toi()) => coQuyen('toan_vien', me) || coQuyen('quan_ly_khoa', me);

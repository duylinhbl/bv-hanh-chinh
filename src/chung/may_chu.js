// Điểm DUY NHẤT lấy kết nối máy chủ. Chỉ các tệp du_lieu.js được import tệp này.
let _sb = null;
export const datMayChu = sb => { _sb = sb; };              // kiểm thử gắn máy chủ giả
export const mayChu = () => _sb || window.BVAPP.sb;
// Lỗi máy chủ → ném ra, để lớp trên xử lý một kiểu.
export const lay = r => { if (r && r.error) throw r.error; return r ? r.data : null; };
// Hàng đợi gửi cập nhật (lưu trên máy khi mất mạng, tự gửi lại). Do app.js giữ; lớp dữ liệu gọi qua đây.
let _hd = null;
export const datHangDoi = h => { _hd = h; };
export const hangDoi = () => _hd || window.BVAPP.hangDoi;

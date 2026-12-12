// Điểm DUY NHẤT lấy kết nối máy chủ. Chỉ các tệp du_lieu.js được import tệp này.
let _sb = null;
export const datMayChu = sb => { _sb = sb; };              // kiểm thử gắn máy chủ giả
// Khung app (src/khung/du_lieu.js) tạo kết nối 1 lần lúc mở app; các màn (đóng gói riêng) dùng chung qua globalThis.BV_MAY_CHU.
export const ketNoi = cfg => { _sb = globalThis.supabase.createClient(cfg.URL, cfg.KEY, { auth: { persistSession: true, autoRefreshToken: true } }); globalThis.BV_MAY_CHU = _sb; return _sb; };
export const mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
// Lỗi máy chủ → ném ra, để lớp trên xử lý một kiểu.
export const lay = r => { if (r && r.error) throw r.error; return r ? r.data : null; };
// Hàng đợi gửi cập nhật (lưu trên máy khi mất mạng, tự gửi lại). Do app.js giữ; lớp dữ liệu gọi qua đây.
let _hd = null;
export const datHangDoi = h => { _hd = h; };
export const hangDoi = () => _hd || window.BVAPP.hangDoi;

// Điểm DUY NHẤT lấy kết nối máy chủ. Chỉ các tệp du_lieu.js được import tệp này.
let _sb = null;
export const datMayChu = sb => { _sb = sb; };              // kiểm thử gắn máy chủ giả
// Khung app (src/khung/du_lieu.js) tạo kết nối 1 lần lúc mở app; các màn (đóng gói riêng) dùng chung qua globalThis.BV_MAY_CHU.
export const ketNoi = cfg => { _sb = globalThis.supabase.createClient(cfg.URL, cfg.KEY, { auth: { persistSession: true, autoRefreshToken: true } }); globalThis.BV_MAY_CHU = _sb; return _sb; };
export const mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
// Lỗi máy chủ → ném ra, để lớp trên xử lý một kiểu.
export const lay = r => { if (r && r.error) throw r.error; return r ? r.data : null; };
// Hàm gộp lỗi mà màn lùi về cách hỏi lẻ: ghi loi_app để biết, không báo người dùng (2.22.2: lùi im lặng giấu lỗi quyền 5 ngày).
export const baoLui = (ham, e) => {
  try {
    const m = String((e && (e.message || e.code)) || e || 'không có dữ liệu');
    mayChu().rpc('ghi_loi', { p_chu_ky: ('lùi ' + ham + ': ' + m).slice(0, 120), p_thong_diep: m.slice(0, 300), p_chi_tiet: '',
      p_ver: globalThis.APPV || '', p_man_hinh: ham, p_thao_tac: 'lùi', p_ua: (globalThis.navigator && navigator.userAgent) || '' }).then(() => {}, () => {});
  } catch (_) { /* không ghi được thì thôi */ }
};
// Hàng đợi gửi cập nhật (lưu trên máy khi mất mạng, tự gửi lại). Do app.js giữ; lớp dữ liệu gọi qua đây.
let _hd = null;
export const datHangDoi = h => { _hd = h; };
export const hangDoi = () => _hd || window.BVAPP.hangDoi;

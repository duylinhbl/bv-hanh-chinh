// Máy chủ giả cho kiểm thử lớp nghiệp vụ (không mạng, không trình duyệt).
// tl: { 'rpc:ten': kết quả hoặc hàm(tham số), 'from:bang': kết quả hoặc hàm(chuỗi lệnh) }; kết quả dạng {data,error}.
module.exports = function sbGia(tl = {}) {
  const goi = [];
  const tra = (k, x) => { const v = tl[k]; const r = typeof v === 'function' ? v(x) : v; return Promise.resolve(r || { data: null, error: { message: 'chưa giả lập ' + k } }); };
  const sb = {
    goi,
    rpc(ten, p) { goi.push({ loai: 'rpc', ten, p }); return tra('rpc:' + ten, p); },
    from(bang) {
      const chuoi = [], q = { goi: { loai: 'from', ten: bang, chuoi } }; goi.push(q.goi);
      const px = new Proxy({}, { get(_, m) {
        if (m === 'then') return (a, b) => tra('from:' + bang, chuoi).then(a, b);
        return (...args) => { chuoi.push([m, ...args]); return px; };
      } });
      return px;
    },
  };
  return sb;
};

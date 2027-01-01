// Tiện ích dùng chung cho các bài kiểm thử (không cần cài thư viện nào)
const fs = require('fs'), path = require('path');
let loi = 0, dat = 0;
exports.kiem = (cond, ten) => { if (cond) { dat++; console.log('  ✓ ' + ten); } else { loi++; console.log('  ✗ ' + ten); } };
exports.ket = (ten) => { console.log((loi ? '✗ ' : '✓ ') + ten + ': ' + dat + ' đạt, ' + loi + ' lỗi'); process.exit(loi ? 1 : 0); };
exports.docGs = () => fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'CauNoi_BangThuChi.gs'), 'utf8');
// Số phiên bản hiện tại [chính, phụ, vá] để so "từ bản X trở đi". Năm 2027 đánh lại từ 1.0.0 (docs/QUY_UOC.md mục 7):
// số chính nhỏ hơn 2 là đời 2027 trở đi, mới hơn mọi bản 2.x, 3.x năm 2026 (cộng 100 vào số chính).
exports.banHienTai = () => {
  const v = (fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').match(/const VS='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number);
  if (v.length === 3 && v[0] < 2) v[0] += 100;
  return v;
};

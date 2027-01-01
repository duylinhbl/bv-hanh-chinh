// 1.0.0 (năm 2027, trước đặt 3.1.2): vá bảng điều khiển quản trị (anh Linh 31/12: "Lỗi: Cannot set properties of null (setting 'innerHTML')").
// Khung sửa dùng chung nạp xong mà người dùng đã đổi mục hoặc rời màn: không còn ô để vẽ → bỏ qua, không vẽ lỗi đè lên màn đang xem.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const tk = doc('src/tai_khoan/giao_dien.js'), qt = doc('src/quan_tri/giao_dien.js');
console.log('Khung sửa dùng chung (nd.js)');
kiem(/const veVao = html => \{ const o = H\.hop\(\); if \(!o\) return false; o\.innerHTML = html; return true; \};/.test(tk) && !/H\.hop\(\)\.innerHTML/.test(tk) && !/hop\(\)\.innerHTML/.test(tk),
  'ô vẽ không còn thì bỏ qua (không gán innerHTML vào null)');
kiem((tk.match(/if \(!veVao\(`<div class="card" id="ndct">/g) || []).length === 4 && (tk.match(/<\/div>`\)\) return;/g) || []).length === 4, 'đủ 4 khung: sửa người, chức danh, nghề nghiệp, thêm người');
console.log('Bảng điều khiển');
// 1.1.0: nạp sẵn thêm baocao.js (mục Báo cáo) cùng lượt.
kiem(/if \(!window\.ND( \|\| !window\.BAOCAO)?\) return A\(\)\.moTep\(\['nd\.js'(, 'baocao\.js')?\], \(\) => ve\(\)\);/.test(qt) && !/coND/.test(qt), 'nạp sẵn nd.js khi mở, không nạp giữa chừng (nạp giữa chừng xoá màn)');
kiem(/const l = A\(\)\.luot\(\);\n  try \{ await NV\.nap\(\); \} catch \(e\) \{ return toast\(e\.message\); \}\n  if \(!giuKhung && l === A\(\)\.luot\(\) && conBang\(\)\) veMuc\(\);/.test(qt), 'lưu xong mà đã rời màn thì không vẽ lại đè màn khác');
const v = require('./lib.js').banHienTai();
kiem(v[0] === 101 && /## 1\.0\.0/.test(doc('docs/NHAT_KY.md')) && /## 1\.0\.0/.test(doc('docs/NHAT_KY.md')) && /Năm 2027 đánh lại từ 1\.0\.0/.test(doc('docs/QUY_UOC.md')), 'phiên bản 1.0.0 (năm 2027 đánh lại), có nhật ký');
ket('v3102 Vá bảng điều khiển quản trị (bản 1.0.0)');

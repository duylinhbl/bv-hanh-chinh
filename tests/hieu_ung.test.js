// 2.2.0: vi tương tác (src/khung/hieu_ung.js + mục 2.2.0 trong style.css). Kiểm bằng node, không trình duyệt.
// Phần chạy trên trình duyệt (thanh trượt, số chạy, độ mượt khi CPU chậm 4 lần) ở tests/v212_trinh_duyet.test.js.
const { kiem, ket } = require('./lib.js'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
// src/ là ES module, còn hieu_ung.js là script thường ghép vào app.js: đọc rồi chạy trong hàm riêng (không có document → chỉ trả hàm thuần).
const HU = new Function(doc('src/khung/hieu_ung.js') + ';return HIEU_UNG;')();

console.log('Đọc số ô KPI');
kiem(HU.soKpi('12').so === 12 && HU.soKpi('12').nhom === false, '"12" là số 12');
kiem(HU.soKpi(' 0 ').so === 0, '"0" là số 0');
kiem(HU.soKpi('1.234.567').so === 1234567 && HU.soKpi('1.234.567').nhom, '"1.234.567" (kiểu Việt Nam) là 1234567, giữ dấu chấm khi chạy');
kiem(HU.soKpi('12 tr') === null && HU.soKpi('—') === null && HU.soKpi('') === null && HU.soKpi('1.2') === null, 'ô có chữ, gạch, rỗng hoặc số lẻ thì không chạy (để nguyên)');
kiem(HU.vietSo(1234567, true) === (1234567).toLocaleString('vi-VN') && HU.vietSo(7.6, false) === '8', 'viết lại số đúng kiểu ban đầu, làm tròn');
kiem(HU.diem(0) === 0 && HU.diem(1) === 1 && HU.diem(2) === 1 && HU.diem(-1) === 0, 'đường chạy bắt đầu 0, dừng đúng 1, không vượt');
kiem(HU.diem(0.5) > 0.5, 'chạy nhanh đầu, chậm cuối');

console.log('Vị trí thanh trượt');
const o = { x: 40, y: 6, w: 120, h: 42 };
kiem(HU.viTri('nen', o).transform === 'translate(40px,6px)' && HU.viTri('nen', o).width === '120px', 'nền (Của tôi/Tôi giao): dời tới đúng tab, cùng cỡ');
kiem(HU.viTri('tren', o).transform === 'translate(40px,0) scaleX(1.2)' && !('width' in HU.viTri('tren', o)), 'gạch trên (thanh dưới điện thoại): chỉ dùng transform, không đổi width');
kiem(HU.viTri('doc', o).transform === 'translate(0,6px) scaleY(0.42)', 'gạch dọc (thanh bên trái máy tính): chỉ transform');
kiem(HU.viTri('duoi', o).transform === 'translate(40px,45px) scaleX(1.2)', 'gạch dưới (tab bảng Excel, tháng Kế hoạch): nằm sát đáy tab');
kiem(HU.NHOM_TAB.map(x => x[0]).join(',') === 'nav,.chon2,.vwtabs,.nh-t', 'áp cho thanh dưới, Của tôi/Tôi giao, tab bảng Excel, tháng ở Kế hoạch');

console.log('CSS');
const css = doc('style.css'), muc = css.slice(css.indexOf('2.2.0: vi tương tác'));
kiem(muc.length > 200, 'style.css có mục 2.2.0 vi tương tác');
kiem(!/transition:[^;}]*\b(width|height|left|top|box-shadow|all)\b/.test(muc), 'mục 2.2.0 không chuyển động width/height/left/top/bóng (chỉ transform, opacity, màu)');
kiem(/@media \(hover:hover\)\{button:hover\{[^}]*translateY\(-2px\)/.test(css), 'nút: nâng 2px khi rê chuột, chỉ trên máy có chuột');
kiem(/@media \(hover:hover\)\{\s*\.card\[data-id\]:hover[^{]*\{transform:translateY\(-2px\)\}/.test(muc) && /:hover::after[^{]*\{opacity:1\}/.test(muc), 'thẻ: nâng 2px + bóng hiện dần bằng opacity, chỉ trên máy có chuột');
// Bỏ các khối @media (hover:hover){…} (đếm ngoặc) rồi xem còn hover nút nào nằm ngoài không.
const ngoaiHover = t => { let r = '', i = 0; const m = '@media (hover:hover){';
  while (i < t.length) { const j = t.indexOf(m, i); if (j < 0) { r += t.slice(i); break; } r += t.slice(i, j); let d = 0, k = j + m.length - 1;
    for (; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) break; } i = k + 1; } return r; };
kiem(!/(^|\})(button|button\.sec|\.sec):hover\{/m.test(ngoaiHover(css)), 'không còn hover nút ngoài khối hover (điện thoại không dính trạng thái sau khi chạm)');
kiem(/button:active\{transform:scale\(\.96\)/.test(css) && /\.card\[data-id\]:active[^{]*\{transform:scale\(\.985\)/.test(muc) && /nav button:active svg\{transform:scale\(\.88\)/.test(muc), 'bấm: nút lún rõ, thẻ lún nhẹ, biểu tượng thanh dưới co lại');
kiem(/@media \(prefers-reduced-motion:reduce\)\{\.tt\{transition:none\}\}/.test(muc) && /prefers-reduced-motion: reduce/.test(doc('src/khung/hieu_ung.js')), 'người bật giảm chuyển động: thanh nhảy thẳng, số hiện ngay');
kiem(/\.chon2\.co-tt button\.on\{background:none/.test(muc), 'Của tôi/Tôi giao: nền tab chọn do thanh trượt mang (chỉ khi thanh đã gắn)');

console.log('Đóng gói');
const app = doc('app.js');
kiem(app.includes(doc('src/khung/hieu_ung.js')) && app.indexOf('const HIEU_UNG=') < app.indexOf('const NV=BVNV;'), 'app.js có vi tương tác, ghép trước giao diện khung');
kiem(/touchstart/.test(doc('src/khung/hieu_ung.js')), 'iPhone: có nghe touchstart để :active (lún khi bấm) chạy');
kiem(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(doc('src/khung/hieu_ung.js')), 'không emoji trong mã giao diện');
ket('hieu_ung');

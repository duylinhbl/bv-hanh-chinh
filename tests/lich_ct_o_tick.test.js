// 2.5.1: Lịch công tác, Thành phần tham dự chọn khoa/phòng bằng ô tick (anh Linh 14/12:
// "cho ô checkbox Thảo sẽ tự click dễ hơn là phải nhớ tên từng khoa để gõ").
const fs = require('fs'); const d = __dirname + '/../';
const gd = fs.readFileSync(d + 'src/lich_ct/giao_dien.js', 'utf8'), css = fs.readFileSync(d + 'style.css', 'utf8');
let dat = 0, loi = 0;
const kiem = (ok, ten) => { ok ? (dat++, console.log('  ✓ ' + ten)) : (loi++, console.log('  ✗ ' + ten)); };
kiem(!/id="timk"|Gõ tên khoa\/phòng/.test(gd), 'bỏ ô gõ tên khoa/phòng');
kiem(/class="ds-tick">\$\{ks\.map\(k =>/.test(gd) && /data-k="\$\{k\.id\}" \$\{kh\.has\(k\.id\) \? 'checked'/.test(gd), 'mọi khoa/phòng hiện thành ô tick, khoa đã chọn tick sẵn (sửa lịch, nhập nhanh)');
const iTv = gd.indexOf('id="rt"'), iK = gd.indexOf('class="ds-tick"'), iN = gd.indexOf('Từng người:');
kiem(iTv > 0 && iTv < iK && iK < iN, 'thứ tự: Toàn viện ở đầu, rồi khoa/phòng, rồi từng người');
kiem(/\$\('#rt'\)\.onchange = \(\) => \{ \$\('#kwrap'\)\.hidden = \$\('#rt'\)\.checked/.test(gd) && /id="kwrap"\$\{e && e\.toan_vien \? ' hidden'/.test(gd), 'tick Toàn viện: ẩn danh sách khoa, tránh chọn trùng');
kiem(/NV\.datKhoa\(kh, c\.dataset\.k, c\.checked\)/.test(gd) && /NV\.nguoiNhanKhoa\(LD, ks, kh\)/.test(gd), 'logic tick nằm ở lớp nghiệp vụ');
kiem(/label\.o-tick\{[^}]*min-height:44px/.test(css), 'ô tick cao tối thiểu 44px');
kiem(/\.ds-tick\{display:grid;grid-template-columns:1fr 1fr/.test(css), 'danh sách gọn: 2 cột trên điện thoại');
kiem(/toan_vien: \$\('#rt'\)\.checked/.test(gd), 'vẫn gửi cờ toàn viện từ ô tick');
console.log(`lich_ct_o_tick: ${dat} đạt, ${loi} lỗi`); process.exit(loi ? 1 : 0);

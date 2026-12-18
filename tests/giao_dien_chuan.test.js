// Kiểm thử các quy tắc giao diện đã áp theo Web Interface Guidelines (Vercel).
// Mục đích: sau này ai sửa làm mất một quy tắc thì bài này đỏ ngay, không phải phát hiện bằng mắt.
const { kiem, ket } = require('./lib');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const doc = f => fs.readFileSync(path.join(root, f), 'utf8');

const html = doc('index.html'), css = doc('style.css'), app = doc('app.js');

// ---- Không chặn phóng to, cỡ chữ ô nhập ≥16px (iPhone tự phóng khi nhỏ hơn) ----
kiem(/viewport-fit=cover/.test(html) && !/user-scalable=no|maximum-scale/.test(html),
  'không chặn người dùng phóng to trang');
kiem(/body\{[^}]*font:16px/.test(css), 'cỡ chữ nền 16px, ô nhập kế thừa nên iPhone không tự phóng');
kiem(/input,select,textarea\{[^}]*font:inherit/.test(css), 'ô nhập kế thừa cỡ chữ, không đặt nhỏ hơn');

// ---- Vùng chạm ----
kiem(/input,select,textarea\{[^}]*min-height:48px/.test(css), 'ô nhập cao tối thiểu 48px');
kiem(/\.chip\.them,\.mut a,a\.nho\{[^}]*min-height:44px/.test(css), 'liên kết nhỏ lẫn trong chữ vẫn đủ 44px để chạm');

// ---- Focus thấy được bằng bàn phím ----
kiem(/:focus-visible\{outline:/.test(css), 'có viền focus rõ khi đi bằng bàn phím');
kiem(/\.boqua\{/.test(css) && /class="boqua" href="#nd"/.test(html), 'có liên kết "Bỏ qua, tới nội dung"');

// ---- Nút đang xử lý: GIỮ nhãn, thêm vòng xoay ----
kiem(/function ban\(b,on=true\)/.test(app), 'có hàm ban() dùng chung cho trạng thái đang xử lý');
kiem(/\[aria-busy="true"\]\{pointer-events:none/.test(css), 'nút đang xử lý thì chặn bấm tiếp');
kiem(/button\[aria-busy="true"\]::after/.test(css), 'nút đang xử lý có vòng xoay');
const doiNhan = /\.textContent\s*=\s*'Đang /.test(app) || /\.textContent\s*=\s*'Đang /.test(doc('kh.js'))
             || /\.textContent\s*=\s*["']Đang /.test(doc('tracuu.js'));
kiem(!doiNhan, 'không còn nút nào đổi nhãn thành "Đang…" khi chạy (mất chỗ bám của người dùng)');

// ---- Chuyển động ----
kiem(/@media \(prefers-reduced-motion:reduce\)/.test(css), 'tôn trọng người tắt hiệu ứng chuyển động');
kiem(!/transition:\s*all/.test(css), 'không dùng transition:all');

// ---- Màu nền và chế độ sáng/tối ----
kiem(/color-scheme:light dark/.test(css), 'khai báo color-scheme để ô nhập và thanh cuộn theo đúng chế độ');
kiem(/name="color-scheme"/.test(html), 'có thẻ meta color-scheme');
kiem(/theme-color" content="#20292D" media="\(prefers-color-scheme: dark\)"/.test(html),
  'màu thanh trạng thái có bản cho nền tối');
kiem(/select,select option\{background-color/.test(css), 'select đặt rõ nền và màu chữ (Windows hay lỗi trắng trên trắng)');

// ---- Số liệu thẳng cột ----
kiem(/font-variant-numeric:tabular-nums/.test(css), 'số dùng chữ số đều để xếp cột thẳng hàng');

// ---- Nút Back của điện thoại ----
kiem(/function doiTab\([^)]*\)\{[\s\S]{0,120}ghiBuoc\(\)/.test(app) && /function ghiBuoc\(\)\{[\s\S]{0,140}history\.pushState\(\{n\}/.test(app), 'đổi tab có ghi vào lịch sử trình duyệt (v224: mỗi bước một số n)');
kiem(/addEventListener\('popstate'/.test(app), 'bấm Back quay lại tab trước thay vì thoát app');

// ---- Biểu mẫu ----
kiem(/<label for="sdt">/.test(app) && /<label for="mk">/.test(app), 'nhãn gắn với ô nhập, bấm nhãn là con trỏ nhảy vào ô');
kiem(/autocomplete="username"/.test(app) && /autocomplete="current-password"/.test(app), 'khai báo autocomplete cho trình quản lý mật khẩu');
kiem(/inputmode="tel"/.test(app), 'ô số điện thoại mở bàn phím số');
kiem(/\$\('#mk'\)\.onkeydown=e=>\{if\(e\.key==='Enter'\)/.test(app), 'Enter ở ô mật khẩu là đăng nhập luôn');
kiem(/id="loi" role="alert"/.test(app), 'báo lỗi đăng nhập có role=alert để trình đọc màn hình đọc lên');

// ---- Thông báo bất đồng bộ ----
kiem(/id="toast" role="status"/.test(html), 'toast có role=status (aria-live)');

// ---- Nút chỉ có biểu tượng phải có nhãn ----
kiem(!fs.existsSync(path.join(root, 'tc.js')), 'v220: bỏ tc.js (từ điển dữ liệu, chưa từng gắn vào menu)');

// ---- Thẻ bấm được phải dùng được bằng bàn phím ----
kiem(/function nutHoa\(goc\)/.test(app) && /setAttribute\('role','button'\)/.test(app),
  'thẻ <div> bấm được tự được gắn role=button và tabindex');
kiem(/if\(e\.key!=='Enter'&&e\.key!==' '\)return;/.test(app), 'Enter và Space bấm được thẻ như chuột');

// ---- Cảm ứng và chữ ----
kiem(/touch-action:manipulation/.test(css), 'touch-action:manipulation để bỏ độ trễ 300ms khi chạm');
kiem(/text-wrap:balance/.test(css), 'tiêu đề cân dòng');

// ---- Ảnh ----
kiem(!/<img(?![^>]*alt=)[^>]*>/.test(app) && !/<img(?![^>]*alt=)[^>]*>/.test(doc('kh.js')), 'mọi thẻ ảnh đều có alt');
kiem(/loading="lazy"/.test(app), 'ảnh đính kèm tải trễ');
kiem(/class="lg" src="logo.png" alt="" width="36" height="36"/.test(app), 'logo khai báo kích thước, không gây nhảy bố cục');

// ---- Màu thương hiệu và tương phản (tính thẳng từ biến trong style.css) ----
const bien = kh => {
  const m = css.match(new RegExp('--' + kh + ':\\s*(#[0-9a-fA-F]{3,8})'));
  return m ? m[1] : null;
};
const bienToi = kh => {
  const khoi = css.slice(css.indexOf('@media (prefers-color-scheme:dark)'));
  const m = khoi.match(new RegExp('--' + kh + ':\\s*(#[0-9a-fA-F]{3,8})'));
  return m ? m[1] : null;
};
const sang = h => {
  h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join('');
  const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const tuongPhan = (a, b) => { const [x, y] = [sang(a), sang(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) };

// --- Bộ quy tắc anh Linh chốt 07/12/2026 (Drive: Thiết kế ấn phẩm/00_QUY_TAC_THIET_KE.md) ---
kiem(bien('bg') === '#fff', 'nền SÁNG phải TRẮNG');
// 2.7.5: logo mới VRG Rubber Dầu Tiếng, cùng bộ màu app XN 0.4.1
kiem(bien('logo') === '#329140' && bien('pri') === '#2A7936' && bien('pri2') === '#1F5B28',
  'xanh theo logo mới #329140, nút và tiêu đề dùng bản đậm hơn');
kiem(tuongPhan('#2A7936', '#FFFFFF') >= 4.5 && tuongPhan('#1F5B28', '#FFFFFF') >= 7,
  'chữ trắng trên nút đọc rõ (≥4,5:1), tiêu đề xanh đậm trên nền trắng ≥7:1');
kiem(/theme-color" content="#2A7936"/.test(doc('index.html')) && JSON.parse(doc('manifest.json')).theme_color === '#2A7936',
  'thanh trình duyệt và biểu tượng cài đặt cùng màu nút');
kiem(!/(#|%23)(00923F|007A35|006A2E)/i.test(css), 'không còn màu xanh của logo cũ trong style.css, kể cả trong hình vẽ nhúng');
kiem(bien('xanhnon') === '#7CC242' && bien('than') === '#263238' && bien('line') === '#D5DBD7',
  'đủ xanh lá non, than, xám của bộ quy tắc');
kiem(bien('gold') === '#7CC242' && !/#F2B544|#f2b544/.test(css),
  'KHÔNG còn vàng hổ phách — vàng + xanh rêu là bộ bị chê giống BIDV');
// Quy tắc cấm đỏ CHÓI, không cấm đỏ. Quá hạn là tín hiệu báo động nên vẫn phải là đỏ,
// nhưng là đỏ gạch trầm; tô xám thì anh Linh bảo hiền quá, mất tác dụng.
kiem(bien('red') === '#9A3324' && !/#b91c1c|#B91C1C|#B3261E|#ff9d92|#FF9D92/.test(css),
  'việc quá hạn dùng đỏ gạch trầm, không dùng đỏ chói');
kiem(!/#0B4A36|#0b4a36|#0B6B4B|#0b6b4b/.test(css), 'KHÔNG còn xanh rêu của bảng màu cũ');
// Quy tắc cũ cấm đặt logo trong vòng tròn (phong thủy). Ngày 07/12 anh Linh yêu cầu
// NGƯỢC LẠI cho thanh đầu trang, theo mẫu banner mới. Màn đăng nhập vẫn giữ quy tắc cũ.
{ const m = /\.login \.lg\{([^}]*)\}/.exec(css);
  kiem(!!m && !/border-radius/.test(m[1]),
    'logo ở màn đăng nhập vẫn không nằm trong vòng tròn'); }
kiem(/background:var\(--ruy-bang\) right top\/300px 96px no-repeat,\s*\n\s*var\(--chan-song\) left bottom\/100% 24px no-repeat,var\(--hd-nen\)/.test(css),
  'banner theo thiệp mời: nền trắng, ruy-băng neo mép phải, dải sóng ở chân chạy hết bề ngang');
{ const m = /--ruy-bang:url\('[^']*'\)/.exec(css);
  kiem(!!m && /viewBox="0 0 300 96"/.test(m[0])
    && /fill="%23C9D2CC"/.test(m[0]) && /fill="%237CC242"/.test(m[0]) && /fill="%23329140"/.test(m[0]),
    'mảng góc: dải bạc chéo ở dưới, nêm xanh lá non, nêm xanh logo ôm sát góc — như thiệp mời'); }
{ const m = /--ruy-bang:url\('[^']*'\)/.exec(css);
  kiem(!!m && /C282,30 244,3 196,0/.test(m[0]) && /C286,21 256,2 218,0/.test(m[0]),
    'rìa mảng góc đo từ ảnh thiệp: men mép trên ở trái rồi dốc dần sang phải (y≈x^1.5), không phải đoán bằng mắt'); }
{ const m = /--chan-song:url\('[^']*'\)/.exec(css);
  kiem(!!m && /viewBox="0 0 120 24"/.test(m[0]) && /fill="%231F5B28"/.test(m[0]),
    'dải sóng ở chân cao cố định 24px, ba sắc xanh, lớp đậm nằm trước'); }
kiem(/--ruy-bang\) right top\/300px/.test(css),
  'mảng góc rộng cố định 300px neo mép phải — kéo giãn theo bề ngang là bẹt ngay');
kiem(/ nav\{top:96px/.test(css),
  'màn máy tính: cột điều hướng bắt đầu dưới banner, không khoét một mảng trắng vào góc banner');
kiem(/header \.lg\{width:44px;height:44px;flex:none;object-fit:contain\}/.test(css),
  'logo để bên trái, không khung tròn — như trên thiệp mời');
kiem(/header \.hdr-top>small\{[^}]*color:#fff/.test(css),
  'nhãn phiên bản nằm trong mảng xanh ôm góc nên phải là chữ trắng');
kiem(/min-height:96px/.test(css), 'banner 96px: ruy-băng ở trên, dải sóng ở chân, chữ ở giữa nền trắng');
kiem(!/header::after/.test(css) && !/header::before/.test(css),
  'banner là một khối duy nhất: không còn lớp sóng riêng tô màu phẳng gây lộ bậc');
// v132 — anh Linh: "1 màu xám tẻ nhạt lắm trời". Đưa màu vào các mốc chính.
kiem(/\.muc>b::after\{[^}]*background:var\(--xanhnon\)/.test(css),
  'tiêu đề mục có thanh xanh lá non bên dưới');
kiem(/\.muc>b\{[^}]*color:var\(--pri2\)/.test(css), 'tiêu đề mục là chữ xanh đậm');
kiem(/\.kpi div::before\{[^}]*background:var\(--o-mau/.test(css),
  'mỗi ô của dải ba số có thanh màu riêng');
// Xám là màu lùi: pha vào mảng thì đục. Mảng để trắng, màu dồn vào thanh và con số.
kiem(/\.kpi div\{[^}]*background:var\(--card\)/.test(css) && !/--o-nen/.test(css),
  'ba ô số không pha nền màu, mặt để trắng');
kiem(/\.chon2\{[^}]*background:var\(--card\)/.test(css),
  'hai mục chọn không nằm trên khối nền xám');
kiem(/\.ds-trong::before\{content:"✓"/.test(css),
  'khung rỗng có dấu tích xanh, không phải một hộp xám trống');
kiem(/\.chon2 button\.on\{background:linear-gradient\(160deg,var\(--logo\),var\(--pri\)\)/.test(css)
  && /\.chon2 button\.on\{[^}]*color:var\(--pri-tx\)/.test(css),
  'mục đang xem tô xanh đặc, chữ trắng');
kiem(/\.tb thead th\{[^}]*background:var\(--soft\)/.test(css),
  'đầu bảng tô nền xanh nhạt');
// Một họ cung ĐỒNG TÂM: không bao giờ cắt nhau nên không có vệt gãy.
// Các lớp LỒNG NHAU cùng toả từ góc trên bên phải: vừa có góc, vừa có gợn sóng ngang,
// mà không đường nào cắt đường nào (lớp trong luôn nằm gọn trong lớp ngoài).
// Dải lượn đặc, phân tầng rõ (theo ảnh mẫu anh Linh gửi 07/12), neo ở nửa dưới banner.
// Thanh đầu trang là thanh đầu trang, KHÔNG phải banner quảng cáo: gọn, im lặng,
// để nội dung nổi lên. Dải xanh ở chân chỉ là một đường viền mảnh.
// Nút nổi khối: chuyển sắc + vạch sáng mép trên + bóng xanh dưới.
kiem(/^button\{[\s\S]*?background:linear-gradient\(180deg,var\(--logo\) 0%,var\(--pri\) 55%,var\(--pri2\) 100%\)/m.test(css),
  'nút chuyển sắc giữa ba sắc xanh, không phải mảng màu phẳng');
kiem(/inset 0 1px 0 rgba\(255,255,255,\.28\)/.test(css), 'nút có vạch sáng mảnh ở mép trên');
// 2.2.0: lún rõ hơn (thu 4%) để có phản hồi khi bấm.
kiem(/button:active\{transform:scale\(\.96\)/.test(css)
  && /button:active\{[^}]*inset 0 2px 4px/.test(css),
  'nhấn thì nút lún xuống và bóng thu vào trong');
kiem(/\.sec\{[^}]*border:1\.5px solid var\(--pri\)/.test(css), 'nút phụ có viền xanh rõ');
kiem(!/\bbutton\s*\n\s*\.sec\{/.test(css),
  'bộ chọn .sec không bị vỡ thành bộ chọn con — vỡ là nút phụ biến thành nút chính');
// Quay về bản v136 anh Linh đã khen: nền xanh chuyển sắc, mảng cung ở góc, chân lượn sóng.
kiem(/--hd-nen:#fff/.test(css) && /--hd-nen:#263238/.test(css) && /--hd-tx:#1F5B28/.test(css) && /--hd-tx:#ECEFF1/.test(css),
  'nền và chữ banner có biến riêng cho hai chế độ sáng/tối — nền trắng không được cứng trong CSS');
kiem(!/--cung/.test(css),
  'đã bỏ mảng cung góc trên bên phải (anh Linh yêu cầu 07/12) — banner chỉ còn nền xanh và sóng');
kiem(/max-width:1200px/.test(css), 'màn máy tính ghìm bề ngang để khoảng trống thành lề có chủ ý');
{ const h = /\nheader\{[\s\S]*?\nmain\{/.exec(css);
  kiem(!!h && !/circle cx=/.test(h[0]),
    'banner không dùng vòng đồng tâm — anh Linh chê sến'); }
kiem(/\.hero>b\{/.test(css) && /class="hero"/.test(doc('src/viec/giao_dien.js')),
  'lời chào nằm trong phần nội dung, đủ bề ngang nên không bị ngắt hai dòng');
kiem(/chao\(''\);/.test(app), 'đổi màn thì xoá lời chào để màn khác không dính');
kiem(!/00B8A9|1DE9B6|26A69A|008080|20B2AA/i.test(css),
  'không có xanh ngọc ở banner — sếp đã bác');
// Bộ biểu tượng một nét thay cho emoji (v178). Emoji do hệ điều hành vẽ, không ăn
// theo màu thương hiệu — dấu ➕ ra màu tím trên Windows.
kiem(/i\.ic\{[^}]*background:currentColor/.test(css) && /i\.ic\{[^}]*mask:var\(--d\)/.test(css),
  'biểu tượng là mặt nạ SVG trên nền currentColor nên luôn mang đúng màu chữ của nút');
kiem((css.match(/i\.ic\[data-i=/g) || []).length >= 30, 'có đủ bộ biểu tượng một nét');
{ const fs = require('fs');
  const nguon = ['app.js','lich.js','ct.js','kh.js','nd.js','tracuu.js','vpp.js']
    .filter(f => fs.existsSync(__dirname + '/../' + f))
    .map(f => fs.readFileSync(__dirname + '/../' + f, 'utf8')).join('');
  const con = nguon.match(/[\u{1F000}-\u{1FAFF}\u{2700}-\u{2712}\u{2716}-\u{27BF}\u{2B00}-\u{2BFF}\u{26A0}\u{26D4}]/gu) || [];
  kiem(con.length === 0, 'không còn emoji nào làm biểu tượng trong mã nguồn — chỉ giữ ✓ ✕ ─ → là ký tự chữ đơn sắc (còn lại: ' + con.slice(0,6).join(' ') + ')'); }
kiem(!/--song-banner/.test(css),
  'không còn họ sóng quét ngang chồng lên cung — chính chỗ hai họ gặp nhau là vệt gãy');
kiem(!/header\{[^}]*overflow:hidden/.test(css),
  'banner KHÔNG đặt overflow:hidden — đặt vào là cắt mất dải sóng ở chân');
kiem(/header \.ten\{[^}]*color:var\(--hd-tx\)/.test(css), 'chữ banner theo biến --hd-tx: xanh đậm trên nền trắng, trắng ở chế độ tối');
kiem(/--song-login:url/.test(css) && /%237CC242/.test(css) && /%23329140/.test(css),
  'màn đăng nhập có dải sóng ba lớp xanh');
kiem(/font:16px\/1\.5 Roboto,/.test(css) && /family=Roboto/.test(html),
  'một họ chữ Roboto cho tất cả (bộ quy tắc 07/12)');
kiem(!/--blue:|#7c3aed/.test(css), 'bỏ xanh dương và tím, chỉ còn thang màu của thương hiệu');
kiem(!/background:linear-gradient\(90deg,rgba\(192,54,44/.test(css), 'bỏ gradient trang trí trên thẻ quá hạn');
kiem(!/text-transform:uppercase/.test(css), 'không viết hoa toàn bộ cho nhãn');

const cap = [
  ['chữ trên nút xanh (nền sáng)', bien('pri-tx'), bien('pri')],
  ['chữ trên nút xanh (nền tối)', bienToi('pri-tx'), bienToi('pri')],
  ['chữ thường (nền sáng)', bien('tx'), bien('bg')],
  ['chữ thường (nền tối)', bienToi('tx'), bienToi('bg')],
  ['chữ mờ (nền sáng)', bien('mut'), bien('bg')],
  ['chữ mờ (nền tối)', bienToi('mut'), bienToi('bg')],
];
cap.forEach(([ten, a, b]) => {
  const v = a && b ? tuongPhan(a, b) : 0;
  kiem(v >= 4.5, `tương phản ${ten} đạt 4.5:1 (được ${v.toFixed(2)})`);
});

// ---- Bảng không bị vỡ bố cục ----
// .tb-than là lớp cho DIV danh sách thẻ (app.js), KHÔNG phải cho <tbody>:
// gắn nhầm thì tbody thành flex column, header một đằng thân bảng một nẻo.
const moiJs = ['app.js','kh.js','tracuu.js','lich.js','ct.js']
  .filter(f => fs.existsSync(path.join(root, f))).map(doc);
kiem(!moiJs.some(s => /<tbody[^>]*class="[^"]*tb-than/.test(s)),
  'không gắn .tb-than lên <tbody> (biến thân bảng thành flex, vỡ cột)');
kiem(/table\.tb-icd\{table-layout:fixed\}/.test(css),
  'bảng mã ICD-10 cố định bề rộng cột, không để cột nút nuốt chỗ của Chỉ định');
kiem(/\.chi-doc\{position:absolute/.test(css),
  'có lớp nhãn chỉ dành cho trình đọc màn hình');


// ---- Thoáng hơn (v126) ----
kiem(/nav\.gon button>span:not\(\.l\)/.test(css), 'quá 7 nút thì thanh điều hướng bỏ nhãn chữ');
kiem(/const navCls=soNut>7/.test(app), 'đếm số nút để quyết định bỏ chữ');
kiem(!/Đang hiện tối đa/.test(app), 'bỏ câu chú thích dài về số việc đang hiện');

// ---- Trộn hướng A và C (v127): nền xanh logo, danh sách hàng, dải 3 số mảnh ----
kiem(/--bg:#11181B/.test(css) && /--card:#263238/.test(css),
  'nền tối dựng trên màu than, nền sẫm hơn mặt thẻ để mảng nổi lên');
kiem(/\.kpi\{[^}]*grid-template-columns:repeat\(3,1fr\)/.test(css), 'dải 3 con số chia đều 3 cột');
kiem(/\.kpi b\{[^}]*font-size:2[5-8]px/.test(css) && /\.kpi\{[^}]*grid-template-columns:repeat\(3,1fr\)/.test(css),
  'dải ba số vẫn là một dải mảnh, không thành ba khối to');
kiem(/\.kpi\{[^}]*border-radius/.test(css) && /\.kpi div\{[^}]*border-left:1px solid/.test(css),
  'dải 3 số là MỘT khối ngăn bằng đường kẻ, không phải 3 thẻ rời');
kiem(/\.hero\{[^}]*background:none/.test(css), 'lời chào để trần cho thoáng, không bọc thẻ');
kiem(/\.ds \.vr\{[^}]*grid-template-columns:4px 1fr auto/.test(css),
  'một việc là một hàng: rãnh trạng thái · nội dung · hạn');
kiem(/\.ds \.vr\.qua>i\{background:var\(--red\)\}/.test(css), 'việc quá hạn có rãnh đỏ');
kiem(/\.muc\{display:flex/.test(css), 'mỗi mục có tiêu đề riêng, số việc nằm bên phải');
kiem(!/class="tag red">Gấp/.test(app) && !/class="tag red">Quá hạn/.test(app),
  'hàng việc không còn dãy nhãn chen nhau, gộp vào một dòng phụ');

// ---- Giao việc ra khỏi thanh điều hướng (v128) ----
kiem(!/data-t="giao"/.test(app), 'thanh điều hướng không còn nút Giao riêng');
kiem(/const soNut=5\+\(TRA_CUU/.test(app), 'đếm lại số nút sau khi bỏ nút Giao');
kiem(/\['toi', 'Việc được giao'\], \['giao', 'Việc đã giao'\]/.test(doc('src/viec/giao_dien.js')) && /data-xem="\$\{k\}"/.test(doc('src/viec/giao_dien.js')),
  'màn Việc có hai mục chọn Việc được giao · Việc đã giao');
kiem(/\.chon2\{display:grid/.test(css), 'hai mục chọn nằm chung một khối');
kiem(/role="tablist"/.test(doc('src/viec/giao_dien.js')) && /aria-selected=/.test(doc('src/viec/giao_dien.js')),
  'hai mục chọn khai báo đúng cho trình đọc màn hình');
kiem(/tab==='giao'\?'toi':tab/.test(app), 'đang xem việc mình giao thì nút Việc vẫn sáng');
kiem(/tab==='giao'&&!NV\.laLanhDao\(me\)/.test(app),
  'nhân viên vào thẳng #giao thì bị đẩy về màn Việc');
kiem(/\$\$\('\.card\[data-id\],\.vr\[data-id\]'\)/.test(doc('src/viec/giao_dien.js')),
  'bấm một hàng việc thì mở chi tiết');

// ---- Cảnh báo quy tắc trực: POPUP, không phải dòng chữ đỏ (v197) ----
// Anh Linh 08/12: "cảnh báo các cặp đôi ko trực với nhau thì hiện popup ra luôn
// chứ ko ghi 1 dòng chữ đỏ, chả ai xem cả".
const lich = doc('lich.js'), lichSrc = doc('src/lich_truc/giao_dien.js');
kiem(/function hop\(tieu,dong,nut\)/.test(app), 'có hàm hop() dựng hộp thoại chặn dùng chung');
kiem(/BVAPP=\{[^}]*\bhop\b/.test(app), 'hàm hop() xuất qua BVAPP cho các mô-đun dùng');
kiem(/role="alertdialog"/.test(app) && /aria-modal="true"/.test(app),
  'hộp thoại khai báo đúng cho trình đọc màn hình');
kiem(/e\.key==='Escape'/.test(app), 'bấm Escape đóng được hộp thoại');
kiem(/\.hopnen\{position:fixed/.test(css), 'hộp thoại nằm giữa màn, che nền');
kiem(/@media \(prefers-reduced-motion:reduce\)\{\.hopnen\{animation:none\}\}/.test(css),
  'tôn trọng chế độ giảm chuyển động');
kiem(/const baoNgay = async \(n, cu\) =>/.test(lichSrc) && /await hop\(`Sai quy tắc trực/.test(lichSrc),
  'chọn sai là popup hiện ngay tại ngày đó');
kiem(!/class="cb" style="color:var\(--red\)/.test(lich),
  'đã bỏ dòng chữ đỏ dưới thẻ ngày');
kiem(!/confirm\(`Còn \$\{co\} ngày có cảnh báo/.test(lich) && /await hop\(`Còn \$\{xau\.length\} ngày sai quy tắc/.test(lichSrc),
  'công bố lịch cũng cảnh báo bằng popup, liệt kê từng ngày sai');
kiem(/\.ngay\.coloi\{border-color:var\(--red\)/.test(css) && /\.loisl:empty\{display:none\}/.test(css),
  'thẻ ngày còn sai chỉ có viền đỏ và số lỗi, không viết thành câu');

// ---- Việc nhân viên tự giao: không có đường nào xem được (v197) ----
// Anh Linh 08/12: "nhân viên tự giao ổng đâu có coi đc".
kiem(!/hienTuGiao|tgtoggle|Hiện ra<\/a>/.test(app),
  'bỏ hẳn nút bật xem việc nhân viên tự giao');
kiem(/export const locTuGiao = \(d, toiId\) => \(d \|\| \[\]\)\.filter/.test(doc('src/viec/nghiep_vu.js')) && /locTuGiao\(d\.viec, me\.id\)/.test(doc('src/viec/nghiep_vu.js')),
  'màn Giao luôn lọc việc tự giao của người khác, không có cờ bật tắt');

// ---- Văn phong: app nói với người dùng, không phải Claude nói với anh Linh (v199) ----
// Anh Linh 08/12: "coi lại văn phong câu từ sao cho giống phần mềm người làm,
// chú thích nhiều quá là ra cái máy ko ah".
const boComment = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
const MOD = ['app.js','viec.js','thongbao.js','kh.js','lich.js','ct.js','nd.js','tracuu.js','vpp.js'];
const xung = MOD.filter(f => /\b(bồ|tui)\b/i.test(boComment(doc(f))));
kiem(xung.length === 0, 'không xưng "bồ"/"tui" trong chữ hiện ra cho người dùng' +
  (xung.length ? ' — còn ở ' + xung.join(', ') : ''));
kiem(!/Đã đọc, đã hiểu/.test(app), 'nút xác nhận thông báo chỉ ghi "Đã đọc"');
kiem(/>Hạn hoàn thành<\/label>/.test(doc('src/viec/giao_dien.js')) && !/app sẽ nhắc trước 3 ngày/.test(app + doc('src/viec/giao_dien.js')),
  'ô Hạn không kèm chú thích mô tả cách app nhắc');
kiem(!/\(quyết định các bước phải làm/.test(app), 'ô Loại việc không kèm chú thích');
kiem(!/Người kia đồng ý xong/.test(doc('lich.js')), 'màn đổi trực không mô tả luồng, cứ bấm là biết');
kiem(!/app sẽ nhắn cho từng người/.test(doc('ct.js')), 'ô Thành phần không kèm chú thích');
kiem(!/ai đăng nhập cũng xem được/.test(doc('ct.js')), 'ô Toàn viện không kèm chú thích');

// ---- Biểu tượng app trên điện thoại (v201) ----
// Android chỉ hiện một ô vuông xanh: icon.svg trỏ ra logo.png bằng href ngoài, mà SVG
// dùng làm ảnh (favicon / icon manifest) bị chặn tải tài nguyên ngoài nên logo không
// bao giờ vẽ ra. iPhone không dính vì nó lấy apple-touch-icon là tệp PNG.
const svgIcon = doc('icon.svg'), mani = JSON.parse(doc('manifest.json'));
kiem(!/href="(?!data:)[^"]*\.(png|jpe?g|svg)"/.test(svgIcon),
  'icon.svg không tham chiếu tệp ngoài (SVG làm ảnh thì không tải được)');
kiem(/href="data:image\/png;base64,/.test(svgIcon), 'icon.svg nhúng sẵn logo');
kiem(mani.icons.some(i => i.purpose === 'maskable'),
  'manifest có icon maskable để Android cắt tròn không mất logo');
kiem(mani.icons.every(i => i.type === 'image/png'),
  'manifest chỉ khai icon PNG — Chrome trên Android chọn SVG là hỏng');
kiem(mani.icons.filter(i => i.type === 'image/png')
       .every(i => /icon(-maskable)?-(192|512)\.png/.test(i.src)),
  'mọi icon PNG khai trong manifest đều có thật trong repo');
['icon-maskable-192.png','icon-maskable-512.png'].forEach(f =>
  kiem(fs.existsSync(path.join(root, f)) && doc('sw.js').includes(f),
    `${f} có thật và nằm trong danh sách cache của service worker`));

// ---- 2.2.1: 5 điểm yếu sau khi thử app bằng 3 vai người dùng ----
const kg = doc('src/khung/giao_dien.js'), vg = doc('src/viec/giao_dien.js'), c221 = css.slice(css.indexOf('2.2.1'));
kiem(/class="gioi-thieu"[^<]*Giao và theo dõi việc/.test(kg) && /class="mut quen"[^<]*Quên mật khẩu/.test(kg), '2.2.1 (1): màn đăng nhập nói app làm gì, chỉ chỗ khi quên mật khẩu');
kiem(!/<button data-t="tk"/.test(kg) && /id="hdtoi" data-t="tk" role="button" tabindex="0"/.test(kg), '2.2.1 (2): "Tôi" lên đầu trang (bấm tên), thanh dưới bớt 1 nút');
kiem(c221.length > 10 && /@media ?\(max-width:560px\) ?\{[^@]*\.tb-nam thead\{display:none/.test(c221), '2.2.1 (3): bảng việc trong năm thành dòng xếp chồng trên điện thoại');
kiem(/veHan\(NV\.moTaHan\(v\)\)/.test(vg) && /\.tag\.han-qua\{/.test(c221), '2.2.1 (4): chi tiết việc ghi hạn đủ năm, tô đỏ khi quá hạn');
kiem(/@media ?\(max-width:860px\) ?\{[^@]*min-height:44px/.test(c221) && /Chọn khoa\/phòng…/.test(vg) && !/Thêm người phối hợp: chọn khoa/.test(vg), '2.2.1 (5): nút trên điện thoại ≥44px, ô chọn phối hợp không bị cắt chữ');

ket('giao_dien_chuan');

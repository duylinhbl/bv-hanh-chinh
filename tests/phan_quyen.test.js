// Kiểm thử màn Người dùng & phân quyền.
// Mục đích của màn này là để bệnh viện tự phân quyền, không phải gõ SQL nhờ người ngoài —
// nên các bài dưới đây canh đúng hai thứ: ai được vào, và không ai tự khoá mình ra ngoài.
const fs = require('fs'), path = require('path');
const { kiem, ket } = require('./lib');
const G = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const js  = G('nd.js');
const app = G('app.js');
const idx = G('index.html');
const sw  = G('sw.js');
const css = G('style.css');
const fn  = G('supabase/functions/quan-tri-nd/index.ts');

console.log('Người dùng & phân quyền');

// ---------- ai được vào ----------
kiem(/if\(!toi\(\)\.la_quan_tri\)return/.test(js), 'không phải quản trị thì không vào được màn');
kiem(/me\.la_quan_tri\?'<button class="sec full" id="ndql"/.test(app),
  'nút chỉ hiện với quản trị');
kiem(/la_quan_tri \|\| !toi\.hoat_dong\) return tra\(\{ loi: 'Chỉ quản trị/.test(fn),
  'máy chủ tự kiểm người gọi là quản trị, không tin giao diện');
kiem(/const jwt = \(req\.headers\.get\('Authorization'\)/.test(fn),
  'máy chủ xác định người gọi bằng phiên đăng nhập thật');

// ---------- không tự khoá mình ra ngoài ----------
kiem(/khoa && ng\.id === toi\.id\) return tra/.test(fn), 'không khoá được tài khoản của chính mình');
kiem(/quản trị đang hoạt động/.test(js), 'có câu báo tiếng Việt khi chạm chốt quản trị cuối cùng');
kiem(/trigger chan_mat_quan_tri/.test(fn),
  'ghi rõ chốt chặn quản trị cuối cùng nằm ở CSDL, không phải ở giao diện');

// ---------- tài khoản bị khoá thì không vào được app ----------
kiem(/if\(data\.hoat_dong===false\)\{await sb\.auth\.signOut\(\)/.test(app),
  'tài khoản đã khoá thì bị đẩy ra ngay lúc đăng nhập');

// ---------- mật khẩu ----------
kiem(!/type="password"/.test(js), 'màn này không có ô nhập mật khẩu — máy chủ tự sinh');
kiem(/crypto\.getRandomValues/.test(fn), 'mật khẩu tạm sinh bằng bộ ngẫu nhiên của hệ thống');
kiem(/phai_doi_mat_khau: true/.test(fn) && /phai_doi_mat_khau: true \}\)/.test(fn),
  'người nhận bắt buộc đổi mật khẩu ở lần đăng nhập đầu');
kiem(/0\/O, 1\/l\/I/.test(fn), 'mật khẩu tạm bỏ ký tự dễ nhìn nhầm để đọc qua điện thoại');
kiem(!/mat_khau/.test(js.split('khoeMatKhau')[0].split('window.ND')[0].match(/localStorage[^\n]*/g) || ''),
  'không lưu mật khẩu tạm vào máy');

// ---------- các cờ quyền ----------
for (const c of ['la_quan_tri', 'nhap_tc', 'duoc_xep_lich', 'khong_truc'])
  kiem(new RegExp("\\['" + c + "'").test(js), 'sửa được cờ ' + c);
for (const v of ['nhan_vien', 'truong_khoa', 'tchc', 'bgd'])
  kiem(new RegExp(v + ':').test(js), 'đổi được vai trò ' + v);
kiem(/<em>\$\{g\}<\/em>/.test(js), 'mỗi cờ quyền có một dòng giải thích nó mở ra cái gì');

// ---------- dọn tài khoản mồ côi ----------
kiem(/await sv\.auth\.admin\.deleteUser\(au\.user\.id\)/.test(fn),
  'lưu hồ sơ hỏng thì xoá luôn tài khoản vừa tạo, không để tài khoản mồ côi');
kiem(/\.eq\('so_dien_thoai', sdt\)\.maybeSingle\(\)/.test(fn),
  'chặn trùng số điện thoại trước khi tạo');

// ---------- nhật ký ----------
kiem(/ghiNhatKy\('them_nguoi'/.test(fn) && /ghiNhatKy\('dat_lai_mat_khau'/.test(fn)
  && /ghiNhatKy\(khoa \? 'khoa_tai_khoan'/.test(fn),
  'mọi thao tác phân quyền đều vào nhật ký');

// ---------- nạp được tệp ----------
kiem(/<script defer src="nd\.js\?v=\d+"><\/script>/.test(idx), 'index.html nạp nd.js');
kiem(/'nd\.js'/.test(sw), 'service worker giữ nd.js trong bộ nhớ đệm');
kiem(/window\.ND=\{ve:veMan\}/.test(js), 'nd.js đăng ký window.ND');
kiem(/\.oq\{display:grid/.test(css), 'có kiểu cho ô tích quyền');
kiem(/\.luu-mk \.mk\{/.test(css), 'có kiểu cho khung mật khẩu tạm');

ket('phan_quyen');

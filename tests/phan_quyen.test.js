// Kiểm thử màn Người dùng & phân quyền.
// Mục đích của màn này là để bệnh viện tự phân quyền, không phải gõ SQL nhờ người ngoài —
// nên các bài dưới đây canh đúng hai thứ: ai được vào, và không ai tự khoá mình ra ngoài.
const fs = require('fs'), path = require('path');
const { kiem, ket } = require('./lib');
const G = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// v218: màn tách 3 lớp, nd.js là tệp tự sinh từ src/tai_khoan/ — kiểm trên mã nguồn.
const js  = ['giao_dien','nghiep_vu','du_lieu'].map(f => G('src/tai_khoan/' + f + '.js')).join('\n');
const app = G('app.js');
const idx = G('index.html');
const sw  = G('sw.js');
const css = G('style.css');
const fn  = G('supabase/functions/quan-tri-nd/index.ts');

console.log('Người dùng & phân quyền');

// ---------- ai được vào ----------
kiem(/if \(!NV\.vaoDuoc\(A\(\)\.me\)\) return toast\('Chức năng dành cho quản trị/.test(js) && /export const vaoDuoc = \(me = toi\(\)\) => coQuyen\('quan_tri', me\);/.test(js), 'không phải quản trị thì không vào được màn');
kiem(/q\.quanTri \? `<button class="sec full chi-dien-thoai" id="ndql"/.test(js) && /quanTri: q\('quan_tri'\),/.test(js),
  'nút chỉ hiện với quản trị');
kiem(/if \(!toi\?\.hoat_dong\) return tra\(\{ loi: 'Chỉ quản trị/.test(fn) && /if \(laQt !== true\) return tra/.test(fn),
  'máy chủ tự kiểm người gọi là quản trị, không tin giao diện');
kiem(/const jwt = \(req\.headers\.get\('Authorization'\)/.test(fn),
  'máy chủ xác định người gọi bằng phiên đăng nhập thật');

// ---------- không tự khoá mình ra ngoài ----------
kiem(/khoa && ng\.id === toi\.id\) return tra/.test(fn), 'không khoá được tài khoản của chính mình');
kiem(/quản trị đang hoạt động/.test(js), 'có câu báo tiếng Việt khi chạm chốt quản trị cuối cùng');
kiem(/trigger chan_mat_quan_tri/.test(fn),
  'ghi rõ chốt chặn quản trị cuối cùng nằm ở CSDL, không phải ở giao diện');

// ---------- tài khoản bị khoá thì không vào được app ----------
kiem(/if\(k\.me\.hoat_dong===false\)\{await NV\.dangXuat\(\)/.test(app)&&/c\.me\.hoat_dong!==false/.test(app),
  'tài khoản đã khoá thì bị đẩy ra ngay lúc đăng nhập');

// ---------- mật khẩu ----------
kiem(!/type="password"/.test(js), 'màn này không có ô nhập mật khẩu — máy chủ tự sinh');
kiem(/crypto\.getRandomValues/.test(fn), 'mật khẩu tạm sinh bằng bộ ngẫu nhiên của hệ thống');
kiem(/phai_doi_mat_khau: true/.test(fn) && /phai_doi_mat_khau: true \}\)/.test(fn),
  'người nhận bắt buộc đổi mật khẩu ở lần đăng nhập đầu');
kiem(/0\/O, 1\/l\/I/.test(fn), 'mật khẩu tạm bỏ ký tự dễ nhìn nhầm để đọc qua điện thoại');
kiem(!/mat_khau/.test(js.split('khoeMatKhau')[0].split('window.ND')[0].match(/localStorage[^\n]*/g) || ''),
  'không lưu mật khẩu tạm vào máy');

// ---------- chức danh và quyền (2.6.0) ----------
kiem(/chonCD\('ndcdm', n\.chuc_danh_ma\)/.test(js) && /chonCD\('ndtcd', 'nhan_vien'\)/.test(js), 'chọn chức danh khi sửa và khi thêm người');
kiem(/data-q="\$\{q\.ma\}"/.test(js) && /NV\.nguoi\(\)\.quyen\.map|NV\.nhomQuyen\(\)/.test(js), 'tick quyền theo danh mục quyền máy chủ trả về (không cố định trong mã; 2.10.0 chia nhóm theo phân hệ)');
kiem(/<em>\$\{esc\(q\.mo_ta \|\| ''\)\}/.test(js), 'mỗi quyền có một dòng giải thích nó mở ra cái gì');
kiem(/id="ndkt"/.test(js) && /khong_truc: \$\('#ndkt'\)\.checked/.test(js), 'vẫn đánh dấu được người không xếp trực');
kiem(/rpc\('luu_nguoi_dung'/.test(js) && /rpc\('luu_chuc_danh'/.test(js) && !/from\('nguoi_dung'\)\.update/.test(js), 'lưu qua hàm máy chủ (kiểm quản trị, nhật ký), không ghi thẳng bảng người dùng');
kiem(/Bỏ quyền Quản trị của chính mình\?/.test(js), 'tự bỏ quyền Quản trị của mình thì hỏi lại trước');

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
kiem(/mo\(\['nd\.js'\],\(\)=>window\.ND\.taiKhoan\(\)\)/.test(G('app.js')) && /\$\('#ndql'\)\.onclick = veNguoiDung/.test(js), 'app nạp nd.js khi mở tab Tài khoản; nút Người dùng mở màn quản trị');
kiem(/'nd\.min\.js'/.test(sw), 'service worker giữ nd.js (bản thu gọn, v211) trong bộ nhớ đệm');
kiem(/window\.ND = \{ ve: veNguoiDung, taiKhoan: veTaiKhoan, loaiViec: veLoaiViec, datQuyen,\s+sua: async \(hop, xong, id\) =>[\s\S]*chucDanh: async \(hop, xong\) =>/.test(js) && /window\.ND/.test(G('nd.js')), 'nd.js đăng ký window.ND');
kiem(/\.oq\{display:grid/.test(css), 'có kiểu cho ô tích quyền');
kiem(/\.luu-mk \.mk\{/.test(css), 'có kiểu cho khung mật khẩu tạm');

// ---- Đổi số điện thoại (v208) ----
// Số điện thoại cũng LÀ tên đăng nhập (<sđt>@bv.local). Trước đây màn phân quyền không
// đổi được, phải nhờ người gõ SQL — đúng thứ màn này sinh ra để khỏi phải nhờ.

kiem(/id="ndsdt"/.test(js) && /id="ndlusdt"/.test(js), 'màn phân quyền có ô số điện thoại và nút Đổi số');
kiem(/goi\('doi_sdt', \{ nguoi_id: n\.id, so_dien_thoai: moi \}/.test(js),
  'đổi số đi qua Edge Function, không ghi thẳng vào bảng');
kiem(/confirm\(n\.ho_ten \+ ' sẽ đăng nhập bằng số '/.test(js), 'hỏi lại trước khi đổi, nói rõ hệ quả');
kiem(/act === 'doi_sdt'/.test(fn), 'Edge Function có việc doi_sdt');
kiem(/updateUserById\(ng\.auth_id, \{ email: email\(sdt\), email_confirm: true \}\)/.test(fn),
  'đổi luôn tên đăng nhập, không chỉ sửa hồ sơ');
kiem(/Số này đã có tài khoản/.test(fn), 'chặn trùng số với người khác');
kiem(/email: email\(ng\.so_dien_thoai\)/.test(fn),
  'lưu hồ sơ hỏng thì trả tên đăng nhập về số cũ, không để hai nơi lệch nhau');
kiem(/doi_so_dien_thoai/.test(fn), 'ghi nhật ký kèm số cũ và số mới');

ket('phan_quyen');

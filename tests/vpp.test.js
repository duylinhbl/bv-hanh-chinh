// Kiểm thử phần đặt văn phòng phẩm.
// Chạy trực tiếp mã nguồn vpp.js và vpp.sql, không chép lại logic sang đây —
// chép lại thì bài kiểm thử vẫn xanh trong khi app đã hỏng.
const fs = require('fs'), path = require('path');
const { kiem, ket } = require('./lib');
const G = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const js  = G('vpp.js');
const sql = G('supabase/sql/vpp.sql');
const app = G('app.js');
const sw  = G('sw.js');
const idx = G('index.html');
const css = G('style.css');

console.log('Đặt văn phòng phẩm');

// ---------- nghiệp vụ anh Linh đã chốt ----------
kiem(!/data-them/.test(js.split('veQT()')[0].split('function veChon')[1] || '') === false,
  'màn chọn hàng của khoa có nút Thêm');
kiem(!/them[Mm]on|nut.?them.?moi|Thêm món mới|Tạo món/.test(js),
  'màn của khoa KHÔNG có đường thêm món mới vào danh mục');
kiem(/Nhắn phòng Tổ chức Hành chính/.test(js),
  'thiếu món thì chỉ dẫn nhắn phòng, không cho tự nhập');
kiem(/laTruongKhoa\(\)/.test(js) && /vgui/.test(js),
  'chỉ trưởng khoa mới thấy nút gửi đơn');

// Không có kho: không được có chữ tồn kho / nhập kho trong nghiệp vụ mới
kiem(!/ton_kho|tồn kho|nhap_kho|nhập kho/i.test(js), 'không dựng mô-đun kho trong app');
kiem(!/ton_kho/i.test(sql), 'bảng dữ liệu không có cột tồn kho');

// ---------- bảng dữ liệu ----------
for (const t of ['vpp_khoa','vpp_dvt','vpp_danh_muc','vpp_han_muc','vpp_ky',
                 'vpp_dang_ky','vpp_dang_ky_ct','vpp_bao_gia','vpp_cap_phat'])
  kiem(new RegExp('create table if not exists ' + t + '\\b').test(sql), 'có bảng ' + t);

kiem(/dvt\s+text not null references vpp_dvt\(dvt\)/.test(sql),
  'ĐVT phải tham chiếu danh sách đóng — chống bịch/Bịch, xấp/sấp/sắp');
kiem(/nhom\s+text not null check \(nhom in \('VPP','DCHC','BM'\)\)/.test(sql),
  'nhóm chỉ nhận VPP/DCHC/BM');
kiem(/ban_lai\s+boolean/.test(sql), 'có cờ ban_lai tách hàng bán lại khỏi hao phí');
kiem(/mua_chung\s+boolean/.test(sql), 'có cờ mua_chung cho hàng mua hộ toàn viện');
kiem(/unique \(ky_id, khoa_phong_id\)/.test(sql), 'mỗi khoa chỉ một đơn trong một kỳ');
kiem(/unique \(dang_ky_id, ma\)/.test(sql), 'một món chỉ vào đơn một lần');
kiem(/check \(so_luong > 0\)/.test(sql), 'số lượng phải lớn hơn 0');

// ---------- phân quyền ----------
kiem(/alter table vpp_danh_muc\s+enable row level security/.test(sql), 'danh mục bật RLS');
kiem(/create policy vpp_dang_ky_them[\s\S]{0,400}?la_tchc\(\)/.test(sql) ||
     /vpp_danh_muc.*la_tchc/.test(sql) ||
     /foreach t in array array\['vpp_khoa','vpp_dvt','vpp_danh_muc'/.test(sql),
  'chỉ TCHC ghi được vào các bảng tra cứu');
kiem(/khoa_phong_id = khoa_toi\(\)/.test(sql), 'khoa chỉ thấy đơn của khoa mình');
kiem(/trang_thai in \('nhap','tra_lai'\)/.test(sql),
  'đơn đã gửi thì khoa không sửa được nữa');
for (const t of ['vpp_dang_ky','vpp_dang_ky_ct','vpp_cap_phat'])
  kiem(new RegExp('revoke all on ' + t + ' from anon').test(sql), t + ': anon không ghi được');

// ---------- giá kế thừa ----------
kiem(/giá rất ít khi đổi|giá kỳ trước|bày sẵn/i.test(js), 'ghi rõ quy tắc kế thừa giá');
kiem(/Giá kỳ trước/.test(js), 'bảng giá hiện cột giá kỳ trước để đối chiếu');
kiem(/vpp_dat_gia/.test(js), 'sửa giá đi qua RPC vpp_dat_gia, không ghi thẳng bảng');
kiem(/gia_truoc/.test(js), 'có tính chênh lệch so kỳ trước');

// ---------- gom đơn ----------
kiem(/vpp_tong_hop/.test(js), 'bảng tổng hợp gọi RPC vpp_tong_hop');
kiem(/da_duyet/.test(js), 'chỉ gom đơn đã duyệt');
kiem(/\['VPP','DCHC','BM'\]/.test(js), 'tách bảng tổng hợp theo ba nhóm, ba nhà cung cấp');

// ---------- hai cấp duyệt ----------
kiem(/qduyet/.test(js) && /qtra/.test(js), 'TCHC duyệt hoặc trả lại đơn');
kiem(/Ghi lý do trả lại/.test(js), 'trả lại bắt buộc ghi lý do');

// ---------- giao diện ----------
kiem(/\.tb-vpp td:first-child\{width:auto/.test(css),
  'bảng VPP gỡ luật bóp cột đầu còn 30px của .tb (lỗi đã gặp ở bảng ICD)');
kiem(/aria-label="Số lượng/.test(js), 'ô số lượng có nhãn cho trình đọc màn hình');
kiem(/aria-label="Đơn giá/.test(js), 'ô đơn giá có nhãn');
kiem(!/transition:\s*all/.test(css.split('/* ---- Đặt văn phòng phẩm')[1] || ''),
  'không dùng transition: all');
kiem(/prefers-color-scheme:dark[\s\S]{0,400}canhbao/.test(css),
  'khối cảnh báo có màu cho nền tối');

// ---------- đăng ký mô-đun ----------
kiem(/'vpp\.js'/.test(sw), 'sw.js có vpp.js trong danh sách cache');
kiem(/src="vpp\.js/.test(idx), 'index.html nạp vpp.js');
kiem(/window\.VPP\.ve\(\)/.test(app), 'app.js mở được màn đăng ký');
kiem(/window\.VPP\.qt\(\)/.test(app), 'app.js mở được màn quản lý kỳ');
kiem(/window\.VPP\.gia\(\)/.test(app), 'app.js mở được bảng giá');
kiem(/vai_tro==='tchc'\|\|me\.la_quan_tri\)\?'<button class="sec full" id="vppq"/.test(app),
  'nút quản lý kỳ chỉ hiện cho TCHC và quản trị');

// ---------- không sót chữ NBSP (lỗi đã gặp khi chép qua Word) ----------
kiem(!/ /.test(js), 'vpp.js không có ký tự NBSP');
kiem(!/ /.test(sql), 'vpp.sql không có ký tự NBSP');


// ---------- in giấy đề nghị cho khoa ----------
kiem(/inGiay/.test(js), 'có hàm in giấy đề nghị');
kiem(/for\(const nh of \['VPP','DCHC','BM'\]\)[\s\S]{0,600}?to-in/.test(js),
  'in tách mỗi nhóm một tờ');
kiem(/GIẤY ĐỀ NGHỊ CUNG CẤP/.test(js), 'đúng tiêu đề mẫu đang dùng');
kiem(/KHOA\/ PHÒNG:/.test(js) && /TỔ /.test(js), 'có dòng khoa/phòng và số tổ');
kiem(/STT[\s\S]{0,200}TÊN HÀNG[\s\S]{0,200}NHÓM[\s\S]{0,200}ĐVT[\s\S]{0,200}SL[\s\S]{0,200}GHI CHÚ/.test(js),
  'đủ 6 cột đúng thứ tự như mẫu giấy');
kiem(/Phòng TCHC[\s\S]{0,200}Trưởng khoa\/phòng/.test(js), 'có hai chỗ ký');
kiem(/vpp_nguoi_ky/.test(js), 'tên người ký lấy từ CSDL, không viết cứng');
kiem(!/Bùi Lê Duy Linh/.test(js), 'không viết cứng tên người trong mã nguồn');
kiem(/Dầu Tiếng, ngày/.test(js), 'có dòng địa danh ngày tháng');
kiem(/page-break-after:always/.test(css), 'mỗi tờ sang trang mới khi in');
kiem(/@page\{size:A4 portrait/.test(css), 'khổ giấy A4 dọc');
kiem(/body\.dang-in>\*\{display:none!important\}/.test(css), 'khi in chỉ còn tờ giấy, ẩn hết giao diện app');
kiem(/background:#fff!important/.test(css), 'nền trắng khi in, không in màu nền app');
kiem(/Times New Roman/.test(css), 'phông Times New Roman như văn bản hành chính');
kiem(/\.in-bang thead\{display:table-header-group\}/.test(css), 'bảng dài sang trang vẫn lặp dòng tiêu đề');

ket('Đặt văn phòng phẩm');

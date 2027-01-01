// Kiểm thử phần đặt văn phòng phẩm.
// Chạy trực tiếp mã nguồn vpp.js và vpp.sql, không chép lại logic sang đây —
// chép lại thì bài kiểm thử vẫn xanh trong khi app đã hỏng.
const fs = require('fs'), path = require('path');
const { kiem, ket } = require('./lib');
const G = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// v217: màn tách 3 lớp — đọc mã nguồn trong src/vat_tu/ (vpp.js là tệp đóng gói tự sinh).
// Luật nghiệp vụ (quyền, kỳ, ghi gom lượt, docSo) chạy thật trong tests/vat_tu_nghiep_vu.test.js.
const js  = ['giao_dien','nghiep_vu','du_lieu'].map(f => G('src/vat_tu/'+f+'.js')).join('\n');
const goi = G('vpp.js');
const sql = G('supabase/sql/vpp.sql');
const app = G('app.js') + '\n' + ['giao_dien','nghiep_vu'].map(f => G('src/tai_khoan/' + f + '.js')).join('\n');  // v218: nút Tài khoản ở src/tai_khoan/
const sw  = G('sw.js');
const idx = G('index.html');
const css = G('style.css');

// Kỳ đã chốt: màn Vật tư vẫn phải hiện, chỉ là chỉ xem (08/12 — chốt kỳ 01/2027 xong
// thì cả màn trắng trơn, khoa tưởng app hỏng).
// 1.0.0 (01/01/2027): kỳ 01/2027 tạo sẵn rồi khoá tay để khoa thấy kỳ 12, sang tháng khoa vẫn thấy kỳ khoá. Nay lấy kỳ theo tháng.
kiem(/\(ks\.thang = tn\.thang and ks\.trang_thai = 'mo'\) desc, \(ks\.trang_thai = 'mo'\) desc, \(ks\.thang = tn\.thang\) desc, ks\.thang desc/.test(G('supabase/sql/1.0.0_vat_tu_theo_thang.sql'))
  && /const ky = kyKhoa\(ks\);/.test(js) && !/eq\('trang_thai','mo'\)/.test(js),
  'màn khoa lấy kỳ tháng này (mở → tháng trước phòng mở lại → tháng này đã khoá); kỳ tháng sau không hiện — lọc sẵn "mo" là vừa chốt kỳ màn hình trắng');
kiem(/export const kyMo = ky => !!ky && ky\.trang_thai === 'mo';/.test(js)
  && /export const suaDuoc = \(ky, don\) => kyMo\(ky\) && !!don && \['nhap', 'tra_lai'\]\.includes\(don\.trang_thai\);/.test(js),
  'kỳ đã chốt thì không sửa được đơn, kể cả đơn còn đang nhập dở');
kiem(/Kỳ này đã chốt/.test(js) && /không đăng ký hay sửa được nữa/.test(js),
  'màn hình nói rõ kỳ đã chốt và phải làm gì, không để người dùng tự đoán');

// Gõ số lượng ngay trên dòng danh mục + thanh tổng dính đáy (v188).
kiem(/const oSL = \(ma, sl, ten\) =>/.test(js) && /d\.ma in daCo \? oSL\(d\.ma, daCo\[d\.ma\], d\.ten\)/.test(js),
  'món đã chọn hiện ô số lượng ngay tại dòng danh mục, không bắt cuộn ngược lên bảng đơn');
kiem(/: `<button class="sec" data-them="\$\{esc\(d\.ma\)\}">Thêm<\/button>`/.test(js),
  'món CHƯA chọn vẫn chỉ có nút Thêm — 329 dòng không biến thành 329 ô nhập bỏ trống');
kiem(/data-bot=|data-cong=/.test(js) && /data-bo="\$\{esc\(ma\)\}"/.test(js),
  'ô số lượng có nút bớt, thêm và bỏ món');
kiem(/const i = td\.querySelector\('\[data-osl\]'\); if \(i\) \{ i\.focus\(\); i\.select\(\); \}/.test(js),
  'thêm xong con trỏ nhảy vào ô số lượng của đúng món vừa thêm');
kiem(/if \(i && d && Number\(i\.value\) !== d\.so_luong\) i\.value = d\.so_luong;/.test(js) && !/function doiSL[\s\S]{0,300}timHang\(\)/.test(js),
  'đổi số lượng chỉ sửa đúng ô đó, không vẽ lại cả danh mục (vẽ lại là mất chỗ đang gõ)');
kiem(/const lam = \(ma, sl\) => sl > 0 \? doiSL\(ma, sl\) : boMon\(ma\);/.test(js),
  'bớt về 0 thì bỏ món khỏi đơn, không báo lỗi "số lượng phải lớn hơn 0"');
kiem(/function veTong\(\)/.test(js) && /id="vtong" class="thanh-tong"/.test(js),
  'có thanh tổng dính đáy để vừa chọn vừa thấy đã tiêu tới đâu');
kiem(/function veTong[\s\S]{0,900}vuot \? 'vuot' : ''/.test(js) && /\.thanh-tong \.vuot/.test(css),
  'thanh tổng tô đỏ nhóm vượt định mức');
kiem(/\.hai-vt>#vchon\{order:1\}/.test(css) && /\.hai-vt>#vdon\{order:2\}/.test(css),
  'trên điện thoại: khối Chọn hàng lên trên, Hàng đã chọn xuống dưới');
kiem(/\.thanh-tong\{position:sticky;bottom:calc\(94px \+ env\(safe-area-inset-bottom/.test(css),
  'thanh tổng nằm trên thanh điều hướng (cao 86px) và vạch cảm ứng, không bị che');

kiem(/if \(vuot\) h \+= `<p class="canhbao nang">Vượt định mức /.test(js)
  && /\? `<p class="canhbao nang">Phòng trả lại: /.test(js)
  && /\.canhbao\.nang\{background:var\(--red-nhat\);color:var\(--red\)/.test(css),
  'vượt định mức và đơn bị trả lại dùng đỏ gạch — nền xanh ô-liu của .canhbao đọc ra "mọi thứ ổn"');

// Bàn phím ảo (08/12): bật lên là thanh điều hướng và thanh tổng nhảy loạn.
// Android (và PWA cài vào máy) thu nhỏ luôn khung trang khi bàn phím bật, nên
// innerHeight co theo và hiệu số visualViewport luôn ≈ 0. Chỉ đo viewport là KHÔNG ăn.
kiem(/const oNhap=e=>e&&\/\^\(INPUT\|TEXTAREA\)\$\/\.test\(e\.tagName\)/.test(app)
  && /dat\(co \|\| che>120\)/.test(app),
  'nhận biết bàn phím lấy mốc chính là con trỏ trong ô nhập, visualViewport chỉ là dấu phụ');
kiem(/document\.addEventListener\('focusin',hoan,true\)/.test(app)
  && /document\.addEventListener\('focusout',hoan,true\)/.test(app),
  'bắt focusin và focusout ở tầng bắt (capture) để nghe được cả ô nằm sâu trong màn');
kiem(/setTimeout\(xet,80\)/.test(app),
  'chờ một nhịp rồi mới xét — nhảy từ ô này sang ô kia không làm thanh điều hướng chớp tắt');
kiem(/@media\(max-width:860px\)\{\s*\n\s*body\.ban-phim nav\{display:none\}/.test(css)
  && /body\.ban-phim \.thanh-tong\{display:none\}/.test(css),
  'bàn phím mở thì GIẤU HẲN thanh tổng — để dính đáy là nó đè lên hàng trong đơn');
kiem(/o\.querySelectorAll\('\[data-cong\],\[data-bot\],\[data-bo\]'\)\.forEach\(b => b\.onmousedown = e => e\.preventDefault\(\)\);/.test(js),
  'nút +/− không cướp con trỏ khỏi ô đang gõ — cướp là bàn phím đóng rồi mở lại, giật một nhịp');
kiem(/<button type="button" class="sec dem-n" data-bot=/.test(js),
  'nút đếm khai báo type=button, không để trình duyệt hiểu là nút gửi biểu mẫu');

// Phòng TCHC sửa thẳng số lượng của khoa (chị Thảo yêu cầu 08/12).
kiem(/'la_tchc', la_tchc\(\)/.test(G('supabase/sql/v217_vat_tu_3_lop.sql')) && /laTCHC: !!r\.data\.la_tchc/.test(js) && /qt\.laTCHC = r\.laTCHC/.test(js) && !/vai_tro === 'tchc'/.test(js),
  'quyền TCHC hỏi máy chủ — chị Thảo vai trò nhân viên nhưng có cờ nhap_tc, suy từ vai trò là sai');
kiem(/suaSLDuoc: !!laTCHC && \['da_gui', 'da_duyet'\]\.includes\(r\.don\.trang_thai\) && !r\.don\.nhan_hang_luc && kyMo\(ky\)/.test(js),
  'phòng chỉ sửa khi khoa đã gửi (khoa hết quyền sửa) và kỳ còn mở — không giành bàn phím với khoa');
kiem(/rpc\('vpp_sua_sl', \{ p_don: donId, p_ma: ma, p_sl: sl \}\)/.test(js) && !/from\('vpp_dang_ky_ct'\)\.update\([^)]*\)\.eq\('dang_ky_id', donId\)\.eq\('ma', ma\)\.then\(lay\);\s*export const suaSLPhong/.test(js),
  'sửa số lượng đi qua hàm máy chủ, không ghi thẳng vào bảng');
kiem(/Khoa đăng ký \$\{x\.so_luong_khoa\} /.test(js),
  'màn duyệt hiện con số khoa đăng ký ban đầu bên cạnh con số đã sửa');
kiem(/Khoa đăng ký \$\{d\.so_luong_khoa\}, phòng sửa còn \$\{d\.so_luong\}/.test(js),
  'khoa cũng thấy phòng đã sửa số của mình — không để tới lúc nhận hàng mới biết');
kiem(/await DL\.suaSLPhong\(donId, ma, sl\);\s*\n\s*return DL\.tinhHinh\(kyId\);/.test(js) && /qt\.hang = await NV\.suaSLPhong\([\s\S]{0,200}veDS\(\); veXemDon\(id, tenKhoa\);/.test(js),
  'sửa xong nạp lại tình hình để chi phí và cảnh báo vượt định mức khớp số mới '+
  '(gọi hàm vẽ, không đẩy thêm bước lịch sử)');

// Gộp màn Danh mục và Bảng giá (anh Linh 08/12).
kiem(/Danh mục và giá \$\{esc\(thangVN/.test(js) && !/veDM/.test(js),
  'chỉ còn MỘT màn danh mục kèm giá, không còn màn danh mục riêng');
kiem(/dm: veGia/.test(js), 'lối gọi cũ VPP.dm() vẫn chạy, trỏ vào màn gộp');
kiem(/Danh mục và giá vật tư/.test(app) && !/Bảng giá theo kỳ/.test(app) && !/vppd/.test(app),
  'màn Tôi chỉ còn một nút thay vì hai nút Danh mục và Bảng giá');
kiem(/rpc\('vat_tu_gia', \{ p_ky: kyId \|\| null, p_ca: !!caNgung \}\)/.test(js) && /NV\.moGia\(kyId \|\| \(bg\.ky && bg\.ky\.id\), bg\.caNgung\)/.test(js)
  && /id="gngung"/.test(js),
  'xem được cả món đã ngừng dùng ngay trên màn gộp');
kiem(/data-tat="\$\{esc\(x\.ma\)\}"/.test(js) && /id="dthem"/.test(js),
  'bật/tắt món và thêm món mới nằm luôn trên màn gộp');
kiem(/don && don\.trang_thai === 'tra_lai' \? 'Gửi lại' : 'Gửi'/.test(js),
  'đơn bị trả lại thì nút ghi "Gửi lại" cho rõ');
kiem(!/Sửa xong rồi nhờ trưởng khoa bấm Gửi/.test(js),
  'không chú thích dài dòng trong màn hình: không phải trưởng khoa thì đơn giản là không có nút Gửi');

kiem(/export const dinhMuc = \(hanMuc, nhom\) => Number\(hanMuc\[nhom\]\) > 0 \? Number\(hanMuc\[nhom\]\) : null;/.test(js)
  && (js.match(/hm = NV\.dinhMuc\(S\.hanMuc, nh?\)/g) || []).length === 2,
  'định mức 0 hoặc chưa có = CHƯA ĐẶT: không hiện "/ 0 đ" và không tô đỏ oan');

// Tốc độ (08/12 — "nhấn 1 cái chờ gần 1s"). Mỗi lần bấm +/− trước đây phải chờ máy
// chủ trả lời rồi mới đổi số trên màn.
kiem(/const choGhi = \{\};/.test(js) && /henGhi = setTimeout\(ghiNot, CHO_GHI_MS\)/.test(js) && /const CHO_GHI_MS = 400;/.test(js),
  'đổi số ngay trên màn, gom các lần bấm rồi mới ghi xuống máy chủ một lượt');
kiem(/catch \(e\) \{\s*\n\s*const d = S\.dong\.find\(x => x\.ma === ma\); if \(d\) d\.so_luong = v\.cu;/.test(js),
  'ghi hỏng thì trả số về như cũ và báo, không để màn hình nói dối');
kiem(/await ghiNot\(\);\s*\/\/ số lượng còn đang chờ ghi/.test(js),
  'gửi đơn thì ghi nốt số đang chờ trước đã');
kiem(/addEventListener\('pagehide'/.test(js) && /addEventListener\('visibilitychange'/.test(js),
  'tắt app hay chuyển sang app khác cũng ghi nốt, không mất con số vừa gõ');
kiem(/if\(tab!=='vt'&&window\.VPP&&window\.VPP\.ghiNot\)window\.VPP\.ghiNot\(\);/.test(app),
  'rời màn Vật tư cũng ghi nốt');
kiem(/don_gia: Number\(S\.gia\[ma\] \|\| 0\)/.test(js) && !/from\('vpp_danh_muc'\)\.select\('ten,nhom,dvt'\)/.test(js),
  'thêm món không hỏi lại máy chủ tên và giá — lấy từ dòng vừa bấm và bảng giá nạp sẵn');
kiem(/data-ten="\$\{esc\(d\.ten\)\}" data-nhom=/.test(js),
  'dòng danh mục mang sẵn tên, nhóm, ĐVT để thêm món khỏi phải tra lại');

kiem(/if \(dangThem\[ma\]\) \{ try \{ await dangThem\[ma\]; \} catch \(_\) \{ continue; \} \}/.test(js),
  'chờ câu thêm món xong rồi mới ghi số lượng — ghi trước thì UPDATE không khớp dòng nào và số kẹt ở 1');

console.log('Đặt văn phòng phẩm');

// ---------- nghiệp vụ anh Linh đã chốt ----------
kiem(!/data-them/.test(js.split('veQT()')[0].split('function veChon')[1] || '') === false,
  'màn chọn hàng của khoa có nút Thêm');
{ // màn chọn hàng của khoa không được có đường thêm món vào danh mục
  const a = js.indexOf('function veChon'), b = js.indexOf('async function timHang');
  const than = a > 0 && b > a ? js.slice(a, b) : js;
  kiem(!/vpp_them_mon|themMon|dthem|Thêm món/.test(than),
    'màn của khoa KHÔNG có đường thêm món mới vào danh mục');
}
kiem(/duocNopDon\(\)/.test(js) && /vgui/.test(js) && !/laTruongKhoa/.test(js),
  'nút gửi đơn chỉ hiện với người được nộp đơn');
// Cờ nộp đơn riêng (anh Linh chỉ định 08/12: Lưu Văn Huy KHTH, Đinh Thị Thu Hiền
// TCKT, Lê Thanh Thảo TCHC). TCKT và BGĐ không có ai mang vai trò truong_khoa.
// v209 (anh Linh 11/12): bỏ "trưởng khoa/BGĐ mặc nhiên" — chỉ người được bật cờ mới nộp.
kiem(/export const duocNopDon = \(me = toi\(\)\) => coQuyen\('quan_ly_vat_tu', me\) \|\| coQuyen\('lap_don_vat_tu', me\);/.test(js),
  'quyền nộp đơn: người quản lý vật tư hoặc có quyền Lập đơn vật tư, cùng điều kiện máy chủ (3.0.0)');
kiem(/id="vin"><i class="ic" data-i="in"><\/i> In<\/button>/.test(js), 'nút in chỉ một chữ In');
kiem(/id="vgui">\$\{don && don\.trang_thai === 'tra_lai' \? 'Gửi lại' : 'Gửi'\}<\/button>/.test(js),
  'nút gửi chỉ một chữ Gửi, đơn bị trả lại thì ghi Gửi lại');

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
kiem(/NHOM_MA = \['VPP', 'DCHC', 'BM'\]/.test(js), 'tách bảng tổng hợp theo ba nhóm, ba nhà cung cấp');

// ---------- hai cấp duyệt ----------
kiem(/qduyet/.test(js) && /qtra/.test(js), 'TCHC duyệt hoặc trả lại đơn');
kiem(/Ghi lý do trả lại/.test(js), 'trả lại bắt buộc ghi lý do');

// ---------- giao diện ----------
kiem(/\.tb-don tbody tr\{display:flex/.test(css), 'màn hẹp: mỗi món một thẻ gọn, không phải bảng 5 cột');
kiem(/\.tb-khoa tbody tr\{border:1px solid/.test(css), 'màn hẹp: mỗi khoa một thẻ');
kiem(/\.cuon\{overflow-x:auto/.test(css), 'bảng rộng cuộn ngang trong khung, không tràn ra ngoài thẻ');
kiem(/max-width:700px/.test(css), 'có ngưỡng chuyển sang dạng thẻ');
kiem(!/<div class="hai"><div id="qds">/.test(js), 'màn quản lý kỳ không chia đôi — danh sách khoa chiếm hết bề ngang');
kiem(/Vượt định mức \$\{tien\(t - hm\)\}<\/p>/.test(js), 'câu cảnh báo ngắn, không kèm giải thích');
kiem(/\.tb-vpp td:first-child\{width:auto/.test(css),
  'bảng VPP gỡ luật bóp cột đầu còn 30px của .tb (lỗi đã gặp ở bảng ICD)');
kiem(/aria-label="Số lượng/.test(js), 'ô số lượng có nhãn cho trình đọc màn hình');
kiem(/aria-label="Đơn giá/.test(js), 'ô đơn giá có nhãn');
kiem(!/transition:\s*all/.test(css.split('/* ---- Đặt văn phòng phẩm')[1] || ''),
  'không dùng transition: all');
kiem(/prefers-color-scheme:dark[\s\S]{0,400}canhbao/.test(css),
  'khối cảnh báo có màu cho nền tối');

// ---------- đăng ký mô-đun ----------
kiem(/'vpp\.min\.js'/.test(sw), 'sw.js có vpp.js (bản thu gọn, v211) trong danh sách cache');
kiem(/mo\(\['vpp\.js'\]/.test(fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8')) && /'vpp\.min\.js'/.test(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8')), 'app nạp vpp.js khi mở Vật tư, service worker giữ sẵn');
kiem(/window\.VPP\.ve\(\)/.test(app), 'app.js mở được màn đăng ký');
kiem(/window\.VPP\.qt\(\)/.test(app), 'app.js mở được màn quản lý kỳ');
kiem(/window\.VPP\.gia\(\)/.test(app), 'app.js mở được bảng giá');
kiem(/q\.quanLyVatTu \? `<button class="sec full" id="vppq"/.test(app) && /quanLyVatTu: q\('quan_ly_vat_tu'\),/.test(app),
  'nút quản lý kỳ chỉ hiện cho người có quyền Quản lý vật tư (3.0.0)');

// ---------- không sót chữ NBSP (lỗi đã gặp khi chép qua Word) ----------
kiem(!/ /.test(js), 'vpp.js không có ký tự NBSP');
kiem(!/ /.test(sql), 'vpp.sql không có ký tự NBSP');


// ---------- in giấy đề nghị cho khoa ----------
kiem(/inGiay/.test(js), 'có hàm in giấy đề nghị');
kiem(/for \(const nh of NHOM_MA\)[\s\S]{0,600}?to-in/.test(js),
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


// ---------- số thành chữ trên phiếu cấp phát ----------
// v217: các ca đọc số chạy thật trong tests/vat_tu_nghiep_vu.test.js (import thẳng nghiep_vu.js).
kiem(/export function docSo\(n\)/.test(js) && /NV\.docSo\(t\.tong\)/.test(js), 'phiếu cấp phát đọc số bằng docSo của lớp nghiệp vụ');
kiem(/docSo/.test(goi) && /window\.VPP = \{/.test(goi), 'tệp đóng gói vpp.js có docSo và để lộ window.VPP');

// ---------- phiếu cấp phát ----------
kiem(/inCapPhat/.test(js), 'có hàm in phiếu cấp phát');
kiem(/vpp_phieu_cap_phat/.test(js), 'lấy dữ liệu qua RPC, chỉ đơn đã duyệt');
kiem(/PHIẾU CẤP PHÁT/.test(js), 'đúng tên mẫu');
kiem(/Đối tượng xuất/.test(js), 'có dòng đối tượng xuất');
kiem(/Tên hàng và quy cách phẩm chất/.test(js), 'đúng tên cột của mẫu phiếu xuất kho');
kiem(/Cộng thành tiền \(viết bằng chữ\)/.test(js), 'có dòng số tiền bằng chữ');
kiem(/PTCHC[\s\S]{0,400}NGƯỜI NHẬN CẤP PHÁT[\s\S]{0,400}NGƯỜI CẤP PHÁT[\s\S]{0,400}NGƯỜI LẬP PHIẾU/.test(js),
  'đủ bốn chỗ ký đúng thứ tự');
kiem(/in-ky4/.test(css), 'khối bốn chữ ký có kiểu riêng khi in');
kiem(!/nguoiLap/.test(js), 'không in sẵn tên người cấp phát và người lập phiếu');
kiem(/<b>NGƯỜI CẤP PHÁT<\/b><div class="in-ten">&nbsp;<\/div>/.test(js)
  && /<b>NGƯỜI LẬP PHIẾU<\/b><div class="in-ten">&nbsp;<\/div>/.test(js),
  'ba chỗ ký bên phải để trống, ai phát ai in thì tự ký đóng dấu');
kiem(/<b>PTCHC<\/b><div class="in-ten">\$\{esc\(ky2\.tchc\)\}/.test(js),
  'chỉ PTCHC in sẵn tên');

// ---------- logo và chỗ ký của khoa ----------
kiem(/in-logo/.test(js) && /\.in-logo\{float:right/.test(css), 'có logo bệnh viện trên tờ in');
kiem(/<b>Trưởng khoa\/phòng<\/b><div class="in-ten">&nbsp;<\/div>/.test(js),
  'chỗ Trưởng khoa\/phòng để trống — ai ký thay hoặc điều dưỡng trưởng đều được');
kiem(/raGiay/.test(js), 'hai mẫu in dùng chung một hàm mở hộp in');


// ---------- phân quyền và chỗ đặt menu (anh Linh chốt 06/12) ----------
kiem(/data-t="vt"/.test(app), 'menu Vật tư nằm trên thanh điều hướng, không chôn trong tab Tôi');
kiem(/const vt=thayVatTu\(me\)/.test(app),
  'chỉ quản trị, người nhập chi phí, người có cờ Nộp đơn vật tư thấy menu (v209)');
kiem(/if\(tab==='vt'&&!thayVatTu\(me\)\)tab='toi'/.test(app),
  'vào thẳng bằng #vt mà không đủ quyền thì bị đẩy về màn Việc');
kiem(/<span>Vật tư<\/span>/.test(app), 'tên menu là Vật tư, không phải "đặt văn phòng phẩm"');
kiem(!/Đặt văn phòng phẩm<\/button>/.test(app), 'bỏ nút cũ trong tab Tôi');
kiem(/Vật tư \$\{esc\(thangVN\(ky\.thang\)\)\}/.test(js), 'tiêu đề màn ghi rõ tháng');
kiem(/id="vppg"/.test(app) && /window\.VPP\.gia\(\)/.test(app),
  'có menu Danh mục và giá vật tư (đã gộp hai menu cũ làm một)');
kiem(/q\('quan_ly_vat_tu'\),/.test(app) && /q\.quanLyVatTu \? `<button class="sec full" id="vppq"/.test(app),
  'người có quyền Quản lý vật tư (Thảo được cấp bù ở 3.0.0) thấy quản lý kỳ, bảng giá và danh mục');

// ---------- danh mục: thêm món ----------
kiem(/vpp_them_mon/.test(js), 'thêm món qua RPC, mã do máy sinh');
kiem(/<select id="dd2">/.test(js), 'ĐVT chọn từ danh sách, không gõ tự do');
kiem(/<select id="dn2">/.test(js), 'nhóm chọn từ danh sách');
kiem(!/id="dma"|nhập mã|Mã hàng<\/label>/.test(js), 'không có ô gõ mã hàng');
kiem(/trùng tên/.test(js) && /Vẫn thêm/.test(js), 'nghi trùng tên thì hỏi lại trước khi tạo');

// ---------- bỏ chú thích máy móc ----------
for (const c of ['Tìm và bấm món ở khung bên','Nhập xong rồi báo trưởng khoa',
                 'Nhắn phòng Tổ chức Hành chính để thêm vào danh mục',
                 'Bấm một dòng để xem chi tiết đơn','gõ không dấu cũng ra',
                 'gõ rõ hơn để thu hẹp','Số lượng vẫn được ghi nhận'])
  kiem(!js.includes(c), 'đã bỏ chú thích: "' + c + '"');


// ---------- cảnh báo vượt định mức, RIÊNG TỪNG NHÓM ----------
// Anh Linh chốt 06/12: "ko gom cả 3 nhóm, tui chia định mức riêng cho mỗi nhóm,
// nhóm nào vượt báo nhóm đó."
kiem(/<th class="num">VPP<\/th><th class="num">DCHC<\/th><th class="num">BM<\/th>/.test(js),
  'danh sách đơn có một cột cho mỗi nhóm');
kiem(/const o3 = \(chi, hm, nhan\)/.test(js) && /NV\.oDinhMuc\(chi, hm\)/.test(js), 'mỗi ô so chi với định mức của chính nhóm đó');
kiem(!/h\.vuot|chi_tiet_vuot|tienVuot|tổng vượt/.test(js),
  'KHÔNG còn con số vượt gộp ba nhóm');
kiem(/\$\{nh\}<\/b>: \$\{v\.so\} khoa vượt/.test(js), 'dòng tổng kết tách theo từng nhóm');
kiem(/\[\['vpp', 'VPP'\], \['dchc', 'DCHC'\], \['bm', 'BM'\]\]/.test(js),
  'chi tiết đơn cũng liệt kê từng nhóm vượt');
kiem(/chưa đặt ĐM/.test(js), 'nhóm chưa có định mức thì nói rõ, không coi như không vượt');


// ---------- hai lỗ hổng anh Linh bắt được khi test 06/12 ----------
// 1) Định mức lưu theo NĂM; kỳ đầu là 01/2027 mà chỉ nạp định mức 2026 → cảnh báo im lặng.
// 2) Định mức bằng 0 bị coi là "chưa đặt" → đơn 3,63 tỷ tiền biểu mẫu không báo gì.
kiem(/định mức 0 nghĩa là khoa KHÔNG được đăng ký nhóm này/.test(js),
  'ghi rõ quy ước: định mức 0 là không được đăng ký, không phải không giới hạn');
kiem(/const chuaDat = hm === null \|\| hm === undefined;/.test(js),
  'phân biệt chưa đặt định mức (null) với đặt bằng 0');
kiem(!/hm>0&&chi>hm|hm > 0 && chi > hm|Number\(h\['hm_'\+k\]\)>0&&/.test(js),
  'không còn chỗ nào coi định mức 0 là không giới hạn');
kiem((js.match(/vuot = hm !== null && t > hm/g) || []).length === 2, 'bên khoa cũng tính vượt theo cùng quy ước');
kiem(/coVuotNhom/.test(js), 'dùng chung một hàm xét vượt cho mọi chỗ');

// nút In chỉ hiện sau khi gửi, không nằm kế nút Gửi
kiem(/\$\{sua\s*\n\s*\? \(nop \?/.test(js)
  && /:\s*`<button class="sec full" id="vin"><i class="ic" data-i="in"><\/i> In<\/button>/.test(js),
  'đang nhập thì chỉ có nút Gửi, gửi xong mới có nút In');


// ---------- lỡ gửi nhầm thì sửa thế nào (anh Linh hỏi 06/12) ----------
kiem(/vpp_thu_hoi/.test(js), 'khoa tự thu hồi đơn qua RPC, không nới RLS');
kiem(/id="vthu">Sửa lại<\/button>/.test(js), 'đơn đã gửi thì có nút Sửa lại');
kiem(/don && don\.trang_thai === 'da_gui' && nop/.test(js) && /nop = NV\.duocNopDon\(\)/.test(js),
  'chỉ hiện nút Sửa lại khi đơn ở trạng thái đã gửi, và chỉ cho người được nộp đơn');
kiem(/da_duyet[\s\S]{0,900}nhờ phòng trả lại đơn/.test(js) && /id=\"vnhan\"/.test(js),
  'phòng đã duyệt thì nói rõ phải nhờ phòng trả lại; khoa có nút xác nhận đã nhận hàng (v224e)');
kiem(/Đã thu hồi\. Sửa xong gửi lại/.test(js), 'thu hồi xong nhắc gửi lại');

ket('Đặt văn phòng phẩm');

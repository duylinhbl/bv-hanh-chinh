// v210 (11/12/2026) — anh Linh: "vẫn load chậm ... khi nhân viên bấm hoàn tất hẳn cho bật [GPS],
// cùng 1 lúc cả trăm người ngậm session ... tui vẫn muốn tối ưu mức cao nhất".
// Số đo 24 giờ qua (nhật ký cổng Supabase): mỗi lượt đi về 70–650 ms, máy chủ tự chạy 7–31 ms;
// dữ liệu rất nhỏ (49 việc, 40 cập nhật, 97 người). Nên tối ưu = bớt lượt đi về, bớt chờ, bỏ kết nối treo.
const fs=require('fs'),d=__dirname+'/../';
const R=f=>fs.readFileSync(d+f,'utf8');
const app=R('app.js'),sw=R('sw.js'),idx=R('index.html');
const {kiem,ket}=require('./lib.js');
const fn=(t,ten)=>{const i=t.indexOf(ten);return i<0?'':t.slice(i,t.indexOf('\n}',i)+2)};

console.log('1. GPS chỉ lấy khi hoàn tất');
// v215: màn Việc chuyển sang src/viec/ (3 lớp) — kiểm luật GPS ở lớp nghiệp vụ.
const vg=R('src/viec/giao_dien.js'),vn=R('src/viec/nghiep_vu.js'),vd=R('src/viec/du_lieu.js');
const gcn=fn(vn,'export async function capNhat');
kiem(/const hoanTat = trangThai === 'cho_xac_nhan'/.test(gcn),'gửi cập nhật: GPS chỉ khi Báo hoàn thành');
kiem(/hoanTat \? layViTri\(\) : \{ vi_tri_loi:/.test(gcn),'cập nhật thường gửi ngay, không chờ định vị');
kiem(/r\.trangThai \? layViTri\(\) : \{ vi_tri_loi: 'Không lấy vị trí khi ghi bước' \}/.test(vn),'quy trình nhiều bước: chỉ bước cuối (hoàn tất) lấy GPS');
kiem((vn.match(/layViTri\(\)/g)||[]).length===2&&!/viTri\(\)/.test(vg)&&!/viTri\(\)/.test(app.replace('const viTri=()=>','')),'không còn chỗ nào khác gọi GPS');
kiem((t=>t.indexOf("$('#bdk').files[0]")>0&&t.indexOf("$('#bdk').files[0]")<t.indexOf('await NV.lamBuoc'))(fn(vg,'const lamBuoc = async bo')),'đọc ô tệp trước mọi await (không nổ khi người dùng rời màn)');

console.log('2. Không giữ kết nối realtime suốt phiên');
kiem(!/sb\.channel\(|postgres_changes|\.subscribe\(\)/.test(app),'app.js không mở kênh realtime');
['lich.js','ct.js','kh.js','vpp.js','nd.js','tracuu.js'].forEach(f=>kiem(!/\.channel\(|postgres_changes/.test(R(f)),f+' không mở kênh realtime'));
kiem(/nhanTrang\(\)/.test(sw)&&/postMessage\(\{tin:1\}\)/.test(sw),'service worker nhận push thì nhắn trang đếm lại tin');
kiem(/e\.data&&e\.data\.tin\)coTinMoi\(\)/.test(app),'trang nhận tin nhắn của service worker');
kiem(/Date\.now\(\)-demLuc<30e3/.test(app),'quay lại app đếm tin tối đa 1 lần/30 giây');

console.log('3. Mở app: bớt lượt hỏi máy chủ');
const kd=fn(app,'async function khoiDong');
kiem(!/rpc\('pham_vi_phat'\)|rpc\('tu_phat_duoc'\)/.test(kd),'không hỏi riêng quyền phát tin (tính từ hồ sơ)');
kiem(/khoa_phong\(duoc_phat_thong_bao\)/.test((fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8'))),'hồ sơ kèm luôn cờ phát tin của khoa');
kiem(/danhBaNhanh\(\)/.test(kd)&&/localStorage\.getItem\(KDB\)/.test(app),'danh bạ dùng bản lưu trên máy, làm mới ngầm');
kiem(/dongBoPush\(\);/.test(kd)&&!/dongBoPush\(true\)/.test(kd),'đăng ký push không gửi lại mỗi lần mở app (6 giờ/lần)');
const dt=fn(vg,'async function dsToi(');
kiem(/NV\.moDanhSach\('toi', san\)/.test(dt)&&/veBangNam\('toi', s\.ca\)/.test(dt)&&/rpc\('viec_ds'/.test(vd),'màn Việc: một lượt lấy việc chưa xong; bảng năm lấy từng trang (2.12.0), máy chủ cũ thì dùng lại dữ liệu');
kiem(/veBangNam\('giao', s\.ca\)/.test(fn(vg,'async function dsGiao(')),'màn Giao: bảng năm nhận dữ liệu đã có để dùng khi máy chủ cũ');

console.log('4. Mở một việc: vẽ ngay');
const vct=fn(vg,'async function veChiTiet');
kiem(!/await Promise\.all\(\[\s*anh\.length\?sb\.storage/.test(vct),'không chờ ký link ảnh mới vẽ');
kiem(/NV\.kyAnh\(anh\.map\(c => c\.anh_path\)\)\.then\(/.test(vct)&&/createSignedUrls\(paths, 3600\)/.test(vd),'ảnh ký một lượt rồi gắn vào sau');
kiem(!/kyTep\(c\.file_path/.test(vct)&&/data-tai=/.test(vg),'link tải tệp chỉ ký khi bấm');
kiem(/\.then\(ds => \{ if \(!conMoi\(l\)\) return;\s*ds\.forEach/.test(vct),'rời màn rồi thì không gắn ảnh vào màn khác');

console.log('5. Mã màn ít dùng chỉ tải khi mở');
['kh.js','tracuu.js','vpp.js','nd.js'].forEach(f=>kiem(!new RegExp('src="'+f.replace('.','\\.')).test(idx),'index.html không nạp sẵn '+f));
// v211: index nạp bản thu gọn *.min.js (supabase.js giữ nguyên tên) — xem v211.test.js
['lich.min.js','ct.min.js','app.min.js','supabase.js'].forEach(f=>kiem(new RegExp('src="'+f.replace(/\./g,'\\.')+'\\?v=[\\d.]+"').test(idx),'index.html vẫn nạp '+f));
['kh','tracuu','vpp','nd'].forEach(f=>kiem(sw.includes("'"+f+".min.js'"),'service worker giữ sẵn '+f+' (bản thu gọn)'));
kiem(/delete NAP\[f\]/.test(app),'tải hỏng thì cho thử lại, không kẹt');
kiem(/const VS='\d+\.\d+\.\d+',V='bv-v'\+VS/.test(sw)&&/ v\$\{BAN\}<\/small>/.test(app),'đổi số phiên bản để máy nhận bản mới (v211: một hằng số mỗi tệp)');
ket('v210');

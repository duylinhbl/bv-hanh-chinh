// Lịch công tác: CHỈ thành phần mới xem được (anh Linh chốt 08/12).
// Lỗi gốc: lịch mặc định toàn viện, nên Hồ Kim Ngân (PHÒNG TCKT) đọc được
// cả 10 lịch của Lê Thanh Thảo (PHÒNG TCHC).
const fs=require('fs');const d=__dirname+'/../';
const ct=fs.readFileSync(d+'ct.js','utf8');
let dat=0,loi=0;
const kiem=(ok,ten)=>{ok?(dat++,console.log('  ✓ '+ten)):(loi++,console.log('  ✗ '+ten))};

kiem(/p_toan_vien:\$\('#rt'\)\.checked/.test(ct),
  'ô tick gửi lên p_toan_vien — không còn gửi p_rieng theo ô tick');
kiem(/p_rieng:false/.test(ct),
  'p_rieng bỏ hẳn khỏi luồng: phạm vi xem nay do thành phần và cờ toàn viện quyết định');
kiem(/Toàn viện \(ai đăng nhập cũng xem được\)/.test(ct),
  'nhãn ô tick nói rõ hậu quả: để trống là chỉ thành phần thấy');
kiem(/chỉ thành phần ghi ở trên, người tạo và BGĐ\/TCHC xem được/i.test(ct),
  'ngay dưới ô tick có dòng nói rõ ai xem được khi không tick');
kiem(/from\('lich_cong_tac_khoa'\)/.test(ct) && /khoa:tk\[e\.id\]\|\|\[\]/.test(ct),
  'tải lại danh sách khoa khi sửa lịch — không tải thì sửa một chữ là mất quyền xem của cả khoa');
kiem(/new Set\(e&&e\.khoa\?e\.khoa:\[\]\)/.test(ct),
  'mở form sửa thì các khoa đã chọn hiện sẵn');
kiem(/cả khoa xem được lịch/.test(ct),
  'nhãn nói rõ chọn khoa thì cả khoa xem được, không chỉ trưởng khoa');
kiem(!/rieng_tu/.test(ct), 'ct.js không còn dùng rieng_tu');
kiem(/toan_vien\?'<span class="tag">Toàn viện<\/span>'/.test(ct),
  'lịch toàn viện có nhãn riêng trong danh sách để người tạo biết nó đang công khai');

console.log((loi?'✗':'✓')+' lich_pham_vi: '+dat+' đạt, '+loi+' lỗi');
process.exit(loi?1:0);

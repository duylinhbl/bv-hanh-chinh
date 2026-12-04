// Kiểm thử đường gửi thư của app (bcGui) – chạy: node tests/gui_bao_cao.test.js
// Báo cáo tháng cần gửi MỘT thư cho hai người (ông Bình + Phòng KHĐT), bản cũ chỉ nhận một
// địa chỉ. Danh sách trắng là chốt chặn cuối: sai ở đâu thì sai, thư không ra ngoài được.
const fs = require('fs'), path = require('path');
const { kiem, ket } = require('./lib');
const goc = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(goc, 'apps-script/BaoCaoTuan.gs'), 'utf8');

let daGui = [];
const U = { base64Decode: s => Buffer.from(String(s), 'base64'), newBlob: (d, m, n) => ({ getBytes: () => d, ten: n }) };
const M = { sendEmail: (to, sub, body, opt) => daGui.push({ to, sub, cc: opt.cc, bcc: opt.bcc }) };
const D = { getFolderById: () => ({ createFile: () => {} }) };
const G = new Function('DriveApp', 'MailApp', 'Utilities', src + ';return {bcGui, bcLocNguoiNhan, BC_NGUOI_NHAN_HOP_LE}')(D, M, U);
const b64 = n => Buffer.alloc(n).toString('base64');
const goi = o => G.bcGui(Object.assign({ b64: b64(30000), mime: 'x', filename: 'f.docx', subject: 's', body: 'b' }, o));

console.log('Gửi được nhiều người nhận');
let r = goi({ to: ['binh_hc@yahoo.com', 'khdt@caosudautieng.com.vn'] });
kiem(r.ok && daGui[0].to === 'binh_hc@yahoo.com,khdt@caosudautieng.com.vn', 'một thư tới cả ông Bình và Phòng KHĐT');
r = goi({ to: '  BINH_HC@Yahoo.com ; khdt@caosudautieng.com.vn  ' });
kiem(r.ok, 'nhận chuỗi ngăn bằng ; hoặc , và không phân biệt hoa thường');
r = goi({ to: 'khdt@caosudautieng.com.vn', cc: 'duylinhbl@gmail.com' });
kiem(r.ok && daGui[2].cc === 'duylinhbl@gmail.com', 'CC chạy được');

console.log('Báo cáo tuần kiểu cũ không gãy');
r = goi({ to: 'vanphong@caosudautieng.com.vn', bcc: 'duylinhbl@gmail.com' });
kiem(r.ok && daGui[3].to === 'vanphong@caosudautieng.com.vn' && daGui[3].bcc === 'duylinhbl@gmail.com',
  'một người nhận + bcc vẫn như trước');

console.log('Danh sách trắng chặn thật');
const truoc = daGui.length;
r = goi({ to: 'nguoila@gmail.com' });
kiem(!r.ok && /không nằm trong danh sách/.test(r.loi || ''), 'địa chỉ lạ bị chặn');
r = goi({ to: ['binh_hc@yahoo.com', 'nguoila@gmail.com'] });
kiem(!r.ok && /nguoila@gmail\.com/.test(r.loi || ''), 'một địa chỉ lạ là chặn CẢ thư, và nêu đích danh địa chỉ đó');
r = goi({ to: 'binh_hc@yahoo.com', cc: 'nguoila@gmail.com' });
kiem(!r.ok && /CC/.test(r.loi || ''), 'địa chỉ CC lạ cũng bị chặn');
r = goi({ to: '' });
kiem(!r.ok && /Chưa có địa chỉ nhận/.test(r.loi || ''), 'bỏ trống người nhận thì báo rõ');
kiem(daGui.length === truoc, 'bốn lần bị chặn ở trên KHÔNG gửi đi thư nào');

console.log('Các chốt cũ còn nguyên');
r = G.bcGui({ to: 'binh_hc@yahoo.com', b64: b64(100), mime: 'x', filename: 'f.docx', subject: 's', body: 'b' });
kiem(!r.ok && /quá nhỏ/.test(r.loi || ''), 'vẫn chặn file Word quá nhỏ (nghi lỗi dựng tệp)');
kiem(G.BC_NGUOI_NHAN_HOP_LE.length === 4, 'danh sách trắng đúng 4 địa chỉ');
['vanphong@caosudautieng.com.vn', 'duylinhbl@gmail.com', 'binh_hc@yahoo.com', 'khdt@caosudautieng.com.vn']
  .forEach(e => kiem(G.BC_NGUOI_NHAN_HOP_LE.indexOf(e) >= 0, 'danh sách trắng có ' + e));

console.log('Tệp .gs sạch');
// Bản khôi phục từ Word từng dính U+00A0 thay cho dấu cách — chạy được nhưng rất dễ sinh lỗi khó tìm.
fs.readdirSync(path.join(goc, 'apps-script')).filter(f => f.endsWith('.gs')).forEach(f => {
  const t = fs.readFileSync(path.join(goc, 'apps-script', f), 'utf8');
  kiem(!t.includes(' '), f + ' không còn khoảng trắng không ngắt');
});

ket('gui_bao_cao');

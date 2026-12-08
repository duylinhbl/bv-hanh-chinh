// Tốc độ mở app (08/12 — "ae la làng load chậm lắm").
// Ba thủ phạm, mỗi cái một dòng khoá ở đây để không ai vô tình bỏ lại.
const fs=require('fs');const d=__dirname+'/../';
const sw=fs.readFileSync(d+'sw.js','utf8');
const idx=fs.readFileSync(d+'index.html','utf8');
const app=fs.readFileSync(d+'app.js','utf8');
let dat=0,loi=0;
const kiem=(ok,ten)=>{ok?(dat++,console.log('  ✓ '+ten)):(loi++,console.log('  ✗ '+ten))};

// 1. Bản cũ hỏi mạng TRƯỚC cho mọi tệp, lại còn cache:'no-store' nên bỏ qua cả bộ
//    nhớ đệm trình duyệt: mỗi lần mở app là tải lại trọn bộ mã nguồn.
kiem(!/fetch\(e\.request,\{cache:'no-store'\}\)/.test(sw),
  "không còn cache:'no-store' — thứ đó bỏ qua mọi bộ nhớ đệm, mỗi lần mở là tải lại hết");
kiem(/caches\.match\(e\.request,\{ignoreSearch:true\}\)\.then\(co=>co\|\|fetch/.test(sw),
  'tệp tĩnh: lấy từ bộ nhớ đệm trước, chỉ hỏi mạng khi đệm không có');
// 2. Kho đệm lưu "app.js" còn trang gọi "app.js?v=195" — tra thẳng là trượt hết.
kiem(/ignoreSearch:true/.test(sw),
  'bỏ qua phần ?v= khi tra đệm, nếu không thì trượt hết và coi như không có đệm');
kiem(/laTrang=r=>r\.mode==='navigate'/.test(sw) && /if\(laTrang\(e\.request\)\)\{[\s\S]{0,200}fetch\(e\.request\)/.test(sw),
  'riêng index.html vẫn hỏi mạng trước — nó mang số phiên bản, cũ là kẹt bản cũ mãi');

// 3. Chín tệp js nạp chặn việc dựng trang.
kiem((idx.match(/<script defer src=/g)||[]).length >= 10,
  'mọi thẻ script đều defer, không chặn việc dựng trang');
kiem(/media="print" onload="this\.media='all'"/.test(idx),
  'font Google nạp kiểu không chặn lần vẽ đầu tiên');
kiem(!/family=Roboto:wght@400;500;700;900/.test(idx),
  'bỏ nét 900 của Roboto — không chỗ nào dùng mà vẫn tải');

// 4. Bốn câu hỏi máy chủ lúc khởi động xếp hàng nối đuôi.
kiem(/const \[ho_so, , pv, tp\] = await Promise\.all\(\[/.test(app)
  && /sb\.from\('nguoi_dung'\)\.select\('\*'\)[\s\S]{0,120}napDanhBa\(\), sb\.rpc\('pham_vi_phat'\), sb\.rpc\('tu_phat_duoc'\)\]\)/.test(app),
  'bốn câu lúc khởi động bắn cùng lúc, không xếp hàng nối đuôi');

console.log((loi?'✗':'✓')+' toc_do_tai: '+dat+' đạt, '+loi+' lỗi');
process.exit(loi?1:0);

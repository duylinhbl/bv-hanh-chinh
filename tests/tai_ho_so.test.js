// Kiểm thử đường tải hồ sơ chi phí mới – chạy: node tests/tai_ho_so.test.js
// Hồ sơ KHÔNG còn đi xuyên Edge Function dưới dạng base64 (phình 1,33 lần, mà Edge chỉ có
// 2 giây CPU / 256 MB). App tải thẳng lên Storage, Edge đưa liên kết ký 1 giờ, Apps Script tự tải về.
const fs = require('fs'), path = require('path');
const { kiem, ket, docGs } = require('./lib');
const goc = path.join(__dirname, '..');
const doc = f => fs.readFileSync(path.join(goc, f), 'utf8');

// ---- Apps Script: docHoSo nhận url_tep ----
const daTao = [];
let fetchGoi = null, maTraVe = 200, byteTraVe = Buffer.alloc(20 * 1024 * 1024);
const thuMuc = { getFoldersByName: () => ({ hasNext: () => true, next: () => thuMuc }), createFolder: () => thuMuc,
  createFile: blob => { daTao.push(blob); return { getId: () => 'drive-' + daTao.length }; }, addEditor() {} };
const ctx = {
  UrlFetchApp: { fetch: (u, o) => { fetchGoi = { u, o }; return {
    getResponseCode: () => maTraVe,
    getBlob: () => { const b = { ten: '', mime: '', byte: byteTraVe.length,
      setName(x) { b.ten = x; return b; }, setContentType(x) { b.mime = x; return b; } }; return b; } }; } },
  DriveApp: { getFoldersByName: () => ({ hasNext: () => true, next: () => thuMuc }), createFolder: () => thuMuc },
  Utilities: { base64Decode: s => Buffer.from(String(s), 'base64'),
    newBlob: (d, m, n) => ({ ten: n, mime: m, byte: d.length, setName(x) { this.ten = x; return this }, setContentType(x) { this.mime = x; return this } }),
    formatDate: () => '04/12/2026' },
  SpreadsheetApp: {}, LockService: {}, ContentService: {}, Drive: {},
};
const G = new Function(...Object.keys(ctx), docGs() + ';return {docHoSo}')(...Object.values(ctx));

console.log('Apps Script tự tải hồ sơ từ liên kết');
let r = G.docHoSo({ url_tep: 'https://kho.example/sign?token=abc', ten_file: 'DCHC thang 11.pdf', mime: 'application/pdf', text_doc: 'Tổng cộng 2.500.000' });
kiem(r.ok && r.tam === 'drive-1', 'tạo được tệp trong _tam từ liên kết');
kiem(fetchGoi && fetchGoi.u === 'https://kho.example/sign?token=abc', 'gọi đúng liên kết ký');
kiem(fetchGoi.o && fetchGoi.o.muteHttpExceptions === true, 'không để lỗi HTTP làm văng cả script');
kiem(daTao[0].ten === 'DCHC thang 11.pdf' && daTao[0].mime === 'application/pdf', 'giữ đúng tên và kiểu tệp');
kiem(daTao[0].byte === 20 * 1024 * 1024, 'tệp 20 MB đi qua trọn vẹn, không qua base64');

console.log('Liên kết hỏng thì báo rõ, không tạo tệp rác');
maTraVe = 403;
r = G.docHoSo({ url_tep: 'https://kho.example/hethan', ten_file: 'x.pdf', text_doc: 'a' });
kiem(!r.ok && /403/.test(r.loi || ''), 'liên kết hết hạn báo đúng mã lỗi');
kiem(daTao.length === 1, 'không tạo tệp nào khi tải hỏng');
maTraVe = 200;

console.log('Đường base64 cũ vẫn chạy');
r = G.docHoSo({ b64: Buffer.from('xin chao').toString('base64'), ten_file: 'cu.pdf', mime: 'application/pdf', text_doc: 'a' });
kiem(r.ok && daTao[1].ten === 'cu.pdf', 'hồ sơ gửi kiểu cũ vẫn tạo được tệp');
r = G.docHoSo({ ten_file: 'trong.pdf', text_doc: 'a' });
kiem(!r.ok && /không có hồ sơ/i.test(r.loi || ''), 'không có hồ sơ nào thì báo lỗi, không ném exception');

// ---- Edge function: chỉ chuyển liên kết, và dọn kho sau khi xong ----
console.log('Edge kh-ghi');
const edge = doc('supabase/functions/kh-ghi/index.ts');
kiem(/kyTep\(sv,\s*'ho-so-chi',\s*dd,/.test(edge), 'tạo liên kết ký từ kho ho-so-chi (qua kyTep, địa chỉ công khai từ 2.16.1)');
kiem(/kyTep\(sv,\s*'ho-so-chi',\s*dd,\s*3600\)/.test(edge), 'liên kết sống 1 giờ');
kiem(/dd\.includes\('\.\.'\)/.test(edge), 'chặn đường dẫn có ".." (không cho với sang tệp khác)');
kiem(/storage\.from\('ho-so-chi'\)\.remove\(\[dd\]\)/.test(edge), 'xong thì xóa bản trên kho, không để phình');
kiem(edge.indexOf('remove([dd])') > edge.indexOf('if(!j.ok)return out({loi:j.loi||'), 'chỉ xóa SAU khi Apps Script báo thành công');

// ---- App: không còn gửi base64 cả tệp, và các mức dung lượng đã đồng bộ ----
console.log('App');
const kh = ['du_lieu', 'nghiep_vu', 'giao_dien'].map(f => doc('src/ke_hoach/' + f + '.js')).join('\n'), ap = doc('app.js'); // v219: Kế hoạch tách 3 lớp
kiem(/storage\.from\('ho-so-chi'\)\.upload\(duongDan, tep, \{ contentType: mime/.test(kh), 'Kế hoạch tải thẳng tệp lên kho (lớp dữ liệu)');
kiem(!/action:'doc'[^}]*\bb64\b\s*[,}]/.test(kh), "lời gọi 'doc' không còn trường b64");
kiem(/TEP_MAX = 25 \* 1024 \* 1024/.test(kh) && /TEP_MAX = 25 \* 1024 \* 1024/.test(doc('src/khung/nghiep_vu.js')) && /const \{TEP_MIME,duoiTep,kiemTep\}=NV/.test(ap), 'cả hai đường đều đặt mức 25 MB');
kiem(!/9e6/.test(kh), 'bỏ hết mức 9 MB cũ trong kh.js');
kiem(!/10 MB/.test(ap) && !/tối đa ~?10\s?MB/.test(kh), 'không còn chữ 10 MB sót lại cho người dùng đọc');
kiem(/kieuTep = /.test(kh) && /application\/vnd\.openxmlformats/.test(kh), 'suy kiểu tệp từ đuôi tên (Android hay trả file.type rỗng)');

// ---- doPost phải giữ đủ route, vì tệp này dán đè lên tệp chính của dự án ----
// (Đã một lần gửi anh Linh bản thiếu 5 route: dán đè là mất soạn văn bản, đối chiếu,
//  đồng bộ thuốc và sao lưu Drive. Bài này chặn chuyện đó tái diễn.)
console.log('doPost giữ đủ route của cả dự án');
const gs = docGs();
[['doc','đọc hồ sơ'],['bang','đọc bảng'],['gan_ma','gắn mã dòng'],['hoan','hoàn tác'],['dat','đặt số mục A']]
  .forEach(([a, t]) => kiem(new RegExp("b\\.action === '" + a + "'").test(gs), 'còn route ' + a + ' (' + t + ')'));
kiem(/vb_mau_lay[\s\S]{0,80}vbMauLay/.test(gs) && /luu_van_ban[\s\S]{0,80}luuVanBan/.test(gs), 'còn route soạn và lưu văn bản');
kiem(/\^dc_[\s\S]{0,80}dcRoute/.test(gs), 'còn route đối chiếu (dc_)');
kiem(/\^thuoc_[\s\S]{0,80}thuocRoute/.test(gs), 'còn route đồng bộ thuốc (thuoc_)');
kiem(/\^sl_[\s\S]{0,80}slRoute/.test(gs), 'còn route sao lưu Drive (sl_)');
kiem(/\^bc_[\s\S]{0,200}bcRoute/.test(gs), 'còn route báo cáo tuần (bc_) — gửi VP Công ty 15h thứ Năm');
kiem(/typeof \w+ === 'function'/.test(gs) && !/\^\w+_\/\.test\(b\.action\)\) return out\(\w+\(b\)\);/.test(gs),
  'mọi route sang tệp khác đều bọc typeof, thiếu tệp cũng không văng lỗi');
kiem(/b\.action && b\.action !== 'ghi'[\s\S]{0,160}Không rõ việc/.test(gs),
  'action lạ báo thẳng là không rõ việc, không rơi xuống ghi() rồi kêu "Dữ liệu sai"');
kiem((gs.match(/^const TOKEN/gm) || []).length === 1 && (gs.match(/^const TAB/gm) || []).length === 1,
  'TOKEN và TAB chỉ khai báo một lần (mọi tệp .gs dùng chung phạm vi biến)');

// ---- Mọi hàm doPost gọi tới đều phải có một tệp .gs trong repo định nghĩa nó ----
// (04/12: baocaotuan.gs chỉ tồn tại trên Apps Script, repo không có bản nào.)
console.log('Repo giữ đủ các tệp .gs mà doPost gọi tới');
const tepGs = fs.readdirSync(path.join(goc, 'apps-script')).filter(f => f.endsWith('.gs'));
const moiGs = tepGs.map(f => fs.readFileSync(path.join(goc, 'apps-script', f), 'utf8')).join('\n');
[['bcMau', 'báo cáo tuần — lấy mẫu'], ['bcGui', 'báo cáo tuần — gửi thư'],
 ['vbMauLay', 'soạn văn bản'], ['luuVanBan', 'lưu văn bản vào Drive'],
 ['dcRoute', 'đối chiếu hồ sơ'], ['thuocRoute', 'đồng bộ thuốc'], ['slRoute', 'sao lưu Drive']]
  .forEach(([h, t]) => kiem(new RegExp('function ' + h + '\\b').test(moiGs), 'repo có hàm ' + h + ' (' + t + ')'));
kiem((moiGs.match(/^function doPost/gm) || []).length === 1, 'chỉ một tệp khai doPost');
kiem((moiGs.match(/^const TOKEN/gm) || []).length === 1, 'chỉ một tệp khai TOKEN trong cả bộ .gs');

ket('tai_ho_so');

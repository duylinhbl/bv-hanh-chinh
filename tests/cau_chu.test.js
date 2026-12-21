// 2.3.0: câu chữ người dùng thấy theo văn phong phần mềm hành chính (không xưng hô, không emoji, không gạch dài).
// Rút mọi đoạn chữ tiếng Việt trong lớp giao diện và nghiệp vụ (bỏ chú thích), rồi soát từng mẫu cấm.
const fs = require('fs'), path = require('path');
const { kiem, ket } = require('./lib.js');
const goc = path.join(__dirname, '..');
const VN = /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i;
const tep = [];
for (const d of fs.readdirSync(path.join(goc, 'src'))) {
  const p = path.join(goc, 'src', d);
  if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) if (/^(giao_dien|nghiep_vu)\.js$/.test(f)) tep.push(d + '/' + f);
}
const chu = [];   // [tệp, đoạn chữ]
for (const f of tep) {
  let s = fs.readFileSync(path.join(goc, 'src', f), 'utf8');
  s = s.replace(/^\s*\/\/.*$/gm, '').replace(/([;,{}()\s])\/\/ [^\n]*/g, '$1').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of s.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    const t = m[2].replace(/\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '¤').replace(/<[^>]*>/g, '|');
    for (let x of t.split('|')) { x = x.trim(); if (x && VN.test(x)) chu.push([f, x]); }
  }
}
const soat = (re, ten) => { const sai = chu.filter(([, x]) => re.test(x)); kiem(!sai.length, ten + (sai.length ? ': ' + sai.slice(0, 4).map(([f, x]) => f + ' «' + x.slice(0, 60) + '»').join('; ') : '')); };

console.log('Câu chữ giao diện (' + chu.length + ' đoạn, ' + tep.length + ' tệp)');
kiem(chu.length > 500, 'rút được đủ câu chữ để soát');
soat(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u, 'không dùng emoji trong câu chữ');
soat(/ — /, 'không dùng gạch dài nối câu');
soat(/(^|[^\p{L}])[Bb]ạn([^\p{L}]|$)/u, 'không xưng "bạn"');
soat(/(^|[^\p{L}])(Bồ|anh\/chị)([^\p{L}]|$)/u, 'không xưng "bồ", "anh/chị"');
soat(/(^|[^\p{L}])[Tt]ôi([^\p{L}]|$)/u, 'không dùng "tôi" (Của tôi, Tôi giao)');
soat(/(^|[^\p{L}])app([^\p{L}]|$)/u, 'không gọi phần mềm là "app"');
soat(/(^|[^\p{L}])(nhé|nha|nhớ|đi nào)([^\p{L}]|$)/u, 'không dùng khẩu ngữ (nhé, nha, nhớ)');
soat(/(^|[^\p{L}])gõ([^\p{L}]|$)/u, 'dùng "nhập" thay cho "gõ"');

console.log('Các tên gọi chính');
const vg = fs.readFileSync(path.join(goc, 'src/viec/giao_dien.js'), 'utf8');
const kh = fs.readFileSync(path.join(goc, 'src/khung/giao_dien.js'), 'utf8');
kiem(/\['toi', 'Việc được giao'\], \['giao', 'Việc đã giao'\]/.test(vg), 'màn Việc: Việc được giao · Việc đã giao');
kiem(/>Hạn hoàn thành<\/label>/.test(vg) && /<label>Tên công việc<\/label>/.test(vg) && /<label>Người chủ trì/.test(vg), 'form giao việc: Tên công việc, Người chủ trì, Hạn hoàn thành');
kiem(/dang_lam:'Đang thực hiện'/.test(kh.replace(/\s/g, '')) || /'Đang thực hiện'/.test(kh), 'tình trạng việc: Đang thực hiện');
kiem(/Đề nghị gia hạn/.test(vg) && /Đồng ý gia hạn/.test(vg) && /Không đồng ý/.test(vg) && /Rút đề nghị/.test(vg), 'thẻ đề nghị gia hạn đủ nút');
kiem(/id="tviec"/.test(vg) && /id="lttv"/.test(vg) && /NV\.moTrangNam\(/.test(vg), 'danh sách việc theo năm có ô tìm và ô lọc (2.12.0: tìm, lọc theo từng trang)');
ket('cau_chu');

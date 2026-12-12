// Kiểm thử menu TRA CỨU (tracuu.js): đầu mối 4 nhánh + màn tra cứu ICD-10.
// Chạy: node tests/tra_cuu_menu.test.js   (cần playwright)
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua tra_cuu_menu: chưa cài playwright'); process.exit(0); }
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');

// ---- Đấu nối trong app ----
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
kiem(/<span>Tra cứu<\/span>/.test(app), 'nút điều hướng đổi nhãn thành "Tra cứu" (không còn là "Thuốc")');
kiem(/tc:\(\)=>window\.TRACUU\?TRACUU\.ve\(\):mo\(\['tracuu\.js'\],\(\)=>TRACUU\.ve\(\)\)/.test(app), "tab 'tc' mở menu Tra cứu (v220: 1 tệp tracuu.js gồm cả Thuốc)");
kiem(/'tracuu\.js'/.test(app) && /'tracuu\.min\.js'/.test(sw), 'tracuu.js được nạp khi mở Tra cứu và nằm trong cache của service worker');
kiem(/id="tlen"/.test(fs.readFileSync(path.join(root, 'src/tra_cuu/giao_dien.js'), 'utf8')), 'màn Thuốc có nút quay về menu Tra cứu');

const NGUON = [
  { ma_dm: 'icd10', ban: 'QĐ 4469/QĐ-BYT ngày 28/10/2020', cap_nhat: '2026-11-26T06:00:00Z', so_dong: 12239 },
  { ma_dm: 'thuoc', ban: 'Báo cáo DUC034 kỳ 28/08/2025–28/08/2026', cap_nhat: '2026-11-26T06:00:00Z', so_dong: 307 },
  { ma_dm: 'phac_do', ban: null, cap_nhat: null, so_dong: 0 },
  { ma_dm: 'quy_trinh_kt', ban: null, cap_nhat: null, so_dong: 0 },
];
const ICD = [
  { ma: 'I10', ten: 'Bệnh tăng huyết áp vô căn (nguyên phát)', ten_en: 'Essential (primary) hypertension', ten_nhom3: 'Bệnh tăng huyết áp vô căn', ten_chuong: 'Bệnh hệ tuần hoàn', huong_dan: null, k_chinh: false, k_kkhich: false, k_dung: false, tu_vong: false, nu: false, nam: false, kd: 'i10 i10 benh tang huyet ap vo can (nguyen phat)' },
  { ma: 'O80', ten: 'Đẻ thường một thai', ten_en: 'Single spontaneous delivery', ten_nhom3: 'Đẻ thường', ten_chuong: 'Thai nghén, sinh đẻ và hậu sản', huong_dan: null, k_chinh: false, k_kkhich: false, k_dung: true, tu_vong: false, nu: true, nam: false, kd: 'o80 o80 de thuong mot thai' },
  { ma: 'M49.31*', ten: 'Bệnh lý đốt sống do bệnh nhiễm trùng', ten_en: null, ten_nhom3: 'Bệnh đốt sống', ten_chuong: 'Bệnh hệ cơ xương khớp', huong_dan: null, k_chinh: true, k_kkhich: false, k_dung: false, tu_vong: false, nu: false, nam: false, kd: 'm49.31 benh ly dot song do benh nhiem trung' },
];
const HUY = [{ ma: 'A90', ten: 'Sốt Dengue (Dengue cổ điển)', nhom: 'Sốt virus do tiết túc truyền' }];

const stub = `
window.lastQ=null; window.daMoThuoc=false;
const NGUON=${JSON.stringify(NGUON)}, ICD=${JSON.stringify(ICD)}, HUY=${JSON.stringify(HUY)};
function q(t){
  const f={loc:[]};
  const api={ select(){return api}, order(){return api}, limit(n){f.gh=n;return api},
    ilike(c,v){f.loc.push(['ilike',c,v.replace(/%/g,'')]);return api},
    eq(c,v){f.loc.push(['eq',c,v]);return api},
    or(s){f.or=s;return api},
    then(res){
      if(t==='tra_cuu_nguon')return res({data:NGUON,error:null});
      if(t==='icd10_huy'){ let h=HUY.slice(); if(f.or&&!/a90/i.test(f.or))h=[]; return res({data:h,error:null}) }
      let d=ICD.slice();
      f.loc.forEach(([op,c,v])=>{
        if(op==='ilike')d=d.filter(r=>String(r[c]||'').includes(String(v)));
        if(op==='eq')d=d.filter(r=>r[c]===v);
      });
      window.lastQ={t,loc:f.loc,n:d.length};
      return res({data:d.slice(0,f.gh||999),error:null});
    }};
  return api;
}
window.BVAPP={sb:{from:q,rpc:()=>Promise.resolve({data:true,error:null})},
  $:s=>document.querySelector(s),
  esc:s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
  toast:()=>{}, ban:b=>b, me:{id:'u1',la_quan_tri:false,vai_tro:'nv'}};
`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<div id="app"><div id="nd"></div><div id="toast"></div></div>');
  await p.addScriptTag({ content: stub });
  await p.addScriptTag({ path: path.join(root, 'tracuu.js') });
  await p.evaluate(() => window.TRACUU.ve());

  // ---- Đầu mối ----
  await p.waitForSelector('[data-nh]');
  const nd = await p.textContent('#nd');
  kiem(/Tra cứu chuyên môn/.test(nd), 'menu Tra cứu mở được');
  ['ICD-10', 'Thuốc & BHYT', 'Phác đồ điều trị', 'Quy trình & danh mục kỹ thuật']
    .forEach(t => kiem(nd.includes(t), 'có nhánh ' + t));
  kiem((await p.$$('[data-nh]')).length === 2, 'chỉ hai nhánh đã có dữ liệu mới bấm được');
  kiem(/12\.239 mục/.test(nd) && /307 mục/.test(nd), 'mỗi nhánh hiện số mục, viết số kiểu Việt Nam (12.239)');
  kiem(/QĐ 4469\/QĐ-BYT/.test(nd) && /DUC034/.test(nd), 'mỗi nhánh ghi rõ NGUỒN dữ liệu');
  kiem((nd.match(/đang chờ phòng KHTH cung cấp/g) || []).length === 2, 'hai nhánh chưa có nói rõ đang chờ ai');
  kiem(await p.$('[data-nh="phac_do"]') === null, 'nhánh chưa có dữ liệu thì không bấm vào được');

  // ---- Sang nhánh Thuốc ----
  await p.click('[data-nh="thuoc"]');
  await p.waitForSelector('#tq', { timeout: 3000 }).catch(() => {});
  kiem(!!(await p.$('#tq')) && !!(await p.$('#tlen')), 'bấm nhánh Thuốc thì mở màn Thuốc (có nút quay về Tra cứu)');

  // ---- Nhánh ICD-10 ----
  await p.evaluate(() => window.TRACUU.ve());
  await p.waitForSelector('[data-nh="icd10"]');
  await p.click('[data-nh="icd10"]');
  await p.waitForSelector('#iq');
  kiem(/Tra cứu mã bệnh ICD-10/.test(await p.textContent('#nd')), 'mở được màn tra cứu ICD-10');
  kiem(/Nguồn: QĐ 4469\/QĐ-BYT/.test(await p.textContent('#nd')), 'màn ICD-10 ghi rõ đang dùng bản nào');

  // gõ không dấu
  await p.fill('#iq', 'tang huyet ap'); await p.click('#igo');
  await p.waitForFunction(() => /I10/.test(document.querySelector('#ikq').textContent), null, { timeout: 3000 });
  kiem(true, 'gõ không dấu "tang huyet ap" ra đúng I10');
  const q1 = await p.evaluate(() => window.lastQ);
  kiem(q1.t === 'icd10_2026' && q1.loc.some(x => x[0] === 'ilike' && x[1] === 'kd'),
    'tra trên danh mục TT 06/2026 (icd10_2026), tìm bằng cột kd trên máy chủ');
  const kq = await p.innerHTML('#ikq');
  kiem(/Essential \(primary\) hypertension/.test(kq), 'hiện kèm tên tiếng Anh của WHO');

  // sáu cờ quy tắc của TT 06/2026 — tra rỗng để ra đủ các mã mẫu
  await p.fill('#iq', ''); await p.click('#igo');
  await p.waitForFunction(() => /O80/.test(document.querySelector('#ikq').textContent), null, { timeout: 3000 });
  const kqc = await p.innerHTML('#ikq');
  kiem(/KHÔNG dùng — đã có mã 4–5 ký tự cụ thể hơn/.test(kqc) && /Chỉ\/chủ yếu ở nữ/.test(kqc),
    'hiện cờ quy tắc dùng mã (cột 24–29 của thông tư)');
  kiem(/KHÔNG được dùng làm bệnh chính/.test(kqc), 'cảnh báo mã không được dùng làm bệnh chính');

  // mã đã huỷ phải được cảnh báo, không im lặng báo "không tìm thấy"
  await p.fill('#iq', 'a90'); await p.press('#iq', 'Enter');
  await p.waitForFunction(() => /ĐÃ HUỶ/.test(document.querySelector('#ikq').textContent), null, { timeout: 3000 });
  const kq2 = await p.innerHTML('#ikq');
  kiem(/A90/.test(kq2) && /Sốt Dengue/.test(kq2), 'gõ mã cũ A90 thì báo rõ mã đã huỷ kèm tên bệnh');
  kiem(/06\/2026\/TT-BYT/.test(kq2) && /xuất toán/.test(kq2), 'nói rõ căn cứ huỷ và hậu quả nếu dùng tiếp');

  // lọc chỉ mã dùng được làm bệnh chính
  await p.fill('#iq', ''); await p.check('#ibc'); await p.click('#igo');
  await p.waitForFunction(() => window.lastQ && window.lastQ.loc.some(x => x[0] === 'eq'), null, { timeout: 3000 });
  const q2 = await p.evaluate(() => window.lastQ);
  kiem(q2.loc.some(x => x[0] === 'eq' && x[1] === 'k_chinh' && x[2] === false)
    && q2.loc.some(x => x[0] === 'eq' && x[1] === 'k_dung' && x[2] === false),
    'lọc "chỉ mã dùng được làm bệnh chính" loại cả mã cấm lẫn mã có mã cụ thể hơn');

  // quay về đầu mối
  await p.click('#tcve');
  await p.waitForSelector('[data-nh]');
  kiem(/Tra cứu chuyên môn/.test(await p.textContent('#nd')), 'nút ← Tra cứu quay về đầu mối');

  kiem(errs.length === 0, 'không có lỗi JS: ' + errs.join(' | '));
  await b.close(); ket('tra_cuu_menu');
})();

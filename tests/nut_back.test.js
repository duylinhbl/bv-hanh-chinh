// Nút Back của điện thoại: đóng màn con trước, hết màn con mới đổi tab.
// Anh Linh 09/12: "Nút back trên đt nó back luôn về menu trước chứ ko back ra trang
// trước khi mình thao tác" — mở chi tiết một việc rồi bấm Back là nhảy sang tab khác,
// mất màn đang xem. Lý do: chỉ đổi TAB mới ghi vào lịch sử trình duyệt.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua nut_back: chưa cài playwright'); process.exit(0); }
const path = require('path'), root = path.join(__dirname, '..');
const ngay = d => new Date(Date.now() + d * 864e5).toISOString();

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 800 } });
  const errs = []; p.on('pageerror', e => { if (!/ServiceWorker|sw\.js/i.test(e.message)) errs.push(e.message); });
  await p.route('https://app.test/**', r => r.request().url() === 'https://app.test/'
    ? r.fulfill({ contentType: 'text/html', body: '<div id="app"><div id="nd"></div></div><nav><button data-t="toi"></button><button data-t="tb"></button></nav><div id="toast"></div>' })
    : r.fulfill({ status: 404, body: '' }));
  await p.goto('https://app.test/');
  await p.addScriptTag({ content: `
    window.BV={URL:'x',KEY:'y',VAPID:'z'};
    const V=[{id:'a',tieu_de:'Việc để bấm vào',han:${JSON.stringify(ngay(1))},trang_thai:'dang_lam',nguoi_nhan:'u1',nguoi_giao:'u2'}];
    const T={viec:V,cap_nhat_hien_trang:[],thong_bao:[],thong_bao_nguoi_nhan:[],van_ban_viec:[],
      nguoi_dung:[{id:'u1',ho_ten:'Nhân Viên',auth_id:'a',vai_tro:'nhan_vien'},{id:'u2',ho_ten:'Sếp'}],
      danh_ba:[{id:'u2',ho_ten:'Sếp'}],khoa_phong:[]};
    const q=t=>{const st={};const p=new Proxy(function(){},{get(_,k){
      if(k==='then')return res=>res({data:st.single?(T[t]||[])[0]:(T[t]||[]),error:null});
      if(k==='single'||k==='maybeSingle')return()=>{st.single=true;return p};
      return()=>p}});return p};
    window.supabase={createClient:()=>({from:q,rpc:async()=>({data:null}),channel:()=>q('x'),removeChannel(){},
      functions:{invoke:async()=>({data:{}})},
      auth:{getSession:async()=>({data:{session:{user:{id:'a'}}}}),signOut:async()=>{}},
      storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'about:blank'}})})}})};` });
  await p.addScriptTag({ path: path.join(root, 'viec.js') });   // v215: màn Việc tách ra src/viec/ (gói viec.js)
  await p.addScriptTag({ path: path.join(root, 'thongbao.js') });   // v216: màn Thông báo (src/thong_bao/)
  await p.addScriptTag({ path: path.join(root, 'app.js') });
  await p.waitForFunction(() => window.BVAPP && window.BVAPP.me, null, { timeout: 5000 });

  const dangO = () => p.evaluate(() => ({
    hash: location.hash, sau: window.BVAPP.lichSu().sau,   // v224: số màn con đang chồng
    coDS: !!document.querySelector('.vr[data-id]'),
    nd: document.querySelector('#nd').textContent.slice(0, 120)
  }));

  await p.evaluate(() => window.BVAPP.veTab('toi'));
  await p.waitForSelector('.vr[data-id]', { timeout: 5000 });
  const ds = await dangO();
  kiem(ds.coDS && ds.hash === '#toi', 'bắt đầu ở danh sách việc');

  // Mở chi tiết một việc
  await p.click('.vr[data-id]');
  await p.waitForFunction(() => !document.querySelector('.vr[data-id]'), null, { timeout: 5000 });
  const ct = await dangO();
  kiem(ct.sau === 1, 'mở chi tiết việc thì đẩy thêm một bước lịch sử');
  kiem(ct.hash === '#toi', 'vẫn đang ở tab Việc');

  // Back lần 1: phải quay về DANH SÁCH, không đổi tab
  await p.goBack();
  await p.waitForFunction(() => !!document.querySelector('.vr[data-id]'), null, { timeout: 5000 });
  const sau1 = await dangO();
  kiem(sau1.coDS, 'Back lần 1 đóng chi tiết, trả về đúng danh sách vừa rời');
  kiem(sau1.hash === '#toi', 'Back lần 1 KHÔNG nhảy sang tab khác');
  kiem(sau1.sau === 0, 'hết màn con thì về mức gốc của tab');

  // Đổi tab rồi Back: lúc này mới được đổi tab
  await p.evaluate(() => window.BVAPP.veTab('tb'));
  await p.waitForFunction(() => location.hash === '#tb', null, { timeout: 5000 });
  await p.goBack();
  await p.waitForFunction(() => location.hash === '#toi', null, { timeout: 5000 });
  kiem(true, 'hết màn con thì Back mới đổi tab như cũ');

  // v224 — anh Linh 12/12: "nút back trên đt vẫn sai, ko về trang trước, nó về đâu ấy".
  // (1) Mở chi tiết, sang tab khác, Back: phải về lại ĐÚNG chi tiết vừa rời (trước v224 chỉ vẽ gốc tab,
  //     Back lần sau "không ăn").
  await p.click('nav button[data-t="toi"]').catch(() => p.evaluate(() => window.BVAPP.veTab('toi')));
  await p.waitForSelector('.vr[data-id]', { timeout: 5000 });
  await p.click('.vr[data-id]');
  await p.waitForFunction(() => !document.querySelector('.vr[data-id]'), null, { timeout: 5000 });
  await p.evaluate(() => window.BVAPP.veTab('tb'));
  await p.waitForFunction(() => location.hash === '#tb', null, { timeout: 5000 });
  await p.goBack();
  await p.waitForFunction(() => location.hash === '#toi' && window.BVAPP.lichSu().sau === 1, null, { timeout: 5000 });
  await p.waitForFunction(() => !document.querySelector('.vr[data-id]') && /Quay lại/.test(document.querySelector('#nd').textContent), null, { timeout: 5000 });
  kiem(true, 'sang tab khác rồi Back: về lại đúng màn chi tiết vừa rời');
  await p.goBack();
  await p.waitForSelector('.vr[data-id]', { timeout: 5000 });
  kiem((await dangO()).sau === 0, 'Back tiếp: về danh sách, không đứng im');

  // (2) Hộp thoại đang mở: Back chỉ đóng hộp, màn dưới giữ nguyên
  const truocHop = await dangO();
  await p.evaluate(() => { window.KQHOP = 'chua'; window.BVAPP.hop('Thử', ['dòng'], [['OK', '', true]]).then(v => window.KQHOP = v); });
  await p.waitForSelector('#hopnen', { timeout: 3000 });
  await p.goBack();
  await p.waitForFunction(() => !document.querySelector('#hopnen'), null, { timeout: 3000 });
  const sauHop = await dangO();
  kiem(sauHop.hash === truocHop.hash && sauHop.coDS && sauHop.sau === truocHop.sau, 'Back khi hộp thoại mở: chỉ đóng hộp, màn dưới giữ nguyên');
  kiem(await p.evaluate(() => window.KQHOP) === null, 'Back đóng hộp thoại như bấm Huỷ (không coi là đồng ý)');
  // Khung xem tệp (.vw) cũng vậy
  await p.evaluate(() => { const o = document.createElement('div'); o.className = 'vw'; o.innerHTML = '<div class="vwh"><b>Tệp</b><span><button class="sec" id="vwx">✕ Đóng</button></span></div>'; document.body.appendChild(o); o.querySelector('#vwx').onclick = () => { window.DONGVW = 1; o.remove(); }; });
  await p.goBack();
  await p.waitForFunction(() => !document.querySelector('.vw'), null, { timeout: 3000 });
  kiem(await p.evaluate(() => window.DONGVW === 1) && (await dangO()).coDS, 'Back khi đang xem tệp: đóng khung xem bằng chính nút Đóng, màn dưới giữ nguyên');

  // (3) Ở gốc: lùi hết thì không thoát nhầm — về gốc tab Việc rồi mới nhắc "bấm lần nữa để thoát"
  await p.evaluate(() => window.BVAPP.veTab('tb'));
  for (let i = 0; i < 12 && !(await p.evaluate(() => (history.state || {}).goc)); i++) await p.goBack();
  kiem(await p.evaluate(() => !!(history.state || {}).goc), 'lùi hết thì tới mục gốc của app (vẫn còn trong app)');
  await p.waitForFunction(() => /lần nữa để thoát/.test(document.querySelector('#toast').textContent), null, { timeout: 3000 }).catch(() => {});
  const goc = await p.evaluate(() => ({ t: document.querySelector('#toast').textContent, hash: location.hash, tab: window.BVAPP.lichSu().tab }));
  kiem(goc.tab === 'toi', 'ở mục gốc app đứng ở tab Việc');
  kiem(/lần nữa để thoát/.test(goc.t), 'ở gốc tab Việc, Back nhắc "bấm lần nữa để thoát" thay vì thoát ngay');

  // Vẽ lại chính màn đang mở (sau một thao tác) không được đẻ thêm bước lịch sử
  const src = require('fs').readFileSync(path.join(root, 'app.js'), 'utf8');
  const lamMoi = src.split('\n').filter(l => /toast\(/.test(l) && /\bchiTiet\(/.test(l) && !/moMan/.test(l));
  kiem(lamMoi.length === 0,
    'làm mới màn sau một thao tác gọi hàm vẽ, không gọi hàm đẩy lịch sử' +
    (lamMoi.length ? ' — còn: ' + lamMoi[0].trim().slice(0, 70) : ''));

  // Các mô-đun khác cũng phải dùng chung cơ chế
  const vpp = require('fs').readFileSync(path.join(root, 'vpp.js'), 'utf8');
  const tra = require('fs').readFileSync(path.join(root, 'tracuu.js'), 'utf8');
  kiem(/moMan\(\(\) ?=> ?veXemDon\(/.test(vpp), 'màn xem đơn vật tư cũng là một bước lịch sử');
  kiem(/moMan\(\(\) ?=> ?veIcd\(\)\)/.test(tra), 'màn tra ICD-10 cũng là một bước lịch sử');
  kiem(/BVAPP=\{[^}]*\bmoMan\b/.test(src), 'moMan xuất qua BVAPP cho các mô-đun dùng');
  // v224: các màn con khác cũng đi qua moMan, nút Quay lại lùi đúng 1 bước
  const lt = require('fs').readFileSync(path.join(root, 'lich.js'), 'utf8');
  const ctj = require('fs').readFileSync(path.join(root, 'ct.js'), 'utf8');
  const kh = require('fs').readFileSync(path.join(root, 'kh.js'), 'utf8');
  const tk = require('fs').readFileSync(path.join(root, 'nd.js'), 'utf8');
  kiem(/moMan\(\(\) => formDoi\(/.test(lt) && /moMan\(\(\) => soan\(/.test(lt) && /moMan\(\(\) => xem\(/.test(lt) && /moMan\(\(\) => kyMoi\(/.test(lt), 'Lịch trực: Đổi trực, Tạo/Sửa/Xem kỳ đều là bước lịch sử');
  kiem(!/#lui"\)\.onclick = ve;/.test(lt) && !/'#lui'\)\.onclick = ve;/.test(lt), 'Lịch trực: nút Quay lại không vẽ thẳng màn chính nữa');
  kiem(/moMan\(\(\) => form\(null\)\)/.test(ctj), 'Lịch công tác: form thêm/sửa là bước lịch sử');
  kiem(/moMan\(veNhap\)/.test(kh) && /moMan\(veMucA\)/.test(kh), 'Kế hoạch: Nhập số, Mục A là bước lịch sử');
  kiem(/moMan\(\(\) => \w+\(\)\.moTep\(\[["']vpp\.js["']\], \(\) => window\.VPP\.qt\(\)\)\)/.test(tk), 'Tôi → Quản lý kỳ vật tư là bước lịch sử');
  kiem(/moMan\(\(\) => veThuoc\(\)\)/.test(tra) && /moMan\(\(\) => chiTietThuoc\d*\(/.test(tra), 'Tra thuốc + chi tiết thuốc là bước lịch sử');

  kiem(errs.length === 0, 'không có lỗi JS' + (errs.length ? ': ' + errs[0] : ''));
  await b.close();
  ket('nut_back');
})();

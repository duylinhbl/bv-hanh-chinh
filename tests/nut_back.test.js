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
    hash: location.hash, sau: (history.state || {}).sau || 0,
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

  kiem(errs.length === 0, 'không có lỗi JS' + (errs.length ? ': ' + errs[0] : ''));
  await b.close();
  ket('nut_back');
})();

// Kiểm thử danh sách việc: màn Việc chỉ hiện 3 ngày, màn Giao chỉ hiện 1 tháng, và list theo hạn cả năm
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua ds_viec: chưa cài playwright'); process.exit(0); }
const path = require('path'), root = path.join(__dirname, '..');
const ngay = d => new Date(Date.now() + d * 864e5).toISOString();
// Việc "hạn xa" phải rơi vào NĂM NAY, nếu không bảng năm (lọc theo năm chọn) sẽ thiếu nó
// và bài kiểm thử sẽ đỏ oan mỗi khi chạy gần cuối năm.
const cuoiNam = new Date(new Date().getFullYear(), 11, 31, 12).getTime();
const xa = n => new Date(Math.min(Date.now() + n * 864e5, cuoiNam)).toISOString();
// 1.0.0: đầu tháng 01 việc "đã xong 20 ngày trước" và việc tạo hôm qua rơi sang năm trước, bảng năm thiếu chúng (đỏ oan 01/01/2027).
const dauNam = new Date(new Date().getFullYear(), 0, 1, 0, 5).getTime();
const gan = n => new Date(Math.max(Date.now() + n * 864e5, dauNam)).toISOString();
// Số việc giả có năm (theo hạn, chưa có hạn thì ngày tạo) trùng năm nay: cuối năm, việc hạn 10 ngày nữa sang năm sau.
const SO_NAM = [ngay(-2), ngay(1), ngay(10), xa(40), gan(-20), gan(-1)].filter(x => new Date(x).getFullYear() === new Date().getFullYear()).length;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 800 } });
  const errs = []; p.on('pageerror', e => { if (!/ServiceWorker|sw\.js/i.test(e.message)) errs.push(e.message); });
  await p.route('https://app.test/**', r => r.request().url() === 'https://app.test/' ? r.fulfill({ contentType: 'text/html', body: '<div id="app"><div id="nd"></div></div><nav><button data-t="toi"></button><button data-t="giao"></button></nav><div id="toast"></div>' }) : r.fulfill({ status: 404, body: '' }));
  await p.goto('https://app.test/');
  await p.addScriptTag({ content: `
    window.BV={URL:'x',KEY:'y',VAPID:'z'};
    const V=[
      {id:'a',tieu_de:'Quá hạn rồi',han:${JSON.stringify(ngay(-2))},trang_thai:'dang_lam',nguoi_nhan:'u1',nguoi_giao:'u2'},
      {id:'b',tieu_de:'Hạn ngày mai',han:${JSON.stringify(ngay(1))},trang_thai:'moi',nguoi_nhan:'u1',nguoi_giao:'u2'},
      {id:'c',tieu_de:'Hạn 10 ngày nữa',han:${JSON.stringify(ngay(10))},trang_thai:'moi',nguoi_nhan:'u1',nguoi_giao:'u2'},
      {id:'d',tieu_de:'Hạn 40 ngày nữa',han:${JSON.stringify(xa(40))},trang_thai:'moi',nguoi_nhan:'u1',nguoi_giao:'u2'},
      {id:'f',tieu_de:'Việc đã xong',han:${JSON.stringify(gan(-20))},trang_thai:'da_dong',nguoi_nhan:'u1',nguoi_giao:'u2'},
      {id:'e',tieu_de:'Việc chưa có hạn',han:null,tao_luc:${JSON.stringify(gan(-1))},trang_thai:'moi',nguoi_nhan:'u1',nguoi_giao:'u2'}];
    const T={viec:V,nguoi_dung:[{id:'u1',ho_ten:'Nhân Viên',auth_id:'a',vai_tro:'nhan_vien'},{id:'u2',ho_ten:'Sếp'}],danh_ba:[],khoa_phong:[]};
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

  await p.evaluate(() => window.BVAPP.veTab('toi'));
  await p.waitForSelector('.tb tbody tr', { timeout: 5000 });
  let trai = await p.textContent('.hai>div'), phai = await p.textContent('#bnam');
  kiem(/Quá hạn rồi/.test(trai) && /Hạn ngày mai/.test(trai) && /Việc chưa có hạn/.test(trai), 'màn Việc: hiện việc quá hạn, tới hạn trong 3 ngày và việc chưa có hạn');
  // Ba ngày cuối năm, việc "hạn 40 ngày" bị kéo về 31/12 nên rơi vào cửa sổ 3 ngày: tính theo hạn thật, không đỏ oan.
  const XA_GAN = new Date(xa(40)).getTime() - Date.now() <= 3 * 864e5;
  kiem(!/Hạn 10 ngày nữa/.test(trai) && (XA_GAN || !/Hạn 40 ngày nữa/.test(trai)), 'màn Việc: giấu việc có hạn xa hơn 3 ngày');
  // Chỉ còn một dòng ngắn "còn N việc ở danh sách theo năm"; anh Linh yêu cầu bỏ chú thích dài (v126).
  kiem(new RegExp('còn ' + (XA_GAN ? 1 : 2) + ' việc ở danh sách theo năm').test(trai.replace(/\s+/g, ' ')), 'màn Việc: báo ngắn gọn còn bao nhiêu việc chưa hiện');
  kiem(!/Đang hiện tối đa/.test(trai), 'màn Việc: không còn câu chú thích dài');
  const cot = await p.$$eval('.tb thead th', ts => ts.map(x => x.textContent));
  kiem(cot.join('|') === 'STT|Nội dung|Hạn hoàn thành|Tình trạng', 'bảng năm đủ 4 cột STT, Nội dung, Hạn hoàn thành, Tình trạng');
  let hang = await p.$$eval('.tb tbody tr', rs => rs.map(r => [...r.children].map(c => c.textContent)));
  kiem(hang.length === SO_NAM && hang[0][0] === '1' && hang[SO_NAM - 1][0] === String(SO_NAM), `bảng năm liệt kê đủ ${SO_NAM} việc trong năm, có đánh số thứ tự`);
  kiem(hang.some(r => /Hạn 40 ngày nữa/.test(r[1])) && hang.some(r => /Việc đã xong/.test(r[1]) && /Hoàn thành/.test(r[3])), 'bảng năm có cả việc hạn xa và việc đã hoàn thành kèm tình trạng');
  kiem(hang.some(r => /Chưa có hạn/.test(r[2])), 'việc không có hạn ghi rõ "Chưa có hạn" ở cột Hạn hoàn thành');
  kiem(!/chưa có việc nào/.test(phai), 'không liệt kê các tháng trống');
  kiem(await p.$('#dshan') === null, 'bỏ nút phải bấm mới xem được danh sách');
  const tieu = await p.$$eval('.hai>div:first-child .vr h3', es => es.map(e => e.textContent));
  kiem(tieu.indexOf('Quá hạn rồi') < tieu.indexOf('Hạn ngày mai') && tieu.indexOf('Hạn ngày mai') < tieu.indexOf('Việc chưa có hạn'), 'thẻ việc xếp theo hạn gần nhất lên trước, việc chưa có hạn xuống cuối');
  kiem(tieu.length <= 6, 'không đổ quá 6 thẻ việc ra màn hình');

  // Nhân viên thường không có hai mục chọn; đổi vai rồi vẽ lại để thử đường bấm.
  kiem(await p.$('[data-xem]') === null, 'nhân viên thường không thấy mục chọn Việc đã giao');
  await p.evaluate(() => { window.BVAPP.me.vai_tro = 'truong_khoa'; window.BVAPP.me.quyen = ['quan_ly_khoa']; window.BVAPP.veTab('toi') });
  await p.waitForSelector('[data-xem="giao"]', { timeout: 5000 });
  kiem(await p.$eval('[data-xem="toi"]', e => e.classList.contains('on')), 'đang ở Việc được giao thì mục đó nổi lên');
  await p.click('[data-xem="giao"]'); await p.waitForTimeout(300);
  kiem(await p.$eval('[data-xem="giao"]', e => e.getAttribute('aria-selected')) === 'true',
    'bấm Việc đã giao thì chuyển sang danh sách việc đã giao');
  kiem(await p.$eval('nav button[data-t="toi"]', e => e.classList.contains('on')),
    'xem việc mình giao thì nút Việc dưới thanh vẫn sáng');

  await p.evaluate(() => window.BVAPP.veTab('giao'));
  await p.waitForSelector('.tb tbody tr', { timeout: 5000 });
  trai = await p.textContent('.hai>div');
  // Cuối năm việc "40 ngày nữa" bị kẹp về 31/12, có khi còn dưới 7 ngày (vd ngày 25/12): khi đó nó được hiện là đúng.
  const xaGan = new Date(xa(40)).getTime() - Date.now() < 7 * 864e5;
  kiem(!/Hạn 10 ngày nữa/.test(trai) && (xaGan || !/Hạn 40 ngày nữa/.test(trai)) && /Hạn ngày mai/.test(trai), 'màn Giao: chỉ hiện việc tới hạn trong 7 ngày');
  hang = await p.$$eval('.tb tbody tr', rs => rs.length);
  kiem(hang === SO_NAM, 'màn Giao cũng có bảng cả năm bên cạnh');
  await p.click('.tb tbody tr'); await p.waitForTimeout(200);
  kiem(await p.$('.tb') === null, 'bấm một dòng trong bảng thì mở chi tiết việc');
  kiem(errs.length === 0, 'không có lỗi JS' + (errs.length ? ': ' + errs[0] : ''));
  if (process.env.SHOT) { await p.addStyleTag({ path: path.join(root, 'style.css') });
    const chup = async (ten, w, h, lam) => { await p.setViewportSize({ width: w, height: h }); await lam(); await p.waitForTimeout(400); await p.screenshot({ path: process.env.SHOT + '-' + ten + '.png' }); };
    const tab = t => p.evaluate(x => window.BVAPP.veTab(x), t);
    await chup('dt-viec', 400, 800, () => tab('toi'));
    await chup('pc-viec', 1920, 950, () => tab('toi'));
    await chup('pc-giao', 1920, 950, () => tab('giao'));
    await chup('pc-moi', 1920, 950, () => tab('moi'));
    await chup('pc-tk', 1920, 950, () => tab('tk'));
    await chup('pc-tin', 1920, 950, () => tab('tb'));
    await chup('pc-ct', 1920, 950, async () => { await tab('toi'); await p.waitForSelector('.vr'); await p.click('.vr'); });
  }
  await b.close(); ket('ds_viec');
})();

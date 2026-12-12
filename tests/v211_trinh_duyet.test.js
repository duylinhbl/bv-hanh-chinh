// v211: chạy BẢN THU GỌN (app.min.js) trên Chromium thật với máy chủ giả, kiểm đường mở app mới:
// vẽ ngay từ bản lưu, một lượt khoi_dong, cập nhật lại khi máy chủ khác bản lưu, bản lưu của người khác
// không được dùng, đăng xuất xoá bản lưu, và không có lỗi trang nào. Không có playwright/Chromium thì bỏ qua.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua v211_trinh_duyet: chưa cài playwright'); process.exit(0); }
const path = require('path'), root = path.join(__dirname, '..');
const KHUNG = '<div id="app"></div><div id="toast"></div>';
const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', vai_tro: 'nhan_vien', hoat_dong: true, khoa_phong_id: null };
const viec = t => ({ id: 'v-' + t, tieu_de: t, han: new Date(Date.now() + 864e5).toISOString(), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' });
// Máy chủ giả: ghi lại mọi lượt hỏi; getSession chờ `tre` ms để thấy màn đã vẽ TRƯỚC khi có phiên.
const gia = (tre, kd) => `
  window.BV={URL:'https://x.supabase.co',KEY:'k',VAPID:'z'};window.GOI=[];
  const KD=${JSON.stringify(kd)};
  const q=t=>{GOI.push('from:'+t);const st={};const p=new Proxy(function(){},{get(_,k){
    if(k==='then')return res=>res({data:st.single?null:[],error:null,count:0});
    if(k==='single'||k==='maybeSingle')return()=>{st.single=true;return p};
    return()=>p}});return p};
  window.supabase={createClient:()=>({from:q,
    rpc:async n=>{GOI.push('rpc:'+n);await new Promise(r=>setTimeout(r,50));return n==='khoi_dong'?{data:KD,error:null}:{data:null,error:null}},
    functions:{invoke:async()=>({data:{}})},
    auth:{getSession:async()=>{await new Promise(r=>setTimeout(r,${tre}));return{data:{session:{user:{id:'a1'}}},error:null}},
          signOut:async()=>{GOI.push('signOut')},signInWithPassword:async()=>({error:null})},
    storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'about:blank'}}),createSignedUrls:async()=>({data:[]})})}})};`;
async function mo(b, { luu, tre = 1500, kd }) {
  const p = await b.newPage({ viewport: { width: 400, height: 800 } });
  const loi = []; p.on('pageerror', e => { if (!/ServiceWorker|sw\.js/i.test(e.message)) loi.push(e.message) });
  await p.route('https://app.test/**', r => r.request().url() === 'https://app.test/' ? r.fulfill({ contentType: 'text/html', body: KHUNG }) : r.fulfill({ status: 404, body: '' }));
  await p.goto('https://app.test/');
  if (luu) await p.evaluate(l => { for (const [k, v] of Object.entries(l)) localStorage.setItem(k, JSON.stringify(v)) }, luu);
  await p.addScriptTag({ content: gia(tre, kd) });
  await p.addScriptTag({ path: path.join(root, 'viec.min.js') });   // v215
  await p.addScriptTag({ path: path.join(root, 'nd.min.js') });     // v218: tab Tài khoản (nút Đăng xuất)
  await p.addScriptTag({ path: path.join(root, 'app.min.js') });
  return { p, loi };
}
(async () => {
  const b = await chromium.launch();
  const kdMoi = { me: { ...me, khoa_phong: null }, viec: [viec('Việc mới từ máy chủ')], ph: [], dem: 3 };
  const tok = { 'sb-x-auth-token': { user: { id: 'a1' } }, bv_danhba_v1: [{ id: 'u1', ho_ten: 'Nguyễn Văn Thử' }, { id: 'u2', ho_ten: 'Sếp' }] };

  // 1. Có bản lưu đúng người: vẽ ngay, rồi cập nhật theo máy chủ
  let { p, loi } = await mo(b, { luu: { ...tok, bv_khoi_v1: { uid: 'a1', me: { ...me, khoa_phong: null }, viec: [viec('Việc đã lưu trên máy')], ph: [], dem: 1 } }, kd: kdMoi });
  await p.waitForSelector('#nd', { timeout: 1000 }).catch(() => {});
  const som = await p.textContent('#nd').catch(() => '');
  kiem(/Việc đã lưu trên máy/.test(som || ''), 'có bản lưu: màn Việc hiện ngay, chưa chờ phiên đăng nhập (1,5 giây)');
  await p.waitForFunction(() => /Việc mới từ máy chủ/.test(document.querySelector('#nd').textContent), null, { timeout: 5000 }).catch(() => {});
  kiem(/Việc mới từ máy chủ/.test(await p.textContent('#nd')), 'máy chủ trả khác bản lưu thì vẽ lại theo máy chủ');
  kiem((await p.textContent('#dem')).trim() === '3', 'số tin chưa đọc lấy từ khoi_dong');
  let goi = await p.evaluate(() => GOI);
  kiem(goi.filter(x => x === 'rpc:khoi_dong').length === 1 && !goi.includes('from:viec') && !goi.includes('from:nguoi_dung') && !goi.includes('from:thong_bao_nguoi_nhan'),
    'mở app chỉ hỏi máy chủ 1 lượt khoi_dong (không hỏi lẻ việc, hồ sơ, đếm tin)');
  const luu = await p.evaluate(() => JSON.parse(localStorage.getItem('bv_khoi_v1')));
  kiem(luu && luu.uid === 'a1' && luu.viec[0].tieu_de === 'Việc mới từ máy chủ', 'bản lưu cập nhật theo lần hỏi mới');
  // đăng xuất xoá bản lưu
  await p.evaluate(() => window.BVAPP.veTab('tk'));
  await p.waitForSelector('#ra', { timeout: 5000 }).catch(() => {});
  if (await p.$('#ra')) { await p.click('#ra'); await p.waitForTimeout(300) }
  kiem(await p.evaluate(() => localStorage.getItem('bv_khoi_v1') === null && localStorage.getItem('bv_danhba_v1') === null), 'đăng xuất xoá bản lưu trên máy');
  kiem(loi.length === 0, 'bản thu gọn chạy không lỗi trang' + (loi.length ? ': ' + loi.join(' | ') : ''));
  await p.close();

  // 2. Bản lưu của NGƯỜI KHÁC: không được hiện
  ({ p, loi } = await mo(b, { luu: { ...tok, bv_khoi_v1: { uid: 'nguoi-khac', me: { ...me, ho_ten: 'Người Khác' }, viec: [viec('Việc của người khác')], ph: [], dem: 0 } }, kd: kdMoi }));
  await p.waitForTimeout(500);
  kiem(!/Việc của người khác/.test(await p.evaluate(() => document.body.textContent)), 'bản lưu của người khác không bao giờ được hiện');
  await p.waitForFunction(() => document.querySelector('#nd') && /Việc mới từ máy chủ/.test(document.querySelector('#nd').textContent), null, { timeout: 5000 }).catch(() => {});
  kiem(/Việc mới từ máy chủ/.test(await p.evaluate(() => document.body.textContent)), 'rồi vẽ đúng dữ liệu của người đang đăng nhập');
  kiem(loi.length === 0, 'không lỗi trang' + (loi.length ? ': ' + loi.join(' | ') : ''));
  await p.close();

  // 3. Máy chưa có bản lưu: 1 lượt khoi_dong rồi vẽ
  ({ p, loi } = await mo(b, { luu: tok, tre: 10, kd: kdMoi }));
  await p.waitForFunction(() => document.querySelector('#nd') && /Việc mới từ máy chủ/.test(document.querySelector('#nd').textContent), null, { timeout: 5000 }).catch(() => {});
  goi = await p.evaluate(() => GOI);
  kiem(/Việc mới từ máy chủ/.test(await p.textContent('#nd').catch(() => '')) && goi.filter(x => x === 'rpc:khoi_dong').length === 1 && !goi.includes('from:viec'), 'máy mới: 1 lượt khoi_dong là đủ vẽ màn Việc');
  kiem(loi.length === 0, 'không lỗi trang' + (loi.length ? ': ' + loi.join(' | ') : ''));
  await p.close();

  // 4. Hàm khoi_dong trả rỗng (chưa có / không có hồ sơ): lùi về hỏi hồ sơ rồi mới đăng xuất
  ({ p, loi } = await mo(b, { luu: tok, tre: 10, kd: null }));
  await p.waitForTimeout(800);
  goi = await p.evaluate(() => GOI);
  kiem(goi.includes('from:nguoi_dung') && goi.includes('signOut'), 'khoi_dong rỗng: hỏi lại hồ sơ kiểu cũ, không có thì mới đăng xuất');
  await p.close();
  await b.close();
  ket('v211_trinh_duyet');
})().catch(e => { console.error(e); process.exit(1) });

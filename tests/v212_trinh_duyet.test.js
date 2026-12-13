// v212: kiểm lỗi thật của v211 — mở app thẳng vào tab Lịch (#ct) khi có bản lưu thì màn trắng, vì app vẽ
// trước khi lich.min.js / ct.min.js (defer) chạy. Ở đây nạp đúng thứ tự thẻ <script defer> như index.html,
// rồi mở LẦN LƯỢT mọi tab với bản thu gọn. Phần 2: chạy máy chủ thật trên localhost, cài bản cũ v210
// (lấy từ git) cho service worker giữ, rồi đưa bản mới lên và đếm số lần tải lại để máy nhận bản mới.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua v212_trinh_duyet: chưa cài playwright'); process.exit(0); }
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { execSync } = require('child_process');
const root = path.join(__dirname, '..');
const BAN = fs.readFileSync(path.join(root, 'app.js'), 'utf8').match(/const BAN='([\d.]+)'/)[1];
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const defers = [...idx.matchAll(/<script defer src="([^"?]+)/g)].map(m => m[1]).filter(f => !/supabase|config/.test(f));
const LOAI = { js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8', html: 'text/html; charset=utf-8', json: 'application/json', png: 'image/png', svg: 'image/svg+xml' };
const vt = n => ({ id: 'v' + n, tieu_de: 'Việc ' + n, han: new Date(Date.now() + 864e5).toISOString(), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' });
const gia = (me, gop) => `window.BV={URL:'https://x.supabase.co',KEY:'k',VAPID:'z'};window.GOI=[];const GOP=${gop?'true':'false'};
  const KD={me:${JSON.stringify(me)},viec:[${JSON.stringify(vt(1))}],ph:[],dem:2};
  const q=t=>{GOI.push('from:'+t);const st={};const p=new Proxy(function(){},{get(_,k){
    if(k==='then')return res=>res({data:st.single?null:[],error:null,count:0});
    if(k==='single'||k==='maybeSingle')return()=>{st.single=true;return p};return()=>p}});return p};
  window.supabase={createClient:()=>({from:q,rpc:async n=>{GOI.push('rpc:'+n);if(n==='khoi_dong')return{data:KD,error:null};
      if(GOP&&n==='lich_truc_mo')return{data:{nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử'}],vi_tri:[{id:1,ten:'Trực chính'}],cam:[],duoc_xep:true,nhom:[],mine:[{ngay:'2099-01-02',vi_tri_id:1,thu_tu:1}],ky:[],doi:[],doi_duyet:[]},error:null};
      if(GOP&&n==='lich_ct_mo')return{data:{quyen:true,ev:[],tp:[],tk:[]},error:null};
      if(GOP&&n==='lich_ct_form')return{data:{khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'}],nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử'}],lanh_dao:[]},error:null};
      if(GOP&&n==='viec_ds')return{data:{viec:[${JSON.stringify(vt(1))}],ph:[]},error:null};
      if(GOP&&n==='viec_mo')return{data:{viec:${JSON.stringify(vt(1))},cn:[{id:9,nguoi_id:'u2',gio_bam:'2026-12-11T01:00:00Z',ghi_chu:'Đã xem hiện trường',trang_thai:null}],ph:['u2']},error:null};
      if(GOP&&n==='viec_form')return{data:{nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử',khoa_phong:null},{id:'u2',ho_ten:'Sếp',khoa_phong:{ten:'KHOA NỘI'}}],loai:[{id:1,nhom:'Hành chính',ten:'Sửa chữa',buoc:[{ten:'Khảo sát'}],can_cu:null}]},error:null};
      const TB1={id:'t1',tieu_de:'Họp giao ban',noi_dung:'Nội dung họp\\nĐịa điểm: Hội trường',nguoi_phat:'u2',tao_luc:'2026-12-11T01:00:00Z',trang_thai:'da_phat',khan:false,toan_vien:true};
      if(GOP&&n==='thong_bao_ds')return{data:{tb:[{...TB1,la_nguoi_nhan:true,da_doc_luc:null}],chua_doc:1},error:null};
      if(GOP&&n==='thong_bao_mo')return{data:{tb:TB1,la_nguoi_nhan:true,da_doc_luc:null,tinh_hinh:[],duyet_duoc:false},error:null};
      if(GOP&&n==='thong_bao_form')return{data:{khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'}],pham_vi:[]},error:null};
      const KY={id:'ky1',thang:'2099-01-01',trang_thai:'mo',han_dang_ky:null},DONG=[{ma:'A1',so_luong:2,so_luong_khoa:null,ghi_chu:'',ten:'Bút bi xanh',nhom:'VPP',dvt:'cây'}];
      if(GOP&&n==='vat_tu_mo')return{data:{ky:KY,don:{id:'d1',ky_id:'ky1',khoa_phong_id:'k1',trang_thai:'nhap'},dong:DONG,gia:{A1:5000},to_khoa:{to_so:3,khoi:'VP',ten:'KHOA KHÁM BỆNH'},han_muc:{VPP:100000,DCHC:0,BM:0}},error:null};
      if(GOP&&n==='vat_tu_qt')return{data:{la_tchc:true,ky_ds:[KY],ky:KY,tinh_hinh:[{khoa_phong_id:'k1',ten:'KHOA KHÁM BỆNH',to_so:3,khoi:'VP',dang_ky_id:'d1',trang_thai:'da_gui',chi_vpp:10000,hm_vpp:100000,chi_dchc:0,hm_dchc:0,chi_bm:0,hm_bm:0}]},error:null};
      if(GOP&&n==='vat_tu_don')return{data:{don:{id:'d1',ky_id:'ky1',khoa_phong_id:'k1',trang_thai:'da_gui'},dong:DONG.map(x=>({...x,don_gia:5000}))},error:null};
      if(GOP&&n==='vat_tu_gia')return{data:{ky_ds:[KY],ky:KY,dvt:['cây'],bang_gia:[{ma:'A1',ten:'Bút bi xanh',nhom:'VPP',dvt:'cây',dang_dung:true,don_gia:5000,gia_truoc:4800}]},error:null};
      if(GOP&&n==='tai_khoan_mo')return{data:{xem_tc:true,chua_bat_push:[{ho_ten:'Người Chưa Bật',khoa:'KHOA NỘI',da_dang_nhap:true,so_may:0}],suc_khoe:{sao_luu:{luc:new Date().toISOString(),so_bang:58,so_dong:9000,so_tep:3,ok:true},kiem_thu:[{dot:'d',luc:new Date().toISOString(),ten:'A1',dat:true}],bao_cao:{tu:'2026-12-01',luc:'2026-12-08T01:00:00Z',ok:true,so_viec:31}}},error:null};
      if(GOP&&n==='nguoi_dung_ds')return{data:{nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử',so_dien_thoai:'0909000111',vai_tro:'nhan_vien',la_quan_tri:true,hoat_dong:true,auth_id:'a1',khoa_phong_id:'k1'},{id:'u2',ho_ten:'Sếp',so_dien_thoai:'0909000222',vai_tro:'bgd',hoat_dong:true,auth_id:null,khoa_phong_id:null}],khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'}]},error:null};
      if(GOP&&n==='ke_hoach_mo')return{data:{nhap_tc:true,dong:[{id:1,thu_tu:1,stt:'B',hang_muc:'TỔNG THU',cap:0,kh_nam:9e9},{id:2,thu_tu:2,stt:'II',hang_muc:'CHI THƯỜNG XUYÊN',cap:1,kh_nam:5e9},{id:3,thu_tu:3,stt:'5',hang_muc:'Điện',cap:2,kh_nam:1e8,thang:[1e6,2e6]},{id:4,thu_tu:4,stt:'D',hang_muc:'THU-CHI',cap:0,kh_nam:1}]},error:null};
      if(GOP&&n==='tra_thuoc_mo')return{data:{quyen:true,tong:307,co_icd:true},error:null};
      if(GOP&&n==='tra_icd')return{data:{ma:[{ma:'I10',ten:'Tăng huyết áp vô căn (nguyên phát)',k_chinh:false}],huy:[]},error:null};
      if(GOP&&n==='doc_thong_bao')return{data:{da_doc_luc:'2026-12-12T03:00:00Z',chua_doc:0},error:null};
      if(!GOP&&/_mo$/.test(n))return{data:null,error:{code:'PGRST202',message:'Could not find the function (chưa có hàm)'}};
      return{data:n==='ds_nguoi_truc'?[]:null,error:null}},
    functions:{invoke:async()=>({data:{}})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},
    auth:{getSession:async()=>{await new Promise(r=>setTimeout(r,800));return{data:{session:{user:{id:'a1'}}},error:null}},signOut:async()=>{},onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}},
    storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'about:blank'}}),createSignedUrls:async()=>({data:[]}),upload:async()=>({})})}})};`;

async function moTab(b, me, hash, gop) {
  const p = await b.newPage({ viewport: { width: 400, height: 800 } }); const loi = [];
  p.on('pageerror', e => { if (!/ServiceWorker|sw\.js/i.test(e.message)) loi.push(e.message.slice(0, 120)) });
  const html = `<!doctype html><html><head><link rel="stylesheet" href="style.min.css"></head><body><div id="app"></div><div id="toast"></div>
    <script>${gia(me, gop)}</script>${defers.map(f => `<script defer src="${f}?v=${BAN}"></script>`).join('')}</body></html>`;
  await p.route('https://app.test/**', r => { const u = new URL(r.request().url()); const f = u.pathname.slice(1);
    if (!f) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    const fp = path.join(root, f); return fs.existsSync(fp) ? r.fulfill({ contentType: LOAI[f.split('.').pop()] || 'text/plain', body: fs.readFileSync(fp) }) : r.fulfill({ status: 404, body: '' }) });
  await p.goto('https://app.test/');
  await p.evaluate(m => { localStorage.setItem('sb-x-auth-token', '{"user":{"id":"a1"}}'); localStorage.setItem('bv_danhba_v1', '[{"id":"u1","ho_ten":"Thử"},{"id":"u2","ho_ten":"Sếp"}]');
    localStorage.setItem('bv_khoi_v1', JSON.stringify({ uid: 'a1', me: m, viec: [], ph: [], dem: 0 })) }, me);
  await p.goto('https://app.test/#' + hash); await p.reload();
  return { p, loi };
}
const http1 = dir => { const s = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'; const fp = path.join(s.dir, f);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': LOAI[f.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(fs.readFileSync(fp)) }); s.dir = dir; return s };

(async () => {
  const b = await chromium.launch();
  // 1. Mở thẳng vào từng tab khi có bản lưu (đúng tình huống màn Lịch trắng của v211)
  for (const vai of ['nhan_vien', 'quan_tri']) {
    const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', vai_tro: vai, la_quan_tri: vai === 'quan_tri', hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null };
    for (const t of ['ct', 'lt', 'toi']) {
      const gop = vai === 'quan_tri'; // quản trị: máy chủ có hàm gộp mới; nhân viên: máy chủ chưa có → lùi về cách cũ
      const { p, loi } = await moTab(b, me, t, gop);
      await p.waitForTimeout(1500);
      const nd = (await p.textContent('#nd').catch(() => '')) || '';
      kiem(loi.length === 0 && nd.trim().length > 0, `${vai}: mở app thẳng vào tab ${t} có bản lưu → hiện nội dung, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ''));
      if (t === 'lt' || t === 'ct') {
        const g = await p.evaluate(() => GOI), ham = t === 'lt' ? 'rpc:lich_truc_mo' : 'rpc:lich_ct_mo';
        const le = t === 'lt' ? ['from:lich_truc', 'from:lich_truc_ky', 'from:doi_truc', 'from:vi_tri_truc'] : ['from:lich_cong_tac', 'from:lich_cong_tac_tp', 'from:lich_cong_tac_khoa'];
        if (gop) kiem(g.includes(ham) && !le.some(x => g.includes(x)), `${vai}: tab ${t} mở bằng 1 lượt ${ham.slice(4)}, không hỏi lẻ` + (le.some(x => g.includes(x)) ? ' — có: ' + g.filter(x => le.includes(x)).join(',') : ''));
        else kiem(g.includes(ham) && g.includes(le[0]), `${vai}: máy chủ chưa có ${ham.slice(4)} thì lùi về hỏi lẻ, vẫn hiện`);
        if (t === 'ct' && gop) { // v214: form Lịch công tác 1 lượt lich_ct_form, mở lại không hỏi nữa
          for (let i = 0; i < 2; i++) { await p.click('#them'); await p.waitForSelector('#nd2', { timeout: 3000 }).catch(() => {}); if (!i) await p.click('#lui'); await p.waitForTimeout(300); }
          const g2 = await p.evaluate(() => GOI);
          kiem(loi.length === 0 && await p.$('#nd2') && g2.filter(x => x === 'rpc:lich_ct_form').length === 1 && !g2.includes('rpc:ds_khoa'), `${vai}: form Lịch công tác mở bằng 1 lượt lich_ct_form, mở lại không hỏi nữa` + (loi.length ? ': ' + loi.join(' | ') : ''));
        }
        if (t === 'lt' && gop) { await p.click('#moiky').catch(() => {}); await p.waitForSelector('#tu', { timeout: 3000 }).catch(() => {});
          kiem(loi.length === 0 && !!(await p.$('#tu')), `${vai}: Lịch trực bấm "Tạo kỳ lịch mới" mở được form`); await p.goto('https://app.test/#lt'); await p.waitForTimeout(1200); }
        if (t === 'lt' && gop) kiem(/Trực chính/.test(nd), 'Lịch trực vẽ đúng dữ liệu từ hàm gộp' + (/Trực chính/.test(nd) ? '' : ' — đang hiện: ' + nd.replace(/\s+/g, ' ').slice(0, 200)));
      }
      if (t === 'toi') { // rồi bấm qua mọi tab, kể cả các màn tải khi cần (tra cứu, vật tư) và nút +
        for (const t2 of ['giao', 'ct', 'lt', 'tc', 'vt', 'tb', 'tk', 'moi', 'toi']) {
          await p.evaluate(x => window.BVAPP.veTab(x), t2); await p.waitForTimeout(700);
          const n2 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && n2.trim().length > 0 && !/^Đang tải…$/.test(n2.trim()), `${vai}: tab ${t2} mở được` + (loi.length ? ': ' + loi.join(' | ') : ''));
        }
        // v215: màn Việc tách 3 lớp — đếm lượt hỏi: danh sách 1, chi tiết 1, form 1 (mở lại không hỏi).
        const VLE = /^from:(viec|viec_phoi_hop|cap_nhat_hien_trang|loai_viec|nguoi_dung)$/;
        let g = await p.evaluate(() => GOI.slice());
        if (gop) kiem(g.filter(x => x === 'rpc:viec_ds').length >= 1 && g.filter(x => x === 'rpc:viec_form').length === 1 && !g.some(x => VLE.test(x)), `${vai}: Việc / Tôi giao / Giao việc mỗi màn 1 lượt, không hỏi lẻ bảng` + (g.some(x => VLE.test(x)) ? ' — có: ' + g.filter(x => VLE.test(x)).join(',') : ''));
        else kiem(g.some(x => x === 'from:loai_viec'), `${vai}: máy chủ chưa có hàm Việc mới thì lùi về hỏi lẻ, form vẫn mở`);
        if (gop) { const nn = await p.evaluate(() => { window.BVAPP.veTab('moi'); return new Promise(r => setTimeout(() => r([...document.querySelectorAll('#nn option')].map(o => o.textContent).join('|') + '#' + document.querySelectorAll('#lcv option').length), 500)); });
          kiem(/Nguyễn Văn Thử \(tôi\)/.test(nn) && /Sếp · NỘI/.test(nn) && /#2$/.test(nn) && (await p.evaluate(() => GOI.filter(x => x === 'rpc:viec_form').length)) === 1, `${vai}: form giao việc có người nhận + loại việc, mở lại không hỏi lại máy chủ (` + nn + ')'); }
        // 2.1.1: người phối hợp chọn 2 bước, khoa/phòng → người; chọn xong hiện thành thẻ, khoa hết người thì không còn trong danh sách.
        if (gop && vai !== 'nhan_vien') { const ph = await p.evaluate(async () => { const k = document.querySelector('#phk'); if (!k) return 'không có #phk';
            const ko = [...k.options].map(o => o.textContent).join('|'); k.value = 'KHOA NỘI'; k.dispatchEvent(new Event('change'));
            const n = document.querySelector('#phn'); const no = [...n.options].map(o => o.textContent).join('|'); n.value = 'u2'; n.dispatchEvent(new Event('change'));
            await new Promise(r => setTimeout(r, 100)); const k2 = document.querySelector('#phk');
            return ko + '#' + no + '#' + document.querySelector('#phds').textContent.trim() + '#' + (k2 ? [...k2.options].length : -1); });
          kiem(/KHOA NỘI \(1\)/.test(ph) && /#Chọn người \(1\)…\|Sếp#/.test(ph) && /#Sếp ✕#1$/.test(ph), `${vai}: form giao việc chọn phối hợp theo khoa/phòng rồi người (` + ph + ')'); }
        await p.evaluate(() => window.BVAPP.veTab('toi')); await p.waitForTimeout(500);
        await p.evaluate(() => { GOI.length = 0; window.BVAPP.chiTiet('v1'); }); await p.waitForSelector('#lui', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400);
        g = await p.evaluate(() => GOI.slice()); const n3 = (await p.textContent('#nd').catch(() => '')) || '';
        // v226: người nhận mở việc "Mới" thì app tự ghi đã nhận = đúng 1 dòng cap_nhat_hien_trang + 1 lần sửa viec (ghi, không phải hỏi lẻ).
        const ghiNhan = g.filter(x => x === 'from:cap_nhat_hien_trang').length, gDoc = ghiNhan ? g.filter(x => x !== 'from:cap_nhat_hien_trang' && x !== 'from:viec') : g;
        if (gop && ghiNhan) kiem(ghiNhan === 1 && g.filter(x => x === 'from:viec').length === 1, `${vai}: người nhận mở việc Mới tự ghi đã nhận đúng 1 lần` + ' — ' + g.join(','));
        if (gop) kiem(loi.length === 0 && /Việc 1/.test(n3) && /Đã xem hiện trường/.test(n3) && /Phối hợp:/.test(n3) && g.filter(x => x === 'rpc:viec_mo').length === 1 && !gDoc.some(x => VLE.test(x)) && !!(await p.$('#gui')), `${vai}: chi tiết việc 1 lượt viec_mo, đủ cập nhật + phối hợp + ô gửi` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        else kiem(loi.length === 0 && !!(await p.$('#lui')) && g.includes('from:viec'), `${vai}: chi tiết việc khi máy chủ chưa có hàm mới: lùi về hỏi lẻ, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ''));
        await p.click('#lui').catch(() => {}); await p.waitForTimeout(500);
        kiem(loi.length === 0 && /Cần làm|Sắp tới hạn/.test((await p.textContent('#nd').catch(() => '')) || ''), `${vai}: Quay lại từ chi tiết về danh sách việc`);
        // v216: màn Thông báo tách 3 lớp — danh sách 1 lượt, chi tiết 1 lượt, Đã đọc 1 lượt (kèm số chưa đọc).
        const TLE = /^from:thong_bao/;
        await p.evaluate(() => { GOI.length = 0; window.BVAPP.veTab('tb'); }); await p.waitForTimeout(700);
        g = await p.evaluate(() => GOI.slice()); let n4 = (await p.textContent('#nd').catch(() => '')) || '';
        if (gop) kiem(loi.length === 0 && /Họp giao ban/.test(n4) && /Chưa đọc/.test(n4) && g.filter(x => x === 'rpc:thong_bao_ds').length === 1 && !g.some(x => TLE.test(x)), `${vai}: danh sách thông báo 1 lượt thong_bao_ds` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        else kiem(loi.length === 0 && g.includes('from:thong_bao'), `${vai}: máy chủ chưa có hàm Thông báo mới thì lùi về hỏi lẻ, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ''));
        if (gop) {
          // v226: mở tin ra là tự ghi đã đọc (không còn nút "Đã đọc"): mở = 1 lượt thong_bao_mo + 1 lượt doc_thong_bao.
          await p.evaluate(() => { GOI.length = 0; }); await p.click('[data-tb]').catch(() => {}); await p.waitForFunction(() => /Bạn đã đọc lúc/.test(document.querySelector('#nd').textContent), null, { timeout: 4000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n4 = (await p.textContent('#nd').catch(() => '')) || '';
          const dem = await p.evaluate(() => { const e = document.querySelector('#dem'); return e ? e.style.display : 'none'; });
          kiem(loi.length === 0 && /Hội trường/.test(n4) && g.filter(x => x === 'rpc:thong_bao_mo').length === 1 && g.filter(x => x === 'rpc:doc_thong_bao').length === 1 && g.length === 2, `${vai}: chi tiết thông báo 1 lượt thong_bao_mo, tách mục Địa điểm` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          kiem(loi.length === 0 && /Bạn đã đọc lúc/.test(n4) && !/id="doc"/.test(await p.innerHTML('#nd').catch(() => '')) && dem === 'none', `${vai}: mở tin là tự ghi đã đọc, không phải bấm, số chưa đọc về 0` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',') + ' dem=' + dem));
          await p.click('#lui').catch(() => {}); await p.waitForTimeout(500);
          kiem(loi.length === 0 && /Họp giao ban/.test((await p.textContent('#nd').catch(() => '')) || ''), `${vai}: Quay lại từ chi tiết về danh sách thông báo`);
          if (vai === "quan_tri") { await p.evaluate(() => { GOI.length = 0; }); await p.click('#pt').catch(() => {}); await p.waitForSelector('#ph', { timeout: 3000 }).catch(() => {});
            g = await p.evaluate(() => GOI.slice()); n4 = (await p.textContent('#nd').catch(() => '')) || '';
            kiem(loi.length === 0 && /KHOA KHÁM BỆNH/.test(n4) && g.join() === 'rpc:thong_bao_form', `${vai}: form phát thông báo 1 lượt thong_bao_form, có danh sách khoa` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
            await p.click('#ph').catch(() => {}); await p.waitForTimeout(300);
            kiem(/Nhập tiêu đề/.test((await p.textContent('#loi').catch(() => '')) || ''), `${vai}: phát mà chưa có tiêu đề thì báo ngay, không gửi`); }
        }
        // v217: màn Vật tư tách 3 lớp — màn khoa 1 lượt, quản lý kỳ 1 lượt, xem đơn 1 lượt, bảng giá 1 lượt.
        const VTLE = /^from:vpp_/;
        await p.evaluate(() => { window.BVAPP.me.khoa_phong_id = 'k1'; window.BVAPP.me.duoc_nop_don = true; GOI.length = 0; window.BVAPP.veTab('vt'); }); await p.waitForTimeout(900);
        g = await p.evaluate(() => GOI.slice()); let n5 = (await p.textContent('#nd').catch(() => '')) || '';
        if (gop) kiem(loi.length === 0 && /Bút bi xanh/.test(n5) && g.filter(x => x === 'rpc:vat_tu_mo').length === 1 && !g.some(x => VTLE.test(x)), `${vai}: màn Vật tư của khoa 1 lượt vat_tu_mo, vẽ đúng đơn` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',') + ' | ' + n5.replace(/\s+/g, ' ').slice(0, 160)));
        else kiem(loi.length === 0 && g.includes('from:vpp_ky'), `${vai}: máy chủ chưa có vat_tu_mo thì lùi về hỏi lẻ, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        if (gop) {
          await p.evaluate(() => { GOI.length = 0; window.VPP.qt(); }); await p.waitForSelector('#qds tr[data-don]', { timeout: 3000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n5 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /KHOA KHÁM BỆNH/.test(n5) && /1 chờ duyệt/.test(n5) && g.join() === 'rpc:vat_tu_qt', `${vai}: quản lý kỳ 1 lượt vat_tu_qt` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#qds tr[data-don]').catch(() => {}); await p.waitForTimeout(700);
          g = await p.evaluate(() => GOI.slice()); n5 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /Bút bi xanh/.test(n5) && g.filter(x => x === 'rpc:vat_tu_don').length === 1 && !g.some(x => VTLE.test(x)), `${vai}: xem đơn một khoa 1 lượt vat_tu_don` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; window.VPP.gia(); }); await p.waitForTimeout(700);
          g = await p.evaluate(() => GOI.slice()); n5 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /Bút bi xanh/.test(n5) && g.join() === 'rpc:vat_tu_gia', `${vai}: bảng giá 1 lượt vat_tu_gia` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        }
        // v218: màn Tài khoản 1 lượt tai_khoan_mo; Người dùng & phân quyền 1 lượt nguoi_dung_ds.
        await p.evaluate(() => { GOI.length = 0; window.BVAPP.veTab('tk'); }); await p.waitForSelector('#ra', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300);
        g = await p.evaluate(() => GOI.slice()); let n6 = (await p.textContent('#nd').catch(() => '')) || '';
        if (gop) kiem(loi.length === 0 && /Sức khỏe hệ thống/.test(n6) && /Người Chưa Bật/.test(n6) && /Kế hoạch/.test(n6) && g.join() === 'rpc:tai_khoan_mo', `${vai}: tab Tài khoản 1 lượt tai_khoan_mo (sức khỏe, ai chưa bật, nút Kế hoạch)` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        else kiem(loi.length === 0 && g.includes('rpc:xem_tai_chinh') && !!(await p.$('#ra')), `${vai}: máy chủ chưa có tai_khoan_mo thì lùi về hỏi lẻ, vẫn có nút Đăng xuất` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        if (gop) {
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#ndql').catch(() => {}); await p.waitForSelector('[data-nd]', { timeout: 3000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /2 người/.test(n6) && /Chưa có tài khoản/.test(n6) && g.join() === 'rpc:nguoi_dung_ds', `${vai}: Người dùng & phân quyền 1 lượt nguoi_dung_ds` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; }); await p.click('[data-nd="u2"]').catch(() => {}); await p.waitForSelector('#ndct', { timeout: 2000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice());
          kiem(loi.length === 0 && !!(await p.$('#ndtk')) && !!(await p.$('#ndkhoa2')) && g.length === 0, `${vai}: mở một người không hỏi máy chủ, có nút Tạo tài khoản + Khoá` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.fill('#ndht', 'A'); await p.click('#ndluu').catch(() => {}); await p.waitForTimeout(300);
          g = await p.evaluate(() => GOI.slice());
          kiem(g.length === 0, `${vai}: họ tên quá ngắn thì chặn ngay, không gửi máy chủ`);
          await p.evaluate(() => window.BVAPP.veTab('tk')); await p.waitForSelector('#lvds', { timeout: 3000 }).catch(() => {});
          await p.click('#lvds').catch(() => {}); await p.waitForSelector('#lvm', { timeout: 3000 }).catch(() => {});
          kiem(loi.length === 0 && !!(await p.$('#lvm')), `${vai}: mở được Danh mục loại việc`); await p.click('#lvx').catch(() => {});
          // v219: Kế hoạch – sử dụng 1 lượt ke_hoach_mo (dòng + quyền nhập), bấm Nhập chi không hỏi thêm.
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#kh').catch(() => {}); await p.waitForSelector('#khlm', { timeout: 3000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /TỔNG THU/.test(n6) && !!(await p.$('#nhn')) && g.join() === 'rpc:ke_hoach_mo', `${vai}: Kế hoạch mở bằng 1 lượt ke_hoach_mo, có nút Nhập chi` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#nhn').catch(() => {}); await p.waitForSelector('.nh-r', { timeout: 2000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice());
          kiem(loi.length === 0 && (await p.$$('.nh-r')).length === 1 && g.length === 0, `${vai}: màn nhập phiếu chỉ có khoản lá, không hỏi máy chủ` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          // v220: Tra cứu – sử dụng Thuốc mở bằng 1 lượt tra_thuoc_mo (+ danh sách), ICD tra 1 lượt tra_icd.
          await p.evaluate(() => { GOI.length = 0; window.TRATHUOC.ve(); }); await p.waitForSelector('#tq', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300);
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /307/.test(n6) && g.join() === 'rpc:tra_thuoc_mo,from:dm_thuoc', `${vai}: Tra cứu thuốc mở bằng 1 lượt tra_thuoc_mo + danh sách` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; window.TRACUU.veIcd(); }); await p.waitForSelector('#iq', { timeout: 3000 }).catch(() => {});
          await p.fill('#iq', 'tang huyet ap').catch(() => {}); await p.click('#igo').catch(() => {}); await p.waitForTimeout(400);
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /I10/.test(n6) && g.join() === 'rpc:tra_icd', `${vai}: tra ICD-10 bằng 1 lượt tra_icd` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        }
      }
      await p.close();
    }
  }
  // 3. 2.2.0 vi tương tác: thanh trượt dưới tab, số KPI chạy từ 0 lên, độ mượt khi CPU chậm 4 lần (giống điện thoại tầm trung).
  {
    const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', vai_tro: 'quan_tri', la_quan_tri: true, hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null };
    const { p, loi } = await moTab(b, me, 'toi', true);
    // Ghi lại mọi giá trị ô KPI từ lúc trang mới nạp (trước khi app chạy).
    // Chỉ ghi các lần đổi chữ trong ô (characterData): lần vẽ màn (childList) không tính, để thấy rõ từng bước chạy.
    await p.addInitScript(() => { window.SO_KPI = {}; new MutationObserver(ms => { for (const m of ms) { const b = m.target.parentElement;
      if (m.type !== 'characterData' || !b || !b.matches('.kpi b')) continue; const k = (b.nextElementSibling || {}).textContent || '?';
      (window.SO_KPI[k] = window.SO_KPI[k] || []).push(m.target.nodeValue); } }).observe(document, { subtree: true, characterData: true }); });
    await p.reload(); await p.waitForTimeout(1600);
    const so = await p.evaluate(() => ({ ghi: window.SO_KPI, cuoi: [...document.querySelectorAll('.kpi b')].map(b => [(b.nextElementSibling || {}).textContent, b.textContent]) }));
    const coSo = so.cuoi.filter(([, v]) => +v > 0);
    if (!coSo.length) console.log('  - số KPI đều là 0 với dữ liệu giả: không có gì để chạy (' + JSON.stringify(so.cuoi) + ')');
    else kiem(coSo.every(([k, v]) => { const d = (so.ghi[k] || []).map(x => +x.replace(/\D/g, '')); return d.length >= 2 && d[0] === 0 && d[d.length - 1] === +v && d.length < 30 && d.every((x, i) => !i || x >= d[i - 1]); }),
      'số KPI chạy tăng dần từ 0 tới đúng số thật (' + coSo.map(([k]) => k + ': ' + (so.ghi[k] || []).join('>')).join('; ') + ')');
    const viTriTt = sel => p.evaluate(s => { const k = document.querySelector(s), tt = k && k.querySelector(':scope > .tt'), on = k && k.querySelector(':scope > .on');
      if (!tt || !on) return null; const x = +((tt.style.transform.match(/translate\(([-\d.]+)px/) || [])[1]);
      const mt = getComputedStyle(tt).transform, dang = mt === 'none' ? 0 : +new DOMMatrix(mt).m41;   // vị trí đang vẽ thật (giữa chừng khi đang trượt)
      return { x, dang, dung: on.offsetLeft, mo: getComputedStyle(tt).opacity, nen: getComputedStyle(on).backgroundImage }; }, sel);
    let nv = await viTriTt('nav');
    kiem(nv && Math.abs(nv.x - nv.dung) < 1 && nv.mo === '1', 'thanh dưới: gạch sáng nằm đúng dưới tab đang mở' + JSON.stringify(nv));
    let c2 = await viTriTt('.chon2');
    kiem(c2 && Math.abs(c2.x - c2.dung) < 1 && c2.nen === 'none', 'Của tôi/Tôi giao: nền xanh là thanh trượt, nằm đúng tab đang chọn' + JSON.stringify(c2));
    const x0 = c2 && c2.x;
    await p.click('.chon2 [data-xem="giao"]'); await p.waitForTimeout(60);
    const giua = await viTriTt('.chon2'); await p.waitForTimeout(600); c2 = await viTriTt('.chon2');
    kiem(giua && c2 && giua.dang > x0 + 1 && giua.dang < c2.x - 1 && Math.abs(c2.dang - c2.dung) < 1 && loi.length === 0, 'bấm Tôi giao: thanh trượt từ Của tôi sang, dừng đúng chỗ' + JSON.stringify({ x0, giua, c2 }) + (loi.length ? ' lỗi: ' + loi.join(' | ') : ''));
    await p.click('nav button[data-t="ct"]'); await p.waitForTimeout(600); nv = await viTriTt('nav');
    kiem(nv && Math.abs(nv.x - nv.dung) < 1 && loi.length === 0, 'chuyển sang tab Lịch: gạch sáng trượt theo' + JSON.stringify(nv));
    // Độ mượt: CPU chậm 4 lần, chỉ dời thanh (không vẽ lại màn), đo khoảng cách giữa các khung hình.
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const fps = await p.evaluate(() => new Promise(r => { const bs = [...document.querySelectorAll('nav > button')].filter(x => x.dataset.t !== 'moi'); const d = []; let t0 = 0, i = 0;
      const doi = setInterval(() => { bs.forEach(x => x.classList.remove('on')); bs[i++ % bs.length].classList.add('on'); }, 200);
      const f = t => { if (t0) d.push(t - t0); t0 = t; if (d.length < 90) requestAnimationFrame(f); else { clearInterval(doi); d.sort((a, b) => a - b); r({ giua: d[d.length >> 1], p95: d[Math.floor(d.length * .95)], cham: d.filter(x => x > 34).length }); } };
      requestAnimationFrame(f); }));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    kiem(fps.giua <= 20 && fps.cham <= 5, `thanh trượt mượt khi CPU chậm 4 lần: khung hình giữa ${fps.giua.toFixed(1)}ms, p95 ${fps.p95.toFixed(1)}ms, ${fps.cham}/90 khung chậm`);
    // Giảm chuyển động: số hiện ngay, không chạy.
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.reload(); await p.waitForTimeout(1200);
    const so2 = await p.evaluate(() => window.SO_KPI);
    kiem(!coSo.length || Object.keys(so2).length === 0, 'người bật giảm chuyển động: số hiện ngay, không chạy từng bước' + JSON.stringify(so2));
    await p.close();
  }
  // 2. Máy đang giữ bản cũ (v210) trong service worker, rồi có bản mới
  let cu = null; try { cu = fs.mkdtempSync(os.tmpdir() + '/v210-'); execSync(`git -C "${root}" archive d3e71d4 | tar -x -C "${cu}"`, { stdio: 'pipe' }) } catch (e) { cu = null }
  if (!cu) console.log('  - bỏ qua phần bản cũ: không lấy được v210 từ git');
  else {
    const moi = fs.mkdtempSync(os.tmpdir() + '/moi-'); execSync(`git -C "${root}" ls-files -z | xargs -0 -I{} cp --parents "{}" "${moi}"`, { cwd: root, stdio: 'pipe', shell: '/bin/bash' });
    for (const f of fs.readdirSync(root).filter(f => /\.min\.(js|css)$/.test(f))) fs.copyFileSync(path.join(root, f), path.join(moi, f));
    const cfg = "window.BV={URL:'https://x.supabase.co',KEY:'k',VAPID:'z'};"; fs.writeFileSync(path.join(cu, 'config.js'), cfg); fs.writeFileSync(path.join(moi, 'config.js'), cfg);
    const sv = http1(cu); await new Promise(r => sv.listen(0, r)); const url = 'http://localhost:' + sv.address().port + '/';
    const ctx = await b.newContext(); await ctx.route('https://x.supabase.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    const p = await ctx.newPage(); const loi = []; p.on('pageerror', e => { if (!/ServiceWorker|sw\.js|supabase/i.test(e.message)) loi.push(e.message.slice(0, 120)) });
    await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(800);
    const coSW = await p.evaluate(() => !!navigator.serviceWorker.controller);
    kiem(coSW, 'máy đang chạy bản cũ v210 có service worker giữ bộ đệm');
    sv.dir = moi; let lan = 0, v = null;
    for (; lan < 3; lan++) { await p.reload().catch(() => {}); await p.waitForTimeout(2500); v = await p.evaluate(() => window.APPV).catch(() => null); if (v === BAN) break }
    kiem(v === BAN, `máy bản cũ nhận bản v${BAN} sau ${lan + 1} lần mở lại (đang chạy: ${v})`);
    kiem(lan + 1 <= 2, 'chỉ cần mở lại tối đa 2 lần');
    const src = await p.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /app\./.test(s))[0] || '');
    kiem(/app\.min\.js\?v=/.test(src), 'đang chạy bản thu gọn đúng phiên bản');
    await p.waitForTimeout(3000); const v2 = await p.evaluate(() => window.APPV).catch(() => null);
    kiem(v2 === BAN, 'không tải lại liên tục sau khi đã nhận bản mới');
    kiem(loi.length === 0, 'không lỗi trang khi chuyển bản' + (loi.length ? ': ' + loi.join(' | ') : ''));
    await ctx.close(); sv.close();
  }
  await b.close(); ket('v212_trinh_duyet');
})().catch(e => { console.error(e); process.exit(1) });

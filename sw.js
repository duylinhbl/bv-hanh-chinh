const V='bv-v210',F=['./','index.html','app.js','lich.js','ct.js','kh.js','tc.js','thuoc.js','tracuu.js','vpp.js','nd.js','style.css','config.js','manifest.json','icon.svg','logo.png','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','supabase.js','591.supabase.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// CHIẾN THUẬT LẤY TỆP (sửa 08/12 — "ae la làng load chậm lắm").
// Bản cũ hỏi mạng TRƯỚC cho MỌI tệp, lại còn cache:'no-store' nên bỏ qua cả bộ nhớ
// đệm của trình duyệt. Nghĩa là mỗi lần mở app là tải lại trọn 333KB mã nguồn cộng
// thư viện Supabase — trên 4G mất vài giây, bộ nhớ đệm chỉ dùng khi mất mạng.
// Nay:
//  - Trang index.html: HỎI MẠNG TRƯỚC. Nó chỉ 1KB, và nó mang số phiên bản ?v= nên
//    phải luôn mới, nếu không người dùng kẹt ở bản cũ vĩnh viễn.
//  - Mọi tệp khác (js, css, ảnh, thư viện): LẤY TỪ BỘ NHỚ ĐỆM TRƯỚC, trả ngay lập
//    tức, rồi âm thầm tải bản mới về để lần sau dùng. An toàn vì mỗi phiên bản có
//    một kho đệm riêng (V đổi theo bản), bản mới là kho mới.
const laTrang=r=>r.mode==='navigate'||(r.headers.get('accept')||'').includes('text/html');
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.hostname.endsWith('supabase.co'))return;
  if(laTrang(e.request)){
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r})
      .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))));
    return;
  }
  // Có trong đệm thì trả ngay và KHÔNG hỏi mạng nữa. Không cần hỏi: mỗi bản có một
  // kho đệm riêng và mọi tệp đều mang số phiên bản ?v=, nên thứ nằm trong kho của bản
  // này không bao giờ cũ. Tải ngầm lại cho "chắc" chỉ tốn thêm 68KB mỗi lần mở app,
  // tranh băng thông với chính các câu hỏi dữ liệu.
  // ignoreSearch: kho đệm lưu "app.js" còn trang gọi "app.js?v=195" — khác địa chỉ
  // nên tra thẳng là TRƯỢT HẾT, đúng lỗi làm app vẫn tải lại toàn bộ mỗi lần mở.
  // Bỏ qua phần ?v= là khớp; không sợ lấy nhầm bản cũ vì mỗi bản một kho đệm riêng.
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(co=>co||fetch(e.request).then(r=>{
    if(r&&r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}
    return r;
  })));
});

// v210: app không còn giữ kết nối realtime; có push thì nhắn các cửa sổ đang mở tự đếm lại tin chưa đọc.
const nhanTrang=()=>clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.forEach(c=>c.postMessage({tin:1}))).catch(()=>{});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){d={tieu:'BV Hành chính',noi:e.data&&e.data.text()}}
 e.waitUntil(Promise.all([nhanTrang(),self.registration.showNotification(d.tieu||'BV Hành chính',Object.assign({body:d.noi||'',icon:'icon-192.png',badge:'icon-192.png',vibrate:[200,100,200],requireInteraction:/^v/.test(d.tag||''),data:{url:d.url||'./'}},d.tag?{tag:d.tag,renotify:true}:{}))]))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'./';
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
  for(const c of l){if('focus'in c){c.postMessage({di:url});return c.focus()}}
  return clients.openWindow(url)}))});

self.addEventListener('pushsubscriptionchange',e=>e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.forEach(c=>c.postMessage({dongbo:1})))));

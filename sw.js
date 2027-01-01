// v211 (11/12/2026): sửa lỗi bản mới không tới máy. Nhật ký thật sau khi đưa v210 lên: một người mở app 4 lần mới
// chạy được bản mới, có máy 1 giờ sau vẫn chạy bản cũ. Nguyên nhân: service worker CŨ tra kho đệm bằng ignoreSearch
// trên MỌI kho, nên trang mới xin "app.js?v=210" lại được trả "app.js" của bản cũ. Nay:
//  - Mỗi service worker chỉ tra kho CỦA NÓ, và tệp mang ?v= khác bản của nó thì đi thẳng mạng (không đệm).
//  - Lúc cài, tải từng tệp bằng cache:'reload' (bỏ qua bộ nhớ đệm HTTP 10 phút của GitHub Pages).
//  - Trang index.html tự kiểm: mã đang chạy không khớp số bản thì xoá kho đệm và tải lại một lần (xem index.html).
const VS='1.1.0',V='bv-v'+VS,F=['./','index.html','app.min.js','lich.min.js','ct.min.js','viec.min.js','thongbao.min.js','kh.min.js','tracuu.min.js','vpp.min.js','nd.min.js','vanban.min.js','chamcong.min.js','quantri.min.js','baocao.min.js','vanbanden.min.js','lichcongty.min.js','style.min.css','config.js','manifest.json','icon.svg','logo.png','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','supabase.js','591.supabase.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(F.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>r.ok?c.put(u,r):null).catch(()=>{})))).then(()=>self.skipWaiting())));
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
    // Trang luôn hỏi máy chủ (cache:'no-cache' = hỏi lại kể cả khi bộ nhớ đệm HTTP còn hạn), mất mạng mới dùng bản lưu.
    e.respondWith(fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{
      if(r.redirected)return fetch(e.request);
      if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})
      .catch(()=>caches.open(V).then(x=>x.match(e.request,{ignoreSearch:true}).then(r=>r||x.match('./')))));
    return;
  }
  if(u.origin!==location.origin)return;
  // Tệp của bản khác (trang mới hơn service worker này) → lấy mạng, không lẫn với kho của bản này.
  const v=u.searchParams.get('v');
  if(v&&v!==VS){e.respondWith(fetch(e.request));return}
  // Tệp của đúng bản này: kho của bản này trước (ignoreSearch vì kho lưu "app.min.js", trang gọi "app.min.js?v=211").
  e.respondWith(caches.open(V).then(x=>x.match(e.request,{ignoreSearch:true}).then(co=>co||fetch(e.request).then(r=>{
    if(r&&r.ok){const c=r.clone();x.put(e.request,c)}
    return r;
  }))));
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

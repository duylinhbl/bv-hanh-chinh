(()=>{
const A=()=>window.BVAPP;
const uid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,12);
const n=x=>x==null?'':Math.round(x).toLocaleString('vi-VN');
const ty=(a,b)=>b?Math.round(a/b*100):null;
let rows=[],ds=false,mo=null,NT=false,vua=null;
async function ve(){
  const {sb,$,esc}=A();$('#nd').innerHTML='Đang tải…';
  const {data,error}=await sb.from('kh_dong').select('id,thu_tu,stt,hang_muc,dvt,cap,kh_nam,sd_nam,thang,thang_dv,ghi_chu,cap_nhat').order('thu_tu');
  if(error)return $('#nd').innerHTML='<p class="mut">Lỗi: '+esc(error.message)+'</p>';
  rows=data;NT=!!(await sb.rpc('nhap_tai_chinh')).data;ve2();
}

function bars(vals,lab,mau){
  const mx=Math.max(1,...vals.map(v=>v||0)),W=300,H=110,w=W/vals.length;
  return `<svg viewBox="0 0 ${W} ${H+16}" style="width:100%">${vals.map((v,i)=>{const h=(v||0)/mx*H;return `<rect x="${i*w+3}" y="${H-h}" width="${w-6}" height="${h}" rx="2" fill="${mau||'var(--pri)'}"/><text x="${i*w+w/2}" y="${H+12}" font-size="8" text-anchor="middle" fill="#667">${lab[i]}</text>${v?`<text x="${i*w+w/2}" y="${H-h-2}" font-size="7" text-anchor="middle" fill="#334">${(v/1e6).toFixed(v>=1e8?0:1)}</text>`:''}`}).join('')}</svg>`}
function bieuDo(){
  const T=['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'];
  const leaf=rows.filter(r=>r.thang&&!['Lần','Lượt'].includes(r.dvt)&&!/dự kiến/.test(r.ghi_chu||''));
  const tot=T.map((_,i)=>leaf.reduce((a,r)=>a+(r.thang[i]||0),0)),k=tot.filter(v=>v).length||10;
  const sel=rows.find(r=>r.id===mo);
  const nhom=['I','II','III','IV'].map(c=>rows.find(r=>r.stt===c&&r.cap===1)).filter(Boolean);
  return `<div class="card"><b>Chi theo tháng (triệu đồng)</b>${bars(tot.slice(0,k),T,'var(--pri)')}<div class="mut" style="font-size:12px">Cộng các khoản có số liệu tháng, chưa gồm lương/khấu hao.</div></div>
  <div class="card"><b>Kế hoạch năm theo nhóm chi (tỷ đồng)</b>${nhom.map(r=>{const mx=Math.max(...nhom.map(x=>x.kh_nam||0));return `<div style="margin:6px 0"><div class="mut" style="font-size:12px">${A().esc(r.stt+'. '+r.hang_muc)} — ${(r.kh_nam/1e9).toFixed(2)}</div><div style="height:10px;background:#dde7e0;border-radius:5px"><div style="height:10px;width:${(r.kh_nam||0)/mx*100}%;background:var(--gold);border-radius:5px"></div></div></div>`}).join('')}</div>
  ${sel?`<div class="card"><b>${A().esc(sel.hang_muc)}</b>${bars(sel.thang.slice(0,12),T.slice(0,sel.thang.length),'var(--pri2)')}</div>`:''}`}


let pdfP=null;
const nap=(src)=>new Promise((ok,no)=>{const t=document.createElement('script');t.src=src;t.onload=ok;t.onerror=()=>no(new Error('Không tải được '+src));document.head.appendChild(t)});
const taiPdfJs=()=>pdfP||(pdfP=nap('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'}));
async function trang1(file){
  await taiPdfJs();
  const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  const pg=await pdf.getPage(1),v0=pg.getViewport({scale:1}),sc=Math.min(2.5,2200/Math.max(v0.width,v0.height)),vp=pg.getViewport({scale:sc});
  const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:cx,viewport:vp}).promise;
  return c.toDataURL('image/jpeg',.85).split(',')[1];
}
async function chuTrang1(file){ // PDF có lớp chữ (xuất từ Excel/Word): lấy chữ ngay, không cần OCR
  await taiPdfJs();
  const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,pg=await pdf.getPage(1),tc=await pg.getTextContent(),L={};
  tc.items.forEach(it=>{const y=Math.round(it.transform[5]/3);(L[y]=L[y]||[]).push([it.transform[4],it.str])});
  return Object.keys(L).map(Number).sort((a,b)=>b-a).map(y=>L[y].sort((a,b)=>a[0]-b[0]).map(t=>t[1]).join(' ')).join('\n');
}
async function nhap(){
  const {sb,$,esc,toast}=A();
  const i0=rows.findIndex(r=>r.stt==='II'&&r.cap===1),i1=rows.findIndex(r=>r.stt==='D');
  const ds=rows.filter((r,i)=>i>i0&&i<i1&&r.cap>=2&&!['Lần','Lượt'].includes(r.dvt)&&!(rows[i+1]&&r.stt&&String(rows[i+1].stt).startsWith(r.stt+'.')));
  const cha=r=>{const k=String(r.stt||'').split('.')[0];for(let j=rows.indexOf(r);j>=0;j--){const x=rows[j];if(x.cap===1)break;if(x.cap===2&&x.stt===k&&x!==r)return x.hang_muc}const ro=(()=>{for(let j=rows.indexOf(r);j>=0;j--)if(rows[j].cap===1)return rows[j].hang_muc;return 'Khác'})();return ro};
  const t0=new Date().getMonth()+1;let tk='',chon=null;
  const st=document.createElement('style');st.id='khst';st.textContent=`
  .nh-t{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px}.nh-t button{flex:0 0 auto;border:1px solid #cfdcd3!important;background:#fff!important;color:#334!important;border-radius:16px;padding:6px 12px;font-size:13px;width:auto!important;margin:0;box-shadow:none!important}
  .nh-t button.on{background:var(--pri)!important;color:#fff!important;border-color:var(--pri)!important}
  .nh-g{font-size:12px;font-weight:700;color:var(--pri2);text-transform:uppercase;letter-spacing:.4px;margin:12px 2px 4px}
  .nh-r{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#fff;border:1.5px solid transparent;border-radius:12px;padding:10px 12px;margin:4px 0;box-shadow:0 1px 3px rgba(0,60,30,.08);cursor:pointer}
  .nh-r.on{border-color:var(--pri);background:#eef8f1}.nh-r b{color:var(--pri2);margin-right:4px}
  .nh-r .m{font-size:12px;color:#6b7a70;text-align:right;white-space:nowrap}.nh-r .m i{font-style:normal;color:var(--pri);font-weight:600}
  .nh-bar{position:sticky;bottom:0;background:#fff;border-top:1px solid #cfdcd3;padding:10px 4px;margin:10px -4px 0;box-shadow:0 -4px 12px rgba(0,60,30,.08)}
  .nh-dz{border:2px dashed #9fb8a6;border-radius:12px;padding:14px;text-align:center;color:#4c5f53;background:#f6faf7;margin:10px 0 6px;cursor:pointer;font-size:14px}.nh-dz.on{background:#e3f3e8;border-color:var(--pri)}
  .nh-f{background:#fff;border-radius:10px;padding:8px 10px;margin:5px 0;box-shadow:0 1px 3px rgba(0,60,30,.08)}.nh-f .t{display:flex;justify-content:space-between;gap:8px;font-size:13px}.nh-f .t span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .nh-f input{margin:4px 0 2px}.nh-c{display:flex;gap:5px;flex-wrap:wrap}.nh-c button{width:auto!important;margin:0;padding:3px 9px;font-size:12px;border-radius:12px;border:1px solid #cfdcd3!important;background:#fff!important;color:#334!important;box-shadow:none!important}
  .nh-bar .sel{font-size:13px;margin-bottom:6px;color:#334}.nh-bar input{margin:0 0 6px}
  .nh-wrap{display:flex;flex-direction:column}.nh-l,.nh-p{display:contents}.nh-a{order:1}#dz{order:2}#fl{order:3}#nl{order:4}.nh-bar{order:5}
  @media (min-width:1000px){
   .nh-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(400px,520px);gap:28px;align-items:start}
   .nh-l,.nh-p{display:block;min-width:0}
   .nh-p{position:sticky;top:76px;max-height:calc(100vh - 96px);overflow:auto;background:#fff;border:1px solid #cfdcd3;border-radius:14px;padding:14px 16px;box-shadow:0 2px 10px rgba(0,60,30,.08)}
   .nh-bar{position:static;border-top:0;box-shadow:none;padding:6px 0 0;margin:8px 0 0}
   .nh-bar button.full{max-width:none}
   .nh-t{flex-wrap:wrap;overflow:visible}
   .nh-dz{margin-top:0;padding:22px 14px}
  }
  @media (min-width:1400px){#nl{columns:2;column-gap:20px}.nh-r{break-inside:avoid}.nh-g{break-after:avoid}.nh-g:first-child{margin-top:0}}`;
  document.getElementById('khst')?.remove();document.head.appendChild(st);
  const dsHtml=()=>{const q=f(tk),m=+document.querySelector('.nh-t .on')?.dataset.m||t0;let g='',h='';
    ds.filter(r=>!q||f(r.hang_muc+' '+(r.stt||'')).includes(q)).forEach(r=>{const c=cha(r);if(c!==g){g=c;h+=`<div class="nh-g">${esc(c)}</div>`}
      const v=(r.thang||[])[m-1];h+=`<div class="nh-r ${chon===r.id?'on':''}" data-k="${r.id}"><span><b>${esc(r.stt||'')}</b>${esc(r.hang_muc)}</span><span class="m">KH ${n(r.kh_nam)}<br>T${m}: <i>${v?n(v):'—'}</i></span></div>`});
    return h||'<p class="mut">Không thấy khoản nào</p>'};
  let rq=uid();
  const bn=vua&&Date.now()-vua.t<15*60000?`<div class="card" id="nhok" style="background:#eef8f1;border:1px solid #9fd0ad"><b>✓ Vừa ghi:</b> ${esc(vua.txt)}<br><button id="nhoan" style="width:auto;margin-top:6px;padding:4px 12px;font-size:13px;background:#fff!important;color:#b03a2e!important;border:1px solid #d9a9a3!important;box-shadow:none!important"><i class="ic" data-i="hoan-tac"></i> Hoàn tác phiếu này</button></div>`:'';
  $('#nd').innerHTML=`<div class="nh-wrap"><div class="nh-l"><div class="nh-a"><h3>Nhập phiếu đề nghị thanh toán</h3>${bn}<div class="mut">Số tiền được <b>cộng thêm</b> vào tháng đã chọn, ghi thẳng vào Google Sheet.</div>
  <div class="nh-t">${[...Array(12)].map((_,i)=>`<button data-m="${i+1}" class="${i+1===t0?'on':''}">Tháng ${i+1}</button>`).join('')}</div>
  <input id="nq" placeholder="<i class="ic" data-i="tim"></i> Tìm khoản chi (vd: điện, thuốc, văn phòng phẩm)"></div><div id="nl">${dsHtml()}</div></div>
  <div class="nh-p"><div class="nh-dz" id="dz"><i class="ic" data-i="dinh-kem"></i> <b>Thả phiếu / hồ sơ vào đây</b> hoặc bấm để chọn file<br><span style="font-size:12px">PDF và ảnh hiện ngay để bồ nhìn rồi gõ số tiền · tối đa 25 MB · file lưu vào Drive khi bấm Cộng</span><input type="file" id="fi" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.doc,.xlsx,.xls,image/*" style="display:none"></div><div id="fl"></div>
  <div class="nh-bar"><div class="sel" id="nsel">Chọn một khoản chi ở trên</div><input id="ns" inputmode="numeric" autocomplete="off" placeholder="Số tiền nhập tay (nếu không có hồ sơ)"><div id="nsp" style="font-size:20px;font-weight:700;color:var(--pri2);min-height:26px;margin:0 0 6px"></div><input id="ng2" placeholder="Nội dung / số phiếu (không bắt buộc)"><button class="full" id="ng">Cộng vào tháng</button><button class="sec full" id="nv">← Quay lại</button></div></div></div>`;
  const bind=()=>document.querySelectorAll('.nh-r').forEach(e=>e.onclick=()=>{chon=+e.dataset.k;const r=rows.find(x=>x.id===chon);$('#nsel').innerHTML='Đã chọn: <b>'+esc((r.stt||'')+' '+r.hang_muc)+'</b>';$('#nl').innerHTML=dsHtml();bind();$('#ns').focus()});
  const ve3=()=>{$('#nl').innerHTML=dsHtml();bind()};bind();
  $('#nq').oninput=e=>{tk=e.target.value;ve3()};
  document.querySelectorAll('.nh-t button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nh-t button').forEach(x=>x.classList.remove('on'));b.classList.add('on');ve3()});
  const fmtS=()=>{const el=$('#ns'),d=el.value.replace(/\D/g,'').replace(/^0+/,'');const t=d?d.replace(/\B(?=(\d{3})+(?!\d))/g,'.'):'';el.value=t;$('#nsp').textContent=t?t+' đồng':''};
  ['input','keyup','change','paste'].forEach(ev=>$('#ns').addEventListener(ev,()=>setTimeout(fmtS,0)));

  const F=[];let fid=0;
  const dang=(x)=>x.up==='dang';
  const tomSo=(x)=>{const el=document.querySelector('[data-so="'+x.id+'"]');if(el){el.value=x.so?String(x.so).replace(/\B(?=(\d{3})+(?!\d))/g,'.'):''}};
  const trangThai=x=>{const el=document.getElementById('fs'+x.id);if(!el)return;
    el.innerHTML=(dang(x)?'<span class="mut" style="font-size:12px"><i class="ic" data-i="cho"></i> đang tải hồ sơ lên…</span>':'')+(x.msg?`<div class="mut" style="font-size:12px">${esc(x.msg)}</div>`:'')+
      (x.cands&&x.cands.length?'<div class="nh-c"><span class="mut" style="font-size:12px">Gợi ý:</span>'+x.cands.map(c=>`<button data-c="${x.id}:${c}">${Number(c).toLocaleString('vi-VN')}</button>`).join('')+'</div>':'');
    el.querySelectorAll('[data-c]').forEach(bt=>bt.onclick=()=>{x.so=+bt.dataset.c.split(':')[1];tomSo(x)})};
  const xemTruoc=async(x,file)=>{const box=document.getElementById('fp'+x.id);if(!box)return;
    const ten=file.name,laAnh=/^image\//.test(file.type)||/\.(jpe?g|png|webp|heic|gif)$/i.test(ten),laPdf=file.type==='application/pdf'||/\.pdf$/i.test(ten);
    x.url=URL.createObjectURL(file);
    if(laAnh){box.innerHTML=`<img src="${x.url}" style="width:100%;display:block" alt="" loading="lazy" decoding="async">`;return}
    if(laPdf){try{await taiPdfJs();const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,w=Math.max(300,box.clientWidth-4);box.innerHTML='';
        for(let i=1;i<=Math.min(pdf.numPages,8);i++){const pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),dpr=Math.min(2,window.devicePixelRatio||1),vp=pg.getViewport({scale:w/v0.width*dpr}),c=document.createElement('canvas');
          c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.style.cssText='width:100%;display:block;border-bottom:1px solid #dde7e0';box.appendChild(c);
          const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:cx,viewport:vp}).promise}
        if(pdf.numPages>8)box.insertAdjacentHTML('beforeend',`<div class="mut" style="padding:6px">…còn ${pdf.numPages-8} trang nữa, <a href="${x.url}" target="_blank" rel="noopener">mở cả file</a></div>`);return}
      catch(e){console.warn('xem pdf',e)}}
    box.innerHTML=`<div class="mut" style="padding:14px"><i class="ic" data-i="tai-lieu"></i> ${esc(ten)}<br>Không xem trước trong app được. <a href="${x.url}" target="_blank" rel="noopener" download="${esc(ten)}">Mở file</a> rồi gõ số tiền bên dưới.</div>`};
  const optHm=()=>{let g='',h='<option value="">— chọn hạng mục —</option>';ds.forEach(r=>{const c=cha(r);if(c!==g){if(g)h+='</optgroup>';g=c;h+=`<optgroup label="${esc(c)}">`}h+=`<option value="${r.id}">${esc((r.stt||'')+' '+r.hang_muc)}</option>`});return h+(g?'</optgroup>':'')};
  const veAI=x=>{const el=document.getElementById('fa'+x.id);if(!el)return;
    const hm=x.muc||chon||'',th=x.thang||+document.querySelector('.nh-t .on').dataset.m;
    el.innerHTML=(x.ia==='dang'?'<div class="mut" style="font-size:13px"><i class="ic" data-i="ai"></i> Đang đọc phiếu để xếp vào hạng mục…</div>':x.ia==='ok'?'<div style="font-size:13px"><b><i class="ic" data-i="ai"></i> Đã đọc phiếu và xếp hạng mục</b>'+(x.tin==='thap'?' <span style="color:#b45309">(chưa chắc, bồ kiểm lại)</span>':'')+'</div>':'<div class="mut" style="font-size:13px">Chưa tự xếp được, bồ chọn hạng mục:</div>')+
      (x.tomtat?`<div class="mut" style="font-size:12px">${esc(x.tomtat)}</div>`:'')+
      `<select data-hm="${x.id}" style="margin:4px 0">${optHm()}</select><select data-th="${x.id}" style="margin:0">${[...Array(12)].map((_,i)=>`<option value="${i+1}">Tháng ${i+1}</option>`).join('')}</select>`;
    el.querySelector('[data-hm]').value=hm;el.querySelector('[data-th]').value=th;
    el.querySelector('[data-hm]').onchange=e=>{x.muc=+e.target.value||null};el.querySelector('[data-th]').onchange=e=>{x.thang=+e.target.value||null}};
  const veThe=(x,file)=>{const d=document.createElement('div');d.className='nh-f';d.id='ft'+x.id;
    d.innerHTML=`<div class="t"><span><i class="ic" data-i="tai-lieu"></i> ${esc(x.name)}</span><a href="#" data-rm="${x.id}" style="color:#c0392b">✕ bỏ</a></div>
      <div id="fp${x.id}" style="max-height:58vh;overflow:auto;border:1px solid #dde7e0;border-radius:8px;margin:6px 0;background:#fafafa"><div class="mut" style="padding:14px"><i class="ic" data-i="cho"></i> đang mở…</div></div>
      <label style="margin:2px 0">Số tiền (app đã điền, bồ xem phiếu đối chiếu, sai thì sửa)</label><input data-so="${x.id}" inputmode="numeric" autocomplete="off" placeholder="Số tiền (đồng)" style="font-size:18px;font-weight:700"><div id="fs${x.id}"></div>`;
    d.querySelector('[data-so]').insertAdjacentHTML('beforebegin',`<div class="nh-ai" id="fa${x.id}" style="background:#eef8f1;border:1px solid #bfdcc8;border-radius:10px;padding:8px 10px;margin:4px 0"></div>`);
    $('#fl').appendChild(d);veAI(x);
    d.querySelector('[data-rm]').onclick=e=>{e.preventDefault();const i=F.indexOf(x);if(i>=0)F.splice(i,1);if(x.url)URL.revokeObjectURL(x.url);d.remove()};
    d.querySelector('[data-so]').oninput=e=>{const inp=e.target,dg=inp.value.replace(/\D/g,'').replace(/^0+/,'');x.so=dg?+dg:0;inp.value=dg?dg.replace(/\B(?=(\d{3})+(?!\d))/g,'.'):''};
    xemTruoc(x,file)};
  // Điện thoại Android hay trả file.type rỗng cho .doc/.xlsx, mà kho chặn theo mime,
  // nên suy ra từ đuôi tên tệp. Không nhận ra kiểu nào thì từ chối ngay tại máy.
  const MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',
    doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
  const kieuTep=f=>{const t=MIME[(f.name.split('.').pop()||'').toLowerCase()];
    return t||(MIME[Object.keys(MIME).find(k=>MIME[k]===f.type)]?f.type:'')};
  const TEP_MAX=25*1024*1024;
  const docB64=file=>new Promise((ok,no)=>{
    const rd=new FileReader();rd.onerror=no;
    if(/^image\//.test(file.type)&&file.size>2e6){const im=new Image();rd.onload=()=>{im.onload=()=>{const k=Math.min(1,2000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok({b64:c.toDataURL('image/jpeg',.85).split(',')[1],mime:'image/jpeg'})};im.onerror=no;im.src=rd.result};rd.readAsDataURL(file)}
    else{rd.onload=()=>ok({b64:String(rd.result).split(',')[1],mime:file.type||'application/octet-stream'});rd.readAsDataURL(file)}});
  const themF=async list=>{for(const file of list){
    if(file.size>TEP_MAX){toast(file.name+' quá lớn (tối đa 25 MB)');continue}
    const mime=kieuTep(file);
    if(!mime){toast(file.name+': chỉ nhận PDF, ảnh, Word hoặc Excel');continue}
    const x={id:++fid,name:file.name,up:'dang',so:0,cands:[],ia:'dang',muc:null,thang:null};F.push(x);veThe(x,file);trangThai(x);
    (async()=>{try{
      // Tải thẳng lên kho Storage ở dạng nhị phân. KHÔNG đưa bytes xuyên qua Edge Function:
      // base64 phình 1,33 lần (20 MB -> 26,7 MB) mà mỗi lượt gọi chỉ có 2 giây CPU và 256 MB
      // bộ nhớ — đúng cái tường đã làm rớt 546 ở v80 và v88.
      const duong_dan=uid()+'/'+(file.name.replace(/[^\w.\-() ]+/g,'_').slice(-120)||'hoso');
      const {error:eUp}=await sb.storage.from('ho-so-chi').upload(duong_dan,file,{contentType:mime,upsert:false});
      if(eUp)throw new Error(/exceeded|too large/i.test(eUp.message||'')?'Tệp vượt mức 25 MB của kho':eUp.message);
      let b64_doc,text_doc,mime_doc;
      if(mime==='application/pdf'){
        try{const t=await chuTrang1(file);if(t.replace(/\s/g,'').length>120&&/\d{1,3}[.,]\d{3}/.test(t))text_doc=t}catch(e){console.warn('pdf text',e)}
        if(!text_doc){try{b64_doc=await trang1(file);mime_doc='image/jpeg'}catch(e){console.warn('pdf.js',e)}}}
      else if(/^image\//.test(mime)){try{const r=await docB64(file);b64_doc=r.b64;mime_doc=r.mime}catch(e){console.warn('anh',e)}}
      const coDoc=!!(text_doc||b64_doc);
      if(coDoc)(async()=>{try{const {data:pl}=await sb.functions.invoke('kh-ghi',{body:{action:'phan_loai',muc:ds.map(r=>({id:r.id,t:((r.stt||'')+' '+r.hang_muc+' ('+cha(r)+')').slice(0,110)})),text_doc,b64_doc,mime_doc}});
        if(pl&&pl.id&&ds.some(r=>r.id===pl.id)){x.muc=pl.id;x.ia='ok';x.tin=pl.tin_cay;x.tomtat=pl.tom_tat||'';if(pl.thang>=1&&pl.thang<=12)x.thang=pl.thang;if(pl.so>0&&!x.so){x.so=pl.so;tomSo(x)}}else{x.ia='khong';x.tomtat=pl&&pl.tom_tat||'';if(pl&&pl.so>0&&!x.so){x.so=pl.so;tomSo(x)}}
      }catch(e){x.ia='khong'}veAI(x)})();else{x.ia='khong';veAI(x)}
      const {data,error}=await sb.functions.invoke('kh-ghi',{body:{action:'doc',ten_file:file.name,mime,duong_dan,b64_doc,text_doc,mime_doc}});
      let loi=error?(data&&data.loi)||error.message:data&&data.loi;
      if(error&&error.context&&error.context.json){try{loi=(await error.context.json()).loi||loi}catch(e){}}
      if(loi)throw new Error(loi);
      x.tam=data.tam;x.cands=[data.best,...(data.cands||[])].filter((c,i,a)=>c&&a.indexOf(c)===i).slice(0,3);if(!x.so&&data.best){x.so=data.best;tomSo(x)}
      x.msg=data.khop?'Số gợi ý khớp với số bằng chữ trên phiếu':'';
      x.up='ok';
    }catch(e){x.up='loi';x.msg='Chưa tải được hồ sơ lên Drive: '+(e.message||e)+'. Bỏ file này rồi thả lại.'}
    trangThai(x)})()}};
  const dz=$('#dz'),fi=$('#fi');
  dz.onclick=()=>fi.click();fi.onchange=()=>{themF([...fi.files]);fi.value=''};
  ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('on')}));
  dz.addEventListener('drop',e=>themF([...e.dataTransfer.files]));
  $('#nv').onclick=()=>{document.getElementById('khst')?.remove();ve2()};
  if($('#nhoan'))$('#nhoan').onclick=async()=>{
    if(!confirm('Hoàn tác phiếu: '+vua.txt+'?\nSố tiền sẽ trừ khỏi ô tháng, hồ sơ chuyển sang thư mục _da_huy trên Drive.'))return;
    const b=A().ban($('#nhoan'));
    let data,error,loi;for(const q of (vua.rqs||[vua.rq])){({data,error}=await sb.functions.invoke('kh-ghi',{body:{action:'hoan',rq:q}}));
    loi=error?(data&&data.loi)||error.message:data&&data.loi;
    if(error&&error.context&&error.context.json){try{loi=(await error.context.json()).loi||loi}catch(e){}}if(loi)break}
    A().ban(b,false);
    if(loi)return toast(loi);
    vua=null;toast('Đã hoàn tác');await ve();nhap();
  };
  const rqs=new Map();
  $('#ng').onclick=async()=>{
    if(F.some(dang))return toast('Đợi hồ sơ tải lên xong (vài giây)');if(F.some(x=>x.up==='loi'))return toast('Có hồ sơ chưa tải lên được, bỏ nó rồi thả lại');
    if(F.some(x=>x.ia==='dang'))return toast('Đợi app đọc xong phiếu (vài giây)');
    if(F.some(x=>!(x.so>0)))return toast('Có hồ sơ chưa có số tiền, nhập hoặc bỏ nó đi');
    if(F.some(x=>!(x.muc||chon)))return toast('Có hồ sơ chưa chọn hạng mục');
    const th0=+document.querySelector('.nh-t .on').dataset.m,tay=Number($('#ns').value.replace(/\D/g,''));
    if(tay>0&&!chon)return toast('Chọn khoản chi cho số nhập tay');
    const nhom=new Map(),them=(idr,th,it)=>{const k=idr+'|'+th;if(!nhom.has(k))nhom.set(k,{id:idr,th,items:[],files:[]});const g=nhom.get(k);g.items.push(it);return g};
    F.forEach(x=>them(x.muc||chon,x.thang||th0,{so:x.so,tam:x.tam,ten_file:x.name}).files.push(x));
    if(tay>0)them(chon,th0,{so:tay,ghi_chu:$('#ng2').value});
    if(!nhom.size)return toast('Thả hồ sơ hoặc nhập số tiền');
    const G=[...nhom.entries()].map(([k,g])=>({k,...g,r:rows.find(x=>x.id==g.id),tong:g.items.reduce((a,x)=>a+x.so,0)}));
    if(!confirm(G.map(g=>'• '+(g.r.stt||'')+' '+g.r.hang_muc+' · T'+g.th+': '+g.items.map(x=>n(x.so)).join(' + ')+' = '+n(g.tong)+' đ').join('\n')+(F.length?'\n\nLưu '+F.length+' hồ sơ vào thư mục tương ứng trên Drive':'')+'\n\nGhi vào Sheet?'))return;
    const b=A().ban($('#ng'));
    const xong=[];let loiCuoi='';
    for(const g of G){
      if(!rqs.has(g.k))rqs.set(g.k,uid());
      const rq=rqs.get(g.k);
      const {data,error}=await sb.functions.invoke('kh-ghi',{body:{id:g.r.id,thang:g.th,items:g.items,rq}});
      let loi=error?(data&&data.loi)||error.message:data&&data.loi;
      if(error&&error.context&&error.context.json){try{loi=(await error.context.json()).loi||loi}catch(e){}}
      if(loi){if(/Mã phiếu/.test(loi))rqs.delete(g.k);loiCuoi=loi+(error&&!(data&&data.loi)&&!/Mã phiếu/.test(loi)?' — nếu mất mạng, bấm lại: hệ thống không cộng đôi':'');break}
      xong.push({g,rq:data.rq||rq,trung:data.trung,links:data.links,kiem:data.kiem,thu_muc:data.thu_muc});
    }
    A().ban(b,false);
    if(xong.length){
      vua={txt:xong.map(z=>z.g.items.map(x=>n(x.so)).join(' + ')+' = '+n(z.g.tong)+' đ → '+(z.g.r.stt||'')+' '+z.g.r.hang_muc+' (T'+z.g.th+')').join('; '),rq:xong[0].rq,rqs:xong.map(z=>z.rq),t:Date.now()};
      toast((xong.some(z=>z.trung)?'Có phiếu đã ghi trước đó, không cộng lại. ':'')+'Đã ghi '+xong.length+' khoản vào Sheet'+(xong.some(z=>z.links&&z.links.length)?' · đã lưu hồ sơ vào Drive':''));
      if(xong.some(z=>z.kiem===false))alert('Đã ghi, nhưng số trong ô tháng khác dự kiến (có thể ai đó đang sửa tay Sheet). Mở Sheet kiểm lại ô này.');
    }
    if(loiCuoi){toast(loiCuoi+(xong.length?' (đã ghi '+xong.length+'/'+G.length+' khoản, bấm Cộng lần nữa để ghi nốt, khoản đã ghi không bị cộng đôi)':''));if(!xong.length)return}
    if(loiCuoi)return;
    await ve();nhap();
  };
}
const f=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const capNhat=()=>{const t=rows.reduce((m,r)=>r.cap_nhat&&r.cap_nhat>m?r.cap_nhat:m,'');return t?new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}):'—'};
// ---- Mục A: Khám và điều trị bệnh ----
// Khác hẳn nhập chi: đây là SỐ ĐẾM chốt một lần cuối tháng (lần khám, lượt điều trị),
// không phải tiền gom từ nhiều phiếu. Nên app ĐẶT ĐÈ số của tháng chứ không cộng dồn;
// gõ sai thì gõ lại là xong. Mỗi tháng có 2 cột trong Sheet: BHYT và Dịch vụ.
const dsMucA=()=>rows.filter(r=>['Lần','Lượt'].includes(r.dvt||''));
function nhapA(){
  const {sb,$,esc,toast,ban}=A();
  const nay=new Date();
  let th=nay.getMonth()===0?12:nay.getMonth(); // mặc định tháng trước, vì báo cáo làm đầu tháng sau
  const ve3=()=>{
    const mA=dsMucA();
    $('#nd').innerHTML=`<button class="sec" id="alui">← Kế hoạch – sử dụng</button>
    <div class="card"><h3>Mục A — Khám và điều trị bệnh</h3>
      <p class="mut">Số của từng tháng, ghi thẳng vào tab KH 2026 của Bảng thu chi. Gõ sai thì gõ lại, app đặt đè số cũ và ghi vết vào Nhật ký app.</p>
      <label for="ath">Tháng</label>
      <select id="ath">${Array.from({length:12},(_,i)=>`<option value="${i+1}"${i+1===th?' selected':''}>Tháng ${i+1}</option>`).join('')}</select>
    </div>
    ${mA.map(r=>{
      const b=(r.thang||[])[th-1],d=(r.thang_dv||[])[th-1];
      const t=(b==null&&d==null)?null:(b||0)+(d||0);
      const ca=(r.thang||[]).reduce((a,x)=>a+(x||0),0)+(r.thang_dv||[]).reduce((a,x)=>a+(x||0),0);
      return `<div class="card"><b>${esc((r.stt||'')+'. '+r.hang_muc)}</b> <span class="mut">(${esc(r.dvt||'')})</span>
      <div style="display:flex;gap:10px;margin-top:6px">
        <div style="flex:1"><label for="ab${r.id}">BHYT</label><input id="ab${r.id}" type="number" inputmode="numeric" min="0" step="1" value="${b==null?'':b}" placeholder="chưa có"></div>
        <div style="flex:1"><label for="ad${r.id}">Dịch vụ</label><input id="ad${r.id}" type="number" inputmode="numeric" min="0" step="1" value="${d==null?'':d}" placeholder="chưa có"></div>
      </div>
      <div class="mut" style="margin-top:4px">Tháng ${th}: <b>${t==null?'chưa có':n(t)}</b> · cả năm tới nay ${n(ca)} / KH ${n(r.kh_nam)}</div></div>`}).join('')}
    <button class="full" id="alu"><i class="ic" data-i="luu"></i> Lưu vào Sheet</button>
    <div class="mut" id="aloi" role="alert" style="margin-top:6px"></div>`;
    $('#alui').onclick=()=>ve2();
    $('#ath').onchange=e=>{th=+e.target.value;ve3()};
    $('#alu').onclick=async e=>{
      const a=ban(e.target);$('#aloi').textContent='';
      const gui=dsMucA().map(r=>({r,bhyt:$('#ab'+r.id).value.trim(),dv:$('#ad'+r.id).value.trim()}))
        .filter(x=>x.bhyt!==''||x.dv!=='');
      if(!gui.length){ban(a,false);$('#aloi').textContent='Chưa nhập số nào. Gõ ít nhất một ô rồi bấm Lưu.';return}
      const loi=[];
      for(const x of gui){
        const {data,error}=await sb.functions.invoke('kh-ghi',{body:{action:'dat',id:x.r.id,thang:th,
          bhyt:x.bhyt===''?null:Number(x.bhyt),dv:x.dv===''?null:Number(x.dv)}});
        if(error||!data||data.loi)loi.push(x.r.hang_muc+': '+((data&&data.loi)||(error&&error.message)||'không ghi được'));
      }
      const {data:moi}=await sb.from('kh_dong').select('id,thu_tu,stt,hang_muc,dvt,cap,kh_nam,sd_nam,thang,thang_dv,ghi_chu,cap_nhat').order('thu_tu');
      if(moi)rows=moi;
      ban(a,false);ve3();
      if(loi.length)$('#aloi').textContent=loi.join(' · ');
      else toast('Đã ghi mục A tháng '+th+' vào Sheet');
    };
  };
  ve3();
}
function ve2(){
  const {$,esc}=A();
  const L=rows.filter(r=>r.cap<=(ds?9:2)||false);
  const top=rows.filter(r=>r.cap===0&&r.kh_nam!=null);
  const thu=rows.find(r=>r.stt==='B'),chi=rows.find(r=>r.stt==='C');
  const hien=r=>{
    const t=r.sd_nam!=null&&r.sd_nam!==0?r.sd_nam:(r.thang?r.thang.reduce((a,b)=>a+(b||0),0):null);
    const p=ty(t,r.kh_nam);
    return `<div class="card" data-k="${r.id}" style="margin-left:${Math.min(r.cap,3)*8}px;padding:10px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc((r.stt||'')+' '+r.hang_muc)}</b><span class="tag">${p==null?'':p+'%'}</span></div>
    <div class="mut">KH ${n(r.kh_nam)} · Đã dùng ${n(t)} ${esc(r.dvt||'')}</div>${p!=null?`<div style="height:6px;background:#dde7e0;border-radius:3px;margin-top:4px"><div style="height:6px;width:${Math.min(p,100)}%;background:${p>100?'#c0392b':'var(--pri)'};border-radius:3px"></div></div>`:''}
    ${r.ghi_chu?`<div class="mut" style="font-size:12px">${esc(r.ghi_chu)}</div>`:''}</div>`};
  $('#nd').innerHTML=`<h3>Kế hoạch – sử dụng 2026</h3><div class="mut">Nguồn: Bảng thu chi (tab KH 2026). Số đã dùng đến tháng gần nhất có dữ liệu.</div>
  <div class="kpi" style="display:flex;gap:8px;margin:8px 0">${[thu,chi].filter(Boolean).map(r=>`<div class="card" style="flex:1"><div class="mut">${esc(r.hang_muc)}</div><b>${n(r.kh_nam)}</b></div>`).join('')}</div>
  ${bieuDo()}${NT?'<button class="full" id="nhn"><i class="ic" data-i="soan"></i> Nhập số chi tháng</button><button class="sec" id="nha" style="width:100%;margin-top:6px"><i class="ic" data-i="y-te"></i> Nhập mục A — khám và điều trị</button>':''}<div class="mut" style="font-size:12px;margin:4px 0">Số liệu cập nhật lúc ${esc(capNhat())} · <a href="#" id="khlm"><i class="ic" data-i="lam-moi"></i> Làm mới từ Sheet</a></div><label><input type="checkbox" id="khct" ${ds?'checked':''}> Hiện chi tiết</label><div class="khl">${L.map(hien).join('')}</div>`;
  document.querySelectorAll('[data-k]').forEach(e=>e.onclick=()=>{const r=rows.find(x=>x.id==e.dataset.k);if(r.thang){mo=r.id;ve2();scrollTo(0,0)}});
  if($('#nhn'))$('#nhn').onclick=nhap;
  if($('#nha'))$('#nha').onclick=nhapA;
  $('#khlm').onclick=async e=>{e.preventDefault();const a=A().ban(e.target);
    const {data,error}=await A().sb.functions.invoke('kh-dong-bo',{body:{}});
    if(error||!data||data.loi){A().toast((data&&data.loi)||'Chưa làm mới được, thử lại sau');A().ban(a,false);return}
    await ve();A().toast(data.cap_nhat?'Đã cập nhật '+data.cap_nhat+' dòng từ Sheet':'Số liệu đã khớp Sheet')};
  $('#khct').onchange=e=>{ds=e.target.checked;ve2()};
}
window.KH={ve};
})();

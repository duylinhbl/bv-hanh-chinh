(()=>{
const A=()=>window.BVAPP, $=s=>document.querySelector(s);
const TH=['CN','Hai','Ba','Tư','Năm','Sáu','Bảy'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const dm=s=>{const d=pd(s);return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')};
const days=(a,b)=>{const r=[];for(let d=a;d<=b;d=add(d,1))r.push(d);return r};
const isBS=p=>p&&/\bbs\b|bác s/i.test((p.chuc_vu||'')+' '+(p.chuyen_mon||''));
let P=[],PM={},VT=[],CAM=[],NAME={},duocXep=false,NHOM={};
const idTen=t=>(P.find(p=>p.ho_ten===t)||{}).id;

async function nap(){
  const [a,b,c,d,e]=await Promise.all([A().sb.rpc('ds_nguoi_truc'),A().sb.from('vi_tri_truc').select('*').order('id'),A().sb.from('cam_truc_chung').select('a,b'),A().sb.rpc('duoc_xep'),A().sb.from('nhom_truc').select('*').order('thu_tu')]);
  apNap({nguoi:a.data,vi_tri:b.data,cam:c.data,duoc_xep:d.data,nhom:e.data});
}
// v213: dùng chung cho nap() (hỏi lẻ) và lich_truc_mo (1 lượt)
function apNap(o){
  NHOM={};(o.nhom||[]).forEach(g=>(NHOM[g.vi_tri_id]=NHOM[g.vi_tri_id]||[]).push(g));
  P=o.nguoi||[];PM={};P.forEach(p=>PM[p.id]=p);VT=o.vi_tri||[];CAM=o.cam||[];duocXep=!!o.duoc_xep;
  const last=p=>p.ho_ten.trim().split(/\s+/);const cnt={};
  P.filter(p=>!p.khong_truc).forEach(p=>{const k=last(p).slice(-1)[0];cnt[k]=(cnt[k]||0)+1});
  P.forEach(p=>{const w=last(p),k=w.slice(-1)[0];NAME[p.id]=p.ten_goi||(cnt[k]>1&&!p.khong_truc?w.slice(-2).join(' '):k)});
}
const nm=id=>{const p=PM[id];return p?(isBS(p)?'BS ':'')+NAME[id]:'?'};

// ----- kiểm tra quy tắc cho 1 ngày -----
function canhBao(m,ngay){
  const w=[],ids=[0,1].map(i=>m[`${ngay}|2|${i}`]).filter(Boolean);
  for(const [k,v] of Object.entries(m)){if(k.startsWith(ngay)&&v&&PM[v]&&PM[v].khong_truc)w.push(`${NAME[v]} không tham gia trực`)}
  if(ids.length===2){
    const [x,y]=ids;
    if(x===y)w.push('Trực viện: trùng một người');
    else{
      if(CAM.some(c=>(c.a===x&&c.b===y)||(c.a===y&&c.b===x)))w.push(`Trực viện: ${NAME[x]} và ${NAME[y]} không trực chung`);
      const kx=PM[x]?.khoa,ky=PM[y]?.khoa;
      if(kx&&kx===ky&&kx!=='KHOA KHÁM BỆNH')w.push(`Trực viện: cùng ${kx} (chỉ Khoa Khám bệnh được 2 bác sĩ)`);
    }
  }
  const ld=m[`${ngay}|1|0`],BS3=['Nguyễn Đắc Lộc','Nguyễn Hữu Danh','Tô Văn Châu'].map(idTen),CH=idTen('Tô Văn Châu');
  if(ld&&BS3.includes(ld)&&!ids.includes(ld))w.push(`${NAME[ld]} trực lãnh đạo thì cũng là bác sĩ trực viện (cột 1)`);
  if(CH&&ids.includes(CH)&&![0,1].map(i=>m[`${ngay}|4|${i}`]).includes(CH))w.push('Châu trực viện thì trực luôn Siêu âm');
  return [...new Set(w)];
}

// ----- tải / lưu kỳ -----
async function taiKy(ky){
  const {data}=await A().sb.from('lich_truc').select('ngay,vi_tri_id,thu_tu,nguoi_id').gte('ngay',ky.tu_ngay).lte('ngay',ky.den_ngay).limit(5000);
  const m={};(data||[]).forEach(r=>m[`${r.ngay}|${r.vi_tri_id}|${r.thu_tu}`]=r.nguoi_id);return m;
}
async function luu(ky,m){
  const rows=Object.entries(m).filter(([,v])=>v).map(([k,v])=>{const [ngay,vt,tt]=k.split('|');return{ngay,vi_tri_id:+vt,thu_tu:+tt,nguoi_id:v}});
  const d=await A().sb.from('lich_truc').delete().gte('ngay',ky.tu_ngay).lte('ngay',ky.den_ngay);
  if(d.error)throw d.error;
  for(let i=0;i<rows.length;i+=500){const r=await A().sb.from('lich_truc').insert(rows.slice(i,i+500));if(r.error)throw r.error}
}

// ----- màn hình chính tab Lịch trực -----
async function ve(){
  const {$:q,esc,fmt}=A();
  q('#nd').innerHTML='Đang tải…';
  try{
    const today=iso(new Date());
    // v213: 1 lượt lich_truc_mo thay cho 4 đợt hỏi nối đuôi; lỗi thì lùi về cách cũ
    let o=null;try{const r=await A().sb.rpc('lich_truc_mo',{p_tu:today});if(!r.error&&r.data&&r.data.nguoi)o=r.data}catch(_){}
    let mine,ks,dts,dds;
    if(o){apNap(o);mine={data:o.mine};ks={data:o.ky};dts=o.doi||[];dds=o.doi_duyet||[]}
    else{
    await nap();
    [mine,ks]=await Promise.all([
      A().sb.from('lich_truc').select('ngay,vi_tri_id,thu_tu').eq('nguoi_id',A().me.id).gte('ngay',today).order('ngay').limit(40),
      A().sb.from('lich_truc_ky').select('*').order('tu_ngay',{ascending:false}).limit(12)]);
    dts=(await A().sb.from('doi_truc').select('*').gte('tao_luc',new Date(Date.now()-45*864e5).toISOString()).order('tao_luc',{ascending:false}).limit(40)).data||[];
    dds=dts.length?((await A().sb.from('doi_truc_duyet').select('*').in('doi_id',dts.map(x=>x.id))).data||[]):[];
    }
    const vtn=Object.fromEntries(VT.map(v=>[v.id,v.ten]));
    q('#nd').innerHTML=doiHtml(dts,dds,vtn)+`<div class="luoi l2"><div class="card"><h3>Ca trực sắp tới của tôi</h3>${(mine.data||[]).map(r=>`<div class="row" style="justify-content:space-between;padding:4px 0"><b>${TH[pd(r.ngay).getDay()]} ${dm(r.ngay)}</b><span>${esc(vtn[r.vi_tri_id]||'')} ${r.ngay>today?`<button class="sec" style="padding:4px 10px;font-size:13px" data-dt="${r.ngay}|${r.vi_tri_id}|${r.thu_tu}"><i class="ic" data-i="lam-moi"></i> Đổi trực</button>`:''}</span></div>`).join('')||'<p class="mut">Chưa có ca nào được công bố.</p>'}</div>
    <div class="card"><h3>Lịch trực toàn viện</h3>${(ks.data||[]).map(k=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span>${dm(k.tu_ngay)} – ${dm(k.den_ngay)} ${k.trang_thai==='nhap'?'<span class="tag amb">Nháp</span>':'<span class="tag grn">Đã công bố</span>'}</span><span><button class="sec" data-xem="${k.id}"><i class="ic" data-i="xem"></i> Xem</button> ${duocXep?`<button data-sua="${k.id}"><i class="ic" data-i="soan"></i> Sửa</button>`:''} ${A().me.la_quan_tri?`<button class="dng" data-xoa="${k.id}"><i class="ic" data-i="xoa"></i> Xóa</button>`:''}</span></div>`).join('')||'<p class="mut">Chưa có kỳ lịch.</p>'}
    ${duocXep?'<button class="full" id="moiky"><i class="ic" data-i="lich"></i> Tạo kỳ lịch mới</button>':''}</div></div>`;
    ganDoi(dts,dds);
    document.querySelectorAll('[data-dt]').forEach(b=>b.onclick=()=>formDoi(b.dataset.dt));
    const kmap=Object.fromEntries((ks.data||[]).map(k=>[k.id,k]));
    document.querySelectorAll('[data-xem]').forEach(b=>b.onclick=()=>xem(kmap[b.dataset.xem]));
    document.querySelectorAll('[data-sua]').forEach(b=>b.onclick=()=>soan(kmap[b.dataset.sua]));
    document.querySelectorAll('[data-xoa]').forEach(b=>b.onclick=()=>xoaKy(kmap[b.dataset.xoa]));
    if($('#moiky'))$('#moiky').onclick=()=>kyMoi(ks.data||[]);
  }catch(e){q('#nd').innerHTML='<p class="mut">Lỗi: '+A().esc(e.message||e)+'</p>'}
}

const TTD={cho_b:['Chờ người kia trả lời','amb'],cho_duyet:['Chờ trưởng khoa/BGĐ duyệt','amb'],cho_khth:['Chờ KHTH xác nhận','amb'],da_doi:['Đã đổi','grn'],tu_choi:['Bị từ chối','red'],huy:['Đã hủy','']};
const hten=id=>(PM[id]||{}).ho_ten||'?';
const caTxt=(n,v,vtn)=>n?`${TH[pd(n).getDay()]} ${dm(n)} · ${vtn[v]||''}`:'';
function doiHtml(dts,dds,vtn){
  const me=A().me.id,esc=A().esc;
  const ds=dts.filter(x=>x.nguoi_a===me||x.nguoi_b===me||dds.some(d=>d.doi_id===x.id&&d.nguoi_id===me)||duocXep||A().me.la_quan_tri);
  if(!ds.length)return '';
  const cards=ds.map(x=>{const du=dds.filter(d=>d.doi_id===x.id),t=TTD[x.trang_thai];
    const act=[];
    if(x.trang_thai==='cho_b'&&x.nguoi_b===me)act.push(['b1','Đồng ý',''],['b0','Từ chối','sec']);
    if(x.trang_thai==='cho_duyet'&&du.some(d=>d.nguoi_id===me&&!d.kq))act.push(['d1','Đồng ý',''],['d0','Không đồng ý','sec']);
    if(x.trang_thai==='cho_khth'&&duocXep)act.push(['k1','Xác nhận đổi lịch',''],['k0','Không chấp thuận','sec']);
    if(x.nguoi_a===me&&['cho_b','cho_duyet','cho_khth'].includes(x.trang_thai))act.push(['h','Hủy yêu cầu','sec']);
    return `<div class="card" style="border-left:5px solid var(--gold)"><div class="row" style="justify-content:space-between"><b><i class="ic" data-i="lam-moi"></i> ${esc(hten(x.nguoi_a))} ⇄ ${esc(hten(x.nguoi_b))}</b><span class="tag ${t[1]}">${t[0]}</span></div>
      <div class="mut">${esc(hten(x.nguoi_a))}: ${esc(caTxt(x.ngay_a,x.vt_a,vtn))}<br>${x.ngay_b?esc(hten(x.nguoi_b))+': '+esc(caTxt(x.ngay_b,x.vt_b,vtn)):esc(hten(x.nguoi_b))+' trực thay (không trả ca)'}${x.ly_do?'<br>Lý do: '+esc(x.ly_do):''}${x.y_kien_tu_choi?'<br><span style="color:var(--red)">'+esc(x.y_kien_tu_choi)+'</span>':''}</div>
      ${du.length?`<div class="mut" style="margin-top:4px">${du.map(d=>(d.kq==='dong_y'?'<i class="ic" data-i="xong"></i> ':d.kq==='tu_choi'?'<i class="ic" data-i="loi"></i> ':'<i class="ic" data-i="o-trong"></i> ')+' '+esc(hten(d.nguoi_id))+(d.nhom==='bgd'?' (BGĐ)':'')).join(' · ')}</div>`:''}
      ${act.length?`<div class="row" style="margin-top:8px">${act.map(a=>`<button class="${a[2]}" data-da="${a[0]}|${x.id}">${a[1]}</button>`).join('')}</div>`:''}</div>`}).join('');
  return `<div class="card" style="padding:10px 12px 2px"><h3>Đổi trực</h3>${cards}</div>`;
}
function ganDoi(){
  document.querySelectorAll('[data-da]').forEach(b=>b.onclick=async()=>{
    const [k,id]=b.dataset.da.split('|'),sb=A().sb;let r;
    const yk=()=>prompt('Lý do (có thể để trống):')||null;
    if(k==='b1')r=await sb.rpc('tra_loi_doi_b',{p_id:id,p_dong_y:true});
    else if(k==='b0'){const y=yk();r=await sb.rpc('tra_loi_doi_b',{p_id:id,p_dong_y:false,p_y_kien:y})}
    else if(k==='d1')r=await sb.rpc('duyet_doi_truc',{p_id:id,p_dong_y:true});
    else if(k==='d0'){const y=yk();r=await sb.rpc('duyet_doi_truc',{p_id:id,p_dong_y:false,p_y_kien:y})}
    else if(k==='k1'){if(!confirm('Xác nhận đổi? Lịch trực sẽ được cập nhật ngay.'))return;r=await sb.rpc('khth_duyet_doi',{p_id:id,p_dong_y:true})}
    else if(k==='k0'){const y=yk();r=await sb.rpc('khth_duyet_doi',{p_id:id,p_dong_y:false,p_y_kien:y})}
    else if(k==='h'){if(!confirm('Hủy yêu cầu đổi trực này?'))return;r=await sb.rpc('huy_doi_truc',{p_id:id})}
    if(r&&r.error)return A().toast('Lỗi: '+r.error.message);
    A().toast('Đã ghi nhận');ve();
  });
}
async function formDoi(key){
  const [ng,vt,tt]=key.split('|'),esc=A().esc,me=A().me.id,today=iso(new Date());
  const vtn=Object.fromEntries(VT.map(v=>[v.id,v.ten]));
  const fx=t=>(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
  const ds=P.filter(p=>p.id!==me&&!p.khong_truc);
  $('#nd').innerHTML=`<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px"><h3><i class="ic" data-i="lam-moi"></i> Đổi trực</h3>
   <div class="mut">Ca của bạn: <b>${TH[pd(ng).getDay()]} ${dm(ng)} · ${esc(vtn[vt]||'')}</b></div>
   <label>Đổi với ai</label><input id="nq" placeholder="Gõ tên để lọc…" autocomplete="off"><select id="nb"></select>
   <label>Ca của người đó mà bạn sẽ nhận lại</label><select id="cb"></select>
   <label>Lý do</label><textarea id="ld"></textarea>
   <button class="full" id="gd"><i class="ic" data-i="gui"></i> Gửi đề nghị đổi trực</button><p class="mut" id="loi"></p></div>`;
  const dien=q=>{const x=fx(q),l=ds.filter(p=>!x||fx(p.ho_ten+' '+(p.khoa||'')).includes(x)).slice(0,60);
    $('#nb').innerHTML=l.map(p=>`<option value="${p.id}">${esc(p.ho_ten)}${p.khoa?' · '+esc(p.khoa.replace(/^(KHOA|PHÒNG) /,'')):''}${p.nam_sinh?' · '+p.nam_sinh:''}</option>`).join('')||'<option value="">Không có ai khớp</option>';
    if(x&&l.length)$('#nb').value=l[0].id;caB()};
  const caB=async()=>{const b=$('#nb').value;$('#cb').innerHTML='<option value="">Không trả ca (nhờ trực thay)</option>';if(!b)return;
    const {data}=await A().sb.from('lich_truc').select('ngay,vi_tri_id,thu_tu').eq('nguoi_id',b).gt('ngay',today).order('ngay').limit(30);
    $('#cb').innerHTML+=(data||[]).map(r=>`<option value="${r.ngay}|${r.vi_tri_id}|${r.thu_tu}">${TH[pd(r.ngay).getDay()]} ${dm(r.ngay)} · ${esc(vtn[r.vi_tri_id]||'')}</option>`).join('')};
  $('#nq').oninput=()=>dien($('#nq').value);$('#nb').onchange=caB;dien('');
  $('#lui').onclick=ve;
  $('#gd').onclick=async()=>{
    if(!$('#nb').value)return $('#loi').textContent='Chọn người đổi';
    const c=$('#cb').value?$('#cb').value.split('|'):[null,null,null];
    $('#gd').disabled=true;
    const r=await A().sb.rpc('tao_doi_truc',{p_ngay_a:ng,p_vt_a:+vt,p_tt_a:+tt,p_nguoi_b:$('#nb').value,p_ngay_b:c[0],p_vt_b:c[1]?+c[1]:null,p_tt_b:c[2]?+c[2]:null,p_ly_do:$('#ld').value});
    $('#gd').disabled=false;
    if(r.error)return $('#loi').textContent=r.error.message;
    A().toast('Đã gửi đề nghị, người kia sẽ nhận thông báo');ve();
  };
}
async function xoaKy(ky){
  if(!A().me.la_quan_tri)return;
  if(!confirm(`Xóa kỳ lịch ${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)} cùng toàn bộ phân công trong kỳ? Không khôi phục được.`))return;
  const a=await A().sb.from('lich_truc').delete().gte('ngay',ky.tu_ngay).lte('ngay',ky.den_ngay);
  if(a.error)return A().toast('Lỗi: '+a.error.message);
  const b=await A().sb.from('lich_truc_ky').delete().eq('id',ky.id);
  if(b.error)return A().toast('Lỗi: '+b.error.message);
  A().toast('Đã xóa kỳ lịch');ve();
}
function kyMoi(ds){
  const {$:q}=A();
  const last=ds.length?add(ds[0].den_ngay,1):iso(new Date());
  q('#nd').innerHTML=`<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px"><label>Từ ngày (thường là thứ Hai)</label><input id="tu" type="date" value="${last}"><label>Đến ngày</label><input id="den" type="date" value="${add(last,13)}"><button class="full" id="tao"><i class="ic" data-i="lich"></i> Tạo kỳ lịch</button><p class="mut" id="loi"></p></div>`;
  $('#lui').onclick=ve;
  $('#tao').onclick=async()=>{const {data,error}=await A().sb.from('lich_truc_ky').insert({tu_ngay:$('#tu').value,den_ngay:$('#den').value}).select().single();if(error)return $('#loi').textContent=error.message;soan(data)}
}

// ----- soạn lịch -----
async function soan(ky){
  const {$:q,esc,toast}=A();
  let m=await taiKy(ky),m0={...m};
  const dsNgay=days(ky.tu_ngay,ky.den_ngay);
  let tatca=false;
  const opt=(vt,cur)=>{
    let g=P.filter(p=>!p.khong_truc);
    if(!tatca&&vt.nhom!=='cbvc'){
      const gy=vt.goi_y_khoa||[];
      if(gy.length)g=g.filter(p=>gy.includes(p.khoa));
      if(vt.nguoi_cho_phep&&vt.nguoi_cho_phep.length)g=g.filter(p=>vt.nguoi_cho_phep.includes(p.id));
      else if(vt.ma==='truc_vien')g=g.filter(isBS);
    }
    if(cur&&PM[cur]&&!g.some(p=>p.id===cur))g=[PM[cur],...g];
    const o=p=>`<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(nm(p.id))} · ${esc((p.khoa||'').replace(/^(KHOA|PHÒNG) /,''))}${p.nam_sinh?' · '+p.nam_sinh:''}${p.khong_truc?' (không trực)':''}</option>`;
    return `<option value="">—</option>${g.map(o).join('')}`;
  };
  const nhomOpt=(v,n)=>{
    const cur=Array.from({length:v.so_nguoi},(_,i)=>m[`${n}|${v.id}|${i}`]||'').join(',');
    return '<option value="">— Chọn nhóm —</option>'+NHOM[v.id].map(g=>{const ds=g.thanh_vien.slice(0,v.so_nguoi);
      return `<option value="${g.id}" ${ds.join(',')===cur?'selected':''}>${esc(g.ten)} · NT ${esc(NAME[ds[0]]||'?')}: ${esc(ds.map(i=>NAME[i]||'?').join(', '))}</option>`}).join('');
  };
  const setCell=(key,id)=>{m[key]=id||null;const el=document.querySelector(`[data-k="${key}"]`);if(!el)return;
    if(id&&![...el.options].some(o=>o.value===id)){const o=document.createElement('option');o.value=id;o.textContent=nm(id);el.appendChild(o)}el.value=id||''};
  const tuDong=key=>{const [n,vt]=key.split('|');
    if(vt==='1'){const v=m[key],B=['Nguyễn Đắc Lộc','Nguyễn Hữu Danh','Tô Văn Châu'].map(idTen);if(v&&B.includes(v))setCell(`${n}|2|0`,v)}
    if(vt==='1'||vt==='2'){const CH=idTen('Tô Văn Châu');if(CH&&[0,1].some(i=>m[`${n}|2|${i}`]===CH)&&![0,1].some(i=>m[`${n}|4|${i}`]===CH))setCell(`${n}|4|0`,CH)}
  };
  const dung=()=>{
    q('#nd').innerHTML=`<button class="sec" id="lui">← Quay lại</button>
    <div class="card" style="margin-top:10px"><h3>${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)} ${ky.trang_thai==='nhap'?'<span class="tag amb">Nháp</span>':'<span class="tag grn">Đã công bố</span>'}</h3>
    <div class="row"><button class="sec" id="cp"><i class="ic" data-i="bang"></i> Sao chép từ kỳ trước</button><button class="sec" id="in"><i class="ic" data-i="in"></i> In</button></div>
    <label style="font-weight:400;margin-top:8px"><input id="ta" type="checkbox" style="width:auto" ${tatca?'checked':''}> Hiện toàn bộ nhân sự</label></div>
    ${dsNgay.map(n=>{const cb=pd(n).getDay()===0||pd(n).getDay()===6;
      return `<div class="card ngay" data-n="${n}"><h3>${TH[pd(n).getDay()]} ${dm(n)}<span class="loisl"></span></h3>${VT.filter(v=>v.nhom==='truc'||(cb&&v.nhom==='cbvc')).map(v=>`<label>${esc(v.ten)}</label>`+(NHOM[v.id]?`<select data-g="${n}|${v.id}" style="margin-bottom:4px">${nhomOpt(v,n)}</select>`:'')+Array.from({length:v.so_nguoi},(_,i)=>`<select data-k="${n}|${v.id}|${i}" style="margin-bottom:4px">${opt(v,m[`${n}|${v.id}|${i}`])}</select>`).join('')).join('')}</div>`}).join('')}
    <div class="card"><button class="full" id="luu">Lưu</button>${ky.trang_thai==='nhap'?'<button class="full" id="cb"><i class="ic" data-i="loa"></i> Công bố lịch</button>':''}<p class="mut" id="loi"></p></div>`;
    /* Cảnh báo quy tắc trực hiện bằng POPUP ngay lúc chọn sai, không phải dòng chữ đỏ
       dưới thẻ ngày — anh Linh 08/12: "hiện popup ra luôn chứ ko ghi 1 dòng chữ đỏ,
       chả ai xem cả". Thẻ ngày chỉ còn viền đỏ + số lỗi để lúc cuộn lại biết ngày nào còn sai. */
    const wr=()=>document.querySelectorAll('[data-n]').forEach(c=>{
      const w=canhBao(m,c.dataset.n);
      c.classList.toggle('coloi',w.length>0);
      const b=c.querySelector('.loisl');if(b)b.textContent=w.length||'';
    });
    const baoNgay=async(n,cu)=>{
      const moi=canhBao(m,n).filter(x=>!cu.includes(x));
      if(moi.length)await A().hop(`Sai quy tắc trực — ${TH[pd(n).getDay()]} ${dm(n)}`,moi,[['OK','',true]]);
    };
    document.querySelectorAll('[data-k]').forEach(s=>s.onchange=async()=>{
      const n=s.dataset.k.split('|')[0],cu=canhBao(m,n);
      m[s.dataset.k]=s.value||null;tuDong(s.dataset.k);wr();await baoNgay(n,cu)});
    document.querySelectorAll('[data-g]').forEach(s=>s.onchange=async()=>{const [n,vt]=s.dataset.g.split('|'),v=VT.find(x=>x.id===+vt),g=(NHOM[vt]||[]).find(x=>String(x.id)===s.value);
      const cu=canhBao(m,n);
      for(let i=0;i<v.so_nguoi;i++)setCell(`${n}|${vt}|${i}`,g?g.thanh_vien[i]:null);wr();await baoNgay(n,cu)});wr();
    $('#lui').onclick=ve;
    $('#ta').onchange=()=>{tatca=$('#ta').checked;dung()};
    $('#in').onclick=()=>inLich(ky,m);
    $('#cp').onclick=async()=>{
      const {data}=await A().sb.from('lich_truc_ky').select('*').lt('tu_ngay',ky.tu_ngay).order('tu_ngay',{ascending:false}).limit(1);
      if(!data||!data[0])return toast('Chưa có kỳ trước');
      const src=await taiKy(data[0]),off=Math.round((pd(ky.tu_ngay)-pd(data[0].tu_ngay))/864e5);
      m={};for(const [k,v] of Object.entries(src)){const [n,vt,tt]=k.split('|'),nn=add(n,off);if(nn<=ky.den_ngay&&!(PM[v]&&PM[v].khong_truc))m[`${nn}|${vt}|${tt}`]=v}
      dung();toast('Đã chép, kiểm tra lại rồi Lưu');
    };
    const dsCa=mm=>{const r={};for(const [k,v] of Object.entries(mm)){if(!v)continue;const [n,vt]=k.split('|');(r[v]=r[v]||new Set()).add(n+'|'+vt)}return r};
    const sv=async()=>{$('#loi').textContent='';try{await luu(ky,m);
      let bao=0;
      if(ky.trang_thai==='cong_bo'){const a=dsCa(m0),b=dsCa(m),ids=new Set([...Object.keys(a),...Object.keys(b)]),dd=[...ids].filter(i=>[...(a[i]||[])].sort().join()!==[...(b[i]||[])].sort().join());
        if(dd.length){const r=await A().sb.rpc('bao_dieu_chinh_truc',{p_nguoi:dd,p_tu:ky.tu_ngay,p_den:ky.den_ngay});if(r.error)throw r.error;bao=dd.length}}
      try{const kk=mm=>Object.entries(mm).filter(([,v])=>v),a0=Object.fromEntries(kk(m0)),a1=Object.fromEntries(kk(m));
        const them=[],bo=[],doi=[];for(const [k,v] of Object.entries(a1)){if(!(k in a0))them.push([k,v]);else if(a0[k]!==v)doi.push([k,a0[k],v])}for(const [k,v] of Object.entries(a0))if(!(k in a1))bo.push([k,v]);
        const ng=[...new Set(Object.keys(a1).map(k=>k.split('|')[0]))];
        await A().sb.from('nhat_ky_hoc').insert({loai:'lich_truc',nguoi_luu:A().me.id,du_lieu:{tu:ky.tu_ngay,den:ky.den_ngay,trang_thai:ky.trang_thai,anh_chup:Object.entries(a1),them,bo,doi,ngay_con_canh_bao:ng.filter(n=>canhBao(m,n).length)}})}catch(_){}
      m0={...m};toast(bao?`Đã lưu, đã báo ${bao} người bị thay đổi`:'Đã lưu');return true}catch(e){$('#loi').textContent='Lỗi lưu: '+e.message;return false}};
    $('#luu').onclick=sv;
    if($('#cb'))$('#cb').onclick=async()=>{
      const xau=dsNgay.filter(n=>canhBao(m,n).length);
      if(xau.length){
        const ds=xau.map(n=>`${TH[pd(n).getDay()]} ${dm(n)}: ${canhBao(m,n).join(' · ')}`);
        if(!await A().hop(`Còn ${xau.length} ngày sai quy tắc trực`,ds,
          [['Quay lại','sec',false],['Vẫn công bố','',true]]))return;
      }
      if(!await sv())return;
      const {error}=await A().sb.rpc('cong_bo_lich_truc',{p_ky:ky.id});
      if(error)return $('#loi').textContent=error.message;ky.trang_thai='cong_bo';toast('Đã công bố và báo cho người có ca');ve();
    };
  };
  dung();
}

// ----- xem (chỉ đọc) -----
async function xem(ky){
  const m=await taiKy(ky);
  A().$('#nd').innerHTML=`<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px"><h3>${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)}</h3><button class="sec" id="in"><i class="ic" data-i="in"></i> In / lưu PDF</button></div>`+
   days(ky.tu_ngay,ky.den_ngay).map(n=>`<div class="card"><h3>${TH[pd(n).getDay()]} ${dm(n)}</h3>${VT.filter(v=>v.nhom==='truc').map(v=>{const l=[0,1,2].map(i=>m[`${n}|${v.id}|${i}`]).filter(Boolean).map(nm).join(', ');return l?`<div class="row" style="justify-content:space-between"><span class="mut">${A().esc(v.ten)}</span><span>${A().esc(l)}</span></div>`:''}).join('')}</div>`).join('');
  $('#lui').onclick=ve;$('#in').onclick=()=>inLich(ky,m);
}

// ----- in đúng mẫu -----
function inLich(ky,m){
  const ds=days(ky.tu_ngay,ky.den_ngay),cols=VT.filter(v=>v.nhom==='truc');
  const cell=(n,v)=>[0,1,2].map(i=>m[`${n}|${v.id}|${i}`]).filter(Boolean).map((id,i)=>NHOM[v.id]&&i===0?`<b>${A().esc(nm(id))}</b>`:A().esc(nm(id))).join('<br>');
  const cb=VT.filter(v=>v.nhom==='cbvc');
  const rows=ds.map((n,i)=>(i&&i%7===0?`<tr class="sp"><td colspan="${2+cols.length}"></td></tr>`:'')+`<tr><td>${TH[pd(n).getDay()]==='CN'?'CN':TH[pd(n).getDay()]}</td><td>${dm(n)}</td>${cols.map(v=>`<td>${cell(n,v)}</td>`).join('')}</tr>`).join('');
  const cbr=ds.filter(n=>[0,6].includes(pd(n).getDay())).map(n=>`<tr><td>${TH[pd(n).getDay()]}</td><td>${dm(n)}</td>${cb.map(v=>`<td>${cell(n,v)}</td>`).join('')}</tr>`).join('');
  const w=window.open('','_blank');if(!w)return A().toast('Trình duyệt chặn cửa sổ in');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Lịch trực ${dm(ky.tu_ngay)}-${dm(ky.den_ngay)}</title><style>
  @page{size:A4;margin:10mm}body{font:12px 'Times New Roman',serif;color:#000}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:3px 4px;text-align:center;font-size:11px}.h{border:0;font-size:12px}.sp td{border:0;height:10px}h2{text-align:center;margin:10px 0}
  .t{display:flex;justify-content:space-between;text-align:center;font-weight:bold}</style>
  <div class="t"><div>CÔNG TY TNHH MTV CAO SU DẦU TIẾNG<br>BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div><div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>Độc lập - Tự do - Hạnh phúc</div></div>
  <h2>LỊCH TRỰC TUẦN BỆNH VIỆN TỪ NGÀY ${dm(ky.tu_ngay)}/${pd(ky.tu_ngay).getFullYear()} ĐẾN NGÀY ${dm(ky.den_ngay)}/${pd(ky.den_ngay).getFullYear()}</h2>
  <table><tr><th>Thứ</th><th>Ngày</th>${cols.map(v=>`<th>${A().esc(v.ten)}</th>`).join('')}</tr>${rows}</table>
  <p><b>* CBVC LÀM NGÀY:</b></p><table style="width:60%"><tr><th>Thứ</th><th>Ngày</th>${cb.map(v=>`<th>${A().esc(v.ten)}</th>`).join('')}</tr>${cbr}</table>
  <div class="t" style="margin-top:20px;justify-content:flex-end"><div>TP. Hồ Chí Minh, ngày ... tháng ... năm ${pd(ky.tu_ngay).getFullYear()}<br>GIÁM ĐỐC</div></div>
  <script>setTimeout(()=>print(),300)<\/script>`);w.document.close();
}
window.LICH={ve};
})();

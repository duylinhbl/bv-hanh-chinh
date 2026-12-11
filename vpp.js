// Đặt văn phòng phẩm / dụng cụ hành chính / biểu mẫu.
// Thay cho KiotViet. Không có kho: mua về phát luôn, số mua = số khoa đăng ký đã duyệt.
//
// Luồng: khoa chọn hàng → trưởng khoa gửi → TCHC duyệt → khoá kỳ → gom bảng tổng hợp
//        → nhập báo giá (kế thừa giá kỳ trước) → tờ trình → cấp phát → Mẫu 05-TT.
//
// Khoa CHỈ CHỌN hàng có sẵn. Không có món thì nhắn Zalo cho phòng, Thảo nhập.
// (anh Linh chốt 06/12: "chứ không phải họ muốn nhập gì nhập đâu")
(()=>{
const A=()=>window.BVAPP, $=s=>document.querySelector(s);
const moMan=f=>{const a=A();return a&&a.moMan?a.moMan(f):f()};

const esc=s=>A().esc(s);
const kd=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'')
            .replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/\s+/g,' ').trim();
const tien=n=>Number(n||0).toLocaleString('vi-VN')+' đ';
const ngay=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('vi-VN')};
const bỏĐvt=(t,d)=>{const r=new RegExp('\\s*\\(\\s*'+String(d||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*\\)\\s*$','i');return String(t||'').replace(r,'').trim()||t};
const thangVN=s=>{const d=new Date(s);return isNaN(d)?'':('tháng '+(d.getMonth()+1)+'/'+d.getFullYear())};
const NHOM={VPP:'Văn phòng phẩm',DCHC:'Dụng cụ hành chính',BM:'Biểu mẫu'};
const GH=60;                       // số kết quả tìm tối đa

let ky=null,          // kỳ đang mở
    don=null,         // đơn của khoa mình trong kỳ đó
    dong=[],          // [{ma,ten,nhom,dvt,so_luong,don_gia}]
    hanMuc={},        // {VPP:số, DCHC:số, BM:số}
    giaKy={},         // {mã: đơn giá của kỳ} — nạp một lần, khỏi hỏi lại mỗi lần thêm món
    tim={q:'',nhom:''},
    toKhoa=null;

// Ai được NỘP đơn vật tư của khoa. Trưởng khoa (gồm cả điều dưỡng trưởng, vì họ
// đang để vai trò truong_khoa) mặc nhiên có quyền. Ngoài ra còn cờ duoc_nop_don bật
// riêng cho từng người: PHÒNG TCKT và BAN GIÁM ĐỐC không có ai là truong_khoa, mà
// phong một người làm trưởng khoa chỉ để nộp đơn thì kéo theo cả đống quyền khác.
// v209: bỏ "trưởng khoa/BGĐ mặc nhiên" — chỉ quản trị và người được bật cờ duoc_nop_don.
// Điều dưỡng trưởng nộp đơn thì bật cờ cho họ trong màn Người dùng & phân quyền.
const duocNopDon=()=>{const m=A().me;
  return !!m&&!!(m.la_quan_tri||m.duoc_nop_don)};
// Kỳ đã chốt thì không ai sửa đơn được nữa, kể cả đơn còn đang nhập dở.
const kyMo=()=>!!ky&&ky.trang_thai==='mo';
const suaDuoc=()=>kyMo()&&don&&['nhap','tra_lai'].includes(don.trang_thai);

// ---------------------------------------------------------------- tải
async function nap(){
  const sb=A().sb, me=A().me;
  // Ưu tiên kỳ ĐANG MỞ; không có kỳ mở nào thì lấy kỳ mới nhất để xem lại.
  // Hai điều đã vấp:
  // 1. Chỉ lấy kỳ 'mo' -> vừa chốt kỳ là cả màn Vật tư trắng trơn, khoa không xem
  //    lại được đơn đã gửi mà nhìn vào thì tưởng app hỏng.
  // 2. Chỉ lấy kỳ mới nhất theo tháng -> mở kỳ 12/2026 trong khi đã có kỳ 01/2027
  //    bị khoá thì app vẫn bám vào 01/2027, mở kỳ xong vẫn không ai đăng ký được.
  const {data:ks}=await sb.from('vpp_ky').select('*')
                    .order('thang',{ascending:false}).limit(24);
  ky=(ks||[]).find(x=>x.trang_thai==='mo')||(ks||[])[0]||null;
  don=null; dong=[]; hanMuc={};
  if(!ky||!me.khoa_phong_id)return;

  const {data:d}=await sb.from('vpp_dang_ky').select('*')
                    .eq('ky_id',ky.id).eq('khoa_phong_id',me.khoa_phong_id).maybeSingle();
  don=d||null;

  if(don){
    const {data:ct}=await sb.from('vpp_dang_ky_ct')
      .select('ma,so_luong,so_luong_khoa,ghi_chu,vpp_danh_muc(ten,nhom,dvt)').eq('dang_ky_id',don.id);
    const {data:bg}=await sb.from('vpp_bao_gia').select('ma,don_gia').eq('ky_id',ky.id);
    const gia=Object.fromEntries((bg||[]).map(x=>[x.ma,Number(x.don_gia)]));
    giaKy=gia;
    dong=(ct||[]).map(x=>({ma:x.ma,so_luong:Number(x.so_luong),
      so_luong_khoa:x.so_luong_khoa==null?null:Number(x.so_luong_khoa),ghi_chu:x.ghi_chu||'',
      ten:x.vpp_danh_muc?.ten||x.ma,nhom:x.vpp_danh_muc?.nhom||'',dvt:x.vpp_danh_muc?.dvt||'',
      don_gia:gia[x.ma]||0}))
      .sort((a,b)=>a.nhom.localeCompare(b.nhom)||a.ten.localeCompare(b.ten,'vi'));
  }
  // Bảng giá của kỳ nạp MỘT lần ở đây. Trước đây mỗi lần thêm một món lại hỏi máy chủ
  // hai câu (tên món, giá món) — thêm 10 món là 20 lượt đi về thừa.
  if(!don){
    const {data:bg2}=await sb.from('vpp_bao_gia').select('ma,don_gia').eq('ky_id',ky.id);
    giaKy=Object.fromEntries((bg2||[]).map(x=>[x.ma,Number(x.don_gia)]));
  }
  const {data:vk}=await sb.from('vpp_khoa').select('to_so,khoi,khoa_phong(ten)')
                    .eq('khoa_phong_id',me.khoa_phong_id).maybeSingle();
  toKhoa=vk?{to_so:vk.to_so,khoi:vk.khoi,ten:vk.khoa_phong?.ten||''}:null;

  const nam=new Date(ky.thang).getFullYear();
  const {data:hm}=await sb.from('vpp_han_muc').select('nhom,so_tien_thang')
                    .eq('nam',nam).eq('khoa_phong_id',me.khoa_phong_id);
  (hm||[]).forEach(x=>hanMuc[x.nhom]=Number(x.so_tien_thang));
}

const tongNhom=n=>dong.filter(d=>d.nhom===n).reduce((s,d)=>s+d.so_luong*d.don_gia,0);
const tongDon=()=>dong.reduce((s,d)=>s+d.so_luong*d.don_gia,0);

// ---------------------------------------------------------------- vẽ
async function ve(){
  const n=$('#nd'); n.innerHTML='<p class="mut">Đang tải…</p>';
  try{ await nap() }catch(e){ return n.innerHTML='<p class="mut">Lỗi: '+esc(e.message||e)+'</p>' }
  if(!$('#nd'))return;

  if(!A().me.khoa_phong_id)
    return n.innerHTML=khung('<h3>Vật tư dùng trong tháng</h3><p class="mut">Tài khoản chưa gắn khoa/phòng. Báo phòng Tổ chức Hành chính.</p>');
  if(!ky)
    return n.innerHTML=khung('<h3>Vật tư dùng trong tháng</h3><p class="mut">Chưa có kỳ đăng ký nào.</p>');

  n.innerHTML=khung(`
    <div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">Vật tư ${esc(thangVN(ky.thang))}</h3>
      ${nhanTT()}
    </div>
    ${kyMo()
      ? (ky.han_dang_ky?`<p class="mut">Hạn đăng ký: <b>${esc(ngay(ky.han_dang_ky))}</b></p>`:'')
      : `<p class="canhbao">Kỳ này đã chốt${ky.khoa_luc?' lúc '+esc(ngay(ky.khoa_luc)):''}, không đăng ký hay sửa được nữa. Cần bổ sung thì báo phòng Tổ chức Hành chính.</p>`}
    ${don&&don.trang_thai==='tra_lai'&&don.ly_do_tra
       ?`<p class="canhbao nang">Phòng trả lại: ${esc(don.ly_do_tra)}</p>`:''}
  `)+`<div class="hai hai-vt">
      <div id="vdon"></div>
      <div id="vchon"></div>
    </div><div id="vtong" class="thanh-tong" hidden></div>`;
  veDon(); veChon(); veTong();
}

const khung=h=>`<div class="card">${h}</div>`;
const nhanTT=()=>{
  if(!don)return '<span class="tag">Chưa lập</span>';
  return ({nhap:'<span class="tag">Đang nhập</span>',
           da_gui:'<span class="tag bq">Đã gửi, chờ duyệt</span>',
           da_duyet:'<span class="tag grn">Phòng đã duyệt</span>',
           tra_lai:'<span class="tag red">Phòng trả lại</span>'})[don.trang_thai]||'';
};

// Thanh tổng dính đáy: đang chọn hàng vẫn thấy mình tiêu tới đâu so với định mức.
// Không có thanh này thì phải cuộn về bảng đơn mới biết, mà biết thì đã chọn xong rồi.
function veTong(){
  const o=$('#vtong'); if(!o)return;
  const co=['VPP','DCHC','BM'].filter(n=>dong.some(d=>d.nhom===n));
  if(!co.length)return o.hidden=true;
  o.hidden=false;
  o.innerHTML=co.map(n=>{
    // Định mức 0 hoặc chưa có dòng nào = CHƯA ĐẶT định mức, không phải định mức bằng 0.
    // Trước đây hiện "108.900 đ / 0 đ" và tô đỏ, nhìn như khoa tiêu lố trong khi chỉ là
    // phòng chưa nhập định mức cho nhóm đó.
    const t=tongNhom(n), hm=Number(hanMuc[n])>0?Number(hanMuc[n]):null, vuot=hm!==null&&t>hm;
    return `<span class="${vuot?'vuot':''}"><b>${NHOM[n]}</b> ${tien(t)}${hm!==null?' / '+tien(hm):''}</span>`;
  }).join('')+`<span class="tong-cong"><b>Cộng</b> ${tien(tongDon())}</span>`;
}

function veDon(){
  const o=$('#vdon'); if(!o)return;
  if(!dong.length){
    o.innerHTML=khung(`<h3>Hàng đã chọn</h3>`);
    return;
  }
  let h='';
  for(const nh of ['VPP','DCHC','BM']){
    const ds=dong.filter(d=>d.nhom===nh); if(!ds.length)continue;
    const t=tongNhom(nh), hm=Number(hanMuc[nh])>0?Number(hanMuc[nh]):null;
    const vuot=hm!==null&&t>hm;
    h+=`<h4 style="margin:14px 0 6px">${NHOM[nh]}</h4>
      <div class="cuon"><table class="tb tb-vpp tb-don"><thead><tr><th>Tên hàng</th><th>ĐVT</th><th class="num">SL</th><th class="num">Thành tiền</th><th></th></tr></thead><tbody>`;
    for(const d of ds){
      // Phòng sửa số của khoa thì khoa phải thấy, không thì tới lúc nhận hàng mới ngã ngửa.
      h+=`<tr><td data-nhan="Tên hàng">${esc(bỏĐvt(d.ten,d.dvt))}${d.so_luong_khoa!=null&&d.so_luong_khoa!==d.so_luong
          ?`<div class="mut">Khoa đăng ký ${d.so_luong_khoa}, phòng sửa còn ${d.so_luong}</div>`:''}</td><td data-nhan="ĐVT">${esc(d.dvt)}</td>
        <td class="num" data-nhan="SL">${suaDuoc()
          ?`<input class="sl" type="number" inputmode="decimal" min="0.01" step="any" value="${d.so_luong}" data-sl="${esc(d.ma)}" aria-label="Số lượng ${esc(d.ten)}">`
          :d.so_luong}</td>
        <td class="num" data-nhan="Thành tiền">${d.don_gia?tien(d.so_luong*d.don_gia):'<span class="mut">chưa có giá</span>'}</td>
        <td class="bo">${suaDuoc()?`<button class="lnk" data-bo="${esc(d.ma)}" aria-label="Bỏ ${esc(d.ten)}">✕</button>`:''}</td></tr>`;
    }
    h+=`</tbody><tfoot><tr><td colspan="3">Cộng ${NHOM[nh].toLowerCase()}</td>
      <td class="num ${vuot?'do':''}"><b>${tien(t)}</b></td><td></td></tr>`;
    h+=`<tr><td colspan="3" class="mut">Định mức tháng</td><td class="num mut">${hm!==null?tien(hm):'chưa đặt'}</td><td></td></tr>`;
    h+=`</tfoot></table></div>`;
    if(vuot)h+=`<p class="canhbao nang">Vượt định mức ${tien(t-hm)}</p>`;
  }
  const cg=dong.filter(d=>!d.don_gia).length;
  o.innerHTML=khung(`<h3>Hàng đã chọn <span class="mut">(${dong.length} món)</span></h3>${h}
    <p style="margin-top:12px"><b>Tổng cộng: ${tien(tongDon())}</b></p>
    ${cg?`<p class="mut">${cg} món chưa có giá</p>`:''}
    ${suaDuoc()
      ? (duocNopDon()?`<button class="full" id="vgui">${don&&don.trang_thai==='tra_lai'?'Gửi lại':'Gửi'}</button>`:'')
      : `<button class="sec full" id="vin"><i class="ic" data-i="in"></i> In</button>
         ${don&&don.trang_thai==='da_gui'&&duocNopDon()
            ? '<button class="sec full" id="vthu">Sửa lại</button>'
            : (don&&don.trang_thai==='da_duyet'
               ? '<p class="mut">Phòng đã duyệt. Cần sửa thì nhờ phòng trả lại đơn.</p>' : '')}`}
  `);
  o.querySelectorAll('[data-sl]').forEach(i=>i.onchange=()=>doiSL(i.dataset.sl,i.value));
  o.querySelectorAll('[data-bo]').forEach(b=>b.onclick=()=>boDong(b.dataset.bo));
  if($('#vin'))$('#vin').onclick=inGiay;
  if($('#vthu'))$('#vthu').onclick=thuHoi;
  if($('#vgui'))$('#vgui').onclick=guiDon;
}

function veChon(){
  const o=$('#vchon'); if(!o)return;
  if(!suaDuoc()&&don){
    o.innerHTML=khung('<h3>Chọn hàng</h3>');
    return;
  }
  o.innerHTML=khung(`<h3>Chọn hàng</h3>
    <label for="vq">Tên hàng</label>
    <input id="vq" placeholder="Tìm tên hàng" autocomplete="off" value="${esc(tim.q)}">
    <label for="vnhom">Nhóm</label>
    <select id="vnhom">
      <option value="">Tất cả</option>
      ${Object.entries(NHOM).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}
    </select>
    <div id="vkq" style="margin-top:10px"></div>
`);
  $('#vnhom').value=tim.nhom;
  let hen=null;
  const go=()=>{tim.q=$('#vq').value;tim.nhom=$('#vnhom').value;timHang()};
  $('#vq').oninput=()=>{clearTimeout(hen);hen=setTimeout(go,250)};
  $('#vq').onkeydown=e=>{if(e.key==='Enter'){clearTimeout(hen);go()}};
  $('#vnhom').onchange=go;
  if(tim.q||tim.nhom)timHang();
}

async function timHang(){
  const o=$('#vkq'); if(!o)return;
  const k=kd(tim.q);
  if(!k&&!tim.nhom)return o.innerHTML='';
  o.innerHTML='<p class="mut">Đang tìm…</p>';
  let q=A().sb.from('vpp_danh_muc').select('ma,ten,nhom,dvt').eq('dang_dung',true).order('ten').limit(GH);
  if(k)q=q.ilike('kd','%'+k+'%');
  if(tim.nhom)q=q.eq('nhom',tim.nhom);
  const {data,error}=await q;
  if(!$('#vkq'))return;
  if(error)return o.innerHTML='<p class="mut">Lỗi: '+esc(error.message)+'</p>';
  if(!data.length)return o.innerHTML='<p class="mut">Không tìm thấy</p>';
  // Món đã chọn thì ngay tại dòng này hiện ô số lượng, không bắt cuộn ngược lên
  // bảng "Hàng đã chọn" để sửa. Món chưa chọn vẫn chỉ có nút Thêm, nên danh sách
  // 329 dòng không biến thành 329 ô nhập bỏ trống.
  const daCo=Object.fromEntries(dong.map(d=>[d.ma,d.so_luong]));
  o.innerHTML=`<div class="cuon"><table class="tb tb-vpp"><tbody>${data.map(d=>`<tr
      data-ten="${esc(d.ten)}" data-nhom="${esc(d.nhom)}" data-dvt="${esc(d.dvt)}">
      <td>${esc(d.ten)}<div class="mut">${NHOM[d.nhom]} · ${esc(d.dvt)}</div></td>
      <td class="num">${d.ma in daCo ? oSL(d.ma, daCo[d.ma], d.ten)
        :`<button class="sec" data-them="${esc(d.ma)}">Thêm</button>`}</td></tr>`).join('')}</tbody></table></div>
    ${data.length>=GH?`<p class="mut">${GH}/${GH}+ món</p>`:''}`;
  o.querySelectorAll('[data-them]').forEach(b=>b.onclick=()=>themDong(b.dataset.them,b));
  ganOSL(o);
}

// Ô số lượng dùng chung cho danh mục: − [số] + , và một nút bỏ món.
const oSL=(ma,sl,ten)=>`<span class="dem" data-ma="${esc(ma)}">
  <button type="button" class="sec dem-n" data-bot="${esc(ma)}" aria-label="Bớt ${esc(ten)}">−</button>
  <input class="dem-o" type="number" inputmode="decimal" min="0.01" step="any" value="${sl}"
         data-osl="${esc(ma)}" aria-label="Số lượng ${esc(ten)}">
  <button type="button" class="sec dem-n" data-cong="${esc(ma)}" aria-label="Thêm ${esc(ten)}">+</button>
  <button type="button" class="sec dem-x" data-bo="${esc(ma)}" aria-label="Bỏ ${esc(ten)} khỏi đơn"><i class="ic" data-i="xoa"></i></button></span>`;

function ganOSL(o){
  const lam=(ma,sl)=>sl>0?doiSL(ma,sl):boDong(ma);
  o.querySelectorAll('[data-osl]').forEach(i=>{
    i.onchange=()=>lam(i.dataset.osl,Number(String(i.value).replace(',','.')));
    i.onkeydown=e=>{if(e.key==='Enter')i.blur()};
  });
  const so=ma=>{const d=dong.find(x=>x.ma===ma);return d?d.so_luong:0};
  // Giữ con trỏ ở nguyên ô đang gõ: để nút cướp con trỏ là bàn phím đóng rồi mở lại,
  // màn hình giật một nhịp mỗi lần bấm + hoặc −.
  o.querySelectorAll('[data-cong],[data-bot],[data-bo]').forEach(b=>b.onmousedown=e=>e.preventDefault());
  o.querySelectorAll('[data-cong]').forEach(b=>b.onclick=()=>lam(b.dataset.cong,so(b.dataset.cong)+1));
  o.querySelectorAll('[data-bot]').forEach(b=>b.onclick=()=>lam(b.dataset.bot,so(b.dataset.bot)-1));
  o.querySelectorAll('[data-bo]').forEach(b=>b.onclick=()=>boDong(b.dataset.bo));
}

// ---------------------------------------------------------------- ghi
async function bacDon(){                 // tạo đơn nếu chưa có
  if(don)return don;
  const sb=A().sb;
  const {data,error}=await sb.from('vpp_dang_ky')
    .insert({ky_id:ky.id,khoa_phong_id:A().me.khoa_phong_id}).select().single();
  if(error)throw error;
  don=data; return don;
}

async function themDong(ma,nut){
  const sb=A().sb;
  // Tên, nhóm, ĐVT lấy ngay từ dòng vừa bấm; giá lấy từ bảng giá đã nạp sẵn.
  // Trước đây hỏi máy chủ thêm hai câu nữa cho mỗi món.
  const tr=nut&&nut.closest('tr'), m=(tr&&tr.dataset)||{};
  if(dong.some(x=>x.ma===ma))return;
  dong.push({ma,so_luong:1,ghi_chu:'',ten:m.ten||ma,nhom:m.nhom||'',dvt:m.dvt||'',
             don_gia:Number(giaKy[ma]||0),so_luong_khoa:null});
  dong.sort((a,b)=>a.nhom.localeCompare(b.nhom)||a.ten.localeCompare(b.ten,'vi'));
  veDon(); veTong();
  // Đổi ngay ô bấm thành ô số lượng, không vẽ lại cả bảng kết quả tìm.
  if(tr){const td=tr.querySelector('td:last-child');
    if(td){td.innerHTML=oSL(ma,1,m.ten||ma); ganOSL(tr);
      const i=td.querySelector('[data-osl]'); if(i){i.focus();i.select()}}}
  const viec=(async()=>{
    await bacDon();
    const {error}=await sb.from('vpp_dang_ky_ct').insert({dang_ky_id:don.id,ma,so_luong:1});
    if(error)throw error;
  })();
  dangThem[ma]=viec;
  try{ await viec }
  catch(e){
    delete choGhi[ma];
    dong=dong.filter(x=>x.ma!==ma); veDon(); veTong(); timHang();
    A().toast('Không thêm được: '+(e.message||e));
  }
  finally{ delete dangThem[ma] }
}

// Bấm + hay − mà phải CHỜ máy chủ trả lời rồi mới đổi số thì mỗi cái bấm mất gần
// một giây trên mạng 4G. Nay đổi ngay trên màn hình, ghi xuống máy chủ sau 400ms;
// bấm liên tiếp 5 cái chỉ tốn MỘT lượt ghi. Ghi hỏng thì trả số về như cũ và báo.
const choGhi={};          // {mã: {sl: số mới, cu: số trước khi sửa}}
const dangThem={};        // {mã: lời hứa của câu INSERT đang chạy}
let henGhi=null;
function doiSL(ma,v){
  const sl=Number(String(v).replace(',','.'));
  if(!(sl>0))return A().toast('Số lượng phải lớn hơn 0');
  const d=dong.find(x=>x.ma===ma); if(!d)return;
  if(d.so_luong===sl)return;
  if(!choGhi[ma])choGhi[ma]={cu:d.so_luong};
  choGhi[ma].sl=sl;
  d.so_luong=sl;
  const i=document.querySelector(`[data-osl="${ma}"]`); if(i&&Number(i.value)!==sl)i.value=sl;
  veDon(); veTong();
  clearTimeout(henGhi); henGhi=setTimeout(ghiSL,400);
}

async function ghiSL(){
  clearTimeout(henGhi); henGhi=null;
  const viec=Object.entries(choGhi); if(!viec.length)return;
  viec.forEach(([ma])=>delete choGhi[ma]);
  if(!don)return;
  const sb=A().sb;
  for(const [ma,v] of viec){
    // Thêm món chạy ngầm. Nếu câu INSERT chưa xong mà đã UPDATE thì UPDATE không
    // khớp dòng nào, lặng lẽ không làm gì, và số lượng kẹt lại ở 1. Chờ nó xong đã.
    if(dangThem[ma]){try{await dangThem[ma]}catch(_){ continue }}
    const {error}=await sb.from('vpp_dang_ky_ct').update({so_luong:v.sl})
                      .eq('dang_ky_id',don.id).eq('ma',ma);
    if(error){
      const d=dong.find(x=>x.ma===ma); if(d)d.so_luong=v.cu;
      const i=document.querySelector(`[data-osl="${ma}"]`); if(i)i.value=v.cu;
      A().toast('Không lưu được số lượng: '+error.message);
      veDon(); veTong();
    }
  }
}

async function boDong(ma){
  const cu=dong.find(x=>x.ma===ma); if(!cu)return;
  delete choGhi[ma];                       // bỏ rồi thì khỏi ghi số lượng nữa
  dong=dong.filter(x=>x.ma!==ma);
  veDon(); veTong();
  // Dòng trong bảng tìm trả về nút Thêm, không phải hỏi lại máy chủ cả bảng.
  const o=document.querySelector(`[data-ma="${ma}"]`), td=o&&o.closest('td');
  if(td){td.innerHTML=`<button class="sec" data-them="${esc(ma)}">Thêm</button>`;
    const b=td.querySelector('[data-them]'); if(b)b.onclick=()=>themDong(ma,b);}
  const {error}=await A().sb.from('vpp_dang_ky_ct').delete().eq('dang_ky_id',don.id).eq('ma',ma);
  if(error){dong.push(cu);dong.sort((a,b)=>a.nhom.localeCompare(b.nhom)||a.ten.localeCompare(b.ten,'vi'));
    veDon(); veTong(); timHang(); A().toast('Không bỏ được: '+error.message)}
}

async function thuHoi(){
  const nut=$('#vthu'), ban=A().ban;
  try{
    ban&&ban(nut,true);
    const {error}=await A().sb.rpc('vpp_thu_hoi',{p_don:don.id});
    if(error)throw error;
    A().toast('Đã thu hồi, sửa xong nhớ gửi lại');
    ve();
  }catch(e){ A().toast(e.message||e); ban&&ban(nut,false) }
}

async function guiDon(){
  if(!dong.length)return A().toast('Chưa chọn món nào');
  const nut=$('#vgui'), ban=A().ban;
  try{
    ban&&ban(nut,true);
    await ghiSL();        // số lượng còn đang chờ ghi thì ghi xong rồi mới gửi
    const {error}=await A().sb.from('vpp_dang_ky')
      .update({trang_thai:'da_gui',nguoi_gui:A().me.id,gui_luc:new Date().toISOString(),ly_do_tra:null})
      .eq('id',don.id);
    if(error)throw error;
    A().toast('Đã gửi đơn lên phòng');
    ve();
  }catch(e){ A().toast('Không gửi được: '+(e.message||e)); ban&&ban(nut,false) }
}



// ================================================================
// Màn của phòng Tổ chức Hành chính: duyệt đơn, khoá kỳ, gom bảng tổng hợp
// ================================================================
// Quyền TCHC do MÁY CHỦ trả lời. Suy từ vai trò ở máy người dùng là sai: chị Lê Thanh
// Thảo vai trò 'nhan_vien' nhưng có cờ nhap_tc nên hàm la_tchc() bên máy chủ vẫn đúng.
let LA_TCHC=false;
const napQuyenTC=async()=>{LA_TCHC=!!(await A().sb.rpc('la_tchc')).data;return LA_TCHC};
const laTCHC=()=>LA_TCHC;
const TT={chua_lap:'<span class="tag">Chưa lập</span>',
          nhap:'<span class="tag">Đang nhập</span>',
          da_gui:'<span class="tag bq">Chờ duyệt</span>',
          da_duyet:'<span class="tag grn">Đã duyệt</span>',
          tra_lai:'<span class="tag red">Đã trả lại</span>'};

let qt={ky:null, hang:[], moDon:null};

// Một ô cho một nhóm: chi trên định mức. Mỗi nhóm một định mức riêng — vượt nhóm nào đỏ nhóm đó,
// không bao giờ cộng ba nhóm thành một con số (anh Linh chốt 06/12).
const o3=(chi,hm,nhan)=>{
  chi=Number(chi||0);
  const chuaDat=(hm===null||hm===undefined);
  hm=chuaDat?null:Number(hm);
  if(!chi&&chuaDat)return `<td class="num" data-nhan="${nhan||''}"></td>`;
  // định mức 0 nghĩa là khoa KHÔNG được đăng ký nhóm này, nên chi một đồng cũng là vượt
  const vuot=!chuaDat&&chi>hm;
  return `<td class="num ${vuot?'do':''}" data-nhan="${nhan||''}">${chi?tien(chi):'—'}`
       + `<div class="mut">${chuaDat?'chưa đặt ĐM':'/ '+tien(hm)}${vuot?' · +'+tien(chi-hm):''}</div></td>`;
};
const coVuotNhom=(h,k)=>{const hm=h['hm_'+k];
  return hm!==null&&hm!==undefined&&Number(h['chi_'+k])>Number(hm)};

async function veQT(){
  const n=$('#nd'); n.innerHTML='<p class="mut">Đang tải…</p>';
  const sb=A().sb;
  await napQuyenTC();
  const {data:ks}=await sb.from('vpp_ky').select('*').order('thang',{ascending:false}).limit(12);
  if(!$('#nd'))return;
  if(!ks||!ks.length)return n.innerHTML=luiQT()+khung('<h3>Quản lý kỳ</h3><p class="mut">Chưa có kỳ nào.</p>'+formKy());
  qt.ky=qt.ky&&ks.find(k=>k.id===qt.ky.id)||ks[0];
  const {data:th}=await sb.rpc('vpp_tinh_hinh',{p_ky:qt.ky.id});
  qt.hang=th||[];
  if(!$('#nd'))return;

  const cho=qt.hang.filter(h=>h.trang_thai==='da_gui').length;
  const duyet=qt.hang.filter(h=>h.trang_thai==='da_duyet').length;
  const chua=qt.hang.filter(h=>['chua_lap','nhap'].includes(h.trang_thai)).length;
  const tong=qt.hang.reduce((s,h)=>s+Number(h.thanh_tien||0),0);
  const vuotN={}; let coVuot=false;
  for(const [k,ten] of [['vpp','VPP'],['dchc','DCHC'],['bm','BM']]){
    const ds=qt.hang.filter(h=>coVuotNhom(h,k));
    if(ds.length){coVuot=true;
      vuotN[ten]={so:ds.length, tien:ds.reduce((a,h)=>a+(Number(h['chi_'+k])-Number(h['hm_'+k])),0)};}
  }

  n.innerHTML=luiQT()+khung(`
    <div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">Kỳ ${esc(thangVN(qt.ky.thang))}</h3>
      <span class="tag ${qt.ky.trang_thai==='mo'?'grn':'bq'}">${
        ({mo:'Đang mở',khoa:'Đã khoá',da_duyet:'Đã duyệt chi',da_thanh_toan:'Đã thanh toán'})[qt.ky.trang_thai]}</span>
    </div>
    <label for="qky">Chọn kỳ</label>
    <select id="qky">${ks.map(k=>`<option value="${k.id}"${k.id===qt.ky.id?' selected':''}>${thangVN(k.thang)}</option>`).join('')}</select>
    <p class="mut">${duyet} khoa đã duyệt · ${cho} chờ duyệt · ${chua} chưa gửi · tạm tính <b>${tien(tong)}</b></p>
    ${coVuot?`<p class="canhbao nang">${Object.entries(vuotN).map(([n,v])=>
        `<b>${n}</b>: ${v.so} khoa vượt ${tien(v.tien)}`).join('<br>')}</p>`:''}
    ${qt.ky.trang_thai==='mo'
      ? (cho?`<p class="canhbao">Còn ${cho} đơn chờ duyệt, khoá kỳ thì mấy đơn đó không vào bảng tổng hợp.</p>`:'')
        +'<button class="full" id="qkhoa">Khoá kỳ và gom bảng tổng hợp</button>'
      : '<button class="sec full" id="qmo">Mở lại kỳ</button>'
        +'<button class="sec full" id="qcp"><i class="ic" data-i="in"></i> In phiếu cấp phát</button>'}
  `)+`<div id="qds"></div><div id="qth"></div>`;

  $('#qky').onchange=e=>{qt.ky=ks.find(k=>k.id===e.target.value);qt.moDon=null;veQT()};
  $('#vluiq').onclick=()=>A().veTab('tk');
  if($('#qkhoa'))$('#qkhoa').onclick=()=>doiKy('khoa');
  if($('#qmo'))$('#qmo').onclick=()=>doiKy('mo');
  if($('#qcp'))$('#qcp').onclick=inCapPhat;
  veDS(); if(qt.ky.trang_thai!=='mo')veTongHop();
}
const luiQT=()=>'<button class="sec" id="vluiq" style="margin-bottom:10px">← Tôi</button>';
const formKy=()=>'';

function veDS(){
  const o=$('#qds'); if(!o)return;
  o.innerHTML=khung(`<h3>Đơn từng khoa</h3>
    <div class="cuon"><table class="tb tb-vpp tb-khoa"><thead><tr><th>Tổ</th><th>Khoa / phòng</th>
      <th class="num">VPP</th><th class="num">DCHC</th><th class="num">BM</th><th>Tình trạng</th></tr></thead><tbody>
    ${qt.hang.map(h=>`<tr${h.dang_ky_id?` data-don="${h.dang_ky_id}" data-khoa="${esc(h.ten)}" style="cursor:pointer"`:''}>
      <td class="num to" data-nhan="Tổ">${h.to_so}</td>
      <td class="khoa"><b>${esc(h.ten)}</b><div class="mut">Tổ ${h.to_so} · ${h.khoi==='VP'?'khối văn phòng':'khối khoa'}</div></td>
      ${['vpp','dchc','bm'].map((n,i)=>o3(h['chi_'+n],h['hm_'+n],['VPP','DCHC','BM'][i])).join('')}
      <td data-nhan="Tình trạng">${TT[h.trang_thai]||esc(h.trang_thai)}</td></tr>`).join('')}
    </tbody></table></div>
`);
  o.querySelectorAll('[data-don]').forEach(tr=>tr.onclick=()=>xemDon(tr.dataset.don,tr.dataset.khoa));
}

function xemDon(id,tenKhoa){ return moMan(()=>veXemDon(id,tenKhoa)) }
async function veXemDon(id,tenKhoa){
  const o=$('#qth'); if(!o)return;
  o.innerHTML=khung('<p class="mut">Đang tải đơn…</p>');
  const sb=A().sb;
  const {data:d}=await sb.from('vpp_dang_ky').select('*').eq('id',id).single();
  const {data:ct}=await sb.from('vpp_dang_ky_ct')
    .select('ma,so_luong,so_luong_khoa,vpp_danh_muc(ten,nhom,dvt)').eq('dang_ky_id',id);
  const {data:bg}=await sb.from('vpp_bao_gia').select('ma,don_gia').eq('ky_id',qt.ky.id);
  if(!$('#qth'))return;
  const gia=Object.fromEntries((bg||[]).map(x=>[x.ma,Number(x.don_gia)]));
  const ds=(ct||[]).map(x=>({ma:x.ma,sl:Number(x.so_luong),
    slKhoa:x.so_luong_khoa==null?null:Number(x.so_luong_khoa),ten:x.vpp_danh_muc?.ten||x.ma,
    nhom:x.vpp_danh_muc?.nhom||'',dvt:x.vpp_danh_muc?.dvt||'',gia:gia[x.ma]||0}))
    .sort((a,b)=>a.nhom.localeCompare(b.nhom)||a.ten.localeCompare(b.ten,'vi'));
  const tong=ds.reduce((s,x)=>s+x.sl*x.gia,0);
  // Phòng chỉ sửa được khi khoa đã gửi (khoa hết quyền sửa) và kỳ còn mở.
  const suaSLDuoc=laTCHC() && ['da_gui','da_duyet'].includes(d.trang_thai) && qt.ky.trang_thai==='mo';
  qt.moDon=id;
  o.innerHTML=khung(`<div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">${esc(tenKhoa)}</h3>${TT[d.trang_thai]||''}</div>
    ${d.gui_luc?`<p class="mut">Gửi lúc ${esc(ngay(d.gui_luc))}</p>`:''}
    ${(()=>{const h=qt.hang.find(x=>x.dang_ky_id===id); if(!h)return '';
      const v=[['vpp','VPP'],['dchc','DCHC'],['bm','BM']]
        .filter(([k])=>coVuotNhom(h,k))
        .map(([k,n])=>`${n} vượt ${tien(Number(h['chi_'+k])-Number(h['hm_'+k]))}`);
      return v.length?`<p class="canhbao nang">${v.join(' · ')}</p>`:''})()}
    <div class="cuon"><table class="tb tb-vpp"><thead><tr><th>Tên hàng</th><th>Nhóm</th><th>ĐVT</th><th class="num">SL</th><th class="num">Thành tiền</th></tr></thead><tbody>
    ${ds.map(x=>`<tr><td>${esc(x.ten)}${x.slKhoa!=null&&x.slKhoa!==x.sl
        ?`<div class="mut">Khoa đăng ký ${x.slKhoa} ${esc(x.dvt)}</div>`:''}</td>
      <td>${x.nhom}</td><td>${esc(x.dvt)}</td>
      <td class="num">${suaSLDuoc
        ?`<input class="sl-sua" type="number" inputmode="decimal" min="0.01" step="any" value="${x.sl}"
                data-sua="${esc(x.ma)}" aria-label="Số lượng ${esc(x.ten)}">`
        :x.sl}</td>
      <td class="num">${x.gia?tien(x.sl*x.gia):'<span class="mut">—</span>'}</td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="4"><b>Cộng</b></td><td class="num"><b>${tien(tong)}</b></td></tr></tfoot></table></div>
    ${d.trang_thai==='da_gui'?`
      <button class="full" id="qduyet">Duyệt đơn này</button>
      <label for="qlydo" style="margin-top:10px">Lý do trả lại</label>
      <input id="qlydo" placeholder="Lý do">
      <button class="sec full" id="qtra">Trả lại khoa</button>`:''}
    ${d.trang_thai==='da_duyet'?'<button class="sec full" id="qhoan">Bỏ duyệt</button>':''}`);
  o.querySelectorAll('[data-sua]').forEach(i=>{
    i.onkeydown=e=>{if(e.key==='Enter')i.blur()};
    i.onchange=async()=>{
      const sl=Number(String(i.value).replace(',','.'));
      if(!(sl>0))return A().toast('Số lượng phải lớn hơn 0');
      const {error}=await sb.rpc('vpp_sua_sl',{p_don:id,p_ma:i.dataset.sua,p_sl:sl});
      if(error)return A().toast('Không sửa được: '+error.message);
      A().toast('Đã sửa số lượng');
      // Nạp lại tình hình để cột chi phí và cảnh báo vượt định mức khớp số mới.
      const {data:th}=await sb.rpc('vpp_tinh_hinh',{p_ky:qt.ky.id});
      qt.hang=th||[]; veDS(); veXemDon(id,tenKhoa);
    };
  });
  if($('#qduyet'))$('#qduyet').onclick=()=>chotDon(id,'da_duyet');
  if($('#qhoan'))$('#qhoan').onclick=()=>chotDon(id,'da_gui');
  if($('#qtra'))$('#qtra').onclick=()=>{
    const ly=$('#qlydo').value.trim();
    if(!ly)return A().toast('Ghi lý do trả lại để khoa biết sửa gì');
    chotDon(id,'tra_lai',ly);
  };
}

async function chotDon(id,tt,ly){
  const sb=A().sb;
  const u={trang_thai:tt,nguoi_duyet:A().me.id,duyet_luc:new Date().toISOString(),
           ly_do_tra:tt==='tra_lai'?ly:null};
  const {error}=await sb.from('vpp_dang_ky').update(u).eq('id',id);
  if(error)return A().toast('Không lưu được: '+error.message);
  A().toast({da_duyet:'Đã duyệt',tra_lai:'Đã trả lại khoa',da_gui:'Đã bỏ duyệt'}[tt]);
  veQT();
}

async function doiKy(tt){
  const sb=A().sb;
  const u={trang_thai:tt};
  if(tt==='khoa'){u.nguoi_khoa=A().me.id;u.khoa_luc=new Date().toISOString()}
  const {error}=await sb.from('vpp_ky').update(u).eq('id',qt.ky.id);
  if(error)return A().toast('Không đổi được: '+error.message);
  qt.ky.trang_thai=tt;
  A().toast(tt==='khoa'?'Đã khoá kỳ':'Đã mở lại kỳ');
  veQT();
}

async function veTongHop(){
  const o=$('#qth'); if(!o||qt.moDon)return;
  o.innerHTML=khung('<p class="mut">Đang gom…</p>');
  const {data,error}=await A().sb.rpc('vpp_tong_hop',{p_ky:qt.ky.id});
  if(!$('#qth'))return;
  if(error)return o.innerHTML=khung('<p class="mut">Lỗi: '+esc(error.message)+'</p>');
  if(!data||!data.length)
    return o.innerHTML=khung('<h3>Bảng tổng hợp</h3><p class="mut">Chưa có đơn nào được duyệt.</p>');
  let h='';
  for(const nh of ['VPP','DCHC','BM']){
    const ds=data.filter(x=>x.nhom===nh); if(!ds.length)continue;
    const t=ds.reduce((s,x)=>s+Number(x.thanh_tien),0);
    h+=`<h4 style="margin:14px 0 6px">${NHOM[nh]} <span class="mut">(${ds.length} mặt hàng)</span></h4>
      <div class="cuon"><table class="tb tb-vpp"><thead><tr><th>Mã</th><th>Tên hàng</th><th>ĐVT</th><th class="num">SL</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead><tbody>
      ${ds.map(x=>`<tr><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.dvt)}</td>
        <td class="num">${Number(x.so_luong)}</td>
        <td class="num">${Number(x.don_gia)?tien(x.don_gia):'<span class="mut">—</span>'}</td>
        <td class="num">${Number(x.thanh_tien)?tien(x.thanh_tien):''}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="5"><b>Cộng ${NHOM[nh].toLowerCase()}</b></td><td class="num"><b>${tien(t)}</b></td></tr></tfoot></table></div>`;
  }
  const tong=data.reduce((s,x)=>s+Number(x.thanh_tien),0);
  o.innerHTML=khung(`<h3>Bảng tổng hợp gửi đối tác</h3>
    ${h}<p style="margin-top:12px"><b>Tổng cả ba nhóm: ${tien(tong)}</b></p>
    <button class="sec" id="qchep">Sao chép bảng</button>`);
  $('#qchep').onclick=async()=>{
    const txt=data.map(x=>[x.nhom,x.ma,x.ten,x.dvt,x.so_luong,x.don_gia,x.thanh_tien].join('\t')).join('\n');
    try{ await navigator.clipboard.writeText(txt); A().toast('Đã sao chép, dán thẳng vào Excel được') }
    catch(e){ A().toast('Trình duyệt không cho sao chép, bôi đen bảng rồi Ctrl+C') }
  };
}


// ================================================================
// Bảng giá của kỳ: bày sẵn giá kỳ trước, chỉ gõ đè món nào đổi giá
// (anh Linh 06/12: "giá rất ít khi sửa, nếu có thì chỉ 1-2 món")
// ================================================================
let bg={ky:null, ds:[], q:'', nhom:'', chiDoi:false};

async function veGia(kyId){
  const n=$('#nd'); n.innerHTML='<p class="mut">Đang tải bảng giá…</p>';
  const sb=A().sb;
  const {data:ks}=await sb.from('vpp_ky').select('*').order('thang',{ascending:false}).limit(12);
  if(!$('#nd'))return;
  if(!ks||!ks.length)return n.innerHTML=luiQT()+khung('<p class="mut">Chưa có kỳ nào.</p>');
  bg.ky=(kyId&&ks.find(k=>k.id===kyId))||bg.ky&&ks.find(k=>k.id===bg.ky.id)||ks[0];
  if(!dm.dvt.length){
    const {data:dv}=await sb.from('vpp_dvt').select('dvt').order('dvt');
    dm.dvt=(dv||[]).map(x=>x.dvt);
  }
  const {data,error}=await sb.rpc('vpp_bang_gia',{p_ky:bg.ky.id,p_ca:!!bg.caNgung});
  if(!$('#nd'))return;
  if(error)return n.innerHTML=luiQT()+khung('<p class="mut">Lỗi: '+esc(error.message)+'</p>');
  bg.ds=data||[];

  const doi=bg.ds.filter(x=>x.nguon==='sua').length;
  const trong=bg.ds.filter(x=>!Number(x.don_gia)).length;
  n.innerHTML=luiQT()+khung(`
    <h3>Danh mục và giá ${esc(thangVN(bg.ky.thang))}</h3>
    <label for="gky">Kỳ</label>
    <select id="gky">${ks.map(k=>`<option value="${k.id}"${k.id===bg.ky.id?' selected':''}>${thangVN(k.thang)}</option>`).join('')}</select>
    <label for="gq">Tìm tên hàng</label>
    <input id="gq" placeholder="Tìm tên hàng" autocomplete="off" value="${esc(bg.q)}">
    <label for="gnhom">Nhóm</label>
    <select id="gnhom"><option value="">Tất cả</option>
      ${Object.entries(NHOM).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
    <label class="oto"><input type="checkbox" id="gdoi"${bg.chiDoi?' checked':''}> Chỉ hiện món đã đổi giá kỳ này</label>
    <label class="oto"><input type="checkbox" id="gngung"${bg.caNgung?' checked':''}> Hiện cả món đã ngừng dùng</label>
    <p class="mut">Đã sửa <b>${doi}</b> món${trong?` · <b>${trong}</b> món chưa có giá`:''}</p>
  `)+khung(`<h3>Thêm món vào danh mục</h3>
    <label for="dten">Tên hàng</label><input id="dten" autocomplete="off">
    <div class="hai">
      <div><label for="dn2">Nhóm</label><select id="dn2">
        ${Object.entries(NHOM).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
      <div><label for="dd2">Đơn vị tính</label><select id="dd2">
        ${dm.dvt.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></div>
      <div><label for="dg2">Đơn giá</label><input id="dg2" type="number" inputmode="decimal" min="0" step="any" value=""></div>
    </div>
    <button class="full" id="dthem">Thêm vào danh mục</button>
    <div id="dbao"></div>`)+'<div id="gkq"></div>';
  $('#vluiq').onclick=()=>A().veTab('tk');
  $('#gky').onchange=e=>veGia(e.target.value);
  let hen=null;
  $('#gq').oninput=()=>{clearTimeout(hen);hen=setTimeout(()=>{bg.q=$('#gq').value;veBangGia()},250)};
  $('#gnhom').value=bg.nhom;
  $('#gnhom').onchange=e=>{bg.nhom=e.target.value;veBangGia()};
  $('#gdoi').onchange=e=>{bg.chiDoi=e.target.checked;veBangGia()};
  $('#gngung').onchange=e=>{bg.caNgung=e.target.checked;veGia(bg.ky.id)};
  $('#dthem').onclick=()=>themMon(false);
  veBangGia();
}

function veBangGia(){
  const o=$('#gkq'); if(!o)return;
  const k=kd(bg.q);
  let ds=bg.ds;
  if(k)ds=ds.filter(x=>kd(x.ten).includes(k)||kd(x.ma).includes(k));
  if(bg.nhom)ds=ds.filter(x=>x.nhom===bg.nhom);
  if(bg.chiDoi)ds=ds.filter(x=>x.nguon==='sua');
  if(!ds.length)return o.innerHTML=khung('<p class="mut">Không có món nào khớp.</p>');
  const GHG=150, cat=ds.length>GHG;
  o.innerHTML=khung(`<div class="cuon"><table class="tb tb-vpp"><thead><tr>
      <th>Tên hàng</th><th>ĐVT</th><th class="num">Giá kỳ trước</th><th class="num">Giá kỳ này</th><th class="num">Chênh</th><th></th></tr></thead><tbody>
    ${ds.slice(0,GHG).map(x=>{
      const g=Number(x.don_gia), t=x.gia_truoc==null?null:Number(x.gia_truoc);
      const ch=(t!=null&&g&&g!==t)?g-t:null;
      return `<tr${x.dang_dung===false?' class="mo"':''}><td>${esc(x.ten)}<div class="mut">${x.nhom} · ${esc(x.ma)}${x.dang_dung===false?' · ngừng dùng':''}</div></td>
        <td>${esc(x.dvt)}</td>
        <td class="num mut">${t?tien(t):'—'}</td>
        <td class="num"><input class="sl" type="number" inputmode="decimal" min="0" step="any"
            value="${g||''}" data-gia="${esc(x.ma)}" aria-label="Đơn giá ${esc(x.ten)}"></td>
        <td class="num ${ch&&ch>0?'do':''}">${ch==null?'':(ch>0?'+':'')+ch.toLocaleString('vi-VN')}</td>
        <td><button class="lnk" data-tat="${esc(x.ma)}" data-dd="${x.dang_dung===false?0:1}"
            aria-label="${x.dang_dung===false?'Dùng lại':'Ngừng dùng'} ${esc(x.ten)}">${x.dang_dung===false?'<i class="ic" data-i="chay"></i>':'<i class="ic" data-i="tam-dung"></i>'}</button></td></tr>`;
    }).join('')}
    </tbody></table></div>${cat?`<p class="mut">Hiện ${GHG}/${ds.length} món. Gõ tên để thu hẹp.</p>`:''}`);
  o.querySelectorAll('[data-gia]').forEach(i=>i.onchange=()=>luuGia(i.dataset.gia,i.value,i));
  o.querySelectorAll('[data-tat]').forEach(b=>b.onclick=()=>tatMon(b.dataset.tat,b.dataset.dd==='1'));
}

async function luuGia(ma,v,o){
  const g=Number(String(v).replace(/[.\s]/g,'').replace(',','.'));
  if(!(g>=0))return A().toast('Đơn giá không hợp lệ');
  const {error}=await A().sb.rpc('vpp_dat_gia',{p_ky:bg.ky.id,p_ma:ma,p_gia:g});
  if(error)return A().toast('Không lưu được: '+error.message);
  const d=bg.ds.find(x=>x.ma===ma);
  if(d){d.don_gia=g;d.nguon='sua'}
  o.classList.add('luu-xong');
  A().toast('Đã lưu giá');
  veBangGia();
}


// ---------------------------------------------------------------- in chứng từ
// Khoa vẫn phải có giấy đề nghị như trước. In ra TÁCH BA NHÓM, mỗi nhóm một tờ,
// đúng mẫu đang dùng: BỆNH VIỆN / KHOA-PHÒNG / TỔ n / bảng STT-TÊN HÀNG-NHÓM-ĐVT-SL-GHI CHÚ
// / dòng ngày tháng / hai chỗ ký Phòng TCHC và Trưởng khoa-phòng.
const TEN_IN={VPP:'VĂN PHÒNG PHẨM',DCHC:'DỤNG CỤ HÀNH CHÍNH',BM:'BIỂU MẪU'};

async function tenKy(){
  try{
    const {data}=await A().sb.rpc('vpp_nguoi_ky',{p_don:don?don.id:null});
    const r=Array.isArray(data)?data[0]:data;
    return {tchc:r&&r.tchc_ten||'', khoa:r&&r.khoa_ten||''};
  }catch(e){ return {tchc:'',khoa:''} }
}

async function inGiay(){
  if(!dong.length)return A().toast('Chưa chọn món nào');
  const nut=$('#vin'), ban=A().ban;
  ban&&ban(nut,true);
  const ky2=await tenKy();
  ban&&ban(nut,false);

  const d=new Date(don&&don.gui_luc?don.gui_luc:Date.now());
  const sNgay=`Dầu Tiếng, ngày ${String(d.getDate()).padStart(2,'0')} tháng ${String(d.getMonth()+1).padStart(2,'0')} năm ${d.getFullYear()}`;
  const t=new Date(ky.thang);
  const sThang=`THÁNG ${t.getMonth()+1} / ${t.getFullYear()}`;
  const tenKhoa=(toKhoa&&toKhoa.ten)||'';
  const soTo=toKhoa?toKhoa.to_so:'';

  let h='';
  for(const nh of ['VPP','DCHC','BM']){
    const ds=dong.filter(x=>x.nhom===nh); if(!ds.length)continue;
    h+=`<section class="to-in">
      <img class="in-logo" src="logo.png" alt="" width="64" height="64">
      <div class="in-dau">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div>
      <div class="in-khoa">KHOA/ PHÒNG: ${esc(tenKhoa)}</div>
      ${soTo?`<div class="in-to">TỔ ${soTo}</div>`:''}
      <h1 class="in-tieu">GIẤY ĐỀ NGHỊ CUNG CẤP ${TEN_IN[nh]} ${sThang}</h1>
      <table class="in-bang"><thead><tr>
        <th style="width:8%">STT</th><th>TÊN HÀNG</th><th style="width:12%">NHÓM</th>
        <th style="width:10%">ĐVT</th><th style="width:10%">SL</th><th style="width:20%">GHI CHÚ</th>
      </tr></thead><tbody>
      ${ds.map((x,i)=>`<tr><td class="gi">${i+1}</td><td>${esc(x.ten)}</td><td class="gi">${nh}</td>
        <td class="gi">${esc(x.dvt)}</td><td class="gi">${x.so_luong}</td><td>${esc(x.ghi_chu||'')}</td></tr>`).join('')}
      </tbody></table>
      <div class="in-ngay">${sNgay}</div>
      <div class="in-ky"><div><b>Phòng TCHC</b><div class="in-ten">${esc(ky2.tchc)}</div></div>
        <div><b>Trưởng khoa/phòng</b><div class="in-ten">&nbsp;</div></div></div>
    </section>`;
  }
  raGiay(h);
}

// ---------------------------------------------------------------- số thành chữ
// Dùng cho dòng "Cộng thành tiền (viết bằng chữ)" trên phiếu cấp phát.
// Viết theo đúng cách ghi trên phiếu giấy đang dùng: "…bốn mươi mốt nghìn đồng chẵn".
const DV=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
function baSo(n,daiHon){            // 0..999, daiHon = có nhóm lớn hơn đứng trước
  const t=Math.floor(n/100), c=Math.floor(n%100/10), d=n%10;
  let r=[];
  if(t||daiHon)r.push(DV[t]+' trăm');
  if(c>1){ r.push(DV[c]+' mươi'); if(d===1)r.push('mốt'); else if(d===4)r.push('tư');
           else if(d===5)r.push('lăm'); else if(d)r.push(DV[d]); }
  else if(c===1){ r.push('mười'); if(d===5)r.push('lăm'); else if(d)r.push(DV[d]); }
  else if(d){ if(t||daiHon)r.push('lẻ'); r.push(DV[d]); }
  return r.join(' ');
}
function docSo(n){
  n=Math.round(Number(n)||0);
  if(n===0)return 'Không đồng';
  if(n<0)return 'Âm '+docSo(-n).toLowerCase();
  const DON=['',' nghìn',' triệu',' tỷ'];
  const nhom=[]; let x=n;
  while(x>0){ nhom.push(x%1000); x=Math.floor(x/1000) }
  let r=[];
  for(let i=nhom.length-1;i>=0;i--){
    if(nhom[i]===0)continue;
    r.push(baSo(nhom[i], i<nhom.length-1)+DON[i%4]);
  }
  let s=r.join(' ').replace(/\s+/g,' ').trim();
  s=s.charAt(0).toUpperCase()+s.slice(1);
  return s+' đồng chẵn';
}

// ---------------------------------------------------------------- in phiếu cấp phát
// Mẫu phiếu xuất kho đang dùng: mỗi TỔ một tờ cho mỗi NHÓM, có giá và chữ ký bốn bên.
async function inCapPhat(){
  const nut=$('#qcp'), ban=A().ban;
  ban&&ban(nut,true);
  const {data,error}=await A().sb.rpc('vpp_phieu_cap_phat',{p_ky:qt.ky.id});
  const ky2=await tenKy();
  ban&&ban(nut,false);
  if(error)return A().toast('Không lấy được dữ liệu: '+error.message);
  if(!data||!data.length)return A().toast('Chưa có đơn nào được duyệt trong kỳ này');

  const d=new Date();
  const sNgay=`Ngày ${String(d.getDate()).padStart(2,'0')} tháng ${String(d.getMonth()+1).padStart(2,'0')} năm ${d.getFullYear()}`;
  const bo=new Map();
  for(const r of data){
    const k=r.khoa_phong_id+'|'+r.nhom;
    if(!bo.has(k))bo.set(k,{khoa:r.khoa_ten,to:r.to_so,nhom:r.nhom,ds:[]});
    bo.get(k).ds.push(r);
  }
  let h='';
  for(const t of bo.values()){
    const tong=t.ds.reduce((s,x)=>s+Number(x.thanh_tien),0);
    h+=`<section class="to-in">
      <img class="in-logo" src="logo.png" alt="" width="64" height="64">
      <div class="in-dau">CÔNG TY CAO SU DẦU TIẾNG</div>
      <div class="in-dau">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div>
      <div class="in-to">TỔ ${t.to}</div>
      <h1 class="in-tieu">PHIẾU CẤP PHÁT</h1>
      <div class="in-giua">Đối tượng xuất: ${esc(t.khoa)} — ${TEN_IN[t.nhom]}</div>
      <table class="in-bang in-cp"><thead><tr>
        <th style="width:7%">STT</th><th>Tên hàng và quy cách phẩm chất</th>
        <th style="width:11%">Đơn vị tính</th><th style="width:10%">Số lượng</th>
        <th style="width:14%">Giá đơn vị</th><th style="width:16%">Thành tiền</th>
      </tr></thead><tbody>
      ${t.ds.map((x,i)=>`<tr><td class="gi">${i+1}</td><td>${esc(x.ten)}</td><td class="gi">${esc(x.dvt)}</td>
        <td class="gi">${Number(x.so_luong)}</td>
        <td class="ph">${Number(x.don_gia)?Number(x.don_gia).toLocaleString('vi-VN'):''}</td>
        <td class="ph">${Number(x.thanh_tien)?Number(x.thanh_tien).toLocaleString('vi-VN'):''}</td></tr>`).join('')}
      <tr><td class="gi"></td><td><b>Cộng</b></td><td></td><td></td><td></td>
        <td class="ph"><b>${tong.toLocaleString('vi-VN')}</b></td></tr>
      </tbody></table>
      <div class="in-chu">- Cộng thành tiền (viết bằng chữ): <i>${esc(docSo(tong))}</i></div>
      <div class="in-ngay">${sNgay}</div>
      <div class="in-ky in-ky4">
        <div><b>PTCHC</b><div class="in-ten">${esc(ky2.tchc)}</div></div>
        <div><b>NGƯỜI NHẬN CẤP PHÁT</b><div class="in-ten">&nbsp;</div></div>
        <div><b>NGƯỜI CẤP PHÁT</b><div class="in-ten">&nbsp;</div></div>
        <div><b>NGƯỜI LẬP PHIẾU</b><div class="in-ten">&nbsp;</div></div>
      </div>
    </section>`;
  }
  raGiay(h);
}

function raGiay(h){
  let o=document.getElementById('vinra');
  if(!o){o=document.createElement('div');o.id='vinra';document.body.appendChild(o)}
  o.innerHTML=h;
  document.body.classList.add('dang-in');
  const xong=()=>{document.body.classList.remove('dang-in');o.innerHTML=''};
  window.addEventListener('afterprint',xong,{once:true});
  setTimeout(()=>{ try{window.print()}catch(e){ xong(); A().toast('Trình duyệt không mở được hộp in') } },50);
}


// ================================================================
// Danh mục vật tư — chỉ phòng TCHC. Khoa nhắn Zalo, Thảo nhập vào đây.
// ================================================================
let dm={q:'',nhom:'',dvt:[],ds:[]};

// Màn "Danh mục" và "Bảng giá theo kỳ" đã gộp làm một (anh Linh 08/12): danh mục
// vốn đã có giá, tách hai chỗ thì sửa giá một nơi, bật/tắt món một nơi khác.
// Giữ tên cũ để nút nào còn gọi VPP.dm() vẫn chạy.


async function themMon(ep){
  const ten=$('#dten').value.trim();
  if(!ten)return A().toast('Chưa có tên hàng');
  const nut=$('#dthem'), ban=A().ban, bao=$('#dbao');
  ban&&ban(nut,true);
  const {data,error}=await A().sb.rpc('vpp_them_mon',{
    p_ten:ten, p_nhom:$('#dn2').value, p_dvt:$('#dd2').value,
    p_gia:Number($('#dg2').value||0), p_ep:!!ep});
  ban&&ban(nut,false);
  if(error){
    if(/trùng tên/.test(error.message)){
      bao.innerHTML=`<p class="canhbao nang">${esc(error.message)}</p><button class="sec" id="dep">Vẫn thêm</button>`;
      $('#dep').onclick=()=>themMon(true);
    } else bao.innerHTML=`<p class="canhbao nang">${esc(error.message)}</p>`;
    return;
  }
  bao.innerHTML='';
  $('#dten').value=''; $('#dg2').value='';
  A().toast('Đã thêm, mã '+data);
  veGia(bg.ky&&bg.ky.id);
}

async function tatMon(ma,dang){
  const {error}=await A().sb.from('vpp_danh_muc').update({dang_dung:!dang}).eq('ma',ma);
  if(error)return A().toast('Không đổi được: '+error.message);
  A().toast(dang?'Đã ngừng dùng':'Đã dùng lại');
  veGia(bg.ky&&bg.ky.id);
}

// Rời màn hay tắt app lúc còn số chờ ghi thì ghi nốt, không để mất con số vừa gõ.
addEventListener('pagehide',()=>{if(Object.keys(choGhi).length)ghiSL()});
addEventListener('visibilitychange',()=>{if(document.hidden&&Object.keys(choGhi).length)ghiSL()});

window.VPP={ve, qt:veQT, gia:veGia, dm:veGia, laTCHC, docSo, ghiNot:ghiSL};
})();

// Người dùng & phân quyền — màn của quản trị.
//
// Lý do tồn tại: trước đây mọi lần phân quyền đều phải gõ SQL thẳng vào cơ sở dữ liệu,
// nghĩa là bệnh viện phụ thuộc vào người bên ngoài cho một việc hành chính bình thường.
// Màn này đưa việc đó về tay phòng Tổ chức Hành chính.
//
// Phân tầng:
//   vai trò + các cờ quyền → ghi thẳng vào bảng nguoi_dung (RLS policy nd_sua_u chỉ cho quản trị)
//   tạo tài khoản · đặt lại mật khẩu · khoá đăng nhập → Edge Function quan-tri-nd (cần service role)
//   không để mất quản trị cuối cùng → trigger tr_chan_mat_quan_tri trong CSDL, không phải ở đây
(()=>{
const A=()=>window.BVAPP, $=s=>document.querySelector(s);
const esc=s=>A().esc(s);
const kd=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'')
            .replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/\s+/g,' ').trim();

const VAI={nhan_vien:'Nhân viên',truong_khoa:'Trưởng khoa / ĐD trưởng',tchc:'Tổ chức Hành chính',bgd:'Ban Giám đốc'};
// Các cờ quyền bật/tắt riêng, không nằm trong vai trò.
const CO=[
  ['la_quan_tri','Quản trị','Phân quyền, xoá được mọi mục, xem sức khỏe hệ thống'],
  ['nhap_tc','Nhập chi phí','Nhập phiếu đề nghị thanh toán, quản lý vật tư'],
  ['duoc_xep_lich','Xếp lịch trực','Lập và công bố lịch trực'],
  ['duoc_nop_don','Nộp đơn vật tư','Gửi đơn vật tư thay khoa'],
  ['khong_truc','Không xếp trực','Nghỉ phép, thai sản, hợp đồng — bỏ khỏi lịch trực'],
];

let ds=[], khoa=[], loc='', locKhoa='', chuaTK=false, dangMo=null;

const sb=()=>A().sb;
const toi=()=>A().me;

async function nap(){
  const [a,b]=await Promise.all([
    sb().from('nguoi_dung').select('id,ho_ten,ten_goi,so_dien_thoai,chuc_vu,vai_tro,la_quan_tri,nhap_tc,duoc_xep_lich,duoc_nop_don,khong_truc,hoat_dong,auth_id,khoa_phong_id').order('ho_ten'),
    sb().rpc('ds_khoa'),
  ]);
  ds=a.data||[]; khoa=b.data||[];
}

const tenKhoa=id=>(khoa.find(k=>k.id===id)||{}).ten||'';

function loc1(){
  const q=kd(loc);
  return ds.filter(n=>
    (!locKhoa || n.khoa_phong_id===locKhoa) && (!chuaTK || (!n.auth_id && n.hoat_dong)) &&
    (!q || kd(n.ho_ten).includes(q) || (n.so_dien_thoai||'').includes(loc.replace(/\D/g,'')||'\u0000')));
}

const nhan=n=>{
  const t=[];
  if(n.la_quan_tri)t.push('<span class="tag">Quản trị</span>');
  if(n.nhap_tc)t.push('<span class="tag">Nhập chi phí</span>');
  if(n.duoc_xep_lich)t.push('<span class="tag">Xếp lịch trực</span>');
  if(n.duoc_nop_don)t.push('<span class="tag">Nộp đơn vật tư</span>');
  if(n.khong_truc)t.push('<span class="tag">Không trực</span>');
  if(!n.hoat_dong)t.push('<span class="tag red">Đã khoá</span>');
  if(!n.auth_id)t.push('<span class="tag amb">Chưa có tài khoản</span>');
  return t.join(' ');
};

function ve(){
  const l=loc1(), qt=ds.filter(n=>n.la_quan_tri&&n.hoat_dong).length, ctk=ds.filter(n=>!n.auth_id&&n.hoat_dong).length;
  $('#nd').innerHTML=`<div class="card">
    <h3>Người dùng &amp; phân quyền</h3>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
      <input id="ndtim" placeholder="Tìm theo tên hoặc số điện thoại" value="${esc(loc)}" style="flex:1;min-width:180px">
      <select id="ndkhoa" aria-label="Lọc theo khoa" style="width:auto">
        <option value="">Tất cả khoa</option>
        ${khoa.map(k=>`<option value="${k.id}" ${k.id===locKhoa?'selected':''}>${esc(k.ten)}</option>`).join('')}
      </select>
    </div>
    ${ctk||chuaTK?`<label class="oq" style="margin-top:8px"><input type="checkbox" id="ndctk" ${chuaTK?'checked':''}><span><b>Chỉ người chưa có tài khoản (${ctk})</b><em>Bấm vào từng người, chọn "Tạo tài khoản đăng nhập"</em></span></label>`:''}
    <div class="muc"><b>${l.length} người</b><span class="mut">${qt} quản trị đang hoạt động</span></div>
    <div class="ds">${l.length?l.map(n=>`<div class="vr${n.hoat_dong?'':' da_dong'}" data-nd="${n.id}"><i></i>
      <div class="n"><h3>${esc(n.ho_ten)}</h3>
        <div class="mut">${esc(VAI[n.vai_tro]||n.vai_tro)}${n.khoa_phong_id?' · '+esc(tenKhoa(n.khoa_phong_id)):''}</div>
        ${nhan(n)?`<div class="row" style="gap:4px;margin-top:5px">${nhan(n)}</div>`:''}</div>
      <div class="p"><span>${esc(n.so_dien_thoai||'')}</span></div></div>`).join('')
      :'<div class="ds-trong">Không có ai khớp.</div>'}</div>
    <button class="full" id="ndthem" style="margin-top:14px">Thêm người</button>
  </div>
  <div id="ndkhung"></div>`;

  $('#ndtim').oninput=e=>{loc=e.target.value;const v=$('#ndtim');ve();const el=$('#ndtim');el.focus();el.setSelectionRange(v.selectionStart,v.selectionStart)};
  $('#ndkhoa').onchange=e=>{locKhoa=e.target.value;ve()};
  if($('#ndctk'))$('#ndctk').onchange=e=>{chuaTK=e.target.checked;ve()};
  $('#ndthem').onclick=()=>formThem();
  document.querySelectorAll('[data-nd]').forEach(el=>el.onclick=()=>moNguoi(el.dataset.nd));
  if(dangMo)moNguoi(dangMo,true);
}

// ---------- sửa một người ----------
function moNguoi(id,giuChoCu){
  const n=ds.find(x=>x.id===id); if(!n)return;
  dangMo=id;
  const minh=n.id===toi().id;
  $('#ndkhung').innerHTML=`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>${esc(n.ho_ten)}</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <div class="mut">${esc(n.so_dien_thoai||'chưa có số')}${n.chuc_vu?' · '+esc(n.chuc_vu):''}</div>

    <label for="ndht">Họ tên</label>
    <input id="ndht" value="${esc(n.ho_ten||'')}" autocomplete="off">

    <label for="ndvai">Vai trò</label>
    <select id="ndvai">${Object.entries(VAI).map(([k,t])=>
      `<option value="${k}" ${k===n.vai_tro?'selected':''}>${t}</option>`).join('')}</select>

    <label for="ndkp">Khoa / phòng</label>
    <select id="ndkp"><option value="">— chưa gắn —</option>${khoa.map(k=>
      `<option value="${k.id}" ${k.id===n.khoa_phong_id?'selected':''}>${esc(k.ten)}</option>`).join('')}</select>

    <label for="ndcv">Chức vụ</label>
    <input id="ndcv" value="${esc(n.chuc_vu||'')}" placeholder="vd Điều dưỡng trưởng">

    <div class="muc"><b>Quyền riêng</b></div>
    ${CO.map(([k,t,g])=>`<label class="oq"><input type="checkbox" id="nd_${k}" ${n[k]?'checked':''}>
      <span><b>${t}</b><em>${g}</em></span></label>`).join('')}

    <button class="full" id="ndluu">Lưu</button>
    <div class="muc"><b>Tài khoản đăng nhập</b></div>
    <label for="ndsdt">Số điện thoại — cũng là tên đăng nhập</label>
    <div class="row">
      <input id="ndsdt" type="tel" inputmode="numeric" autocomplete="off" value="${esc(n.so_dien_thoai||'')}">
      <button class="sec" id="ndlusdt">Đổi số</button>
    </div>
    ${n.auth_id?'<button class="sec full" id="ndmk">Đặt lại mật khẩu</button>'
      :`<button class="full" id="ndtk">Tạo tài khoản đăng nhập</button><p class="mut">${n.so_dien_thoai?'Đăng nhập bằng số '+esc(n.so_dien_thoai)+'. Mật khẩu tạm hiện một lần.':'Nhập số điện thoại ở trên và bấm Đổi số trước.'}</p>`}
    ${minh?'<p class="mut">Không khoá được tài khoản của chính mình.</p>'
      :`<button class="sec full" id="ndkhoa2">${n.hoat_dong?'Khoá tài khoản':'Mở lại tài khoản'}</button>`}
    <div id="ndbao"></div>
  </div>`;
  if(!giuChoCu)$('#ndct').scrollIntoView({behavior:'smooth',block:'start'});

  $('#ndxong').onclick=()=>{dangMo=null;$('#ndkhung').innerHTML=''};
  $('#ndluu').onclick=async()=>{
    const b=$('#ndluu');A().ban(b,true);
    const ht=$('#ndht').value.trim().replace(/\s+/g,' ');
    if(ht.length<2){A().ban(b,false);return A().toast('Họ tên quá ngắn')}
    const sua={ho_ten:ht, vai_tro:$('#ndvai').value, khoa_phong_id:$('#ndkp').value||null,
      chuc_vu:$('#ndcv').value.trim()||null};
    CO.forEach(([k])=>sua[k]=$('#nd_'+k).checked);
    const {error}=await sb().from('nguoi_dung').update(sua).eq('id',n.id);
    A().ban(b,false);
    if(error)return A().toast(loiVN(error.message));
    A().toast('Đã lưu');
    await nap(); ve();
  };
  // Đổi số điện thoại phải đi qua máy chủ: số này cũng là tên đăng nhập, sửa mỗi hồ sơ
  // thì người ta vẫn phải đăng nhập bằng số cũ.
  $('#ndlusdt').onclick=()=>{
    const moi=($('#ndsdt').value||'').replace(/\D/g,'');
    if(moi===(n.so_dien_thoai||''))return A().toast('Số không đổi');
    if(moi.length<9||moi.length>11)return A().toast('Số điện thoại phải có 9-11 chữ số');
    if(!confirm(n.ho_ten+' sẽ đăng nhập bằng số '+moi+' kể từ bây giờ. Đổi?'))return;
    goi('doi_sdt',{nguoi_id:n.id,so_dien_thoai:moi},async r=>{
      A().toast(r.co_tk?'Đã đổi số và tên đăng nhập':'Đã đổi số (người này chưa có tài khoản)');
      await nap(); ve();
    });
  };
  if($('#ndmk'))$('#ndmk').onclick=()=>goi('mat_khau',{nguoi_id:n.id},
    r=>khoeMatKhau(n.ho_ten,r.mat_khau));
  // v209c: hồ sơ có sẵn (nhập từ danh sách nhân sự) chưa có tài khoản đăng nhập.
  if($('#ndtk'))$('#ndtk').onclick=()=>goi('tao_tk',{nguoi_id:n.id},async r=>{
    await nap(); ve(); khoeMatKhau(n.ho_ten,r.mat_khau)});
  if($('#ndkhoa2'))$('#ndkhoa2').onclick=()=>{
    const dong=n.hoat_dong;
    if(dong&&!confirm('Khoá tài khoản '+n.ho_ten+'? Người này sẽ không đăng nhập được nữa.'))return;
    goi('khoa',{nguoi_id:n.id,khoa:dong},async()=>{A().toast(dong?'Đã khoá':'Đã mở lại');await nap();ve()});
  };
}

// ---------- thêm người ----------
function formThem(){
  dangMo=null;
  $('#ndkhung').innerHTML=`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Thêm người</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="ndthoten">Họ tên</label>
    <input id="ndthoten" placeholder="vd Nguyễn Văn An" autocomplete="off">
    <label for="ndtsdt">Số điện thoại</label>
    <input id="ndtsdt" inputmode="numeric" placeholder="vd 0909123456" autocomplete="off">
    <label for="ndtvai">Vai trò</label>
    <select id="ndtvai">${Object.entries(VAI).map(([k,t])=>
      `<option value="${k}">${t}</option>`).join('')}</select>
    <label for="ndtkp">Khoa / phòng</label>
    <select id="ndtkp"><option value="">— chưa gắn —</option>${khoa.map(k=>
      `<option value="${k.id}">${esc(k.ten)}</option>`).join('')}</select>
    <label for="ndtcv">Chức vụ</label>
    <input id="ndtcv" placeholder="để trống cũng được">
    <button class="full" id="ndtluu">Tạo tài khoản</button>
    <p class="mut">Mật khẩu tạm hiện một lần, người nhận phải đổi khi đăng nhập.</p>
    <div id="ndbao"></div>
  </div>`;
  $('#ndct').scrollIntoView({behavior:'smooth',block:'start'});
  $('#ndxong').onclick=()=>$('#ndkhung').innerHTML='';
  $('#ndtluu').onclick=()=>goi('them',{
    ho_ten:$('#ndthoten').value.trim(), so_dien_thoai:$('#ndtsdt').value.trim(),
    vai_tro:$('#ndtvai').value, khoa_phong_id:$('#ndtkp').value||null,
    chuc_vu:$('#ndtcv').value.trim()||null,
  }, async r=>{ await nap(); ve(); khoeMatKhau($('#ndthoten')?$('#ndthoten').value:'', r.mat_khau) });
}

// ---------- gọi Edge Function ----------
async function goi(action,than,xong){
  const nut=$('#ndtluu')||$('#ndtk')||$('#ndmk'); if(nut)A().ban(nut,true);
  let {data,error}=await sb().functions.invoke('quan-tri-nd',{body:{action,...than}});
  // Máy chủ trả 4xx kèm lý do tiếng Việt trong thân; supabase-js để thân đó ở error.context.
  // Trước v209c app chỉ hiện "non-2xx status code", người dùng không biết vì sao.
  if(error&&error.context&&typeof error.context.json==='function'){try{data=await error.context.json()}catch(e){}}
  if(nut&&nut.isConnected)A().ban(nut,false);
  if(data&&data.ma==='trung_ten'&&!than.van_tao){
    if(confirm(data.loi+'\n\nBấm OK nếu đây là người KHÁC trùng tên và vẫn muốn tạo mới.'))return goi(action,{...than,van_tao:true},xong);
    dangMo=data.id;loc='';locKhoa='';chuaTK=false;return ve();
  }
  const loi=(data&&data.loi)||(error&&error.message);
  if(loi||!data||!data.ok)return A().toast(loiVN(loi||'Không làm được, thử lại'));
  xong(data);
}

// Mật khẩu tạm hiện một lần, có nút sao chép — không lưu lại chỗ nào.
function khoeMatKhau(ten,mk){
  const el=$('#ndbao'); if(!el)return;
  el.innerHTML=`<div class="luu-mk"><b>Mật khẩu tạm của ${esc(ten)}</b>
    <div class="mk">${esc(mk)}</div>
    <button class="sec" id="ndchep">Sao chép</button>
    <p>Đọc cho người này. Đóng là không xem lại được.</p></div>`;
  $('#ndchep').onclick=async()=>{
    try{await navigator.clipboard.writeText(mk);A().toast('Đã sao chép')}
    catch(e){const r=document.createRange();r.selectNode(el.querySelector('.mk'));
      const s=getSelection();s.removeAllRanges();s.addRange(r);A().toast('Chọn rồi, bấm giữ để chép')}
  };
}

const loiVN=m=>{
  m=String(m||'');
  if(/quản trị đang hoạt động/i.test(m))return 'Phải còn ít nhất một quản trị. Hãy chỉ định người khác trước.';
  if(/row-level security|permission denied/i.test(m))return 'Chỉ quản trị mới sửa được phần này';
  if(/duplicate|đã có tài khoản/i.test(m))return m.replace(/^.*?:/,'').trim()||'Số điện thoại này đã có tài khoản';
  return m||'Không làm được, thử lại';
};

async function veMan(){
  if(!toi().la_quan_tri)return A().toast('Chỉ quản trị mới vào được');
  $('#nd').innerHTML='<p class="mut">Đang tải danh sách…</p>';
  dangMo=null; loc=''; locKhoa='';
  await nap(); ve();
}

window.ND={ve:veMan};
})();

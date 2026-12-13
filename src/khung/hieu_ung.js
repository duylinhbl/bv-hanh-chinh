// 2.2.0: vi tương tác (lớp giao diện, dùng chung cho mọi màn). Không gọi máy chủ, không đụng dữ liệu.
// Ghép vào app.js TRƯỚC src/khung/giao_dien.js (tools/thu_gon.sh). Chỉ chuyển động transform/opacity để giữ 60fps;
// người bật "giảm chuyển động" thì số hiện ngay, thanh tab nhảy thẳng tới chỗ mới.
// - Thanh trượt dưới tab: nav dưới (hoặc nav dọc trên máy tính), Của tôi/Tôi giao, tab bảng Excel, tháng ở Kế hoạch.
// - Số KPI chạy từ số cũ (lần đầu từ 0) tới số mới khi mở màn; số không đổi thì không chạy lại.
// Phần tính toán (soKpi, vietSo, diem, viTri) là hàm thuần; không có document (node) thì chỉ trả các hàm này để kiểm thử (tests/hieu_ung.test.js).
const HIEU_UNG=(()=>{
  const THOI_GIAN_SO=650;                      // ms chạy số
  const NHOM_TAB=[                             // [bộ chọn khung tab, kiểu thanh]
    ['nav','nav'],['.chon2','nen'],['.vwtabs','duoi'],['.nh-t','duoi']];
  const MOC=100;                               // thanh ngang/dọc rộng MOC px, co giãn bằng scale (không đổi width khi chạy)

  // ---- hàm thuần ----
  // Đọc số trong ô KPI: "12", "1.234.567" (kiểu Việt Nam). Có chữ/đơn vị khác thì không chạy (trả null).
  const soKpi=t=>{const s=String(t||'').trim();if(!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(s))return null;
    return {so:+s.replace(/[.,]/g,''),nhom:/[.,]/.test(s)}};
  const vietSo=(n,nhom)=>nhom?Math.round(n).toLocaleString('vi-VN'):String(Math.round(n));
  const diem=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);   // nhanh đầu, chậm cuối
  // Vị trí thanh theo kiểu: o = {x,y,w,h} của tab đang chọn trong khung.
  const viTri=(kieu,o)=>{
    if(kieu==='nen')return {transform:`translate(${o.x}px,${o.y}px)`,width:o.w+'px',height:o.h+'px'};
    if(kieu==='doc')return {transform:`translate(0,${o.y}px) scaleY(${o.h/MOC})`};
    if(kieu==='tren')return {transform:`translate(${o.x}px,0) scaleX(${o.w/MOC})`};
    return {transform:`translate(${o.x}px,${o.y+o.h-3}px) scaleX(${o.w/MOC})`};   // duoi
  };
  if(typeof document==='undefined')return {soKpi,vietSo,diem,viTri,NHOM_TAB};

  // ---- trên trình duyệt ----
  const itChuyen=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SO_CU=new Map();                       // nhãn KPI -> số đã hiện lần trước
  const CHO_CU=new Map();                      // bộ chọn tab -> vị trí thanh lần trước (khung vẽ lại vẫn trượt tiếp từ đó)

  function chaySo(b){
    b.dataset.hu='1';
    const goc=soKpi(b.textContent),nut=b.firstChild;
    if(!goc||!nut||nut.nodeType!==3)return;
    const nhan=(b.nextElementSibling||b.previousElementSibling||{}).textContent||'';   // nhãn ô số
    const tu=SO_CU.has(nhan)?SO_CU.get(nhan):0;SO_CU.set(nhan,goc.so);
    if(tu===goc.so||itChuyen())return;
    const bd=performance.now();
    // Đổi nodeValue của nút chữ (không thay nút) để bộ theo dõi DOM không bị gọi mỗi khung hình.
    const buoc=t=>{if(!b.isConnected)return;const k=diem((t-bd)/THOI_GIAN_SO);
      const v=vietSo(tu+(goc.so-tu)*k,goc.nhom);if(nut.nodeValue!==v)nut.nodeValue=v;if(k<1)requestAnimationFrame(buoc)};   // số không đổi thì không ghi
    nut.nodeValue=vietSo(tu,goc.nhom);requestAnimationFrame(buoc);
  }

  function datThanh(khung,boChon,kieu0){
    const on=khung.querySelector(':scope > .on');
    let tt=khung.querySelector(':scope > .tt');
    const kieu=kieu0==='nav'?(getComputedStyle(khung).flexDirection==='column'?'doc':'tren'):kieu0;
    if(!on||!khung.offsetWidth){if(tt)tt.style.opacity='0';return}
    const o={x:on.offsetLeft,y:on.offsetTop,w:on.offsetWidth,h:on.offsetHeight};
    const an=khung.matches('nav')&&on.dataset.t==='moi';   // nút Giao việc tròn nổi: không gạch dưới
    const moi=!tt;
    if(moi){tt=document.createElement('span');tt.className='tt tt-'+kieu;tt.setAttribute('aria-hidden','true');
      khung.appendChild(tt);khung.classList.add('co-tt')}
    else if(!tt.classList.contains('tt-'+kieu)){tt.className='tt tt-'+kieu;tt.removeAttribute('style')}
    const dich=viTri(kieu,o),cu=CHO_CU.get(boChon);
    if(moi&&cu&&cu.kieu===kieu&&!itChuyen()){
      // Khung vừa vẽ lại (vd. đổi Của tôi -> Tôi giao): đặt thanh ở chỗ cũ, rồi mới trượt sang.
      tt.style.transition='none';Object.assign(tt.style,cu.dich);tt.getBoundingClientRect();tt.style.transition='';
    }else if(moi){tt.style.transition='none';Object.assign(tt.style,dich);tt.getBoundingClientRect();tt.style.transition=''}
    Object.assign(tt.style,dich);tt.style.opacity=an?'0':'1';
    CHO_CU.set(boChon,{kieu,dich});
  }

  let hen=0;
  const quet=()=>{hen=0;
    document.querySelectorAll('.kpi b:not([data-hu])').forEach(chaySo);
    for(const [bc,kieu] of NHOM_TAB)document.querySelectorAll(bc).forEach(k=>datThanh(k,bc,kieu));
  };
  const henQuet=()=>{if(!hen)hen=requestAnimationFrame(quet)};
  const batDau=()=>{
    new MutationObserver(henQuet).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    addEventListener('resize',()=>{document.querySelectorAll('.tt').forEach(t=>t.style.transition='none');henQuet();
      requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('.tt').forEach(t=>t.style.transition='')))},{passive:true});
    // Safari trên iPhone chỉ bật :active (nút lún khi bấm) khi trang có nghe touchstart.
    document.addEventListener('touchstart',()=>{},{passive:true});
    henQuet();
  };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',batDau,{once:true}):batDau();
  return {soKpi,vietSo,diem,viTri,quet};
})();

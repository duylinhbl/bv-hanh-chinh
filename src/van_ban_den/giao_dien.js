// LỚP GIAO DIỆN — Văn bản đến, trình lãnh đạo (2.18.0). Chỉ vẽ và bắt thao tác; luật, dữ liệu đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast, khung, baoLoi, moMan } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

const ic = (i, chu = '') => `<i class="ic" data-i="${i}"></i>${chu ? ' ' + chu : ''}`;
const conMoi = l => l === A().luot();
const C = { the: null, tim: '', trang: 1, r: null };
const tagKhan = k => NV.KHAN[k] ? `<span class="tag red">${NV.KHAN[k]}</span>` : '';
const tagTT = s => `<span class="tag ${s === 'da_giao' || s === 'da_luu' ? 'grn' : s === 'cho_phe' ? 'amb' : ''}">${NV.TRANG_THAI[s] || s}</span>`;
const gioVN = s => s ? A().fmt(s) : '';

// ---------- Màn chính ----------
// the: thẻ mở sẵn (đi từ thông báo, vd 'moi'); không truyền thì giữ thẻ đang xem.
async function ve(the) {
  if (the && NV.laThe(the)) { C.the = the; C.trang = 1; C.tim = ''; }
  const l = A().luot(); khung().innerHTML = 'Đang tải…';
  try {
    if (C.the === NV.THE_LICH) { if (!C.r) C.r = await NV.ds('so', '', 1); if (!conMoi(l)) return; return veMan(); }
    if (!C.the) { const r0 = await NV.ds('so', '', 1); if (!conMoi(l)) return; C.the = NV.theMacDinh(r0.quyen, r0.dem); }
    C.r = await NV.ds(C.the, C.tim, C.trang);
    if (!conMoi(l)) return;
    veMan();
  } catch (e) { if (conMoi(l)) khung().innerHTML = baoLoi(e); }
}
function veMan() {
  const r = C.r, the = NV.dsThe(r.quyen, r.dem, NV.thayLich()), tt = NV.soTrang(r.tong), g = NV.ganNhat(r.lay_gan_nhat);
  khung().innerHTML = `<div class="card vbd-dau">
    <h3 style="margin:0">Văn bản đến</h3>
    ${g ? `<div class="mut" style="margin-top:4px">${g.loi ? `<span style="color:#b91c1c">${ic('canh-bao')} Lấy văn bản iOffice lỗi lúc ${gioVN(g.luc)}</span>` : `Lấy từ iOffice tập đoàn lúc ${gioVN(g.luc)}`}</div>` : ''}
    <div class="chon2 vbd-the" role="tablist" aria-label="Văn bản đến" style="grid-template-columns:repeat(${the.length > 3 ? 2 : the.length},1fr);margin-top:8px">${the.map(t =>
      `<button role="tab" aria-selected="${t.ma === C.the}" class="${t.ma === C.the ? 'on' : ''}" data-the="${t.ma}">${t.ten}${t.so ? ` (${t.so})` : ''}</button>`).join('')}</div>
    ${C.the === NV.THE_LICH ? '' : `<div class="row" style="gap:6px;margin-top:8px"><input id="vbdtim" type="search" placeholder="Tìm văn bản" value="${esc(C.tim)}" style="flex:1" aria-label="Tìm văn bản"><button class="sec" id="vbdtk">${ic('tim', 'Tìm')}</button></div>`}</div>
  ${C.the === NV.THE_LICH ? '<div id="vbdlich"></div>' : `<div id="vbdds">${r.ds.map(dong).join('') || '<div class="card"><p class="mut">Không có văn bản.</p></div>'}</div>
  ${tt > 1 ? `<div class="row" style="justify-content:center;gap:10px;margin:10px 0"><button class="sec" id="vbdtr"${C.trang <= 1 ? ' disabled' : ''} aria-label="Trang trước">‹</button><span>Trang ${C.trang}/${tt}</span><button class="sec" id="vbdsa"${C.trang >= tt ? ' disabled' : ''} aria-label="Trang sau">›</button></div>` : ''}`}`;
  $$('[data-the]').forEach(b => b.onclick = () => { C.the = b.dataset.the; C.trang = 1; ve(); });
  // 2.19.0: thẻ Lịch công ty là màn riêng (src/lich_cong_ty), nạp khi bấm.
  // Lần đầu: nạp tệp (khung tạm xóa màn khi nạp) rồi vẽ lại màn này.
  if (C.the === NV.THE_LICH) { if (window.LICHCONGTY) window.LICHCONGTY.ve($('#vbdlich')); else A().moTep(['lichcongty.js'], veMan); return; }
  const tim = () => { C.tim = $('#vbdtim').value; C.trang = 1; ve(); };
  $('#vbdtk').onclick = tim;
  $('#vbdtim').onkeydown = e => { if (e.key === 'Enter') tim(); };
  if ($('#vbdtr')) $('#vbdtr').onclick = () => { C.trang--; ve(); };
  if ($('#vbdsa')) $('#vbdsa').onclick = () => { C.trang++; ve(); };
  // 2.19.0: bấm dòng là mở ngay tệp để đọc; trên khung xem có Thông tin, Trình (Phê), Văn bản sau.
  $$('[data-vbd]').forEach(x => {
    x.onclick = () => moNhanh(x.dataset.vbd);
    x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); moNhanh(x.dataset.vbd); } };
  });
}
const dong = v => `<div class="card vbd-dong${v.da_mo === false ? ' chua-doc' : ''}" data-vbd="${v.id}" role="button" tabindex="0">
  <div class="row" style="justify-content:space-between;gap:8px"><b>${esc(NV.kyHieu(v) || 'Văn bản')}</b><span class="mut">${NV.ngayVN(v.ngay_ban_hanh)}</span></div>
  <div>${esc(v.trich_yeu)}</div>
  <div class="mut" style="margin-top:4px">${[v.don_vi_soan_thao && esc(v.don_vi_soan_thao), v.so_den && 'Số đến ' + NV.soDen(v), v.so_tep ? v.so_tep + ' tệp' : ''].filter(Boolean).join(' · ')}
    ${tagKhan(v.do_khan)} ${C.the === 'so' || C.the === 'xem_biet' ? tagTT(v.trang_thai) : ''}</div></div>`;

// ---------- Chi tiết ----------
const chiTiet = id => moMan(() => veChiTiet(id));
const moNhanh = id => moMan(() => veChiTiet(id, { xem: true }));
// Văn bản kế tiếp trong danh sách đang xem (hết trang thì lấy trang sau). Không có thì null.
const viTri = id => C.r && C.the !== NV.THE_LICH ? C.r.ds.findIndex(v => String(v.id) === String(id)) : -1;
const coSau = id => { const i = viTri(id); return i >= 0 && (i + 1 < C.r.ds.length || C.trang < NV.soTrang(C.r.tong)); };
async function idSau(id) {
  const i = viTri(id); if (i < 0) return null;
  if (i + 1 < C.r.ds.length) return C.r.ds[i + 1].id;
  if (C.trang >= NV.soTrang(C.r.tong)) return null;
  const r2 = await NV.ds(C.the, C.tim, C.trang + 1);
  if (!r2.ds.length) return null;
  C.trang++; C.r = r2;
  return r2.ds[0].id;
}
async function veChiTiet(id, cach = {}) {
  const l = A().luot();
  let d;
  try { d = await NV.mo(id); } catch (e) { if (conMoi(l)) { khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button>' + baoLoi(e); $('#lui').onclick = A().quayLai; } return; }
  if (!conMoi(l) || !khung()) return;
  const v = d.vb, o = (n, gt) => gt ? `<tr><td class="mut">${n}</td><td>${gt}</td></tr>` : '';
  khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><div class="mut">${esc(NV.kyHieu(v))}</div><h3>${esc(v.trich_yeu)}</h3>${tagTT(v.trang_thai)} ${tagKhan(v.do_khan)}
    <table class="vbd-tt" style="margin-top:8px">${o('Ngày ban hành', NV.ngayVN(v.ngay_ban_hanh))}${o('Đơn vị soạn thảo', esc(v.don_vi_soan_thao || ''))}${o('Đơn vị ban hành', esc(v.don_vi_ban_hanh || ''))}
      ${o('Người ký', esc(v.nguoi_ky || ''))}${o('Nơi nhận', v.noi_nhan ? `<span style="white-space:pre-line">${esc(v.noi_nhan)}</span>` : '')}${o('Số đến', NV.soDen(v))}${o('Ngày đến', NV.ngayVN(v.ngay_den))}${o('Hạn xử lý', NV.ngayVN(v.han_xu_ly))}</table></div>
  <div class="card"><label>Tệp đính kèm</label>${d.tep.map(dongTep).join('') || '<p class="mut">Không có tệp.</p>'}</div>
  ${d.khoa.length ? `<div class="card"><label>Khoa/phòng thực hiện</label>${d.khoa.map(k => `<div class="tlm"><b>${esc(k.ten)}</b> · ${NV.VAI[k.vai]}${k.viec_id ? ` · ${A().tag(k.trang_thai)} <a href="#" data-viec="${k.viec_id}">${ic('xem', 'Xem việc')}</a>` : ''}</div>`).join('')}</div>` : ''}
  ${d.xu_ly.length ? `<div class="card"><label>Quá trình xử lý</label><div class="timeline">${d.xu_ly.map(x => `<div class="it"><b>${esc(x.nguoi_gui)}</b> <span class="mut">${gioVN(x.nhan_luc)}</span> · ${NV.THAO_TAC[x.thao_tac] || x.thao_tac}
      ${x.nguoi_nhan ? ` → <b>${esc(x.nguoi_nhan)}</b> (${NV.VAI[x.vai] || ''})${x.xong_luc && x.vai === 'xu_ly_chinh' ? ' · đã xử lý' : x.mo_luc ? ' · đã xem ' + gioVN(x.mo_luc) : ' · chưa xem'}` : ''}
      ${x.y_kien ? `<div>${esc(x.y_kien)}</div>` : ''}</div>`).join('')}</div></div>` : ''}
  <div id="vbdf"></div>`;
  $('#lui').onclick = A().quayLai;
  $$('[data-viec]').forEach(a => a.onclick = e => { e.preventDefault(); A().chiTiet(a.dataset.viec); });
  ganTep(d.tep);
  if (d.trinh_duoc) formTrinh(d);
  else if (d.phe_duoc) formPhe(d);
  // 2.19.0: mở từ danh sách thì vào thẳng tệp đầu tiên xem được.
  const t0 = cach.xem && NV.tepDau(d.tep);
  if (t0) xemTep(t0, {
    thongTin: true,
    viec: d.trinh_duoc ? 'Trình' : d.phe_duoc ? 'Phê' : '',
    sau: coSau(id) ? async () => { const n = await idSau(id).catch(() => null); if (n) moNhanh(n); else toast('Hết văn bản'); } : null,
    dong: () => A().veTab('vd') });
}

// ---------- Tệp: bấm là xem ngay trong app (2.18.2) ----------
// Bản xem là PDF (gốc, hoặc máy chủ đổi sẵn từ Word, Excel); vẽ bằng pdf.js nên xem được trên Android, iPhone, máy tính.
const dongTep = t => !t.file_path ? `<div class="tlm"><span class="mut">${esc(t.file_ten)} · đang tải từ iOffice</span></div>`
  : `<div class="tlm vbd-tep"><a href="#" data-xem="${t.id}">${A().tep.bieuTuong(NV.tenTep(t))} ${esc(NV.tenTep(t))}</a>
     <a href="#" class="mut" data-tai="${t.id}">${ic('tai-ve', 'Tải bản gốc')}</a></div>`;
function ganTep(ds) {
  const tim = id => ds.find(t => String(t.id) === id);
  $$('[data-xem]').forEach(a => a.onclick = e => { e.preventDefault(); xemTep(tim(a.dataset.xem)); });
  $$('[data-tai]').forEach(a => a.onclick = e => { e.preventDefault(); taiGoc(tim(a.dataset.tai), a); });
}
async function taiGoc(t, a) {
  if (!t || (a && a.getAttribute('aria-busy'))) return;
  if (a) a.setAttribute('aria-busy', 'true');
  const u = await NV.linkTai(t.file_path, NV.tenTep(t)).catch(() => null);
  if (a) a.removeAttribute('aria-busy');
  if (!u) return toast('Không tải được tệp');
  location.href = u;
}
let pdfP = null;
const napJs = src => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => no(new Error('Không tải được bộ xem tệp, kiểm tra mạng')); document.head.appendChild(t); });
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const taiPdfJs = () => pdfP || (pdfP = napJs(PDFJS + 'pdf.min.js').then(() => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }).catch(e => { pdfP = null; throw e; }));
// o (2.19.0, khi mở từ danh sách): thongTin — nút Thông tin (đóng khung xem, về màn chi tiết); viec — nhãn nút Trình/Phê
// (đóng khung xem, tới mẫu trình/phê); sau — hàm mở văn bản kế tiếp; dong — nút Đóng về danh sách. Nút Quay lại của máy: về chi tiết.
async function xemTep(t, o = {}) {
  if (!t) return;
  const p = NV.banXem(t);
  if (!p) return taiGoc(t);   // chưa có bản xem (Word, Excel đổi không được): tải bản gốc
  const ov = document.createElement('div');
  ov.className = 'vw vbd-xem';
  ov.innerHTML = o.thongTin
    ? `<div class="vwh mot-cham"><b>${esc(NV.tenTep(t))}</b><span><button class="sec" id="vbdxtt">Thông tin</button>${o.viec ? `<button id="vbdxtr">${esc(o.viec)}</button>` : ''}${o.sau ? '<button class="sec" id="vbdxsa">Văn bản sau ›</button>' : ''}<button class="sec" id="vbdxd">Đóng</button><a href="#" id="vbdxtai" aria-label="Tải bản gốc" title="Tải bản gốc">${ic('tai-ve')}</a></span></div><div class="vwb" id="vbdxb">Đang mở…</div>`
    : `<div class="vwh"><b>${esc(NV.tenTep(t))}</b><span><a href="#" id="vbdxtai">${ic('tai-ve', 'Tải bản gốc')}</a> <button class="sec" id="vbdxd">Đóng</button></span></div><div class="vwb" id="vbdxb">Đang mở…</div>`;
  document.body.appendChild(ov);
  let dong = false, tl = null;
  const phim = e => { if (e.key === 'Escape') thoat(); };
  const thoat = () => { dong = true; if (tl) tl.disconnect(); ov.parentNode && ov.parentNode.removeChild(ov); document.removeEventListener('keydown', phim); };
  ov._dong = thoat;   // nút Quay lại của máy chỉ đóng khung xem
  document.addEventListener('keydown', phim);
  ov.querySelector('#vbdxd').onclick = () => { thoat(); if (o.dong) o.dong(); };
  if (o.thongTin) ov.querySelector('#vbdxtt').onclick = thoat;
  if (o.viec) ov.querySelector('#vbdxtr').onclick = () => { thoat(); const f = $('#vbdf'); if (f) f.scrollIntoView({ block: 'start' }); };
  if (o.sau) ov.querySelector('#vbdxsa').onclick = e => { e.currentTarget.disabled = true; thoat(); o.sau(); };
  ov.querySelector('#vbdxtai').onclick = e => { e.preventDefault(); taiGoc(t, e.currentTarget); };
  const b = ov.querySelector('#vbdxb');
  try {
    const [buf] = await Promise.all([NV.noiDungXem(p), taiPdfJs()]);
    if (dong) return;
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    if (dong) return;
    b.innerHTML = ''; b.style.background = 'var(--soft)';
    const rong = () => Math.max(280, b.clientWidth - 20);
    const trang = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const o = document.createElement('div');
      o.className = 'vbd-trang'; o.dataset.so = i; o.style.aspectRatio = '1 / 1.414';
      b.appendChild(o); trang.push(o);
    }
    const veTrang = async o => {
      if (o.dataset.ve) return;
      o.dataset.ve = '1';
      const pg = await pdf.getPage(+o.dataset.so), v0 = pg.getViewport({ scale: 1 });
      const dpr = Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({ scale: rong() / v0.width * dpr });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.style.width = '100%';
      c.setAttribute('aria-label', 'Trang ' + o.dataset.so);
      o.style.aspectRatio = v0.width + ' / ' + v0.height; o.appendChild(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    };
    tl = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) veTrang(x.target).catch(() => {}); }), { root: b, rootMargin: '600px 0px' });
    trang.forEach(o => tl.observe(o));
  } catch (e) {
    if (dong) return;
    b.innerHTML = `<p style="color:#b91c1c">Không mở được tệp: ${esc(e.message || String(e))}</p><p><a href="#" id="vbdxtai2">${ic('tai-ve', 'Tải bản gốc')}</a></p>`;
    const a2 = ov.querySelector('#vbdxtai2');
    if (a2) a2.onclick = ev => { ev.preventDefault(); taiGoc(t, a2); };
  }
}

// ---------- Trình ----------
function formTrinh(d) {
  const v = d.vb, f = NV.macDinhTrinh(d);
  $('#vbdf').innerHTML = `<div class="card"><h3>Trình lãnh đạo</h3>
    <label for="vbdxl">Xử lý chính</label><select id="vbdxl">${(d.nguoi_phe || []).map(n => `<option value="${n.id}"${n.id === f.xuLy ? ' selected' : ''}>${esc(n.ho_ten)}${n.chuc_vu ? ' · ' + esc(n.chuc_vu) : ''}</option>`).join('') || '<option value="">Chưa có lãnh đạo được phê</option>'}</select>
    ${(d.nguoi_xem || []).length ? `<label>Xem để biết</label>${d.nguoi_xem.map(n => `<label class="row" style="gap:6px;font-weight:normal"><input type="checkbox" data-xem="${n.id}"${f.xem.includes(n.id) ? ' checked' : ''}> ${esc(n.ho_ten)}</label>`).join('')}` : ''}
    <label for="vbdhan">Hạn xử lý</label><input id="vbdhan" type="date" value="${f.han}">
    <label for="vbdgc">Ghi chú</label><textarea id="vbdgc" rows="2"></textarea>
    <button class="full" id="vbdtrinh" style="margin-top:8px">${ic('gui', 'Trình')}</button>
    ${v.trang_thai === 'moi' ? `<button class="sec full" id="vbdbo" style="margin-top:6px">Bỏ qua</button>` : `<button class="sec full" id="vbddl" style="margin-top:6px">Đưa lại Mới</button>`}</div>`;
  const chay = async (b, f2, chu) => { b.disabled = true; try { await f2(); toast(chu); A().quayLai(); } catch (e) { toast(e.message); b.disabled = false; } };
  $('#vbdtrinh').onclick = e => chay(e.currentTarget, () => NV.trinh(v.id, { xuLy: $('#vbdxl').value, xem: [...$$('[data-xem]')].filter(x => x.checked).map(x => x.dataset.xem), han: $('#vbdhan').value, ghiChu: $('#vbdgc').value }), 'Đã trình');
  if ($('#vbdbo')) $('#vbdbo').onclick = e => chay(e.currentTarget, () => NV.boQua(v.id), 'Đã bỏ qua');
  if ($('#vbddl')) $('#vbddl').onclick = e => chay(e.currentTarget, () => NV.duaLai(v.id), 'Đã đưa lại');
}

// ---------- Phê ----------
function formPhe(d) {
  const v = d.vb, k = d.khoa_ds || [];
  $('#vbdf').innerHTML = `<div class="card"><h3>Ý kiến chỉ đạo</h3>
    <label for="vbdyk">Ý kiến</label><textarea id="vbdyk" rows="3"></textarea>
    <label for="vbdct">Khoa/phòng chủ trì</label><select id="vbdct"><option value="">Không giao</option>${k.map(x => `<option value="${x.id}">${esc(x.ten)}</option>`).join('')}</select>
    <label>Khoa/phòng phối hợp</label><div class="vbd-ph">${k.map(x => `<label class="row" style="gap:6px;font-weight:normal"><input type="checkbox" data-ph="${x.id}"> ${esc(x.ten)}</label>`).join('')}</div>
    <label for="vbdhan2">Hạn hoàn thành</label><input id="vbdhan2" type="date" value="${v.han_xu_ly || ''}">
    <button class="full" id="vbdgiao" style="margin-top:8px">${ic('gui', 'Giao việc')}</button>
    <button class="sec full" id="vbdluu" style="margin-top:6px">${ic('luu', 'Đã xem, lưu')}</button></div>`;
  $('#vbdct').onchange = e => $$('[data-ph]').forEach(c => { const la = c.dataset.ph === e.target.value; c.disabled = la; if (la) c.checked = false; });
  const lay = () => ({ yKien: $('#vbdyk').value, chuTri: $('#vbdct').value, phoiHop: [...$$('[data-ph]')].filter(x => x.checked).map(x => x.dataset.ph), han: $('#vbdhan2').value });
  const chay = async (b, giao) => { b.disabled = true; try { await NV.phe(v.id, lay(), giao); toast(giao ? 'Đã giao việc' : 'Đã lưu'); A().quayLai(); } catch (e) { toast(e.message); b.disabled = false; } };
  $('#vbdgiao').onclick = e => chay(e.currentTarget, true);
  $('#vbdluu').onclick = e => chay(e.currentTarget, false);
}

window.VANBANDEN = { ve, chiTiet, veChiTiet, xemTep };

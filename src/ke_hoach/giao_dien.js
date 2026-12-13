// Giao diện màn Kế hoạch – sử dụng: vẽ màn, bắt thao tác. Không biết bảng hay hàm máy chủ nào.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast, khung, baoLoi, moMan, quayLai } from '../chung/khung.js';
import { app } from '../chung/ung_dung.js';

const { S, n } = NV;
const T = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
let chiTiet = false, moDong = null, vua = null;
const ban = (b, on) => app().ban(b, on);

async function ve() {
  khung().innerHTML = 'Đang tải…';
  try { await NV.mo(); } catch (e) { khung().innerHTML = baoLoi(e); return; }
  veTongQuan();
}

function cot(vals, lab, mau) {
  const mx = Math.max(1, ...vals.map(v => v || 0)), W = 300, H = 110, w = W / vals.length;
  return `<svg viewBox="0 0 ${W} ${H + 16}" style="width:100%">${vals.map((v, i) => { const h = (v || 0) / mx * H;
    return `<rect x="${i * w + 3}" y="${H - h}" width="${w - 6}" height="${h}" rx="2" fill="${mau || 'var(--pri)'}"/><text x="${i * w + w / 2}" y="${H + 12}" font-size="8" text-anchor="middle" fill="#667">${lab[i]}</text>${v ? `<text x="${i * w + w / 2}" y="${H - h - 2}" font-size="7" text-anchor="middle" fill="#334">${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}</text>` : ''}`; }).join('')}</svg>`;
}
function bieuDo() {
  const sel = S.dong.find(r => r.id === moDong), nhom = NV.nhomChi(), mx = Math.max(...nhom.map(x => x.kh_nam || 0));
  return `<div class="card"><b>Chi theo tháng (triệu đồng)</b>${cot(NV.chiTheoThang(), T, 'var(--pri)')}<div class="mut" style="font-size:12px">Chưa gồm lương và khấu hao.</div></div>
  <div class="card"><b>Kế hoạch năm theo nhóm chi (tỷ đồng)</b>${nhom.map(r => `<div style="margin:6px 0"><div class="mut" style="font-size:12px">${esc(r.stt + '. ' + r.hang_muc)}: ${(r.kh_nam / 1e9).toFixed(2)}</div><div style="height:10px;background:#dde7e0;border-radius:5px"><div style="height:10px;width:${(r.kh_nam || 0) / mx * 100}%;background:var(--gold);border-radius:5px"></div></div></div>`).join('')}</div>
  ${sel ? `<div class="card"><b>${esc(sel.hang_muc)}</b>${cot(sel.thang.slice(0, 12), T.slice(0, sel.thang.length), 'var(--pri2)')}</div>` : ''}`;
}
const capNhat = () => { const t = NV.capNhatLuc(); return t ? new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—'; };

function veTongQuan() {
  const hien = r => {
    const t = NV.daDung(r), p = NV.ty(t, r.kh_nam);
    return `<div class="card" data-k="${r.id}" style="margin-left:${Math.min(r.cap, 3) * 8}px;padding:10px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc((r.stt || '') + ' ' + r.hang_muc)}</b><span class="tag">${p == null ? '' : p + '%'}</span></div>
    <div class="mut">KH ${n(r.kh_nam)} · Đã dùng ${n(t)} ${esc(r.dvt || '')}</div>${p != null ? `<div style="height:6px;background:#dde7e0;border-radius:3px;margin-top:4px"><div style="height:6px;width:${Math.min(p, 100)}%;background:${p > 100 ? '#c0392b' : 'var(--pri)'};border-radius:3px"></div></div>` : ''}
    ${r.ghi_chu ? `<div class="mut" style="font-size:12px">${esc(r.ghi_chu)}</div>` : ''}</div>`;
  };
  khung().innerHTML = `<h3>Kế hoạch – sử dụng 2026</h3><div class="mut">Nguồn: Bảng thu chi, tab KH 2026.</div>
  <div class="kpi" style="display:flex;gap:8px;margin:8px 0">${NV.thuChi().map(r => `<div class="card" style="flex:1"><div class="mut">${esc(r.hang_muc)}</div><b>${n(r.kh_nam)}</b></div>`).join('')}</div>
  ${bieuDo()}${S.nhapTC ? '<button class="full" id="nhn"><i class="ic" data-i="soan"></i> Nhập số chi tháng</button><button class="sec" id="nha" style="width:100%;margin-top:6px"><i class="ic" data-i="y-te"></i> Nhập mục A: khám và điều trị</button>' : ''}<div class="mut" style="font-size:12px;margin:4px 0">Số liệu cập nhật lúc ${esc(capNhat())} · <a href="#" id="khlm"><i class="ic" data-i="lam-moi"></i> Làm mới từ Sheet</a></div><label><input type="checkbox" id="khct" ${chiTiet ? 'checked' : ''}> Hiện chi tiết</label><div class="khl">${NV.dongHien(chiTiet).map(hien).join('')}</div>`;
  $$('[data-k]').forEach(e => e.onclick = () => { const r = S.dong.find(x => x.id == e.dataset.k); if (r.thang) { moDong = r.id; veTongQuan(); scrollTo(0, 0); } });
  if ($('#nhn')) $('#nhn').onclick = () => moMan(veNhap);   // v224: màn con = 1 bước lịch sử
  if ($('#nha')) $('#nha').onclick = () => moMan(veMucA);
  $('#khlm').onclick = async e => {
    e.preventDefault(); const a = ban(e.target);
    const r = await NV.dongBo().catch(er => ({ loi: er.message }));
    if (r.loi) { toast(r.loi); ban(a, false); return; }
    veTongQuan(); toast(r.data.cap_nhat ? 'Đã cập nhật ' + r.data.cap_nhat + ' dòng từ Sheet' : 'Số liệu đã khớp Sheet');
  };
  $('#khct').onchange = e => { chiTiet = e.target.checked; veTongQuan(); };
}

// ---- Đọc PDF tại máy (pdf.js tải khi cần) ----
let pdfP = null;
const napJs = src => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => no(new Error('Không tải được ' + src)); document.head.appendChild(t); });
const taiPdfJs = () => pdfP || (pdfP = napJs('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(() => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }));
const moPdf = async tep => { await taiPdfJs(); return window.pdfjsLib.getDocument({ data: await tep.arrayBuffer() }).promise; };
async function anhTrang1(tep) {
  const pg = await (await moPdf(tep)).getPage(1), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(2.5, 2200 / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: sc });
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: cx, viewport: vp }).promise;
  return c.toDataURL('image/jpeg', .85).split(',')[1];
}
async function chuTrang1(tep) { // PDF xuất từ Excel/Word có lớp chữ: lấy chữ ngay, không cần OCR
  const pg = await (await moPdf(tep)).getPage(1), tc = await pg.getTextContent(), L = {};
  tc.items.forEach(it => { const y = Math.round(it.transform[5] / 3); (L[y] = L[y] || []).push([it.transform[4], it.str]); });
  return Object.keys(L).map(Number).sort((a, b) => b - a).map(y => L[y].sort((a, b) => a[0] - b[0]).map(t => t[1]).join(' ')).join('\n');
}
const docB64 = tep => new Promise((ok, no) => {
  const rd = new FileReader(); rd.onerror = no;
  if (/^image\//.test(tep.type) && tep.size > 2e6) { const im = new Image(); rd.onload = () => { im.onload = () => { const k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok({ b64: c.toDataURL('image/jpeg', .85).split(',')[1], mime: 'image/jpeg' }); }; im.onerror = no; im.src = rd.result; }; rd.readAsDataURL(tep); }
  else { rd.onload = () => ok({ b64: String(rd.result).split(',')[1], mime: tep.type || 'application/octet-stream' }); rd.readAsDataURL(tep); }
});
// Nội dung gửi máy chủ đọc: chữ của PDF nếu có, không thì ảnh trang 1 / ảnh thu nhỏ.
async function noiDungDoc(tep, mime) {
  if (mime === 'application/pdf') {
    try { const t = await chuTrang1(tep); if (NV.chuDung(t)) return { text_doc: t }; } catch (e) { console.warn('pdf text', e); }
    try { return { b64_doc: await anhTrang1(tep), mime_doc: 'image/jpeg' }; } catch (e) { console.warn('pdf.js', e); }
  } else if (/^image\//.test(mime)) { try { const r = await docB64(tep); return { b64_doc: r.b64, mime_doc: r.mime }; } catch (e) { console.warn('anh', e); } }
  return {};
}

const CSS_NHAP = `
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

// ---- Nhập phiếu đề nghị thanh toán ----
function veNhap() {
  const ds = NV.dsNhap(), t0 = new Date().getMonth() + 1;
  let tk = '', chon = null;
  const st = document.createElement('style'); st.id = 'khst'; st.textContent = CSS_NHAP;
  document.getElementById('khst')?.remove(); document.head.appendChild(st);
  const thangChon = () => +document.querySelector('.nh-t .on')?.dataset.m || t0;
  const dsHtml = () => { const m = thangChon(); let g = '', h = '';
    NV.locNhap(ds, tk).forEach(r => { const c = NV.cha(r); if (c !== g) { g = c; h += `<div class="nh-g">${esc(c)}</div>`; }
      const v = (r.thang || [])[m - 1]; h += `<div class="nh-r ${chon === r.id ? 'on' : ''}" data-k="${r.id}"><span><b>${esc(r.stt || '')}</b>${esc(r.hang_muc)}</span><span class="m">KH ${n(r.kh_nam)}<br>T${m}: <i>${v ? n(v) : '—'}</i></span></div>`; });
    return h || '<p class="mut">Không thấy khoản nào</p>'; };
  const bn = vua && Date.now() - vua.t < 15 * 60000 ? `<div class="card" id="nhok" style="background:#eef8f1;border:1px solid #9fd0ad"><b>Vừa ghi:</b> ${esc(vua.txt)}<br><button id="nhoan" style="width:auto;margin-top:6px;padding:4px 12px;font-size:13px;background:#fff!important;color:#b03a2e!important;border:1px solid #d9a9a3!important;box-shadow:none!important"><i class="ic" data-i="hoan-tac"></i> Hoàn tác phiếu này</button></div>` : '';
  khung().innerHTML = `<div class="nh-wrap"><div class="nh-l"><div class="nh-a"><h3>Nhập phiếu đề nghị thanh toán</h3>${bn}  <div class="nh-t">${T.map((_, i) => `<button data-m="${i + 1}" class="${i + 1 === t0 ? 'on' : ''}">Tháng ${i + 1}</button>`).join('')}</div>
  <input id="nq" placeholder="Tìm khoản chi (vd: điện, thuốc, văn phòng phẩm)"></div><div id="nl">${dsHtml()}</div></div>
  <div class="nh-p"><div class="nh-dz" id="dz"><i class="ic" data-i="dinh-kem"></i> <b>Thả phiếu / hồ sơ vào đây</b> hoặc bấm để chọn file<br><span style="font-size:12px">Tối đa 25 MB</span><input type="file" id="fi" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.doc,.xlsx,.xls,image/*" style="display:none"></div><div id="fl"></div>
  <div class="nh-bar"><div class="sel" id="nsel">Chọn một khoản chi ở trên</div><input id="ns" inputmode="numeric" autocomplete="off" placeholder="Số tiền nhập tay (nếu không có hồ sơ)"><div id="nsp" style="font-size:20px;font-weight:700;color:var(--pri2);min-height:26px;margin:0 0 6px"></div><input id="ng2" placeholder="Nội dung / số phiếu (không bắt buộc)"><button class="full" id="ng">Cộng vào tháng</button><button class="sec full" id="nv">← Quay lại</button></div></div></div>`;
  const ganDong = () => $$('.nh-r').forEach(e => e.onclick = () => { chon = +e.dataset.k; const r = S.dong.find(x => x.id === chon);
    $('#nsel').innerHTML = 'Đã chọn: <b>' + esc((r.stt || '') + ' ' + r.hang_muc) + '</b>'; veDs(); $('#ns').focus(); });
  const veDs = () => { $('#nl').innerHTML = dsHtml(); ganDong(); };
  ganDong();
  $('#nq').oninput = e => { tk = e.target.value; veDs(); };
  $$('.nh-t button').forEach(b => b.onclick = () => { $$('.nh-t button').forEach(x => x.classList.remove('on')); b.classList.add('on'); veDs(); });
  const dinhSo = () => { const el = $('#ns'), t = NV.chiaNghin(NV.chiSo(el.value)); el.value = t; $('#nsp').textContent = t ? t + ' đồng' : ''; };
  ['input', 'keyup', 'change', 'paste'].forEach(ev => $('#ns').addEventListener(ev, () => setTimeout(dinhSo, 0)));

  const F = []; let fid = 0;
  const hienSo = x => { const el = document.querySelector('[data-so="' + x.id + '"]'); if (el) el.value = x.so ? NV.chiaNghin(x.so) : ''; };
  const trangThai = x => { const el = document.getElementById('fs' + x.id); if (!el) return;
    el.innerHTML = (x.up === 'dang' ? '<span class="mut" style="font-size:12px"><i class="ic" data-i="cho"></i> đang tải hồ sơ lên…</span>' : '') + (x.msg ? `<div class="mut" style="font-size:12px">${esc(x.msg)}</div>` : '')
      + (x.cands && x.cands.length ? '<div class="nh-c"><span class="mut" style="font-size:12px">Gợi ý:</span>' + x.cands.map(c => `<button data-c="${x.id}:${c}">${Number(c).toLocaleString('vi-VN')}</button>`).join('') + '</div>' : '');
    el.querySelectorAll('[data-c]').forEach(bt => bt.onclick = () => { x.so = +bt.dataset.c.split(':')[1]; hienSo(x); }); };
  const xemTruoc = async (x, tep) => { const box = document.getElementById('fp' + x.id); if (!box) return;
    const ten = tep.name, laAnh = /^image\//.test(tep.type) || /\.(jpe?g|png|webp|heic|gif)$/i.test(ten), laPdf = tep.type === 'application/pdf' || /\.pdf$/i.test(ten);
    x.url = URL.createObjectURL(tep);
    if (laAnh) { box.innerHTML = `<img src="${x.url}" style="width:100%;display:block" alt="" loading="lazy" decoding="async">`; return; }
    if (laPdf) { try { const pdf = await moPdf(tep), w = Math.max(300, box.clientWidth - 4); box.innerHTML = '';
        for (let i = 1; i <= Math.min(pdf.numPages, 8); i++) { const pg = await pdf.getPage(i), v0 = pg.getViewport({ scale: 1 }), dpr = Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({ scale: w / v0.width * dpr }), c = document.createElement('canvas');
          c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.style.cssText = 'width:100%;display:block;border-bottom:1px solid #dde7e0'; box.appendChild(c);
          const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: cx, viewport: vp }).promise; }
        if (pdf.numPages > 8) box.insertAdjacentHTML('beforeend', `<div class="mut" style="padding:6px">…còn ${pdf.numPages - 8} trang nữa, <a href="${x.url}" target="_blank" rel="noopener">mở cả file</a></div>`); return; }
      catch (e) { console.warn('xem pdf', e); } }
    box.innerHTML = `<div class="mut" style="padding:14px"><i class="ic" data-i="tai-lieu"></i> ${esc(ten)}<br>Không xem trước được. <a href="${x.url}" target="_blank" rel="noopener" download="${esc(ten)}">Mở file</a>, sau đó nhập số tiền bên dưới.</div>`; };
  const optHm = () => { let g = '', h = '<option value="">Chọn hạng mục</option>'; ds.forEach(r => { const c = NV.cha(r); if (c !== g) { if (g) h += '</optgroup>'; g = c; h += `<optgroup label="${esc(c)}">`; } h += `<option value="${r.id}">${esc((r.stt || '') + ' ' + r.hang_muc)}</option>`; }); return h + (g ? '</optgroup>' : ''); };
  const veAI = x => { const el = document.getElementById('fa' + x.id); if (!el) return;
    const hm = x.muc || chon || '', th = x.thang || thangChon();
    el.innerHTML = (x.ia === 'dang' ? '<div class="mut" style="font-size:13px"><i class="ic" data-i="ai"></i> Đang đọc phiếu để xếp vào hạng mục…</div>' : x.ia === 'ok' ? '<div style="font-size:13px"><b><i class="ic" data-i="ai"></i> Đã đọc phiếu và xếp hạng mục</b>' + (x.tin === 'thap' ? ' <span style="color:#b45309">(cần kiểm tra lại)</span>' : '') + '</div>' : '<div class="mut" style="font-size:13px">Chưa tự xếp được, chọn hạng mục:</div>')
      + (x.tomtat ? `<div class="mut" style="font-size:12px">${esc(x.tomtat)}</div>` : '')
      + `<select data-hm="${x.id}" style="margin:4px 0">${optHm()}</select><select data-th="${x.id}" style="margin:0">${T.map((_, i) => `<option value="${i + 1}">Tháng ${i + 1}</option>`).join('')}</select>`;
    el.querySelector('[data-hm]').value = hm; el.querySelector('[data-th]').value = th;
    el.querySelector('[data-hm]').onchange = e => { x.muc = +e.target.value || null; }; el.querySelector('[data-th]').onchange = e => { x.thang = +e.target.value || null; }; };
  const veThe = (x, tep) => { const d = document.createElement('div'); d.className = 'nh-f'; d.id = 'ft' + x.id;
    d.innerHTML = `<div class="t"><span><i class="ic" data-i="tai-lieu"></i> ${esc(x.name)}</span><a href="#" data-rm="${x.id}" style="color:#c0392b">Bỏ</a></div>
      <div id="fp${x.id}" style="max-height:58vh;overflow:auto;border:1px solid #dde7e0;border-radius:8px;margin:6px 0;background:#fafafa"><div class="mut" style="padding:14px"><i class="ic" data-i="cho"></i> đang mở…</div></div>
      <div class="nh-ai" id="fa${x.id}" style="background:#eef8f1;border:1px solid #bfdcc8;border-radius:10px;padding:8px 10px;margin:4px 0"></div>
      <label style="margin:2px 0">Số tiền</label><input data-so="${x.id}" inputmode="numeric" autocomplete="off" placeholder="Số tiền (đồng)" style="font-size:18px;font-weight:700"><div id="fs${x.id}"></div>`;
    $('#fl').appendChild(d); veAI(x);
    d.querySelector('[data-rm]').onclick = e => { e.preventDefault(); const i = F.indexOf(x); if (i >= 0) F.splice(i, 1); if (x.url) URL.revokeObjectURL(x.url); d.remove(); };
    d.querySelector('[data-so]').oninput = e => { const dg = NV.chiSo(e.target.value); x.so = dg ? +dg : 0; e.target.value = NV.chiaNghin(dg); };
    xemTruoc(x, tep); };
  const themTep = async list => { for (const tep of list) {
    if (tep.size > NV.TEP_MAX) { toast(tep.name + ' quá lớn (tối đa 25 MB)'); continue; }
    const mime = NV.kieuTep(tep.name, tep.type);
    if (!mime) { toast(tep.name + ': chỉ nhận PDF, ảnh, Word hoặc Excel'); continue; }
    const x = { id: ++fid, name: tep.name, up: 'dang', so: 0, cands: [], ia: 'dang', muc: null, thang: null }; F.push(x); veThe(x, tep); trangThai(x);
    (async () => { try {
      const nd = await noiDungDoc(tep, mime);
      if (nd.text_doc || nd.b64_doc) NV.phanLoai(ds, nd).then(pl => {
        x.ia = pl.id ? 'ok' : 'khong'; x.tomtat = pl.tomTat;
        if (pl.id) { x.muc = pl.id; x.tin = pl.tin; if (pl.thang) x.thang = pl.thang; }
        if (pl.so && !x.so) { x.so = pl.so; hienSo(x); }
      }).catch(() => { x.ia = 'khong'; }).then(() => veAI(x));
      else { x.ia = 'khong'; veAI(x); }
      const kq = await NV.guiHoSo({ tep, ten: tep.name, mime, ...nd });
      x.tam = kq.tam; x.cands = kq.cands; if (!x.so && kq.best) { x.so = kq.best; hienSo(x); }
      x.msg = kq.khop ? 'Số gợi ý khớp với số bằng chữ trên phiếu' : ''; x.up = 'ok';
    } catch (e) { x.up = 'loi'; x.msg = 'Chưa tải được hồ sơ lên Drive: ' + (e.message || e) + '. Bỏ tệp này và tải lại.'; }
    trangThai(x); })(); } };
  const dz = $('#dz'), fi = $('#fi');
  dz.onclick = () => fi.click(); fi.onchange = () => { themTep([...fi.files]); fi.value = ''; };
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('on'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('on'); }));
  dz.addEventListener('drop', e => themTep([...e.dataTransfer.files]));
  $('#nv').onclick = () => { document.getElementById('khst')?.remove(); quayLai(); };
  if ($('#nhoan')) $('#nhoan').onclick = async () => {
    if (!confirm('Hoàn tác phiếu: ' + vua.txt + '?\nSố tiền sẽ trừ khỏi ô tháng, hồ sơ chuyển sang thư mục _da_huy trên Drive.')) return;
    const b = ban($('#nhoan')); const loi = await NV.hoanTac(vua); ban(b, false);
    if (loi) return toast(loi);
    vua = null; toast('Đã hoàn tác'); await NV.napLai().catch(() => {}); veNhap();
  };
  const rqs = new Map();
  $('#ng').onclick = async () => {
    const th0 = thangChon(), tay = Number(NV.chiSo($('#ns').value));
    const sai = NV.kiemGhi(F, chon, tay); if (sai) return toast(sai);
    const G = NV.gomPhieu(F, chon, th0, tay, $('#ng2').value);
    if (!confirm(NV.tomTatPhieu(G) + (F.length ? '\n\nLưu ' + F.length + ' hồ sơ vào thư mục tương ứng trên Drive' : '') + '\n\nGhi vào Sheet?')) return;
    const b = ban($('#ng'));
    const { xong, loi, vua: v } = await NV.ghiPhieu(G, rqs);
    ban(b, false);
    if (xong.length) {
      vua = v;
      toast((xong.some(z => z.trung) ? 'Có phiếu đã ghi trước đó, không cộng lại. ' : '') + 'Đã ghi ' + xong.length + ' khoản vào Sheet' + (xong.some(z => z.links && z.links.length) ? ' · đã lưu hồ sơ vào Drive' : ''));
      if (xong.some(z => z.kiem === false)) alert('Đã ghi, nhưng số trong ô tháng khác dự kiến (có thể có người đang sửa trực tiếp trên Sheet). Kiểm tra lại ô này trên Sheet.');
    }
    if (loi) { toast(loi + (xong.length ? ' (đã ghi ' + xong.length + '/' + G.length + ' khoản, bấm Cộng lần nữa để ghi nốt, khoản đã ghi không bị cộng đôi)' : '')); return; }
    await NV.napLai().catch(() => {}); veNhap();
  };
}

// ---- Mục A: khám và điều trị (số đếm chốt cuối tháng, đặt đè) ----
function veMucA() {
  const nay = new Date();
  let th = nay.getMonth() === 0 ? 12 : nay.getMonth(); // mặc định tháng trước, vì báo cáo làm đầu tháng sau
  const ve3 = () => {
    khung().innerHTML = `<button class="sec" id="alui">← Kế hoạch – sử dụng</button>
    <div class="card"><h3>Mục A: Khám và điều trị bệnh</h3>
      <p class="mut">Nhập lại để sửa, số mới thay số cũ.</p>
      <label for="ath">Tháng</label>
      <select id="ath">${T.map((_, i) => `<option value="${i + 1}"${i + 1 === th ? ' selected' : ''}>Tháng ${i + 1}</option>`).join('')}</select>
    </div>
    ${NV.dsMucA().map(r => {
      const b = (r.thang || [])[th - 1], d = (r.thang_dv || [])[th - 1], t = (b == null && d == null) ? null : (b || 0) + (d || 0);
      return `<div class="card"><b>${esc((r.stt || '') + '. ' + r.hang_muc)}</b> <span class="mut">(${esc(r.dvt || '')})</span>
      <div style="display:flex;gap:10px;margin-top:6px">
        <div style="flex:1"><label for="ab${r.id}">BHYT</label><input id="ab${r.id}" type="number" inputmode="numeric" min="0" step="1" value="${b == null ? '' : b}" placeholder="chưa có"></div>
        <div style="flex:1"><label for="ad${r.id}">Dịch vụ</label><input id="ad${r.id}" type="number" inputmode="numeric" min="0" step="1" value="${d == null ? '' : d}" placeholder="chưa có"></div>
      </div>
      <div class="mut" style="margin-top:4px">Tháng ${th}: <b>${t == null ? 'chưa có' : n(t)}</b> · cả năm tới nay ${n(NV.tongNam(r))} / KH ${n(r.kh_nam)}</div></div>`; }).join('')}
    <button class="full" id="alu"><i class="ic" data-i="luu"></i> Lưu vào Sheet</button>
    <div class="mut" id="aloi" role="alert" style="margin-top:6px"></div>`;
    $('#alui').onclick = quayLai;
    $('#ath').onchange = e => { th = +e.target.value; ve3(); };
    $('#alu').onclick = async e => {
      const a = ban(e.target); $('#aloi').textContent = '';
      const gui = NV.dsMucA().map(r => ({ r, bhyt: $('#ab' + r.id).value.trim(), dv: $('#ad' + r.id).value.trim() })).filter(x => x.bhyt !== '' || x.dv !== '');
      if (!gui.length) { ban(a, false); $('#aloi').textContent = 'Chưa nhập số liệu. Nhập ít nhất một ô rồi bấm Lưu.'; return; }
      const loi = await NV.luuMucA(gui, th);
      ban(a, false); ve3();
      if (loi.length) $('#aloi').textContent = loi.join(' · ');
      else toast('Đã ghi mục A tháng ' + th + ' vào Sheet');
    };
  };
  ve3();
}

window.KH = { ve };

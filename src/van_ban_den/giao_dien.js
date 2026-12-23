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
async function ve() {
  const l = A().luot(); khung().innerHTML = 'Đang tải…';
  try {
    if (!C.the) { const r0 = await NV.ds('so', '', 1); if (!conMoi(l)) return; C.the = NV.theMacDinh(r0.quyen, r0.dem); }
    C.r = await NV.ds(C.the, C.tim, C.trang);
    if (!conMoi(l)) return;
    veMan();
  } catch (e) { if (conMoi(l)) khung().innerHTML = baoLoi(e); }
}
function veMan() {
  const r = C.r, the = NV.dsThe(r.quyen, r.dem), tt = NV.soTrang(r.tong), g = NV.ganNhat(r.lay_gan_nhat);
  khung().innerHTML = `<div class="card vbd-dau">
    <h3 style="margin:0">Văn bản đến</h3>
    ${g ? `<div class="mut" style="margin-top:4px">${g.loi ? `<span style="color:#b91c1c">${ic('canh-bao')} Lấy văn bản iOffice lỗi lúc ${gioVN(g.luc)}</span>` : `Lấy từ iOffice tập đoàn lúc ${gioVN(g.luc)}`}</div>` : ''}
    <div class="chon2 vbd-the" role="tablist" aria-label="Văn bản đến" style="grid-template-columns:repeat(${the.length > 3 ? 2 : the.length},1fr);margin-top:8px">${the.map(t =>
      `<button role="tab" aria-selected="${t.ma === C.the}" class="${t.ma === C.the ? 'on' : ''}" data-the="${t.ma}">${t.ten}${t.so ? ` (${t.so})` : ''}</button>`).join('')}</div>
    <div class="row" style="gap:6px;margin-top:8px"><input id="vbdtim" type="search" placeholder="Tìm văn bản" value="${esc(C.tim)}" style="flex:1" aria-label="Tìm văn bản"><button class="sec" id="vbdtk">${ic('tim', 'Tìm')}</button></div></div>
  <div id="vbdds">${r.ds.map(dong).join('') || '<div class="card"><p class="mut">Không có văn bản.</p></div>'}</div>
  ${tt > 1 ? `<div class="row" style="justify-content:center;gap:10px;margin:10px 0"><button class="sec" id="vbdtr"${C.trang <= 1 ? ' disabled' : ''} aria-label="Trang trước">‹</button><span>Trang ${C.trang}/${tt}</span><button class="sec" id="vbdsa"${C.trang >= tt ? ' disabled' : ''} aria-label="Trang sau">›</button></div>` : ''}`;
  $$('[data-the]').forEach(b => b.onclick = () => { C.the = b.dataset.the; C.trang = 1; ve(); });
  const tim = () => { C.tim = $('#vbdtim').value; C.trang = 1; ve(); };
  $('#vbdtk').onclick = tim;
  $('#vbdtim').onkeydown = e => { if (e.key === 'Enter') tim(); };
  if ($('#vbdtr')) $('#vbdtr').onclick = () => { C.trang--; ve(); };
  if ($('#vbdsa')) $('#vbdsa').onclick = () => { C.trang++; ve(); };
  $$('[data-vbd]').forEach(x => x.onclick = () => chiTiet(x.dataset.vbd));
}
const dong = v => `<div class="card vbd-dong${v.da_mo === false ? ' chua-doc' : ''}" data-vbd="${v.id}" role="button" tabindex="0">
  <div class="row" style="justify-content:space-between;gap:8px"><b>${esc(NV.kyHieu(v) || 'Văn bản')}</b><span class="mut">${NV.ngayVN(v.ngay_ban_hanh)}</span></div>
  <div>${esc(v.trich_yeu)}</div>
  <div class="mut" style="margin-top:4px">${[v.don_vi_soan_thao && esc(v.don_vi_soan_thao), v.so_den && 'Số đến ' + NV.soDen(v), v.so_tep ? v.so_tep + ' tệp' : ''].filter(Boolean).join(' · ')}
    ${tagKhan(v.do_khan)} ${C.the === 'so' || C.the === 'xem_biet' ? tagTT(v.trang_thai) : ''}</div></div>`;

// ---------- Chi tiết ----------
const chiTiet = id => moMan(() => veChiTiet(id));
async function veChiTiet(id) {
  const l = A().luot();
  let d;
  try { d = await NV.mo(id); } catch (e) { if (conMoi(l)) { khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button>' + baoLoi(e); $('#lui').onclick = A().quayLai; } return; }
  if (!conMoi(l) || !khung()) return;
  const v = d.vb, o = (n, gt) => gt ? `<tr><td class="mut">${n}</td><td>${gt}</td></tr>` : '';
  khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><div class="mut">${esc(NV.kyHieu(v))}</div><h3>${esc(v.trich_yeu)}</h3>${tagTT(v.trang_thai)} ${tagKhan(v.do_khan)}
    <table class="vbd-tt" style="margin-top:8px">${o('Ngày ban hành', NV.ngayVN(v.ngay_ban_hanh))}${o('Đơn vị soạn thảo', esc(v.don_vi_soan_thao || ''))}${o('Đơn vị ban hành', esc(v.don_vi_ban_hanh || ''))}
      ${o('Người ký', esc(v.nguoi_ky || ''))}${o('Nơi nhận', v.noi_nhan ? `<span style="white-space:pre-line">${esc(v.noi_nhan)}</span>` : '')}${o('Số đến', NV.soDen(v))}${o('Ngày đến', NV.ngayVN(v.ngay_den))}${o('Hạn xử lý', NV.ngayVN(v.han_xu_ly))}</table></div>
  <div class="card"><label>Tệp đính kèm</label>${d.tep.map(t => `<div class="tlm">${t.file_path
      ? `<a href="#" data-tai="${esc(t.file_path)}" data-xt="${esc(NV.tenTep(t))}">${A().tep.bieuTuong(NV.tenTep(t))} ${esc(NV.tenTep(t))}</a>${NV.coTheXem(t) ? ` · <a href="#" data-xp="${esc(t.file_path)}" data-xt="${esc(NV.tenTep(t))}">${ic('xem', 'Xem')}</a>` : ''}`
      : `<span class="mut">${esc(t.file_ten)} · đang tải từ iOffice</span>`}</div>`).join('') || '<p class="mut">Không có tệp.</p>'}</div>
  ${d.khoa.length ? `<div class="card"><label>Khoa/phòng thực hiện</label>${d.khoa.map(k => `<div class="tlm"><b>${esc(k.ten)}</b> · ${NV.VAI[k.vai]}${k.viec_id ? ` · ${A().tag(k.trang_thai)} <a href="#" data-viec="${k.viec_id}">${ic('xem', 'Xem việc')}</a>` : ''}</div>`).join('')}</div>` : ''}
  ${d.xu_ly.length ? `<div class="card"><label>Quá trình xử lý</label><div class="timeline">${d.xu_ly.map(x => `<div class="it"><b>${esc(x.nguoi_gui)}</b> <span class="mut">${gioVN(x.nhan_luc)}</span> · ${NV.THAO_TAC[x.thao_tac] || x.thao_tac}
      ${x.nguoi_nhan ? ` → <b>${esc(x.nguoi_nhan)}</b> (${NV.VAI[x.vai] || ''})${x.xong_luc && x.vai === 'xu_ly_chinh' ? ' · đã xử lý' : x.mo_luc ? ' · đã xem ' + gioVN(x.mo_luc) : ' · chưa xem'}` : ''}
      ${x.y_kien ? `<div>${esc(x.y_kien)}</div>` : ''}</div>`).join('')}</div></div>` : ''}
  <div id="vbdf"></div>`;
  $('#lui').onclick = A().quayLai;
  $$('[data-viec]').forEach(a => a.onclick = e => { e.preventDefault(); A().chiTiet(a.dataset.viec); });
  $$('[data-xp]').forEach(a => a.onclick = async e => { e.preventDefault(); const u = await NV.linkXem(a.dataset.xp).catch(() => null); if (!u) return toast('Không mở được tệp'); A().xemTep(null, a.dataset.xt, null, u); });
  $$('[data-tai]').forEach(a => a.onclick = async e => { e.preventDefault(); if (a.getAttribute('aria-busy')) return; a.setAttribute('aria-busy', 'true');
    const u = await NV.linkTai(a.dataset.tai, a.dataset.xt).catch(() => null); a.removeAttribute('aria-busy'); if (!u) return toast('Không tải được tệp'); location.href = u; });
  if (d.trinh_duoc) formTrinh(d);
  else if (d.phe_duoc) formPhe(d);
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

window.VANBANDEN = { ve, chiTiet, veChiTiet };

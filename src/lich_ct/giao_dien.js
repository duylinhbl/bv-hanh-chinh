// LỚP GIAO DIỆN — Lịch công tác. Chỉ vẽ và bắt thao tác; mọi luật và dữ liệu đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast, hop, khung, baoLoi, moMan, quayLai } from '../chung/khung.js';
import { TH_NGAN as TH, iso, pd, dm, monday, homNay } from '../chung/ngay.js';

let view = { y: 0, m: 0 }, chon = homNay(), S = null;
const datChon = d => { chon = d; const n = pd(d); view = { y: n.getFullYear(), m: n.getMonth() }; };

async function ve() {
  datChon(chon);
  khung().innerHTML = 'Đang tải…';
  try { await dung(); } catch (e) { khung().innerHTML = baoLoi(e); }
}

async function dung() {
  const s = S = await NV.moThang(view.y, view.m), hom = homNay();
  let grid = '';
  for (const d of luoi(s.tu, s.den)) {
    const x = pd(d), ngoai = x.getMonth() !== view.m, t = monday(chon) === monday(d);
    grid += `<button data-d="${d}" style="padding:8px 0;border-radius:8px;background:${d === chon ? 'var(--pri)' : t ? 'var(--line)' : 'transparent'};color:${d === chon ? '#fff' : ngoai ? 'var(--mut)' : 'var(--tx)'};${d === hom ? 'font-weight:800;outline:1px solid var(--pri)' : 'font-weight:500'}">${x.getDate()}<div style="height:6px;font-size:8px;line-height:6px">${s.co[d] ? '●'.repeat(Math.min(s.co[d], 3)) : ''}</div></button>`;
  }
  const tuan = NV.tuanCua(chon);
  const the = e => {
    const ps = s.tp[e.id] || [], toiCo = ps.includes(s.toiId);
    return `<div class="card" data-ex="${e.id}" style="cursor:pointer;${toiCo ? 'border-color:var(--pri);border-width:2px;' : ''}${e.huy ? 'opacity:.55;' : ''}">
    <div style="${e.huy ? 'text-decoration:line-through' : ''}"><b>${NV.gioTxt(e)}</b> · ${esc(NV.ngan(e.noi_dung, 60))} ${e.huy ? '<span class="tag red">Đã hủy</span>' : toiCo ? '<span class="tag grn">Có tham dự</span>' : ''}${e.toan_vien ? '<span class="tag">Toàn viện</span>' : ''}</div>
    <div class="ct" id="ct-${e.id}" style="display:none;margin-top:8px;border-top:1px solid var(--line);padding-top:8px">
      <div style="white-space:pre-wrap">${esc(e.noi_dung)}</div>${e.dia_diem ? `<div class="mut" style="white-space:pre-wrap"><i class="ic" data-i="vi-tri"></i> ${esc(e.dia_diem)}</div>` : ''}
      <div class="mut"><i class="ic" data-i="nguoi"></i> ${ps.length ? ps.map(i => esc(NV.tenNguoi(i))).join(', ') : 'Chưa có thành phần'}</div>
      ${NV.duocSuaXoa(e, { id: s.toiId, laQT: s.laQT }) ? `<div class="row" style="margin-top:6px">${!e.huy ? `<button class="sec" data-sua="${e.id}"><i class="ic" data-i="soan"></i> Sửa</button>` : ''}<button class="sec dng" data-xoa="${e.id}" style="margin-left:6px"><i class="ic" data-i="xoa"></i> Xóa</button></div>` : ''}</div></div>`;
  };
  khung().innerHTML = `<div class="ctwrap"><div class="ctl"><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><button class="sec" id="pv">‹</button><b>Tháng ${view.m + 1}/${view.y}</b><button class="sec" id="nx">›</button></div>
   <div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:2px"><div class="mut">T2</div><div class="mut">T3</div><div class="mut">T4</div><div class="mut">T5</div><div class="mut">T6</div><div class="mut">T7</div><div class="mut">CN</div>${grid}</div></div><div id="ctdet" class="card ctdet"></div></div>
   <div class="ctr"><div class="row" style="justify-content:space-between;margin:4px 0 8px"><b>Tuần ${dm(tuan[0])} – ${dm(tuan[6])}</b>${s.quyen ? '<button id="them"><i class="ic" data-i="them"></i> Thêm lịch</button>' : ''}</div>
   ${tuan.map(d => { const l = s.ev.filter(e => e.ngay === d); return `<div class="dayh${d === hom ? ' hom' : ''}${d === chon ? ' chon' : ''}">${TH[pd(d).getDay()]} ${dm(d)}${d === hom ? ' · Hôm nay' : ''}</div>${l.map(the).join('') || '<div class="mut" style="margin-bottom:6px">Chưa có lịch</div>'}`; }).join('')}</div></div>`;
  $$('[data-d]').forEach(b => b.onclick = () => { datChon(b.dataset.d); veLai(); });
  $('#pv').onclick = () => { view.m--; if (view.m < 0) { view.m = 11; view.y--; } chon = iso(new Date(view.y, view.m, 1)); veLai(); };
  $('#nx').onclick = () => { view.m++; if (view.m > 11) { view.m = 0; view.y++; } chon = iso(new Date(view.y, view.m, 1)); veLai(); };
  if ($('#them')) $('#them').onclick = () => moMan(() => form(null));   // v224: form là một bước lịch sử
  const wide = () => window.matchMedia('(min-width:900px)').matches;
  const bindAct = root => {
    root.querySelectorAll('[data-xoa]').forEach(b => b.onclick = () => xoa(b.dataset.xoa));
    root.querySelectorAll('[data-sua]').forEach(b => b.onclick = () => moMan(() => form(s.emap[b.dataset.sua])));
  };
  const showDet = id => {
    const e = s.emap[id]; if (!e) return; const x = document.getElementById('ct-' + id);
    $$('[data-ex]').forEach(d => d.classList.toggle('sel', d.dataset.ex === id));
    $('#ctdet').innerHTML = `<div class="mut" style="font-weight:700;letter-spacing:.3px">CHI TIẾT LỊCH</div><div style="margin:6px 0"><b><i class="ic" data-i="lich"></i> ${pd(e.ngay).getDate()}/${pd(e.ngay).getMonth() + 1} · ${NV.gioTxt(e)}</b></div>${x.innerHTML}`;
    $('#ctdet').style.display = 'block'; bindAct($('#ctdet'));
  };
  $$('[data-ex]').forEach(d => d.onclick = ev => {
    if (ev.target.closest('button')) return;
    if (wide()) { showDet(d.dataset.ex); return; }
    const x = document.getElementById('ct-' + d.dataset.ex); x.style.display = x.style.display === 'none' ? 'block' : 'none';
  });
  if (wide()) { const f1 = document.querySelector('[data-ex]'); if (f1) showDet(f1.dataset.ex); else $('#ctdet').style.display = 'none'; }
  bindAct(document);
}
const veLai = () => dung().catch(e => { khung().innerHTML = baoLoi(e); });
function luoi(tu, den) { const r = []; for (let d = tu; d <= den;) { r.push(d); const x = pd(d); x.setDate(x.getDate() + 1); d = iso(x); } return r; }

async function xoa(id) {
  if (!confirm('Xóa vĩnh viễn lịch này?')) return;
  try { await NV.xoa(id); } catch (e) { return toast(e.message.startsWith('Không xóa') ? e.message : 'Lỗi: ' + e.message); }
  toast('Đã xóa'); ve();
}

async function form(e) {
  khung().innerHTML = 'Đang tải…';
  let F; try { F = await NV.moForm(); } catch (er) { khung().innerHTML = baoLoi(er); return; }
  const { ks, PL, LD, khoa } = F;
  let amb = [], thieu = [], ghi = '';
  const sua = !!e; let sel = new Set(e ? e.tp : []), kh = new Set(e && e.khoa ? e.khoa : []);
  const ui = () => {
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px">
    ${sua ? '' : `<label>Nhập nhanh (tự tách ngày, giờ, địa điểm, thành phần)</label><textarea id="dan" placeholder="Ví dụ: Họp giao ban 8h-9h ngày 12/11 tại phòng họp. Thành phần: BS Quốc, DS Thành, KHTH"></textarea><button class="sec" id="pt" style="margin-top:6px"><i class="ic" data-i="ai"></i> Phân tích</button>${ghi ? `<div class="mut" style="margin-top:6px">${esc(ghi)}</div>` : ''}
    ${amb.map((a, i) => `<div class="card" style="margin:8px 0"><div class="mut">Có nhiều người tên "${esc(a.tok)}", chọn đúng người:</div>${a.ids.map(id => { const p = PL.find(x => x.id === id); return `<button class="sec" data-pick="${i}|${id}" style="margin:4px 4px 0 0">${esc(p.ho_ten)} · ${esc(NV.khoaNgan(p.khoa))}${p.nam_sinh ? ' · ' + p.nam_sinh : ''}</button>`; }).join('')}</div>`).join('')}
    ${thieu.length ? `<div class="banner">Không tìm thấy: ${thieu.map(esc).join(', ')}. Chọn thêm ở mục Thành phần tham dự.</div>` : ''}`}
    <label>Ngày</label><input id="ng" type="date" value="${e ? e.ngay : chon}">
    <label>Giờ</label><input id="gio" placeholder="8h-9h" value="${e && (e.gio_bd || e.gio_kt) ? NV.gioTxt(e).replace('đến ', '-') : ''}">
    <label>Nội dung</label><textarea id="nd2">${e ? esc(e.noi_dung || '') : ''}</textarea><label>Địa điểm</label><input id="dd" value="${e ? esc(e.dia_diem || '') : ''}">
    <label>Thành phần tham dự</label>
    <label class="o-tick o-tv"><input id="rt" type="checkbox" ${e && e.toan_vien ? 'checked' : ''}> Toàn viện</label>
    <div class="mut" id="rtgc"${e && e.toan_vien ? '' : ' hidden'}>Mọi tài khoản xem được lịch này.</div>
    <div id="kwrap"${e && e.toan_vien ? ' hidden' : ''}><div class="mut" style="margin-top:8px">Khoa/phòng (thông báo đến lãnh đạo khoa/phòng theo chức danh):</div>
    <div class="ds-tick">${ks.map(k => `<label class="o-tick"><input type="checkbox" data-k="${k.id}" ${kh.has(k.id) ? 'checked' : ''}> ${esc(k.ten)}</label>`).join('')}</div>
    <div class="mut" id="kln">${esc(NV.nguoiNhanKhoa(LD, ks, kh))}</div></div>
    <div class="mut" style="margin-top:8px">Từng người:</div><div id="chips" style="margin:4px 0">${[...sel].map(i => `<span class="tag" data-x="${i}" style="margin:2px;padding:4px 10px">${esc(NV.tenNguoi(i))} ✕</span>`).join('') || '<span class="mut">Chưa chọn</span>'}</div>
    <input id="tim" placeholder="Gõ tên để thêm…"><div id="kq"></div>
    <button class="full" id="luu">${sua ? '<i class="ic" data-i="luu"></i> Lưu và nhắn người liên quan' : '<i class="ic" data-i="luu"></i> Tạo lịch và nhắn thành phần'}</button>${sua ? '<button class="full dng" id="huy"><i class="ic" data-i="loi"></i> Hủy lịch này</button>' : ''}<p class="mut" id="loi"></p></div>`;
    $('#lui').onclick = quayLai;
    if ($('#pt')) $('#pt').onclick = () => {
      const txt = $('#dan').value; if (!txt.trim()) return; keep();
      const r = NV.apDanNhanh(txt, e, sel, kh, PL, khoa, homNay());
      e = r.e; sel = r.sel; kh = r.kh; amb = r.amb; thieu = r.thieu; ghi = r.ghi;
      ui();
    };
    $$('[data-pick]').forEach(b => b.onclick = () => { const [i, id] = b.dataset.pick.split('|'); keep(); sel.add(id); amb.splice(+i, 1); ui(); });
    $$('[data-k]').forEach(c => c.onchange = () => { kh = NV.datKhoa(kh, c.dataset.k, c.checked); $('#kln').textContent = NV.nguoiNhanKhoa(LD, ks, kh); });
    $('#rt').onchange = () => { $('#kwrap').hidden = $('#rt').checked; $('#rtgc').hidden = !$('#rt').checked; };
    $$('[data-x]').forEach(c => c.onclick = () => { sel.delete(c.dataset.x); keep(); ui(); });
    $('#tim').oninput = () => {
      $('#kq').innerHTML = NV.timTrongDanhBa($('#tim').value, sel).map(p => `<div class="card" data-a="${p.id}" style="padding:8px 12px;margin:4px 0">${esc(p.ho_ten)} <span class="mut">${esc(p.chuc_vu || '')}</span></div>`).join('');
      $$('[data-a]').forEach(c => c.onclick = () => { sel.add(c.dataset.a); keep(); ui(); });
    };
    const gui = async huy => {
      keep(); $('#loi').textContent = '';
      // Đọc hết ô nhập TRƯỚC await và khoá nút trong lúc lưu (loi_app #33, v208): mạng chậm mà
      // bấm 2 lần là tạo 2 lịch + nhắn thành phần 2 lần; rời màn giữa chừng thì $('#ng') là null.
      const nut = [$('#luu'), $('#huy')].filter(Boolean); if (nut.some(b => b.disabled)) return; nut.forEach(b => b.disabled = true);
      const ngay = $('#ng').value, v = { ngay, gio: $('#gio').value, noi_dung: $('#nd2').value, dia_diem: $('#dd').value, toan_vien: $('#rt').checked };
      const loi = huy ? null : NV.kiemLich(v);
      if (loi) { nut.forEach(b => b.disabled = false); $('#loi').textContent = loi; return; }
      if (!sua && !huy && NV.ngayDaQua(ngay, homNay())
          && !await hop(`Ngày ${dm(ngay)} đã qua`, ['Vẫn lưu lịch cho ngày này?'], [['Quay lại', 'sec', false], ['Vẫn lưu', '', true]])) { nut.forEach(b => b.disabled = false); return; }
      try { await NV.luu(v, sua ? e.id : null, sel, kh, huy); }
      catch (er) { nut.forEach(b => b.disabled = false); if ($('#loi')) $('#loi').textContent = er.message; else toast('Chưa lưu được: ' + er.message); return; }
      chon = ngay; toast(huy ? 'Đã hủy lịch và gửi thông báo đến thành phần' : 'Đã lưu và gửi thông báo đến thành phần'); quayLai();
    };
    $('#luu').onclick = () => gui(false);
    if ($('#huy')) $('#huy').onclick = () => { if (confirm('Hủy lịch và thông báo đến thành phần tham dự?')) gui(true); };
  };
  // Giữ chữ đang gõ khi vẽ lại form (thêm/bớt người, dán nhanh).
  const keep = () => {
    const v = id => $(id) ? $(id).value : '', g = NV.gioParse(v('#gio'));
    e = { ...(e || { id: null, tp: [], khoa: [] }), ngay: v('#ng') || (e && e.ngay) || chon, gio_bd: g.bd, gio_kt: g.kt, noi_dung: v('#nd2'), dia_diem: v('#dd'), toan_vien: $('#rt') ? $('#rt').checked : !!(e && e.toan_vien) };
    e.tp = [...sel]; e.khoa = [...kh];
  };
  ui();
}

window.LICHCT = { ve };

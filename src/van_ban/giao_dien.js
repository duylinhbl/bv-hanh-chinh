// Lớp giao diện màn Soạn văn bản: chỉ vẽ và gắn nút. Hỏi/ghi máy chủ qua nghiep_vu.js → du_lieu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast } from '../chung/khung.js';
import { app } from '../chung/ung_dung.js';

const moMan = f => { const a = app(); return a && a.moMan ? a.moMan(f) : f(); };
const ban = (nut, b) => { const f = app().ban; if (f && nut) f(nut, b); };
const the = h => `<div class="card">${h}</div>`;
const loi = e => '<p class="mut">Lỗi: ' + esc((e && e.message) || e) + '</p>';
const ngayGon = s => { const d = new Date(s); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };

// Dữ liệu màn, nạp một lần mỗi lần mở tab.
let C = null;

// ================================================================ danh sách bản nháp
async function ve() {
  const n = $('#nd');
  n.innerHTML = '<p class="mut">Đang tải…</p>';
  let nhap = [];
  try { C = await NV.moMan(); nhap = await NV.dsNhap(); } catch (e) { return n.innerHTML = loi(e); }
  if (!$('#nd')) return;
  if (!C.duocSoan) return n.innerHTML = the('<h3>Soạn văn bản</h3><p class="mut">Chức năng này mở cho phòng Tổ chức Hành chính, phòng Kế hoạch Tổng hợp và Ban Giám đốc. Cần dùng thì báo quản trị cấp quyền.</p>');

  n.innerHTML = the(`<h3>Soạn văn bản</h3>
    <button class="full" id="vbmoi">Soạn văn bản mới</button>`)
    + (C.canCu.length ? '' : the(`<b>Danh mục căn cứ còn trống</b>
      <p class="mut">Chưa nạp căn cứ pháp lý nào. Vẫn soạn được, nhưng phải tự nhập căn cứ vào mục nội dung.</p>`))
    + the(`<b>Bản nháp gần đây</b>`
      + (nhap.length ? `<div class="ds">${nhap.map(x => {
          const m = C.mau.find(y => y.ma === x.mau_ma);
          return `<div class="vr" data-np="${x.id}"><i></i><div class="n">
            <h3>${esc(x.ve_viec || '(chưa ghi Về việc)')}</h3>
            <div class="mut">${esc(m ? m.ten : x.mau_ma || '')} · ${ngayGon(x.sua_luc || x.tao_luc)}${x.ten_file ? ' · đã dựng Word' : ''}</div>
          </div></div>`; }).join('')}</div>`
        : '<p class="mut">Chưa có bản nháp nào.</p>'));

  $('#vbmoi').onclick = () => moMan(() => veForm(null));
  [...$$('[data-np]')].forEach(d => d.onclick = () => {
    const x = nhap.find(y => String(y.id) === d.dataset.np);
    if (x) moMan(() => veForm(x));
  });
}

// ================================================================ màn soạn
// viec (2.9.0): {id, tieu_de} khi soạn từ chi tiết công việc; văn bản lưu gắn với việc đó.
function veForm(nhap, viec = null) {
  const n = $('#nd');
  const S = {
    nhapId: nhap ? nhap.id : null,
    viecId: (nhap && nhap.viec_id) || (viec && viec.id) || null,
    mauMa: nhap ? nhap.mau_ma : '',
    veViec: nhap ? nhap.ve_viec : (viec ? viec.tieu_de || '' : ''),
    oNhap: nhap ? { ...(nhap.o_nhap || {}) } : {},
    ids: nhap ? (nhap.can_cu_ids || []).map(Number) : [],
    tim: '',
    timMau: '',
    nhom: '',
    moCanCu: false,
    kq: null,
  };
  const mau = () => C.mau.find(m => m.ma === S.mauMa) || null;
  const daChon = () => NV.canCuDaChon(C.canCu, S.ids);
  const donViSoan = () => (C.khoaToi || '').trim() || 'Phòng Tổ chức Hành chính';

  // Gom giá trị đang gõ trước mọi await hay vẽ lại.
  const thu = () => {
    if ($('#vbvv')) S.veViec = $('#vbvv').value;
    [...$$('[data-o]')].forEach(e => { S.oNhap[e.dataset.o] = e.value; });
  };

  // 2.15.0: danh sách căn cứ hiện khi đã gõ ô tìm hoặc bấm xem toàn bộ.
  const veCanCu = () => {
    if (!S.moCanCu && !S.tim.trim()) return '';
    const ds = NV.locCanCu(NV.canCuChonDuoc(C.canCu, S.ids), S.tim);
    const chon = new Set(S.ids);
    return `<div class="vbcc">${ds.length ? ds.slice(0, 80).map(cc => `
      <label class="vlb"><input type="checkbox" class="vck" data-cc="${cc.id}" ${chon.has(Number(cc.id)) ? 'checked' : ''}>
        <span><b>${esc(cc.so_hieu || cc.trich_yeu)}</b>${cc.so_hieu ? ' — ' + esc(cc.trich_yeu) : ''}
        <br><span class="mut">${esc(cc.loai)}${cc.co_quan ? ' · ' + esc(cc.co_quan) : ''}${cc.trang_thai !== 'Còn hiệu lực' ? ' · ' + esc(cc.trang_thai) : ''}${cc.da_tra ? '' : ' · chưa tra lại'}</span></span></label>`).join('')
      : '<p class="mut">Không có căn cứ nào khớp.</p>'}
      ${ds.length > 80 ? `<p class="mut">Hiện 80/${ds.length} căn cứ</p>` : ''}</div>`;
  };

  const veMan = () => {
    const m = mau(), ds = daChon(), nhac = NV.nhacCanCu(ds);
    n.innerHTML = `<button class="sec" id="vblui" style="margin-bottom:10px">← ${S.viecId ? 'Công việc' : 'Soạn văn bản'}</button>`
    + (viec ? the(`<b>Văn bản cho công việc</b><p class="mut">${esc(viec.tieu_de || '')}. Người xem được công việc này xem và tải được văn bản.</p>`) : '')
    + the(`<b>1. Loại văn bản</b>
      <input id="vbtimmau" placeholder="Tìm loại văn bản" value="${esc(S.timMau)}">
      ${C.mau.map(x => `<label class="vlb" data-mau="${esc(x.ma)}"${NV.locMau([x], S.timMau).length || x.ma === S.mauMa ? '' : ' style="display:none"'}><input type="radio" name="vbmau" class="vck" value="${esc(x.ma)}" ${x.ma === S.mauMa ? 'checked' : ''}>
        <span><b>${esc(x.ten)}</b><br><span class="mut">${esc(x.mo_ta || '')}</span></span></label>`).join('')}`)
    + the(`<b>2. Về việc</b>
      <input id="vbvv" placeholder="Ví dụ: Sửa chữa máy X-quang tại Khoa Chẩn đoán hình ảnh" value="${esc(S.veViec || '')}">
      ${C.nhom.length ? `<select id="vbnv"><option value="">Hoặc chọn nội dung có sẵn trong danh mục…</option>
        ${C.nhom.map(g => `<optgroup label="${esc(g.nhom)}">${g.ds.map(v => `<option value="${v.id}">${esc(v.noi_dung)}</option>`).join('')}</optgroup>`).join('')}</select>` : ''}`)
    + the(`<b>3. Căn cứ pháp lý</b> <span class="mut">(${ds.length} đã chọn)</span>
      ${ds.length ? `<div class="vbdong">${ds.map(cc => `<div class="tlm"><span class="mut">${esc(cc.dong)};</span></div>`).join('')}</div>` : '<p class="mut">Chưa chọn căn cứ nào.</p>'}
      ${nhac.length ? `<p class="mut">${nhac.map(x => esc(x)).join(' ')}</p>` : ''}
      ${S.nhom && NV.goiYCanCu(C.doiChieu, C.canCu, S.nhom).length ? '<button class="sec" id="vbgy">Lấy căn cứ gợi ý của nhóm này</button>' : ''}
      <input id="vbtim" placeholder="Tìm theo số hiệu, trích yếu" value="${esc(S.tim)}">
      <button class="sec full" id="vbmocc">${S.moCanCu ? 'Thu gọn danh mục' : 'Xem toàn bộ danh mục'}</button>
      <div id="vbccds">${veCanCu()}</div>`)
    + (m ? the(`<b>4. Nội dung</b>
      ${(m.o_nhap || []).map(o => o.kieu === 'area'
        ? `<label class="mut" style="display:block;margin-top:8px">${esc(o.nhan)}</label><textarea data-o="${esc(o.ma)}" rows="4" placeholder="${esc(o.goi_y || '')}">${esc(S.oNhap[o.ma] || '')}</textarea>`
        : `<label class="mut" style="display:block;margin-top:8px">${esc(o.nhan)}</label><input data-o="${esc(o.ma)}" placeholder="${esc(o.goi_y || '')}" value="${esc(S.oNhap[o.ma] || '')}">`).join('')}
`)
      : the('<b>4. Nội dung</b><p class="mut">Chọn loại văn bản ở mục 1 trước.</p>'))
    + the(`<b>5. Dựng văn bản</b>
      <button class="sec full" id="vbxem">Xem trước thân văn bản</button>
      <button class="full" id="vbdung">Dựng file Word</button>
      <p class="mut" id="vbtt"></p><div id="vbkq"></div>`);

    $('#vblui').onclick = () => { const a = app(); a && a.quayLai ? a.quayLai() : ve(); };
    [...$$('input[name=vbmau]')].forEach(r => r.onchange = () => { thu(); S.mauMa = r.value; S.kq = null; veMan(); });
    $('#vbvv').oninput = () => { S.veViec = $('#vbvv').value; };
    if ($('#vbnv')) $('#vbnv').onchange = () => {
      const v = C.nhiemVu.find(x => String(x.id) === $('#vbnv').value);
      if (!v) return;
      thu(); S.veViec = v.noi_dung; S.nhom = v.nhom;
      if (!S.mauMa && v.loai_vb) {
        const t = v.loai_vb.split(';')[0].trim().toLowerCase();
        const k = C.mau.find(x => (x.ten || '').toLowerCase().includes(t));
        if (k) S.mauMa = k.ma;
      }
      veMan();
    };
    $('#vbmocc').onclick = () => { thu(); S.moCanCu = !S.moCanCu; veMan(); };
    if ($('#vbgy')) $('#vbgy').onclick = () => {
      thu();
      const them = NV.goiYCanCu(C.doiChieu, C.canCu, S.nhom);
      S.ids = [...new Set([...S.ids, ...them])];
      veMan();
    };
    // Lọc tại chỗ, không vẽ lại cả màn để ô đang gõ giữ con trỏ.
    $('#vbtim').oninput = () => {
      S.tim = $('#vbtim').value;
      $('#vbccds').innerHTML = veCanCu();
      gangCanCu();
    };
    $('#vbtimmau').oninput = () => {
      S.timMau = $('#vbtimmau').value;
      const hien = new Set(NV.locMau(C.mau, S.timMau).map(x => x.ma));
      [...$$('[data-mau]')].forEach(l => { l.style.display = hien.has(l.dataset.mau) || l.dataset.mau === S.mauMa ? '' : 'none'; });
    };
    gangCanCu();
    $('#vbxem').onclick = () => {
      thu();
      const m2 = mau();
      if (!m2) return toast('Chọn loại văn bản ở mục 1');
      const than = NV.dungThan(m2, S.veViec, S.oNhap, daChon(), donViSoan());
      // hop() nhận MẢNG dòng, không nhận chuỗi HTML (lỗi 2.7.0 khi dựng: (dong||[]).map is not a function).
      const dong = (than || '(chưa có nội dung)').split('\n').filter(x => x.trim());
      app().hop('Thân văn bản sẽ đưa vào khung Word', dong, [['Đóng', 'sec', true]]);
    };
    $('#vbdung').onclick = dung;
    if (S.kq) veKQ();
  };

  // Gắn lại ô tích căn cứ sau mỗi lần vẽ danh mục ($$ trả NodeList, phải trải ra mảng trước khi dùng map/forEach chuỗi).
  function gangCanCu() {
    [...$$('[data-cc]')].forEach(c => c.onchange = () => {
      const id = Number(c.dataset.cc);
      S.ids = c.checked ? [...new Set([...S.ids, id])] : S.ids.filter(x => x !== id);
      const k = $('.vbdong'), ds = daChon();
      if (k) k.innerHTML = ds.map(cc => `<div class="tlm"><span class="mut">${esc(cc.dong)};</span></div>`).join('');
    });
  }

  async function dung() {
    thu();
    const m2 = mau(), nut = $('#vbdung'), tt = $('#vbtt');
    const loiForm = NV.kiemForm(m2, S.veViec, S.oNhap, daChon());
    if (loiForm) return toast(loiForm);
    ban(nut, true); tt.textContent = 'Đang dựng file Word…';
    let r;
    try { r = await NV.dungWord(m2, S.veViec, S.oNhap, daChon(), S.ids, S.nhapId, donViSoan(), S.viecId); }
    catch (e) { ban(nut, false); tt.textContent = 'Lỗi: ' + ((e && e.message) || e); return; }
    ban(nut, false);
    if (r.nhapId) S.nhapId = r.nhapId;
    if (r.loi) { tt.textContent = r.loi; return; }
    tt.textContent = 'Đã dựng xong. Mở ra đọc lại toàn văn trước khi in, trình ký.';
    S.kq = r; veKQ();
  }

  function veKQ() {
    const k = $('#vbkq'); if (!k || !S.kq) return;
    k.innerHTML = `<div class="tlm" style="border-left-color:#15803d">
      <b>${esc(S.kq.ten || 'Văn bản')}</b>
      <div class="aia"><button class="sec" id="vbxemf">Xem</button> <button class="sec" id="vbtai">Tải Word</button></div></div>`;
    $('#vbxemf').onclick = () => app().xemTep(null, S.kq.ten, null, S.kq.url, S.kq.text);
    $('#vbtai').onclick = () => app().taiVe(S.kq.url, S.kq.ten);
  }

  veMan();
}

// ================================================================ gọi từ chi tiết công việc (2.9.0)
// Mở màn soạn gắn với việc: nhapId null là soạn mới (Về việc lấy tên công việc), có nhapId là sửa bản của mình.
async function soanChoViec(viec, nhapId = null) {
  const n = $('#nd'); if (!n) return;
  n.innerHTML = '<p class="mut">Đang tải…</p>';
  let nhap = null;
  try { if (!C) C = await NV.moMan(); if (nhapId) nhap = await NV.layNhap(nhapId); } catch (e) { if ($('#nd')) $('#nd').innerHTML = loi(e); return; }
  if (!$('#nd')) return;
  if (nhapId && !nhap) { $('#nd').innerHTML = loi('Không mở được văn bản này'); return; }
  veForm(nhap, viec);
}

window.VANBAN = { ve, soanChoViec };

// Lớp giao diện màn Vật tư: chỉ vẽ và gắn nút. Hỏi/ghi máy chủ qua nghiep_vu.js → du_lieu.js.
import * as NV from './nghiep_vu.js';
import { $, esc, toast } from '../chung/khung.js';
import { app } from '../chung/ung_dung.js';

const { NHOM, NHOM_MA, TEN_IN, tien, ngayVN, thangVN } = NV;
const moMan = f => { const a = app(); return a && a.moMan ? a.moMan(f) : f(); };
const ban = (nut, b) => { const f = app().ban; if (f && nut) f(nut, b); };
const the = h => `<div class="card">${h}</div>`;
const loi = e => '<p class="mut">Lỗi: ' + esc((e && e.message) || e) + '</p>';
const luiQT = () => '<button class="sec" id="vluiq" style="margin-bottom:10px">← Tôi</button>';
const vuotChu = v => v.map(x => `${x.nhom} vượt ${tien(x.du)}`).join(' · ');

// ================================================================ màn khoa: đơn vật tư tháng
const tim = { q: '', nhom: '' };
NV.datNghe({ bao: toast, veLai: ma => { const S = NV.don(), d = S.dong.find(x => x.ma === ma);
  const i = document.querySelector(`[data-osl="${ma}"]`); if (i && d) i.value = d.so_luong; veDon(); veTong(); } });

async function ve() {
  const n = $('#nd'); n.innerHTML = '<p class="mut">Đang tải…</p>';
  try { await NV.napDon(); } catch (e) { return n.innerHTML = loi(e); }
  if (!$('#nd')) return;
  const S = NV.don(), me = app().me;
  if (!me.khoa_phong_id)
    return n.innerHTML = the('<h3>Vật tư dùng trong tháng</h3><p class="mut">Tài khoản chưa gắn khoa/phòng. Báo phòng Tổ chức Hành chính.</p>');
  if (!S.ky)
    return n.innerHTML = the('<h3>Vật tư dùng trong tháng</h3><p class="mut">Chưa có kỳ đăng ký nào.</p>');
  const { ky, don } = S;
  n.innerHTML = the(`
    <div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">Vật tư ${esc(thangVN(ky.thang))}</h3>
      ${nhanTT(don)}
    </div>
    ${NV.kyMo(ky)
      ? (ky.han_dang_ky ? `<p class="mut">Hạn đăng ký: <b>${esc(ngayVN(ky.han_dang_ky))}</b></p>` : '')
      : `<p class="canhbao">Kỳ này đã chốt${ky.khoa_luc ? ' lúc ' + esc(ngayVN(ky.khoa_luc)) : ''}, không đăng ký hay sửa được nữa. Cần bổ sung thì báo phòng Tổ chức Hành chính.</p>`}
    ${don && don.trang_thai === 'tra_lai' && don.ly_do_tra ? `<p class="canhbao nang">Phòng trả lại: ${esc(don.ly_do_tra)}</p>` : ''}
  `) + `<div class="hai hai-vt">
      <div id="vdon"></div>
      <div id="vchon"></div>
    </div><div id="vtong" class="thanh-tong" hidden></div>`;
  veDon(); veChon(); veTong();
}

const nhanTT = don => !don ? '<span class="tag">Chưa lập</span>'
  : ({ nhap: '<span class="tag">Đang nhập</span>', da_gui: '<span class="tag bq">Đã gửi, chờ duyệt</span>',
       da_duyet: don.nhan_hang_luc ? '<span class="tag grn">Khoa đã nhận hàng</span>' : '<span class="tag grn">Phòng đã duyệt</span>', tra_lai: '<span class="tag red">Phòng trả lại</span>' })[don.trang_thai] || '';
const gioVN = x => new Date(x).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const dongNhanHang = d => d && d.nhan_hang_luc ? `<p class="mut">✓ Khoa đã nhận hàng lúc ${gioVN(d.nhan_hang_luc)}${d.nhan_hang_ghi ? `. <b style="color:#b45309">Báo thiếu/sai: ${esc(d.nhan_hang_ghi)}</b>` : ''}</p>` : '';

// Thanh tổng dính đáy: đang chọn hàng vẫn thấy mình tiêu tới đâu so với định mức.
function veTong() {
  const o = $('#vtong'); if (!o) return;
  const S = NV.don(), co = NHOM_MA.filter(n => S.dong.some(d => d.nhom === n));
  if (!co.length) return o.hidden = true;
  o.hidden = false;
  o.innerHTML = co.map(n => {
    const t = NV.tongNhomDon(n), hm = NV.dinhMuc(S.hanMuc, n), vuot = hm !== null && t > hm;
    return `<span class="${vuot ? 'vuot' : ''}"><b>${NHOM[n]}</b> ${tien(t)}${hm !== null ? ' / ' + tien(hm) : ''}</span>`;
  }).join('') + `<span class="tong-cong"><b>Cộng</b> ${tien(NV.tongCaDon())}</span>`;
}

function veDon() {
  const o = $('#vdon'); if (!o) return;
  const S = NV.don(), sua = NV.suaDuocDon(), { don } = S;
  if (!S.dong.length) { o.innerHTML = the('<h3>Hàng đã chọn</h3>'); return; }
  let h = '';
  for (const nh of NHOM_MA) {
    const ds = S.dong.filter(d => d.nhom === nh); if (!ds.length) continue;
    const t = NV.tongNhomDon(nh), hm = NV.dinhMuc(S.hanMuc, nh), vuot = hm !== null && t > hm;
    h += `<h4 style="margin:14px 0 6px">${NHOM[nh]}</h4>
      <div class="cuon"><table class="tb tb-vpp tb-don"><thead><tr><th>Tên hàng</th><th>ĐVT</th><th class="num">SL</th><th class="num">Thành tiền</th><th></th></tr></thead><tbody>`;
    for (const d of ds) {
      // Phòng sửa số của khoa thì khoa phải thấy, không thì tới lúc nhận hàng mới ngã ngửa.
      h += `<tr><td data-nhan="Tên hàng">${esc(NV.boDvt(d.ten, d.dvt))}${d.so_luong_khoa != null && d.so_luong_khoa !== d.so_luong
          ? `<div class="mut">Khoa đăng ký ${d.so_luong_khoa}, phòng sửa còn ${d.so_luong}</div>` : ''}</td><td data-nhan="ĐVT">${esc(d.dvt)}</td>
        <td class="num" data-nhan="SL">${sua
          ? `<input class="sl" type="number" inputmode="decimal" min="0.01" step="any" value="${d.so_luong}" data-sl="${esc(d.ma)}" aria-label="Số lượng ${esc(d.ten)}">`
          : d.so_luong}</td>
        <td class="num" data-nhan="Thành tiền">${d.don_gia ? tien(d.so_luong * d.don_gia) : '<span class="mut">chưa có giá</span>'}</td>
        <td class="bo">${sua ? `<button class="lnk" data-bo="${esc(d.ma)}" aria-label="Bỏ ${esc(d.ten)}">✕</button>` : ''}</td></tr>`;
    }
    h += `</tbody><tfoot><tr><td colspan="3">Cộng ${NHOM[nh].toLowerCase()}</td>
      <td class="num ${vuot ? 'do' : ''}"><b>${tien(t)}</b></td><td></td></tr>`;
    h += `<tr><td colspan="3" class="mut">Định mức tháng</td><td class="num mut">${hm !== null ? tien(hm) : 'chưa đặt'}</td><td></td></tr>`;
    h += `</tfoot></table></div>`;
    if (vuot) h += `<p class="canhbao nang">Vượt định mức ${tien(t - hm)}</p>`;
  }
  const cg = S.dong.filter(d => !d.don_gia).length, nop = NV.duocNopDon();
  o.innerHTML = the(`<h3>Hàng đã chọn <span class="mut">(${S.dong.length} món)</span></h3>${h}
    <p style="margin-top:12px"><b>Tổng cộng: ${tien(NV.tongCaDon())}</b></p>
    ${cg ? `<p class="mut">${cg} món chưa có giá</p>` : ''}
    ${sua
      ? (nop ? `<button class="full" id="vgui">${don && don.trang_thai === 'tra_lai' ? 'Gửi lại' : 'Gửi'}</button>` : '')
      : `<button class="sec full" id="vin"><i class="ic" data-i="in"></i> In</button>
         ${don && don.trang_thai === 'da_gui' && nop
            ? '<button class="sec full" id="vthu">Sửa lại</button>'
            : (don && don.trang_thai === 'da_duyet' ? (NV.nhanHangDuoc() ? `<p class="mut">Phòng đã duyệt. Nhận hàng xong thì bấm xác nhận; thiếu hoặc sai món nào ghi vào ô dưới, phòng sẽ được báo ngay.</p>
                <label for="vnhg">Thiếu / sai (bỏ trống nếu đủ)</label><textarea id="vnhg" rows="2"></textarea>
                <button class="full" id="vnhan"><i class="ic" data-i="xong"></i> Khoa đã nhận hàng</button>` : dongNhanHang(don) || '<p class="mut">Phòng đã duyệt. Cần sửa thì nhờ phòng trả lại đơn.</p>') : '')}`}
  `);
  o.querySelectorAll('[data-sl]').forEach(i => i.onchange = () => doiSL(i.dataset.sl, i.value));
  o.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => boMon(b.dataset.bo));
  if ($('#vin')) $('#vin').onclick = inGiay;
  if ($('#vthu')) $('#vthu').onclick = thuHoi;
  if ($('#vnhan')) $('#vnhan').onclick = nhanHang;
  if ($('#vgui')) $('#vgui').onclick = gui;
}

function veChon() {
  const o = $('#vchon'); if (!o) return;
  if (!NV.suaDuocDon() && NV.don().don) { o.innerHTML = the('<h3>Chọn hàng</h3>'); return; }
  o.innerHTML = the(`<h3>Chọn hàng</h3>
    <label for="vq">Tên hàng</label>
    <input id="vq" placeholder="Tìm tên hàng" autocomplete="off" value="${esc(tim.q)}">
    <label for="vnhom">Nhóm</label>
    <select id="vnhom">
      <option value="">Tất cả</option>
      ${Object.entries(NHOM).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
    </select>
    <div id="vkq" style="margin-top:10px"></div>
`);
  $('#vnhom').value = tim.nhom;
  let hen = null;
  const go = () => { tim.q = $('#vq').value; tim.nhom = $('#vnhom').value; timHang(); };
  $('#vq').oninput = () => { clearTimeout(hen); hen = setTimeout(go, 250); };
  $('#vq').onkeydown = e => { if (e.key === 'Enter') { clearTimeout(hen); go(); } };
  $('#vnhom').onchange = go;
  if (tim.q || tim.nhom) timHang();
}

async function timHang() {
  const o = $('#vkq'); if (!o) return;
  if (!NV.khongDau(tim.q) && !tim.nhom) return o.innerHTML = '';
  o.innerHTML = '<p class="mut">Đang tìm…</p>';
  let data;
  try { data = await NV.timHang(tim.q, tim.nhom); } catch (e) { if ($('#vkq')) o.innerHTML = loi(e); return; }
  if (!$('#vkq')) return;
  if (!data.length) return o.innerHTML = '<p class="mut">Không tìm thấy</p>';
  // Món đã chọn thì hiện ô số lượng ngay tại dòng này; món chưa chọn chỉ có nút Thêm.
  const daCo = Object.fromEntries(NV.don().dong.map(d => [d.ma, d.so_luong])), GH = NV.GIOI_HAN_TIM;
  o.innerHTML = `<div class="cuon"><table class="tb tb-vpp"><tbody>${data.map(d => `<tr
      data-ten="${esc(d.ten)}" data-nhom="${esc(d.nhom)}" data-dvt="${esc(d.dvt)}">
      <td>${esc(d.ten)}<div class="mut">${NHOM[d.nhom]} · ${esc(d.dvt)}</div></td>
      <td class="num">${d.ma in daCo ? oSL(d.ma, daCo[d.ma], d.ten)
        : `<button class="sec" data-them="${esc(d.ma)}">Thêm</button>`}</td></tr>`).join('')}</tbody></table></div>
    ${data.length >= GH ? `<p class="mut">${GH}/${GH}+ món</p>` : ''}`;
  o.querySelectorAll('[data-them]').forEach(b => b.onclick = () => them(b.dataset.them, b));
  ganOSL(o);
}

// Ô số lượng dùng chung cho danh mục: − [số] + , và một nút bỏ món.
const oSL = (ma, sl, ten) => `<span class="dem" data-ma="${esc(ma)}">
  <button type="button" class="sec dem-n" data-bot="${esc(ma)}" aria-label="Bớt ${esc(ten)}">−</button>
  <input class="dem-o" type="number" inputmode="decimal" min="0.01" step="any" value="${sl}"
         data-osl="${esc(ma)}" aria-label="Số lượng ${esc(ten)}">
  <button type="button" class="sec dem-n" data-cong="${esc(ma)}" aria-label="Thêm ${esc(ten)}">+</button>
  <button type="button" class="sec dem-x" data-bo="${esc(ma)}" aria-label="Bỏ ${esc(ten)} khỏi đơn"><i class="ic" data-i="xoa"></i></button></span>`;

function ganOSL(o) {
  const lam = (ma, sl) => sl > 0 ? doiSL(ma, sl) : boMon(ma);
  o.querySelectorAll('[data-osl]').forEach(i => {
    i.onchange = () => lam(i.dataset.osl, NV.soLuong(i.value));
    i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
  });
  const so = ma => { const d = NV.don().dong.find(x => x.ma === ma); return d ? d.so_luong : 0; };
  // Giữ con trỏ ở nguyên ô đang gõ: nút cướp con trỏ là bàn phím đóng rồi mở, màn hình giật.
  o.querySelectorAll('[data-cong],[data-bot],[data-bo]').forEach(b => b.onmousedown = e => e.preventDefault());
  o.querySelectorAll('[data-cong]').forEach(b => b.onclick = () => lam(b.dataset.cong, so(b.dataset.cong) + 1));
  o.querySelectorAll('[data-bot]').forEach(b => b.onclick = () => lam(b.dataset.bot, so(b.dataset.bot) - 1));
  o.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => boMon(b.dataset.bo));
}

async function them(ma, nut) {
  const tr = nut && nut.closest('tr'), m = (tr && tr.dataset) || {};
  const viec = NV.themMon(ma, { ten: m.ten, nhom: m.nhom, dvt: m.dvt });
  veDon(); veTong();
  // Đổi ngay ô bấm thành ô số lượng, không vẽ lại cả bảng kết quả tìm.
  if (tr) { const td = tr.querySelector('td:last-child');
    if (td) { td.innerHTML = oSL(ma, 1, m.ten || ma); ganOSL(tr);
      const i = td.querySelector('[data-osl]'); if (i) { i.focus(); i.select(); } } }
  try { await viec; }
  catch (e) { veDon(); veTong(); timHang(); toast('Không thêm được: ' + (e.message || e)); }
}

function doiSL(ma, v) {
  try {
    if (!NV.doiSL(ma, v)) return;
    const d = NV.don().dong.find(x => x.ma === ma);
    const i = document.querySelector(`[data-osl="${ma}"]`); if (i && d && Number(i.value) !== d.so_luong) i.value = d.so_luong;
    veDon(); veTong();
  } catch (e) { toast(e.message || e); }
}

async function boMon(ma) {
  const viec = NV.boMon(ma);
  veDon(); veTong();
  // Dòng trong bảng tìm trả về nút Thêm, không hỏi lại máy chủ cả bảng.
  const o = document.querySelector(`[data-ma="${ma}"]`), td = o && o.closest('td');
  if (td) { td.innerHTML = `<button class="sec" data-them="${esc(ma)}">Thêm</button>`;
    const b = td.querySelector('[data-them]'); if (b) b.onclick = () => them(ma, b); }
  try { await viec; }
  catch (e) { veDon(); veTong(); timHang(); toast('Không bỏ được: ' + (e.message || e)); }
}

async function nhanHang() {
  const nut = $('#vnhan'), ghi = ($('#vnhg') && $('#vnhg').value) || '';
  try { ban(nut, true); await NV.daNhanHang(ghi); toast(ghi.trim() ? 'Đã xác nhận, phòng đã được báo phần thiếu/sai' : 'Đã xác nhận khoa nhận đủ hàng'); ve(); }
  catch (e) { toast('Không xác nhận được: ' + (e.message || e)); ban(nut, false); }
}

async function thuHoi() {
  const nut = $('#vthu');
  try { ban(nut, true); await NV.thuHoiDon(); toast('Đã thu hồi, sửa xong nhớ gửi lại'); ve(); }
  catch (e) { toast(e.message || e); ban(nut, false); }
}

async function gui() {
  const nut = $('#vgui');
  try { ban(nut, true); await NV.guiDon(); toast('Đã gửi đơn lên phòng'); ve(); }
  catch (e) { toast('Không gửi được: ' + (e.message || e)); ban(nut, false); }
}

// ================================================================ phòng TCHC: quản lý kỳ
const TT = { chua_lap: '<span class="tag">Chưa lập</span>', nhap: '<span class="tag">Đang nhập</span>',
  da_gui: '<span class="tag bq">Chờ duyệt</span>', da_duyet: '<span class="tag grn">Đã duyệt</span>',
  tra_lai: '<span class="tag red">Đã trả lại</span>' };
const qt = { ky: null, hang: [], moDon: null, laTCHC: false };

// Một ô cho một nhóm: chi trên định mức. Vượt nhóm nào đỏ nhóm đó, không cộng ba nhóm (anh Linh 06/12).
const o3 = (chi, hm, nhan) => {
  const o = NV.oDinhMuc(chi, hm);
  if (o.trong) return `<td class="num" data-nhan="${nhan || ''}"></td>`;
  return `<td class="num ${o.vuot ? 'do' : ''}" data-nhan="${nhan || ''}">${o.chi ? tien(o.chi) : '—'}`
       + `<div class="mut">${o.chuaDat ? 'chưa đặt ĐM' : '/ ' + tien(o.hm)}${o.vuot ? ' · +' + tien(o.du) : ''}</div></td>`;
};

async function veQT() {
  const n = $('#nd'); n.innerHTML = '<p class="mut">Đang tải…</p>';
  let r;
  try { r = await NV.moQT(qt.ky && qt.ky.id); } catch (e) { if ($('#nd')) n.innerHTML = luiQT() + the(loi(e)); ganLui(); return; }
  if (!$('#nd')) return;
  qt.laTCHC = r.laTCHC;
  if (!r.ky) { n.innerHTML = luiQT() + the('<h3>Quản lý kỳ</h3><p class="mut">Chưa có kỳ nào.</p>'); ganLui(); return; }
  qt.ky = r.ky; qt.hang = r.tinhHinh;
  const { cho, duyet, chua, tong, vuot, coVuot } = r.tomTat;
  n.innerHTML = luiQT() + the(`
    <div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">Kỳ ${esc(thangVN(qt.ky.thang))}</h3>
      <span class="tag ${qt.ky.trang_thai === 'mo' ? 'grn' : 'bq'}">${
        ({ mo: 'Đang mở', khoa: 'Đã khoá', da_duyet: 'Đã duyệt chi', da_thanh_toan: 'Đã thanh toán' })[qt.ky.trang_thai]}</span>
    </div>
    <label for="qky">Chọn kỳ</label>
    <select id="qky">${r.kyDs.map(k => `<option value="${k.id}"${k.id === qt.ky.id ? ' selected' : ''}>${thangVN(k.thang)}</option>`).join('')}</select>
    <p class="mut">${duyet} khoa đã duyệt · ${cho} chờ duyệt · ${chua} chưa gửi · tạm tính <b>${tien(tong)}</b></p>
    ${coVuot ? `<p class="canhbao nang">${Object.entries(vuot).map(([nh, v]) => `<b>${nh}</b>: ${v.so} khoa vượt ${tien(v.tien)}`).join('<br>')}</p>` : ''}
    ${qt.ky.trang_thai === 'mo'
      ? (cho ? `<p class="canhbao">Còn ${cho} đơn chờ duyệt, khoá kỳ thì mấy đơn đó không vào bảng tổng hợp.</p>` : '')
        + '<button class="full" id="qkhoa">Khoá kỳ và gom bảng tổng hợp</button>'
      : '<button class="sec full" id="qmo">Mở lại kỳ</button>'
        + '<button class="sec full" id="qcp"><i class="ic" data-i="in"></i> In phiếu cấp phát</button>'}
  `) + `<div id="qds"></div><div id="qth"></div>`;
  $('#qky').onchange = e => { qt.ky = r.kyDs.find(k => k.id === e.target.value); qt.moDon = null; veQT(); };
  ganLui();
  if ($('#qkhoa')) $('#qkhoa').onclick = () => doiKy('khoa');
  if ($('#qmo')) $('#qmo').onclick = () => doiKy('mo');
  if ($('#qcp')) $('#qcp').onclick = inCapPhat;
  veDS(); if (qt.ky.trang_thai !== 'mo') veTongHop();
}
const ganLui = () => { if ($('#vluiq')) $('#vluiq').onclick = () => { const a = app(); a.quayLai ? a.quayLai() : a.veTab('tk'); }; };   // v224: lùi đúng 1 bước

function veDS() {
  const o = $('#qds'); if (!o) return;
  o.innerHTML = the(`<h3>Đơn từng khoa</h3>
    <div class="cuon"><table class="tb tb-vpp tb-khoa"><thead><tr><th>Tổ</th><th>Khoa / phòng</th>
      <th class="num">VPP</th><th class="num">DCHC</th><th class="num">BM</th><th>Tình trạng</th></tr></thead><tbody>
    ${qt.hang.map(h => `<tr${h.dang_ky_id ? ` data-don="${h.dang_ky_id}" data-khoa="${esc(h.ten)}" style="cursor:pointer"` : ''}>
      <td class="num to" data-nhan="Tổ">${h.to_so}</td>
      <td class="khoa"><b>${esc(h.ten)}</b><div class="mut">Tổ ${h.to_so} · ${h.khoi === 'VP' ? 'khối văn phòng' : 'khối khoa'}</div></td>
      ${['vpp', 'dchc', 'bm'].map((k, i) => o3(h['chi_' + k], h['hm_' + k], NHOM_MA[i])).join('')}
      <td data-nhan="Tình trạng">${TT[h.trang_thai] || esc(h.trang_thai)}</td></tr>`).join('')}
    </tbody></table></div>
`);
  o.querySelectorAll('[data-don]').forEach(tr => tr.onclick = () => xemDon(tr.dataset.don, tr.dataset.khoa));
}

function xemDon(id, tenKhoa) { return moMan(() => veXemDon(id, tenKhoa)); }
async function veXemDon(id, tenKhoa) {
  const o = $('#qth'); if (!o) return;
  o.innerHTML = the('<p class="mut">Đang tải đơn…</p>');
  let r;
  try { r = await NV.moDonKhoa(id, qt.ky, qt.laTCHC); } catch (e) { if ($('#qth')) o.innerHTML = the(loi(e)); return; }
  if (!$('#qth')) return;
  if (!r) return o.innerHTML = the('<p class="mut">Không tìm thấy đơn này.</p>');
  const { don: d, dong: ds, tong, suaSLDuoc } = r;
  const v = NV.vuotCuaKhoa(qt.hang.find(x => x.dang_ky_id === id));
  qt.moDon = id;
  o.innerHTML = the(`<div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">${esc(tenKhoa)}</h3>${d.nhan_hang_luc ? '<span class="tag grn">Khoa đã nhận hàng</span>' : TT[d.trang_thai] || ''}</div>${dongNhanHang(d)}
    ${d.gui_luc ? `<p class="mut">Gửi lúc ${esc(ngayVN(d.gui_luc))}</p>` : ''}
    ${v.length ? `<p class="canhbao nang">${vuotChu(v)}</p>` : ''}
    <div class="cuon"><table class="tb tb-vpp"><thead><tr><th>Tên hàng</th><th>Nhóm</th><th>ĐVT</th><th class="num">SL</th><th class="num">Thành tiền</th></tr></thead><tbody>
    ${ds.map(x => `<tr><td>${esc(x.ten)}${x.so_luong_khoa != null && x.so_luong_khoa !== x.so_luong
        ? `<div class="mut">Khoa đăng ký ${x.so_luong_khoa} ${esc(x.dvt)}</div>` : ''}</td>
      <td>${x.nhom}</td><td>${esc(x.dvt)}</td>
      <td class="num">${suaSLDuoc
        ? `<input class="sl-sua" type="number" inputmode="decimal" min="0.01" step="any" value="${x.so_luong}"
                data-sua="${esc(x.ma)}" aria-label="Số lượng ${esc(x.ten)}">`
        : x.so_luong}</td>
      <td class="num">${x.don_gia ? tien(x.so_luong * x.don_gia) : '<span class="mut">—</span>'}</td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="4"><b>Cộng</b></td><td class="num"><b>${tien(tong)}</b></td></tr></tfoot></table></div>
    ${d.trang_thai === 'da_gui' ? `
      <button class="full" id="qduyet">Duyệt đơn này</button>
      <label for="qlydo" style="margin-top:10px">Lý do trả lại</label>
      <input id="qlydo" placeholder="Lý do">
      <button class="sec full" id="qtra">Trả lại khoa</button>` : ''}
    ${d.trang_thai === 'da_duyet' && !d.nhan_hang_luc ? '<button class="sec full" id="qhoan">Bỏ duyệt</button>' : ''}`);
  o.querySelectorAll('[data-sua]').forEach(i => {
    i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
    i.onchange = async () => {
      try { qt.hang = await NV.suaSLPhong(id, i.dataset.sua, i.value, qt.ky.id); }
      catch (e) { return toast('Không sửa được: ' + (e.message || e)); }
      toast('Đã sửa số lượng');
      veDS(); veXemDon(id, tenKhoa);
    };
  });
  if ($('#qduyet')) $('#qduyet').onclick = () => chotDon(id, 'da_duyet');
  if ($('#qhoan')) $('#qhoan').onclick = () => chotDon(id, 'da_gui');
  if ($('#qtra')) $('#qtra').onclick = () => chotDon(id, 'tra_lai', $('#qlydo').value);
}

async function chotDon(id, tt, ly) {
  try { toast(await NV.chotDon(id, tt, ly)); veQT(); }
  catch (e) { toast(/lý do/.test(e.message || '') ? e.message : 'Không lưu được: ' + (e.message || e)); }
}
async function doiKy(tt) {
  try { toast(await NV.doiKy(qt.ky, tt)); veQT(); }
  catch (e) { toast('Không đổi được: ' + (e.message || e)); }
}

async function veTongHop() {
  const o = $('#qth'); if (!o || qt.moDon) return;
  o.innerHTML = the('<p class="mut">Đang gom…</p>');
  let r;
  try { r = await NV.tongHop(qt.ky.id); } catch (e) { if ($('#qth')) o.innerHTML = the(loi(e)); return; }
  if (!$('#qth')) return;
  if (!r.data.length) return o.innerHTML = the('<h3>Bảng tổng hợp</h3><p class="mut">Chưa có đơn nào được duyệt.</p>');
  const h = r.nhom.map(g => `<h4 style="margin:14px 0 6px">${NHOM[g.nhom]} <span class="mut">(${g.ds.length} mặt hàng)</span></h4>
      <div class="cuon"><table class="tb tb-vpp"><thead><tr><th>Mã</th><th>Tên hàng</th><th>ĐVT</th><th class="num">SL</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead><tbody>
      ${g.ds.map(x => `<tr><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.dvt)}</td>
        <td class="num">${Number(x.so_luong)}</td>
        <td class="num">${Number(x.don_gia) ? tien(x.don_gia) : '<span class="mut">—</span>'}</td>
        <td class="num">${Number(x.thanh_tien) ? tien(x.thanh_tien) : ''}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="5"><b>Cộng ${NHOM[g.nhom].toLowerCase()}</b></td><td class="num"><b>${tien(g.tong)}</b></td></tr></tfoot></table></div>`).join('');
  o.innerHTML = the(`<h3>Bảng tổng hợp gửi đối tác</h3>
    ${h}<p style="margin-top:12px"><b>Tổng cả ba nhóm: ${tien(r.tong)}</b></p>
    <button class="sec" id="qchep">Sao chép bảng</button>`);
  $('#qchep').onclick = async () => {
    try { await navigator.clipboard.writeText(NV.bangDan(r.data)); toast('Đã sao chép, dán thẳng vào Excel được'); }
    catch (e) { toast('Trình duyệt không cho sao chép, bôi đen bảng rồi Ctrl+C'); }
  };
}

// ================================================================ danh mục và giá theo kỳ
// Bày sẵn giá kỳ trước, chỉ gõ đè món nào đổi giá (anh Linh 06/12). Danh mục + giá gộp một màn (08/12).
const bg = { ky: null, ds: [], dvt: [], q: '', nhom: '', chiDoi: false, caNgung: false };

async function veGia(kyId) {
  const n = $('#nd'); n.innerHTML = '<p class="mut">Đang tải bảng giá…</p>';
  let r;
  try { r = await NV.moGia(kyId || (bg.ky && bg.ky.id), bg.caNgung); }
  catch (e) { if ($('#nd')) n.innerHTML = luiQT() + the(loi(e)); ganLui(); return; }
  if (!$('#nd')) return;
  if (!r.ky) { n.innerHTML = luiQT() + the('<p class="mut">Chưa có kỳ nào.</p>'); ganLui(); return; }
  bg.ky = r.ky; bg.ds = r.bangGia; if (r.dvt.length) bg.dvt = r.dvt;
  const { doi, trong } = NV.demGia(bg.ds);
  n.innerHTML = luiQT() + the(`
    <h3>Danh mục và giá ${esc(thangVN(bg.ky.thang))}</h3>
    <label for="gky">Kỳ</label>
    <select id="gky">${r.kyDs.map(k => `<option value="${k.id}"${k.id === bg.ky.id ? ' selected' : ''}>${thangVN(k.thang)}</option>`).join('')}</select>
    <label for="gq">Tìm tên hàng</label>
    <input id="gq" placeholder="Tìm tên hàng" autocomplete="off" value="${esc(bg.q)}">
    <label for="gnhom">Nhóm</label>
    <select id="gnhom"><option value="">Tất cả</option>
      ${Object.entries(NHOM).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <label class="oto"><input type="checkbox" id="gdoi"${bg.chiDoi ? ' checked' : ''}> Chỉ hiện món đã đổi giá kỳ này</label>
    <label class="oto"><input type="checkbox" id="gngung"${bg.caNgung ? ' checked' : ''}> Hiện cả món đã ngừng dùng</label>
    <p class="mut">Đã sửa <b>${doi}</b> món${trong ? ` · <b>${trong}</b> món chưa có giá` : ''}</p>
  `) + the(`<h3>Thêm món vào danh mục</h3>
    <label for="dten">Tên hàng</label><input id="dten" autocomplete="off">
    <div class="hai">
      <div><label for="dn2">Nhóm</label><select id="dn2">
        ${Object.entries(NHOM).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div><label for="dd2">Đơn vị tính</label><select id="dd2">
        ${bg.dvt.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></div>
      <div><label for="dg2">Đơn giá</label><input id="dg2" type="number" inputmode="decimal" min="0" step="any" value=""></div>
    </div>
    <button class="full" id="dthem">Thêm vào danh mục</button>
    <div id="dbao"></div>`) + '<div id="gkq"></div>';
  ganLui();
  $('#gky').onchange = e => veGia(e.target.value);
  let hen = null;
  $('#gq').oninput = () => { clearTimeout(hen); hen = setTimeout(() => { bg.q = $('#gq').value; veBangGia(); }, 250); };
  $('#gnhom').value = bg.nhom;
  $('#gnhom').onchange = e => { bg.nhom = e.target.value; veBangGia(); };
  $('#gdoi').onchange = e => { bg.chiDoi = e.target.checked; veBangGia(); };
  $('#gngung').onchange = e => { bg.caNgung = e.target.checked; veGia(bg.ky.id); };
  $('#dthem').onclick = () => themMon(false);
  veBangGia();
}

function veBangGia() {
  const o = $('#gkq'); if (!o) return;
  const ds = NV.locGia(bg.ds, bg), GHG = NV.GIOI_HAN_GIA;
  if (!ds.length) return o.innerHTML = the('<p class="mut">Không có món nào khớp.</p>');
  o.innerHTML = the(`<div class="cuon"><table class="tb tb-vpp"><thead><tr>
      <th>Tên hàng</th><th>ĐVT</th><th class="num">Giá kỳ trước</th><th class="num">Giá kỳ này</th><th class="num">Chênh</th><th></th></tr></thead><tbody>
    ${ds.slice(0, GHG).map(x => {
      const g = Number(x.don_gia), t = x.gia_truoc == null ? null : Number(x.gia_truoc), ch = NV.chenhGia(x), ngung = x.dang_dung === false;
      return `<tr${ngung ? ' class="mo"' : ''}><td>${esc(x.ten)}<div class="mut">${x.nhom} · ${esc(x.ma)}${ngung ? ' · ngừng dùng' : ''}</div></td>
        <td>${esc(x.dvt)}</td>
        <td class="num mut">${t ? tien(t) : '—'}</td>
        <td class="num"><input class="sl" type="number" inputmode="decimal" min="0" step="any"
            value="${g || ''}" data-gia="${esc(x.ma)}" aria-label="Đơn giá ${esc(x.ten)}"></td>
        <td class="num ${ch && ch > 0 ? 'do' : ''}">${ch == null ? '' : (ch > 0 ? '+' : '') + ch.toLocaleString('vi-VN')}</td>
        <td><button class="lnk" data-tat="${esc(x.ma)}" data-dd="${ngung ? 0 : 1}"
            aria-label="${ngung ? 'Dùng lại' : 'Ngừng dùng'} ${esc(x.ten)}">${ngung ? '<i class="ic" data-i="chay"></i>' : '<i class="ic" data-i="tam-dung"></i>'}</button></td></tr>`;
    }).join('')}
    </tbody></table></div>${ds.length > GHG ? `<p class="mut">Hiện ${GHG}/${ds.length} món. Gõ tên để thu hẹp.</p>` : ''}`);
  o.querySelectorAll('[data-gia]').forEach(i => i.onchange = () => luuGia(i.dataset.gia, i.value, i));
  o.querySelectorAll('[data-tat]').forEach(b => b.onclick = () => tatMon(b.dataset.tat, b.dataset.dd === '1'));
}

async function luuGia(ma, v, o) {
  const d = bg.ds.find(x => x.ma === ma); if (!d) return;
  try { await NV.luuGia(bg.ky.id, d, v); }
  catch (e) { return toast(/hợp lệ/.test(e.message || '') ? e.message : 'Không lưu được: ' + (e.message || e)); }
  o.classList.add('luu-xong');
  toast('Đã lưu giá');
  veBangGia();
}

async function themMon(ep) {
  const nut = $('#dthem'), bao = $('#dbao');
  ban(nut, true);
  let ma;
  try { ma = await NV.themMonDM({ ten: $('#dten').value, nhom: $('#dn2').value, dvt: $('#dd2').value, gia: $('#dg2').value }, ep); }
  catch (e) {
    ban(nut, false);
    if (/Chưa có tên/.test(e.message || '')) return toast(e.message);
    bao.innerHTML = `<p class="canhbao nang">${esc(e.message || e)}</p>${NV.laTrungTen(e) ? '<button class="sec" id="dep">Vẫn thêm</button>' : ''}`;
    if ($('#dep')) $('#dep').onclick = () => themMon(true);
    return;
  }
  ban(nut, false);
  bao.innerHTML = '';
  $('#dten').value = ''; $('#dg2').value = '';
  toast('Đã thêm, mã ' + ma);
  veGia(bg.ky && bg.ky.id);
}

async function tatMon(ma, dang) {
  try { await NV.datDangDung(ma, !dang); } catch (e) { return toast('Không đổi được: ' + (e.message || e)); }
  toast(dang ? 'Đã ngừng dùng' : 'Đã dùng lại');
  veGia(bg.ky && bg.ky.id);
}

// ================================================================ in chứng từ
// Giấy đề nghị TÁCH BA NHÓM, mỗi nhóm một tờ, đúng mẫu đang dùng.
async function inGiay() {
  const S = NV.don();
  if (!S.dong.length) return toast('Chưa chọn món nào');
  const nut = $('#vin');
  ban(nut, true);
  const ky2 = await NV.tenNguoiKy(S.don && S.don.id);
  ban(nut, false);
  const d = new Date(S.don && S.don.gui_luc ? S.don.gui_luc : Date.now());
  const sNgay = `Dầu Tiếng, ngày ${String(d.getDate()).padStart(2, '0')} tháng ${String(d.getMonth() + 1).padStart(2, '0')} năm ${d.getFullYear()}`;
  const t = new Date(S.ky.thang);
  const sThang = `THÁNG ${t.getMonth() + 1} / ${t.getFullYear()}`;
  const tenKhoa = (S.toKhoa && S.toKhoa.ten) || '', soTo = S.toKhoa ? S.toKhoa.to_so : '';
  let h = '';
  for (const nh of NHOM_MA) {
    const ds = S.dong.filter(x => x.nhom === nh); if (!ds.length) continue;
    h += `<section class="to-in">
      <img class="in-logo" src="logo.png" alt="" width="64" height="64">
      <div class="in-dau">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div>
      <div class="in-khoa">KHOA/ PHÒNG: ${esc(tenKhoa)}</div>
      ${soTo ? `<div class="in-to">TỔ ${soTo}</div>` : ''}
      <h1 class="in-tieu">GIẤY ĐỀ NGHỊ CUNG CẤP ${TEN_IN[nh]} ${sThang}</h1>
      <table class="in-bang"><thead><tr>
        <th style="width:8%">STT</th><th>TÊN HÀNG</th><th style="width:12%">NHÓM</th>
        <th style="width:10%">ĐVT</th><th style="width:10%">SL</th><th style="width:20%">GHI CHÚ</th>
      </tr></thead><tbody>
      ${ds.map((x, i) => `<tr><td class="gi">${i + 1}</td><td>${esc(x.ten)}</td><td class="gi">${nh}</td>
        <td class="gi">${esc(x.dvt)}</td><td class="gi">${x.so_luong}</td><td>${esc(x.ghi_chu || '')}</td></tr>`).join('')}
      </tbody></table>
      <div class="in-ngay">${sNgay}</div>
      <div class="in-ky"><div><b>Phòng TCHC</b><div class="in-ten">${esc(ky2.tchc)}</div></div>
        <div><b>Trưởng khoa/phòng</b><div class="in-ten">&nbsp;</div></div></div>
    </section>`;
  }
  raGiay(h);
}

// Phiếu cấp phát: mỗi TỔ một tờ cho mỗi NHÓM, có giá và chữ ký bốn bên.
async function inCapPhat() {
  const nut = $('#qcp');
  ban(nut, true);
  let to, ky2;
  try { [to, ky2] = await Promise.all([NV.phieuCapPhat(qt.ky.id), NV.tenNguoiKy(null)]); }
  catch (e) { ban(nut, false); return toast('Không lấy được dữ liệu: ' + (e.message || e)); }
  ban(nut, false);
  if (!to.length) return toast('Chưa có đơn nào được duyệt trong kỳ này');
  const d = new Date();
  const sNgay = `Ngày ${String(d.getDate()).padStart(2, '0')} tháng ${String(d.getMonth() + 1).padStart(2, '0')} năm ${d.getFullYear()}`;
  const so = x => Number(x) ? Number(x).toLocaleString('vi-VN') : '';
  const h = to.map(t => `<section class="to-in">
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
      ${t.ds.map((x, i) => `<tr><td class="gi">${i + 1}</td><td>${esc(x.ten)}</td><td class="gi">${esc(x.dvt)}</td>
        <td class="gi">${Number(x.so_luong)}</td><td class="ph">${so(x.don_gia)}</td><td class="ph">${so(x.thanh_tien)}</td></tr>`).join('')}
      <tr><td class="gi"></td><td><b>Cộng</b></td><td></td><td></td><td></td>
        <td class="ph"><b>${t.tong.toLocaleString('vi-VN')}</b></td></tr>
      </tbody></table>
      <div class="in-chu">- Cộng thành tiền (viết bằng chữ): <i>${esc(NV.docSo(t.tong))}</i></div>
      <div class="in-ngay">${sNgay}</div>
      <div class="in-ky in-ky4">
        <div><b>PTCHC</b><div class="in-ten">${esc(ky2.tchc)}</div></div>
        <div><b>NGƯỜI NHẬN CẤP PHÁT</b><div class="in-ten">&nbsp;</div></div>
        <div><b>NGƯỜI CẤP PHÁT</b><div class="in-ten">&nbsp;</div></div>
        <div><b>NGƯỜI LẬP PHIẾU</b><div class="in-ten">&nbsp;</div></div>
      </div>
    </section>`).join('');
  raGiay(h);
}

function raGiay(h) {
  let o = document.getElementById('vinra');
  if (!o) { o = document.createElement('div'); o.id = 'vinra'; document.body.appendChild(o); }
  o.innerHTML = h;
  document.body.classList.add('dang-in');
  const xong = () => { document.body.classList.remove('dang-in'); o.innerHTML = ''; };
  window.addEventListener('afterprint', xong, { once: true });
  setTimeout(() => { try { window.print(); } catch (e) { xong(); toast('Trình duyệt không mở được hộp in'); } }, 50);
}

// Rời màn hay tắt app lúc còn số chờ ghi thì ghi nốt, không để mất con số vừa gõ.
addEventListener('pagehide', () => { if (NV.conChoGhi()) NV.ghiNot(); });
addEventListener('visibilitychange', () => { if (document.hidden && NV.conChoGhi()) NV.ghiNot(); });

window.VPP = { ve, qt: veQT, gia: veGia, dm: veGia, laTCHC: () => qt.laTCHC, docSo: NV.docSo, ghiNot: NV.ghiNot };

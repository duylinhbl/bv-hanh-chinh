// LỚP GIAO DIỆN — Chấm công (2.16.0). Chỉ vẽ và bắt thao tác; mọi luật, số công, dữ liệu đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import * as KH from './nghiep_vu_ky_hieu.js';
import { trangHtml } from './giao_dien_in.js';
import { $, $$, esc, toast, hop, khung, baoLoi } from '../chung/khung.js';
import { homNay, dm, TH, pd } from '../chung/ngay.js';
import { app as A } from '../chung/ung_dung.js';

const ic = (i, chu = '') => `<i class="ic" data-i="${i}"></i>${chu ? ' ' + chu : ''}`;
const conMoi = l => l === A().luot();
const thuNgay = s => { const t = pd(s).getDay(); return (t === 0 ? 'Chủ nhật' : 'Thứ ' + TH[t].toLowerCase()) + ' ' + dm(s); };
const C = { thang: NV.dauThang(homNay()), khoaId: null, ds: null, S: null, the: 'cong', o: null, cuon: null };
const TEN_THE = [['cong', 'Chấm công'], ['lt', 'Làm thêm giờ'], ['abc', 'Xét ABC'], ['dm', 'Danh mục']];
const tt = S => NV.daKhoa(S) ? '<span class="tag grn">Đã xác nhận</span>' : '<span class="tag amb">Đang chấm</span>';
const nguoiId = id => C.S.nguoi.find(n => n.id === id);

// ---------- Màn chính ----------
async function ve() {
  const l = A().luot(); khung().innerHTML = 'Đang tải…';
  try {
    C.ds = await NV.dsBang(C.thang);
    if (!conMoi(l)) return;
    const ks = C.ds.khoa;
    if (!ks.length) { khung().innerHTML = '<div class="card"><h3>Bảng chấm công</h3><p class="mut">Không có khoa/phòng được chấm công.</p></div>'; return; }
    if (!ks.some(k => k.id === C.khoaId)) C.khoaId = (ks.find(k => k.id === C.ds.khoa_toi) || ks[0]).id;
    C.S = await NV.moBang(C.khoaId, C.thang);
    if (!conMoi(l)) return;
    C.o = null; veMan();
  } catch (e) { if (conMoi(l)) khung().innerHTML = baoLoi(e); }
}
async function napLai(giuO) {
  const l = A().luot(), lu = $('.cct'); C.cuon = lu ? [lu.scrollLeft, lu.scrollTop] : null;
  try { C.S = await NV.moBang(C.khoaId, C.thang); if (!conMoi(l)) return; if (!giuO) C.o = null; veMan(); }
  catch (e) { toast(e.message); }
}

function veMan() {
  const S = C.S, q = S.quyen;
  const ks = C.ds.khoa, the4 = TEN_THE.filter(([k]) => (k !== 'dm' || q.toan_vien || C.ds.quyen.ngay_le) && (k !== 'abc' || NV.xemAbc(S)));
  const the = the4.some(([k]) => k === C.the) ? C.the : (C.the = 'cong');
  khung().innerHTML = `<div class="card cc-dau">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
      <h3 style="margin:0">Bảng chấm công</h3>
      <span class="row" style="gap:6px"><button class="sec" id="cctr" aria-label="Tháng trước">‹</button><b>Tháng ${NV.tenThang(C.thang)}</b><button class="sec" id="ccsa" aria-label="Tháng sau">›</button></span></div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">
      ${ks.length > 1 ? `<select id="cck" aria-label="Khoa/phòng">${ks.map(k => `<option value="${k.id}"${k.id === C.khoaId ? ' selected' : ''}>${esc(k.ten)}${k.trang_thai === 'da_xac_nhan' ? ' · Đã xác nhận' : ''}</option>`).join('')}</select>` : `<b>${esc(S.khoa.ten)}</b>`}
      ${tt(S)}${S.bang.xac_nhan_luc ? `<span class="mut">${esc(S.bang.nguoi_xac_nhan || '')} · ${dm(S.bang.xac_nhan_luc.slice(0, 10))}</span>` : ''}</div>
    <div class="chon2 cc-the" role="tablist" aria-label="Bảng chấm công" style="grid-template-columns:repeat(${the4.length},1fr)">${the4.map(([k, t]) => `<button role="tab" aria-selected="${k === the}" class="${k === the ? 'on' : ''}" data-the="${k}">${t}</button>`).join('')}</div>
  </div><div id="cco"></div><div id="ccnd"></div>
  <div class="row cc-nut" style="gap:8px;flex-wrap:wrap;margin:10px 0">
    ${q.xac_nhan && !NV.daKhoa(S) ? `<button id="ccxn">${ic('xong', 'Xác nhận bảng công')}</button>` : ''}
    ${NV.moLaiDuoc(S) ? `<button class="sec" id="ccml">${ic('hoan-tac', 'Mở lại')}</button>` : ''}
    <button class="sec" id="ccin">${ic('in', 'In / lưu PDF')}</button>
    <button class="sec" id="ccx">${ic('tai-ve', 'Xuất Excel')}</button>
    <button class="sec" id="ccnk">Nhật ký sửa</button>
    ${q.toan_vien ? '<button class="sec" id="cclt">Ô lệch toàn viện</button>' : ''}
    ${q.toan_vien && ks.length > 1 ? `<button class="sec" id="ccxt">${ic('tai-ve', 'Xuất toàn viện')}</button>` : ''}</div>`;
  $('#cctr').onclick = () => { C.thang = NV.thangTruoc(C.thang); ve(); };
  $('#ccsa').onclick = () => { C.thang = NV.thangSau(C.thang); ve(); };
  if ($('#cck')) $('#cck').onchange = e => { C.khoaId = e.target.value; ve(); };
  $$('[data-the]').forEach(b => b.onclick = () => { C.the = b.dataset.the; C.o = null; veMan(); });
  if ($('#ccxn')) $('#ccxn').onclick = xacNhan;
  if ($('#ccml')) $('#ccml').onclick = moLai;
  $('#ccx').onclick = () => taiExcel([C.S], NV.tenTep(C.S, false));
  $('#ccin').onclick = () => C.the === 'lt' ? inTrang(NV.trangLamThem(C.S)) : C.the === 'abc' ? inTrang(NV.trangAbc(C.S)) : inBang(C.S);
  $('#ccnk').onclick = veNhatKy;
  if ($('#cclt')) $('#cclt').onclick = veLechToanVien;
  if ($('#ccxt')) $('#ccxt').onclick = xuatToanVien;
  ({ cong: veCong, lt: veLamThem, abc: veAbc, dm: veDanhMuc })[the]();
  const lu = $('.cct'); if (lu && C.cuon) { [lu.scrollLeft, lu.scrollTop] = C.cuon; C.cuon = null; }
}

// ---------- Bảng chấm công ----------
const dauNgay = S => S.ngay.map(n => `<th class="${n.loai === 'thuong' ? '' : 'nn'}" title="${esc(n.le)}">${n.so}<br><small>${n.thu}</small></th>`).join('');
function veCong() {
  const S = C.S, coGio = S.nguoi.some(n => n.cham_theo_gio), sua = NV.suaDuoc(S), c = NV.tongKhoa(S);
  $('#ccnd').innerHTML = `<div class="cct"><table class="ccb"><thead><tr><th class="cn">Họ tên</th>${dauNgay(S)}
    <th>Số<br>công</th>${coGio ? '<th>Số<br>giờ</th>' : ''}<th>24/24</th><th>12/24</th><th>NV</th><th>P</th></tr></thead><tbody>
    ${S.nguoi.map(n => { const t = NV.tongNguoi(S, n); return `<tr><td class="cn">${esc(n.ho_ten)}${n.trong_khoa ? '' : ' <small class="mut">(đã chuyển)</small>'}<br><small class="mut">${esc(n.chuc_danh || '')}${n.cham_theo_gio ? ' · chấm theo giờ' : ''}</small></td>
      ${S.ngay.map(d => { const o = S.o[n.id + '|' + d.ngay], lech = KH.loiO(S, n.id, d.ngay); return `<td class="${d.loai === 'thuong' ? '' : 'nn'}${o && o.t ? ' tay' : ''}${lech ? ' lech' : ''}${C.o === n.id + '|' + d.ngay ? ' chon' : ''}"${lech ? ` title="${esc(lech)}"` : ''}${sua ? ` data-o="${n.id}|${d.ngay}"` : ''}>${esc(NV.chuO(o, n))}</td>`; }).join('')}
      <td><b>${n.cham_theo_gio ? '' : NV.so(t.cong)}</b></td>${coGio ? `<td>${NV.so(t.gio || '')}</td>` : ''}<td>${t.p24 || ''}</td><td>${t.p12 || ''}</td><td>${t.nv || ''}</td><td>${t.p || ''}</td></tr>`; }).join('')}
    </tbody><tfoot><tr><td class="cn"><b>Cộng</b></td>${S.ngay.map(d => `<td>${c.ngay[d.ngay] || ''}</td>`).join('')}
      <td><b>${NV.so(c.cong)}</b></td>${coGio ? `<td>${NV.so(c.gio || '')}</td>` : ''}<td>${c.p24 || ''}</td><td>${c.p12 || ''}</td><td>${c.nv || ''}</td><td>${c.p || ''}</td></tr></tfoot></table></div>`;
  const lech = KH.dsLech(S);
  if (lech.length) $('#ccnd').insertAdjacentHTML('beforeend', `<div class="card"><h3>Ô lệch lịch trực (${lech.length})</h3>
    ${lech.map(x => `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line)"${sua ? ` data-ol="${x.n}|${x.d}"` : ''}>
      <span><b>${esc(x.ten)}</b> · ${dm(x.d)} · ${esc(x.k || 'Trống')}</span><span class="mut">${esc(x.loi)}</span></div>`).join('')}</div>`);
  $$('[data-o]').forEach(td => td.onclick = () => { C.o = td.dataset.o; veO(); $$('.ccb td.chon').forEach(x => x.classList.remove('chon')); td.classList.add('chon'); });
  $$('[data-ol]').forEach(d => d.onclick = () => { C.o = d.dataset.ol; veO(); });
  if (C.o) veO();
}
function veO() {
  const S = C.S, [id, ngay] = C.o.split('|'), n = nguoiId(id), o = S.o[C.o] || {}, d = S.ngay.find(x => x.ngay === ngay);
  const kh = KH.kyHieuDuoc(S, n, ngay), con = S.ngay.filter(x => x.ngay > ngay), lech = KH.loiO(S, id, ngay);
  $('#cco').innerHTML = `<div class="card cc-o"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(n.ho_ten)} · ${thuNgay(ngay)}${d.le ? ' · ' + esc(d.le) : ''}</h3><button class="sec" id="ccod">Đóng</button></div>
    ${lech ? `<p class="cc-lech">${esc(lech)}</p>` : ''}<p class="cc-lech" id="cccb" style="display:none"></p><div class="cc-kh-nut">${kh.map(k => `<button type="button" class="${o.k === k.ma ? '' : 'sec'}" data-kh="${esc(k.ma)}" title="${esc(k.ten)}">${esc(k.ma)}</button>`).join('')}<button type="button" class="${!o.k ? '' : 'sec'}" data-kh="">Trống</button></div>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px">
      <label>Trực <select id="ccp">${NV.PHIEN.map(([v, t]) => `<option value="${v}"${(o.p || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      ${n.cham_theo_gio ? `<label>Số giờ <input id="ccg" inputmode="decimal" style="width:70px" value="${o.g != null ? NV.so(o.g) : ''}"></label>` : ''}
      <label id="cclbw" style="${o.k === 'TP' ? '' : 'display:none'}"><input type="checkbox" id="cclb"${o.l ? ' checked' : ''}> Có lăn bánh</label>
      ${con.length ? `<label>Đến ngày <select id="ccden"><option value="">${dm(ngay)}</option>${con.map(x => `<option value="${x.ngay}">${dm(x.ngay)}</option>`).join('')}</select></label>` : ''}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button id="ccol">${ic('luu', 'Lưu')}</button>
      ${o.t ? `<button class="sec" id="ccotd">${ic('lam-moi', 'Theo lịch trực')}</button>` : ''}</div></div>`;
  let chon = o.k || '';
  const canh = () => { const l = KH.lechKyHieu(S, n, ngay, chon); $('#cccb').textContent = l || ''; $('#cccb').style.display = l ? '' : 'none'; };
  $$('[data-kh]').forEach(b => b.onclick = () => { chon = b.dataset.kh; $$('[data-kh]').forEach(x => x.className = x === b ? '' : 'sec'); $('#cclbw').style.display = chon === 'TP' ? '' : 'none'; canh(); });
  $('#ccod').onclick = () => { C.o = null; $('#cco').innerHTML = ''; $$('.ccb td.chon').forEach(x => x.classList.remove('chon')); };
  const ghi = async (b, v) => {
    const den = $('#ccden') ? $('#ccden').value : '', ngays = den ? S.ngay.filter(x => x.ngay >= ngay && x.ngay <= den).map(x => x.ngay) : [ngay];
    b.disabled = true;
    try { await NV.ghiNhieuNgay(S, n, ngays, v); toast('Đã lưu'); await napLai(false); }
    catch (e) { toast(e.message); } finally { b.disabled = false; }
  };
  $('#ccol').onclick = e => ghi(e.currentTarget, { ky_hieu: chon, phien: $('#ccp').value, so_gio: $('#ccg') ? $('#ccg').value : null, lan_banh: $('#cclb').checked });
  if ($('#ccotd')) $('#ccotd').onclick = e => ghi(e.currentTarget, { tu_dong: true });
  $('#cco').scrollIntoView({ block: 'nearest' });
}

// ---------- Làm thêm giờ ----------
function veLamThem() {
  const S = C.S, sua = NV.suaDuoc(S);
  $('#ccnd').innerHTML = `<div class="cct"><table class="ccb"><thead><tr><th class="cn">Họ tên</th>${dauNgay(S)}<th>Tổng<br>giờ</th><th>Số<br>công</th></tr></thead><tbody>
    ${S.nguoi.map(n => { const t = NV.lamThemNguoi(S, n); return `<tr><td class="cn">${esc(n.ho_ten)}</td>
      ${S.ngay.map(d => `<td class="${d.loai === 'thuong' ? '' : 'nn'}${C.o === n.id + '|' + d.ngay ? ' chon' : ''}"${sua ? ` data-lt="${n.id}|${d.ngay}"` : ''}>${NV.so(S.lt[n.id + '|' + d.ngay] || '')}</td>`).join('')}
      <td>${NV.so(t.gio || '')}</td><td><b>${NV.so(t.cong || '')}</b></td></tr>`; }).join('')}</tbody></table></div>`;
  $$('[data-lt]').forEach(td => td.onclick = () => { C.o = td.dataset.lt; veOLamThem(); $$('.ccb td.chon').forEach(x => x.classList.remove('chon')); td.classList.add('chon'); });
  if (C.o) veOLamThem();
}
function veOLamThem() {
  const S = C.S, [id, ngay] = C.o.split('|'), n = nguoiId(id), g = S.lt[C.o];
  $('#cco').innerHTML = `<div class="card cc-o"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(n.ho_ten)} · ${thuNgay(ngay)}</h3><button class="sec" id="ccod">Đóng</button></div>
    <div class="row" style="gap:10px;margin-top:8px"><label>Số giờ làm thêm <input id="ccltg" inputmode="decimal" style="width:80px" value="${g ? NV.so(g) : ''}"></label>
    <button id="ccltl">${ic('luu', 'Lưu')}</button>${g ? `<button class="dng" id="ccltx">${ic('xoa', 'Xóa')}</button>` : ''}</div></div>`;
  $('#ccod').onclick = () => { C.o = null; $('#cco').innerHTML = ''; };
  const ghi = async (b, gio) => {
    if (NV.docSo(gio) > 0 && KH.coCaTruc(S, n, ngay) && !KH.loiLamThem(S, n, ngay, NV.docSo(gio))
        && !await hop(`Ngày ${dm(ngay)} ${n.ho_ten} có ca trực`, ['Vẫn ghi làm thêm giờ ngày này?'], [['Quay lại', 'sec', false], ['Vẫn ghi', '', true]])) return;
    b.disabled = true; try { await NV.ghiLamThem(S, n, ngay, gio); toast('Đã lưu'); await napLai(false); } catch (e) { toast(e.message); } finally { b.disabled = false; }
  };
  $('#ccltl').onclick = e => ghi(e.currentTarget, $('#ccltg').value);
  if ($('#ccltx')) $('#ccltx').onclick = e => ghi(e.currentTarget, 0);
  $('#cco').scrollIntoView({ block: 'nearest' });
}

// ---------- Xét ABC ----------
function veAbc() {
  const S = C.S, sua = NV.chamAbcDuoc(S), ts = S.ts;
  const o = (id, cot, v, max) => sua ? `<input data-abc="${id}|${cot}" inputmode="decimal" style="width:64px" value="${v == null ? '' : NV.so(v)}" aria-label="${cot} tối đa ${max}">` : NV.so(v);
  const cm = (id, v) => sua ? `<select data-abc="${id}|cm" aria-label="Chuyên môn">${NV.MUC_CM.map((m, k) => `<option value="${m}"${m === v ? ' selected' : ''} title="${NV.TEN_MUC_CM[k]}">${m}</option>`).join('')}</select>` : NV.so(v);
  $('#ccnd').innerHTML = `<div class="cct"><table class="ccb abc"><thead><tr><th class="cn">Họ tên</th><th>Điều 4<br><small>${NV.so(+ts.diem_chap_hanh)}</small></th><th>Điều 5<br><small>${NV.so(+ts.diem_chuyen_mon)}</small></th><th>Điều 6<br><small>${NV.so(+ts.diem_chuyen_can)}</small></th><th>Tổng</th><th>Hạng</th></tr></thead><tbody>
    ${S.nguoi.map(n => { const a = NV.abcNguoi(S, n); return `<tr><td class="cn">${esc(n.ho_ten)}<br><small class="mut">${a.soNgayTuan === 5 ? '5 ngày/tuần' : '6–7 ngày/tuần'}</small></td>
      <td>${o(n.id, 'ch', a.chapHanh, ts.diem_chap_hanh)}</td><td>${cm(n.id, a.chuyenMon)}</td><td>${NV.so(a.chuyenCan)}</td><td><b>${NV.so(a.tong)}</b></td><td><b>${esc(a.hang)}</b></td></tr>`; }).join('')}
    </tbody></table></div>${sua ? `<button id="ccabl" style="margin-top:10px">${ic('luu', 'Lưu điểm')}</button>` : ''}`;
  if ($('#ccabl')) $('#ccabl').onclick = async e => {
    const b = e.currentTarget, ds = {};
    $$('[data-abc]').forEach(i => { const [id, cot] = i.dataset.abc.split('|'); (ds[id] = ds[id] || { nguoi_id: id })[cot === 'ch' ? 'chap_hanh' : 'chuyen_mon'] = i.value.trim(); });
    b.disabled = true;
    try { await NV.ghiAbc(S, Object.values(ds)); toast('Đã lưu'); await napLai(false); } catch (er) { toast(er.message); } finally { b.disabled = false; }
  };
}

// ---------- Danh mục ----------
async function veDanhMuc() {
  const S = C.S, q = S.quyen, nd = $('#ccnd'), nam = +C.thang.slice(0, 4), l = A().luot();
  nd.innerHTML = 'Đang tải…';
  let le = null;
  if (C.ds.quyen.ngay_le || q.ngay_le) { try { le = await NV.dsNgayLe(nam); } catch (e) { nd.innerHTML = baoLoi(e); return; } }
  if (!conMoi(l) || C.the !== 'dm') return;
  const so = v => `<input inputmode="decimal" style="width:54px" value="${NV.so(v)}"`;
  nd.innerHTML = `${le ? `<div class="card"><h3>Ngày lễ năm ${nam}</h3>
      ${le.ds.map(x => `<div class="row" style="justify-content:space-between;padding:5px 0;border-top:1px solid var(--line)"><span><b>${dm(x.ngay)}/${nam}</b> ${esc(x.ten)}${x.nguoi || x.luc ? `<br><small class="mut">${esc(x.nguoi || '')}${x.luc ? ' · ' + ngayGio(x.luc) : ''}</small>` : ''}</span>${le.quyen ? `<button class="dng" data-xle="${x.ngay}">${ic('xoa', 'Xóa')}</button>` : ''}</div>`).join('') || '<p class="mut">Chưa có ngày lễ.</p>'}
      ${le.quyen ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input type="date" id="ccleng"><input id="cclet" placeholder="Tên ngày lễ" maxlength="80"><button id="cclel">${ic('them', 'Thêm')}</button></div>` : ''}</div>` : ''}
    ${q.toan_vien ? `<div class="card"><h3>Nhóm chấm công: ${esc(S.khoa.ten)}</h3><div class="cct"><table class="ccb"><thead><tr><th class="cn">Họ tên</th><th>Nhóm</th><th>Chấm theo giờ</th><th></th></tr></thead><tbody>
      ${S.nguoi.map(n => `<tr><td class="cn">${esc(n.ho_ten)}</td><td><select data-nh="${n.id}">${S.dm.nhom.map(x => `<option value="${x.ma}"${x.ma === n.nhom_cong ? ' selected' : ''}>${esc(x.ten)}</option>`).join('')}</select></td>
        <td><input type="checkbox" data-tg="${n.id}"${n.cham_theo_gio ? ' checked' : ''}></td><td><button class="sec" data-ln="${n.id}">${ic('luu', 'Lưu')}</button></td></tr>`).join('')}</tbody></table></div></div>
    ${S.kiem.co ? `<div class="card"><h3>Ký hiệu riêng: ${esc(S.khoa.ten)}</h3><div class="row" style="gap:6px 14px;flex-wrap:wrap">
      ${KH.kyHieuRiengChon(S).map(k => `<label><input type="checkbox" data-khr="${esc(k.ma)}"${KH.coRieng(S, k.ma) ? ' checked' : ''}> <b>${esc(k.ma)}</b> ${esc(k.ten)}</label>`).join('')}</div>
      <button class="sec" id="ccdmr" style="margin-top:8px">${ic('luu', 'Lưu ký hiệu')}</button></div>` : ''}
    <div class="card"><h3>Ký hiệu và số công</h3><div class="cct"><table class="ccb"><thead><tr><th class="cn">Ký hiệu</th><th>Ngày thường</th><th>Thứ 7</th><th>Chủ nhật</th><th>Lễ</th><th>Lăn bánh</th></tr></thead><tbody>
      ${S.dm.ky_hieu.map(k => `<tr data-dmk="${esc(k.ma)}"><td class="cn"><b>${esc(k.ma)}</b> ${esc(k.ten)}</td>${['cong_thuong', 'cong_t7', 'cong_cn', 'cong_le', 'cong_lan_banh'].map(c => `<td>${so(k[c])} data-c="${c}"></td>`).join('')}</tr>`).join('')}
      </tbody></table></div><button class="sec" id="ccdmk" style="margin-top:8px">${ic('luu', 'Lưu số công')}</button></div>
    <div class="card"><h3>Ngưỡng xếp hạng ABC</h3><div class="cct"><table class="ccb"><thead><tr><th class="cn">Hạng</th><th>5 ngày/tuần</th><th>6–7 ngày/tuần</th></tr></thead><tbody>
      ${['A', 'B', 'C', 'KK'].map(h => `<tr><td class="cn"><b>${h}</b> từ</td>${[5, 7].map(s => { const x = S.dm.hang.find(y => y.hang === h && y.so_ngay_tuan === s); return `<td>${x ? `${so(x.diem_tu)} data-hg="${s}|${h}">` : ''}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div><button class="sec" id="ccdmh" style="margin-top:8px">${ic('luu', 'Lưu ngưỡng')}</button></div>
    <div class="card"><h3>Tham số</h3>${S.dm.tham_so_ds.map(t => `<div class="row" style="justify-content:space-between;padding:4px 0;border-top:1px solid var(--line)"><span>${esc(t.ten)}</span><input inputmode="decimal" style="width:96px" value="${NV.so(t.gia_tri)}" data-ts="${t.ma}"></div>`).join('')}
      <button class="sec" id="ccdmt" style="margin-top:8px">${ic('luu', 'Lưu tham số')}</button></div>` : ''}`;
  const chay = async (b, f, sau) => { b.disabled = true; try { await f(); toast('Đã lưu'); if (sau) await sau(); } catch (e) { toast(e.message); } finally { b.disabled = false; } };
  const so2 = v => String(v).trim().replace(',', '.');
  $$('[data-xle]').forEach(b => b.onclick = async () => {
    if (!await hop('Xóa ngày lễ ' + dm(b.dataset.xle) + '?', [], [['Quay lại', 'sec', false], ['Xóa', 'dng', true]])) return;
    chay(b, () => NV.xoaNgayLe(b.dataset.xle), () => napLai(false));
  });
  if ($('#cclel')) $('#cclel').onclick = e => { const ng = $('#ccleng').value, t = $('#cclet').value; chay(e.currentTarget, () => NV.luuNgayLe(ng, t, le.ds), () => napLai(false)); };
  $$('[data-ln]').forEach(b => b.onclick = () => { const id = b.dataset.ln, nh = $(`[data-nh="${id}"]`).value, tg = $(`[data-tg="${id}"]`).checked; chay(b, () => NV.luuNguoi(nguoiId(id), nh, tg), () => napLai(false)); });
  if ($('#ccdmr')) $('#ccdmr').onclick = e => {
    const ds = [...$$('[data-khr]')].filter(i => i.checked).map(i => i.dataset.khr);
    chay(e.currentTarget, () => KH.luuKyHieuKhoa(C.S, ds), () => napLai(false));
  };
  if ($('#ccdmk')) $('#ccdmk').onclick = e => {
    const ds = [...$$('[data-dmk]')].map(tr => Object.assign({ ma: tr.dataset.dmk }, Object.fromEntries([...tr.querySelectorAll('[data-c]')].map(i => [i.dataset.c, so2(i.value)]))));
    chay(e.currentTarget, () => NV.luuDanhMuc('ky_hieu', ds), () => napLai(false));
  };
  if ($('#ccdmh')) $('#ccdmh').onclick = e => {
    const ds = [...$$('[data-hg]')].map(i => { const [s, h] = i.dataset.hg.split('|'); return { so_ngay_tuan: +s, hang: h, diem_tu: so2(i.value) }; });
    chay(e.currentTarget, () => NV.luuDanhMuc('hang', ds), () => napLai(false));
  };
  if ($('#ccdmt')) $('#ccdmt').onclick = e => {
    const ds = [...$$('[data-ts]')].map(i => ({ ma: i.dataset.ts, gia_tri: so2(i.value) }));
    chay(e.currentTarget, () => NV.luuDanhMuc('tham_so', ds), () => napLai(false));
  };
}

// ---------- Xác nhận, mở lại, xuất ----------
async function xacNhan(e) {
  const b = e.currentTarget, S = C.S, nl = KH.soLech(S);
  if (!await hop(`Xác nhận bảng chấm công tháng ${NV.tenThang(S.bang.thang)}?`, [S.khoa.ten + '. Sau khi xác nhận bảng bị khóa, phòng TCKT nhận thông báo.',
      ...(nl ? [`Còn ${nl} ô lệch lịch trực (tô đỏ).`] : [])],
    [['Quay lại', 'sec', false], ['Xác nhận', '', true]])) return;
  b.disabled = true;
  try { await NV.xacNhan(S); toast('Đã xác nhận'); await ve(); } catch (er) { toast(er.message); b.disabled = false; }
}
async function moLai(e) {
  const b = e.currentTarget;
  if (!await hop('Mở lại bảng chấm công để sửa?', [], [['Quay lại', 'sec', false], ['Mở lại', '', true]])) return;
  b.disabled = true;
  try { await NV.moLai(C.S); toast('Đã mở lại'); await ve(); } catch (er) { toast(er.message); b.disabled = false; }
}
function taiExcel(dsS, ten) {
  const u = URL.createObjectURL(new Blob([NV.xuatExcel(dsS)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = u; a.download = ten; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
async function xuatToanVien(e) {
  const b = e.currentTarget; b.disabled = true; toast('Đang lấy bảng công các khoa/phòng…');
  try { const ds = await NV.moToanVien(C.ds.khoa, C.thang); taiExcel(ds, NV.tenTep(ds[0], true)); }
  catch (er) { toast(er.message); } finally { b.disabled = false; }
}

// ---------- Nhật ký sửa ô, ô lệch toàn viện (3.0.0) ----------
const gio = s => { const d = new Date(s); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const ngayGio = s => { const d = new Date(s), p = v => String(v).padStart(2, '0'); return `${dm(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)} ${gio(s)}`; };
async function veNhatKy() {
  const l = A().luot(); $('#cco').innerHTML = '<div class="card">Đang tải…</div>';
  try {
    const ds = await NV.nhatKy(C.S); if (!conMoi(l)) return;
    $('#cco').innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Nhật ký sửa ô</h3><button class="sec" id="ccod">Đóng</button></div>
      ${ds.length ? ds.map(x => `<div style="padding:4px 0;border-top:1px solid var(--line)"><b>${esc(x.ten)}</b> · ${dm(x.ngay)}: ${esc(x.cu)} → ${esc(x.moi)}
        <br><small class="mut">${esc(x.nguoiSua)} · ${ngayGio(x.luc)}</small></div>`).join('') : '<p class="mut">Chưa có lần sửa nào.</p>'}</div>`;
    $('#ccod').onclick = () => { $('#cco').innerHTML = ''; };
  } catch (e) { if (conMoi(l)) { $('#cco').innerHTML = ''; toast(e.message); } }
}
async function veLechToanVien() {
  const l = A().luot(); $('#cco').innerHTML = '<div class="card">Đang tải…</div>';
  try {
    const ds = await NV.lechToanVien(C.thang); if (!conMoi(l)) return;
    $('#cco').innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Ô lệch lịch trực tháng ${NV.tenThang(C.thang)} (${ds.length})</h3><button class="sec" id="ccod">Đóng</button></div>
      ${ds.length ? ds.map(x => `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line)"><span><b>${esc(x.khoa)}</b> · ${esc(x.ten)} · ${dm(x.d)} · ${esc(x.k || 'Trống')}</span><span class="mut">${esc(x.loi)}</span></div>`).join('') : '<p class="mut">Không có ô lệch.</p>'}</div>`;
    $('#ccod').onclick = () => { $('#cco').innerHTML = ''; };
  } catch (e) { if (conMoi(l)) { $('#cco').innerHTML = ''; toast(e.message); } }
}

// ---------- In / lưu PDF theo mẫu giấy (3.0.0) ----------
// 3.0.1: thẻ Làm thêm giờ, Xét ABC in đúng trang Excel của thẻ đó (giao_dien_in.js).
function inTrang(trang) {
  const w = window.open('', '_blank'); if (!w) return toast('Trình duyệt chặn cửa sổ in');
  w.document.write(trangHtml(trang, `${trang.ten} ${NV.tenThang(C.S.bang.thang)}`)); w.document.close();
}
function inBang(S) {
  const D = NV.duLieuIn(S, (A().me || {}).ho_ten), w = window.open('', '_blank'); if (!w) return toast('Trình duyệt chặn cửa sổ in');
  const nn = (x, v) => `<td${x.nghi ? ' class="n"' : ''}>${esc(v)}</td>`;
  const truc = (so, ky) => `${so}${ky ? `<br><small>${esc(ky)}</small>` : ''}`;
  const hang = h => D.xemHang ? ['A', 'B', 'C', 'KK'].map(x => `<td>${h === x ? 'x' : ''}</td>`).join('') : '';
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Bảng chấm công ${esc(D.khoa)} ${D.thang}-${D.nam}</title><style>
  @page{size:A4 landscape;margin:8mm}body{font:11px 'Times New Roman',serif;color:#000}table{border-collapse:collapse;width:100%}
  td,th{border:1px solid #000;padding:2px 1px;text-align:center;font-size:10px}td.t{text-align:left;padding-left:3px;white-space:nowrap}
  .n{background:#e6e6e6;-webkit-print-color-adjust:exact;print-color-adjust:exact}small{font-size:8px}h2{text-align:center;margin:6px 0 2px}.c{text-align:center;margin:0 0 6px;font-weight:bold}
  .k{display:flex;justify-content:space-between;text-align:center;font-weight:bold;margin-top:14px}.k div{min-width:200px}.k p{margin:50px 0 0}</style>
  <div style="font-weight:bold;text-align:center;display:inline-block">${esc(D.benhVien)}<br>${esc(D.khoa)}</div>
  <h2>BẢNG CHẤM CÔNG</h2><p class="c">Tháng ${D.thang} năm ${D.nam}</p>
  <table><tr><th rowspan="2">TT</th><th rowspan="2">Họ và tên</th>${D.ngay.map(x => `<th${x.nghi ? ' class="n"' : ''}>${x.so}</th>`).join('')}
    <th rowspan="2">Số<br>công</th>${D.coGio ? '<th rowspan="2">Số<br>giờ</th>' : ''}<th colspan="3">Công trực</th><th rowspan="2">P</th>${D.xemHang ? '<th colspan="4">Xét ABC</th>' : ''}</tr>
  <tr>${D.ngay.map(x => `<th${x.nghi ? ' class="n"' : ''}>${x.thu}</th>`).join('')}<th>24/24</th><th>12/24</th><th>NV</th>${D.xemHang ? '<th>A</th><th>B</th><th>C</th><th>KK</th>' : ''}</tr>
  ${D.dong.map(r => `<tr><td>${r.stt}</td><td class="t">${esc(r.ten)}</td>${r.o.map((v, j) => nn(D.ngay[j], v)).join('')}
    <td><b>${esc(r.cong)}</b></td>${D.coGio ? `<td>${esc(r.gio)}</td>` : ''}<td>${truc(r.p24, r.k24)}</td><td>${truc(r.p12, r.k12)}</td><td>${r.nv}</td><td>${r.p}</td>${hang(r.hang)}</tr>`).join('')}
  <tr><td></td><td class="t"><b>Cộng</b></td>${D.ngay.map(x => nn(x, '')).join('')}<td><b>${esc(D.cong.cong)}</b></td>${D.coGio ? `<td>${esc(D.cong.gio)}</td>` : ''}
    <td>${D.cong.p24}</td><td>${D.cong.p12}</td><td>${D.cong.nv}</td><td>${D.cong.p}</td>${D.xemHang ? '<td></td><td></td><td></td><td></td>' : ''}</tr></table>
  <div class="k"><div>${D.laKhoa ? 'TRƯỞNG KHOA' : 'TRƯỞNG PHÒNG'}<p>${esc(D.nguoiXacNhan)}</p></div>
    <div><span style="font-weight:normal;font-style:italic">Dầu Tiếng, ngày ..... tháng ..... năm ${D.nam}</span><br>NGƯỜI LẬP BẢNG<p>${esc(D.nguoiLap)}</p></div></div>
  <script>setTimeout(()=>print(),300)<\/script>`);
  w.document.close();
}

window.CHAMCONG = { ve };

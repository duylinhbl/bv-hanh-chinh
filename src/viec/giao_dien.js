// Lớp giao diện màn Việc: vẽ danh sách (Việc được giao / Việc đã giao), bảng theo năm có tìm và lọc, form giao việc, chi tiết việc, gia hạn.
// Không gọi máy chủ: mọi dữ liệu qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast, khung, baoLoi } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

const me = () => A().me;
const ten = id => A().ten(id);
const conMoi = l => l === A().luot();   // người dùng chưa đổi màn trong lúc chờ mạng
const thietBi = () => ({ uid: A().uid, layViTri: A().viTri, nen: A().nen });

// 2.2.1: dòng hạn ở chi tiết việc: giờ · ngày/tháng/năm, kèm nhãn Quá hạn / Còn … (đỏ/vàng).
const veHan = h => `Hạn <b class="han-ct">${h.chu}</b>${h.con ? ` <span class="tag han-${h.muc || 'thuong'}">${h.con}</span>` : ''}`;
// ---- khối dùng chung của hai danh sách ----
const laLanhDao = () => NV.laLanhDao(me());
const chonXem = cur => !laLanhDao() ? '' : `<div class="chon2" role="tablist" aria-label="Xem việc">`
  + [['toi', 'Việc được giao'], ['giao', 'Việc đã giao']].map(([k, t]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-xem="${k}">${t}</button>`).join('') + `</div>`;
const ganChonXem = cur => $$('[data-xem]').forEach(b => b.onclick = () => { if (b.dataset.xem !== cur) A().veTab(b.dataset.xem); });
const dsThe = (ds, trong) => ds.length ? `<div class="ds">${ds.join('')}</div>` : `<div class="ds"><div class="ds-trong">${trong}</div></div>`;
const ghiLoc = (hien, xa) => `${hien} việc${xa ? `, còn ${xa} việc ở danh sách theo năm` : ''}`;
const daiSo = o => `<div class="kpi">${o.map(([n, nhan, lop]) => `<div class="${lop}"><b>${n}</b><span>${nhan}</span></div>`).join('')}</div>`;
const soDem = d => daiSo([[d.qua, 'QUÁ HẠN', 'r'], [d.homNay, 'HẠN HÔM NAY', 'a'], [d.mo, 'ĐANG XỬ LÝ', '']]);
// 2.12.0: thanh trang dùng chung cho khối Sắp đến hạn (6 thẻ/trang) và bảng theo năm (20 việc/trang).
const thanhTrang = t => t.soTrang < 2 ? '' : `<div class="trang-ds"><button type="button" class="sec" data-tr="-1"${t.trang < 2 ? ' disabled' : ''}>Trước</button>`
  + `<span>Trang ${t.trang}/${t.soTrang}</span><button type="button" class="sec" data-tr="1"${t.trang >= t.soTrang ? ' disabled' : ''}>Sau</button></div>`;
function veGan(o, ds, trong, veThe, trang = 1) {
  if (!o) return;
  const t = NV.catTrang(ds, trang, NV.TOI_DA_THE);
  o.innerHTML = dsThe(t.ds.map(veThe), trong) + thanhTrang(t);
  o.querySelectorAll('.vr[data-id]').forEach(c => c.onclick = () => chiTiet(c.dataset.id));
  o.querySelectorAll('[data-tr]').forEach(n => n.onclick = () => veGan(o, ds, trong, veThe, t.trang + +n.dataset.tr));
}
const gan = () => $$('.card[data-id],.vr[data-id]').forEach(c => c.onclick = () => chiTiet(c.dataset.id));

// ---- Việc của tôi ----
// san: dữ liệu có sẵn (bản lưu trên máy hoặc vừa lấy bằng khoi_dong) → vẽ luôn, không hỏi mạng.
async function dsToi(san, lang) {
  const l = A().luot();
  if (!san && !lang) khung().innerHTML = 'Đang tải…';
  try {
    const pst = A().push.trangThai();   // hỏi song song, không nối đuôi
    const s = await NV.moDanhSach('toi', san);
    if (!san) A().luuKhoi({ viec: s.tho.viec, ph: s.tho.ph, gh: s.tho.gh || [] });
    if (!conMoi(l) || !khung()) return;
    const { sap, xa } = NV.locGan(s.mo, 3);
    const kpi = `<div class="hero"><b>${NV.ngayHomNay()}</b></div>` + chonXem('toi') + soDem(NV.dem(s.mo));
    const theBat = await A().push.the(pst);
    if (!conMoi(l) || !khung()) return;
    khung().innerHTML = `<div class="hai"><div>${theBat}${kpi}`
      + `<div class="muc"><b>Sắp đến hạn</b><span>${ghiLoc(sap.length, xa)}</span></div>`
      + `<div id="gan"></div></div><div id="bnam"></div></div>`;
    veGan($('#gan'), sap, 'Không có việc đến hạn trong 3 ngày tới.', v => A().the({ ...v, ben: v.ph ? 'Phối hợp, chủ trì: ' + ten(v.nguoi_nhan) : v.tu_giao ? 'Tự giao' : 'Người giao: ' + ten(v.nguoi_giao) + (NV.laViecKhoa(v) ? ' · Giao ' + (v.khoa_nhan_ten || 'khoa/phòng') : '') }));
    gan(); ganChonXem('toi'); A().push.gan(); veBangNam('toi', s.ca);
  } catch (e) { if (lang) throw e; if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e); }
}

// ---- Việc tôi giao ----
async function dsGiao() {
  const l = A().luot(); khung().innerHTML = 'Đang tải…';
  try {
    const s = await NV.moDanhSach('giao');
    if (!conMoi(l) || !khung()) return;
    const con = s.ca.filter(v => v.trang_thai !== 'da_dong'), { sap, xa } = NV.locGan(con, 7);
    khung().innerHTML = `<div class="hai"><div>` + chonXem('giao') + soDem(NV.dem(con))
      + `<div class="muc"><b>Sắp đến hạn</b><span>${ghiLoc(sap.length, xa)}</span></div>`
      + `<div id="gan"></div></div><div id="bnam"></div></div>`;
    veGan($('#gan'), sap, 'Không có việc đến hạn trong 7 ngày tới.', v => A().the({ ...v, ben: NV.nhanNoiNhan(v) + NV.tenNoiNhan(v, ten) }));
    gan(); ganChonXem('giao'); veBangNam('giao', s.ca);
  } catch (e) { if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e); }
}

// Bảng cả năm, cạnh (máy tính) hoặc dưới (điện thoại) danh sách gần hạn.
// 2.3.0: ô tìm (tên việc, nội dung, người) + lọc tình trạng; đổi năm vẫn giữ điều kiện tìm.
// 2.12.0: mỗi lần chỉ lấy một trang 20 việc từ máy chủ; tìm, lọc, đổi năm thì về trang 1. ca: dữ liệu đã có, dùng khi máy chủ cũ.
function veBangNam(pv, ca) {
  const o = $('#bnam'); if (!o) return;
  const loc = { nam: null, tu: '', tt: '', trang: 1 }, l = A().luot();
  let lan = 0, cho = 0;
  o.innerHTML = `<div class="muc"><b>Danh sách việc theo năm</b><span class="mut" id="bnamdem"></span>
    <select id="nnam" aria-label="Chọn năm"></select></div>
    <div class="loc-viec"><input id="tviec" type="search" enterkeyhint="search" autocomplete="off" placeholder="Tìm theo tên việc, người thực hiện" aria-label="Tìm việc">
    <select id="lttv" aria-label="Lọc theo tình trạng">${NV.LOC_TT.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
    <div id="bnamds"><div class="ds"><div class="ds-trong">Đang tải…</div></div></div>`;
  const vung = o.querySelector('#bnamds');
  const veDs = async () => {
    const so = ++lan;
    let b;
    try { b = await NV.moTrangNam(pv, loc, ca, ten); }
    catch (e) { if (so === lan && conMoi(l) && vung.isConnected) vung.innerHTML = baoLoi(e); return; }
    if (so !== lan || !conMoi(l) || !vung.isConnected) return;   // đã có lượt hỏi mới hơn, hoặc đã đổi màn
    loc.nam = b.nam; loc.trang = b.trang;
    o.querySelector('#nnam').innerHTML = b.nams.map(y => `<option value="${y}" ${y === b.nam ? 'selected' : ''}>${y}</option>`).join('');
    const dangLoc = !!(loc.tu.trim() || loc.tt);
    o.querySelector('#bnamdem').textContent = dangLoc ? `Tìm thấy ${b.tong}/${b.tongNam} việc` : `${b.tongNam} việc${b.mo ? ', ' + b.mo + ' chưa hoàn thành' : ''}`;
    vung.innerHTML = b.ds.length ? `<div class="ds"><table class="tb tb-nam"><thead><tr><th>STT</th><th>Nội dung</th><th>Hạn hoàn thành</th><th>Tình trạng</th></tr></thead><tbody>${b.ds.map((v, i) => `<tr data-id="${v.id}"><td>${b.tu + i + 1}</td><td>${esc(v.tieu_de)}${v.ph ? ' <span class="mut">(phối hợp)</span>' : ''}${pv === 'giao' ? `<div class="mut">${esc(NV.tenNoiNhan(v, ten))}</div>` : ''}</td><td class="han${NV.qua(v) ? ' qua' : ''}">${v.han ? A().dmy(new Date(v.han)) : 'Chưa có hạn'}</td><td class="mut">${esc(A().nhanGon(v))}${v.ghCho ? ' <span class="tag amb">Đề nghị gia hạn</span>' : ''}</td></tr>`).join('')}</tbody></table></div>${thanhTrang(b)}`
      : `<div class="ds"><div class="ds-trong">${b.tongNam ? 'Không có việc phù hợp điều kiện tìm.' : 'Năm này chưa có việc.'}</div></div>`;
    vung.querySelectorAll('tr[data-id]').forEach(r => r.onclick = () => chiTiet(r.dataset.id));
    vung.querySelectorAll('[data-tr]').forEach(n => n.onclick = () => { loc.trang += +n.dataset.tr; veDs(); });
  };
  veDs();
  o.querySelector('#nnam').onchange = e => { loc.nam = +e.target.value; loc.trang = 1; veDs(); };
  o.querySelector('#tviec').oninput = e => { loc.tu = e.target.value; loc.trang = 1; clearTimeout(cho); cho = setTimeout(veDs, 300); };
  o.querySelector('#lttv').onchange = e => { loc.tt = e.target.value; loc.trang = 1; veDs(); };
}

// 2.1.1: ô chọn người phối hợp 2 bước (khoa/phòng → người), dùng chung cho form giao việc và chi tiết việc.
// khoa: khoa/phòng chọn sẵn (vừa chọn xong một người thì giữ khoa đó để chọn tiếp). chon(id, khoa) khi chọn được người.
function oChonPH(box, ds, loaiTru, khoa, chon) {
  const ks = NV.dsKhoaPH(ds, loaiTru);
  box.innerHTML = `<select id="phk" aria-label="Khoa/phòng của người phối hợp"><option value="">Chọn khoa/phòng…</option>${ks.map(k => `<option value="${esc(k.ten)}">${esc(k.ten)} (${k.so})</option>`).join('')}</select>`
    + `<select id="phn" aria-label="Người phối hợp" style="margin-top:6px" disabled><option value="">Chọn khoa/phòng trước</option></select>`;
  const k = box.querySelector('#phk'), n = box.querySelector('#phn');
  const veNguoi = () => {
    const ng = NV.nguoiTrongKhoa(ds, k.value, loaiTru);
    n.innerHTML = `<option value="">${k.value ? 'Chọn người (' + ng.length + ')…' : 'Chọn khoa/phòng trước'}</option>` + ng.map(u => `<option value="${u.id}">${esc(u.ho_ten)}${u.chuc_vu ? ' · ' + esc(u.chuc_vu) : ''}</option>`).join('');
    n.disabled = !k.value;
  };
  if (khoa && ks.some(x => x.ten === khoa)) k.value = khoa;
  veNguoi();
  k.onchange = veNguoi;
  n.onchange = () => { if (n.value) chon(n.value, k.value, n); };
}

// ---- Form giao việc ----
async function formViec() {
  const l = A().luot(), m = me(); khung().innerHTML = 'Đang tải…';
  let F0;
  try { F0 = await NV.moForm(); } catch (e) { if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e); return; }
  if (!conMoi(l) || !khung()) return;
  const ds = F0.nguoi, LV = F0.loai, nv = !NV.laLanhDao(m), KS = F0.khoa, LD = F0.lanhDao, KH = [];
  // 2.9.0: người điều hành toàn viện giao theo khoa/phòng (tick như Thành phần tham dự ở Lịch công tác), không chọn người chủ trì.
  let cheDo = F0.giaoKhoa ? 'khoa' : 'nguoi';
  const oKhoa = !F0.giaoKhoa ? '' : `<div class="f r2"><label>Giao cho</label><div class="chon2" role="tablist" aria-label="Giao cho">${[['khoa', 'Khoa/phòng'], ['nguoi', 'Một người']].map(([k, t]) => `<button type="button" role="tab" data-gc="${k}">${t}</button>`).join('')}</div></div>
  <div class="f r2" id="khbox"><label>Khoa/phòng nhận việc</label><label class="o-tick o-tv"><input id="kall" type="checkbox"> Tất cả khoa/phòng</label>
  <div class="ds-tick">${KS.map(k => `<label class="o-tick"><input type="checkbox" data-k="${k.id}"> ${esc(k.ten)}</label>`).join('')}</div>
  <div class="mut" id="kln">${esc(NV.tomTatNhanKhoa(LD, KS, KH))}</div><div class="mut">Lãnh đạo khoa/phòng theo chức danh thấy việc, cập nhật tiến độ và báo hoàn thành. Chọn nhiều khoa/phòng thì mỗi nơi nhận một việc riêng.</div></div>`;
  khung().innerHTML = `<div class="card fgiao"><div class="f r2"><label>Tên công việc</label><input id="tt"></div><div class="f r2"><label>Nội dung</label><textarea id="ms"></textarea></div>
  ${oKhoa}<div class="f" id="nnbox"><label>Người chủ trì${nv ? '' : ' (trong phạm vi khoa/phòng được phụ trách)'}</label>
  <input id="nq" placeholder="Tìm theo tên" autocomplete="off"><select id="nn"></select><div id="pcb" class="mut" style="margin-top:6px"></div></div>
  ${nv ? '' : `<div class="f r2" id="phbox"><label>Người phối hợp (không bắt buộc, tối đa ${NV.TOI_DA_PH})</label><div id="phc"></div><div id="phds" class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"></div><div class="mut">Người chủ trì báo hoàn thành. Người phối hợp xem việc và gửi ghi chú, ảnh, tệp.</div></div>`}
  <div class="f"><label>Hạn hoàn thành</label><input id="han" type="datetime-local"><div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${[['17:00 hôm nay', 0], ['Ngày mai', 1], ['3 ngày', 3], ['1 tuần', 7], ['1 tháng', 30]].map(x => `<button type="button" class="sec" data-hn="${x[1]}" style="padding:6px 10px">${x[0]}</button>`).join('')}</div></div>
  <div class="f"><label>Mức độ ưu tiên</label><select id="ut"><option value="1">Bình thường</option><option value="2">Gấp</option><option value="0">Thấp</option></select></div>
  <div class="f"><label>Loại việc</label><select id="lcv"></select><div class="mut" id="lcvb"></div></div>
  <div class="f r2"><label>Tệp đính kèm Word, Excel, PDF (không bắt buộc, tối đa 25 MB)</label><input id="tepg" type="file" accept=".doc,.docx,.xls,.xlsx,.pdf"></div>
  <div class="f r2"><button class="full" id="g"><i class="ic" data-i="gui"></i> Giao việc</button><p class="mut" id="loi"></p></div></div>`;
  // Người nhận đã bật thông báo chưa (hỏi khi đổi người, bỏ kết quả cũ nếu đã đổi tiếp).
  const pcb = async () => {
    const id = $('#nn').value, el = $('#pcb'); if (!el) return; if (!id || id === m.id) { el.textContent = ''; return; }
    const n = await NV.soMayPush(id).catch(() => null); if (!$('#nn') || $('#nn').value !== id) return;
    el.innerHTML = n > 0 ? '<i class="ic" data-i="chuong"></i> Đã bật nhận thông báo (' + n + ' thiết bị)' : '<span style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Chưa bật nhận thông báo trên thiết bị: người này không nhận được tin báo ngay. Bật tại mục Tài khoản, nút Bật thông báo.</span>';
  };
  const dien = q => {
    const ls = NV.locNguoi(ds, q), kt = NV.khoaNgan;
    $('#nn').innerHTML = ls.map(u => `<option value="${u.id}" ${u.id === m.id ? 'selected' : ''}>${esc(u.ho_ten)}${u.id === m.id ? ' (tự giao)' : ''}${kt(u) ? ' · ' + esc(kt(u)) : ''}</option>`).join('') || '<option value="">Không tìm thấy</option>';
    if (q && ls.length) $('#nn').value = ls[0].id;
  };
  const g = NV.nhomLoai(LV);
  $('#lcv').innerHTML = '<option value="">Chưa phân loại</option>' + Object.keys(g).map(n => `<optgroup label="${esc(n)}">${g[n].map(x => `<option value="${x.id}">${esc(x.ten)}</option>`).join('')}</optgroup>`).join('');
  $('#lcv').onchange = () => { const x = LV.find(y => String(y.id) === $('#lcv').value), B = NV.buocTuLoai(x) || [];
    $('#lcvb').innerHTML = B.length ? 'Quy trình ' + B.length + ' bước: ' + B.map((b, i) => (i + 1) + '. ' + esc(b.ten)).join('; ') : ''; };
  $$('[data-hn]').forEach(b => b.onclick = () => { $('#han').value = NV.hanSau(+b.dataset.hn); });
  $('#han').value = NV.hanSau(1);
  // Người phối hợp (chủ trì vẫn là MỘT người ở ô Người nhận).
  const PH = [], tenU = id => (ds.find(u => u.id === id) || {}).ho_ten || ten(id);
  let khPH = '';
  const vePH = () => {
    const c = $('#phc'); if (!c) return; const nn = $('#nn').value, i = PH.indexOf(nn); if (i >= 0) PH.splice(i, 1);
    if (NV.duPH(PH)) c.innerHTML = `<div class="mut">Đã đủ ${NV.TOI_DA_PH} người phối hợp. Bỏ bớt một người để thêm người khác.</div>`;
    else oChonPH(c, ds, [m.id, nn, ...PH], khPH, (id, kh) => { khPH = kh; if (!PH.includes(id)) PH.push(id); vePH(); });
    $('#phds').innerHTML = PH.map(id => `<button type="button" class="sec" data-bph="${id}" style="padding:4px 10px">${esc(tenU(id))} ✕</button>`).join('');
    $$('[data-bph]').forEach(b => b.onclick = () => { PH.splice(PH.indexOf(b.dataset.bph), 1); vePH(); });
  };
  dien(''); $('#nq').oninput = () => { dien($('#nq').value); pcb(); vePH(); }; $('#nn').onchange = () => { pcb(); vePH(); }; pcb(); vePH();
  const veCheDo = () => {
    $$('[data-gc]').forEach(b => { const on = b.dataset.gc === cheDo; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    if ($('#khbox')) $('#khbox').hidden = cheDo !== 'khoa';
    $('#nnbox').hidden = cheDo === 'khoa'; if ($('#phbox')) $('#phbox').hidden = cheDo === 'khoa';
  };
  const veKhoa = () => { $('#kln').textContent = NV.tomTatNhanKhoa(LD, KS, KH); $('#kall').checked = KS.length > 0 && KH.length === KS.length; };
  $$('[data-gc]').forEach(b => b.onclick = () => { cheDo = b.dataset.gc; veCheDo(); });
  $$('[data-k]').forEach(c => c.onchange = () => { NV.datKhoa(KH, c.dataset.k, c.checked); veKhoa(); });
  if ($('#kall')) $('#kall').onchange = () => { const co = $('#kall').checked; $$('[data-k]').forEach(c => { c.checked = co; NV.datKhoa(KH, c.dataset.k, co); }); veKhoa(); };
  veCheDo();
  $('#g').onclick = async () => {
    const nut = $('#g'); if (nut.disabled) return;
    const tep = $('#tepg').files[0] || null, lt = A().tep.kiem(tep); if (lt) return $('#loi').textContent = lt;
    // Chụp toàn bộ giá trị form TRƯỚC mọi await: tải tệp mất vài giây, đổi tab là các ô biến mất.
    const F = { tt: $('#tt').value.trim(), ms: $('#ms').value || null, nn: $('#nn').value, han: $('#han').value, ut: +$('#ut').value, lcv: $('#lcv').value, ph: PH.slice(), ...(cheDo === 'khoa' ? { kh: KH.slice() } : {}) };
    const loi = NV.kiemForm(F); if (loi) return $('#loi').textContent = loi;
    A().ban(nut);
    try {
      const bao = await NV.giao(F, tep, LV, A().uid, tep ? A().tep.MIME[A().tep.duoi(tep.name)] : null, A().tep.duoi);
      toast(bao); A().veTab(F.kh ? 'giao' : 'toi');
    } catch (e) { if (nut.isConnected) A().ban(nut, false); const el = $('#loi'); if (el) el.textContent = 'Không giao được: ' + (e.message || e); }
  };
}

// ---- Chi tiết việc ----
// Thẻ "Văn bản" trong chi tiết việc: danh sách văn bản soạn từ việc (ai xem được việc đều thấy, tải được Word);
// nút soạn chỉ hiện cho người nhận việc có quyền soạn văn bản từ công việc.
function theVanBan(v, nhap, q) {
  if (!q.soanVB && !(nhap || []).length) return '';
  const dong = (nhap || []).map(n => `<div class="tlm"><b>${esc(n.ten_file || n.ve_viec || 'Văn bản')}</b>
    <div class="mut">${esc(ten(n.nguoi_id))} · ${A().fmt(n.sua_luc)}${n.ten_file ? '' : ' · chưa dựng Word'}</div>
    <div>${n.ten_file ? `<a href="#" data-tnhap="${n.id}"><i class="ic" data-i="tai-ve"></i> Tải Word</a>` : ''}${q.soanVB && n.nguoi_id === me().id ? `${n.ten_file ? ' · ' : ''}<a href="#" data-snhap="${n.id}"><i class="ic" data-i="soan"></i> Sửa</a>` : ''}</div></div>`).join('');
  return `<div class="card"><label>Văn bản</label>${dong || '<p class="mut">Chưa có văn bản soạn từ công việc này.</p>'}
    ${q.soanVB ? '<button class="sec full" id="soanvb" style="margin-top:8px"><i class="ic" data-i="soan"></i> Soạn văn bản</button>' : ''}</div>`;
}
// 2.18.0: việc giao từ văn bản đến (trình lãnh đạo): thẻ văn bản kèm tệp.
function theVbd(b) {
  if (!b) return '';
  // 2.18.2: bấm tên tệp là xem ngay trong app (bộ xem của màn Văn bản đến); Tải bản gốc riêng.
  const tep = (b.tep || []).map((t, k) => { const n = NV.tenTepVbd(t); return `<div class="vbd-tep"><a href="#" data-vxem="${k}">${A().tep.bieuTuong(n)} ${esc(n)}</a> <a href="#" class="mut" data-vtai="${esc(t.file_path)}" data-xt="${esc(n)}"><i class="ic" data-i="tai-ve"></i> Tải bản gốc</a></div>`; }).join('');
  return `<div class="card"><label>Văn bản đến</label><div class="mut">${esc(NV.kyHieuVbd(b))}</div><div>${esc(b.trich_yeu)}</div>${tep}
    <a href="#" data-vbd="${b.id}"><i class="ic" data-i="xem"></i> Quá trình xử lý văn bản</a></div>`;
}
const chiTiet = id => A().moMan(() => veChiTiet(id));
const tepLink = (p, t) => `<a href="#" data-tai="${esc(p)}" data-xt="${esc(t || '')}">${A().tep.bieuTuong(t)} ${esc(t || 'Tệp đính kèm')}</a> · <a href="#" data-xp="${esc(p)}" data-xt="${esc(t || '')}"><i class="ic" data-i="xem"></i> Xem</a>`;
async function veChiTiet(id) {
  const l = A().luot();
  let d;
  try { d = await NV.moChiTiet(id); } catch (_) { d = null; }
  if (!conMoi(l) || !khung()) return;
  if (!d) { khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button><p class="mut" style="margin-top:10px">Không mở được công việc. Kiểm tra kết nối mạng; hoặc việc đã bị xóa, không còn quyền xem.</p>'; $('#lui').onclick = A().quayLai; return; }
  const { v, cn, PHs, GH, q, nhap, vbd } = d, m = me(), B = NV.dsBuoc(v), iB = B ? NV.buocDang(B) : -1, fmt = A().fmt, tag = A().tag;
  const thanhBuoc = !B ? '' : `<div class="card bsteps">${B.map((b, i) => `<div class="bs ${b.xong ? (b.bo_qua ? 'bqua' : 'xong') : i === iB ? 'dang' : ''}" data-bs="${i}"><i>${b.xong ? (b.bo_qua ? '–' : '✓') : i + 1}</i><span>${esc(b.ten)}</span>${b.luc ? `<small>${fmt(b.luc)}${b.boi ? ' · ' + esc(ten(b.boi)) : ''}</small>` : ''}${b.ghi ? `<small>${esc(b.ghi)}</small>` : ''}</div>`).join('')}</div>`;
  const cardBuoc = !B ? '' : (iB >= B.length
    ? `<div class="card" style="border-left:4px solid #15803d"><b>Đã hoàn thành ${B.length} bước.</b> <span class="mut">${v.trang_thai === 'da_dong' ? 'Việc đã hoàn thành.' : 'Chờ người giao xác nhận hoàn thành.'}</span></div>`
    : `<div class="card bnow"><div class="mut">Bước ${iB + 1}/${B.length}</div><h3>${esc(B[iB].ten)}</h3>${B[iB].goi_y ? `<p class="mut">${esc(B[iB].goi_y)}</p>` : ''}
      ${q.duocLam ? `
      <label>Kết quả thực hiện (không bắt buộc)</label><textarea id="bgc" rows="2"></textarea>
      <label><i class="ic" data-i="dinh-kem"></i> Hồ sơ kèm theo</label><input id="bdk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
      <button class="full" id="bxong">Hoàn thành bước${iB + 1 < B.length ? ', chuyển bước ' + (iB + 2) : ', báo hoàn thành'}</button>
      <button class="sec" id="bbo" style="width:100%;margin-top:6px">Bỏ qua bước</button>` : `<p class="mut">Chỉ ${NV.laViecKhoa(v) ? 'lãnh đạo khoa/phòng nhận việc' : 'người chủ trì'} hoặc người giao việc cập nhật được bước.</p>`}</div>`);
  khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><h3>${esc(v.tieu_de)}</h3>${tag(v.trang_thai)}<p>${esc(v.mo_ta || '')}</p>
  <div class="mut">Người giao: ${esc(ten(v.nguoi_giao))}<br>${NV.nhanNoiNhan(v)}${esc(NV.tenNoiNhan(v, ten))}${v.han ? '<br>' + veHan(NV.moTaHan(v)) : '<br><b style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Chưa có hạn hoàn thành</b>'}${q.doiHan ? ` · <a href="#" id="dhan"><i class="ic" data-i="cho"></i> ${v.han ? 'Đổi' : 'Đặt'} hạn</a><div id="hanbox" style="display:none;margin-top:6px"><input id="han2" type="datetime-local" aria-label="Hạn hoàn thành"> <button class="sec" id="luuhan">Lưu hạn</button></div>` : ''}${q.xinGiaHan ? ` · <a href="#" id="xgh"><i class="ic" data-i="cho"></i> Đề nghị gia hạn</a>` : ''}</div>${v.file_path ? `<p>${tepLink(v.file_path, v.file_ten)}</p>` : ''}</div>
  ${theVbd(vbd)}${thanhBuoc}${cardBuoc}${theVanBan(v, nhap, q)}
  ${q.capNhat ? `<div class="card"><label>Cập nhật tiến độ</label><select id="st" aria-label="Tình trạng"><option value="">Giữ nguyên tình trạng</option>${q.opts.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select>
  <label>Ghi chú</label><textarea id="gc"></textarea><label><i class="ic" data-i="dinh-kem"></i> Ảnh hoặc tệp Word, Excel, PDF (tối đa 25 MB)</label><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
  <button class="full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button><p class="mut">Vị trí chỉ ghi nhận khi báo hoàn thành.</p></div>` : ''}
  ${q.ghiThemBuoc ? `<div class="card"><label>Ghi chú, hồ sơ bổ sung</label><textarea id="gc" rows="2"></textarea><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf"><button class="sec full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button></div>` : ''}
  <div class="timeline">${cn.map(c => `<div class="it"><b>${esc(ten(c.nguoi_id))}</b> <span class="mut">${fmt(c.gio_bam)}</span> ${c.trang_thai ? tag(c.trang_thai) : ''}<div>${esc(c.ghi_chu || '')}</div>${c.anh_path ? `<img data-anh="${c.id}" alt="Ảnh hiện trường" loading="lazy" decoding="async" width="320" height="240" style="background:var(--line,#ddd)">` : ''}${c.file_path ? `<div>${tepLink(c.file_path, c.file_ten)}</div>` : ''}${c.co_vi_tri ? A().bando(c) : `<div class="mut" style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Không có vị trí${c.vi_tri_loi ? ': ' + esc(c.vi_tri_loi) : ''}</div>`}</div>`).join('') || '<p class="mut">Chưa có cập nhật.</p>'}</div>`;
  const the1 = () => khung().querySelector('.card');
  // 2.9.0: soạn văn bản từ công việc (màn soạn nằm ở vanban.js, nạp khi bấm).
  const moVB = f => A().moMan(() => A().moTep(['vanban.js'], () => f(window.VANBAN)));
  if ($('#soanvb')) $('#soanvb').onclick = () => moVB(VB => VB.soanChoViec({ id: v.id, tieu_de: v.tieu_de }));
  $$('[data-snhap]').forEach(a => a.onclick = e => { e.preventDefault(); moVB(VB => VB.soanChoViec({ id: v.id, tieu_de: v.tieu_de }, a.dataset.snhap)); });
  $$('[data-tnhap]').forEach(a => a.onclick = async e => {
    e.preventDefault(); if (a.getAttribute('aria-busy')) return; a.setAttribute('aria-busy', 'true');
    const r = await NV.taiVanBan(a.dataset.tnhap); a.removeAttribute('aria-busy');
    if (r.loi || !r.url) return toast(r.loi || 'Không tải được file Word'); A().taiVe(r.url, r.ten); });
  if (q.xoa) {
    const nk = cn.filter(c => c.nguoi_id !== m.id).length;
    khung().insertAdjacentHTML('beforeend', `<button class="full dng" id="xoa" style="margin-top:10px"><i class="ic" data-i="xoa"></i> Xóa công việc${NV.laQuanTri(m) && v.nguoi_giao !== m.id ? ' (quản trị)' : ''}</button>`);
    $('#xoa').onclick = async () => {
      if (!confirm('Xóa công việc và toàn bộ lịch sử cập nhật? Không khôi phục được.' + (nk ? '\n\nCó ' + nk + ' cập nhật của người khác sẽ bị xóa theo.' : ''))) return;
      A().ban($('#xoa'));
      try { await NV.xoa(id); toast('Đã xóa công việc'); A().ve(); } catch (e) { toast(e.message || 'Không xóa được'); if ($('#xoa')) A().ban($('#xoa'), false); }
    };
  }
  // 2.3.0: gia hạn. Chủ trì gửi đề nghị (hạn mới + lý do); người giao đồng ý (hạn đổi ngay) hoặc không đồng ý (kèm ý kiến).
  const hanChu = h => NV.moTaHan({ han: h, trang_thai: 'da_dong' }).chu;
  if (GH.length || q.xinGiaHan) {
    const g = q.ghCho, cu = GH.filter(x => x !== g);
    const theGH = (g ? `<b>Đề nghị gia hạn đến ${hanChu(g.han_de_nghi)}</b><div class="mut">${esc(ten(g.nguoi_xin))}, ${fmt(g.tao_luc)}. Lý do: ${esc(g.ly_do)}</div>`
      + (q.duyetGiaHan ? `<label for="ghyk">Ý kiến (bắt buộc khi không đồng ý)</label><textarea id="ghyk" rows="2"></textarea>
        <button class="full" id="ghdy">Đồng ý gia hạn</button><button class="sec" id="ghtc" style="width:100%;margin-top:6px">Không đồng ý</button>`
        : q.rutGiaHan ? `<p class="mut">Chờ ${esc(ten(v.nguoi_giao))} duyệt.</p><button class="sec" id="ghrut">Rút đề nghị</button>` : `<p class="mut">Chờ người giao duyệt.</p>`) : '')
      + (q.xinGiaHan ? `<div id="ghbox" style="display:none"><b>Đề nghị gia hạn</b><label for="ghhan">Hạn đề nghị</label><input id="ghhan" type="datetime-local">
        <label for="ghld">Lý do</label><textarea id="ghld" rows="2"></textarea><button class="full" id="ghgui">Gửi đề nghị</button></div>` : '')
      + (cu.length ? `<div class="mut" style="margin-top:6px">${cu.map(x => `Gia hạn đến ${hanChu(x.han_de_nghi)}: ${NV.TEN_GH[x.trang_thai] || x.trang_thai}${x.y_kien ? '. Ý kiến: ' + esc(x.y_kien) : ''}`).join('<br>')}</div>` : '');
    const an = !g && !cu.length;   // chỉ có ô gửi đề nghị: ẩn đến khi bấm "Đề nghị gia hạn"
    khung().querySelector('.card').insertAdjacentHTML('afterend', `<div class="card" id="giahan" style="${an ? 'display:none;' : ''}${g && q.duyetGiaHan ? 'border:2px solid var(--amb,#b45309)' : ''}">${theGH}</div>`);
    const lamGH = async (nut, viecLam, bao) => {
      if (nut.disabled) return; A().ban(nut);
      try { await viecLam(); toast(bao); veChiTiet(id); } catch (e) { if (nut.isConnected) A().ban(nut, false); toast(e.message || 'Không gửi được'); }
    };
    if ($('#xgh')) $('#xgh').onclick = e => { e.preventDefault(); $('#giahan').style.display = ''; $('#ghbox').style.display = 'block'; $('#ghhan').value = NV.oNgayGio(new Date(Math.max(Date.parse(v.han), Date.now()) + NV.NGAY).toISOString()); $('#ghld').focus(); };
    if ($('#ghgui')) $('#ghgui').onclick = () => { const han = $('#ghhan').value, ld = $('#ghld').value;
      lamGH($('#ghgui'), () => NV.xinGiaHan(v, han, ld), 'Đã gửi đề nghị gia hạn đến ' + ten(v.nguoi_giao)); };
    if ($('#ghdy')) $('#ghdy').onclick = () => { const yk = $('#ghyk').value; lamGH($('#ghdy'), () => NV.duyetGiaHan(g.id, true, yk), 'Đã đồng ý gia hạn'); };
    if ($('#ghtc')) $('#ghtc').onclick = () => { const yk = $('#ghyk').value; lamGH($('#ghtc'), () => NV.duyetGiaHan(g.id, false, yk), 'Đã gửi ý kiến không đồng ý'); };
    if ($('#ghrut')) $('#ghrut').onclick = () => { if (confirm('Rút đề nghị gia hạn?')) lamGH($('#ghrut'), () => NV.huyGiaHan(g.id), 'Đã rút đề nghị gia hạn'); };
  }
  $('#lui').onclick = A().quayLai;
  // Dòng "Phối hợp": người giao thêm/bớt được khi việc còn mở; máy chủ kiểm phạm vi và tối đa 5.
  if (PHs.length || q.suaPH) {
    // 2.1.1: trước đây ô thêm lấy người từ danh bạ lưu trên máy (có máy chỉ còn vài người nên ô trống, không thêm được).
    // Nay bấm nút mới hỏi danh sách người (viec_form, lưu 10 phút) rồi chọn khoa/phòng → người.
    const them = q.suaPH ? (NV.duPH(PHs) ? `<div class="mut" style="margin-top:6px">Đã đủ ${NV.TOI_DA_PH} người phối hợp. Bỏ bớt một người để thêm người khác.</div>`
      : `<button type="button" class="sec" id="phth" style="width:auto;margin-top:8px">+ Thêm người phối hợp</button><div id="phchon" style="margin-top:6px"></div>`) : '';
    the1().insertAdjacentHTML('beforeend', `<div class="mut" id="phx" style="margin-top:6px"><b>Phối hợp:</b> ${PHs.length ? PHs.map(p => esc(ten(p)) + (q.suaPH ? ` <a href="#" data-xph="${p}" aria-label="Bỏ ${esc(ten(p))}">✕</a>` : '')).join(', ') : 'chưa có'}${them}</div>`);
    $$('[data-xph]').forEach(a => a.onclick = async e => { e.preventDefault(); if (!confirm('Bỏ ' + ten(a.dataset.xph) + ' khỏi danh sách phối hợp?')) return;
      try { await NV.boPH(id, a.dataset.xph); toast('Đã bỏ người phối hợp'); veChiTiet(id); } catch (er) { toast('Không bỏ được: ' + er.message); } });
    if ($('#phth')) $('#phth').onclick = async () => {
      const b = $('#phth'), l2 = A().luot(); b.disabled = true; b.textContent = 'Đang tải danh sách…';
      let ds; try { ds = await NV.moChonPH(); } catch (er) { if (b.isConnected) { b.disabled = false; b.textContent = '+ Thêm người phối hợp'; } return toast('Không tải được danh sách: ' + er.message); }
      if (!conMoi(l2) || !$('#phchon')) return;
      b.remove();
      oChonPH($('#phchon'), ds, [v.nguoi_nhan, v.nguoi_giao, ...PHs], '', async (n, _kh, s2) => {
        const tenN = (ds.find(u => u.id === n) || {}).ho_ten || ten(n); s2.disabled = true;
        try { await NV.themPH(id, n, PHs); toast('Đã thêm ' + tenN + ' và gửi thông báo'); veChiTiet(id); }
        catch (er) { toast('Không thêm được: ' + er.message); if (s2.isConnected) { s2.disabled = false; s2.value = ''; } }
      });
    };
  }
  if (q.xacNhan) {
    the1().insertAdjacentHTML('afterend', `<div class="card" style="border:2px solid #2e7d4f"><b>${esc(NV.tenNoiNhan(v, ten))} đã báo hoàn thành, chờ xác nhận.</b>
      <button class="full" id="xnd">Xác nhận hoàn thành</button><button class="sec" id="xnl" style="width:100%;margin-top:6px"><i class="ic" data-i="hoan-tac"></i> Yêu cầu làm lại</button></div>`);
    const chot = async (tt, gc) => {
      const nut = [$('#xnd'), $('#xnl')]; nut.forEach(b => b.disabled = true);
      if (!await NV.chotViec(id, tt, gc, A().uid)) { nut.forEach(b => b && (b.disabled = false)); return toast('Chưa gửi được. Xem lý do ở dòng trạng thái góc trên bên phải.'); }
      toast(tt === 'da_dong' ? 'Đã xác nhận hoàn thành' : 'Đã yêu cầu làm lại'); if (tt === 'da_dong') A().ve(); else veChiTiet(id);
    };
    $('#xnd').onclick = () => chot('da_dong', 'Xác nhận hoàn thành');
    $('#xnl').onclick = () => { const g = prompt('Nội dung cần làm lại:'); if (g === null) return; chot('dang_lam', g.trim() || 'Yêu cầu làm lại'); };
  }
  // v226 (anh Linh 12/12): người nhận MỞ việc "Mới" ra xem là tính đã nhận, không cần bấm.
  // Ghi qua hàng đợi (mất mạng thì gửi sau); máy chủ báo người giao (trigger viec_da_nhan).
  if (q.nhanViec) NV.nhanViec(id, thietBi()).then(r => { if (r && conMoi(l)) toast('Đã báo nhận việc đến ' + ten(v.nguoi_giao)); }, () => {});
  const lamBuoc = async bo => {
    const nut = [$('#bxong'), $('#bbo')]; if (nut.some(x => x && x.disabled)) return; nut.forEach(x => x && (x.disabled = true));
    const ghi = $('#bgc').value, f = $('#bdk').files[0] || null;   // đọc ô TRƯỚC mọi await
    try { toast(await NV.lamBuoc(v, bo, ghi, f, thietBi())); veChiTiet(id); }
    catch (e) { nut.forEach(x => x && x.isConnected && (x.disabled = false)); toast(e.message.startsWith('Bỏ qua') ? e.message : 'Không lưu được: ' + e.message); }
  };
  if ($('#bxong')) $('#bxong').onclick = () => lamBuoc(false);
  if ($('#bbo')) $('#bbo').onclick = () => lamBuoc(true);
  $$('[data-xp]').forEach(a => a.onclick = e => { e.preventDefault(); A().xemTep(a.dataset.xp, a.dataset.xt, id); });
  $$('[data-vxem]').forEach(a => a.onclick = e => { e.preventDefault(); const t = (vbd.tep || [])[+a.dataset.vxem]; A().moTep(['vanbanden.js'], () => window.VANBANDEN.xemTep(t)); });
  $$('[data-vtai]').forEach(a => a.onclick = async e => { e.preventDefault(); const u = await NV.kyTepVbd(a.dataset.vtai, a.dataset.xt).catch(() => null); if (!u) return toast('Không tải được tệp'); location.href = u; });
  $$('[data-vbd]').forEach(a => a.onclick = e => { e.preventDefault(); A().moMan(() => A().moTep(['vanbanden.js'], () => window.VANBANDEN.veChiTiet(a.dataset.vbd))); });
  $$('[data-tai]').forEach(a => a.onclick = async e => { e.preventDefault(); if (a.getAttribute('aria-busy')) return; a.setAttribute('aria-busy', 'true');
    const u = await NV.kyTep(a.dataset.tai, a.dataset.xt).catch(() => null); a.removeAttribute('aria-busy'); if (!u) return toast('Không tải được tệp, thử lại'); location.href = u; });
  // Vẽ ngay; ảnh ký link 1 lượt rồi gắn vào sau.
  const anh = cn.filter(c => c.anh_path);
  if (anh.length) NV.kyAnh(anh.map(c => c.anh_path)).then(ds => { if (!conMoi(l)) return;
    ds.forEach((r, i) => { const im = r && r.signedUrl && document.querySelector('img[data-anh="' + anh[i].id + '"]'); if (im) { im.src = r.signedUrl; im.removeAttribute('width'); im.removeAttribute('height'); im.style.background = ''; } }); }).catch(() => {});
  if ($('#gui')) $('#gui').onclick = () => guiCapNhat(id);
  if ($('#dhan')) {
    $('#dhan').onclick = e => { e.preventDefault(); $('#hanbox').style.display = 'block'; $('#han2').value = NV.oNgayGio(v.han); };
    $('#luuhan').onclick = async () => { try { await NV.doiHan(id, $('#han2').value); toast('Đã lưu hạn hoàn thành'); veChiTiet(id); } catch (e) { toast(/^(Chọn hạn|Hạn mới đã qua)/.test(e.message) ? e.message : 'Không lưu được hạn: ' + e.message); } };
  }
}

async function guiCapNhat(id) {
  const b = $('#gui');
  // Đọc ô nhập TRƯỚC mọi await: chờ GPS mà người dùng bấm Quay lại là ô biến mất (loi_app #29).
  const f = $('#dk').files[0] || null, st = $('#st'), gc = $('#gc');
  const lt = NV.laAnh(f) ? null : A().tep.kiem(f); if (lt) return toast(lt);
  const o = { trangThai: (st && st.value) || null, ghiChu: (gc && gc.value.trim()) || null, f };
  if (!o.ghiChu && !f && !o.trangThai) return toast('Chưa nhập nội dung cập nhật');
  A().ban(b);
  try { toast(await NV.capNhat(id, o, thietBi())); } catch (e) { toast(e.message || 'Không gửi được'); }
  if (b.isConnected) A().ban(b, false);
  veChiTiet(id);
}

window.VIEC = { dsToi, dsGiao, formViec, chiTiet, veChiTiet };

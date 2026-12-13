// Lớp giao diện màn Việc: vẽ danh sách (Của tôi / Tôi giao), bảng cả năm, form giao việc, chi tiết việc.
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
const laLanhDao = () => me().vai_tro !== 'nhan_vien';
const chonXem = cur => !laLanhDao() ? '' : `<div class="chon2" role="tablist" aria-label="Xem việc">`
  + [['toi', 'Của tôi'], ['giao', 'Tôi giao']].map(([k, t]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-xem="${k}">${t}</button>`).join('') + `</div>`;
const ganChonXem = cur => $$('[data-xem]').forEach(b => b.onclick = () => { if (b.dataset.xem !== cur) A().veTab(b.dataset.xem); });
const dsThe = (ds, trong) => ds.length ? `<div class="ds">${ds.join('')}</div>` : `<div class="ds"><div class="ds-trong">${trong}</div></div>`;
const ghiLoc = (hien, xa) => `${hien} việc${xa ? ` · +${xa} việc nữa ở danh sách năm` : ''}`;
const daiSo = o => `<div class="kpi">${o.map(([n, nhan, lop]) => `<div class="${lop}"><b>${n}</b><span>${nhan}</span></div>`).join('')}</div>`;
const soDem = d => daiSo([[d.qua, 'QUÁ HẠN', 'r'], [d.homNay, 'HÔM NAY', 'a'], [d.mo, 'ĐANG MỞ', '']]);
const gan = () => $$('.card[data-id],.vr[data-id]').forEach(c => c.onclick = () => chiTiet(c.dataset.id));

// ---- Việc của tôi ----
// san: dữ liệu có sẵn (bản lưu trên máy hoặc vừa lấy bằng khoi_dong) → vẽ luôn, không hỏi mạng.
async function dsToi(san, lang) {
  const l = A().luot();
  if (!san && !lang) khung().innerHTML = 'Đang tải…';
  try {
    const pst = A().push.trangThai();   // hỏi song song, không nối đuôi
    const s = await NV.moDanhSach('toi', san);
    if (!san) A().luuKhoi({ viec: s.tho.viec, ph: s.tho.ph });
    if (!conMoi(l) || !khung()) return;
    const { sap, xa } = NV.locGan(s.mo, 3), m = me();
    const kpi = `<div class="hero"><b>${NV.loiChao(new Date().getHours())}, ${esc(NV.tenGoi(m.ho_ten))}</b></div>` + chonXem('toi') + soDem(NV.dem(s.mo));
    const theBat = await A().push.the(pst);
    if (!conMoi(l) || !khung()) return;
    khung().innerHTML = `<div class="hai"><div>${theBat}${kpi}`
      + `<div class="muc"><b>Cần làm</b><span>${ghiLoc(sap.length, xa)}</span></div>`
      + dsThe(sap.map(v => A().the({ ...v, ben: v.ph ? 'Phối hợp · chủ trì ' + ten(v.nguoi_nhan) : v.tu_giao ? 'Tự giao' : 'Giao bởi ' + ten(v.nguoi_giao) })), 'Không có việc nào tới hạn trong 3 ngày.')
      + `</div><div id="bnam"></div></div>`;
    gan(); ganChonXem('toi'); A().push.gan(); veBangNam('toi', null, s.ca);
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
      + `<div class="muc"><b>Sắp tới hạn</b><span>${ghiLoc(sap.length, xa)}</span></div>`
      + dsThe(sap.map(v => A().the({ ...v, ben: ten(v.nguoi_nhan) })), 'Không có việc nào tới hạn trong 7 ngày.')
      + `</div><div id="bnam"></div></div>`;
    gan(); ganChonXem('giao'); veBangNam('giao', null, s.ca);
  } catch (e) { if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e); }
}

// Bảng cả năm, cạnh (máy tính) hoặc dưới (điện thoại) danh sách gần hạn. Dùng lại dữ liệu đã có, không hỏi lại.
function veBangNam(pv, nam, data) {
  const o = $('#bnam'); if (!o) return;
  const b = NV.bangNam(data, nam);
  o.innerHTML = `<div class="muc"><b>Việc trong năm</b><span class="mut">${b.ds.length} việc${b.mo ? ', ' + b.mo + ' đang mở' : ''}</span>
    <select id="nnam" aria-label="Chọn năm">${b.nams.map(y => `<option value="${y}" ${y === b.nam ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
    ${b.ds.length ? `<div class="ds"><table class="tb tb-nam"><thead><tr><th>STT</th><th>Nội dung</th><th>Đến hạn</th><th>Tình trạng</th></tr></thead><tbody>${b.ds.map((v, i) => `<tr data-id="${v.id}"><td>${i + 1}</td><td>${esc(v.tieu_de)}${v.ph ? ' <span class="mut">(phối hợp)</span>' : ''}${pv === 'giao' ? `<div class="mut">${esc(ten(v.nguoi_nhan))}</div>` : ''}</td><td class="han${NV.qua(v) ? ' qua' : ''}">${v.han ? A().dmy(new Date(v.han)) : 'chưa có'}</td><td class="mut">${esc(A().nhanGon(v))}</td></tr>`).join('')}</tbody></table></div>` : '<div class="ds"><div class="ds-trong">Năm này chưa có việc nào.</div></div>'}`;
  const nsel = o.querySelector('#nnam'); if (nsel) nsel.onchange = () => veBangNam(pv, +nsel.value, data);
  o.querySelectorAll('tr[data-id]').forEach(r => r.onclick = () => chiTiet(r.dataset.id));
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
  const ds = F0.nguoi, LV = F0.loai, nv = m.vai_tro === 'nhan_vien';
  khung().innerHTML = `<div class="card fgiao"><div class="f r2"><label>Việc cần làm</label><input id="tt"></div><div class="f r2"><label>Mô tả</label><textarea id="ms"></textarea></div>
  <div class="f"><label>Người nhận ${nv ? '' : '(chỉ hiện người trong khoa/phòng bạn phụ trách)'}</label>
  <input id="nq" placeholder="Gõ tên để lọc…" autocomplete="off"><select id="nn"></select><div id="pcb" class="mut" style="margin-top:6px"></div></div>
  ${nv ? '' : `<div class="f r2"><label>Người phối hợp (không bắt buộc, tối đa ${NV.TOI_DA_PH})</label><div id="phc"></div><div id="phds" class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"></div><div class="mut">Người nhận ở trên là người chủ trì, báo hoàn thành. Người phối hợp xem được việc và gửi ghi chú, ảnh, file.</div></div>`}
  <div class="f"><label>Hạn</label><input id="han" type="datetime-local"><div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${[['Hôm nay 17h', 0], ['Ngày mai', 1], ['3 ngày', 3], ['1 tuần', 7], ['1 tháng', 30]].map(x => `<button type="button" class="sec" data-hn="${x[1]}" style="padding:6px 10px">${x[0]}</button>`).join('')}</div></div>
  <div class="f"><label>Mức độ</label><select id="ut"><option value="1">Thường</option><option value="2">Gấp</option><option value="0">Thấp</option></select></div>
  <div class="f"><label>Loại việc</label><select id="lcv"></select><div class="mut" id="lcvb"></div></div>
  <div class="f r2"><label>Đính kèm file Word / Excel / PDF (không bắt buộc, tối đa 25 MB)</label><input id="tepg" type="file" accept=".doc,.docx,.xls,.xlsx,.pdf"></div>
  <div class="f r2"><button class="full" id="g"><i class="ic" data-i="gui"></i> Giao việc</button><p class="mut" id="loi"></p></div></div>`;
  // Người nhận đã bật thông báo chưa (hỏi khi đổi người, bỏ kết quả cũ nếu đã đổi tiếp).
  const pcb = async () => {
    const id = $('#nn').value, el = $('#pcb'); if (!el) return; if (!id || id === m.id) { el.textContent = ''; return; }
    const n = await NV.soMayPush(id).catch(() => null); if (!$('#nn') || $('#nn').value !== id) return;
    el.innerHTML = n > 0 ? '<i class="ic" data-i="chuong"></i> Người này đã bật thông báo (' + n + ' máy)' : '<span style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Người này chưa bật thông báo trên máy, nên sẽ không có tin báo ngay. Hãy nhắc họ mở app → tab "Tôi" → bật thông báo.</span>';
  };
  const dien = q => {
    const ls = NV.locNguoi(ds, q), kt = NV.khoaNgan;
    $('#nn').innerHTML = ls.map(u => `<option value="${u.id}" ${u.id === m.id ? 'selected' : ''}>${esc(u.ho_ten)}${u.id === m.id ? ' (tôi)' : ''}${kt(u) ? ' · ' + esc(kt(u)) : ''}</option>`).join('') || '<option value="">Không có ai khớp</option>';
    if (q && ls.length) $('#nn').value = ls[0].id;
  };
  const g = NV.nhomLoai(LV);
  $('#lcv').innerHTML = '<option value="">— Chưa xếp loại —</option>' + Object.keys(g).map(n => `<optgroup label="${esc(n)}">${g[n].map(x => `<option value="${x.id}">${esc(x.ten)}</option>`).join('')}</optgroup>`).join('');
  $('#lcv').onchange = () => { const x = LV.find(y => String(y.id) === $('#lcv').value), B = NV.buocTuLoai(x) || [];
    $('#lcvb').innerHTML = B.length ? 'Việc này sẽ chạy theo ' + B.length + ' bước: ' + B.map((b, i) => (i + 1) + '. ' + esc(b.ten)).join(' → ') : ''; };
  $$('[data-hn]').forEach(b => b.onclick = () => { $('#han').value = NV.hanSau(+b.dataset.hn); });
  $('#han').value = NV.hanSau(1);
  // Người phối hợp (chủ trì vẫn là MỘT người ở ô Người nhận).
  const PH = [], tenU = id => (ds.find(u => u.id === id) || {}).ho_ten || ten(id);
  let khPH = '';
  const vePH = () => {
    const c = $('#phc'); if (!c) return; const nn = $('#nn').value, i = PH.indexOf(nn); if (i >= 0) PH.splice(i, 1);
    if (NV.duPH(PH)) c.innerHTML = `<div class="mut">Đã đủ ${NV.TOI_DA_PH} người phối hợp (tối đa ${NV.TOI_DA_PH}). Bỏ bớt một người để thêm người khác.</div>`;
    else oChonPH(c, ds, [m.id, nn, ...PH], khPH, (id, kh) => { khPH = kh; if (!PH.includes(id)) PH.push(id); vePH(); });
    $('#phds').innerHTML = PH.map(id => `<button type="button" class="sec" data-bph="${id}" style="padding:4px 10px">${esc(tenU(id))} ✕</button>`).join('');
    $$('[data-bph]').forEach(b => b.onclick = () => { PH.splice(PH.indexOf(b.dataset.bph), 1); vePH(); });
  };
  dien(''); $('#nq').oninput = () => { dien($('#nq').value); pcb(); vePH(); }; $('#nn').onchange = () => { pcb(); vePH(); }; pcb(); vePH();
  $('#g').onclick = async () => {
    const nut = $('#g'); if (nut.disabled) return;
    const tep = $('#tepg').files[0] || null, lt = A().tep.kiem(tep); if (lt) return $('#loi').textContent = lt;
    // Chụp toàn bộ giá trị form TRƯỚC mọi await: tải tệp mất vài giây, đổi tab là các ô biến mất.
    const F = { tt: $('#tt').value.trim(), ms: $('#ms').value || null, nn: $('#nn').value, han: $('#han').value, ut: +$('#ut').value, lcv: $('#lcv').value, ph: PH.slice() };
    const loi = NV.kiemForm(F); if (loi) return $('#loi').textContent = loi;
    A().ban(nut);
    try {
      const bao = await NV.giao(F, tep, LV, A().uid, tep ? A().tep.MIME[A().tep.duoi(tep.name)] : null, A().tep.duoi);
      toast(bao); A().veTab('toi');
    } catch (e) { if (nut.isConnected) A().ban(nut, false); const el = $('#loi'); if (el) el.textContent = 'Không giao được: ' + (e.message || e); }
  };
}

// ---- Chi tiết việc ----
const chiTiet = id => A().moMan(() => veChiTiet(id));
const tepLink = (p, t) => `<a href="#" data-tai="${esc(p)}" data-xt="${esc(t || '')}">${A().tep.bieuTuong(t)} ${esc(t || 'Tệp đính kèm')}</a> · <a href="#" data-xp="${esc(p)}" data-xt="${esc(t || '')}"><i class="ic" data-i="xem"></i> Xem</a>`;
async function veChiTiet(id) {
  const l = A().luot();
  let d;
  try { d = await NV.moChiTiet(id); } catch (_) { d = null; }
  if (!conMoi(l) || !khung()) return;
  if (!d) { khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button><p class="mut" style="margin-top:10px">Không mở được việc này: mạng chập chờn, hoặc việc đã bị xoá/không còn quyền xem. Bấm Quay lại rồi thử lại.</p>'; $('#lui').onclick = A().quayLai; return; }
  const { v, cn, PHs, q } = d, m = me(), B = NV.dsBuoc(v), iB = B ? NV.buocDang(B) : -1, fmt = A().fmt, tag = A().tag;
  const thanhBuoc = !B ? '' : `<div class="card bsteps">${B.map((b, i) => `<div class="bs ${b.xong ? (b.bo_qua ? 'bqua' : 'xong') : i === iB ? 'dang' : ''}" data-bs="${i}"><i>${b.xong ? (b.bo_qua ? '⤼' : '✓') : i + 1}</i><span>${esc(b.ten)}</span>${b.luc ? `<small>${fmt(b.luc)}${b.boi ? ' · ' + esc(ten(b.boi)) : ''}</small>` : ''}${b.ghi ? `<small>${esc(b.ghi)}</small>` : ''}</div>`).join('')}</div>`;
  const cardBuoc = !B ? '' : (iB >= B.length
    ? `<div class="card" style="border-left:4px solid #15803d"><b>✓ Đã xong cả ${B.length} bước.</b> <span class="mut">${v.trang_thai === 'da_dong' ? 'Việc đã đóng.' : 'Đang chờ người giao xác nhận đóng việc.'}</span></div>`
    : `<div class="card bnow"><div class="mut">Bước ${iB + 1}/${B.length}</div><h3>${esc(B[iB].ten)}</h3>${B[iB].goi_y ? `<p class="mut">${esc(B[iB].goi_y)}</p>` : ''}
      ${q.duocLam ? `${B[iB].nut === 'ai' ? '<button class="full" id="bai"><i class="ic" data-i="ai"></i> Làm bước này cùng AI</button>' : B[iB].nut === 'doi_chieu' ? '<button class="full" id="bdc"><i class="ic" data-i="tim"></i> Đối chiếu báo cáo với hồ sơ</button>' : ''}
      <label>Ghi lại kết quả bước này (không bắt buộc)</label><textarea id="bgc" rows="2"></textarea>
      <label><i class="ic" data-i="dinh-kem"></i> Hồ sơ của bước này</label><input id="bdk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
      <button class="full" id="bxong">✓ Xong bước này${iB + 1 < B.length ? ', sang bước ' + (iB + 2) : ', báo hoàn thành'}</button>
      <button class="sec" id="bbo" style="width:100%;margin-top:6px">⤼ Bỏ qua bước này</button>` : '<p class="mut">Chỉ người nhận hoặc người giao việc mới ghi được bước.</p>'}</div>`);
  khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><h3>${esc(v.tieu_de)}</h3>${tag(v.trang_thai)}<p>${esc(v.mo_ta || '')}</p>
  <div class="mut">Giao: ${esc(ten(v.nguoi_giao))} → ${esc(ten(v.nguoi_nhan))}${PHs.length ? ' (chủ trì)' : ''}${v.han ? '<br>' + veHan(NV.moTaHan(v)) : '<br><b style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Chưa có hạn nên app không nhắc được</b>'}${q.doiHan ? ` · <a href="#" id="dhan"><i class="ic" data-i="cho"></i> ${v.han ? 'Đổi' : 'Đặt'} hạn</a><div id="hanbox" style="display:none;margin-top:6px"><input id="han2" type="datetime-local"> <button class="sec" id="luuhan">Lưu hạn</button></div>` : ''}</div>${v.file_path ? `<p>${tepLink(v.file_path, v.file_ten)}</p>` : ''}</div>
  ${thanhBuoc}${cardBuoc}
  ${q.capNhat ? `<div class="card"><label>Cập nhật hiện trạng</label><select id="st"><option value="">Giữ nguyên trạng thái</option>${q.opts.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select>
  <label>Ghi chú</label><textarea id="gc"></textarea><label><i class="ic" data-i="dinh-kem"></i> Ảnh hoặc file Word / Excel / PDF (chụp ảnh tại chỗ hoặc chọn file, tối đa 25 MB)</label><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
  <button class="full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button><p class="mut">Vị trí GPS chỉ lấy khi báo hoàn thành.</p></div>` : ''}
  ${q.ghiThemBuoc ? `<div class="card"><label>Ghi chú thêm / gửi hồ sơ ngoài các bước</label><textarea id="gc" rows="2"></textarea><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf"><button class="sec full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button></div>` : ''}
  <div class="timeline">${cn.map(c => `<div class="it"><b>${esc(ten(c.nguoi_id))}</b> <span class="mut">${fmt(c.gio_bam)}</span> ${c.trang_thai ? tag(c.trang_thai) : ''}<div>${esc(c.ghi_chu || '')}</div>${c.anh_path ? `<img data-anh="${c.id}" alt="Ảnh hiện trường" loading="lazy" decoding="async" width="320" height="240" style="background:var(--line,#ddd)">` : ''}${c.file_path ? `<div>${tepLink(c.file_path, c.file_ten)}</div>` : ''}${c.co_vi_tri ? A().bando(c) : `<div class="mut" style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Không có vị trí${c.vi_tri_loi ? ': ' + esc(c.vi_tri_loi) : ''}</div>`}</div>`).join('') || '<p class="mut">Chưa có cập nhật.</p>'}</div>`;
  const the1 = () => khung().querySelector('.card');
  if (q.xoa) {
    const nk = cn.filter(c => c.nguoi_id !== m.id).length;
    khung().insertAdjacentHTML('beforeend', `<button class="full dng" id="xoa" style="margin-top:10px"><i class="ic" data-i="xoa"></i> Xóa việc này${m.la_quan_tri && v.nguoi_giao !== m.id ? ' (quản trị)' : ''}</button>`);
    $('#xoa').onclick = async () => {
      if (!confirm('Xóa vĩnh viễn việc này cùng lịch sử cập nhật?' + (nk ? '\n\nViệc này đã có ' + nk + ' cập nhật của người khác, xóa là mất luôn.' : ''))) return;
      A().ban($('#xoa'));
      try { await NV.xoa(id); toast('Đã xóa'); A().ve(); } catch (e) { toast(e.message || 'Lỗi'); if ($('#xoa')) A().ban($('#xoa'), false); }
    };
  }
  $('#lui').onclick = A().quayLai;
  // Dòng "Phối hợp": người giao thêm/bớt được khi việc còn mở; máy chủ kiểm phạm vi và tối đa 5.
  if (PHs.length || q.suaPH) {
    // 2.1.1: trước đây ô thêm lấy người từ danh bạ lưu trên máy (có máy chỉ còn vài người nên ô trống, không thêm được).
    // Nay bấm nút mới hỏi danh sách người (viec_form, lưu 10 phút) rồi chọn khoa/phòng → người.
    const them = q.suaPH ? (NV.duPH(PHs) ? `<div class="mut" style="margin-top:6px">Đã đủ ${NV.TOI_DA_PH} người phối hợp (tối đa ${NV.TOI_DA_PH}). Bỏ bớt một người để thêm người khác.</div>`
      : `<button type="button" class="sec" id="phth" style="width:auto;margin-top:8px">+ Thêm người phối hợp</button><div id="phchon" style="margin-top:6px"></div>`) : '';
    the1().insertAdjacentHTML('beforeend', `<div class="mut" id="phx" style="margin-top:6px"><b>Phối hợp:</b> ${PHs.length ? PHs.map(p => esc(ten(p)) + (q.suaPH ? ` <a href="#" data-xph="${p}" aria-label="Bỏ ${esc(ten(p))}">✕</a>` : '')).join(', ') : 'chưa có'}${them}</div>`);
    $$('[data-xph]').forEach(a => a.onclick = async e => { e.preventDefault(); if (!confirm('Bỏ ' + ten(a.dataset.xph) + ' khỏi danh sách phối hợp?')) return;
      try { await NV.boPH(id, a.dataset.xph); toast('Đã bỏ'); veChiTiet(id); } catch (er) { toast('Không bỏ được: ' + er.message); } });
    if ($('#phth')) $('#phth').onclick = async () => {
      const b = $('#phth'), l2 = A().luot(); b.disabled = true; b.textContent = 'Đang tải danh sách…';
      let ds; try { ds = await NV.moChonPH(); } catch (er) { if (b.isConnected) { b.disabled = false; b.textContent = '+ Thêm người phối hợp'; } return toast('Chưa tải được danh sách người: ' + er.message); }
      if (!conMoi(l2) || !$('#phchon')) return;
      b.remove();
      oChonPH($('#phchon'), ds, [v.nguoi_nhan, v.nguoi_giao, ...PHs], '', async (n, _kh, s2) => {
        const tenN = (ds.find(u => u.id === n) || {}).ho_ten || ten(n); s2.disabled = true;
        try { await NV.themPH(id, n, PHs); toast('Đã thêm ' + tenN + ', app đã báo cho họ'); veChiTiet(id); }
        catch (er) { toast('Không thêm được: ' + er.message); if (s2.isConnected) { s2.disabled = false; s2.value = ''; } }
      });
    };
  }
  if (q.soanAI) { the1().insertAdjacentHTML('beforeend', '<button class="sec" id="tlmo" style="width:auto;margin-top:8px"><i class="ic" data-i="ai"></i> Soạn văn bản cùng AI</button>'); $('#tlmo').onclick = () => A().troLy(id); }
  if (q.xacNhan) {
    the1().insertAdjacentHTML('afterend', `<div class="card" style="border:2px solid #2e7d4f"><b>${esc(ten(v.nguoi_nhan))} đã báo hoàn thành, chờ xác nhận.</b>
      <button class="full" id="xnd">✓ Xác nhận, đóng việc</button><button class="sec" id="xnl" style="width:100%;margin-top:6px"><i class="ic" data-i="hoan-tac"></i> Chưa đạt, yêu cầu làm lại</button></div>`);
    const chot = async (tt, gc) => {
      const nut = [$('#xnd'), $('#xnl')]; nut.forEach(b => b.disabled = true);
      if (!await NV.chotViec(id, tt, gc, A().uid)) { nut.forEach(b => b && (b.disabled = false)); return toast('Chưa gửi được, bấm dòng chữ góc trên bên phải để xem lý do'); }
      toast(tt === 'da_dong' ? 'Đã đóng việc' : 'Đã trả lại để làm lại'); if (tt === 'da_dong') A().ve(); else veChiTiet(id);
    };
    $('#xnd').onclick = () => chot('da_dong', 'Đã xem và xác nhận hoàn thành');
    $('#xnl').onclick = () => { const g = prompt('Cần làm lại điểm nào? (ghi ngắn để người nhận biết)'); if (g === null) return; chot('dang_lam', g.trim() || 'Chưa đạt, làm lại'); };
  }
  // v226 (anh Linh 12/12): người nhận MỞ việc "Mới" ra xem là tính đã nhận, không cần bấm.
  // Ghi qua hàng đợi (mất mạng thì gửi sau); máy chủ báo người giao (trigger viec_da_nhan).
  if (q.nhanViec) NV.nhanViec(id, thietBi()).then(r => { if (r && conMoi(l)) toast('Đã báo ' + ten(v.nguoi_giao) + ': bạn đã nhận việc'); }, () => {});
  if ($('#bai')) $('#bai').onclick = () => A().troLy(id);
  if ($('#bdc')) $('#bdc').onclick = () => { const t = NV.baoCaoWord(v, cn); if (!t) return toast('Chưa có báo cáo Word nào trong việc này để đối chiếu'); A().doiChieuUI(id, t.file_path); };
  const lamBuoc = async bo => {
    const nut = [$('#bxong'), $('#bbo')]; if (nut.some(x => x && x.disabled)) return; nut.forEach(x => x && (x.disabled = true));
    const ghi = $('#bgc').value, f = $('#bdk').files[0] || null;   // đọc ô TRƯỚC mọi await
    try { toast(await NV.lamBuoc(v, bo, ghi, f, thietBi())); veChiTiet(id); }
    catch (e) { nut.forEach(x => x && x.isConnected && (x.disabled = false)); toast(e.message.startsWith('Bỏ qua') ? e.message : 'Không lưu được: ' + e.message); }
  };
  if ($('#bxong')) $('#bxong').onclick = () => lamBuoc(false);
  if ($('#bbo')) $('#bbo').onclick = () => lamBuoc(true);
  $$('[data-xp]').forEach(a => a.onclick = e => { e.preventDefault(); A().xemTep(a.dataset.xp, a.dataset.xt, id); });
  $$('[data-tai]').forEach(a => a.onclick = async e => { e.preventDefault(); if (a.getAttribute('aria-busy')) return; a.setAttribute('aria-busy', 'true');
    const u = await NV.kyTep(a.dataset.tai, a.dataset.xt).catch(() => null); a.removeAttribute('aria-busy'); if (!u) return toast('Không lấy được file, thử lại'); location.href = u; });
  // Vẽ ngay; ảnh ký link 1 lượt rồi gắn vào sau.
  const anh = cn.filter(c => c.anh_path);
  if (anh.length) NV.kyAnh(anh.map(c => c.anh_path)).then(ds => { if (!conMoi(l)) return;
    ds.forEach((r, i) => { const im = r && r.signedUrl && document.querySelector('img[data-anh="' + anh[i].id + '"]'); if (im) { im.src = r.signedUrl; im.removeAttribute('width'); im.removeAttribute('height'); im.style.background = ''; } }); }).catch(() => {});
  if ($('#gui')) $('#gui').onclick = () => guiCapNhat(id);
  if ($('#dhan')) {
    $('#dhan').onclick = e => { e.preventDefault(); $('#hanbox').style.display = 'block'; $('#han2').value = NV.oNgayGio(v.han); };
    $('#luuhan').onclick = async () => { try { await NV.doiHan(id, $('#han2').value); toast('Đã lưu hạn, app sẽ nhắc đúng hẹn'); veChiTiet(id); } catch (e) { toast(e.message === 'Chọn hạn' ? e.message : 'Không lưu được hạn: ' + e.message); } };
  }
}

async function guiCapNhat(id) {
  const b = $('#gui');
  // Đọc ô nhập TRƯỚC mọi await: chờ GPS mà người dùng bấm Quay lại là ô biến mất (loi_app #29).
  const f = $('#dk').files[0] || null, st = $('#st'), gc = $('#gc');
  const lt = NV.laAnh(f) ? null : A().tep.kiem(f); if (lt) return toast(lt);
  const o = { trangThai: (st && st.value) || null, ghiChu: (gc && gc.value.trim()) || null, f };
  if (!o.ghiChu && !f && !o.trangThai) return toast('Chưa có nội dung');
  A().ban(b);
  try { toast(await NV.capNhat(id, o, thietBi())); } catch (e) { toast(e.message || 'Lỗi'); }
  if (b.isConnected) A().ban(b, false);
  veChiTiet(id);
}

window.VIEC = { dsToi, dsGiao, formViec, chiTiet, veChiTiet };

// LỚP GIAO DIỆN — Lịch trực. Chỉ vẽ và bắt thao tác; mọi luật và dữ liệu đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import * as NVK from './nghiep_vu_kiem.js';
import { $, $$, esc, toast, hop, khung, baoLoi, veLoi, moMan, quayLai as lui } from '../chung/khung.js';
import { TH, pd, dm, homNay, add } from '../chung/ngay.js';

const thuNgay = n => `${TH[pd(n).getDay()]} ${dm(n)}${NV.tenLe(n) ? ' (' + NV.tenLe(n) + ')' : ''}`;
const nutKy = k => k.trang_thai === 'nhap' ? '<span class="tag amb">Nháp</span>' : '<span class="tag grn">Đã công bố</span>';
const quayLai = '<button class="sec" id="lui">← Quay lại</button>';
let S = null;   // trạng thái màn chính lần mở gần nhất

// ---------- Màn chính ----------
async function ve() {
  khung().innerHTML = 'Đang tải…';
  try {
    const s = S = await NV.moManHinh(), vtn = NV.danhBa().tenViTri;
    if (!khung()) return;
    khung().innerHTML = donNghiHtml(s) + doiHtml(s, vtn) + `<div class="luoi l2"><div class="card"><h3>Ca trực sắp tới</h3>${s.caCuaToi.map(r => `<div class="row" style="justify-content:space-between;padding:4px 0"><b>${thuNgay(r.ngay)}</b><span>${esc(NV.moTaCa(r.vi_tri_id, r.thu_tu))} ${r.ngay > s.hom ? `<button class="sec" style="padding:4px 10px;font-size:13px" data-dt="${r.ngay}|${r.vi_tri_id}|${r.thu_tu}"><i class="ic" data-i="lam-moi"></i> Đổi trực</button>` : ''}</span></div>`).join('') || '<p class="mut">Chưa có ca nào được công bố.</p>'}</div>
    <div class="card"><h3>Lịch trực toàn viện</h3>${s.ky.map(k => `<div class="row" style="justify-content:space-between;padding:6px 0"><span>${dm(k.tu_ngay)} – ${dm(k.den_ngay)} ${nutKy(k)}</span><span><button class="sec" data-xem="${k.id}"><i class="ic" data-i="xem"></i> Xem</button> ${s.duocXep ? `<button data-sua="${k.id}"><i class="ic" data-i="soan"></i> Sửa</button>` : ''} ${s.laQT ? `<button class="dng" data-xoa="${k.id}"><i class="ic" data-i="xoa"></i> Xóa</button>` : ''}</span></div>`).join('') || '<p class="mut">Chưa có kỳ lịch.</p>'}
    ${s.duocXep ? '<button class="full" id="moiky"><i class="ic" data-i="lich"></i> Tạo kỳ lịch mới</button>' : ''}
    ${NV.suaNhomDuoc() ? '<button class="sec full" id="nhomtua" style="margin-top:8px"><i class="ic" data-i="nguoi"></i> Nhóm tua trực</button>' : ''}
    ${s.lapNghi ? '<button class="sec full" id="nghiphep" style="margin-top:8px"><i class="ic" data-i="lich"></i> Nghỉ phép</button>' : ''}</div></div>`;
    ganDoi(); ganDonNghi();
    // v224: mỗi màn con là một bước lịch sử, phím Back về lại màn chính Lịch trực.
    $$('[data-dt]').forEach(b => b.onclick = () => moMan(() => formDoi(b.dataset.dt)));
    const kmap = Object.fromEntries(s.ky.map(k => [k.id, k]));
    $$('[data-xem]').forEach(b => b.onclick = () => moMan(() => xem(kmap[b.dataset.xem])));
    $$('[data-sua]').forEach(b => b.onclick = () => moMan(() => soan(kmap[b.dataset.sua])));
    $$('[data-xoa]').forEach(b => b.onclick = () => xoaKy(kmap[b.dataset.xoa]));
    if ($('#moiky')) $('#moiky').onclick = () => moMan(() => kyMoi(s.ky));
    if ($('#nhomtua')) $('#nhomtua').onclick = () => moMan(() => manNhom());
    if ($('#nghiphep')) $('#nghiphep').onclick = () => moMan(() => formDonNghi(s));
  } catch (e) { veLoi(e); }
}

/* ---------- Nhóm tua trực ----------
   Khoa tự sắp xếp lại người trong tua, không phải báo KHTH sửa hộ (anh Duy Linh 14/12). */
async function manNhom() {
  khung().innerHTML = 'Đang tải…';
  try {
    const g = await NV.moNhom(), vtn = NV.danhBa().tenViTri;
    if (!khung()) return;
    if (!g.viTri.length) { khung().innerHTML = `${quayLai}<div class="card" style="margin-top:10px"><p class="mut">Không có vị trí trực nào thuộc khoa này.</p></div>`; $('#lui').onclick = lui; return; }
    khung().innerHTML = `${quayLai}
    <div class="card" style="margin-top:10px"><h3>Nhóm tua trực</h3></div>
    ${g.viTri.map(v => `<div class="card"><h3>${esc(v.ten)}<span class="mut" style="font-weight:400;font-size:13px"> · mỗi ca ${v.so_nguoi} người</span></h3>
      ${(g.nhomTheoViTri[v.id] || []).map(n => `<div class="row" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)">
        <span><b>${esc(n.ten)}</b><br><span class="mut">${esc((n.thanh_vien || []).map(i => NV.hoTen(i)).join(', '))}</span></span>
        <span><button class="sec" data-sn="${n.id}"><i class="ic" data-i="soan"></i> Sửa</button>
        <button class="dng" data-xn="${n.id}"><i class="ic" data-i="xoa"></i> Xóa</button></span></div>`).join('')
      || '<p class="mut">Chưa có nhóm tua nào.</p>'}
      <button class="sec full" data-tn="${v.id}" style="margin-top:8px"><i class="ic" data-i="them"></i> Thêm nhóm</button></div>`).join('')}`;
    $('#lui').onclick = lui;
    const nmap = {};
    g.viTri.forEach(v => (g.nhomTheoViTri[v.id] || []).forEach(n => { nmap[n.id] = n; }));
    $$('[data-tn]').forEach(b => b.onclick = () => moMan(() => formNhom(null, +b.dataset.tn)));
    $$('[data-sn]').forEach(b => b.onclick = () => moMan(() => formNhom(nmap[b.dataset.sn], nmap[b.dataset.sn].vi_tri_id)));
    $$('[data-xn]').forEach(b => b.onclick = async () => {
      const n = nmap[b.dataset.xn];
      if (!await hop(`Xóa nhóm ${n.ten}?`, ['Lịch trực đã công bố giữ nguyên, chỉ bỏ khuôn xếp nhanh.'],
        [['Quay lại', 'sec', false], ['Xóa', 'dng', true]])) return;
      try { await NV.xoaNhom(n.id); toast('Đã xóa nhóm'); manNhom(); } catch (e) { toast(e.message); }
    });
  } catch (e) { veLoi(e); }
}

function formNhom(n, viTriId) {
  const vt = NV.danhBa().VT.find(v => v.id === viTriId);
  const uv = NV.ungVienNhom(vt);
  const dang = (n && n.thanh_vien) || [];
  const o = i => `<select data-tv="${i}"><option value="">—</option>${uv.map(p => `<option value="${p.id}" ${dang[i] === p.id ? 'selected' : ''}>${esc(p.ho_ten)}${p.khoa ? ' · ' + esc(NV.khoaNgan(p.khoa)) : ''}</option>`).join('')}</select>`;
  khung().innerHTML = `${quayLai}<div class="card" style="margin-top:10px">
    <h3>${n ? 'Sửa nhóm' : 'Thêm nhóm'} · ${esc(vt.ten)}</h3>
    <label for="ntn">Tên nhóm</label><input id="ntn" value="${n ? esc(n.ten) : ''}" placeholder="N1">
    <label>Người trong tua (tối đa ${vt.so_nguoi})</label>
    ${Array.from({ length: vt.so_nguoi }, (_, i) => o(i)).join('')}
    <button class="full" id="nluu">Lưu</button><p class="mut" id="loi"></p></div>`;
  $('#lui').onclick = lui;
  $('#nluu').onclick = async () => {
    // $$ trả về NodeList — KHÔNG có .map, phải trải ra mảng trước.
    const b = $('#nluu'), ten = $('#ntn').value, ids = [...$$('[data-tv]')].map(s => s.value).filter(Boolean);
    $('#loi').textContent = '';
    try {
      b.disabled = true;
      await NV.luuNhom(n ? n.id : null, viTriId, ten, ids);
      toast(n ? 'Đã lưu nhóm' : 'Đã thêm nhóm');
      lui();
    } catch (e) { $('#loi').textContent = e.message; } finally { b.disabled = false; }
  };
}

// ---------- Đổi trực ----------
const caTxt = (n, v, tt) => n ? `${thuNgay(n)} · ${NV.moTaCa(v, tt)}` : '';
function doiHtml(s, vtn) {
  if (!s.doi.length) return '';
  const ht = id => esc(NV.hoTen(id));
  const cards = s.doi.map(x => {
    const t = NV.TRANG_THAI_DOI[x.trang_thai] || [x.trang_thai, ''];
    const act = NV.hanhDongDoi(x, s.toiId, s.duocXep);
    return `<div class="card" style="border-left:5px solid var(--gold)"><div class="row" style="justify-content:space-between"><b><i class="ic" data-i="lam-moi"></i> ${ht(x.nguoi_a)} đổi với ${ht(x.nguoi_b)}</b><span class="tag ${t[1]}">${t[0]}</span></div>
      <div class="mut">${ht(x.nguoi_a)}: ${esc(caTxt(x.ngay_a, x.vt_a, x.tt_a))}<br>${x.ngay_b ? ht(x.nguoi_b) + ': ' + esc(caTxt(x.ngay_b, x.vt_b, x.tt_b)) : ht(x.nguoi_b) + ' trực thay (không trả ca)'}${x.ly_do ? '<br>Lý do: ' + esc(x.ly_do) : ''}${x.y_kien_tu_choi ? '<br><span style="color:var(--red)">' + esc(x.y_kien_tu_choi) + '</span>' : ''}</div>
      ${act.length ? `<div class="row" style="margin-top:8px">${act.map(a => `<button class="${a[2]}" data-da="${a[0]}|${x.id}">${a[1]}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
  return `<div class="card" style="padding:10px 12px 2px"><h3>Đổi trực</h3>${cards}</div>`;
}
function ganDoi() {
  $$('[data-da]').forEach(b => b.onclick = async () => {
    const [ma, id] = b.dataset.da.split('|');
    let yKien = null;
    if (ma.endsWith('0')) yKien = prompt('Lý do (không bắt buộc):') || null;
    if (ma === 'k1' && !confirm('Duyệt đổi trực? Lịch trực được cập nhật ngay; lãnh đạo khoa/phòng và Ban Giám đốc nhận thông báo.')) return;
    if (ma === 'h' && !confirm('Hủy đề nghị đổi trực này?')) return;
    b.disabled = true;
    try { await NV.xuLyDoi(ma, id, yKien); } catch (e) { b.disabled = false; return toast('Lỗi: ' + e.message); }
    toast('Đã ghi nhận'); ve();
  });
}
function formDoi(key) {
  const [ng, vt, tt] = key.split('|'), me = S.toiId;
  khung().innerHTML = `${quayLai}<div class="card" style="margin-top:10px"><h3><i class="ic" data-i="lam-moi"></i> Đổi trực</h3>
   <div class="mut">Ca hiện tại: <b>${thuNgay(ng)} · ${esc(NV.moTaCa(vt, tt))}</b></div>
   <label>Đổi với ai</label><input id="nq" placeholder="Gõ tên để lọc…" autocomplete="off"><select id="nb"></select>
   <label>Ca nhận lại (của người được đề nghị)</label><select id="cb"></select>
   <label>Lý do</label><textarea id="ld"></textarea>
   <button class="full" id="gd"><i class="ic" data-i="gui"></i> Gửi đề nghị đổi trực</button><p class="mut">${esc(NV.QUY_TRINH_DOI)}</p><p class="mut" id="loi"></p></div>`;
  let luot = 0;
  const caB = async () => {
    const b = $('#nb').value, l = ++luot;
    const thay = `<option value="${NV.CA_TRUC_THAY}">Không đổi lại (trực thay)</option>`;
    $('#cb').innerHTML = '<option value="">— Chọn —</option>' + thay;
    if (!b) return;
    let ds = [];
    try { ds = await NV.caSapToi(b); } catch (e) { return toast('Lỗi: ' + e.message); }
    if (l !== luot || !$('#cb')) return;   // đã chọn người khác / đã rời màn
    $('#cb').innerHTML = '<option value="">— Chọn —</option>' + ds.map(r => `<option value="${r.ngay}|${r.vi_tri_id}|${r.thu_tu}">${thuNgay(r.ngay)} · ${esc(NV.moTaCa(r.vi_tri_id, r.thu_tu))}</option>`).join('') + thay;
  };
  const dien = q => {
    const l = NV.nguoiDoiDuoc(q, me);
    $('#nb').innerHTML = l.map(p => `<option value="${p.id}">${esc(p.ho_ten)}${p.khoa ? ' · ' + esc(NV.khoaNgan(p.khoa)) : ''}${p.nam_sinh ? ' · ' + p.nam_sinh : ''}</option>`).join('') || '<option value="">Không tìm thấy</option>';
    if (q && l.length) $('#nb').value = l[0].id;
    caB();
  };
  $('#nq').oninput = () => dien($('#nq').value); $('#nb').onchange = caB; dien('');
  $('#lui').onclick = lui;
  $('#gd').onclick = async () => {
    const nguoiB = $('#nb').value, caNhan = $('#cb').value, lyDo = $('#ld').value;   // đọc hết ô trước khi chờ máy chủ
    if (!nguoiB) return $('#loi').textContent = 'Chọn người đổi';
    if (!caNhan) return $('#loi').textContent = 'Chọn ca nhận lại';
    $('#gd').disabled = true;
    try { await NV.guiDoi(key, nguoiB, caNhan, lyDo); }
    catch (e) { if ($('#gd')) { $('#gd').disabled = false; $('#loi').textContent = e.message; } return; }
    toast('Đã gửi đề nghị đổi trực'); lui();
  };
}

// Nhãn nhỏ trên ô chọn người (Trực chính, Trực phụ); vị trí không đặt tên ô thì không có nhãn.
const nhanO = (vtId, i) => { const t = NV.tenO(vtId, i); return t ? `<div class="mut" style="font-size:13px;margin-top:4px">${esc(t)}</div>` : ''; };

// ---------- Đơn nghỉ (2.14.0) ----------
function donNghiHtml(s) {
  if (!s.coDonNghi) return '';
  const chon = s.dsThangDon.map(t => `<option value="${t}"${t === s.thangDon ? ' selected' : ''}>${NV.tenThang(t)}</option>`).join('');
  return `<div class="card" style="padding:10px 12px 2px"><div class="row" style="justify-content:space-between"><h3>Đơn nghỉ</h3>
    <select id="dnthang" style="width:auto">${chon}</select></div><div id="dnds">${dsDonHtml(s)}</div></div>`;
}
function dsDonHtml(s) {
  const ht = id => esc(NV.hoTen(id));
  if (!s.donNghi.length) return '<p class="mut">Không có đơn.</p>';
  return s.donNghi.map(x => {
    const t = NV.TRANG_THAI_DN[x.trang_thai] || [x.trang_thai, ''], act = NV.hanhDongDon(x, s.toiId);
    const dong = [...NV.dongCaDon(x).map(esc), x.ly_do ? 'Lý do: ' + esc(x.ly_do) : '', 'Người lập: ' + ht(x.nguoi_lap),
      x.y_kien_tu_choi ? '<span style="color:var(--red)">' + esc(x.y_kien_tu_choi) + '</span>' : ''].filter(Boolean);
    return `<div class="card" style="border-left:5px solid var(--gold)"><div class="row" style="justify-content:space-between"><b><i class="ic" data-i="lich"></i> ${esc(NV.moTaDon(x))}</b><span class="tag ${t[1]}">${t[0]}</span></div>
      <div class="mut">${dong.join('<br>')}</div>
      ${act.length ? `<div class="row" style="margin-top:8px">${act.map(a => `<button class="${a[2]}" data-np="${a[0]}|${x.id}">${a[1]}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
}
// 1.0.0: đổi tháng thì chỉ vẽ lại danh sách đơn.
async function veDon(thang) {
  try { Object.assign(S, await NV.donNghiThang(thang)); } catch (e) { return toast('Lỗi: ' + e.message); }
  if (!$('#dnds')) return;
  $('#dnds').innerHTML = dsDonHtml(S); ganDonNghi();
}
function ganDonNghi() {
  if ($('#dnthang')) $('#dnthang').onchange = e => veDon(e.target.value);
  $$('[data-np]').forEach(b => b.onclick = async () => {
    const [ma, id] = b.dataset.np.split('|');
    let yKien = null;
    if (ma.endsWith('0')) yKien = prompt('Lý do (không bắt buộc):') || null;
    if (ma === 'x1' && !confirm('Xác nhận đổi lịch trực?')) return;
    if (ma === 'h' && !confirm('Hủy đơn này?')) return;
    b.disabled = true;
    try { await NV.xuLyDon(ma, id, yKien); } catch (e) { b.disabled = false; return toast('Lỗi: ' + e.message); }
    toast(ma === 'x1' ? 'Đã đổi lịch' : 'Đã ghi nhận');
    if (S && S.thangDon !== NV.dauThang(S.hom)) veDon(S.thangDon); else ve();
  });
}
function formDonNghi(s) {
  const dsNguoi = NV.nguoiNghiDuoc(s.toiId), mai = add(homNay(), 1);
  khung().innerHTML = `${quayLai}<div class="card" style="margin-top:10px"><h3><i class="ic" data-i="lich"></i> Nghỉ phép</h3>
   <label>Người nghỉ</label><select id="npng"><option value="">Chọn</option>${dsNguoi.map(p => `<option value="${p.id}">${esc(p.ho_ten)}</option>`).join('')}</select>
   <label>Loại nghỉ</label><select id="nplo">${s.loaiNghi.map(l => `<option value="${esc(l.ma)}">${esc(l.ten)}</option>`).join('')}</select>
   <label>Từ ngày</label><input id="nptu" type="date" value="${mai}">
   <label>Đến ngày</label><input id="npden" type="date" value="${mai}">
   <label>Lý do</label><input id="npld" maxlength="300"></div>
   <div id="npca"></div>
   <div class="card"><button class="full" id="npgui"><i class="ic" data-i="gui"></i> Gửi</button><p class="mut" id="loi"></p></div>`;
  $('#lui').onclick = lui;
  let F = null, luot = 0;   // F: {nguoiNghi, tu, den, mAll, goc, m} của lần chọn gần nhất; null khi đang tải
  const veBang = async () => {
    const nguoiNghi = $('#npng').value, tu = $('#nptu').value, den = $('#npden').value, l = ++luot;
    F = null; $('#loi').textContent = ''; $('#npca').innerHTML = '';
    if (!nguoiNghi || !tu || !den || den < tu) return;
    $('#npca').innerHTML = '<div class="card">Đang tải…</div>';
    let mAll; try { mAll = await NV.moCaDon(tu, den); } catch (e) { if (l === luot && $('#npca')) $('#npca').innerHTML = baoLoi(e); return; }
    if (l !== luot || !$('#npca')) return;   // đã đổi lựa chọn / đã rời màn
    const ca = NV.caCuaNguoiNghi(mAll, nguoiNghi, tu, den, homNay(), s.ky), b = NV.bangDon(mAll, ca, nguoiNghi);
    F = { nguoiNghi, tu, den, mAll, goc: b.goc, m: NV.goiYDon(b.m, b.goc, ca, nguoiNghi) };
    const o = (vt, k) => `<option value="">Trống</option>${NV.nguoiThayDuoc(vt, F.m[k], nguoiNghi, s.toiId).map(p => `<option value="${p.id}"${p.id === F.m[k] ? ' selected' : ''}>${esc(NV.tenNgan(p.id))}</option>`).join('')}`;
    $('#npca').innerHTML = ca.map(([vtId, ds]) => {
      const vt = NV.viTri(vtId);
      return ds.map(n => `<div class="card"><h3>${esc(vt.ten)} · ${thuNgay(n)}</h3>${Array.from({ length: vt.so_nguoi }, (_, i) => {
        const k = `${n}|${vtId}|${i}`;
        return nhanO(vtId, i) + `<select data-npk="${k}" style="margin-bottom:4px">${o(vt, k)}</select>`;
      }).join('')}</div>`).join('');
    }).join('');
    $$('[data-npk]').forEach(x => x.onchange = () => { F.m[x.dataset.npk] = x.value || null; });
  };
  ['#npng', '#nptu', '#npden'].forEach(id => { $(id).onchange = veBang; });
  $('#npgui').onclick = async () => {
    const nut = $('#npgui'), g = { nguoiNghi: $('#npng').value, loai: $('#nplo').value, tu: $('#nptu').value, den: $('#npden').value, lyDo: $('#npld').value };
    if (!F) { $('#loi').textContent = NV.kiemDon(g) || 'Đang tải lịch trực'; return; }
    const f = { ...F, ...g, m: { ...F.m } };
    const loi = NV.kiemDon(f);
    if (loi) { $('#loi').textContent = loi; return; }
    const cb = NV.canhBaoDon(f.mAll, f.m);
    if (cb.length && !await hop('Sai quy tắc trực', cb.map(([n, w]) => `${thuNgay(n)}: ${w.join(' · ')}`),
      [['Quay lại', 'sec', false], ['Vẫn gửi', '', true]])) return;
    $('#loi').textContent = ''; nut.disabled = true;
    try { await NV.guiDon(f); }
    catch (e) { if ($('#npgui')) { $('#npgui').disabled = false; $('#loi').textContent = e.message; } return; }
    toast('Đã gửi'); lui();
  };
}

// ---------- Kỳ lịch ----------
async function xoaKy(ky) {
  if (!confirm(`Xóa kỳ lịch ${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)} cùng toàn bộ phân công trong kỳ? Không khôi phục được.`)) return;
  try { await NV.xoaKy(ky); } catch (e) { return toast('Lỗi: ' + e.message); }
  toast('Đã xóa kỳ lịch'); ve();
}
function kyMoi(ds) {
  const g = NV.kyMoiMacDinh(ds);
  khung().innerHTML = `${quayLai}<div class="card" style="margin-top:10px"><label>Từ ngày (thường là thứ Hai)</label><input id="tu" type="date" value="${g.tu}"><label>Đến ngày</label><input id="den" type="date" value="${g.den}"><button class="full" id="tao"><i class="ic" data-i="lich"></i> Tạo kỳ lịch</button><p class="mut" id="loi"></p></div>`;
  $('#lui').onclick = lui;
  $('#tao').onclick = async () => {
    const tu = $('#tu').value, den = $('#den').value, loi = NVK.loiKy(tu, den, ds);
    if (loi) { $('#loi').textContent = loi; return; }
    $('#tao').disabled = true;
    let ky; try { ky = await NV.taoKy(tu, den); } catch (e) { if ($('#tao')) { $('#tao').disabled = false; $('#loi').textContent = e.message; } return; }
    soan(ky);
  };
}

// ---------- Soạn lịch ----------
async function soan(ky) {
  khung().innerHTML = 'Đang tải…';
  let m, m0, gc;
  try { [m, gc] = await Promise.all([NV.moKy(ky), NV.nghiTrongKy(ky)]); } catch (e) { veLoi(e); return; }
  if (!khung()) return;
  m0 = { ...m };
  const C = NV.danhBa(), dsNgay = NV.days(ky.tu_ngay, ky.den_ngay);
  let tatca = false;
  const opt = (vt, cur) => {
    const o = p => `<option value="${p.id}" ${p.id === cur ? 'selected' : ''}>${esc(NV.tenNgan(p.id))} · ${esc(NV.khoaNgan(p.khoa))}${p.nam_sinh ? ' · ' + p.nam_sinh : ''}${p.khong_truc ? ' (không trực)' : ''}</option>`;
    // 2.23.2: ô CBVC làm ngày ghi được người ngoài danh sách (người thuê ngoài, không tính công).
    const ngoai = vt.nhom === 'cbvc' ? (NV.laNgoai(cur) && cur !== '~' ? `<option value="${esc(cur)}" selected>${esc(NV.tenNgoai(cur))} (ngoài danh sách)</option>` : '') + '<option value="~">Người ngoài danh sách…</option>' : '';
    return `<option value="">Trống</option>${ngoai}${NV.ungVien(vt, cur, tatca).map(o).join('')}`;
  };
  const nhomOpt = (v, n) => {
    const cur = Array.from({ length: v.so_nguoi }, (_, i) => m[`${n}|${v.id}|${i}`] || '').join(',');
    return '<option value="">Chọn nhóm</option>' + NV.nhomCuaViTri(v.id).map(g => {
      const ds = g.thanh_vien.slice(0, v.so_nguoi);
      return `<option value="${g.id}" ${ds.join(',') === cur ? 'selected' : ''}>${esc(g.ten)} · NT ${esc(C.NAME[ds[0]] || '?')}: ${esc(ds.map(i => C.NAME[i] || '?').join(', '))}</option>`;
    }).join('');
  };
  const oNgay = (n, loc) => NV.viTriTrongNgay(n).filter(loc).map(v => `<label>${esc(v.ten)}</label>` + (NV.nhomCuaViTri(v.id) ? `<select data-g="${n}|${v.id}" style="margin-bottom:4px">${nhomOpt(v, n)}</select>` : '') + Array.from({ length: v.so_nguoi }, (_, i) => nhanO(v.id, i) + `<select data-k="${n}|${v.id}|${i}" style="margin-bottom:4px">${opt(v, m[`${n}|${v.id}|${i}`])}</select>` + (v.nhom === 'cbvc' ? `<input data-ngoai="${n}|${v.id}|${i}" maxlength="40" placeholder="Họ tên" style="display:none;margin-bottom:4px">` : '')).join('')).join('');
  // 2.23.2: trực báo cáo hiện trong thẻ ngày (chỉ đọc); xếp ở thẻ Trực báo cáo phía trên.
  const vbc = NV.viTriBaoCao();
  const bcNgay = n => { const ds = vbc ? Array.from({ length: vbc.so_nguoi }, (_, i) => m[`${n}|${vbc.id}|${i}`]).filter(Boolean) : []; return ds.length ? `<label>${esc(vbc.ten)}</label><div style="margin-bottom:4px">${esc(ds.map(id => NV.tenNgan(id)).join(', '))}</div>` : ''; };
  const bcThe = () => {
    if (!vbc) return '';
    const ds = NV.tomTatBaoCao(m, dsNgay), mo = p => `<option value="${p.id}">${esc(NV.tenNgan(p.id))} · ${esc(NV.khoaNgan(p.khoa))}</option>`, ung = NV.ungVien(vbc, null, true);
    return `<div class="card"><h3>${esc(vbc.ten)}</h3>${ds.map(x => `<div>Từ ${dm(x.tu)} đến ${dm(x.den)}: ${esc(x.ids.map(id => NV.tenNgan(id)).join(', '))}</div>`).join('')}
      <div class="row"><div><label>Từ ngày</label><input id="bctu" type="date" min="${ky.tu_ngay}" max="${ky.den_ngay}" value="${ky.tu_ngay}"></div><div><label>Đến ngày</label><input id="bcden" type="date" min="${ky.tu_ngay}" max="${ky.den_ngay}" value="${ky.den_ngay}"></div></div>
      ${Array.from({ length: vbc.so_nguoi }, (_, i) => `<select data-bc="${i}" style="margin-bottom:4px"><option value="">Trống</option>${ung.map(mo).join('')}</select>`).join('')}
      <div class="row"><button class="sec" id="bcdien">Ghi</button><button class="sec" id="bcbo">Bỏ các ngày này</button></div></div>`;
  };
  // 2.15.0: ghi chú nghỉ phép đặt trên phần CBVC làm ngày; ngày không ai nghỉ thì không có dòng.
  const gcSoan = n => gc[n] ? `<label>Ghi chú</label><div style="margin-bottom:4px">${esc(gc[n])}</div>` : '';
  const setCell = (key, id) => {
    m[key] = id || null; const el = document.querySelector(`[data-k="${key}"]`); if (!el) return;
    if (id && ![...el.options].some(o => o.value === id)) { const o = document.createElement('option'); o.value = id; o.textContent = NV.tenNgan(id); el.appendChild(o); }
    el.value = id || '';
  };
  const dung = () => {
    khung().innerHTML = `${quayLai}
    <div class="card" style="margin-top:10px"><h3>${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)} ${nutKy(ky)}</h3>
    <div class="row"><button class="sec" id="cp"><i class="ic" data-i="bang"></i> Sao chép từ kỳ trước</button><button class="sec" id="in"><i class="ic" data-i="in"></i> In</button></div>
    <label style="font-weight:400;margin-top:8px"><input id="ta" type="checkbox" style="width:auto" ${tatca ? 'checked' : ''}> Hiện toàn bộ nhân sự</label></div>
    ${bcThe()}
    ${dsNgay.map(n => `<div class="card ngay" data-n="${n}"><h3>${thuNgay(n)}<span class="loisl"></span></h3>${oNgay(n, v => v.nhom !== 'cbvc')}${bcNgay(n)}${gcSoan(n)}${oNgay(n, v => v.nhom === 'cbvc')}</div>`).join('')}
    <div class="card"><button class="full" id="luu">Lưu</button>${ky.trang_thai === 'nhap' ? '<button class="full" id="cb"><i class="ic" data-i="loa"></i> Công bố lịch</button>' : ''}<p class="mut" id="loi"></p></div>`;
    /* Cảnh báo quy tắc trực hiện bằng POPUP ngay lúc chọn sai, không phải dòng chữ đỏ
       dưới thẻ ngày — anh Linh 08/12: "hiện popup ra luôn chứ ko ghi 1 dòng chữ đỏ,
       chả ai xem cả". Thẻ ngày chỉ còn viền đỏ + số lỗi để lúc cuộn lại biết ngày nào còn sai. */
    const canh = n => [...NVK.loiNghiNgay(m, NV.nghiDaNap(), C, n, homNay()), ...NV.canhBao(m, n)];
    const wr = () => $$('[data-n]').forEach(c => {
      const w = canh(c.dataset.n);
      c.classList.toggle('coloi', w.length > 0);
      const b = c.querySelector('.loisl'); if (b) b.textContent = w.length || '';
    });
    const baoNgay = async (n, cu) => {
      const moi = canh(n).filter(x => !cu.includes(x));
      if (moi.length) await hop(`Sai quy tắc trực: ${thuNgay(n)}`, moi, [['OK', '', true]]);
    };
    $$('[data-k]').forEach(s => s.onchange = async () => {
      const n = s.dataset.k.split('|')[0], cu = canh(n), o = $(`[data-ngoai="${s.dataset.k}"]`);
      if (s.value === '~' && o) { o.style.display = ''; o.value = ''; o.focus(); m[s.dataset.k] = null; return; }
      if (o) o.style.display = 'none';
      m[s.dataset.k] = s.value || null; NV.tuDong(m, s.dataset.k).forEach(([k, id]) => setCell(k, id)); wr(); await baoNgay(n, cu);
    });
    // 2.23.2: gõ tên người ngoài danh sách, rời ô thì ghi vào lịch (lưu khi bấm Lưu).
    $$('[data-ngoai]').forEach(o => o.onchange = () => {
      const k = o.dataset.ngoai, t = o.value.trim();
      m[k] = t ? '~' + t : null;
      if (t) { o.style.display = 'none'; const sl = $(`[data-k="${k}"]`); sl.innerHTML = opt(C.VT.find(v => v.id === +k.split('|')[1]), m[k]); }
    });
    if ($('#bcdien')) {
      const ghi = ids => {
        const tu = $('#bctu').value, den = $('#bcden').value;
        if (!tu || !den || den < tu) { $('#loi').textContent = 'Chọn từ ngày, đến ngày trực báo cáo'; return; }
        if (ids && !ids.some(Boolean)) { $('#loi').textContent = 'Chọn người trực báo cáo'; return; }
        m = NV.dienBaoCao(m, tu, den, ids || [], dsNgay); dung();
      };
      $('#bcdien').onclick = () => ghi([...$$('[data-bc]')].map(x => x.value));
      $('#bcbo').onclick = () => ghi(null);
    }
    $$('[data-g]').forEach(s => s.onchange = async () => {
      const [n, vt] = s.dataset.g.split('|'), v = C.VT.find(x => x.id === +vt), g = (NV.nhomCuaViTri(vt) || []).find(x => String(x.id) === s.value);
      const cu = canh(n);
      for (let i = 0; i < v.so_nguoi; i++) setCell(`${n}|${vt}|${i}`, g ? g.thanh_vien[i] : null);
      wr(); await baoNgay(n, cu);
    });
    wr();
    $('#lui').onclick = lui;
    $('#ta').onchange = () => { tatca = $('#ta').checked; dung(); };
    $('#in').onclick = () => inLich(ky, m, gc);
    $('#cp').onclick = async () => {
      let src; try { src = await NV.chepTuKyTruoc(ky); } catch (e) { return toast('Lỗi: ' + e.message); }
      if (!src) return toast('Chưa có kỳ trước');
      m = src; dung(); toast('Đã sao chép. Kiểm tra lại rồi bấm Lưu');
    };
    const nut = () => [$('#luu'), $('#cb')].filter(Boolean);
    const sv = async () => {
      if (nut().some(b => b.disabled)) return false;
      const chan = NVK.loiXep(m, NV.nghiDaNap(), C, homNay());
      if (chan.length) { await hop(`Còn ${chan.length} ca không xếp được`, chan, [['OK', '', true]]); return false; }
      $('#loi').textContent = ''; nut().forEach(b => b.disabled = true);
      try {
        const bao = await NV.luuKy(ky, m0, m);
        m0 = { ...m }; toast(bao ? `Đã lưu và gửi thông báo đến ${bao} người có thay đổi` : 'Đã lưu'); return true;
      } catch (e) { if ($('#loi')) $('#loi').textContent = 'Không lưu được: ' + e.message; return false; }
      finally { nut().forEach(b => b.disabled = false); }
    };
    $('#luu').onclick = sv;
    if ($('#cb')) $('#cb').onclick = async () => {
      const xau = NV.ngaySai(m, dsNgay);
      if (xau.length) {
        const ds = xau.map(n => `${thuNgay(n)}: ${NV.canhBao(m, n).join(' · ')}`);
        if (!await hop(`Còn ${xau.length} ngày sai quy tắc trực`, ds,
          [['Quay lại', 'sec', false], ['Vẫn công bố', '', true]])) return;
      }
      if (!await sv()) return;
      try { await NV.congBo(ky); } catch (e) { if ($('#loi')) $('#loi').textContent = e.message; return; }
      ky.trang_thai = 'cong_bo'; toast('Đã công bố và gửi thông báo đến người có ca'); lui();
    };
  };
  dung();
}

// ---------- Xem (chỉ đọc) ----------
async function xem(ky) {
  khung().innerHTML = 'Đang tải…';
  let m, gc; try { [m, gc] = await Promise.all([NV.moKy(ky), NV.nghiTrongKy(ky)]); } catch (e) { veLoi(e); return; }
  if (!khung()) return;
  const C = NV.danhBa();
  khung().innerHTML = `${quayLai}<div class="card" style="margin-top:10px"><h3>${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)}</h3><button class="sec" id="in"><i class="ic" data-i="in"></i> In / lưu PDF</button></div>` +
    NV.days(ky.tu_ngay, ky.den_ngay).map(n => `<div class="card"><h3>${thuNgay(n)}</h3>${C.VT.filter(v => v.nhom === 'truc' || v.nhom === 'bao_cao' || (v.nhom === 'cbvc' && NV.coLamNgay(n))).map(v => { const l = [0, 1, 2].map(i => [i, m[`${n}|${v.id}|${i}`]]).filter(([, id]) => id).map(([i, id]) => NV.nguoiTrongO(v.id, i, id)).join(', '); return l ? `<div class="row" style="justify-content:space-between"><span class="mut">${esc(v.ten)}</span><span>${esc(l)}</span></div>` : ''; }).join('')}${gc[n] ? `<div class="row" style="justify-content:space-between"><span class="mut">Ghi chú</span><span>${esc(gc[n])}</span></div>` : ''}</div>`).join('');
  $('#lui').onclick = lui; $('#in').onclick = () => inLich(ky, m, gc);
}

// ---------- In đúng mẫu ----------
function inLich(ky, m, gc = {}) {
  const C = NV.danhBa(), ds = NV.days(ky.tu_ngay, ky.den_ngay), cols = C.VT.filter(v => v.nhom === 'truc');
  const cell = (n, v) => [0, 1, 2].map(i => m[`${n}|${v.id}|${i}`]).filter(Boolean).map((id, i) => NV.nhomCuaViTri(v.id) && i === 0 ? `<b>${esc(NV.tenNgan(id))}</b>` : esc(NV.tenNgan(id))).join('<br>');
  const cb = C.VT.filter(v => v.nhom === 'cbvc');
  const rows = ds.map((n, i) => (i && i % 7 === 0 ? `<tr class="sp"><td colspan="${2 + cols.length}"></td></tr>` : '') + `<tr><td>${TH[pd(n).getDay()]}</td><td>${dm(n)}</td>${cols.map(v => `<td>${cell(n, v)}</td>`).join('')}</tr>`).join('');
  // 2.23.2: CBVC làm ngày in cả ngày lễ, Tết (kèm tên ngày lễ); trực báo cáo in theo khoảng ngày.
  const cbr = ds.filter(n => NV.coLamNgay(n)).map(n => `<tr><td>${TH[pd(n).getDay()]}</td><td>${dm(n)}${NV.tenLe(n) ? ' (' + esc(NV.tenLe(n)) + ')' : ''}</td>${cb.map(v => `<td>${cell(n, v)}</td>`).join('')}</tr>`).join('');
  // 2.23.3: như mẫu lịch Tết: dưới "* CBVC LÀM NGÀY:" ghi nghỉ phép theo khoảng ngày, rồi trực báo cáo, rồi bảng việc.
  const vbc = NV.viTriBaoCao(), dong = t => `<p style="margin:2px 0">- ${esc(t)}</p>`;
  const bcr = NV.nghiTheoKhoang(NV.nghiDaNap()).map(x => dong(NV.dongNghi(x))).join('')
    + (vbc ? NV.tomTatBaoCao(m, ds).map(x => dong(`${vbc.ten} (Từ ${NV.khoangNgay(x.tu, x.den)}): ${x.ids.map(id => NV.tenNghi(id)).join(', ')}`)).join('') : '');
  const w = window.open('', '_blank'); if (!w) return toast('Trình duyệt chặn cửa sổ in');
  const nam = s => pd(s).getFullYear();
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Lịch trực ${dm(ky.tu_ngay)}-${dm(ky.den_ngay)}</title><style>
  @page{size:A4;margin:10mm}body{font:12px 'Times New Roman',serif;color:#000}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:3px 4px;text-align:center;font-size:11px}.h{border:0;font-size:12px}.sp td{border:0;height:10px}h2{text-align:center;margin:10px 0}
  .t{display:flex;justify-content:space-between;text-align:center;font-weight:bold}</style>
  <div class="t"><div>CÔNG TY TNHH MTV CAO SU DẦU TIẾNG<br>BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div><div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>Độc lập - Tự do - Hạnh phúc</div></div>
  <h2>LỊCH TRỰC TUẦN BỆNH VIỆN TỪ NGÀY ${dm(ky.tu_ngay)}/${nam(ky.tu_ngay)} ĐẾN NGÀY ${dm(ky.den_ngay)}/${nam(ky.den_ngay)}</h2>
  <table><tr><th>Thứ</th><th>Ngày</th>${cols.map(v => `<th>${esc(v.ten)}${v.nhan_o ? `<br><span style="font-weight:400">${esc(v.nhan_o.join(' / '))}</span>` : ''}</th>`).join('')}</tr>${rows}</table>
  <p><b>* CBVC LÀM NGÀY:</b></p>${bcr}<table style="width:60%"><tr><th>Thứ</th><th>Ngày</th>${cb.map(v => `<th>${esc(v.ten)}</th>`).join('')}</tr>${cbr}</table>
  <div class="t" style="margin-top:20px;justify-content:flex-end"><div>TP. Hồ Chí Minh, ngày ... tháng ... năm ${nam(ky.tu_ngay)}<br>GIÁM ĐỐC</div></div>
  <script>setTimeout(()=>print(),300)<\/script>`);
  w.document.close();
}

window.LICH = { ve };

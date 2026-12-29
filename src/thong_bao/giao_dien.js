// Lớp giao diện màn Thông báo: danh sách tin, chi tiết (đọc, duyệt, tình hình đọc), form soạn/sửa.
// Không gọi máy chủ: mọi dữ liệu qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast, khung, baoLoi } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

const conMoi = l => l === A().luot();   // người dùng chưa đổi màn trong lúc chờ mạng
const ten = id => A().ten(id);
const fmt = s => A().fmt(s);
const quayVe = () => A().quayLai();
const ic = (i, chu = '') => `<i class="ic" data-i="${i}"></i>${chu ? ' ' + chu : ''}`;
const docLuc = luc => `<div class="mut">${ic('xong')} Đã đọc lúc ${fmt(luc)}</div>`;

// ---- danh sách ----
async function ve() {
  const l = A().luot(); khung().innerHTML = 'Đang tải…';
  try {
    const { tb, chuaDoc } = await NV.moDanhSach();
    if (!conMoi(l) || !khung()) return;
    A().datDem(chuaDoc);
    const q = NV.quyenPhat(), { cho, daPhat } = NV.chiaDS(tb);
    const the = (t, nhan = '') => {
      const c = NV.chuaDoc(t);
      // 2.1.0: chưa đọc = vạch màu bên trái + chấm + tiêu đề đậm + nhãn "Chưa đọc"; đã đọc = tiêu đề nhạt. Không dùng viền (dễ lẫn với lúc chạm).
      return `<div class="card tb ${c ? 'tb-moi' : 'tb-doc'}" data-tb="${t.id}"><h3>${c ? '<span class="tb-cham" aria-hidden="true"></span>' : ''}${t.khan ? ic('cham') + ' ' : ''}${esc(NV.tieuGon(t.tieu_de, t.noi_dung))}</h3><div class="mut">${esc(ten(t.nguoi_phat))} · ${fmt(t.tao_luc)} ${nhan}${c ? '<span class="tag red">Chưa đọc</span>' : ''}</div></div>`;
    };
    khung().innerHTML = (q.phat ? `<button class="full" id="pt">${ic('loa', q.tuPhat ? 'Phát thông báo' : 'Soạn thông báo trình duyệt')}</button><div style="height:10px"></div>` : '')
      + (cho.length ? '<div class="muc"><b>Chưa phát</b></div><div class="luoi">' + cho.map(t => the(t, t.trang_thai === 'cho_duyet' ? '<span class="tag amb">Chờ duyệt</span> ' : '<span class="tag red">Bị trả lại</span> ')).join('') + '</div><div style="height:14px"></div>' : '')
      + '<div class="luoi">' + (daPhat.map(t => the(t)).join('') || '<p class="mut">Chưa có thông báo.</p>') + '</div>';
    $$('[data-tb]').forEach(c => c.onclick = () => chiTiet(c.dataset.tb));
    if ($('#pt')) $('#pt').onclick = () => form();
  } catch (e) { if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e); }
}

// ---- chi tiết ----
function veNoiDung(s) {
  const { than, muc } = NV.tachNoiDung(s);
  if (!than && !muc.length) return '';
  let h = '<div class="tb-than">' + (than ? `<p class="tb-chinh">${esc(than)}</p>` : '');
  muc.forEach(([n, v]) => {
    if (Array.isArray(v)) h += `<div class="dl"><span class="dl-n">${esc(n)} (${v.length})</span><span class="chips">`
      + v.map((x, i) => `<span class="chip${i >= 6 ? ' an' : ''}">${esc(x)}</span>`).join('')
      + (v.length > 6 ? `<a href="#" id="themtp" class="chip them">+${v.length - 6} người</a>` : '') + '</span></div>';
    else h += `<div class="dl"><span class="dl-n">${esc(n)}</span><span>${esc(v)}</span></div>`;
  });
  return h + '</div>';
}
const chiTiet = id => A().moMan(() => veChiTiet(id));
async function veChiTiet(id) {
  const l = A().luot();
  let ct;
  try { ct = await NV.moChiTiet(id); } catch (e) { ct = { loi: e }; }
  if (!conMoi(l) || !khung()) return;
  if (!ct || ct.loi) {
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><p class="mut" style="margin-top:10px">Không mở được thông báo này: ${ct ? esc(ct.loi.message || ct.loi) : 'mạng chập chờn hoặc tin đã bị xoá'}.</p>`;
    $('#lui').onclick = quayVe; return;
  }
  const t = ct.tb;
  // 2.19.0: tin có chỗ đến trong app (văn bản mới → thẻ Mới) thì ghi đã đọc rồi đi thẳng tới đó.
  if (NV.diDen(t) && ct.laNguoiNhan) {
    if (NV.tuGhiDaDoc(ct)) NV.docTin(id).then(r => A().datDem(r.chuaDoc), () => {});
    return A().diDen(NV.diDen(t));
  }
  khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><div class="card tb-ct" style="margin-top:10px"><h3>${t.khan ? ic('cham') + ' ' : ''}${esc(NV.tieuGon(t.tieu_de, t.noi_dung))}</h3><div class="mut">${esc(ten(t.nguoi_phat))} · ${fmt(t.tao_luc)}</div>${veNoiDung(t.noi_dung)}
  ${ct.laNguoiNhan ? `<div id="docbox">${ct.daDocLuc ? docLuc(ct.daDocLuc) : '<div class="mut">Đang ghi đã đọc…</div>'}</div>` : ''}</div><div id="th"></div>`;
  $('#lui').onclick = quayVe;
  const mt = $('#themtp');
  if (mt) mt.onclick = e => { e.preventDefault(); mt.parentElement.querySelectorAll('.an').forEach(x => x.classList.remove('an')); mt.remove(); };
  veDuyet(ct);
  if (NV.xoaDuoc(t)) {
    const me = A().me;
    khung().insertAdjacentHTML('beforeend', `<button class="full dng" id="xoa" style="margin-top:10px">${ic('xoa', 'Xóa thông báo này')}${NV.laQuanTri(me) && t.nguoi_phat !== me.id ? ' (quản trị)' : ''}</button>`);
    $('#xoa').onclick = async () => {
      if (!confirm('Xóa vĩnh viễn thông báo này, người nhận sẽ không còn thấy?')) return;
      try { await NV.xoa(id); toast('Đã xóa'); ve(); } catch (e) { toast(e.message || e); }
    };
  }
  // v226 (anh Linh 12/12): người nhận MỞ tin ra xem là tính đã đọc, không cần bấm. Ghi 1 lượt, đổi tại chỗ.
  // Lỗi mạng thì hiện nút để thử lại, lần mở sau cũng tự ghi lại.
  const ghiDoc = async () => {
    try {
      const r = await NV.docTin(id), o = $('#docbox');
      if (o) o.innerHTML = docLuc(r.daDocLuc);
      A().datDem(r.chuaDoc);
    } catch (e) {
      const o = $('#docbox'); if (!o) return;
      o.innerHTML = `<button id="doc" class="xacnhan">${ic('xong', 'Chưa ghi được đã đọc, bấm thử lại')}</button>`;
      $('#doc').onclick = () => { A().ban($('#doc')); ghiDoc(); };
    }
  };
  if (NV.tuGhiDaDoc(ct)) ghiDoc();
  const th = ct.tinhHinh;
  if (th.length && $('#th')) {
    const d = th.filter(x => x.da_doc_luc).length;
    $('#th').innerHTML = `<div class="card"><h3>Tình hình đọc: ${d}/${th.length}</h3>${th.map(x => `<div class="row" style="justify-content:space-between"><span>${x.da_doc_luc ? ic('xong') : ic('o-trong')} ${esc(x.ho_ten)} <span class="mut">${esc(x.khoa || '')}</span></span><span class="mut">${x.da_doc_luc ? fmt(x.da_doc_luc) : 'chưa đọc'}</span></div>`).join('')}</div>`;
  }
}
// Kiểm duyệt: nhân viên soạn, trưởng bộ phận duyệt rồi mới phát (anh Linh chốt 08/12).
function veDuyet(ct) {
  const t = ct.tb; if (NV.daPhat(t)) return;
  const vai = NV.vaiDuyet(ct);
  let h = '<div class="card" style="margin-top:10px">' + (t.trang_thai === 'cho_duyet' ? '<h3>Đang chờ trưởng bộ phận duyệt</h3>' : '<h3>Tin bị trả lại</h3>');
  if (t.y_kien_duyet) h += `<p>Ý kiến: ${esc(t.y_kien_duyet)}</p>`;
  if (vai === 'duyet') h += `<label>Ý kiến (bắt buộc khi trả lại)</label><input id="yk"><div class="row" style="gap:8px;margin-top:8px"><button id="dy">${ic('xong', 'Duyệt và phát')}</button><button class="dng" id="tl">${ic('hoan-tac', 'Trả lại')}</button></div>`;
  else if (vai === 'sua') h += `<button class="full" id="slai">${ic('soan', 'Sửa và gửi lại')}</button>`;
  else if (vai === 'cho') h += '<p class="mut">Tin chỉ gửi đi sau khi được duyệt.</p>';
  khung().insertAdjacentHTML('beforeend', h + '</div>');
  const goi = async (ok, nut) => {
    const y = $('#yk') ? $('#yk').value : '';
    A().ban(nut);
    try { await NV.duyet(t.id, ok, y); toast(ok ? 'Đã duyệt và phát' : 'Đã trả lại'); ve(); }
    catch (e) { A().ban(nut, false); toast(e.message || e); }
  };
  if ($('#dy')) $('#dy').onclick = () => goi(true, $('#dy'));
  if ($('#tl')) $('#tl').onclick = () => goi(false, $('#tl'));
  if ($('#slai')) $('#slai').onclick = () => form(t);
}

// ---- form soạn / sửa ----
const form = cu => A().moMan(() => veForm(cu));
async function veForm(cu) {
  const l = A().luot();
  let f;
  try { f = await NV.moForm(cu && cu.id); } catch (e) { if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e); return; }
  if (!conMoi(l) || !khung()) return;
  const q = NV.quyenPhat(), me = A().me, chiKhoa = q.pv === 'khoa', chiDD = q.pv === 'dd_truong';
  const chon = new Set(f.phamVi), toanCu = chiKhoa ? false : (cu ? cu.toan_vien : true);
  const tenKhoa = f.khoa.find(k => k.id === me.khoa_phong_id);
  khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px"><label>Tiêu đề</label><input id="tt" value="${cu ? esc(cu.tieu_de) : ''}"><label>Nội dung</label><textarea id="nd2" style="min-height:140px">${cu ? esc(cu.noi_dung) : ''}</textarea>
  ${chiKhoa
    ? `<label>Nơi nhận</label><div class="mut">Trong ${esc(tenKhoa ? tenKhoa.ten : 'khoa/phòng phụ trách')}. Trưởng khoa chỉ gửi trong khoa/phòng.</div>`
    : `<label>Nơi nhận</label><select id="pv"><option value="all"${toanCu ? ' selected' : ''}>${chiDD ? 'Điều dưỡng trưởng các khoa' : 'Toàn viện'}</option><option value="chon"${toanCu ? '' : ' selected'}>Chọn khoa/phòng…</option></select>
  <div id="ks" style="display:${toanCu ? 'none' : 'block'}">${f.khoa.map(k => `<label style="font-weight:400;margin:6px 0"><input type="checkbox" value="${k.id}" style="width:auto"${chon.has(k.id) ? ' checked' : ''}> ${esc(k.ten)}</label>`).join('')}</div>`}
  ${chiDD ? '' : `<label style="font-weight:400"><input id="tbnv" type="checkbox" style="width:auto"${cu && cu.toan_bo_nhan_vien ? ' checked' : ''}> Toàn bộ nhân viên</label>`}
  <label style="font-weight:400"><input id="kh" type="checkbox" style="width:auto"${cu && cu.khan ? ' checked' : ''}> Khẩn (nhắc lại sớm)</label>
  ${q.tuPhat ? '' : '<div class="mut">Thông báo được chuyển trưởng bộ phận duyệt trước khi phát.</div>'}
  <button class="full" id="ph">${ic('loa', q.tuPhat ? 'Phát thông báo' : 'Gửi trưởng bộ phận duyệt')}</button><p class="mut" id="loi"></p></div>`;
  $('#lui').onclick = quayVe;
  if ($('#pv')) $('#pv').onchange = () => { $('#ks').style.display = $('#pv').value === 'chon' ? 'block' : 'none'; };
  $('#ph').onclick = async () => {
    const nut = $('#ph');
    // Chụp ô nhập trước khi chờ mạng.
    const du = { tieuDe: $('#tt').value, noiDung: $('#nd2').value, khan: $('#kh').checked, toanBo: !!($('#tbnv') && $('#tbnv').checked), suaId: cu ? cu.id : null,
      toanVien: $('#pv') ? $('#pv').value === 'all' : false, khoa: [...$$('#ks input:checked')].map(x => x.value) };
    $('#loi').textContent = ''; A().ban(nut);
    try { await NV.phat(du); toast(q.tuPhat ? 'Đã phát thông báo' : 'Đã gửi trưởng bộ phận duyệt'); ve(); }
    catch (e) { A().ban(nut, false); if ($('#loi')) $('#loi').textContent = e.message || e; }
  };
}

window.THONGBAO = { ve, chiTiet, form };

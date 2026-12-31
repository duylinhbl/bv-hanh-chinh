// Lớp giao diện màn Tài khoản (thẻ của tôi, thông báo trên máy, ai chưa bật, sức khỏe hệ thống, chức năng),
// màn Người dùng & phân quyền (của quản trị) và khung Danh mục loại việc. Không gọi máy chủ: mọi dữ liệu qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, toast, khung, baoLoi } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

const conMoi = l => l === A().luot();
const ic = (i, chu = '') => `<i class="ic" data-i="${i}"></i>${chu ? ' ' + chu : ''}`;
const gio = t => t ? new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'chưa có';
const TT_PUSH = { bat: 'Đang bật', tat: 'Chưa bật', chan: 'Đang bị chặn', ios: 'Cần thêm vào Màn hình chính', khong: 'Thiết bị không hỗ trợ' };

// ================= màn Tài khoản =================
async function veTaiKhoan() {
  const l = A().luot(), me = A().me; khung().innerHTML = 'Đang tải…';
  let r, st;
  try { [r, st] = await Promise.all([NV.moTaiKhoan(me), A().push.trangThai()]); }
  catch (e) { if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e) + nutChucNang(NV.quyenTK(me), false); ganChucNang(); return; }
  if (!conMoi(l) || !khung()) return;
  const q = r.quyen;
  khung().innerHTML = `<div class="luoi"><div class="card"><h3>${esc(me.ho_ten)}</h3><div class="mut">${esc(me.chuc_vu || '')}<br>${esc(me.so_dien_thoai)}</div></div>
  <div class="card" id="tbmay">${thePush(st)}</div>
  ${r.chuaBat ? `<div class="card" id="cpb">${theChuaBat(r.chuaBat)}</div>` : ''}
  ${r.sucKhoe ? `<div class="card" id="skht">${theSucKhoe(r.sucKhoe)}</div>` : ''}
  ${nutChucNang(q, r.xemTC)}</div>`;
  ganPush(); ganChucNang();
}

const thePush = st => `<h3>Thông báo trên thiết bị này</h3><div class="mut">${TT_PUSH[st]}</div>${st === 'tat'
  ? `<button class="full" id="bp">${ic('chuong', 'Bật thông báo')}</button>`
  : st === 'bat' ? `<button class="sec full" id="tp">${ic('tat-chuong', 'Tắt thông báo trên thiết bị này')}</button>` : ''}`;
// Bật/tắt chỉ vẽ lại thẻ này (trạng thái đọc trên máy, không hỏi máy chủ).
function ganPush() {
  const veLai = async () => { const o = $('#tbmay'); if (o) { o.innerHTML = thePush(await A().push.trangThai()); ganPush(); } };
  if ($('#bp')) $('#bp').onclick = async () => { try { await A().push.bat(); toast('Đã bật thông báo'); veLai(); } catch (e) { toast(e.message || 'Không bật được'); } };
  if ($('#tp')) $('#tp').onclick = async () => { await A().push.tat(); toast('Đã tắt'); veLai(); };
}

const theChuaBat = ({ daDN, chuaDN }) => '<h3>Người chưa bật thông báo</h3><div class="mut">'
  + (daDN.length ? '<b>Đã đăng nhập nhưng chưa bật (' + daDN.length + '):</b><br>'
    + daDN.map(x => esc(x.ho_ten) + (x.khoa ? ' · ' + esc(x.khoa) : '')).join('<br>') + '<br><br>' : '')
  + '<b>Chưa đăng nhập lần nào:</b> ' + chuaDN + ' người</div>';

const theSucKhoe = muc => '<h3>Tình trạng hệ thống</h3>' + muc.map(m =>
  `<div class="row" style="justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--vien)">
    <span>${ic(m.dat ? 'xong' : 'canh-bao')}  ${esc(m.ten)}</span><span class="mut" style="text-align:right">${esc((m.luc ? gio(m.luc) + ' · ' : '') + m.chiTiet)}</span></div>`
  + (m.hong && m.hong.length ? `<div class="mut" style="padding:4px 0 8px">Lỗi: ${m.hong.map(esc).join('; ')}</div>` : '')).join('');

const nutChucNang = (q, xemTC) => `<div class="card tkn"><h3 class="chimay">Chức năng</h3>${xemTC ? `<button class="full" id="kh">${ic('bieu-do', 'Kế hoạch – sử dụng chi phí')}</button>` : ''}
  ${q.quanLyVatTu ? `<button class="sec full" id="vppq">${ic('thu-muc', 'Quản lý kỳ vật tư')}</button><button class="sec full" id="vppg">${ic('bang', 'Danh mục và giá vật tư')}</button>` : ''}
  ${q.soanVanBan ? `<button class="sec full" id="vbds">${ic('tai-lieu', 'Soạn văn bản')}</button>` : ''}
  ${q.vanBanDen ? `<button class="sec full" id="vdds">${ic('nhan', 'Văn bản đến')}</button>` : ''}
  ${q.chamCong ? `<button class="sec full" id="ccds">${ic('bang', 'Chấm công')}</button>` : ''}
  ${q.loaiViec ? `<button class="sec full" id="lvds">${ic('thu-muc', 'Danh mục loại việc')}</button>` : ''}
  ${q.quanTri ? `<button class="sec full chi-dien-thoai" id="ndql">${ic('nguoi', 'Người dùng và phân quyền')}</button>` : ''}
  <button class="sec full" id="ra">${ic('ra', 'Đăng xuất')}</button></div>`;
function ganChucNang() {
  if ($('#kh')) $('#kh').onclick = () => A().moTep(['kh.js'], () => window.KH.ve());
  if ($('#vppq')) $('#vppq').onclick = () => A().moMan(() => A().moTep(['vpp.js'], () => window.VPP.qt()));   // v224
  if ($('#vppg')) $('#vppg').onclick = () => A().moMan(() => A().moTep(['vpp.js'], () => window.VPP.gia()));
  if ($('#vbds')) $('#vbds').onclick = () => A().veTab('vb');
  if ($('#vdds')) $('#vdds').onclick = () => A().veTab('vd');
  if ($('#ccds')) $('#ccds').onclick = () => A().veTab('cc');
  if ($('#lvds')) $('#lvds').onclick = veLoaiViec;
  if ($('#ndql')) $('#ndql').onclick = veNguoiDung;
  if ($('#ra')) $('#ra').onclick = () => A().dangXuat();
}

// ================= Người dùng & phân quyền =================
const L = { loc: '', locKhoa: '', chuaTK: false, phanHe: '', chuaNghe: false, dangMo: null };

async function veNguoiDung() {
  if (!NV.vaoDuoc(A().me)) return toast('Chức năng dành cho quản trị');
  H = H0;
  khung().innerHTML = '<p class="mut">Đang tải danh sách…</p>';
  Object.assign(L, { loc: '', locKhoa: '', chuaTK: false, phanHe: '', chuaNghe: false, dangMo: null });
  try { await NV.napNguoi(); } catch (e) { return khung().innerHTML = baoLoi(e); }
  veDS();
}

function veDS() {
  const { ds, khoa } = NV.nguoi(), l = NV.locNguoi(ds, L), qt = NV.demQuanTri(ds), ctk = NV.demChuaTK(ds);
  const coNghe = NV.coNgheNghiep(), cnn = coNghe ? NV.demChuaNghe(ds) : 0;
  const nhan = n => NV.nhanQuyen(n).map(([t, k]) => `<span class="tag${k ? ' ' + k : ''}">${esc(t)}</span>`).join(' ');
  khung().innerHTML = `<div class="card">
    <h3>Người dùng và phân quyền</h3>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
      <input id="ndtim" placeholder="Tìm theo tên hoặc số điện thoại" value="${esc(L.loc)}" style="flex:1;min-width:180px">
      <select id="ndkhoa" aria-label="Lọc theo khoa" style="width:auto">
        <option value="">Tất cả khoa</option>
        ${khoa.map(k => `<option value="${k.id}" ${k.id === L.locKhoa ? 'selected' : ''}>${esc(k.ten)}</option>`).join('')}
      </select>
      ${NV.phanHeNgoai().length ? `<select id="ndph" aria-label="Lọc theo phân hệ" style="width:auto">
        <option value="">Mọi phân hệ</option>
        ${NV.phanHeNgoai().map(p => `<option value="${p.ma}" ${p.ma === L.phanHe ? 'selected' : ''}>Đang làm ${esc(p.ten)} (${NV.demLamPhanHe(ds, p.ma)})</option>`).join('')}
      </select>` : ''}
    </div>
    ${ctk || L.chuaTK ? `<label class="oq" style="margin-top:8px"><input type="checkbox" id="ndctk" ${L.chuaTK ? 'checked' : ''}><span><b>Chỉ người chưa có tài khoản (${ctk})</b><em>Bấm vào từng người, chọn "Tạo tài khoản đăng nhập"</em></span></label>` : ''}
    ${coNghe && (cnn || L.chuaNghe) ? `<label class="oq" style="margin-top:8px"><input type="checkbox" id="ndcnn" ${L.chuaNghe ? 'checked' : ''}><span><b>Chỉ người chưa có nghề nghiệp (${cnn})</b><em>Bấm vào từng người, chọn nghề nghiệp rồi bấm Lưu</em></span></label>` : ''}
    <div class="muc"><b>${l.length} người</b><span class="mut">${qt} quản trị đang hoạt động</span></div>
    <div class="ds">${l.length ? l.map(n => `<div class="vr${n.hoat_dong ? '' : ' da_dong'}" data-nd="${n.id}"><i></i>
      <div class="n"><h3>${esc(n.ho_ten)}</h3>
        <div class="mut">${esc(NV.tenChucDanh(n.chuc_danh_ma))}${n.nghe_nghiep_ma ? ' · ' + esc(NV.tenNghe(n.nghe_nghiep_ma)) : ''}${n.khoa_phong_id ? ' · ' + esc(NV.tenKhoa(n.khoa_phong_id)) : ''}</div>
        ${nhan(n) ? `<div class="row" style="gap:4px;margin-top:5px">${nhan(n)}</div>` : ''}</div>
      <div class="p"><span>${esc(n.so_dien_thoai || '')}</span></div></div>`).join('')
      : '<div class="ds-trong">Không tìm thấy.</div>'}</div>
    <button class="full" id="ndthem" style="margin-top:14px">Thêm người</button>
    <button class="sec full" id="ndcd">Chức danh và quyền mặc định</button>
    ${coNghe ? '<button class="sec full" id="ndnnm">Danh mục nghề nghiệp</button>' : ''}
  </div>
  <div id="ndkhung"></div>`;
  $('#ndtim').oninput = e => { L.loc = e.target.value; const vt = e.target.selectionStart; veDS(); const o = $('#ndtim'); o.focus(); o.setSelectionRange(vt, vt); };
  $('#ndkhoa').onchange = e => { L.locKhoa = e.target.value; veDS(); };
  if ($('#ndctk')) $('#ndctk').onchange = e => { L.chuaTK = e.target.checked; veDS(); };
  if ($('#ndph')) $('#ndph').onchange = e => { L.phanHe = e.target.value; veDS(); };
  if ($('#ndcnn')) $('#ndcnn').onchange = e => { L.chuaNghe = e.target.checked; veDS(); };
  if ($('#ndnnm')) $('#ndnnm').onclick = () => moNgheNghiep();
  $('#ndthem').onclick = formThem;
  $('#ndcd').onclick = () => moChucDanh();
  $$('[data-nd]').forEach(el => el.onclick = () => moNguoi(el.dataset.nd));
  if (L.dangMo) moNguoi(L.dangMo, true);
}

// 3.1.0: các khung sửa (một người, thêm người, chức danh, nghề nghiệp) vẽ vào H.hop(); lưu xong gọi H.xong().
// Màn Người dùng và phân quyền: ô #ndkhung, vẽ lại danh sách. Bảng điều khiển quản trị (máy tính) đặt ô và việc nạp lại của nó.
// H.xong(true): khung sửa còn mở tiếp sau khi lưu (chức danh, nghề nghiệp) — chỉ nạp lại số liệu, không vẽ lại khung.
const H0 = { hop: () => $('#ndkhung'), xong: () => veDS() };
let H = H0;
// 3.1.1: vẽ khung sửa vào ô được giao. Người dùng đã rời màn trong lúc chờ nạp (ô không còn) thì bỏ qua, không báo lỗi.
const veVao = html => { const o = H.hop(); if (!o) return false; o.innerHTML = html; return true; };
const dongKhung = () => { const o = H.hop(); if (o) o.innerHTML = ''; };

// ---------- sửa một người ----------
const chonKhoa = (id, chon) => `<select id="${id}"><option value="">Chưa gắn</option>${NV.nguoi().khoa.map(k =>
  `<option value="${k.id}" ${k.id === chon ? 'selected' : ''}>${esc(k.ten)}</option>`).join('')}</select>`;
const chonCD = (id, chon) => `<select id="${id}">${NV.nguoi().chucDanh.map(c =>
  `<option value="${c.ma}" ${c.ma === chon ? 'selected' : ''}>${esc(c.ten)}</option>`).join('')}</select>`;
// Ô chọn nghề nghiệp (2.11.0): nghề đang dùng + nghề người này đang mang dù đã ẩn.
const chonNghe = (id, chon) => `<select id="${id}"><option value="">Chưa chọn</option>${NV.ngheChon(chon).map(d =>
  `<option value="${d.ma}" ${d.ma === chon ? 'selected' : ''}>${esc(d.ten)}${d.hoat_dong === false ? ' (đã ẩn)' : ''}</option>`).join('')}</select>`;
const dongNhanTB = ma => { const c = NV.timChucDanh(ma); return c && c.duoc_nhan_tb_khoa
  ? 'Nhận thông báo gửi đến lãnh đạo khoa/phòng.' : 'Không nhận thông báo gửi đến lãnh đạo khoa/phòng.'; };

// Ô tick quyền (≥44px). tick: mảng mã đang có; cd: chức danh để ghi nguồn; them: { ma: khoa_id } cho quyền theo khoa.
// 2.10.0: chia nhóm theo phân hệ. Nhóm phân hệ khác QLHC (vd Xét nghiệm tại nhà) cấp riêng từng người, kèm các vai đã thôi.
function oQuyen(tick, cd, them, n) {
  const nhom = NV.nhomQuyen(), coNhieu = nhom.length > 1;
  const mot = q => {
    const co = tick.includes(q.ma), nguon = NV.nguonQuyen(q.ma, cd, co);
    return `<label class="oq"><input type="checkbox" data-q="${q.ma}" ${co ? 'checked' : ''}>
      <span><b>${esc(q.ten)}</b><em>${esc(q.mo_ta || '')}${nguon ? ' (' + nguon + ')' : ''}</em></span></label>
      ${q.theo_khoa && co ? `<div class="f" style="margin:0 0 8px 34px"><label class="mut" for="qk_${q.ma}">Thêm khoa/phòng ngoài khoa của người này (không bắt buộc)</label>
        <select id="qk_${q.ma}" data-qk="${q.ma}"><option value="">Không thêm</option>${NV.nguoi().khoa.map(k =>
          `<option value="${k.id}" ${k.id === (them[q.ma] || '') ? 'selected' : ''}>${esc(k.ten)}</option>`).join('')}</select></div>` : ''}`;
  };
  return nhom.map(g => {
    const ls = !g.laGoc && n ? NV.lichSuVai(n, g.ma) : [];
    return (coNhieu ? `<div class="mut" style="margin:12px 0 2px;font-weight:600">${esc(g.ten)}${g.laGoc ? '' : ' · giao riêng từng người'}</div>` : '')
      + g.quyen.map(mot).join('')
      + (ls.length ? `<div class="mut" style="margin:0 0 8px">Đã làm: ${ls.map(esc).join('; ')}</div>` : '');
  }).join('') + (n ? `<div class="mut" id="ndnhacpt" role="status" style="color:#b45309">${esc(NV.nhacChuaTK(n, tick))}</div>` : '');
}
const docTick = hop => [...hop.querySelectorAll('[data-q]')].filter(x => x.checked).map(x => x.dataset.q);
const docThem = hop => Object.fromEntries([...hop.querySelectorAll('[data-qk]')].map(x => [x.dataset.qk, x.value]).filter(x => x[1]));

function moNguoi(id, giuChoCu) {
  const n = NV.timNguoi(id); if (!n) return;
  L.dangMo = id;
  const minh = n.id === A().me.id;
  if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>${esc(n.ho_ten)}</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <div class="mut">${esc(n.so_dien_thoai || 'chưa có số')}${n.chuc_vu ? ' · ' + esc(n.chuc_vu) : ''}</div>
    <label for="ndht">Họ tên</label>
    <input id="ndht" value="${esc(n.ho_ten || '')}" autocomplete="off">
    <label for="ndkp">Khoa / phòng</label>
    ${chonKhoa('ndkp', n.khoa_phong_id)}
    <label for="ndcdm">Chức danh</label>
    ${chonCD('ndcdm', n.chuc_danh_ma)}
    <div class="mut" id="ndnhan">${dongNhanTB(n.chuc_danh_ma)}</div>
    ${NV.coNgheNghiep() ? `<label for="ndnn">Nghề nghiệp</label>
    ${chonNghe('ndnn', n.nghe_nghiep_ma || '')}
    <div class="mut">Chuyên môn người này đang làm. App Xét nghiệm tại nhà dựa vào đây để cấp quyền xem kết quả.</div>` : ''}
    <label for="ndcv">Chức vụ ghi trên hồ sơ</label>
    <input id="ndcv" value="${esc(n.chuc_vu || '')}" placeholder="vd Bác sĩ, Kế toán viên">
    <div class="muc"><b>Quyền sử dụng</b><span class="mut">Chức danh có sẵn quyền mặc định. Tick thêm hoặc bỏ tick để giao quyền riêng cho người này.</span></div>
    <div id="ndq">${oQuyen(n.quyen || [], n.chuc_danh_ma, Object.fromEntries((n.quyen_them || []).map(x => [x.ma, x.khoa_phong_id])), n)}</div>
    <label class="oq"><input type="checkbox" id="ndkt" ${n.khong_truc ? 'checked' : ''}>
      <span><b>Không xếp trực</b><em>Nghỉ phép, thai sản, hợp đồng: không xếp vào lịch trực</em></span></label>
    <button class="full" id="ndluu">Lưu</button>
    <div class="muc"><b>Tài khoản đăng nhập</b></div>
    <label for="ndsdt">Số điện thoại (tên đăng nhập)</label>
    <div class="row">
      <input id="ndsdt" type="tel" inputmode="numeric" autocomplete="off" value="${esc(n.so_dien_thoai || '')}">
      <button class="sec" id="ndlusdt">Đổi số</button>
    </div>
    ${n.auth_id ? '<button class="sec full" id="ndmk">Đặt lại mật khẩu</button>'
      : `<button class="full" id="ndtk">Tạo tài khoản đăng nhập</button><p class="mut">${n.so_dien_thoai ? 'Đăng nhập bằng số ' + esc(n.so_dien_thoai) + '. Mật khẩu tạm hiện một lần.' : 'Nhập số điện thoại ở trên và bấm Đổi số trước.'}</p>`}
    ${minh ? '<p class="mut">Không khoá được tài khoản của chính mình.</p>'
      : `<button class="sec full" id="ndkhoa2">${n.hoat_dong ? 'Khoá tài khoản' : 'Mở lại tài khoản'}</button>`}
    <div id="ndbao"></div>
  </div>`)) return;
  if (!giuChoCu) $('#ndct').scrollIntoView({ behavior: 'smooth', block: 'start' });

  $('#ndxong').onclick = () => { L.dangMo = null; dongKhung(); };
  // Đổi chức danh: tick lại quyền mặc định theo chức danh mới, giữ quyền cấp riêng. Tick quyền theo khoa thì hiện ô thêm khoa.
  let cd = n.chuc_danh_ma;
  const veQuyen = tick => { const th = docThem($('#ndq')); $('#ndq').innerHTML = oQuyen(tick, cd, th, n); ganQuyen(); };
  const ganQuyen = () => $$('#ndq [data-q]').forEach(x => x.onchange = () => veQuyen(docTick($('#ndq'))));
  ganQuyen();
  $('#ndcdm').onchange = e => {
    const moi = e.target.value, tick = NV.doiChucDanh(docTick($('#ndq')), NV.macDinh(cd), NV.macDinh(moi));
    cd = moi; $('#ndnhan').textContent = dongNhanTB(moi); veQuyen(tick);
  };
  $('#ndluu').onclick = async () => {
    const b = $('#ndluu');
    const f = { ho_ten: $('#ndht').value, khoa_phong_id: $('#ndkp').value, chuc_vu: $('#ndcv').value, chuc_danh_ma: cd,
      nghe_nghiep_ma: $('#ndnn') ? $('#ndnn').value : null,
      khong_truc: $('#ndkt').checked, quyen: docTick($('#ndq')), khoa_them: docThem($('#ndq')) };
    if (minh && (n.quyen || []).includes('quan_tri') && !f.quyen.includes('quan_tri')
      && !confirm('Bỏ quyền Quản trị của chính mình? Sau khi lưu sẽ không vào lại màn này được.')) return;
    A().ban(b, true);
    try { await NV.luuNguoi(n.id, f); } catch (e) { A().ban(b, false); return toast(e.message); }
    toast('Đã lưu'); H.xong();
  };
  // Số điện thoại cũng là tên đăng nhập: đổi phải qua máy chủ, sửa mỗi hồ sơ thì người ta vẫn đăng nhập bằng số cũ.
  $('#ndlusdt').onclick = () => {
    const moi = ($('#ndsdt').value || '').replace(/\D/g, ''), sai = NV.kiemSoMoi(n, moi);
    if (sai) return toast(sai);
    if (!confirm(n.ho_ten + ' sẽ đăng nhập bằng số ' + moi + ' kể từ bây giờ. Đổi?')) return;
    goi('doi_sdt', { nguoi_id: n.id, so_dien_thoai: moi }, r => { toast(r.co_tk ? 'Đã đổi số và tên đăng nhập' : 'Đã đổi số (người này chưa có tài khoản)'); H.xong(); });
  };
  if ($('#ndmk')) $('#ndmk').onclick = () => goi('mat_khau', { nguoi_id: n.id }, r => khoeMatKhau(n.ho_ten, r.mat_khau), false);
  // Hồ sơ có sẵn (nhập từ danh sách nhân sự) chưa có tài khoản đăng nhập.
  if ($('#ndtk')) $('#ndtk').onclick = () => goi('tao_tk', { nguoi_id: n.id }, r => { H.xong(); khoeMatKhau(n.ho_ten, r.mat_khau); });
  if ($('#ndkhoa2')) $('#ndkhoa2').onclick = () => {
    const dong = n.hoat_dong;
    if (dong && !confirm('Khoá tài khoản ' + n.ho_ten + '? Người này sẽ không đăng nhập được nữa.')) return;
    goi('khoa', { nguoi_id: n.id, khoa: dong }, () => { toast(dong ? 'Đã khoá' : 'Đã mở lại'); H.xong(); });
  };
}

// ---------- chức danh và quyền mặc định ----------
function moChucDanh(chon) {
  L.dangMo = null;
  const ds = NV.nguoi().chucDanh; if (!ds.length) return toast('Chưa có danh mục chức danh');
  const c = NV.timChucDanh(chon) || ds[0], so = NV.demTheoChucDanh(NV.nguoi().ds, c.ma);
  if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Chức danh và quyền mặc định</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="cdchon">Chức danh</label>
    ${chonCD('cdchon', c.ma)}
    <div class="mut">${so} người đang giữ chức danh này. Thay đổi áp cho tất cả, trừ quyền đã giao riêng từng người.</div>
    <label class="oq"><input type="checkbox" id="cdnhan" ${c.duoc_nhan_tb_khoa ? 'checked' : ''}>
      <span><b>Lãnh đạo khoa/phòng</b><em>Nhận thông báo gửi đến lãnh đạo khoa/phòng (lịch công tác, đổi trực, nhắc việc của khoa)</em></span></label>
    <div class="muc"><b>Quyền mặc định</b></div>
    <div id="cdq">${NV.quyenChucDanh().map(q => `<label class="oq"><input type="checkbox" data-q="${q.ma}" ${c.quyen.includes(q.ma) ? 'checked' : ''}>
      <span><b>${esc(q.ten)}</b><em>${esc(q.mo_ta || '')}</em></span></label>`).join('')}</div>
    <button class="full" id="cdluu">Lưu chức danh</button>
  </div>`)) return;
  $('#ndct').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#ndxong').onclick = dongKhung;
  $('#cdchon').onchange = e => moChucDanh(e.target.value);
  $('#cdluu').onclick = async () => {
    const b = $('#cdluu'), tick = docTick($('#cdq'));
    if (!confirm('Lưu quyền mặc định của chức danh ' + c.ten + '? Áp ngay cho ' + so + ' người.')) return;
    A().ban(b, true);
    try { await NV.luuChucDanh(c.ma, $('#cdnhan').checked, tick); } catch (e) { A().ban(b, false); return toast(e.message); }
    toast('Đã lưu'); await H.xong(true); moChucDanh(c.ma);
  };
}

// ---------- danh mục nghề nghiệp (2.11.0) ----------
const NGHE_MOI = '__moi';
function moNgheNghiep(chon) {
  L.dangMo = null;
  const ds = NV.nguoi().ngheNghiep, moi = chon === NGHE_MOI || !ds.length;
  const d = moi ? { ma: '', ten: '', mo_ta: '', hoat_dong: true } : (NV.timNghe(chon) || ds[0]);
  const so = moi ? 0 : NV.demTheoNghe(NV.nguoi().ds, d.ma);
  if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Danh mục nghề nghiệp</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="nnchon">Nghề nghiệp</label>
    <select id="nnchon">${ds.map(x => `<option value="${x.ma}" ${!moi && x.ma === d.ma ? 'selected' : ''}>${esc(x.ten)}${x.hoat_dong === false ? ' (đã ẩn)' : ''}</option>`).join('')}
      <option value="${NGHE_MOI}" ${moi ? 'selected' : ''}>Thêm nghề mới…</option></select>
    <div class="mut">${moi ? 'Nhập tên nghề mới rồi bấm Lưu.' : so + ' người đang làm nghề này.'}</div>
    <label for="nnten">Tên nghề nghiệp</label>
    <input id="nnten" value="${esc(d.ten || '')}" autocomplete="off" placeholder="vd Kỹ thuật viên phục hồi chức năng">
    <label for="nnmt">Ghi chú</label>
    <input id="nnmt" value="${esc(d.mo_ta || '')}" autocomplete="off" placeholder="để trống cũng được">
    <label class="oq"><input type="checkbox" id="nnhd" ${d.hoat_dong === false ? '' : 'checked'}>
      <span><b>Đang dùng</b><em>Bỏ tick thì nghề này không còn trong ô chọn. Người đang làm nghề này vẫn giữ nguyên.</em></span></label>
    <button class="full" id="nnluu">Lưu nghề nghiệp</button>
  </div>`)) return;
  $('#ndct').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#ndxong').onclick = dongKhung;
  $('#nnchon').onchange = e => moNgheNghiep(e.target.value);
  $('#nnluu').onclick = async () => {
    const b = $('#nnluu');
    A().ban(b, true);
    let r;
    try { r = await NV.luuNghe({ ma: moi ? '' : d.ma, ten: $('#nnten').value, mo_ta: $('#nnmt').value, hoat_dong: $('#nnhd').checked }); }
    catch (e) { A().ban(b, false); return toast(e.message); }
    toast('Đã lưu'); await H.xong(true); moNgheNghiep(r.ma);
  };
}

// ---------- thêm người ----------
function formThem() {
  L.dangMo = null;
  if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Thêm người</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="ndthoten">Họ tên</label>
    <input id="ndthoten" placeholder="vd Nguyễn Văn An" autocomplete="off">
    <label for="ndtsdt">Số điện thoại</label>
    <input id="ndtsdt" inputmode="numeric" placeholder="vd 0909123456" autocomplete="off">
    <label for="ndtcd">Chức danh</label>
    ${chonCD('ndtcd', 'nhan_vien')}
    <label for="ndtkp">Khoa / phòng</label>
    ${chonKhoa('ndtkp', null)}
    <label for="ndtcv">Chức vụ</label>
    <input id="ndtcv" placeholder="để trống cũng được">
    <button class="full" id="ndtluu">Tạo tài khoản</button>
    <p class="mut">Mật khẩu tạm chỉ hiện một lần. Người dùng đổi mật khẩu khi đăng nhập. Quyền mặc định theo chức danh; nghề nghiệp và quyền riêng chọn sau khi tạo.</p>
    <div id="ndbao"></div>
  </div>`)) return;
  $('#ndct').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#ndxong').onclick = dongKhung;
  $('#ndtluu').onclick = () => {
    const ten = $('#ndthoten').value.trim();
    goi('them', { ho_ten: ten, so_dien_thoai: $('#ndtsdt').value.trim(), chuc_danh_ma: $('#ndtcd').value,
      khoa_phong_id: $('#ndtkp').value || null, chuc_vu: $('#ndtcv').value.trim() || null },
    r => { H.xong(); khoeMatKhau(ten, r.mat_khau); });
  };
}

// Gọi máy chủ quản trị; trùng tên hồ sơ chưa có tài khoản thì hỏi lại, không sinh người thứ hai.
async function goi(action, than, xong, napLai = true) {
  const nut = $('#ndtluu') || $('#ndtk') || $('#ndmk'); if (nut) A().ban(nut, true);
  let r;
  try { r = await NV.quanTri(action, than, { napLai }); }
  catch (e) { if (nut && nut.isConnected) A().ban(nut, false); return toast(e.message); }
  if (nut && nut.isConnected) A().ban(nut, false);
  if (r.trungTen) {
    if (confirm(r.loi + '\n\nBấm OK nếu đây là người KHÁC trùng tên và vẫn muốn tạo mới.')) return goi(action, { ...than, van_tao: true }, xong, napLai);
    Object.assign(L, { dangMo: r.id, loc: '', locKhoa: '', chuaTK: false, phanHe: '', chuaNghe: false }); return H.xong();
  }
  xong(r.data);
}

// Mật khẩu tạm hiện một lần, có nút sao chép — không lưu lại chỗ nào.
function khoeMatKhau(ten, mk) {
  const el = $('#ndbao'); if (!el) return;
  el.innerHTML = `<div class="luu-mk"><b>Mật khẩu tạm của ${esc(ten)}</b>
    <div class="mk">${esc(mk)}</div>
    <button class="sec" id="ndchep">Sao chép</button>
    <p>Cung cấp mật khẩu cho người dùng. Sau khi đóng sẽ không xem lại được.</p></div>`;
  $('#ndchep').onclick = async () => {
    try { await navigator.clipboard.writeText(mk); toast('Đã sao chép'); }
    catch (e) { const r = document.createRange(); r.selectNode(el.querySelector('.mk'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Đã chọn. Bấm giữ để sao chép'); }
  };
}

// ================= Danh mục loại việc (khung phủ) =================
async function veLoaiViec() {
  const so = document.createElement('div'); so.className = 'vw';
  so.innerHTML = `<div class="vwh"><b>${ic('thu-muc', 'Danh mục loại việc')}</b><span><button class="sec" id="lvx">Đóng</button></span></div><div class="vwb" id="lvb" style="overflow:auto;padding:14px"></div>`;
  document.body.appendChild(so); $('#lvx').onclick = () => so.remove();
  const k = $('#lvb');
  let ds;
  try { ds = await NV.dsLoaiViec(); } catch (e) { k.innerHTML = '<p style="color:#b91c1c">' + esc(e.message) + '</p>'; return; }
  const o = x => `<div class="card" data-id="${x.id || ''}"><label class="mut">Nhóm</label><input class="lv_n" value="${esc(x.nhom || '')}"><label class="mut">Tên loại việc</label><input class="lv_t" value="${esc(x.ten || '')}">
   <label class="mut">Thư mục Drive tham khảo (dán link, chỉ đọc)</label><input class="lv_f" value="${esc(x.thu_muc_goc || '')}">
   <label class="mut">Từ khóa giúp AI nhận ra</label><input class="lv_g" value="${esc(x.goi_y || '')}">
   <label class="mut">Các bước thực hiện: mỗi dòng một bước, theo dạng <b>Tên bước | gợi ý cho người làm | nút</b> (nút để trống, hoặc ghi <b>ai</b> / <b>doi_chieu</b>). Để trống nếu không chia bước.</label>
   <textarea class="lv_b" rows="6" placeholder="Lấy mẫu kỳ trước | Mở thư mục Drive, chọn báo cáo kỳ gần nhất | ai">${esc(NV.buocThanhChu(x.buoc))}</textarea>
   <label><input type="checkbox" class="lv_h" ${x.hoat_dong === false ? '' : 'checked'}> Đang dùng</label>
   <div style="margin-top:6px"><button class="lv_s">${ic('luu', 'Lưu')}</button> ${x.id ? '<button class="sec dng lv_d">Xóa</button>' : ''}</div></div>`;
  k.innerHTML = `<p class="mut">Mỗi loại việc gắn một thư mục Drive để AI lấy mẫu và hồ sơ căn cứ (chỉ đọc) và một bộ bước thực hiện. Việc giao theo loại nào thực hiện theo các bước của loại đó.</p><button class="full" id="lvm">${ic('them', 'Thêm loại việc')}</button><div id="lvl">${ds.map(o).join('')}</div>`;
  const gan = c => {
    const v = s => c.querySelector(s).value;
    c.querySelector('.lv_s').onclick = async () => {
      try {
        const d = await NV.luuLoaiViec(c.dataset.id, { nhom: v('.lv_n'), ten: v('.lv_t'), thu_muc_goc: v('.lv_f'), goi_y: v('.lv_g'),
          buoc: v('.lv_b'), hoat_dong: c.querySelector('.lv_h').checked });
        c.dataset.id = d.id; toast('Đã lưu');
      } catch (e) { toast(e.message); }
    };
    const d = c.querySelector('.lv_d');
    if (d) d.onclick = async () => {
      if (!confirm('Xóa loại việc này? Các việc đã gắn sẽ bỏ gắn loại.')) return;
      try { await NV.xoaLoaiViec(c.dataset.id); c.remove(); } catch (e) { toast(e.message); }
    };
  };
  k.querySelectorAll('#lvl .card').forEach(gan);
  $('#lvm').onclick = () => { const t = document.createElement('div'); t.innerHTML = o({}); const c = t.firstElementChild; $('#lvl').prepend(c); gan(c); };
}

// 3.0.0: bảng điều khiển quản trị mở thẳng một người / chức danh để sửa (một đường ghi quyền).
// 3.1.0: bảng điều khiển quản trị là chỗ phân quyền duy nhất trên máy tính. Các khung sửa vẽ ngay trong ô của bảng điều khiển:
// trong(hop, xong): hop là hàm trả ô vẽ, xong(giuKhung) nạp lại bảng điều khiển. Trả false nếu không nạp được danh sách người.
async function trong(hop, xong) {
  try { await NV.napNguoi(); } catch (e) { toast(e.message); return false; }
  H = { hop, xong }; L.dangMo = null; return true;
}
// Cấp hoặc thu một quyền của một người (bảng quyền): đi cùng đường lưu với khung sửa người (luu_nguoi_dung).
async function datQuyen(id, ma, co) {
  await NV.napNguoi();
  const n = NV.timNguoi(id); if (!n) throw new Error('Không tìm thấy người dùng');
  return NV.luuNguoi(id, NV.formDatQuyen(n, ma, co));
}
window.ND = { ve: veNguoiDung, taiKhoan: veTaiKhoan, loaiViec: veLoaiViec, datQuyen,
  sua: async (hop, xong, id) => { if (await trong(hop, xong) && NV.timNguoi(id)) moNguoi(id); },
  them: async (hop, xong) => { if (await trong(hop, xong)) formThem(); },
  chucDanh: async (hop, xong) => { if (await trong(hop, xong)) moChucDanh(); },
  ngheNghiep: async (hop, xong) => { if (await trong(hop, xong)) { if (NV.coNgheNghiep()) moNgheNghiep(); else dongKhung(); } },
  coNgheNghiep: () => NV.coNgheNghiep() };

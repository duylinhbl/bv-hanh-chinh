// LỚP GIAO DIỆN — Bảng điều khiển quản trị (3.0.0). Chỉ máy tính (≥ 900px), chỉ người có quyền Quản trị hệ thống.
// 6 mục: Tổng quan, Người dùng, Bảng quyền, Danh mục, Báo cáo, Hệ thống.
// 1.1.0: mục Báo cáo (báo cáo tháng gửi Công ty) là màn riêng src/bao_cao (baocao.js, nạp khi mở mục).
// 3.1.0 (anh Linh 30/12 "phân quyền sao ko đưa qua quản trị luôn… máy tính hết đi"): một chỗ phân quyền trên máy tính.
//   Người dùng: thêm, sửa ngay trong ô bên phải; Bảng quyền: cấp, thu từng người; Danh mục: chức danh và quyền mặc định, nghề nghiệp.
//   Khung sửa dùng chung của src/tai_khoan (nd.js), ghi cùng một đường lưu (luu_nguoi_dung, luu_chuc_danh).
// Chỉ vẽ và bắt thao tác; dữ liệu, luật đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, $$, esc, khung, baoLoi, toast } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

const MUC = [['tq', 'Tổng quan'], ['nd', 'Người dùng'], ['bq', 'Bảng quyền'], ['dm', 'Danh mục'], ['bc', 'Báo cáo'], ['ht', 'Hệ thống']];
const S = { muc: 'tq', l: { tim: '', khoa: '', chucDanh: '', quyen: '', chuaTK: false, chuaPush: false, nghi: false }, nguoi: null, quyen: null, dm: 'cd' };

async function ve(muc) {
  if (muc) S.muc = muc;
  const k = khung();
  if (!NV.vaoDuoc(A().me)) { k.innerHTML = '<div class="card"><p class="mut">Chức năng dành cho quản trị.</p></div>'; return; }
  if (!NV.laMayTinh(window.innerWidth)) { k.innerHTML = '<div class="card"><h3>Bảng điều khiển</h3><p class="mut">Chỉ dùng trên máy tính.</p></div>'; return; }
  // 3.1.1: nạp sẵn khung sửa dùng chung (nd.js) cùng lúc mở, để các mục không phải nạp giữa chừng (nạp giữa chừng xoá màn).
  // 1.1.0: nạp sẵn cả màn Báo cáo (baocao.js) vì lý do trên.
  if (!window.ND || !window.BAOCAO) return A().moTep(['nd.js', 'baocao.js'], () => ve());
  const l = A().luot();
  k.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
  try { await NV.nap(); } catch (e) { if (l === A().luot()) k.innerHTML = baoLoi(e); return; }
  if (l === A().luot()) veMuc();
}

function veMuc() {
  const d = NV.du();
  khung().innerHTML = `<div class="qt">
    <div class="qt-dau"><h2>Bảng điều khiển</h2><span class="mut">Số liệu lúc ${esc(NV.gio(d.luc))}</span><button class="sec" id="qtnap">Tải lại</button></div>
    <div class="chon2 qt-muc" role="tablist" aria-label="Mục">${MUC.map(([m, t]) =>
      `<button role="tab" aria-selected="${m === S.muc}" class="${m === S.muc ? 'on' : ''}" data-qm="${m}">${t}</button>`).join('')}</div>
    <div id="qtnd"></div></div>`;
  $('#qtnap').onclick = () => ve();
  $$('[data-qm]').forEach(b => b.onclick = () => { S.muc = b.dataset.qm; veMuc(); });
  ({ tq: veTongQuan, nd: veNguoi, bq: veBangQuyen, dm: veDanhMuc, bc: veBaoCao, ht: veHeThong })[S.muc](d);
}

// ---------- Khung sửa dùng chung (nd.js, nạp sẵn khi mở bảng điều khiển) ----------
// Ô vẽ khung sửa: không còn (đã rời màn, đổi mục) thì nd.js tự bỏ qua.
const oSua = () => $('#qtct');
// Lưu xong: nạp lại số liệu; giuKhung = khung sửa còn mở tiếp (chức danh, nghề nghiệp) nên không vẽ lại.
// 3.1.1: đã rời bảng điều khiển trong lúc chờ thì không vẽ đè màn khác.
const conBang = () => !!$('.qt');
const napLai = async giuKhung => {
  const l = A().luot();
  try { await NV.nap(); } catch (e) { return toast(e.message); }
  if (!giuKhung && l === A().luot() && conBang()) veMuc();
};
const vung = () => $('#qtnd');
const the = (so, ten, xau) => `<div class="qt-o${xau ? ' xau' : ''}"><b>${esc(String(so))}</b><span>${esc(ten)}</span></div>`;
const bang = (dau, dong) => `<table class="qt-bang"><thead><tr>${dau.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${dong.join('') || `<tr><td colspan="${dau.length}" class="mut">Không có.</td></tr>`}</tbody></table>`;

// ===== Tổng quan =====
function veTongQuan(d) {
  const t = NV.tongQuan(d), sl = t.saoLuu, kt = t.kiemThu;
  vung().innerHTML = `<div class="qt-luoi">
      ${the(t.hoatDong, 'Người đang làm')}${the(t.chuaTK, 'Chưa có tài khoản', t.chuaTK)}${the(t.chuaPush, 'Chưa bật thông báo', t.chuaPush)}${the(t.loi24, 'Lỗi phần mềm 24 giờ', t.loiChuaXuLy)}
      ${the(kt.tong ? kt.dat + '/' + kt.tong : '—', 'Kiểm thử đêm', kt.loi.length)}${the(sl ? NV.gio(sl.luc) : '—', 'Sao lưu gần nhất', !t.saoLuuOn)}
      ${the(t.soBang, 'Bảng dữ liệu')}${the(t.quanTri.length, 'Người quản trị')}</div>
    <div class="qt-hai">
      <div class="card"><h3>Cần xem</h3>${bang(['Mục', 'Tình trạng'], [
        t.chuaTK ? `<tr data-qd="chuaTK"><td>Người chưa có tài khoản</td><td>${t.chuaTK} người</td></tr>` : '',
        t.chuaPush ? `<tr data-qd="chuaPush"><td>Người chưa bật thông báo</td><td>${t.chuaPush} người</td></tr>` : '',
        kt.loi.length ? `<tr data-qd="ht"><td>Kiểm thử đêm chưa đạt</td><td>${kt.loi.map(esc).join('<br>')}</td></tr>` : '',
        !t.saoLuuOn ? `<tr data-qd="ht"><td>Sao lưu</td><td>${sl ? (sl.ok ? 'Quá 36 giờ chưa sao lưu' : 'Lỗi: ' + esc(sl.loi || '')) : 'Chưa có bản sao lưu'}</td></tr>` : '',
        t.loiChuaXuLy ? `<tr data-qd="ht"><td>Lỗi phần mềm chưa xử lý (24 giờ)</td><td>${t.loiChuaXuLy}</td></tr>` : ''].filter(Boolean))}</div>
      <div class="card"><h3>Quản trị hệ thống</h3><p>${t.quanTri.map(esc).join('<br>') || '—'}</p>
        ${t.baoCao ? `<p class="mut">Báo cáo tuần gửi công ty: ${esc(NV.ngayGio(t.baoCao.luc))}${t.baoCao.ok ? '' : ' · lỗi'}</p>` : ''}
        ${t.baoCaoThang ? `<p class="mut">Báo cáo tháng gửi công ty: ${esc(NV.ngayGio(t.baoCaoThang.luc))}${t.baoCaoThang.ok ? '' : ' · lỗi'}</p>` : ''}</div>
    </div>`;
  $$('[data-qd]').forEach(r => r.onclick = () => {
    const k = r.dataset.qd;
    if (k === 'ht') S.muc = 'ht';
    else { S.muc = 'nd'; Object.assign(S.l, { tim: '', khoa: '', chucDanh: '', quyen: '', chuaTK: k === 'chuaTK', chuaPush: k === 'chuaPush' }); }
    veMuc();
  });
}

// ===== Người dùng =====
function veNguoi(d) {
  const l = S.l, ds = NV.locNguoi(d, l);
  const chon = (id, ds2, v, rong) => `<select id="${id}"><option value="">${rong}</option>${ds2.map(([ma, ten]) => `<option value="${esc(ma)}"${ma === v ? ' selected' : ''}>${esc(ten)}</option>`).join('')}</select>`;
  vung().innerHTML = `<div class="qt-loc">
      <input id="qttim" placeholder="Tìm theo tên" value="${esc(l.tim)}">
      ${chon('qtkhoa', d.khoa.map(k => [k.id, k.ten]), l.khoa, 'Tất cả khoa/phòng')}
      ${chon('qtcd', d.chucDanh.map(c => [c.ma, c.ten]), l.chucDanh, 'Mọi chức danh')}
      ${chon('qtq', d.quyen.map(q => [q.ma, q.ten]), l.quyen, 'Mọi quyền')}
      <label><input type="checkbox" id="qtctk"${l.chuaTK ? ' checked' : ''}> Chưa có tài khoản</label>
      <label><input type="checkbox" id="qtcp"${l.chuaPush ? ' checked' : ''}> Chưa bật thông báo</label>
      <label><input type="checkbox" id="qtnghi"${l.nghi ? ' checked' : ''}> Cả người đã nghỉ</label></div>
    <div class="qt-hai rong">
      <div class="card"><div class="muc"><b>${ds.length} người</b><button class="sec" id="qtthem">Thêm người</button></div>${bang(['Họ tên', 'Khoa/phòng', 'Chức danh', 'Số quyền', 'Tài khoản', 'Thông báo'],
        ds.map(n => `<tr data-qn="${n.id}" class="${n.id === S.nguoi ? 'on' : ''}${n.hoat_dong === false ? ' nghi' : ''}">
          <td>${esc(n.ho_ten)}</td><td>${esc(NV.tenKhoa(d, n.khoa_phong_id))}</td><td>${esc(NV.tenCD(d, n.chuc_danh_ma))}</td>
          <td>${(n.quyen || []).length}</td><td>${n.auth_id ? 'Có' : '<span class="tag red">Chưa</span>'}</td>
          <td>${NV.coThongBao(d, n) ? 'Đã bật' : n.auth_id ? '<span class="tag amb">Chưa</span>' : ''}</td></tr>`))}</div>
      <div id="qtct"></div></div>`;
  const doi = (id, k, f = e => e.target.value) => { $(id).onchange = e => { l[k] = f(e); veNguoi(d); }; };
  doi('#qtkhoa', 'khoa'); doi('#qtcd', 'chucDanh'); doi('#qtq', 'quyen');
  doi('#qtctk', 'chuaTK', e => e.target.checked); doi('#qtcp', 'chuaPush', e => e.target.checked); doi('#qtnghi', 'nghi', e => e.target.checked);
  $('#qttim').oninput = e => { l.tim = e.target.value; const v = e.target.selectionStart; veNguoi(d); const o = $('#qttim'); o.focus(); o.setSelectionRange(v, v); };
  $$('[data-qn]').forEach(r => r.onclick = () => { S.nguoi = r.dataset.qn; veNguoi(d); });
  $('#qtthem').onclick = () => window.ND.them(oSua, () => napLai());
  if (S.nguoi) veChiTietNguoi(d, S.nguoi);
}

function veChiTietNguoi(d, id) {
  const n = d.nguoi.find(x => x.id === id), o = $('#qtct');
  if (!n || !o) return;
  const nhom = NV.quyenCuaNguoi(d, n), ls = NV.lichSu(d, id);
  o.innerHTML = `<div class="card">
    <h3>${esc(n.ho_ten)}</h3>
    <p class="mut">${esc([NV.tenCD(d, n.chuc_danh_ma), NV.tenKhoa(d, n.khoa_phong_id)].filter(Boolean).join(' · '))}</p>
    ${nhom.length ? nhom.map(g => `<div class="qt-nhom"><b>${esc(g.ten)}</b>${g.ds.map(q => `<div class="qt-q${q.nguon === 'thu' ? ' thu' : ''}">
      <span>${esc(q.ten)}${q.khoa.length ? ' (' + q.khoa.map(esc).join(', ') + ')' : ''}</span><span class="tag${q.nguon === 'thu' ? ' red' : q.nguon === 'cap' ? ' amb' : ''}">${NV.NHAN_NGUON[q.nguon]}</span></div>`).join('')}</div>`).join('')
      : '<p class="mut">Không có quyền.</p>'}
    <button class="full" id="qtsua">Sửa</button>
    <h3 style="margin-top:14px">Lịch sử cấp, thu quyền</h3>
    ${bang(['Lúc', 'Nội dung', 'Người làm'], ls.slice(0, 30).map(x => `<tr><td>${esc(NV.ngayGio(x.luc))}</td><td>${esc(x.viec)}${x.ghi ? `<div class="mut">${esc(x.ghi)}</div>` : ''}</td><td>${esc(x.boi)}</td></tr>`))}
  </div>`;
  $('#qtsua').onclick = () => window.ND.sua(oSua, () => napLai(), id);
}

// ===== Bảng quyền =====
// Bấm một quyền: người đang có (kèm nguồn), Thu từng người; Cấp cho người chưa có. Thu quyền mặc định theo chức danh = thu lại riêng người đó.
function veBangQuyen(d) {
  const nhom = NV.bangQuyen(d);
  vung().innerHTML = `<div class="qt-hai rong">
    <div class="card">${bang(['Quyền', 'Mặc định theo chức danh', 'Số người'], nhom.flatMap(g => [
      `<tr class="qt-tn"><td colspan="3">${esc(g.ten)}</td></tr>`,
      ...g.ds.map(q => `<tr data-qq="${esc(q.ma)}" class="${q.ma === S.quyen ? 'on' : ''}"><td>${esc(q.ten)}${q.theoKhoa ? ' <span class="mut">(theo khoa)</span>' : ''}</td>
        <td>${q.macDinh.map(esc).join(', ') || '<span class="mut">—</span>'}</td><td>${q.soNguoi}</td></tr>`)]))}</div>
    <div id="qtqn"></div></div>`;
  $$('[data-qq]').forEach(r => r.onclick = () => { S.quyen = r.dataset.qq; veBangQuyen(d); });
  if (!S.quyen) return;
  const ma = S.quyen, ds = NV.nguoiCo(d, ma), chua = NV.nguoiChuaCo(d, ma);
  $('#qtqn').innerHTML = `<div class="card"><h3>${esc(NV.tenQuyen(d, ma))}</h3>
    <div class="row qt-cap"><select id="qtcapn" aria-label="Người được cấp"><option value="">Chọn người</option>${chua.map(n =>
      `<option value="${n.id}">${esc(n.ho_ten)}${n.khoa_phong_id ? ' · ' + esc(NV.tenKhoa(d, n.khoa_phong_id)) : ''}</option>`).join('')}</select>
      <button id="qtcap">Cấp</button></div>
    <div class="muc"><b>${ds.length} người</b></div>
    ${bang(['Họ tên', 'Khoa/phòng', 'Nguồn', ''], ds.map(({ n, nguon }) => `<tr><td data-qn="${n.id}">${esc(n.ho_ten)}</td><td>${esc(NV.tenKhoa(d, n.khoa_phong_id))}</td>
      <td>${NV.NHAN_NGUON[nguon.loai]}${(nguon.khoa || []).length ? ' (' + nguon.khoa.map(esc).join(', ') + ')' : ''}</td>
      <td><button class="sec qt-thu" data-thu="${n.id}">Thu</button></td></tr>`))}</div>`;
  $$('#qtqn [data-qn]').forEach(r => r.onclick = () => { S.muc = 'nd'; S.nguoi = r.dataset.qn; veMuc(); });
  const dat = (b, id, co) => {
    const n = d.nguoi.find(x => x.id === id); if (!n) return;
    if (!co && ma === 'quan_tri' && id === A().me.id && !confirm('Thu quyền Quản trị của chính mình? Sau khi lưu sẽ không vào lại màn này được.')) return;
    if (!co && !confirm('Thu quyền ' + NV.tenQuyen(d, ma) + ' của ' + n.ho_ten + '?')) return;
    b.disabled = true;
    window.ND.datQuyen(id, ma, co).then(() => { toast(co ? 'Đã cấp' : 'Đã thu'); napLai(); }, e => { b.disabled = false; toast(e.message); });
  };
  $('#qtcap').onclick = e => { const id = $('#qtcapn').value; if (!id) return toast('Chọn người'); dat(e.currentTarget, id, true); };
  $$('[data-thu]').forEach(b => b.onclick = e => dat(e.currentTarget, b.dataset.thu, false));
}

// ===== Danh mục =====
const DM = [['cd', 'Chức danh và quyền mặc định'], ['nn', 'Nghề nghiệp']];
function veDanhMuc() {
  vung().innerHTML = `<div class="qt-dm"><div class="chon2" role="tablist" aria-label="Danh mục">${DM.map(([m, t]) =>
      `<button role="tab" aria-selected="${m === S.dm}" class="${m === S.dm ? 'on' : ''}" data-dm="${m}">${t}</button>`).join('')}</div>
    <div id="qtct" style="margin-top:12px"></div></div>`;
  $$('[data-dm]').forEach(b => b.onclick = () => { S.dm = b.dataset.dm; veDanhMuc(); });
  if (S.dm === 'cd') window.ND.chucDanh(oSua, napLai); else window.ND.ngheNghiep(oSua, napLai);
}

// ===== Báo cáo (màn riêng src/bao_cao, nạp khi mở) =====
function veBaoCao() {
  vung().innerHTML = '<div id="qtbc"></div>';
  window.BAOCAO.ve($('#qtbc'));
}

// ===== Hệ thống =====
function veHeThong(d) {
  const kt = d.kiemThu, ktLoi = kt.filter(k => !k.dat);
  vung().innerHTML = `<div class="qt-hai">
    <div class="card"><h3>Kiểm thử đêm${kt.length ? ' · ' + esc(NV.ngayGio(kt[0].luc)) : ''}</h3>
      <p>${kt.length ? `${kt.length - ktLoi.length}/${kt.length} đạt` : 'Chưa có kết quả.'}</p>
      ${ktLoi.length ? bang(['Mục chưa đạt', 'Chi tiết'], ktLoi.map(k => `<tr><td>${esc(k.ten)}</td><td>${esc(k.chi_tiet || '')}</td></tr>`)) : ''}</div>
    <div class="card"><h3>Sao lưu</h3>${bang(['Lúc', 'Bảng', 'Dòng', 'Tệp', 'Dung lượng', 'Kết quả'], d.saoLuu.map(s =>
      `<tr><td>${esc(NV.ngayGio(s.luc))}</td><td>${s.so_bang ?? ''}</td><td>${s.so_dong ?? ''}</td><td>${s.so_tep ?? ''}</td><td>${NV.doiByte(s.byte)}</td>
        <td>${s.ok ? 'Đạt' : '<span class="tag red">Lỗi</span> ' + esc(s.loi || '')}</td></tr>`))}</div></div>
    <div class="card"><h3>Lỗi phần mềm 7 ngày</h3>${bang(['Lúc', 'Người dùng', 'Màn', 'Nội dung', 'Số lần', 'Phiên bản', 'Xử lý'], NV.loiGan(d).map(x =>
      `<tr><td>${esc(NV.ngayGio(x.luc))}</td><td>${esc(x.nguoi || '')}</td><td>${esc(x.man || '')}</td><td>${esc(x.thong_diep || '')}</td>
        <td>${x.so_lan || 1}</td><td>${esc(x.ver || '')}</td><td>${x.xong ? 'Đã xử lý' : ''}</td></tr>`))}</div>`;
}

window.QUANTRI = { ve };

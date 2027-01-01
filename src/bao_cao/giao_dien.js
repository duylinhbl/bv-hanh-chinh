// LỚP GIAO DIỆN — Báo cáo tháng gửi Công ty (1.1.0), vẽ trong Quản trị > Báo cáo (máy tính, quyền Quản trị hệ thống).
// Xem trước bản sẽ gửi, bỏ / lấy lại dòng kế hoạch chuyển tiếp, gửi thử riêng anh Linh, lịch sử gửi.
// Chỉ vẽ và bắt thao tác; dữ liệu, luật đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { esc, baoLoi, toast } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

let O = null;          // ô Quản trị giao để vẽ
const con = o => o && o.isConnected;

async function ve(o) {
  if (o) O = o;
  if (!con(O)) return;
  if (!NV.vaoDuoc(A().me)) { O.innerHTML = '<div class="card"><p class="mut">Chức năng dành cho quản trị.</p></div>'; return; }
  const l = A().luot();
  O.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
  let d;
  try { d = await NV.nap(); } catch (e) { if (l === A().luot() && con(O)) O.innerHTML = baoLoi(e); return; }
  if (l === A().luot() && con(O)) veBang(d);
}

function veBang(d) {
  const dong = x => `<li>${esc(x.replace(/^- /, ''))}</li>`;
  O.innerHTML = `<div class="qt-hai">
    <div class="card"><h3>Báo cáo tháng ${esc(d.thang)}</h3>
      <p class="mut">Gửi ông Hồng Chí Bình, Phòng KHĐT · ${d.daGuiLuc ? 'Đã gửi ' + esc(NV.ngayGio(d.daGuiLuc)) : 'Ngày gửi ' + esc(d.ngayGui) + ' 08:45'}</p>
      <div class="muc"><b>Công tác từ ${esc(d.tu)} đến ${esc(d.den)}</b></div><ul>${d.congViec.map(dong).join('')}</ul>
      <div class="muc"><b>Kế hoạch tháng ${esc(d.thangKH)}</b></div>
      <ul>${d.keHoach.map((x, i) => `<li>${esc(x.d.replace(/^- /, ''))}${x.chuyenTiep ? ` <span class="tag amb">Chuyển tiếp</span> <button class="sec" data-bo="${i}">Bỏ</button>` : ''}</li>`).join('')}</ul>
      ${d.daBo.length ? `<div class="muc"><b>Đã bỏ</b></div><ul>${d.daBo.map((x, i) => `<li class="mut">${esc(x.replace(/^- /, ''))} <button class="sec" data-ll="${i}">Lấy lại</button></li>`).join('')}</ul>` : ''}
      <div class="row"><button class="sec" id="bcnap">Tải lại</button><button class="sec" id="bcthu">Gửi thử</button></div></div>
    <div class="card"><h3>Lịch sử gửi</h3><table class="qt-bang"><thead><tr><th>Tháng</th><th>Lúc</th><th>Kết quả</th></tr></thead><tbody>${
      d.lichSu.map(r => `<tr><td>${esc(r.thang)}</td><td>${esc(NV.ngayGio(r.luc))}</td><td>${r.ok ? NV.ketQua(r) : '<span class="tag red">Lỗi</span> ' + esc(r.loi || '')}</td></tr>`).join('')
      || '<tr><td colspan="3" class="mut">Không có.</td></tr>'}</tbody></table></div></div>`;
  const lam = (b, viec, bao) => { b.disabled = true; viec().then(() => { toast(bao); ve(); }, e => { b.disabled = false; toast(e.message); }); };
  O.querySelectorAll('[data-bo]').forEach(b => b.onclick = e => lam(e.currentTarget, () => NV.bo(d, d.keHoach[+b.dataset.bo].d), 'Đã bỏ'));
  O.querySelectorAll('[data-ll]').forEach(b => b.onclick = e => lam(e.currentTarget, () => NV.layLai(d, d.daBo[+b.dataset.ll]), 'Đã lấy lại'));
  O.querySelector('#bcnap').onclick = () => ve();
  O.querySelector('#bcthu').onclick = e => { if (confirm('Gửi thử bản này tới duylinhbl@gmail.com?')) lam(e.currentTarget, () => NV.guiThu(d), 'Đã gửi thử'); };
}

window.BAOCAO = { ve };

// LỚP GIAO DIỆN — Lịch công ty (2.19.0): thẻ trong Văn bản đến, lịch làm việc tuần của Công ty dạng bảng theo ngày.
// Chỉ vẽ và bắt thao tác; dữ liệu, luật đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, esc, baoLoi } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';

const C = { tuNgay: null };
// o: phần tử chứa (thẻ Lịch công ty của màn Văn bản đến).
async function ve(o, tuNgay) {
  if (tuNgay !== undefined) C.tuNgay = tuNgay;
  const l = A().luot();
  o.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
  let r;
  try { r = await NV.xem(C.tuNgay); } catch (e) { if (l === A().luot() && o.isConnected) o.innerHTML = baoLoi(e); return; }
  if (l !== A().luot() || !o.isConnected) return;
  const t = r.tuan, mau = NV.mauTo(r.to), nhom = t ? NV.theoNgay(r.muc, mau) : [];
  o.innerHTML = `<div class="card lct">
    <div class="row" style="justify-content:space-between;gap:8px;align-items:center">
      <button class="sec" id="lcttr"${r.truoc ? '' : ' disabled'} aria-label="Tuần trước">‹ Tuần trước</button>
      <b style="text-align:center">${t ? esc(NV.nhanTuan(t)) : 'Lịch công ty'}</b>
      <button class="sec" id="lctsa"${r.sau ? '' : ' disabled'} aria-label="Tuần sau">Tuần sau ›</button></div>
    ${t ? `<div class="mut" style="margin-top:4px">${esc(t.so_ky_hieu || '')}${t.so_ky_hieu ? ' · ' : ''}Ban hành ${NV.ngayVN(t.ngay_ban_hanh)}${t.so_ban > 1 ? ' · bản bổ sung' : ''} · <a href="#" id="lctvb">Xem văn bản</a></div>` : ''}
    ${!t ? '<p class="mut">Chưa có lịch.</p>' : !nhom.length ? '<p class="mut">Không đọc được bảng lịch, xem văn bản gốc.</p>' : `<table class="lct-bang">
      <thead><tr><th style="width:56px">Giờ</th><th>Nội dung</th></tr></thead>
      <tbody>${nhom.map(g => `<tr class="lct-ngay"><td colspan="2"><b>${esc(g.nhan || 'Chưa rõ ngày')}</b></td></tr>${g.muc.map(dong).join('')}`).join('')}</tbody></table>`}
  </div>`;
  if (r.truoc) $('#lcttr').onclick = () => ve(o, r.truoc);
  if (r.sau) $('#lctsa').onclick = () => ve(o, r.sau);
  if ($('#lctvb')) $('#lctvb').onclick = e => { e.preventDefault(); A().moMan(() => A().moTep(['vanbanden.js'], () => window.VANBANDEN.veChiTiet(t.van_ban_den_id))); };
}
const dong = m => `<tr class="${m.to ? 'lct-to' : ''}"><td>${esc(m.gio || '')}</td><td>${esc(m.noi_dung || '')}
  ${m.thanh_phan ? `<div class="mut">Thành phần: ${esc(m.thanh_phan)}</div>` : ''}${m.dia_diem ? `<div class="mut">Địa điểm: ${esc(m.dia_diem)}</div>` : ''}${m.chuan_bi ? `<div class="mut">Chuẩn bị: ${esc(m.chuan_bi)}</div>` : ''}</td></tr>`;

window.LICHCONGTY = { ve };

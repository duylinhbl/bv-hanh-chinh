// LỚP GIAO DIỆN — Lịch công ty (2.19.1): thẻ trong Văn bản đến, hiện nguyên tệp lịch tuần của Công ty (bản ban hành sau cùng),
// tô vàng dòng có Bệnh viện, Bí thư các chi bộ…. Chỉ vẽ và bắt thao tác; dữ liệu, luật đi qua nghiep_vu.js.
import * as NV from './nghiep_vu.js';
import { $, esc, baoLoi } from '../chung/khung.js';
import { app as A } from '../chung/ung_dung.js';
import { vePdf, taiPdfJs } from '../chung/xem_pdf.js';

const C = { tuNgay: null, dung: null };
// o: phần tử chứa (thẻ Lịch công ty của màn Văn bản đến).
async function ve(o, tuNgay) {
  if (tuNgay !== undefined) C.tuNgay = tuNgay;
  if (C.dung) { C.dung(); C.dung = null; }
  const l = A().luot(), conMoi = () => l === A().luot() && o.isConnected;
  o.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
  let r;
  try { r = await NV.xem(C.tuNgay); } catch (e) { if (conMoi()) o.innerHTML = baoLoi(e); return; }
  if (!conMoi()) return;
  const t = r.tuan, p = t && NV.banXem(t.tep);
  o.innerHTML = `<div class="card lct">
    <h3 style="margin:0">${t ? esc(NV.nhanTuan(t)) : 'Lịch công ty'}</h3>
    ${t ? `<div class="mut" style="margin-top:4px">${esc(t.so_ky_hieu || '')}${t.so_ky_hieu ? ' · ' : ''}Ban hành ${NV.ngayVN(t.ngay_ban_hanh)}${t.so_ban > 1 ? ' · bản bổ sung' : ''} · <a href="#" id="lctvb">Xem văn bản</a></div>` : ''}
    <div class="lct-nut"><button class="sec" id="lcttr"${r.truoc ? '' : ' disabled'}>‹ Tuần trước</button><button class="sec" id="lctsa"${r.sau ? '' : ' disabled'}>Tuần sau ›</button></div>
    ${!t ? '<p class="mut">Chưa có lịch.</p>' : !p ? '<p class="mut">Tệp lịch chưa tải xong.</p>' : '<div class="lct-tep" id="lcttep">Đang mở…</div>'}
  </div>`;
  if (r.truoc) $('#lcttr').onclick = () => ve(o, r.truoc);
  if (r.sau) $('#lctsa').onclick = () => ve(o, r.sau);
  if ($('#lctvb')) $('#lctvb').onclick = e => { e.preventDefault(); A().moMan(() => A().moTep(['vanbanden.js'], () => window.VANBANDEN.veChiTiet(t.van_ban_den_id))); };
  if (!p) return;
  const k = $('#lcttep'), mau = NV.mauTo(r.to);
  try {
    const [buf] = await Promise.all([NV.noiDung(p), taiPdfJs()]);
    if (!conMoi()) return;
    C.dung = await vePdf(k, buf, { to: chu => NV.laDong(chu, mau) });
  } catch (e) { if (conMoi()) k.innerHTML = `<p style="color:#b91c1c">Không mở được tệp lịch: ${esc(e.message || String(e))}</p>`; }
}

window.LICHCONGTY = { ve };

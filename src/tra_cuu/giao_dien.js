// Giao diện màn Tra cứu: đầu mối 4 nhánh, tra ICD-10, tra thuốc & gắn mã BHYT. Không biết bảng hay hàm máy chủ nào.
import * as NV from './nghiep_vu.js';
import { $, esc, toast, khung, baoLoi } from '../chung/khung.js';
import { app } from '../chung/ung_dung.js';

const moMan = f => { const a = app(); return a && a.moMan ? a.moMan(f) : f(); };
// v224: lùi 1 bước lịch sử như phím Back; chạy riêng (không có khung app) thì vẽ thẳng màn trước.
const lui = khac => { const a = app(); return a && a.quayLai ? a.quayLai() : khac(); };
const BIEU = { icd10: () => moMan(() => veIcd()), thuoc: () => moMan(() => veThuoc()) };

// ───────── Đầu mối ─────────
async function ve() {
  const n = khung(); n.innerHTML = '<p class="mut">Đang tải…</p>';
  try { await NV.napNguon(); } catch (e) { n.innerHTML = baoLoi(e); return; }
  n.innerHTML = `<div class="card"><h3>Tra cứu chuyên môn</h3>
    <p class="mut">Các danh mục dùng chung của bệnh viện.</p></div>` + NV.NHANH.map(the).join('');
  n.querySelectorAll('[data-nh]').forEach(el => { const mo = BIEU[el.dataset.nh]; if (mo) el.onclick = mo; });
}
function the(nh) {
  const g = NV.nguonCua(nh.ma), san = NV.sanSang(nh);
  const phu = san
    ? `<div class="mut" style="margin-top:6px">${esc(NV.so(g.so_dong))} mục · ${esc(g.ban || '')}${g.cap_nhat ? ' · cập nhật ' + esc(NV.ngayVN(g.cap_nhat)) : ''}</div>`
    : `<div class="mut" style="margin-top:6px">Chưa có dữ liệu${nh.cho ? ` — đang chờ ${esc(nh.cho)} cung cấp` : ''}.</div>`;
  return `<div class="card${san ? ' v' : ''}"${san ? ` data-nh="${nh.ma}"` : ''}>
    <h3>${esc(nh.ten)}${san ? '' : ' <span class="tag amb">chưa có</span>'}</h3>
    <p class="mut" style="margin:4px 0 0">${esc(nh.mo)}</p>${phu}</div>`;
}

// ───────── ICD-10 ─────────
async function veIcd() {
  const n = khung();
  try { await NV.napNguon(); } catch (e) { n.innerHTML = baoLoi(e); return; }
  const g = NV.nguonCua('icd10'), st = NV.ICD;
  n.innerHTML = `<button class="sec" id="tcve" style="margin-bottom:10px">← Tra cứu</button>
  <div class="card"><h3>Tra cứu mã bệnh ICD-10</h3>
    <label for="iq">Mã bệnh hoặc tên bệnh <small class="mut">(gõ không dấu cũng ra)</small>
      <input id="iq" placeholder="vd: K59.1, tieu chay, tang huyet ap" value="${esc(st.q)}"></label>
    <label style="display:flex;align-items:center;gap:8px">
      <input type="checkbox" id="ibc" ${st.bc ? 'checked' : ''}> Chỉ mã dùng được làm bệnh chính</label>
    <button class="full" id="igo">Tra cứu</button>
    <p class="mut" style="margin-top:8px">Danh mục có <b>${esc(NV.so(g.so_dong))}</b> mã.
      Nguồn: ${esc(g.ban || 'chưa ghi nguồn')}.</p>
  </div><div id="ikq"></div>`;
  $('#tcve').onclick = () => lui(ve);   // v224
  const go = () => { st.q = $('#iq').value; st.bc = $('#ibc').checked; chayIcd(); };
  $('#igo').onclick = go; $('#iq').onkeydown = e => { if (e.key === 'Enter') go(); };
  if (st.q) chayIcd();
}
async function chayIcd() {
  const o = $('#ikq'); if (!o) return; o.innerHTML = '<p class="mut">Đang tra…</p>';
  let kq; try { kq = await NV.traIcd(); } catch (e) { if ($('#ikq')) o.innerHTML = baoLoi(e); return; }
  if (!$('#ikq')) return;
  // Bác sĩ quen tay gõ mã cũ (A90, K35, I84…) thì báo ngay mã đã huỷ, không im lặng "không tìm thấy".
  const canhBao = kq.huy.length ? `<div class="card" style="border-left:4px solid var(--red)">
    <h3 style="margin:0;color:var(--red)"><i class="ic" data-i="canh-bao"></i> ${kq.huy.length} mã dưới đây ĐÃ HUỶ</h3>
    <p class="mut" style="margin:6px 0">Theo Thông tư 06/2026/TT-BYT (hiệu lực 01/7/2026).
      Phải chọn mã khác trong danh mục hiện hành thay thế, dùng tiếp là bị xuất toán.</p>
    ${kq.huy.map(x => `<div class="mut">• <b>${esc(x.ma)}</b> — ${esc(x.ten || '')}</div>`).join('')}
  </div>` : '';
  if (!kq.ma.length) { o.innerHTML = canhBao + '<p class="mut">Không có mã nào đang hiệu lực khớp. Thử gõ tên bệnh thay vì mã, hoặc ngược lại.</p>'; return; }
  o.innerHTML = canhBao + `<p class="mut">${kq.ma.length >= NV.GH_ICD ? 'Hiện ' + NV.GH_ICD + ' mã đầu, gõ thêm cho gọn.' : kq.ma.length + ' mã.'}</p>` + kq.ma.map(dongIcd).join('');
}
const dongIcd = r => `<div class="card">
  <h3 style="margin:0">${esc(r.ma)} — ${esc(r.ten)}</h3>
  ${r.ten_en ? `<div class="mut" style="margin-top:2px">${esc(r.ten_en)}</div>` : ''}
  <div class="row" style="margin-top:6px">
    ${r.ten_nhom3 ? `<span class="tag">${esc(r.ten_nhom3)}</span>` : ''}
    ${NV.coCua(r).map(([, m, t]) => `<span class="tag ${m}">${esc(t)}</span>`).join('')}
  </div>
  ${r.huong_dan ? `<div class="mut" style="margin-top:6px">${esc(r.huong_dan)}</div>` : ''}
  ${r.ten_chuong ? `<div class="mut" style="margin-top:4px">Chương: ${esc(r.ten_chuong)}</div>` : ''}
</div>`;

// ───────── Thuốc & BHYT ─────────
async function veThuoc() {
  const n = khung(); n.innerHTML = '<p class="mut">Đang tải…</p>';
  let th; try { th = await NV.moThuoc(); } catch (e) { n.innerHTML = baoLoi(e); return; }
  n.innerHTML = `<button class="sec" id="tlen" style="margin-bottom:10px">← Tra cứu</button>
  <div class="card"><h3><i class="ic" data-i="thuoc"></i> Tra cứu thuốc bệnh viện</h3>
    <label for="tq">Tên thuốc, hoạt chất hoặc mã ATC <small class="mut">(gõ không dấu cũng ra)</small></label>
    <input id="tq" placeholder="vd: amlodipin, morphin, C09AA" value="${esc(th.q)}" autocomplete="off">
    <label for="tnhom">Nhóm</label>
    <select id="tnhom">
      <option value="">Tất cả nhóm</option>
      <option value="THUỐC TÂN DƯỢC">Thuốc tân dược</option>
      <option value="THUỐC GÂY NGHIỆN">Thuốc gây nghiện</option>
      <option value="THUỐC HƯỚNG THẦN">Thuốc hướng thần</option>
    </select>
    <button class="full" id="tgo">Tra cứu</button>
    <p class="mut" style="margin-top:8px">Danh mục thuốc bệnh viện: <b>${th.tong}</b> thuốc.</p>
  </div><div id="tkq"></div>`;
  $('#tlen').onclick = () => lui(ve);
  $('#tnhom').value = th.nhom;
  const go = () => { th.q = $('#tq').value; th.nhom = $('#tnhom').value; chayThuoc(); };
  $('#tgo').onclick = go; $('#tq').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#tnhom').onchange = go;
  chayThuoc();
}
async function chayThuoc() {
  const o = $('#tkq'); if (!o) return; o.innerHTML = '<p class="mut">Đang tra…</p>';
  let ds; try { ds = await NV.timThuoc(); } catch (e) { if ($('#tkq')) o.innerHTML = baoLoi(e); return; }
  if (!$('#tkq')) return;
  if (!ds.length) { o.innerHTML = '<p class="mut">Không có thuốc nào khớp. Thử gõ hoạt chất thay vì tên biệt dược.</p>'; return; }
  o.innerHTML = `<p class="mut">${ds.length >= NV.GH_THUOC ? 'Hiện ' + NV.GH_THUOC + ' thuốc đầu, gõ thêm cho gọn.' : ds.length + ' thuốc.'}</p>` + ds.map(dongThuoc).join('');
  o.querySelectorAll('[data-id]').forEach(el => el.onclick = () => moMan(() => chiTietThuoc(el.dataset.id)));
}
const dongThuoc = r => `<div class="card v" data-id="${r.id}">
  <h3>${esc(r.ten)}</h3>
  <div class="row">${r.hoat_chat ? `<span class="tag">${esc(r.hoat_chat)}</span>` : ''}${r.ham_luong ? `<span class="tag bq">${esc(r.ham_luong)}</span>` : ''}${NV.DAC_BIET[r.nhom] ? '<span class="tag red">' + esc(r.nhom.replace('THUỐC ', '')) + '</span>' : ''}</div>
  ${r.atc_nhom ? `<div class="mut" style="margin-top:6px">${esc(r.atc_nhom)}</div>` : ''}
</div>`;
const nutVeDs = () => '<button class="sec" id="tve" style="margin-bottom:10px">← Về danh sách</button>';

async function chiTietThuoc(id) {
  const n = khung(); n.innerHTML = '<p class="mut">Đang mở…</p>';
  let ct; try { ct = await NV.chiTietThuoc(id); } catch (e) { ct = { thuoc: null }; }
  const t = ct.thuoc, quyen = NV.TH.quyen;
  if (!t) { n.innerHTML = '<p class="mut">Không mở được thuốc này.</p>' + nutVeDs(); $('#tve').onclick = () => { NV.TH.dangXem = null; lui(veThuoc); }; return; }
  n.innerHTML = `${nutVeDs()}
  <div class="card">
    <h2 style="margin:0">${esc(t.ten)}</h2>
    <div class="row" style="margin-top:8px">
      ${t.hoat_chat ? `<span class="tag">${esc(t.hoat_chat)}</span>` : ''}
      ${t.ham_luong ? `<span class="tag bq">${esc(t.ham_luong)}</span>` : ''}
      ${t.dvt ? `<span class="tag">${esc(t.dvt)}</span>` : ''}
    </div>
    ${NV.DAC_BIET[t.nhom] ? `<p class="xacnhan" style="margin-top:10px"><i class="ic" data-i="canh-bao"></i> ${esc(NV.DAC_BIET[t.nhom])}</p>` : ''}
    <dl class="dl" style="margin-top:10px">
      ${t.atc_nhom ? `<div><dt class="dl-n">Nhóm dược lý (ATC)</dt><dd>${esc(t.atc_nhom)}</dd></div>` : ''}
      ${t.ma_atc ? `<div><dt class="dl-n">Mã ATC</dt><dd>${esc(t.ma_atc)}</dd></div>` : ''}
      ${t.ma_byt ? `<div><dt class="dl-n">Mã báo cáo BYT</dt><dd>${esc(t.ma_byt)}</dd></div>` : ''}
      <div><dt class="dl-n">Mã nội viện</dt><dd>${esc(t.ma_bc)}</dd></div>
      ${t.don_gia != null ? `<div><dt class="dl-n">Đơn giá</dt><dd>${esc(NV.tien(t.don_gia))}${t.don_gia_min != null && Number(t.don_gia_min) !== Number(t.don_gia) ? ' <span class="mut">(thấp nhất ' + esc(NV.tien(t.don_gia_min)) + ')</span>' : ''}</dd></div>` : ''}
    </dl>
  </div>
  <div class="card">
    <h3>Mã thanh toán bảo hiểm ICD-10</h3>
    ${bangIcd(ct.gan, quyen)}
    <p class="mut" style="margin-top:10px">Do khoa Dược và phòng KHTH gắn. Không thay thế chỉ định của bác sĩ điều trị.</p>
    ${quyen ? '<button class="sec" id="tgan" style="margin-top:6px">Gắn mã ICD-10</button>' : ''}
  </div>
  <div id="tform"></div>`;
  $('#tve').onclick = () => { NV.TH.dangXem = null; lui(veThuoc); };
  if ($('#tgan')) $('#tgan').onclick = () => formGan(t);
  if (quyen) n.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => {
    const loi = await NV.goIcd(b.dataset.go); if (loi) return toast(loi);
    toast('Đã gỡ mã'); chiTietThuoc(NV.TH.dangXem); });
}
function bangIcd(ds, quyen) {
  if (!ds.length) return '<p class="mut">Chưa gắn mã nào. Khoa Dược hoặc phòng KHTH gắn mã ở nút bên dưới.</p>';
  return `<table class="tb tb-icd"><thead><tr><th>Mã ICD-10</th><th>Chỉ định</th>${quyen ? '<th><span class="chi-doc">Thao tác</span></th>' : ''}</tr></thead>
  <tbody>${ds.map(x => `<tr>
    <td><b>${esc(x.ma_icd)}</b>${x.duyet ? ' <span class="tag grn">đã duyệt</span>' : ''}</td>
    <td>${esc(x.chi_dinh || x.ten_icd || '')}
      <div class="mut" style="font-size:.86em;margin-top:2px">${esc(x.nguon)}${x.nguoi_gan && x.nguoi_gan.ho_ten ? ' · ' + esc(x.nguoi_gan.ho_ten) : ''} · ${esc(NV.ngayVN(x.gan_luc))}</div></td>
    ${quyen ? `<td><button class="sec nho" data-go="${x.id}" aria-label="Gỡ mã ${esc(x.ma_icd)}">Gỡ</button></td>` : ''}
  </tr>`).join('')}</tbody></table>`;
}
async function formGan(t) {
  const o = $('#tform');
  if (!(await NV.coIcd())) {
    o.innerHTML = `<div class="card"><h3>Gắn mã ICD-10</h3>
      <p class="xacnhan">Chưa nạp danh mục mã ICD-10 theo TT 06/2026 nên chưa gắn mã được.</p></div>`;
    o.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return;
  }
  o.innerHTML = `<div class="card"><h3>Gắn mã ICD-10 cho ${esc(t.ten)}</h3>
    <label for="tim">Tìm mã bệnh <small class="mut">(gõ mã hoặc tên bệnh, không dấu cũng ra)</small></label>
    <input id="tim" placeholder="vd: K59 hoặc tieu chay" autocomplete="off">
    <div id="tgoi"></div>
    <label for="tcd">Chỉ định ghi trên thẻ <small class="mut">(để trống thì lấy tên bệnh)</small></label>
    <input id="tcd" placeholder="vd: Tiêu chảy chức năng" autocomplete="off">
    <div class="row" style="gap:8px;margin-top:8px"><button id="tluu" disabled>Lưu mã</button><button class="sec" id="thuy">Thôi</button></div>
    <p class="mut" style="margin-top:8px">Mã gắn ở đây ghi kèm tên anh/chị và ngày gắn. Khoa Dược duyệt lại trước khi bác sĩ dùng.</p>
  </div>`;
  let chon = null, hen;
  const tim = $('#tim'), goi = $('#tgoi');
  tim.oninput = () => { clearTimeout(hen); hen = setTimeout(async () => {
    const ds = await NV.goiYIcd(tim.value).catch(() => []);
    if (tim.value.trim().length < 2) { goi.innerHTML = ''; return; }
    goi.innerHTML = ds.map(x => `<button type="button" class="chip them" data-ma="${esc(x.ma)}" data-ten="${esc(x.ten)}">${esc(x.ma)} — ${esc(x.ten)}</button>`).join('') || '<p class="mut">Không có mã nào khớp.</p>';
    goi.querySelectorAll('[data-ma]').forEach(b => b.onclick = () => {
      chon = { ma: b.dataset.ma, ten: b.dataset.ten }; tim.value = chon.ma + ' — ' + chon.ten; goi.innerHTML = ''; $('#tluu').disabled = false; });
  }, 250); };
  $('#thuy').onclick = () => { o.innerHTML = ''; };
  $('#tluu').onclick = async () => {
    if (!chon) return;
    const b = app().ban($('#tluu')); const loi = await NV.ganIcd(t, chon, $('#tcd').value); app().ban(b, false);
    if (loi) return toast(loi);
    toast('Đã gắn mã ' + chon.ma); o.innerHTML = ''; chiTietThuoc(t.id);
  };
}

window.TRACUU = { ve, veIcd };
window.TRATHUOC = { ve: veThuoc };

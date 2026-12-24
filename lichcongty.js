// TỰ SINH từ src/lich_cong_ty/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/lich_cong_ty/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/lich_cong_ty/du_lieu.js
  var sb = () => mayChu();
  var xem = async (tuNgay) => lay(await sb().rpc("lich_cong_ty_xem", { p_tu_ngay: tuNgay || null }));

  // src/chung/ngay.js
  var TH = ["CN", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"];
  var p2 = (x) => String(x).padStart(2, "0");
  var pd = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  var dm = (s) => {
    const d = pd(s);
    return p2(d.getDate()) + "/" + p2(d.getMonth() + 1);
  };
  var thu = (s) => TH[pd(s).getDay()];

  // src/lich_cong_ty/nghiep_vu.js
  var xem2 = (tuNgay) => xem(tuNgay);
  var boDau = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
  var thoat = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  var mauTo = (ds) => {
    const m = (ds || []).map(boDau).filter(Boolean);
    return m.length ? new RegExp("(?:^|[^a-z0-9])(?:" + m.map(thoat).join("|") + ")(?![a-z0-9])") : null;
  };
  var laTo = (muc, mau) => !!mau && mau.test(boDau([muc.noi_dung, muc.thanh_phan, muc.dia_diem].join(" ")));
  function theoNgay(muc, mau) {
    const nhom = [];
    for (const m of muc || []) {
      const k = (m.ngay || "") + "|" + (m.ghi_chu_ngay || "");
      let g = nhom.find((x) => x.k === k);
      if (!g) nhom.push(g = { k, ngay: m.ngay || null, nhan: nhanNgay(m), muc: [] });
      g.muc.push({ ...m, to: laTo(m, mau) });
    }
    return nhom;
  }
  var nhanNgay = (m) => !m.ngay ? "" : (m.thu || ("Thứ " + thu(m.ngay).toLowerCase()).replace("Thứ cn", "Chủ nhật")) + " " + dm(m.ngay) + (m.ghi_chu_ngay ? " (" + m.ghi_chu_ngay + ")" : "");
  var nhanTuan = (t) => t ? "Từ " + dm(t.tu_ngay) + " đến " + dm(t.den_ngay) + "/" + t.den_ngay.slice(0, 4) : "";
  var ngayVN = (s) => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var esc = (s) => B().esc(s);
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/lich_cong_ty/giao_dien.js
  var C = { tuNgay: null };
  async function ve(o, tuNgay) {
    if (tuNgay !== void 0) C.tuNgay = tuNgay;
    const l = app().luot();
    o.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
    let r;
    try {
      r = await xem2(C.tuNgay);
    } catch (e) {
      if (l === app().luot() && o.isConnected) o.innerHTML = baoLoi(e);
      return;
    }
    if (l !== app().luot() || !o.isConnected) return;
    const t = r.tuan, mau = mauTo(r.to), nhom = t ? theoNgay(r.muc, mau) : [];
    o.innerHTML = `<div class="card lct">
    <div class="row" style="justify-content:space-between;gap:8px;align-items:center">
      <button class="sec" id="lcttr"${r.truoc ? "" : " disabled"} aria-label="Tuần trước">‹ Tuần trước</button>
      <b style="text-align:center">${t ? esc(nhanTuan(t)) : "Lịch công ty"}</b>
      <button class="sec" id="lctsa"${r.sau ? "" : " disabled"} aria-label="Tuần sau">Tuần sau ›</button></div>
    ${t ? `<div class="mut" style="margin-top:4px">${esc(t.so_ky_hieu || "")}${t.so_ky_hieu ? " · " : ""}Ban hành ${ngayVN(t.ngay_ban_hanh)}${t.so_ban > 1 ? " · bản bổ sung" : ""} · <a href="#" id="lctvb">Xem văn bản</a></div>` : ""}
    ${!t ? '<p class="mut">Chưa có lịch.</p>' : !nhom.length ? '<p class="mut">Không đọc được bảng lịch, xem văn bản gốc.</p>' : `<table class="lct-bang">
      <thead><tr><th style="width:56px">Giờ</th><th>Nội dung</th></tr></thead>
      <tbody>${nhom.map((g) => `<tr class="lct-ngay"><td colspan="2"><b>${esc(g.nhan || "Chưa rõ ngày")}</b></td></tr>${g.muc.map(dong).join("")}`).join("")}</tbody></table>`}
  </div>`;
    if (r.truoc) $("#lcttr").onclick = () => ve(o, r.truoc);
    if (r.sau) $("#lctsa").onclick = () => ve(o, r.sau);
    if ($("#lctvb")) $("#lctvb").onclick = (e) => {
      e.preventDefault();
      app().moMan(() => app().moTep(["vanbanden.js"], () => window.VANBANDEN.veChiTiet(t.van_ban_den_id)));
    };
  }
  var dong = (m) => `<tr class="${m.to ? "lct-to" : ""}"><td>${esc(m.gio || "")}</td><td>${esc(m.noi_dung || "")}
  ${m.thanh_phan ? `<div class="mut">Thành phần: ${esc(m.thanh_phan)}</div>` : ""}${m.dia_diem ? `<div class="mut">Địa điểm: ${esc(m.dia_diem)}</div>` : ""}${m.chuan_bi ? `<div class="mut">Chuẩn bị: ${esc(m.chuan_bi)}</div>` : ""}</td></tr>`;
  window.LICHCONGTY = { ve };
})();

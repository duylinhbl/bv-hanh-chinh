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
  var KHO = "van-ban-den";
  var xem = async (tuNgay) => lay(await sb().rpc("lich_cong_ty_xem", { p_tu_ngay: tuNgay || null }));
  var taiTep = async (path) => {
    const r = await sb().storage.from(KHO).download(path);
    if (r.error) throw r.error;
    return r.data.arrayBuffer();
  };

  // src/chung/ngay.js
  var p2 = (x) => String(x).padStart(2, "0");
  var pd = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  var dm = (s) => {
    const d = pd(s);
    return p2(d.getDate()) + "/" + p2(d.getMonth() + 1);
  };

  // src/lich_cong_ty/nghiep_vu.js
  var xem2 = (tuNgay) => xem(tuNgay);
  var boDau = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
  var thoat = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  var mauTo = (ds) => {
    const m = (ds || []).map(boDau).filter(Boolean);
    return m.length ? new RegExp("(?:^|[^a-z0-9])(?:" + m.map(thoat).join("|") + ")(?![a-z0-9])") : null;
  };
  var laDong = (chu, mau) => !!mau && mau.test(boDau(chu));
  var banXem = (t) => !t ? null : t.xem_path || (/\.pdf$/i.test(t.file_path || "") ? t.file_path : null);
  var NHO = /* @__PURE__ */ new Map();
  async function noiDung(path) {
    if (NHO.has(path)) return NHO.get(path).slice(0);
    const b = await taiTep(path);
    NHO.set(path, b);
    if (NHO.size > 6) NHO.delete(NHO.keys().next().value);
    return b.slice(0);
  }
  var nhanTuan = (t) => t ? "Từ " + dm(t.tu_ngay) + " đến " + dm(t.den_ngay) + "/" + t.den_ngay.slice(0, 4) : "";
  var ngayVN = (s) => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var esc = (s) => B().esc(s);
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/chung/xem_pdf.js
  var pdfP = null;
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var napJs = (src) => new Promise((ok, no) => {
    const t = document.createElement("script");
    t.src = src;
    t.onload = ok;
    t.onerror = () => no(new Error("Không tải được bộ xem tệp, kiểm tra mạng"));
    document.head.appendChild(t);
  });
  var taiPdfJs = () => pdfP || (pdfP = napJs(PDFJS + "pdf.min.js").then(() => {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
  }).catch((e) => {
    pdfP = null;
    throw e;
  }));
  function dongChu(items) {
    const ds = items.filter((i) => i.str && i.str.trim()).map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || Math.abs(i.transform[3]) || 10 }));
    ds.sort((a, b) => b.y - a.y || a.x - b.x);
    const dong = [];
    for (const i of ds) {
      const d = dong.find((x) => Math.abs(x.y - i.y) <= Math.max(2, i.h * 0.35));
      if (d) {
        d.ds.push(i);
      } else dong.push({ y: i.y, ds: [i] });
    }
    return dong.map((d) => {
      d.ds.sort((a, b) => a.x - b.x);
      const x0 = Math.min(...d.ds.map((i) => i.x)), x1 = Math.max(...d.ds.map((i) => i.x + i.w)), h = Math.max(...d.ds.map((i) => i.h));
      return { chu: d.ds.map((i) => i.s).join(" "), hop: [x0, d.y - h * 0.25, x1, d.y + h * 0.95] };
    });
  }
  async function vePdf(o, buf, tuyChon = {}) {
    await taiPdfJs();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    o.innerHTML = "";
    const rong = () => Math.max(280, (o.clientWidth || 320) - (tuyChon.cuon ? 20 : 0));
    const trang = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const k = document.createElement("div");
      k.className = "vbd-trang";
      k.dataset.so = i;
      k.style.aspectRatio = "1 / 1.414";
      o.appendChild(k);
      trang.push(k);
    }
    const ve2 = async (k) => {
      if (k.dataset.ve) return;
      k.dataset.ve = "1";
      const pg = await pdf.getPage(+k.dataset.so), v0 = pg.getViewport({ scale: 1 });
      const dpr = Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({ scale: rong() / v0.width * dpr });
      const c = document.createElement("canvas");
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      c.style.width = "100%";
      c.setAttribute("aria-label", "Trang " + k.dataset.so);
      k.style.aspectRatio = v0.width + " / " + v0.height;
      k.appendChild(c);
      const g = c.getContext("2d");
      await pg.render({ canvasContext: g, viewport: vp }).promise;
      if (!tuyChon.to) return;
      const L = dongChu((await pg.getTextContent()).items), danh = /* @__PURE__ */ new Set();
      L.forEach((d, i) => {
        if (tuyChon.to(d.chu)) danh.add(i);
        else if (L[i + 1] && !tuyChon.to(L[i + 1].chu) && tuyChon.to(d.chu + " " + L[i + 1].chu)) {
          danh.add(i);
          danh.add(i + 1);
        }
      });
      g.save();
      g.globalCompositeOperation = "multiply";
      g.fillStyle = "rgba(255, 213, 0, 0.55)";
      danh.forEach((i) => {
        const [a, b, x, y] = vp.convertToViewportRectangle(L[i].hop);
        g.fillRect(Math.min(a, x) - 2 * dpr, Math.min(b, y), Math.abs(x - a) + 4 * dpr, Math.abs(y - b));
      });
      g.restore();
      k.dataset.to = danh.size;
    };
    const tl = new IntersectionObserver((es) => es.forEach((x) => {
      if (x.isIntersecting) ve2(x.target).catch(() => {
      });
    }), { root: tuyChon.cuon || null, rootMargin: "600px 0px" });
    trang.forEach((k) => tl.observe(k));
    return () => tl.disconnect();
  }

  // src/lich_cong_ty/giao_dien.js
  var C = { tuNgay: null, dung: null };
  async function ve(o, tuNgay) {
    if (tuNgay !== void 0) C.tuNgay = tuNgay;
    if (C.dung) {
      C.dung();
      C.dung = null;
    }
    const l = app().luot(), conMoi = () => l === app().luot() && o.isConnected;
    o.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
    let r;
    try {
      r = await xem2(C.tuNgay);
    } catch (e) {
      if (conMoi()) o.innerHTML = baoLoi(e);
      return;
    }
    if (!conMoi()) return;
    const t = r.tuan, p = t && banXem(t.tep);
    o.innerHTML = `<div class="card lct">
    <h3 style="margin:0">${t ? esc(nhanTuan(t)) : "Lịch công ty"}</h3>
    ${t ? `<div class="mut" style="margin-top:4px">${esc(t.so_ky_hieu || "")}${t.so_ky_hieu ? " · " : ""}Ban hành ${ngayVN(t.ngay_ban_hanh)}${t.so_ban > 1 ? " · bản bổ sung" : ""} · <a href="#" id="lctvb">Xem văn bản</a></div>` : ""}
    <div class="lct-nut"><button class="sec" id="lcttr"${r.truoc ? "" : " disabled"}>‹ Tuần trước</button><button class="sec" id="lctsa"${r.sau ? "" : " disabled"}>Tuần sau ›</button></div>
    ${!t ? '<p class="mut">Chưa có lịch.</p>' : !p ? '<p class="mut">Tệp lịch chưa tải xong.</p>' : '<div class="lct-tep" id="lcttep">Đang mở…</div>'}
  </div>`;
    if (r.truoc) $("#lcttr").onclick = () => ve(o, r.truoc);
    if (r.sau) $("#lctsa").onclick = () => ve(o, r.sau);
    if ($("#lctvb")) $("#lctvb").onclick = (e) => {
      e.preventDefault();
      app().moMan(() => app().moTep(["vanbanden.js"], () => window.VANBANDEN.veChiTiet(t.van_ban_den_id)));
    };
    if (!p) return;
    const k = $("#lcttep"), mau = mauTo(r.to);
    try {
      const [buf] = await Promise.all([noiDung(p), taiPdfJs()]);
      if (!conMoi()) return;
      C.dung = await vePdf(k, buf, { to: (chu) => laDong(chu, mau) });
    } catch (e) {
      if (conMoi()) k.innerHTML = `<p style="color:#b91c1c">Không mở được tệp lịch: ${esc(e.message || String(e))}</p>`;
    }
  }
  window.LICHCONGTY = { ve };
})();

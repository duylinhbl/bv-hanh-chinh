// TỰ SINH từ src/van_ban_den/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/van_ban_den/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/van_ban_den/du_lieu.js
  var sb = () => mayChu();
  var rpc = async (ham, thamSo) => lay(await sb().rpc(ham, thamSo));
  var KHO = "van-ban-den";
  var ds = (the, tim, trang) => rpc("van_ban_den_ds", { p_the: the, p_tim: tim || "", p_trang: trang || 1 });
  var mo = (id) => rpc("van_ban_den_mo", { p_id: id });
  var trinh = (id, xuLy, xem, han, ghiChu) => rpc("van_ban_den_trinh", { p_id: id, p_xu_ly: xuLy, p_xem: xem, p_han: han || null, p_ghi_chu: ghiChu || null });
  var vaoSo = (id) => rpc("van_ban_den_vao_so", { p_id: id });
  var boQua = (id, bo) => rpc("van_ban_den_bo_qua", { p_id: id, p_bo: !!bo });
  var phe = (id, yKien, chuTri, phoiHop, han) => rpc("van_ban_den_phe", { p_id: id, p_y_kien: yKien || null, p_chu_tri: chuTri || null, p_phoi_hop: phoiHop || [], p_han: han || null });
  var taiNoiDung = async (path) => {
    const r = await sb().storage.from(KHO).download(path);
    if (r.error) throw r.error;
    return r.data.arrayBuffer();
  };
  var linkTai = (path, ten) => sb().storage.from(KHO).createSignedUrl(path, 3600, { download: ten || true }).then((r) => r.data && r.data.signedUrl || null);

  // src/chung/ngay.js
  var p2 = (x) => String(x).padStart(2, "0");
  var iso = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  var homNay = () => iso(/* @__PURE__ */ new Date());

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);

  // src/van_ban_den/nghiep_vu.js
  var THE = [
    ["moi", "Mới", "trinh"],
    ["cho_trinh", "Chờ trình", "trinh"],
    ["khac", "Khác", "trinh"],
    ["khong_lq", "Không liên quan", "trinh"],
    ["cho_phe", "Chờ phê", "phe"],
    ["xem_biet", "Xem để biết", "xem"],
    ["so", "Sổ văn bản đến", ""]
  ];
  var THE_LICH = "lich";
  var thayLich = () => coQuyen("xem_lich_cong_ty");
  var dsThe = (q, dem, lich) => THE.filter(([, , cq]) => !cq || q && q[cq]).map(([ma, ten]) => ({ ma, ten, so: dem && dem[ma] ? +dem[ma] : 0 })).concat(lich ? [{ ma: THE_LICH, ten: "Lịch công ty", so: 0 }] : []);
  var laThe = (ma) => ma === THE_LICH || THE.some(([m]) => m === ma);
  var theMacDinh = (q, dem) => {
    if (q && q.phe && dem && +dem.cho_phe) return "cho_phe";
    if (q && q.trinh) return "moi";
    if (q && q.phe) return "cho_phe";
    if (q && q.xem) return "xem_biet";
    return "so";
  };
  var soTrang = (tong) => Math.max(1, Math.ceil((+tong || 0) / 20));
  var KHAN = { thuong: "", khan: "Khẩn", hoa_toc: "Hỏa tốc" };
  var TRANG_THAI = {
    cho_loc: "Đang lọc",
    khong_lq: "Không liên quan",
    moi: "Chưa vào sổ",
    cho_trinh: "Chờ trình",
    khac: "Khác",
    lich: "Lịch công ty",
    bo_qua: "Không liên quan",
    cho_phe: "Chờ phê",
    da_giao: "Đã giao việc",
    da_luu: "Đã xem, lưu"
  };
  var LY_DO_KHAC = { chung: "Gửi chung các đơn vị", khong_doc: "Không đọc được nơi nhận" };
  var VAI = { xu_ly_chinh: "Xử lý chính", xem_biet: "Xem để biết", chu_tri: "Chủ trì", phoi_hop: "Phối hợp" };
  var THAO_TAC = { vao_so: "Vào sổ", trinh: "Trình", giao: "Giao việc", luu: "Đã xem, lưu", bo_qua: "Không liên quan", dua_lai: "Đưa lại Mới" };
  var kyHieu = (v) => [v.hinh_thuc, v.so_ky_hieu].filter(Boolean).join(" ");
  var soDen = (v) => v.so_den ? v.so_den + "/" + v.nam : "";
  var ngayVN = (s) => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
  var ganNhat = (l) => !l ? null : l.loi ? { loi: true, luc: l.luc, chu: l.loi } : { loi: false, luc: l.luc, so: +l.so_moi || 0 };
  var ds2 = (the, tim, trang) => ds(the, (tim || "").trim(), trang);
  async function mo2(id) {
    const r = await mo(id);
    const chuTri = (r.khoa || []).find((k) => k.vai === "chu_tri") || null;
    return {
      ...r,
      chuTri,
      phoiHop: (r.khoa || []).filter((k) => k.vai === "phoi_hop"),
      coTepCho: (r.tep || []).some((t) => !t.file_path)
    };
  }
  var macDinhTrinh = (d) => ({ xuLy: (d.nguoi_phe || [])[0] ? d.nguoi_phe[0].id : "", xem: (d.nguoi_xem || []).map((n) => n.id), han: d.vb.han_xu_ly || "" });
  function kiemTrinh(f) {
    if (!f.xuLy) return "Chọn lãnh đạo xử lý chính";
    if (f.han && f.han < homNay()) return "Hạn xử lý đã qua";
    return null;
  }
  async function trinh2(id, f) {
    const loi = kiemTrinh(f);
    if (loi) throw new Error(loi);
    return trinh(id, f.xuLy, (f.xem || []).filter((x) => x !== f.xuLy), f.han, (f.ghiChu || "").trim());
  }
  var vaoSo2 = (id) => vaoSo(id);
  var boQua2 = (id) => boQua(id, true);
  var duaLai = (id) => boQua(id, false);
  function kiemPhe(f, giao) {
    if (giao && !f.chuTri) return "Chọn khoa/phòng chủ trì";
    if (giao && f.han && f.han < homNay()) return "Hạn đã qua";
    if (!giao && (f.chuTri || (f.phoiHop || []).length)) return "Bỏ chọn khoa/phòng nếu chỉ lưu";
    return null;
  }
  async function phe2(id, f, giao) {
    const loi = kiemPhe(f, giao);
    if (loi) throw new Error(loi);
    return phe(id, (f.yKien || "").trim(), giao ? f.chuTri : null, giao ? (f.phoiHop || []).filter((x) => x !== f.chuTri) : [], giao ? f.han : null);
  }
  var banXem = (t) => t.xem_path || (/\.pdf$/i.test(t.file_path || "") ? t.file_path : null);
  var NHO = /* @__PURE__ */ new Map();
  async function noiDungXem(path) {
    if (NHO.has(path)) return NHO.get(path).slice(0);
    const b = await taiNoiDung(path);
    NHO.set(path, b);
    if (NHO.size > 12) NHO.delete(NHO.keys().next().value);
    return b.slice(0);
  }
  var linkTai2 = (p, ten) => linkTai(p, ten);
  var tenTep = (t) => /\.[a-z0-9]{2,5}$/i.test(t.file_ten || "") ? t.file_ten : (t.file_ten || "tep") + ((t.file_path || "").match(/\.[a-z0-9]{2,5}$/i) || [""])[0];
  var tepDau = (ds3) => (ds3 || []).find((t) => t.file_path && banXem(t)) || null;

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var $$ = (s) => [...document.querySelectorAll(s)];
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);
  var khung = () => document.querySelector("#nd");
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";
  var moMan = (f) => {
    const a = B();
    return a && a.moMan ? a.moMan(f) : f();
  };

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
    const ds3 = items.filter((i) => i.str && i.str.trim()).map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || Math.abs(i.transform[3]) || 10 }));
    ds3.sort((a, b) => b.y - a.y || a.x - b.x);
    const dong2 = [];
    for (const i of ds3) {
      const d = dong2.find((x) => Math.abs(x.y - i.y) <= Math.max(2, i.h * 0.35));
      if (d) {
        d.ds.push(i);
      } else dong2.push({ y: i.y, ds: [i] });
    }
    return dong2.map((d) => {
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

  // src/van_ban_den/giao_dien.js
  var ic = (i, chu = "") => `<i class="ic" data-i="${i}"></i>${chu ? " " + chu : ""}`;
  var conMoi = (l) => l === app().luot();
  var C = { the: null, tim: "", trang: 1, r: null };
  var tagKhan = (k) => KHAN[k] ? `<span class="tag red">${KHAN[k]}</span>` : "";
  var tagTT = (s) => `<span class="tag ${s === "da_giao" || s === "da_luu" ? "grn" : s === "cho_phe" || s === "cho_trinh" ? "amb" : ""}">${TRANG_THAI[s] || s}</span>`;
  var gioVN = (s) => s ? app().fmt(s) : "";
  async function ve(the) {
    if (the && laThe(the)) {
      C.the = the;
      C.trang = 1;
      C.tim = "";
    }
    const l = app().luot();
    khung().innerHTML = "Đang tải…";
    try {
      if (C.the === THE_LICH) {
        if (!C.r) C.r = await ds2("so", "", 1);
        if (!conMoi(l)) return;
        return veMan();
      }
      if (!C.the) {
        const r0 = await ds2("so", "", 1);
        if (!conMoi(l)) return;
        C.the = theMacDinh(r0.quyen, r0.dem);
      }
      C.r = await ds2(C.the, C.tim, C.trang);
      if (!conMoi(l)) return;
      if (app().demVbd) app().demVbd();
      veMan();
    } catch (e) {
      if (conMoi(l)) khung().innerHTML = baoLoi(e);
    }
  }
  function veMan() {
    const r = C.r, the = dsThe(r.quyen, r.dem, thayLich()), tt = soTrang(r.tong), g = ganNhat(r.lay_gan_nhat);
    khung().innerHTML = `<div class="card vbd-dau">
    <h3 style="margin:0">Văn bản đến</h3>
    ${g ? `<div class="mut" style="margin-top:4px">${g.loi ? `<span style="color:#b91c1c">${ic("canh-bao")} Lấy văn bản iOffice lỗi lúc ${gioVN(g.luc)}</span>` : `Lấy từ iOffice tập đoàn lúc ${gioVN(g.luc)}`}</div>` : ""}
    <div class="chon2 vbd-the" role="tablist" aria-label="Văn bản đến" style="grid-template-columns:repeat(${the.length > 3 ? 2 : the.length},1fr);margin-top:8px">${the.map((t) => `<button role="tab" aria-selected="${t.ma === C.the}" class="${t.ma === C.the ? "on" : ""}" data-the="${t.ma}">${t.ten}${t.so ? ` (${t.so})` : ""}</button>`).join("")}</div>
    ${C.the === THE_LICH ? "" : `<div class="row" style="gap:6px;margin-top:8px"><input id="vbdtim" type="search" placeholder="Tìm văn bản" value="${esc(C.tim)}" style="flex:1" aria-label="Tìm văn bản"><button class="sec" id="vbdtk">${ic("tim", "Tìm")}</button></div>`}</div>
  ${C.the === THE_LICH ? '<div id="vbdlich"></div>' : `<div id="vbdds">${r.ds.map(dong).join("") || '<div class="card"><p class="mut">Không có văn bản.</p></div>'}</div>
  ${tt > 1 ? `<div class="row" style="justify-content:center;gap:10px;margin:10px 0"><button class="sec" id="vbdtr"${C.trang <= 1 ? " disabled" : ""} aria-label="Trang trước">‹</button><span>Trang ${C.trang}/${tt}</span><button class="sec" id="vbdsa"${C.trang >= tt ? " disabled" : ""} aria-label="Trang sau">›</button></div>` : ""}`}`;
    $$("[data-the]").forEach((b) => b.onclick = () => {
      C.the = b.dataset.the;
      C.trang = 1;
      ve();
    });
    if (C.the === THE_LICH) {
      if (window.LICHCONGTY) window.LICHCONGTY.ve($("#vbdlich"));
      else app().moTep(["lichcongty.js"], veMan);
      return;
    }
    const tim = () => {
      C.tim = $("#vbdtim").value;
      C.trang = 1;
      ve();
    };
    $("#vbdtk").onclick = tim;
    $("#vbdtim").onkeydown = (e) => {
      if (e.key === "Enter") tim();
    };
    if ($("#vbdtr")) $("#vbdtr").onclick = () => {
      C.trang--;
      ve();
    };
    if ($("#vbdsa")) $("#vbdsa").onclick = () => {
      C.trang++;
      ve();
    };
    $$("[data-vbd]").forEach((x) => {
      x.onclick = () => moNhanh(x.dataset.vbd);
      x.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          moNhanh(x.dataset.vbd);
        }
      };
    });
  }
  var dong = (v) => `<div class="card vbd-dong${v.da_mo === false ? " chua-doc" : ""}" data-vbd="${v.id}" role="button" tabindex="0">
  <div class="row" style="justify-content:space-between;gap:8px"><b>${esc(kyHieu(v) || "Văn bản")}</b><span class="mut">${ngayVN(v.ngay_ban_hanh)}</span></div>
  <div>${esc(v.trich_yeu)}</div>
  <div class="mut" style="margin-top:4px">${[
    v.don_vi_soan_thao && esc(v.don_vi_soan_thao),
    v.so_den && "Số đến " + soDen(v),
    v.so_tep ? v.so_tep + " tệp" : "",
    C.the === "khac" && LY_DO_KHAC[v.loc]
  ].filter(Boolean).join(" · ")}
    ${tagKhan(v.do_khan)} ${C.the === "so" || C.the === "xem_biet" ? tagTT(v.trang_thai) : ""}</div></div>`;
  var chiTiet = (id) => moMan(() => veChiTiet(id));
  var moNhanh = (id) => moMan(() => veChiTiet(id, { xem: true }));
  var viTri = (id) => C.r && C.the !== THE_LICH ? C.r.ds.findIndex((v) => String(v.id) === String(id)) : -1;
  var coSau = (id) => {
    const i = viTri(id);
    return i >= 0 && (i + 1 < C.r.ds.length || C.trang < soTrang(C.r.tong));
  };
  async function idSau(id) {
    const i = viTri(id);
    if (i < 0) return null;
    if (i + 1 < C.r.ds.length) return C.r.ds[i + 1].id;
    if (C.trang >= soTrang(C.r.tong)) return null;
    const r2 = await ds2(C.the, C.tim, C.trang + 1);
    if (!r2.ds.length) return null;
    C.trang++;
    C.r = r2;
    return r2.ds[0].id;
  }
  async function veChiTiet(id, cach = {}) {
    const l = app().luot();
    let d;
    try {
      d = await mo2(id);
    } catch (e) {
      if (conMoi(l)) {
        khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button>' + baoLoi(e);
        $("#lui").onclick = app().quayLai;
      }
      return;
    }
    if (!conMoi(l) || !khung()) return;
    const v = d.vb, o = (n, gt) => gt ? `<tr><td class="mut">${n}</td><td>${gt}</td></tr>` : "";
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><div class="mut">${esc(kyHieu(v))}</div><h3>${esc(v.trich_yeu)}</h3>${tagTT(v.trang_thai)} ${tagKhan(v.do_khan)}
    <table class="vbd-tt" style="margin-top:8px">${o("Ngày ban hành", ngayVN(v.ngay_ban_hanh))}${o("Đơn vị soạn thảo", esc(v.don_vi_soan_thao || ""))}${o("Đơn vị ban hành", esc(v.don_vi_ban_hanh || ""))}
      ${o("Người ký", esc(v.nguoi_ky || ""))}${o("Nơi nhận", v.noi_nhan ? `<span style="white-space:pre-line">${esc(v.noi_nhan)}</span>` : "")}${o("Số đến", soDen(v))}${o("Ngày đến", ngayVN(v.ngay_den))}${o("Hạn xử lý", ngayVN(v.han_xu_ly))}</table></div>
  <div class="card"><label>Tệp đính kèm</label>${d.tep.map(dongTep).join("") || '<p class="mut">Không có tệp.</p>'}</div>
  ${d.khoa.length ? `<div class="card"><label>Khoa/phòng thực hiện</label>${d.khoa.map((k) => `<div class="tlm"><b>${esc(k.ten)}</b> · ${VAI[k.vai]}${k.viec_id ? ` · ${app().tag(k.trang_thai)} <a href="#" data-viec="${k.viec_id}">${ic("xem", "Xem việc")}</a>` : ""}</div>`).join("")}</div>` : ""}
  ${d.xu_ly.length ? `<div class="card"><label>Quá trình xử lý</label><div class="timeline">${d.xu_ly.map((x) => `<div class="it"><b>${esc(x.nguoi_gui)}</b> <span class="mut">${gioVN(x.nhan_luc)}</span> · ${THAO_TAC[x.thao_tac] || x.thao_tac}
      ${x.nguoi_nhan ? ` → <b>${esc(x.nguoi_nhan)}</b> (${VAI[x.vai] || ""})${x.xong_luc && x.vai === "xu_ly_chinh" ? " · đã xử lý" : x.mo_luc ? " · đã xem " + gioVN(x.mo_luc) : " · chưa xem"}` : ""}
      ${x.y_kien ? `<div>${esc(x.y_kien)}</div>` : ""}</div>`).join("")}</div></div>` : ""}
  <div id="vbdf"></div>`;
    $("#lui").onclick = app().quayLai;
    $$("[data-viec]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      app().chiTiet(a.dataset.viec);
    });
    ganTep(d.tep);
    if (d.trinh_duoc) formTrinh(d);
    else if (d.phe_duoc) formPhe(d);
    const t0 = cach.xem && tepDau(d.tep);
    if (t0) xemTep(t0, {
      thongTin: true,
      viec: d.trinh_duoc ? "Trình" : d.phe_duoc ? "Phê" : "",
      vaoSo: d.vao_so_duoc ? () => vaoSo2(v.id) : null,
      veLai: () => veChiTiet(id),
      sau: coSau(id) ? async () => {
        const n = await idSau(id).catch(() => null);
        if (n) moNhanh(n);
        else toast("Hết văn bản");
      } : null,
      dong: () => app().veTab("vd")
    });
  }
  var dongTep = (t) => !t.file_path ? `<div class="tlm"><span class="mut">${esc(t.file_ten)} · đang tải từ iOffice</span></div>` : `<div class="tlm vbd-tep"><a href="#" data-xem="${t.id}">${app().tep.bieuTuong(tenTep(t))} ${esc(tenTep(t))}</a>
     <a href="#" class="mut" data-tai="${t.id}">${ic("tai-ve", "Tải bản gốc")}</a></div>`;
  function ganTep(ds3) {
    const tim = (id) => ds3.find((t) => String(t.id) === id);
    $$("[data-xem]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      xemTep(tim(a.dataset.xem));
    });
    $$("[data-tai]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      taiGoc(tim(a.dataset.tai), a);
    });
  }
  async function taiGoc(t, a) {
    if (!t || a && a.getAttribute("aria-busy")) return;
    if (a) a.setAttribute("aria-busy", "true");
    const u = await linkTai2(t.file_path, tenTep(t)).catch(() => null);
    if (a) a.removeAttribute("aria-busy");
    if (!u) return toast("Không tải được tệp");
    location.href = u;
  }
  async function xemTep(t, o = {}) {
    if (!t) return;
    const p = banXem(t);
    if (!p) return taiGoc(t);
    const ov = document.createElement("div");
    ov.className = "vw vbd-xem";
    ov.innerHTML = o.thongTin ? `<div class="vwh mot-cham"><b>${esc(tenTep(t))}</b><span><button class="sec" id="vbdxtt">Thông tin</button>${o.vaoSo ? '<button class="sec" id="vbdxvs">Vào sổ</button>' : ""}${o.viec ? `<button id="vbdxtr">${esc(o.viec)}</button>` : ""}${o.sau ? '<button class="sec" id="vbdxsa">Văn bản sau ›</button>' : ""}<button class="sec" id="vbdxd">Đóng</button><a href="#" id="vbdxtai" aria-label="Tải bản gốc" title="Tải bản gốc">${ic("tai-ve")}</a></span></div><div class="vwb" id="vbdxb">Đang mở…</div>` : `<div class="vwh"><b>${esc(tenTep(t))}</b><span><a href="#" id="vbdxtai">${ic("tai-ve", "Tải bản gốc")}</a> <button class="sec" id="vbdxd">Đóng</button></span></div><div class="vwb" id="vbdxb">Đang mở…</div>`;
    document.body.appendChild(ov);
    let dong2 = false, tl = null, daDoi = false;
    const phim = (e) => {
      if (e.key === "Escape") thoat();
    };
    const thoat = () => {
      dong2 = true;
      if (tl) tl.disconnect();
      ov.parentNode && ov.parentNode.removeChild(ov);
      document.removeEventListener("keydown", phim);
    };
    ov._dong = thoat;
    document.addEventListener("keydown", phim);
    ov.querySelector("#vbdxd").onclick = () => {
      thoat();
      if (o.dong) o.dong();
    };
    const veLai = () => {
      if (daDoi && o.veLai) o.veLai();
    };
    if (o.thongTin) ov.querySelector("#vbdxtt").onclick = () => {
      thoat();
      veLai();
    };
    if (o.viec) ov.querySelector("#vbdxtr").onclick = () => {
      thoat();
      veLai();
      const f = $("#vbdf");
      if (f) f.scrollIntoView({ block: "start" });
    };
    if (o.vaoSo) ov.querySelector("#vbdxvs").onclick = async (e) => {
      const b2 = e.currentTarget;
      b2.disabled = true;
      try {
        const r = await o.vaoSo();
        b2.textContent = "Số đến " + soDen(r);
        toast("Đã vào sổ, số đến " + soDen(r));
        daDoi = true;
      } catch (er) {
        b2.disabled = false;
        toast(er.message);
      }
    };
    if (o.sau) ov.querySelector("#vbdxsa").onclick = (e) => {
      e.currentTarget.disabled = true;
      thoat();
      o.sau();
    };
    ov.querySelector("#vbdxtai").onclick = (e) => {
      e.preventDefault();
      taiGoc(t, e.currentTarget);
    };
    const b = ov.querySelector("#vbdxb");
    try {
      const [buf] = await Promise.all([noiDungXem(p), taiPdfJs()]);
      if (dong2) return;
      b.style.background = "var(--soft)";
      const dung = await vePdf(b, buf, { cuon: b });
      if (dong2) dung();
      else tl = { disconnect: dung };
    } catch (e) {
      if (dong2) return;
      b.innerHTML = `<p style="color:#b91c1c">Không mở được tệp: ${esc(e.message || String(e))}</p><p><a href="#" id="vbdxtai2">${ic("tai-ve", "Tải bản gốc")}</a></p>`;
      const a2 = ov.querySelector("#vbdxtai2");
      if (a2) a2.onclick = (ev) => {
        ev.preventDefault();
        taiGoc(t, a2);
      };
    }
  }
  function formTrinh(d) {
    const v = d.vb, f = macDinhTrinh(d);
    $("#vbdf").innerHTML = `<div class="card"><h3>Trình lãnh đạo</h3>
    <label for="vbdxl">Xử lý chính</label><select id="vbdxl">${(d.nguoi_phe || []).map((n) => `<option value="${n.id}"${n.id === f.xuLy ? " selected" : ""}>${esc(n.ho_ten)}${n.chuc_vu ? " · " + esc(n.chuc_vu) : ""}</option>`).join("") || '<option value="">Chưa có lãnh đạo được phê</option>'}</select>
    ${(d.nguoi_xem || []).length ? `<label>Xem để biết</label>${d.nguoi_xem.map((n) => `<label class="row" style="gap:6px;font-weight:normal"><input type="checkbox" data-xem="${n.id}"${f.xem.includes(n.id) ? " checked" : ""}> ${esc(n.ho_ten)}</label>`).join("")}` : ""}
    <label for="vbdhan">Hạn xử lý</label><input id="vbdhan" type="date" value="${f.han}">
    <label for="vbdgc">Ghi chú</label><textarea id="vbdgc" rows="2"></textarea>
    <button class="full" id="vbdtrinh" style="margin-top:8px">${ic("gui", "Trình")}</button>
    ${d.vao_so_duoc ? `<button class="sec full" id="vbdvs" style="margin-top:6px">Vào sổ</button>` : ""}
    ${(v.trang_thai === "moi" || v.trang_thai === "khac") && !v.so_den ? `<button class="sec full" id="vbdbo" style="margin-top:6px">Không liên quan</button>` : ""}
    ${["bo_qua", "khong_lq", "khac"].includes(v.trang_thai) ? `<button class="sec full" id="vbddl" style="margin-top:6px">Đưa lại Mới</button>` : ""}</div>`;
    const chay = async (b, f2, chu) => {
      b.disabled = true;
      try {
        await f2();
        toast(chu);
        app().quayLai();
      } catch (e) {
        toast(e.message);
        b.disabled = false;
      }
    };
    $("#vbdtrinh").onclick = (e) => chay(e.currentTarget, () => trinh2(v.id, { xuLy: $("#vbdxl").value, xem: [...$$("[data-xem]")].filter((x) => x.checked).map((x) => x.dataset.xem), han: $("#vbdhan").value, ghiChu: $("#vbdgc").value }), "Đã trình");
    if ($("#vbdvs")) $("#vbdvs").onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const r = await vaoSo2(v.id);
        toast("Đã vào sổ, số đến " + soDen(r));
        veChiTiet(v.id);
      } catch (er) {
        toast(er.message);
        b.disabled = false;
      }
    };
    if ($("#vbdbo")) $("#vbdbo").onclick = (e) => chay(e.currentTarget, () => boQua2(v.id), "Đã chuyển Không liên quan");
    if ($("#vbddl")) $("#vbddl").onclick = (e) => chay(e.currentTarget, () => duaLai(v.id), "Đã đưa lại");
  }
  function formPhe(d) {
    const v = d.vb, k = d.khoa_ds || [];
    $("#vbdf").innerHTML = `<div class="card"><h3>Ý kiến chỉ đạo</h3>
    <label for="vbdyk">Ý kiến</label><textarea id="vbdyk" rows="3"></textarea>
    <label for="vbdct">Khoa/phòng chủ trì</label><select id="vbdct"><option value="">Không giao</option>${k.map((x) => `<option value="${x.id}">${esc(x.ten)}</option>`).join("")}</select>
    <label>Khoa/phòng phối hợp</label><div class="vbd-ph">${k.map((x) => `<label class="row" style="gap:6px;font-weight:normal"><input type="checkbox" data-ph="${x.id}"> ${esc(x.ten)}</label>`).join("")}</div>
    <label for="vbdhan2">Hạn hoàn thành</label><input id="vbdhan2" type="date" value="${v.han_xu_ly || ""}">
    <button class="full" id="vbdgiao" style="margin-top:8px">${ic("gui", "Giao việc")}</button>
    <button class="sec full" id="vbdluu" style="margin-top:6px">${ic("luu", "Đã xem, lưu")}</button></div>`;
    $("#vbdct").onchange = (e) => $$("[data-ph]").forEach((c) => {
      const la = c.dataset.ph === e.target.value;
      c.disabled = la;
      if (la) c.checked = false;
    });
    const lay2 = () => ({ yKien: $("#vbdyk").value, chuTri: $("#vbdct").value, phoiHop: [...$$("[data-ph]")].filter((x) => x.checked).map((x) => x.dataset.ph), han: $("#vbdhan2").value });
    const chay = async (b, giao) => {
      b.disabled = true;
      try {
        await phe2(v.id, lay2(), giao);
        toast(giao ? "Đã giao việc" : "Đã lưu");
        app().quayLai();
      } catch (e) {
        toast(e.message);
        b.disabled = false;
      }
    };
    $("#vbdgiao").onclick = (e) => chay(e.currentTarget, true);
    $("#vbdluu").onclick = (e) => chay(e.currentTarget, false);
  }
  window.VANBANDEN = { ve, chiTiet, veChiTiet, xemTep };
})();

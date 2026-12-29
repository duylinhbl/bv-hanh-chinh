// TỰ SINH từ src/thong_bao/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/thong_bao/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/thong_bao/du_lieu.js
  var thieuHam = (e) => e && (e.code === "PGRST202" || /Could not find the function/i.test(e.message || ""));
  var demChuaDoc = async (toiId) => (await mayChu().from("thong_bao_nguoi_nhan").select("*", { count: "exact", head: true }).eq("nguoi_id", toiId).is("da_doc_luc", null)).count || 0;
  async function dsTB(toiId) {
    const r = await mayChu().rpc("thong_bao_ds");
    if (!r.error && r.data) return { tb: r.data.tb || [], chuaDoc: r.data.chua_doc || 0 };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [a, b] = await Promise.all([
      mayChu().from("thong_bao").select("*").order("tao_luc", { ascending: false }).limit(50),
      mayChu().from("thong_bao_nguoi_nhan").select("thong_bao_id,da_doc_luc").eq("nguoi_id", toiId)
    ]);
    const doc = new Map((b.data || []).map((x) => [x.thong_bao_id, x.da_doc_luc]));
    const tb = (lay(a) || []).map((t) => ({ ...t, la_nguoi_nhan: doc.has(t.id), da_doc_luc: doc.get(t.id) || null }));
    return { tb, chuaDoc: [...doc.values()].filter((x) => !x).length };
  }
  async function moTB(id, toiId) {
    const r = await mayChu().rpc("thong_bao_mo", { p_id: id });
    if (!r.error) return r.data ? {
      tb: r.data.tb,
      laNguoiNhan: !!r.data.la_nguoi_nhan,
      daDocLuc: r.data.da_doc_luc || null,
      tinhHinh: r.data.tinh_hinh || [],
      duyetDuoc: !!r.data.duyet_duoc
    } : null;
    if (!thieuHam(r.error)) throw r.error;
    const [t, d, th] = await Promise.all([
      mayChu().from("thong_bao").select("*").eq("id", id).maybeSingle(),
      mayChu().from("thong_bao_nguoi_nhan").select("da_doc_luc").eq("thong_bao_id", id).eq("nguoi_id", toiId).maybeSingle(),
      mayChu().rpc("tinh_hinh_doc", { p_tb: id })
    ]);
    if (!t.data) return null;
    const cho = t.data.trang_thai && t.data.trang_thai !== "da_phat";
    const dd = cho ? (await mayChu().rpc("duyet_duoc_tin_cua", { p_tac_gia: t.data.nguoi_phat })).data : false;
    return { tb: t.data, laNguoiNhan: !!d.data, daDocLuc: d.data ? d.data.da_doc_luc : null, tinhHinh: th.data || [], duyetDuoc: !!dd };
  }
  async function formTB(suaId) {
    const r = await mayChu().rpc("thong_bao_form", { p_id: suaId || null });
    if (!r.error && r.data) return { khoa: r.data.khoa || [], phamVi: r.data.pham_vi || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [k, pv] = await Promise.all([
      mayChu().rpc("ds_khoa"),
      suaId ? mayChu().from("thong_bao_pham_vi").select("khoa_phong_id").eq("thong_bao_id", suaId) : { data: [] }
    ]);
    return { khoa: lay(k) || [], phamVi: (pv.data || []).map((x) => x.khoa_phong_id) };
  }
  async function docTB(id, toiId) {
    const r = await mayChu().rpc("doc_thong_bao", { p_id: id });
    if (!r.error && r.data) return { daDocLuc: r.data.da_doc_luc, chuaDoc: r.data.chua_doc || 0 };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const luc = (/* @__PURE__ */ new Date()).toISOString();
    lay(await mayChu().from("thong_bao_nguoi_nhan").update({ da_doc_luc: luc }).eq("thong_bao_id", id).eq("nguoi_id", toiId));
    return { daDocLuc: luc, chuaDoc: await demChuaDoc(toiId) };
  }
  var phatTB = (thamSo) => mayChu().rpc("phat_thong_bao", thamSo).then(lay);
  var duyetTB = (id, dongY, yKien) => mayChu().rpc("duyet_thong_bao", { p_id: id, p_dong_y: dongY, p_y_kien: yKien }).then(lay);
  var xoaTB = async (id) => (lay(await mayChu().from("thong_bao").delete().eq("id", id).select("id")) || []).length;

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var QUYEN_CU = {
    quan_tri: (m) => m.la_quan_tri,
    toan_vien: (m) => ["tchc", "bgd"].includes(m.vai_tro),
    quan_ly_khoa: (m) => m.vai_tro === "truong_khoa",
    xep_lich_truc: (m) => m.duoc_xep_lich,
    quan_ly_vat_tu: (m) => m.vai_tro === "tchc",
    lap_don_vat_tu: (m) => m.duoc_nop_don,
    nhap_tai_chinh: (m) => m.nhap_tc,
    xem_tai_chinh: (m) => ["tchc", "bgd"].includes(m.vai_tro),
    gan_icd: (m) => m.vai_tro === "bgd"
  };
  var coQuyen = (ma, me = toi()) => !!me && (Array.isArray(me.quyen) ? me.quyen.includes(ma) : !!(QUYEN_CU[ma] && QUYEN_CU[ma](me)));

  // src/thong_bao/nghiep_vu.js
  var NHAC_KHAN = 2;
  var NHAC_THUONG = 24;
  var PHUT10 = 10 * 60 * 1e3;
  function quyenPhat(me = toi()) {
    const q = (m) => coQuyen(m, me);
    const pv = q("quan_tri") || q("toan_vien") || q("phat_tb_toan_vien") ? "toan_vien" : q("phat_tb_dd_truong") ? "dd_truong" : q("quan_ly_khoa") && me.khoa_phong_id ? "khoa" : "khong";
    return { pv, phat: pv !== "khong", tuPhat: q("quan_tri") || q("toan_vien") || q("quan_ly_khoa") };
  }
  var catTu = (s, n) => {
    s = String(s || "").trim();
    if (s.length <= n) return s;
    const c = s.slice(0, n).replace(/\s+\S*$/, "");
    return (c || s.slice(0, n)) + "…";
  };
  function tieuGon(tt, nd) {
    const m = String(tt || "").match(/^(Lịch mới|Thay đổi lịch|HỦY lịch)\s*:?\s*(\d{1,2}\/\d{1,2})?\s*(\d{1,2}:\d{2})?\s*:?\s*(.*)$/);
    if (!m) return catTu(tt, 110);
    const raw = m[4] || "", cut = /…$/.test(raw);
    let p = raw.replace(/…$/, "").trim();
    const than = String(nd || "").split("\n")[1] || "";
    if (than && p && than.slice(0, 16) === p.slice(0, 16)) p = than;
    else if (cut && p) p += "…";
    return m[1] + (m[2] ? " " + m[2] : "") + ": " + catTu(p || than, 64);
  }
  var NHAN = /^(Địa điểm|Thành phần|Thời gian|Chủ trì|Chuẩn bị|Ghi chú|Lưu ý)\s*[:：]\s*(.+)$/i;
  function tachNoiDung(s) {
    const dong = String(s || "").replace(/\r/g, "").split("\n").map((x) => x.trim()).filter(Boolean);
    const muc = [], than = [];
    dong.forEach((l, i) => {
      const m = l.match(NHAN);
      if (m) return muc.push([m[1], /^thành phần$/i.test(m[1]) ? m[2].split(/\s*,\s*/).filter(Boolean) : m[2]]);
      if (i === 0 && /^\d{1,2}\/\d{1,2}(\/\d{2,4})?/.test(l)) return muc.unshift(["Thời gian", l]);
      than.push(l);
    });
    return { than: than.join(" "), muc };
  }
  var chuaDoc = (t) => !!t.la_nguoi_nhan && !t.da_doc_luc;
  var daPhat = (t) => !t.trang_thai || t.trang_thai === "da_phat";
  var chiaDS = (ds) => ({ cho: ds.filter((t) => !daPhat(t)), daPhat: ds.filter(daPhat) });
  var moDanhSach = () => dsTB(toi().id);
  var moChiTiet = (id) => moTB(id, toi().id);
  var diDen = (t) => t && typeof t.di_den === "string" && /^\?(t|v|tb|ct)=[\w-]+(&[\w]+=[\w-]+)*$/.test(t.di_den) ? t.di_den : null;
  function vaiDuyet(ct, me = toi()) {
    const t = ct.tb;
    if (daPhat(t)) return null;
    const laToi = t.nguoi_phat === me.id;
    if (ct.duyetDuoc && !laToi && t.trang_thai === "cho_duyet") return "duyet";
    if (laToi) return t.trang_thai === "tra_lai" ? "sua" : "cho";
    return null;
  }
  var laQuanTri = (me = toi()) => coQuyen("quan_tri", me);
  var xoaDuoc = (t, me = toi()) => laQuanTri(me) || t.nguoi_phat === me.id;
  var docTin = (id) => docTB(id, toi().id);
  async function duyet(id, dongY, yKien) {
    const y = String(yKien || "").trim();
    if (!dongY && !y) throw new Error("Ghi ý kiến để người soạn biết sửa gì");
    await duyetTB(id, dongY, y);
  }
  async function xoa(id) {
    if (!await xoaTB(id)) throw new Error("Không xóa được: chỉ người tạo được xóa");
  }
  var KHOA = null;
  async function moForm(suaId, bay = Date.now()) {
    if (KHOA && bay - KHOA.luc < PHUT10 && !suaId) return { khoa: KHOA.ds, phamVi: [] };
    const f = await formTB(suaId);
    KHOA = { ds: f.khoa, luc: bay };
    return f;
  }
  function thamSoPhat(f, q = quyenPhat(), me = toi()) {
    const tieuDe = String(f.tieuDe || "").trim(), noiDung = String(f.noiDung || "").trim();
    if (!tieuDe) throw new Error("Nhập tiêu đề");
    if (!noiDung) throw new Error("Nhập nội dung");
    if (!q.phat) throw new Error("Tài khoản chưa có quyền phát thông báo");
    const chiKhoa = q.pv === "khoa";
    const toanVien = chiKhoa ? false : !!f.toanVien;
    const khoa = chiKhoa ? [me.khoa_phong_id] : f.khoa || [];
    if (!toanVien && !khoa.length) throw new Error("Chọn ít nhất một khoa/phòng nhận");
    const p = {
      p_tieu_de: tieuDe,
      p_noi_dung: noiDung,
      p_khan: !!f.khan,
      p_nhac_gio: f.khan ? NHAC_KHAN : NHAC_THUONG,
      p_toan_vien: toanVien,
      p_khoa: toanVien ? [] : khoa,
      p_sua_id: f.suaId || null
    };
    if (f.toanBo && q.pv !== "dd_truong") p.p_toan_bo = true;
    return p;
  }
  var phat = (f) => phatTB(thamSoPhat(f));
  var tuGhiDaDoc = (ct) => !!ct && !!ct.laNguoiNhan && !ct.daDocLuc;

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var $$ = (s) => [...document.querySelectorAll(s)];
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);
  var khung = () => document.querySelector("#nd");
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/thong_bao/giao_dien.js
  var conMoi = (l) => l === app().luot();
  var ten = (id) => app().ten(id);
  var fmt = (s) => app().fmt(s);
  var quayVe = () => app().quayLai();
  var ic = (i, chu = "") => `<i class="ic" data-i="${i}"></i>${chu ? " " + chu : ""}`;
  var docLuc = (luc) => `<div class="mut">${ic("xong")} Đã đọc lúc ${fmt(luc)}</div>`;
  async function ve() {
    const l = app().luot();
    khung().innerHTML = "Đang tải…";
    try {
      const { tb, chuaDoc: chuaDoc2 } = await moDanhSach();
      if (!conMoi(l) || !khung()) return;
      app().datDem(chuaDoc2);
      const q = quyenPhat(), { cho, daPhat: daPhat2 } = chiaDS(tb);
      const the = (t, nhan = "") => {
        const c = chuaDoc(t);
        return `<div class="card tb ${c ? "tb-moi" : "tb-doc"}" data-tb="${t.id}"><h3>${c ? '<span class="tb-cham" aria-hidden="true"></span>' : ""}${t.khan ? ic("cham") + " " : ""}${esc(tieuGon(t.tieu_de, t.noi_dung))}</h3><div class="mut">${esc(ten(t.nguoi_phat))} · ${fmt(t.tao_luc)} ${nhan}${c ? '<span class="tag red">Chưa đọc</span>' : ""}</div></div>`;
      };
      khung().innerHTML = (q.phat ? `<button class="full" id="pt">${ic("loa", q.tuPhat ? "Phát thông báo" : "Soạn thông báo trình duyệt")}</button><div style="height:10px"></div>` : "") + (cho.length ? '<div class="muc"><b>Chưa phát</b></div><div class="luoi">' + cho.map((t) => the(t, t.trang_thai === "cho_duyet" ? '<span class="tag amb">Chờ duyệt</span> ' : '<span class="tag red">Bị trả lại</span> ')).join("") + '</div><div style="height:14px"></div>' : "") + '<div class="luoi">' + (daPhat2.map((t) => the(t)).join("") || '<p class="mut">Chưa có thông báo.</p>') + "</div>";
      $$("[data-tb]").forEach((c) => c.onclick = () => chiTiet(c.dataset.tb));
      if ($("#pt")) $("#pt").onclick = () => form();
    } catch (e) {
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e);
    }
  }
  function veNoiDung(s) {
    const { than, muc } = tachNoiDung(s);
    if (!than && !muc.length) return "";
    let h = '<div class="tb-than">' + (than ? `<p class="tb-chinh">${esc(than)}</p>` : "");
    muc.forEach(([n, v]) => {
      if (Array.isArray(v)) h += `<div class="dl"><span class="dl-n">${esc(n)} (${v.length})</span><span class="chips">` + v.map((x, i) => `<span class="chip${i >= 6 ? " an" : ""}">${esc(x)}</span>`).join("") + (v.length > 6 ? `<a href="#" id="themtp" class="chip them">+${v.length - 6} người</a>` : "") + "</span></div>";
      else h += `<div class="dl"><span class="dl-n">${esc(n)}</span><span>${esc(v)}</span></div>`;
    });
    return h + "</div>";
  }
  var chiTiet = (id) => app().moMan(() => veChiTiet(id));
  async function veChiTiet(id) {
    const l = app().luot();
    let ct;
    try {
      ct = await moChiTiet(id);
    } catch (e) {
      ct = { loi: e };
    }
    if (!conMoi(l) || !khung()) return;
    if (!ct || ct.loi) {
      khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><p class="mut" style="margin-top:10px">Không mở được thông báo này: ${ct ? esc(ct.loi.message || ct.loi) : "mạng chập chờn hoặc tin đã bị xoá"}.</p>`;
      $("#lui").onclick = quayVe;
      return;
    }
    const t = ct.tb;
    if (diDen(t) && ct.laNguoiNhan) {
      if (tuGhiDaDoc(ct)) docTin(id).then((r) => app().datDem(r.chuaDoc), () => {
      });
      return app().diDen(diDen(t));
    }
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><div class="card tb-ct" style="margin-top:10px"><h3>${t.khan ? ic("cham") + " " : ""}${esc(tieuGon(t.tieu_de, t.noi_dung))}</h3><div class="mut">${esc(ten(t.nguoi_phat))} · ${fmt(t.tao_luc)}</div>${veNoiDung(t.noi_dung)}
  ${ct.laNguoiNhan ? `<div id="docbox">${ct.daDocLuc ? docLuc(ct.daDocLuc) : '<div class="mut">Đang ghi đã đọc…</div>'}</div>` : ""}</div><div id="th"></div>`;
    $("#lui").onclick = quayVe;
    const mt = $("#themtp");
    if (mt) mt.onclick = (e) => {
      e.preventDefault();
      mt.parentElement.querySelectorAll(".an").forEach((x) => x.classList.remove("an"));
      mt.remove();
    };
    veDuyet(ct);
    if (xoaDuoc(t)) {
      const me = app().me;
      khung().insertAdjacentHTML("beforeend", `<button class="full dng" id="xoa" style="margin-top:10px">${ic("xoa", "Xóa thông báo này")}${laQuanTri(me) && t.nguoi_phat !== me.id ? " (quản trị)" : ""}</button>`);
      $("#xoa").onclick = async () => {
        if (!confirm("Xóa vĩnh viễn thông báo này, người nhận sẽ không còn thấy?")) return;
        try {
          await xoa(id);
          toast("Đã xóa");
          ve();
        } catch (e) {
          toast(e.message || e);
        }
      };
    }
    const ghiDoc = async () => {
      try {
        const r = await docTin(id), o = $("#docbox");
        if (o) o.innerHTML = docLuc(r.daDocLuc);
        app().datDem(r.chuaDoc);
      } catch (e) {
        const o = $("#docbox");
        if (!o) return;
        o.innerHTML = `<button id="doc" class="xacnhan">${ic("xong", "Chưa ghi được đã đọc, bấm thử lại")}</button>`;
        $("#doc").onclick = () => {
          app().ban($("#doc"));
          ghiDoc();
        };
      }
    };
    if (tuGhiDaDoc(ct)) ghiDoc();
    const th = ct.tinhHinh;
    if (th.length && $("#th")) {
      const d = th.filter((x) => x.da_doc_luc).length;
      $("#th").innerHTML = `<div class="card"><h3>Tình hình đọc: ${d}/${th.length}</h3>${th.map((x) => `<div class="row" style="justify-content:space-between"><span>${x.da_doc_luc ? ic("xong") : ic("o-trong")} ${esc(x.ho_ten)} <span class="mut">${esc(x.khoa || "")}</span></span><span class="mut">${x.da_doc_luc ? fmt(x.da_doc_luc) : "chưa đọc"}</span></div>`).join("")}</div>`;
    }
  }
  function veDuyet(ct) {
    const t = ct.tb;
    if (daPhat(t)) return;
    const vai = vaiDuyet(ct);
    let h = '<div class="card" style="margin-top:10px">' + (t.trang_thai === "cho_duyet" ? "<h3>Đang chờ trưởng bộ phận duyệt</h3>" : "<h3>Tin bị trả lại</h3>");
    if (t.y_kien_duyet) h += `<p>Ý kiến: ${esc(t.y_kien_duyet)}</p>`;
    if (vai === "duyet") h += `<label>Ý kiến (bắt buộc khi trả lại)</label><input id="yk"><div class="row" style="gap:8px;margin-top:8px"><button id="dy">${ic("xong", "Duyệt và phát")}</button><button class="dng" id="tl">${ic("hoan-tac", "Trả lại")}</button></div>`;
    else if (vai === "sua") h += `<button class="full" id="slai">${ic("soan", "Sửa và gửi lại")}</button>`;
    else if (vai === "cho") h += '<p class="mut">Tin chỉ gửi đi sau khi được duyệt.</p>';
    khung().insertAdjacentHTML("beforeend", h + "</div>");
    const goi = async (ok, nut) => {
      const y = $("#yk") ? $("#yk").value : "";
      app().ban(nut);
      try {
        await duyet(t.id, ok, y);
        toast(ok ? "Đã duyệt và phát" : "Đã trả lại");
        ve();
      } catch (e) {
        app().ban(nut, false);
        toast(e.message || e);
      }
    };
    if ($("#dy")) $("#dy").onclick = () => goi(true, $("#dy"));
    if ($("#tl")) $("#tl").onclick = () => goi(false, $("#tl"));
    if ($("#slai")) $("#slai").onclick = () => form(t);
  }
  var form = (cu) => app().moMan(() => veForm(cu));
  async function veForm(cu) {
    const l = app().luot();
    let f;
    try {
      f = await moForm(cu && cu.id);
    } catch (e) {
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e);
      return;
    }
    if (!conMoi(l) || !khung()) return;
    const q = quyenPhat(), me = app().me, chiKhoa = q.pv === "khoa", chiDD = q.pv === "dd_truong";
    const chon = new Set(f.phamVi), toanCu = chiKhoa ? false : cu ? cu.toan_vien : true;
    const tenKhoa = f.khoa.find((k) => k.id === me.khoa_phong_id);
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px"><label>Tiêu đề</label><input id="tt" value="${cu ? esc(cu.tieu_de) : ""}"><label>Nội dung</label><textarea id="nd2" style="min-height:140px">${cu ? esc(cu.noi_dung) : ""}</textarea>
  ${chiKhoa ? `<label>Nơi nhận</label><div class="mut">Trong ${esc(tenKhoa ? tenKhoa.ten : "khoa/phòng phụ trách")}. Trưởng khoa chỉ gửi trong khoa/phòng.</div>` : `<label>Nơi nhận</label><select id="pv"><option value="all"${toanCu ? " selected" : ""}>${chiDD ? "Điều dưỡng trưởng các khoa" : "Toàn viện"}</option><option value="chon"${toanCu ? "" : " selected"}>Chọn khoa/phòng…</option></select>
  <div id="ks" style="display:${toanCu ? "none" : "block"}">${f.khoa.map((k) => `<label style="font-weight:400;margin:6px 0"><input type="checkbox" value="${k.id}" style="width:auto"${chon.has(k.id) ? " checked" : ""}> ${esc(k.ten)}</label>`).join("")}</div>`}
  ${chiDD ? "" : `<label style="font-weight:400"><input id="tbnv" type="checkbox" style="width:auto"${cu && cu.toan_bo_nhan_vien ? " checked" : ""}> Toàn bộ nhân viên</label>`}
  <label style="font-weight:400"><input id="kh" type="checkbox" style="width:auto"${cu && cu.khan ? " checked" : ""}> Khẩn (nhắc lại sớm)</label>
  ${q.tuPhat ? "" : '<div class="mut">Thông báo được chuyển trưởng bộ phận duyệt trước khi phát.</div>'}
  <button class="full" id="ph">${ic("loa", q.tuPhat ? "Phát thông báo" : "Gửi trưởng bộ phận duyệt")}</button><p class="mut" id="loi"></p></div>`;
    $("#lui").onclick = quayVe;
    if ($("#pv")) $("#pv").onchange = () => {
      $("#ks").style.display = $("#pv").value === "chon" ? "block" : "none";
    };
    $("#ph").onclick = async () => {
      const nut = $("#ph");
      const du = {
        tieuDe: $("#tt").value,
        noiDung: $("#nd2").value,
        khan: $("#kh").checked,
        toanBo: !!($("#tbnv") && $("#tbnv").checked),
        suaId: cu ? cu.id : null,
        toanVien: $("#pv") ? $("#pv").value === "all" : false,
        khoa: [...$$("#ks input:checked")].map((x) => x.value)
      };
      $("#loi").textContent = "";
      app().ban(nut);
      try {
        await phat(du);
        toast(q.tuPhat ? "Đã phát thông báo" : "Đã gửi trưởng bộ phận duyệt");
        ve();
      } catch (e) {
        app().ban(nut, false);
        if ($("#loi")) $("#loi").textContent = e.message || e;
      }
    };
  }
  window.THONGBAO = { ve, chiTiet, form };
})();

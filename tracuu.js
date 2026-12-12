// TỰ SINH từ src/tra_cuu/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/tra_cuu/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/tra_cuu/du_lieu.js
  var thieuHam = (e) => e && (e.code === "PGRST202" || /Could not find the function/i.test(e.message || ""));
  var laDoiTuong = (d) => d && typeof d === "object" && !Array.isArray(d);
  var sach = (s) => String(s || "").replace(/[,()*%\\]/g, " ");
  var dsNguon = async () => lay(await mayChu().from("tra_cuu_nguon").select("ma_dm,ban,cap_nhat,so_dong")) || [];
  async function traIcd(kd, tho, chinhOnly, gh = 60) {
    const r = await mayChu().rpc("tra_icd", { p_kd: kd, p_tho: tho, p_chinh: !!chinhOnly });
    if (!r.error && laDoiTuong(r.data) && Array.isArray(r.data.ma)) return { ma: r.data.ma, huy: r.data.huy || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    let q = mayChu().from("icd10_2026").select("ma,ten,ten_en,ten_nhom3,ten_chuong,huong_dan,k_chinh,k_kkhich,k_dung,tu_vong,nu,nam").order("ma").limit(gh);
    if (kd) q = q.ilike("kd", "%" + kd + "%");
    if (chinhOnly) q = q.eq("k_chinh", false).eq("k_dung", false);
    let h = mayChu().from("icd10_huy").select("ma,ten,nhom").order("ma").limit(20);
    if (kd) h = h.or(`ma.ilike.%${sach(kd).toUpperCase()}%,ten.ilike.%${sach(tho).trim()}%`);
    const [a, b] = await Promise.all([q, h]);
    return { ma: lay(a) || [], huy: b && b.data || [] };
  }
  async function moThuoc() {
    const r = await mayChu().rpc("tra_thuoc_mo");
    if (!r.error && laDoiTuong(r.data) && "tong" in r.data) return { quyen: !!r.data.quyen, tong: r.data.tong || 0, coIcd: r.data.co_icd !== false };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [q, d] = await Promise.all([mayChu().rpc("duoc_gan_icd"), mayChu().from("dm_thuoc").select("id", { count: "exact", head: true })]);
    if (d.error) throw d.error;
    return { quyen: !!(q && q.data), tong: d.count || 0, coIcd: null };
  }
  async function timThuoc(kd, nhom, gh = 50) {
    let q = mayChu().from("dm_thuoc").select("*").eq("hoat_dong", true).order("ten").limit(gh);
    if (kd) q = q.ilike("kd", "%" + kd + "%");
    if (nhom) q = q.eq("nhom", nhom);
    return lay(await q) || [];
  }
  async function chiTietThuoc(id) {
    const r = await mayChu().rpc("tra_thuoc_ct", { p_id: Number(id) });
    if (!r.error && laDoiTuong(r.data) && r.data.thuoc) return { thuoc: r.data.thuoc, gan: r.data.gan || [] };
    if (!r.error && r.data === null) return { thuoc: null, gan: [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [t, g] = await Promise.all([
      mayChu().from("dm_thuoc").select("*").eq("id", id).maybeSingle(),
      mayChu().from("thuoc_icd").select("id,ma_icd,chi_dinh,nguon,gan_luc,duyet,nguoi_gan(ho_ten),nguoi_duyet(ho_ten)").eq("thuoc_id", id).order("ma_icd")
    ]);
    if (t.error || !t.data) return { thuoc: null, gan: [] };
    const gan = g.data || [], ma = gan.map((x) => x.ma_icd);
    if (ma.length) {
      const ic = await mayChu().from("icd10").select("ma,ten").in("ma", ma);
      const ten = {};
      (ic.data || []).forEach((x) => {
        ten[x.ma] = x.ten;
      });
      gan.forEach((x) => {
        x.ten_icd = ten[x.ma_icd] || null;
      });
    }
    return { thuoc: t.data, gan };
  }
  async function coIcd() {
    const r = await mayChu().from("icd10").select("ma", { count: "exact", head: true });
    return !!r.count;
  }
  async function goiYIcd(ma, kd) {
    const r = await mayChu().rpc("goi_y_icd", { p_ma: ma, p_kd: kd });
    if (!r.error && Array.isArray(r.data)) return r.data;
    if (r.error && !thieuHam(r.error)) throw r.error;
    return lay(await mayChu().from("icd10").select("ma,ten").or(`ma.ilike.${sach(ma)}%,kd.ilike.%${sach(kd)}%`).order("ma").limit(12)) || [];
  }
  async function ganIcd(dong) {
    const { error } = await mayChu().from("thuoc_icd").insert(dong);
    if (error) throw error;
  }
  async function goIcd(id) {
    const { error } = await mayChu().from("thuoc_icd").delete().eq("id", id);
    if (error) throw error;
  }

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};

  // src/tra_cuu/nghiep_vu.js
  var GH_ICD = 60;
  var GH_THUOC = 50;
  var khongDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();
  var ngayVN = (s) => {
    const d = new Date(s);
    return isNaN(d) ? "" : d.toLocaleDateString("vi-VN");
  };
  var so = (n) => Number(n || 0).toLocaleString("vi-VN");
  var tien = (n) => n == null ? "" : Number(n).toLocaleString("vi-VN") + " đ";
  var NHANH = [
    { ma: "icd10", ten: "ICD-10", mo: "Mã bệnh chuẩn — tra theo mã hoặc tên bệnh, gõ không dấu cũng ra", coMan: true },
    { ma: "thuoc", ten: "Thuốc & BHYT", mo: "Thuốc bệnh viện đang dùng, kèm mã ICD-10 thanh toán bảo hiểm", coMan: true },
    { ma: "phac_do", ten: "Phác đồ điều trị", mo: "Phác đồ của bệnh viện", cho: "phòng KHTH" },
    { ma: "quy_trinh_kt", ten: "Quy trình & danh mục kỹ thuật", mo: "Quy trình kỹ thuật và danh mục kỹ thuật của bệnh viện", cho: "phòng KHTH" }
  ];
  var nguon = null;
  async function napNguon() {
    if (!nguon) {
      nguon = {};
      (await dsNguon()).forEach((x) => {
        nguon[x.ma_dm] = x;
      });
    }
    return nguon;
  }
  var nguonCua = (ma) => nguon && nguon[ma] || {};
  var sanSang = (nh) => !!nh.coMan && (nguonCua(nh.ma).so_dong || 0) > 0;
  var ICD = { q: "", bc: false };
  async function traIcd2() {
    const k = khongDau(ICD.q);
    return traIcd(k, ICD.q, ICD.bc, GH_ICD);
  }
  var CO_ICD = [
    ["k_chinh", "red", "KHÔNG được dùng làm bệnh chính"],
    ["k_dung", "red", "KHÔNG dùng — đã có mã 4–5 ký tự cụ thể hơn"],
    ["k_kkhich", "amb", "Không khuyến khích làm bệnh chính"],
    ["tu_vong", "amb", "Chỉ dùng mã hoá nguyên nhân tử vong"],
    ["nu", "bq", "Chỉ/chủ yếu ở nữ"],
    ["nam", "bq", "Chỉ/chủ yếu ở nam"]
  ];
  var coCua = (r) => CO_ICD.filter(([k]) => r[k]);
  var DAC_BIET = {
    "THUỐC GÂY NGHIỆN": "Thuốc gây nghiện — kê đơn và quản lý theo quy chế riêng",
    "THUỐC HƯỚNG THẦN": "Thuốc hướng thần — kê đơn và quản lý theo quy chế riêng"
  };
  var TH = { q: "", nhom: "", quyen: null, tong: null, coIcd: null, dangXem: null };
  async function moThuoc2() {
    if (TH.quyen === null || TH.tong === null) Object.assign(TH, await moThuoc());
    return TH;
  }
  var timThuoc2 = () => timThuoc(khongDau(TH.q), TH.nhom, GH_THUOC);
  async function chiTietThuoc2(id) {
    TH.dangXem = id;
    return chiTietThuoc(id);
  }
  async function coIcd2() {
    if (TH.coIcd === null) TH.coIcd = await coIcd();
    return TH.coIcd;
  }
  async function goiYIcd2(v) {
    v = String(v || "").trim();
    if (v.length < 2) return [];
    return goiYIcd(v.toUpperCase(), khongDau(v));
  }
  async function ganIcd2(thuoc, chon, chiDinh) {
    try {
      await ganIcd({ thuoc_id: thuoc.id, ma_icd: chon.ma, chi_dinh: String(chiDinh || "").trim() || chon.ten, nguon: "khoa Dược", nguoi_gan: toi().id });
      return "";
    } catch (e) {
      return /duplicate|unique/i.test(e.message || "") ? "Mã này đã gắn rồi" : "Lỗi: " + e.message;
    }
  }
  async function goIcd2(id) {
    try {
      await goIcd(id);
      return "";
    } catch (e) {
      return "Lỗi: " + e.message;
    }
  }

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);
  var khung = () => document.querySelector("#nd");
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/tra_cuu/giao_dien.js
  var moMan = (f) => {
    const a = app();
    return a && a.moMan ? a.moMan(f) : f();
  };
  var lui = (khac) => {
    const a = app();
    return a && a.quayLai ? a.quayLai() : khac();
  };
  var BIEU = { icd10: () => moMan(() => veIcd()), thuoc: () => moMan(() => veThuoc()) };
  async function ve() {
    const n = khung();
    n.innerHTML = '<p class="mut">Đang tải…</p>';
    try {
      await napNguon();
    } catch (e) {
      n.innerHTML = baoLoi(e);
      return;
    }
    n.innerHTML = `<div class="card"><h3>Tra cứu chuyên môn</h3>
    <p class="mut">Các danh mục dùng chung của bệnh viện.</p></div>` + NHANH.map(the).join("");
    n.querySelectorAll("[data-nh]").forEach((el) => {
      const mo = BIEU[el.dataset.nh];
      if (mo) el.onclick = mo;
    });
  }
  function the(nh) {
    const g = nguonCua(nh.ma), san = sanSang(nh);
    const phu = san ? `<div class="mut" style="margin-top:6px">${esc(so(g.so_dong))} mục · ${esc(g.ban || "")}${g.cap_nhat ? " · cập nhật " + esc(ngayVN(g.cap_nhat)) : ""}</div>` : `<div class="mut" style="margin-top:6px">Chưa có dữ liệu${nh.cho ? ` — đang chờ ${esc(nh.cho)} cung cấp` : ""}.</div>`;
    return `<div class="card${san ? " v" : ""}"${san ? ` data-nh="${nh.ma}"` : ""}>
    <h3>${esc(nh.ten)}${san ? "" : ' <span class="tag amb">chưa có</span>'}</h3>
    <p class="mut" style="margin:4px 0 0">${esc(nh.mo)}</p>${phu}</div>`;
  }
  async function veIcd() {
    const n = khung();
    try {
      await napNguon();
    } catch (e) {
      n.innerHTML = baoLoi(e);
      return;
    }
    const g = nguonCua("icd10"), st = ICD;
    n.innerHTML = `<button class="sec" id="tcve" style="margin-bottom:10px">← Tra cứu</button>
  <div class="card"><h3>Tra cứu mã bệnh ICD-10</h3>
    <label for="iq">Mã bệnh hoặc tên bệnh <small class="mut">(gõ không dấu cũng ra)</small>
      <input id="iq" placeholder="vd: K59.1, tieu chay, tang huyet ap" value="${esc(st.q)}"></label>
    <label style="display:flex;align-items:center;gap:8px">
      <input type="checkbox" id="ibc" ${st.bc ? "checked" : ""}> Chỉ mã dùng được làm bệnh chính</label>
    <button class="full" id="igo">Tra cứu</button>
    <p class="mut" style="margin-top:8px">Danh mục có <b>${esc(so(g.so_dong))}</b> mã.
      Nguồn: ${esc(g.ban || "chưa ghi nguồn")}.</p>
  </div><div id="ikq"></div>`;
    $("#tcve").onclick = () => lui(ve);
    const go = () => {
      st.q = $("#iq").value;
      st.bc = $("#ibc").checked;
      chayIcd();
    };
    $("#igo").onclick = go;
    $("#iq").onkeydown = (e) => {
      if (e.key === "Enter") go();
    };
    if (st.q) chayIcd();
  }
  async function chayIcd() {
    const o = $("#ikq");
    if (!o) return;
    o.innerHTML = '<p class="mut">Đang tra…</p>';
    let kq;
    try {
      kq = await traIcd2();
    } catch (e) {
      if ($("#ikq")) o.innerHTML = baoLoi(e);
      return;
    }
    if (!$("#ikq")) return;
    const canhBao = kq.huy.length ? `<div class="card" style="border-left:4px solid var(--red)">
    <h3 style="margin:0;color:var(--red)"><i class="ic" data-i="canh-bao"></i> ${kq.huy.length} mã dưới đây ĐÃ HUỶ</h3>
    <p class="mut" style="margin:6px 0">Theo Thông tư 06/2026/TT-BYT (hiệu lực 01/7/2026).
      Phải chọn mã khác trong danh mục hiện hành thay thế, dùng tiếp là bị xuất toán.</p>
    ${kq.huy.map((x) => `<div class="mut">• <b>${esc(x.ma)}</b> — ${esc(x.ten || "")}</div>`).join("")}
  </div>` : "";
    if (!kq.ma.length) {
      o.innerHTML = canhBao + '<p class="mut">Không có mã nào đang hiệu lực khớp. Thử gõ tên bệnh thay vì mã, hoặc ngược lại.</p>';
      return;
    }
    o.innerHTML = canhBao + `<p class="mut">${kq.ma.length >= GH_ICD ? "Hiện " + GH_ICD + " mã đầu, gõ thêm cho gọn." : kq.ma.length + " mã."}</p>` + kq.ma.map(dongIcd).join("");
  }
  var dongIcd = (r) => `<div class="card">
  <h3 style="margin:0">${esc(r.ma)} — ${esc(r.ten)}</h3>
  ${r.ten_en ? `<div class="mut" style="margin-top:2px">${esc(r.ten_en)}</div>` : ""}
  <div class="row" style="margin-top:6px">
    ${r.ten_nhom3 ? `<span class="tag">${esc(r.ten_nhom3)}</span>` : ""}
    ${coCua(r).map(([, m, t]) => `<span class="tag ${m}">${esc(t)}</span>`).join("")}
  </div>
  ${r.huong_dan ? `<div class="mut" style="margin-top:6px">${esc(r.huong_dan)}</div>` : ""}
  ${r.ten_chuong ? `<div class="mut" style="margin-top:4px">Chương: ${esc(r.ten_chuong)}</div>` : ""}
</div>`;
  async function veThuoc() {
    const n = khung();
    n.innerHTML = '<p class="mut">Đang tải…</p>';
    let th;
    try {
      th = await moThuoc2();
    } catch (e) {
      n.innerHTML = baoLoi(e);
      return;
    }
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
    $("#tlen").onclick = () => lui(ve);
    $("#tnhom").value = th.nhom;
    const go = () => {
      th.q = $("#tq").value;
      th.nhom = $("#tnhom").value;
      chayThuoc();
    };
    $("#tgo").onclick = go;
    $("#tq").onkeydown = (e) => {
      if (e.key === "Enter") go();
    };
    $("#tnhom").onchange = go;
    chayThuoc();
  }
  async function chayThuoc() {
    const o = $("#tkq");
    if (!o) return;
    o.innerHTML = '<p class="mut">Đang tra…</p>';
    let ds;
    try {
      ds = await timThuoc2();
    } catch (e) {
      if ($("#tkq")) o.innerHTML = baoLoi(e);
      return;
    }
    if (!$("#tkq")) return;
    if (!ds.length) {
      o.innerHTML = '<p class="mut">Không có thuốc nào khớp. Thử gõ hoạt chất thay vì tên biệt dược.</p>';
      return;
    }
    o.innerHTML = `<p class="mut">${ds.length >= GH_THUOC ? "Hiện " + GH_THUOC + " thuốc đầu, gõ thêm cho gọn." : ds.length + " thuốc."}</p>` + ds.map(dongThuoc).join("");
    o.querySelectorAll("[data-id]").forEach((el) => el.onclick = () => moMan(() => chiTietThuoc3(el.dataset.id)));
  }
  var dongThuoc = (r) => `<div class="card v" data-id="${r.id}">
  <h3>${esc(r.ten)}</h3>
  <div class="row">${r.hoat_chat ? `<span class="tag">${esc(r.hoat_chat)}</span>` : ""}${r.ham_luong ? `<span class="tag bq">${esc(r.ham_luong)}</span>` : ""}${DAC_BIET[r.nhom] ? '<span class="tag red">' + esc(r.nhom.replace("THUỐC ", "")) + "</span>" : ""}</div>
  ${r.atc_nhom ? `<div class="mut" style="margin-top:6px">${esc(r.atc_nhom)}</div>` : ""}
</div>`;
  var nutVeDs = () => '<button class="sec" id="tve" style="margin-bottom:10px">← Về danh sách</button>';
  async function chiTietThuoc3(id) {
    const n = khung();
    n.innerHTML = '<p class="mut">Đang mở…</p>';
    let ct;
    try {
      ct = await chiTietThuoc2(id);
    } catch (e) {
      ct = { thuoc: null };
    }
    const t = ct.thuoc, quyen = TH.quyen;
    if (!t) {
      n.innerHTML = '<p class="mut">Không mở được thuốc này.</p>' + nutVeDs();
      $("#tve").onclick = () => {
        TH.dangXem = null;
        lui(veThuoc);
      };
      return;
    }
    n.innerHTML = `${nutVeDs()}
  <div class="card">
    <h2 style="margin:0">${esc(t.ten)}</h2>
    <div class="row" style="margin-top:8px">
      ${t.hoat_chat ? `<span class="tag">${esc(t.hoat_chat)}</span>` : ""}
      ${t.ham_luong ? `<span class="tag bq">${esc(t.ham_luong)}</span>` : ""}
      ${t.dvt ? `<span class="tag">${esc(t.dvt)}</span>` : ""}
    </div>
    ${DAC_BIET[t.nhom] ? `<p class="xacnhan" style="margin-top:10px"><i class="ic" data-i="canh-bao"></i> ${esc(DAC_BIET[t.nhom])}</p>` : ""}
    <dl class="dl" style="margin-top:10px">
      ${t.atc_nhom ? `<div><dt class="dl-n">Nhóm dược lý (ATC)</dt><dd>${esc(t.atc_nhom)}</dd></div>` : ""}
      ${t.ma_atc ? `<div><dt class="dl-n">Mã ATC</dt><dd>${esc(t.ma_atc)}</dd></div>` : ""}
      ${t.ma_byt ? `<div><dt class="dl-n">Mã báo cáo BYT</dt><dd>${esc(t.ma_byt)}</dd></div>` : ""}
      <div><dt class="dl-n">Mã nội viện</dt><dd>${esc(t.ma_bc)}</dd></div>
      ${t.don_gia != null ? `<div><dt class="dl-n">Đơn giá</dt><dd>${esc(tien(t.don_gia))}${t.don_gia_min != null && Number(t.don_gia_min) !== Number(t.don_gia) ? ' <span class="mut">(thấp nhất ' + esc(tien(t.don_gia_min)) + ")</span>" : ""}</dd></div>` : ""}
    </dl>
  </div>
  <div class="card">
    <h3>Mã thanh toán bảo hiểm ICD-10</h3>
    ${bangIcd(ct.gan, quyen)}
    <p class="mut" style="margin-top:10px">Do khoa Dược và phòng KHTH gắn. Không thay thế chỉ định của bác sĩ điều trị.</p>
    ${quyen ? '<button class="sec" id="tgan" style="margin-top:6px">Gắn mã ICD-10</button>' : ""}
  </div>
  <div id="tform"></div>`;
    $("#tve").onclick = () => {
      TH.dangXem = null;
      lui(veThuoc);
    };
    if ($("#tgan")) $("#tgan").onclick = () => formGan(t);
    if (quyen) n.querySelectorAll("[data-go]").forEach((b) => b.onclick = async () => {
      const loi = await goIcd2(b.dataset.go);
      if (loi) return toast(loi);
      toast("Đã gỡ mã");
      chiTietThuoc3(TH.dangXem);
    });
  }
  function bangIcd(ds, quyen) {
    if (!ds.length) return '<p class="mut">Chưa gắn mã nào. Khoa Dược hoặc phòng KHTH gắn mã ở nút bên dưới.</p>';
    return `<table class="tb tb-icd"><thead><tr><th>Mã ICD-10</th><th>Chỉ định</th>${quyen ? '<th><span class="chi-doc">Thao tác</span></th>' : ""}</tr></thead>
  <tbody>${ds.map((x) => `<tr>
    <td><b>${esc(x.ma_icd)}</b>${x.duyet ? ' <span class="tag grn">đã duyệt</span>' : ""}</td>
    <td>${esc(x.chi_dinh || x.ten_icd || "")}
      <div class="mut" style="font-size:.86em;margin-top:2px">${esc(x.nguon)}${x.nguoi_gan && x.nguoi_gan.ho_ten ? " · " + esc(x.nguoi_gan.ho_ten) : ""} · ${esc(ngayVN(x.gan_luc))}</div></td>
    ${quyen ? `<td><button class="sec nho" data-go="${x.id}" aria-label="Gỡ mã ${esc(x.ma_icd)}">Gỡ</button></td>` : ""}
  </tr>`).join("")}</tbody></table>`;
  }
  async function formGan(t) {
    const o = $("#tform");
    if (!await coIcd2()) {
      o.innerHTML = `<div class="card"><h3>Gắn mã ICD-10</h3>
      <p class="xacnhan">Chưa nạp danh mục mã ICD-10 theo TT 06/2026 nên chưa gắn mã được.</p></div>`;
      o.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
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
    const tim = $("#tim"), goi = $("#tgoi");
    tim.oninput = () => {
      clearTimeout(hen);
      hen = setTimeout(async () => {
        const ds = await goiYIcd2(tim.value).catch(() => []);
        if (tim.value.trim().length < 2) {
          goi.innerHTML = "";
          return;
        }
        goi.innerHTML = ds.map((x) => `<button type="button" class="chip them" data-ma="${esc(x.ma)}" data-ten="${esc(x.ten)}">${esc(x.ma)} — ${esc(x.ten)}</button>`).join("") || '<p class="mut">Không có mã nào khớp.</p>';
        goi.querySelectorAll("[data-ma]").forEach((b) => b.onclick = () => {
          chon = { ma: b.dataset.ma, ten: b.dataset.ten };
          tim.value = chon.ma + " — " + chon.ten;
          goi.innerHTML = "";
          $("#tluu").disabled = false;
        });
      }, 250);
    };
    $("#thuy").onclick = () => {
      o.innerHTML = "";
    };
    $("#tluu").onclick = async () => {
      if (!chon) return;
      const b = app().ban($("#tluu"));
      const loi = await ganIcd2(t, chon, $("#tcd").value);
      app().ban(b, false);
      if (loi) return toast(loi);
      toast("Đã gắn mã " + chon.ma);
      o.innerHTML = "";
      chiTietThuoc3(t.id);
    };
  }
  window.TRACUU = { ve, veIcd };
  window.TRATHUOC = { ve: veThuoc };
})();

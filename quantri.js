// TỰ SINH từ src/quan_tri/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/quan_tri/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/quan_tri/du_lieu.js
  var mo = async () => lay(await mayChu().rpc("quan_tri_mo")) || {};

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);

  // src/quan_tri/nghiep_vu.js
  var RONG_MAY_TINH = 900;
  var vaoDuoc = (me) => coQuyen("quan_tri", me);
  var laMayTinh = (rong) => rong >= RONG_MAY_TINH;
  var D = null;
  var du = () => D;
  async function nap() {
    D = chuanHoa(await mo());
    return D;
  }
  function chuanHoa(r) {
    const ds = r && r.ds || {};
    const nguoi = ds.nguoi || [], quyen = ds.quyen || [], chucDanh = ds.chuc_danh || [], khoa = ds.khoa || [];
    return {
      luc: r && r.luc ? new Date(r.luc) : /* @__PURE__ */ new Date(),
      nguoi,
      quyen,
      chucDanh,
      khoa,
      phanHe: ds.phan_he || [],
      q: new Map(quyen.map((x) => [x.ma, x])),
      cd: new Map(chucDanh.map((x) => [x.ma, x])),
      kp: new Map(khoa.map((x) => [x.id, x.ten])),
      cap: r && r.cap || [],
      push: new Set(r && r.push || []),
      loi: r && r.loi || [],
      saoLuu: r && r.sao_luu || [],
      kiemThu: r && r.kiem_thu || [],
      baoCao: r && r.bao_cao || null,
      baoCaoThang: r && r.bao_cao_thang || null,
      soBang: r && r.so_bang || 0
    };
  }
  var tenKhoa = (d, id) => id && d.kp.get(id) || "";
  var tenCD = (d, ma) => (d.cd.get(ma) || {}).ten || "";
  var tenQuyen = (d, ma) => (d.q.get(ma) || {}).ten || ma;
  var dangLam = (n) => n.hoat_dong !== false;
  var coTK = (n) => !!n.auth_id;
  var p2 = (x) => String(x).padStart(2, "0");
  var gio = (s) => {
    if (!s) return "";
    const t = new Date(s);
    return `${p2(t.getDate())}/${p2(t.getMonth() + 1)} ${p2(t.getHours())}:${p2(t.getMinutes())}`;
  };
  var ngayGio = (s) => {
    if (!s) return "";
    const t = new Date(s);
    return `${p2(t.getDate())}/${p2(t.getMonth() + 1)}/${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())}`;
  };
  function tongQuan(d) {
    const hd = d.nguoi.filter(dangLam), tk = hd.filter(coTK);
    const moc24 = d.luc.getTime() - 24 * 36e5, moc36 = d.luc.getTime() - 36 * 36e5;
    const loi24 = d.loi.filter((l) => new Date(l.luc).getTime() >= moc24);
    const sl = d.saoLuu[0] || null;
    const kt = d.kiemThu, ktLoi = kt.filter((k) => !k.dat);
    return {
      hoatDong: hd.length,
      coTK: tk.length,
      chuaTK: hd.length - tk.length,
      chuaPush: tk.filter((n) => !d.push.has(n.id)).length,
      quanTri: hd.filter((n) => (n.quyen || []).includes("quan_tri")).map((n) => n.ho_ten),
      loi24: loi24.reduce((s, l) => s + (l.so_lan || 1), 0),
      loiChuaXuLy: loi24.filter((l) => !l.xong).length,
      saoLuu: sl,
      saoLuuOn: !!(sl && sl.ok && new Date(sl.luc).getTime() >= moc36),
      kiemThu: { luc: kt.length ? kt[0].luc : null, tong: kt.length, dat: kt.length - ktLoi.length, loi: ktLoi.map((k) => k.ten) },
      baoCao: d.baoCao,
      baoCaoThang: d.baoCaoThang,
      soBang: d.soBang
    };
  }
  var dongHieuLuc = (d, id, ma) => d.cap.filter((r) => r.nguoi === id && r.ma === ma && !r.het_luc);
  function nguonQuyen(d, n, ma) {
    const dong = dongHieuLuc(d, n.id, ma);
    if (dong.some((r) => !r.cap && !r.khoa)) return { loai: "thu" };
    const cap = dong.filter((r) => r.cap);
    if (cap.length) return { loai: "cap", khoa: cap.map((r) => tenKhoa(d, r.khoa)).filter(Boolean) };
    if (((d.cd.get(n.chuc_danh_ma) || {}).quyen || []).includes(ma) && (n.quyen || []).includes(ma)) return { loai: "mac_dinh" };
    return { loai: "" };
  }
  var NHAN_NGUON = { mac_dinh: "Mặc định", cap: "Cấp thêm", thu: "Thu lại", "": "" };
  function locNguoi(d, l) {
    const tim = boDau(l.tim);
    return d.nguoi.filter((n) => (l.nghi || dangLam(n)) && (!tim || boDau(n.ho_ten).includes(tim)) && (!l.khoa || n.khoa_phong_id === l.khoa) && (!l.chucDanh || n.chuc_danh_ma === l.chucDanh) && (!l.quyen || (n.quyen || []).includes(l.quyen)) && (!l.chuaTK || dangLam(n) && !coTK(n)) && (!l.chuaPush || dangLam(n) && coTK(n) && !d.push.has(n.id))).sort((a, b) => dangLam(b) - dangLam(a) || tenKhoa(d, a.khoa_phong_id).localeCompare(tenKhoa(d, b.khoa_phong_id), "vi") || a.ho_ten.localeCompare(b.ho_ten, "vi"));
  }
  var boDau = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
  var coThongBao = (d, n) => d.push.has(n.id);
  function quyenCuaNguoi(d, n) {
    const nhom = /* @__PURE__ */ new Map();
    for (const q of d.quyen) {
      const ng = nguonQuyen(d, n, q.ma), co = (n.quyen || []).includes(q.ma);
      if (!co && ng.loai !== "thu") continue;
      const k = q.nhom || "Khác";
      if (!nhom.has(k)) nhom.set(k, []);
      nhom.get(k).push({ ma: q.ma, ten: q.ten, nguon: ng.loai, khoa: ng.khoa || [] });
    }
    return [...nhom].map(([ten, ds]) => ({ ten, ds }));
  }
  function lichSu(d, id) {
    const r = [];
    for (const x of d.cap.filter((c) => c.nguoi === id)) {
      const q = tenQuyen(d, x.ma) + (x.khoa ? " (" + tenKhoa(d, x.khoa) + ")" : "");
      r.push({ luc: x.cap_luc, viec: (x.cap ? "Cấp " : "Thu lại ") + q, boi: x.nguoi_cap || "", ghi: x.ghi_chu || "" });
      if (x.het_luc) r.push({ luc: x.het_luc, viec: (x.cap ? "Kết thúc " : "Bỏ thu lại ") + q, boi: x.nguoi_het || "", ghi: "" });
    }
    return r.sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
  }
  function bangQuyen(d) {
    const hd = d.nguoi.filter(dangLam), nhom = /* @__PURE__ */ new Map();
    for (const q of d.quyen) {
      const k = q.nhom || "Khác";
      if (!nhom.has(k)) nhom.set(k, []);
      nhom.get(k).push({
        ma: q.ma,
        ten: q.ten,
        theoKhoa: !!q.theo_khoa,
        macDinh: d.chucDanh.filter((c) => (c.quyen || []).includes(q.ma)).map((c) => c.ten),
        soNguoi: hd.filter((n) => (n.quyen || []).includes(q.ma)).length
      });
    }
    return [...nhom].map(([ten, ds]) => ({ ten, ds }));
  }
  var nguoiCo = (d, ma) => d.nguoi.filter((n) => dangLam(n) && (n.quyen || []).includes(ma)).map((n) => ({ n, nguon: nguonQuyen(d, n, ma) })).sort((a, b) => tenKhoa(d, a.n.khoa_phong_id).localeCompare(tenKhoa(d, b.n.khoa_phong_id), "vi") || a.n.ho_ten.localeCompare(b.n.ho_ten, "vi"));
  var nguoiChuaCo = (d, ma) => d.nguoi.filter((n) => dangLam(n) && !(n.quyen || []).includes(ma)).sort((a, b) => tenKhoa(d, a.khoa_phong_id).localeCompare(tenKhoa(d, b.khoa_phong_id), "vi") || a.ho_ten.localeCompare(b.ho_ten, "vi"));
  var doiByte = (b) => !b ? "" : b >= 1e9 ? (b / 1e9).toFixed(1) + " GB" : b >= 1e6 ? Math.round(b / 1e6) + " MB" : Math.round(b / 1e3) + " KB";
  var loiGan = (d) => d.loi;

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

  // src/quan_tri/giao_dien.js
  var MUC = [["tq", "Tổng quan"], ["nd", "Người dùng"], ["bq", "Bảng quyền"], ["dm", "Danh mục"], ["bc", "Báo cáo"], ["ht", "Hệ thống"]];
  var S = { muc: "tq", l: { tim: "", khoa: "", chucDanh: "", quyen: "", chuaTK: false, chuaPush: false, nghi: false }, nguoi: null, quyen: null, dm: "cd" };
  async function ve(muc) {
    if (muc) S.muc = muc;
    const k = khung();
    if (!vaoDuoc(app().me)) {
      k.innerHTML = '<div class="card"><p class="mut">Chức năng dành cho quản trị.</p></div>';
      return;
    }
    if (!laMayTinh(window.innerWidth)) {
      k.innerHTML = '<div class="card"><h3>Bảng điều khiển</h3><p class="mut">Chỉ dùng trên máy tính.</p></div>';
      return;
    }
    if (!window.ND || !window.BAOCAO) return app().moTep(["nd.js", "baocao.js"], () => ve());
    const l = app().luot();
    k.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
    try {
      await nap();
    } catch (e) {
      if (l === app().luot()) k.innerHTML = baoLoi(e);
      return;
    }
    if (l === app().luot()) veMuc();
  }
  function veMuc() {
    const d = du();
    khung().innerHTML = `<div class="qt">
    <div class="qt-dau"><h2>Bảng điều khiển</h2><span class="mut">Số liệu lúc ${esc(gio(d.luc))}</span><button class="sec" id="qtnap">Tải lại</button></div>
    <div class="chon2 qt-muc" role="tablist" aria-label="Mục">${MUC.map(([m, t]) => `<button role="tab" aria-selected="${m === S.muc}" class="${m === S.muc ? "on" : ""}" data-qm="${m}">${t}</button>`).join("")}</div>
    <div id="qtnd"></div></div>`;
    $("#qtnap").onclick = () => ve();
    $$("[data-qm]").forEach((b) => b.onclick = () => {
      S.muc = b.dataset.qm;
      veMuc();
    });
    ({ tq: veTongQuan, nd: veNguoi, bq: veBangQuyen, dm: veDanhMuc, bc: veBaoCao, ht: veHeThong })[S.muc](d);
  }
  var oSua = () => $("#qtct");
  var conBang = () => !!$(".qt");
  var napLai = async (giuKhung) => {
    const l = app().luot();
    try {
      await nap();
    } catch (e) {
      return toast(e.message);
    }
    if (!giuKhung && l === app().luot() && conBang()) veMuc();
  };
  var vung = () => $("#qtnd");
  var the = (so, ten, xau) => `<div class="qt-o${xau ? " xau" : ""}"><b>${esc(String(so))}</b><span>${esc(ten)}</span></div>`;
  var bang = (dau, dong) => `<table class="qt-bang"><thead><tr>${dau.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${dong.join("") || `<tr><td colspan="${dau.length}" class="mut">Không có.</td></tr>`}</tbody></table>`;
  function veTongQuan(d) {
    const t = tongQuan(d), sl = t.saoLuu, kt = t.kiemThu;
    vung().innerHTML = `<div class="qt-luoi">
      ${the(t.hoatDong, "Người đang làm")}${the(t.chuaTK, "Chưa có tài khoản", t.chuaTK)}${the(t.chuaPush, "Chưa bật thông báo", t.chuaPush)}${the(t.loi24, "Lỗi phần mềm 24 giờ", t.loiChuaXuLy)}
      ${the(kt.tong ? kt.dat + "/" + kt.tong : "—", "Kiểm thử đêm", kt.loi.length)}${the(sl ? gio(sl.luc) : "—", "Sao lưu gần nhất", !t.saoLuuOn)}
      ${the(t.soBang, "Bảng dữ liệu")}${the(t.quanTri.length, "Người quản trị")}</div>
    <div class="qt-hai">
      <div class="card"><h3>Cần xem</h3>${bang(["Mục", "Tình trạng"], [
      t.chuaTK ? `<tr data-qd="chuaTK"><td>Người chưa có tài khoản</td><td>${t.chuaTK} người</td></tr>` : "",
      t.chuaPush ? `<tr data-qd="chuaPush"><td>Người chưa bật thông báo</td><td>${t.chuaPush} người</td></tr>` : "",
      kt.loi.length ? `<tr data-qd="ht"><td>Kiểm thử đêm chưa đạt</td><td>${kt.loi.map(esc).join("<br>")}</td></tr>` : "",
      !t.saoLuuOn ? `<tr data-qd="ht"><td>Sao lưu</td><td>${sl ? sl.ok ? "Quá 36 giờ chưa sao lưu" : "Lỗi: " + esc(sl.loi || "") : "Chưa có bản sao lưu"}</td></tr>` : "",
      t.loiChuaXuLy ? `<tr data-qd="ht"><td>Lỗi phần mềm chưa xử lý (24 giờ)</td><td>${t.loiChuaXuLy}</td></tr>` : ""
    ].filter(Boolean))}</div>
      <div class="card"><h3>Quản trị hệ thống</h3><p>${t.quanTri.map(esc).join("<br>") || "—"}</p>
        ${t.baoCao ? `<p class="mut">Báo cáo tuần gửi công ty: ${esc(ngayGio(t.baoCao.luc))}${t.baoCao.ok ? "" : " · lỗi"}</p>` : ""}
        ${t.baoCaoThang ? `<p class="mut">Báo cáo tháng gửi công ty: ${esc(ngayGio(t.baoCaoThang.luc))}${t.baoCaoThang.ok ? "" : " · lỗi"}</p>` : ""}</div>
    </div>`;
    $$("[data-qd]").forEach((r) => r.onclick = () => {
      const k = r.dataset.qd;
      if (k === "ht") S.muc = "ht";
      else {
        S.muc = "nd";
        Object.assign(S.l, { tim: "", khoa: "", chucDanh: "", quyen: "", chuaTK: k === "chuaTK", chuaPush: k === "chuaPush" });
      }
      veMuc();
    });
  }
  function veNguoi(d) {
    const l = S.l, ds = locNguoi(d, l);
    const chon = (id, ds2, v, rong) => `<select id="${id}"><option value="">${rong}</option>${ds2.map(([ma, ten]) => `<option value="${esc(ma)}"${ma === v ? " selected" : ""}>${esc(ten)}</option>`).join("")}</select>`;
    vung().innerHTML = `<div class="qt-loc">
      <input id="qttim" placeholder="Tìm theo tên" value="${esc(l.tim)}">
      ${chon("qtkhoa", d.khoa.map((k) => [k.id, k.ten]), l.khoa, "Tất cả khoa/phòng")}
      ${chon("qtcd", d.chucDanh.map((c) => [c.ma, c.ten]), l.chucDanh, "Mọi chức danh")}
      ${chon("qtq", d.quyen.map((q) => [q.ma, q.ten]), l.quyen, "Mọi quyền")}
      <label><input type="checkbox" id="qtctk"${l.chuaTK ? " checked" : ""}> Chưa có tài khoản</label>
      <label><input type="checkbox" id="qtcp"${l.chuaPush ? " checked" : ""}> Chưa bật thông báo</label>
      <label><input type="checkbox" id="qtnghi"${l.nghi ? " checked" : ""}> Cả người đã nghỉ</label></div>
    <div class="qt-hai rong">
      <div class="card"><div class="muc"><b>${ds.length} người</b><button class="sec" id="qtthem">Thêm người</button></div>${bang(
      ["Họ tên", "Khoa/phòng", "Chức danh", "Số quyền", "Tài khoản", "Thông báo"],
      ds.map((n) => `<tr data-qn="${n.id}" class="${n.id === S.nguoi ? "on" : ""}${n.hoat_dong === false ? " nghi" : ""}">
          <td>${esc(n.ho_ten)}</td><td>${esc(tenKhoa(d, n.khoa_phong_id))}</td><td>${esc(tenCD(d, n.chuc_danh_ma))}</td>
          <td>${(n.quyen || []).length}</td><td>${n.auth_id ? "Có" : '<span class="tag red">Chưa</span>'}</td>
          <td>${coThongBao(d, n) ? "Đã bật" : n.auth_id ? '<span class="tag amb">Chưa</span>' : ""}</td></tr>`)
    )}</div>
      <div id="qtct"></div></div>`;
    const doi = (id, k, f = (e) => e.target.value) => {
      $(id).onchange = (e) => {
        l[k] = f(e);
        veNguoi(d);
      };
    };
    doi("#qtkhoa", "khoa");
    doi("#qtcd", "chucDanh");
    doi("#qtq", "quyen");
    doi("#qtctk", "chuaTK", (e) => e.target.checked);
    doi("#qtcp", "chuaPush", (e) => e.target.checked);
    doi("#qtnghi", "nghi", (e) => e.target.checked);
    $("#qttim").oninput = (e) => {
      l.tim = e.target.value;
      const v = e.target.selectionStart;
      veNguoi(d);
      const o = $("#qttim");
      o.focus();
      o.setSelectionRange(v, v);
    };
    $$("[data-qn]").forEach((r) => r.onclick = () => {
      S.nguoi = r.dataset.qn;
      veNguoi(d);
    });
    $("#qtthem").onclick = () => window.ND.them(oSua, () => napLai());
    if (S.nguoi) veChiTietNguoi(d, S.nguoi);
  }
  function veChiTietNguoi(d, id) {
    const n = d.nguoi.find((x) => x.id === id), o = $("#qtct");
    if (!n || !o) return;
    const nhom = quyenCuaNguoi(d, n), ls = lichSu(d, id);
    o.innerHTML = `<div class="card">
    <h3>${esc(n.ho_ten)}</h3>
    <p class="mut">${esc([tenCD(d, n.chuc_danh_ma), tenKhoa(d, n.khoa_phong_id)].filter(Boolean).join(" · "))}</p>
    ${nhom.length ? nhom.map((g) => `<div class="qt-nhom"><b>${esc(g.ten)}</b>${g.ds.map((q) => `<div class="qt-q${q.nguon === "thu" ? " thu" : ""}">
      <span>${esc(q.ten)}${q.khoa.length ? " (" + q.khoa.map(esc).join(", ") + ")" : ""}</span><span class="tag${q.nguon === "thu" ? " red" : q.nguon === "cap" ? " amb" : ""}">${NHAN_NGUON[q.nguon]}</span></div>`).join("")}</div>`).join("") : '<p class="mut">Không có quyền.</p>'}
    <button class="full" id="qtsua">Sửa</button>
    <h3 style="margin-top:14px">Lịch sử cấp, thu quyền</h3>
    ${bang(["Lúc", "Nội dung", "Người làm"], ls.slice(0, 30).map((x) => `<tr><td>${esc(ngayGio(x.luc))}</td><td>${esc(x.viec)}${x.ghi ? `<div class="mut">${esc(x.ghi)}</div>` : ""}</td><td>${esc(x.boi)}</td></tr>`))}
  </div>`;
    $("#qtsua").onclick = () => window.ND.sua(oSua, () => napLai(), id);
  }
  function veBangQuyen(d) {
    const nhom = bangQuyen(d);
    vung().innerHTML = `<div class="qt-hai rong">
    <div class="card">${bang(["Quyền", "Mặc định theo chức danh", "Số người"], nhom.flatMap((g) => [
      `<tr class="qt-tn"><td colspan="3">${esc(g.ten)}</td></tr>`,
      ...g.ds.map((q) => `<tr data-qq="${esc(q.ma)}" class="${q.ma === S.quyen ? "on" : ""}"><td>${esc(q.ten)}${q.theoKhoa ? ' <span class="mut">(theo khoa)</span>' : ""}</td>
        <td>${q.macDinh.map(esc).join(", ") || '<span class="mut">—</span>'}</td><td>${q.soNguoi}</td></tr>`)
    ]))}</div>
    <div id="qtqn"></div></div>`;
    $$("[data-qq]").forEach((r) => r.onclick = () => {
      S.quyen = r.dataset.qq;
      veBangQuyen(d);
    });
    if (!S.quyen) return;
    const ma = S.quyen, ds = nguoiCo(d, ma), chua = nguoiChuaCo(d, ma);
    $("#qtqn").innerHTML = `<div class="card"><h3>${esc(tenQuyen(d, ma))}</h3>
    <div class="row qt-cap"><select id="qtcapn" aria-label="Người được cấp"><option value="">Chọn người</option>${chua.map((n) => `<option value="${n.id}">${esc(n.ho_ten)}${n.khoa_phong_id ? " · " + esc(tenKhoa(d, n.khoa_phong_id)) : ""}</option>`).join("")}</select>
      <button id="qtcap">Cấp</button></div>
    <div class="muc"><b>${ds.length} người</b></div>
    ${bang(["Họ tên", "Khoa/phòng", "Nguồn", ""], ds.map(({ n, nguon }) => `<tr><td data-qn="${n.id}">${esc(n.ho_ten)}</td><td>${esc(tenKhoa(d, n.khoa_phong_id))}</td>
      <td>${NHAN_NGUON[nguon.loai]}${(nguon.khoa || []).length ? " (" + nguon.khoa.map(esc).join(", ") + ")" : ""}</td>
      <td><button class="sec qt-thu" data-thu="${n.id}">Thu</button></td></tr>`))}</div>`;
    $$("#qtqn [data-qn]").forEach((r) => r.onclick = () => {
      S.muc = "nd";
      S.nguoi = r.dataset.qn;
      veMuc();
    });
    const dat = (b, id, co) => {
      const n = d.nguoi.find((x) => x.id === id);
      if (!n) return;
      if (!co && ma === "quan_tri" && id === app().me.id && !confirm("Thu quyền Quản trị của chính mình? Sau khi lưu sẽ không vào lại màn này được.")) return;
      if (!co && !confirm("Thu quyền " + tenQuyen(d, ma) + " của " + n.ho_ten + "?")) return;
      b.disabled = true;
      window.ND.datQuyen(id, ma, co).then(() => {
        toast(co ? "Đã cấp" : "Đã thu");
        napLai();
      }, (e) => {
        b.disabled = false;
        toast(e.message);
      });
    };
    $("#qtcap").onclick = (e) => {
      const id = $("#qtcapn").value;
      if (!id) return toast("Chọn người");
      dat(e.currentTarget, id, true);
    };
    $$("[data-thu]").forEach((b) => b.onclick = (e) => dat(e.currentTarget, b.dataset.thu, false));
  }
  var DM = [["cd", "Chức danh và quyền mặc định"], ["nn", "Nghề nghiệp"]];
  function veDanhMuc() {
    vung().innerHTML = `<div class="qt-dm"><div class="chon2" role="tablist" aria-label="Danh mục">${DM.map(([m, t]) => `<button role="tab" aria-selected="${m === S.dm}" class="${m === S.dm ? "on" : ""}" data-dm="${m}">${t}</button>`).join("")}</div>
    <div id="qtct" style="margin-top:12px"></div></div>`;
    $$("[data-dm]").forEach((b) => b.onclick = () => {
      S.dm = b.dataset.dm;
      veDanhMuc();
    });
    if (S.dm === "cd") window.ND.chucDanh(oSua, napLai);
    else window.ND.ngheNghiep(oSua, napLai);
  }
  function veBaoCao() {
    vung().innerHTML = '<div id="qtbc"></div>';
    window.BAOCAO.ve($("#qtbc"));
  }
  function veHeThong(d) {
    const kt = d.kiemThu, ktLoi = kt.filter((k) => !k.dat);
    vung().innerHTML = `<div class="qt-hai">
    <div class="card"><h3>Kiểm thử đêm${kt.length ? " · " + esc(ngayGio(kt[0].luc)) : ""}</h3>
      <p>${kt.length ? `${kt.length - ktLoi.length}/${kt.length} đạt` : "Chưa có kết quả."}</p>
      ${ktLoi.length ? bang(["Mục chưa đạt", "Chi tiết"], ktLoi.map((k) => `<tr><td>${esc(k.ten)}</td><td>${esc(k.chi_tiet || "")}</td></tr>`)) : ""}</div>
    <div class="card"><h3>Sao lưu</h3>${bang(["Lúc", "Bảng", "Dòng", "Tệp", "Dung lượng", "Kết quả"], d.saoLuu.map((s) => `<tr><td>${esc(ngayGio(s.luc))}</td><td>${s.so_bang ?? ""}</td><td>${s.so_dong ?? ""}</td><td>${s.so_tep ?? ""}</td><td>${doiByte(s.byte)}</td>
        <td>${s.ok ? "Đạt" : '<span class="tag red">Lỗi</span> ' + esc(s.loi || "")}</td></tr>`))}</div></div>
    <div class="card"><h3>Lỗi phần mềm 7 ngày</h3>${bang(["Lúc", "Người dùng", "Màn", "Nội dung", "Số lần", "Phiên bản", "Xử lý"], loiGan(d).map((x) => `<tr><td>${esc(ngayGio(x.luc))}</td><td>${esc(x.nguoi || "")}</td><td>${esc(x.man || "")}</td><td>${esc(x.thong_diep || "")}</td>
        <td>${x.so_lan || 1}</td><td>${esc(x.ver || "")}</td><td>${x.xong ? "Đã xử lý" : ""}</td></tr>`))}</div>`;
  }
  window.QUANTRI = { ve };
})();

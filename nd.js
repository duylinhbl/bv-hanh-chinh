// TỰ SINH từ src/tai_khoan/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/tai_khoan/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/tai_khoan/du_lieu.js
  var thieuHam = (e) => e && (e.code === "PGRST202" || /Could not find the function/i.test(e.message || ""));
  var COT_ND = "id,ho_ten,ten_goi,so_dien_thoai,chuc_vu,vai_tro,la_quan_tri,nhap_tc,duoc_xep_lich,duoc_nop_don,khong_truc,hoat_dong,auth_id,khoa_phong_id";
  async function moTaiKhoan(quyen) {
    const r = await mayChu().rpc("tai_khoan_mo");
    if (!r.error && r.data) return {
      xemTC: !!r.data.xem_tc,
      chuaBat: Array.isArray(r.data.chua_bat_push) ? r.data.chua_bat_push : null,
      sucKhoe: r.data.suc_khoe ? {
        saoLuu: r.data.suc_khoe.sao_luu || null,
        kiemThu: r.data.suc_khoe.kiem_thu || [],
        baoCao: r.data.suc_khoe.bao_cao || null
      } : null
    };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [tc, cb, sl, kt, bc] = await Promise.all([
      mayChu().rpc("xem_tai_chinh"),
      quyen.toanVien ? mayChu().rpc("ds_chua_bat_push") : null,
      quyen.quanTri ? mayChu().from("sao_luu_log").select("luc,so_bang,so_dong,so_tep,byte,ok,loi").order("luc", { ascending: false }).limit(1) : null,
      quyen.quanTri ? mayChu().from("kiem_thu_log").select("dot,luc,ten,dat").order("luc", { ascending: false }).limit(60) : null,
      quyen.quanTri ? mayChu().from("bc_tuan_log").select("tu,luc,ok,so_viec,loi").eq("dry", false).order("luc", { ascending: false }).limit(1) : null
    ]);
    return {
      xemTC: !!(tc && tc.data),
      chuaBat: cb && !cb.error ? cb.data || [] : null,
      sucKhoe: quyen.quanTri ? { saoLuu: (sl.data || [])[0] || null, kiemThu: kt.data || [], baoCao: (bc.data || [])[0] || null } : null
    };
  }
  async function dsNguoi() {
    const r = await mayChu().rpc("nguoi_dung_ds");
    if (!r.error && r.data) return { nguoi: r.data.nguoi || [], khoa: r.data.khoa || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [a, b] = await Promise.all([mayChu().from("nguoi_dung").select(COT_ND).order("ho_ten"), mayChu().rpc("ds_khoa")]);
    return { nguoi: lay(a) || [], khoa: lay(b) || [] };
  }
  var suaNguoi = (id, sua) => mayChu().from("nguoi_dung").update(sua).eq("id", id).select(COT_ND).single().then(lay);
  async function quanTriND(action, than) {
    let { data, error } = await mayChu().functions.invoke("quan-tri-nd", { body: { action, ...than } });
    if (error && error.context && typeof error.context.json === "function") {
      try {
        data = await error.context.json();
      } catch (e) {
      }
    }
    return { data: data || null, loi: data && data.loi || error && error.message || null };
  }
  var dsLoaiViec = async () => lay(await mayChu().from("loai_viec").select("*").order("thu_tu")) || [];
  var luuLoaiViec = (id, dong) => (id ? mayChu().from("loai_viec").update(dong).eq("id", id) : mayChu().from("loai_viec").insert({ ...dong, thu_tu: 200 })).select().single().then(lay);
  var xoaLoaiViec = (id) => mayChu().from("loai_viec").delete().eq("id", id).then(lay);

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};

  // src/tai_khoan/nghiep_vu.js
  var VAI = { nhan_vien: "Nhân viên", truong_khoa: "Trưởng khoa / ĐD trưởng", tchc: "Tổ chức Hành chính", bgd: "Ban Giám đốc" };
  var CO = [
    ["la_quan_tri", "Quản trị", "Phân quyền, xóa mọi mục, xem tình trạng hệ thống"],
    ["nhap_tc", "Nhập chi phí", "Nhập phiếu đề nghị thanh toán, quản lý vật tư"],
    ["duoc_xep_lich", "Xếp lịch trực", "Lập và công bố lịch trực"],
    ["duoc_nop_don", "Nộp đơn vật tư", "Gửi đơn vật tư thay khoa"],
    ["khong_truc", "Không xếp trực", "Nghỉ phép, thai sản, hợp đồng: không xếp vào lịch trực"]
  ];
  var SAO_LUU_HAN_MS = 36 * 36e5;
  var SDT_NGAN = 9;
  var SDT_DAI = 11;
  var khongDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();
  var laToanVien = (me) => me.vai_tro === "tchc" || me.vai_tro === "bgd";
  var quyenTK = (me = toi()) => ({
    quanTri: !!me.la_quan_tri,
    toanVien: laToanVien(me),
    quanLyVatTu: me.vai_tro === "tchc" || !!me.la_quan_tri || !!me.nhap_tc,
    loaiViec: laToanVien(me) || !!me.la_quan_tri
  });
  var chiaChuaBat = (ds) => ({ daDN: ds.filter((x) => x.da_dang_nhap), chuaDN: ds.filter((x) => !x.da_dang_nhap).length });
  function sucKhoe(sk, bayGio = Date.now()) {
    const s0 = sk.saoLuu, kd = sk.kiemThu || [], b0 = sk.baoCao;
    const dot = kd.length ? kd[0].dot : null, bai = kd.filter((x) => x.dot === dot), hong = bai.filter((x) => !x.dat);
    return [
      {
        ten: "Sao lưu",
        dat: !!(s0 && s0.ok && bayGio - new Date(s0.luc) < SAO_LUU_HAN_MS),
        luc: s0 ? s0.luc : null,
        chiTiet: s0 ? `${s0.so_bang} bảng, ${s0.so_dong} dòng, ${s0.so_tep} tệp` + (s0.ok ? "" : " · LỖI") : "chưa có lần nào"
      },
      {
        ten: "Kiểm thử đêm",
        dat: bai.length > 0 && hong.length === 0,
        luc: bai.length ? bai[0].luc : null,
        chiTiet: bai.length ? `${bai.length - hong.length}/${bai.length} đạt` : "chưa chạy",
        hong: hong.slice(0, 4).map((x) => x.ten)
      },
      {
        ten: "Báo cáo tuần gửi VP Công ty",
        dat: !!(b0 && b0.ok),
        luc: b0 ? b0.luc : null,
        chiTiet: b0 ? `tuần ${b0.tu.slice(8, 10)}/${b0.tu.slice(5, 7)} · ${b0.so_viec} việc` + (b0.ok ? "" : " · LỖI") : "chưa gửi lần nào"
      }
    ];
  }
  async function moTaiKhoan2(me = toi()) {
    const q = quyenTK(me), r = await moTaiKhoan(q);
    return {
      quyen: q,
      xemTC: r.xemTC,
      chuaBat: r.chuaBat ? chiaChuaBat(r.chuaBat) : null,
      sucKhoe: q.quanTri && r.sucKhoe ? sucKhoe(r.sucKhoe) : null
    };
  }
  var S = { ds: [], khoa: [] };
  var nguoi = () => S;
  var vaoDuoc = (me = toi()) => !!me.la_quan_tri;
  async function napNguoi() {
    const r = await dsNguoi();
    S.ds = r.nguoi;
    S.khoa = r.khoa;
    return S;
  }
  var tenKhoa = (id) => (S.khoa.find((k) => k.id === id) || {}).ten || "";
  var timNguoi = (id) => S.ds.find((x) => x.id === id) || null;
  function locNguoi(ds, { loc = "", locKhoa = "", chuaTK = false } = {}) {
    const q = khongDau(loc), so = loc.replace(/\D/g, "");
    return ds.filter((n) => (!locKhoa || n.khoa_phong_id === locKhoa) && (!chuaTK || !n.auth_id && n.hoat_dong) && (!q || khongDau(n.ho_ten).includes(q) || !!so && (n.so_dien_thoai || "").includes(so)));
  }
  var demQuanTri = (ds) => ds.filter((n) => n.la_quan_tri && n.hoat_dong).length;
  var demChuaTK = (ds) => ds.filter((n) => !n.auth_id && n.hoat_dong).length;
  function nhanQuyen(n) {
    const t = CO.filter(([k]) => n[k]).map(([k, ten]) => [k === "khong_truc" ? "Không trực" : ten, ""]);
    if (!n.hoat_dong) t.push(["Đã khoá", "red"]);
    if (!n.auth_id) t.push(["Chưa có tài khoản", "amb"]);
    return t;
  }
  async function luuNguoi(id, f) {
    const ht = String(f.ho_ten || "").trim().replace(/\s+/g, " ");
    if (ht.length < 2) throw new Error("Họ tên quá ngắn");
    const sua = { ho_ten: ht, vai_tro: f.vai_tro, khoa_phong_id: f.khoa_phong_id || null, chuc_vu: String(f.chuc_vu || "").trim() || null };
    CO.forEach(([k]) => {
      sua[k] = !!f[k];
    });
    let dong;
    try {
      dong = await suaNguoi(id, sua);
    } catch (e) {
      throw new Error(loiVN(e.message));
    }
    const i = S.ds.findIndex((x) => x.id === id);
    if (i >= 0 && dong) S.ds[i] = dong;
    return dong;
  }
  function kiemSoMoi(n, moi) {
    moi = String(moi || "").replace(/\D/g, "");
    if (moi === (n.so_dien_thoai || "")) return "Số không đổi";
    if (moi.length < SDT_NGAN || moi.length > SDT_DAI) return "Số điện thoại phải có 9-11 chữ số";
    return null;
  }
  async function quanTri(action, than, { napLai = true } = {}) {
    const { data, loi } = await quanTriND(action, than);
    if (data && data.ma === "trung_ten" && !than.van_tao) return { trungTen: true, loi: data.loi, id: data.id };
    if (loi || !data || !data.ok) throw new Error(loiVN(loi || "Không làm được, thử lại"));
    if (napLai) await napNguoi();
    return { ok: true, data };
  }
  var loiVN = (m) => {
    m = String(m || "");
    if (/quản trị đang hoạt động/i.test(m)) return "Phải còn ít nhất một quản trị. Chỉ định quản trị khác trước.";
    if (/row-level security|permission denied/i.test(m)) return "Chức năng dành cho quản trị";
    if (/duplicate key/i.test(m)) return "Số điện thoại này đã có tài khoản";
    return m || "Không làm được, thử lại";
  };
  var NUT_BUOC = ["ai", "doi_chieu"];
  var docBuoc = (chu) => String(chu || "").split("\n").map((d) => d.trim()).filter(Boolean).map((d) => {
    const p = d.split("|").map((y) => y.trim());
    return { ten: p[0], goi_y: p[1] || "", nut: NUT_BUOC.includes(p[2]) ? p[2] : null };
  }).filter((b) => b.ten);
  var buocThanhChu = (buoc) => (Array.isArray(buoc) ? buoc : []).map((b) => [b.ten, b.goi_y || "", b.nut || ""].join(" | ").replace(/( \| )+$/, "")).join("\n");
  var dsLoaiViec2 = () => dsLoaiViec();
  async function luuLoaiViec2(id, f) {
    const ten = String(f.ten || "").trim();
    if (!ten) throw new Error("Nhập tên loại việc");
    const dong = {
      nhom: String(f.nhom || "").trim() || "Khác",
      ten,
      thu_muc_goc: String(f.thu_muc_goc || "").trim() || null,
      goi_y: String(f.goi_y || "").trim() || null,
      hoat_dong: !!f.hoat_dong,
      buoc: docBuoc(f.buoc)
    };
    try {
      return await luuLoaiViec(id || null, dong);
    } catch (e) {
      throw new Error("Không lưu được: " + e.message);
    }
  }
  var xoaLoaiViec2 = (id) => xoaLoaiViec(id);

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var $$ = (s) => document.querySelectorAll(s);
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);
  var khung = () => document.querySelector("#nd");
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/tai_khoan/giao_dien.js
  var conMoi = (l) => l === app().luot();
  var ic = (i, chu = "") => `<i class="ic" data-i="${i}"></i>${chu ? " " + chu : ""}`;
  var gio = (t) => t ? new Date(t).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "chưa có";
  var TT_PUSH = { bat: "Đang bật", tat: "Chưa bật", chan: "Đang bị chặn", ios: "Cần thêm vào Màn hình chính", khong: "Thiết bị không hỗ trợ" };
  async function veTaiKhoan() {
    const l = app().luot(), me = app().me;
    khung().innerHTML = "Đang tải…";
    let r, st;
    try {
      [r, st] = await Promise.all([moTaiKhoan2(me), app().push.trangThai()]);
    } catch (e) {
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e) + nutChucNang(quyenTK(me), false);
      ganChucNang();
      return;
    }
    if (!conMoi(l) || !khung()) return;
    const q = r.quyen;
    khung().innerHTML = `<div class="luoi"><div class="card"><h3>${esc(me.ho_ten)}</h3><div class="mut">${esc(me.chuc_vu || "")}<br>${esc(me.so_dien_thoai)}</div></div>
  <div class="card" id="tbmay">${thePush(st)}</div>
  ${r.chuaBat ? `<div class="card" id="cpb">${theChuaBat(r.chuaBat)}</div>` : ""}
  ${r.sucKhoe ? `<div class="card" id="skht">${theSucKhoe(r.sucKhoe)}</div>` : ""}
  ${nutChucNang(q, r.xemTC)}</div>`;
    ganPush();
    ganChucNang();
  }
  var thePush = (st) => `<h3>Thông báo trên thiết bị này</h3><div class="mut">${TT_PUSH[st]}</div>${st === "tat" ? `<button class="full" id="bp">${ic("chuong", "Bật thông báo")}</button>` : st === "bat" ? `<button class="sec full" id="tp">${ic("tat-chuong", "Tắt thông báo trên thiết bị này")}</button>` : ""}`;
  function ganPush() {
    const veLai = async () => {
      const o = $("#tbmay");
      if (o) {
        o.innerHTML = thePush(await app().push.trangThai());
        ganPush();
      }
    };
    if ($("#bp")) $("#bp").onclick = async () => {
      try {
        await app().push.bat();
        toast("Đã bật thông báo");
        veLai();
      } catch (e) {
        toast(e.message || "Không bật được");
      }
    };
    if ($("#tp")) $("#tp").onclick = async () => {
      await app().push.tat();
      toast("Đã tắt");
      veLai();
    };
  }
  var theChuaBat = ({ daDN, chuaDN }) => '<h3>Người chưa bật thông báo</h3><div class="mut">' + (daDN.length ? "<b>Đã đăng nhập nhưng chưa bật (" + daDN.length + "):</b><br>" + daDN.map((x) => esc(x.ho_ten) + (x.khoa ? " · " + esc(x.khoa) : "")).join("<br>") + "<br><br>" : "") + "<b>Chưa đăng nhập lần nào:</b> " + chuaDN + " người</div>";
  var theSucKhoe = (muc) => "<h3>Tình trạng hệ thống</h3>" + muc.map((m) => `<div class="row" style="justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--vien)">
    <span>${ic(m.dat ? "xong" : "canh-bao")}  ${esc(m.ten)}</span><span class="mut" style="text-align:right">${esc((m.luc ? gio(m.luc) + " · " : "") + m.chiTiet)}</span></div>` + (m.hong && m.hong.length ? `<div class="mut" style="padding:4px 0 8px">Lỗi: ${m.hong.map(esc).join("; ")}</div>` : "")).join("");
  var nutChucNang = (q, xemTC) => `<div class="card tkn"><h3 class="chimay">Chức năng</h3>${xemTC ? `<button class="full" id="kh">${ic("bieu-do", "Kế hoạch – sử dụng chi phí")}</button>` : ""}
  ${q.quanLyVatTu ? `<button class="sec full" id="vppq">${ic("thu-muc", "Quản lý kỳ vật tư")}</button><button class="sec full" id="vppg">${ic("bang", "Danh mục và giá vật tư")}</button>` : ""}
  ${q.loaiViec ? `<button class="sec full" id="lvds">${ic("thu-muc", "Danh mục loại việc")}</button>` : ""}
  ${q.quanTri ? `<button class="sec full" id="ndql">${ic("nguoi", "Người dùng và phân quyền")}</button>` : ""}
  <button class="sec full" id="ra">${ic("ra", "Đăng xuất")}</button></div>`;
  function ganChucNang() {
    if ($("#kh")) $("#kh").onclick = () => app().moTep(["kh.js"], () => window.KH.ve());
    if ($("#vppq")) $("#vppq").onclick = () => app().moMan(() => app().moTep(["vpp.js"], () => window.VPP.qt()));
    if ($("#vppg")) $("#vppg").onclick = () => app().moMan(() => app().moTep(["vpp.js"], () => window.VPP.gia()));
    if ($("#lvds")) $("#lvds").onclick = veLoaiViec;
    if ($("#ndql")) $("#ndql").onclick = veNguoiDung;
    if ($("#ra")) $("#ra").onclick = () => app().dangXuat();
  }
  var L = { loc: "", locKhoa: "", chuaTK: false, dangMo: null };
  async function veNguoiDung() {
    if (!vaoDuoc(app().me)) return toast("Chức năng dành cho quản trị");
    khung().innerHTML = '<p class="mut">Đang tải danh sách…</p>';
    Object.assign(L, { loc: "", locKhoa: "", chuaTK: false, dangMo: null });
    try {
      await napNguoi();
    } catch (e) {
      return khung().innerHTML = baoLoi(e);
    }
    veDS();
  }
  function veDS() {
    const { ds, khoa } = nguoi(), l = locNguoi(ds, L), qt = demQuanTri(ds), ctk = demChuaTK(ds);
    const nhan = (n) => nhanQuyen(n).map(([t, k]) => `<span class="tag${k ? " " + k : ""}">${esc(t)}</span>`).join(" ");
    khung().innerHTML = `<div class="card">
    <h3>Người dùng và phân quyền</h3>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
      <input id="ndtim" placeholder="Tìm theo tên hoặc số điện thoại" value="${esc(L.loc)}" style="flex:1;min-width:180px">
      <select id="ndkhoa" aria-label="Lọc theo khoa" style="width:auto">
        <option value="">Tất cả khoa</option>
        ${khoa.map((k) => `<option value="${k.id}" ${k.id === L.locKhoa ? "selected" : ""}>${esc(k.ten)}</option>`).join("")}
      </select>
    </div>
    ${ctk || L.chuaTK ? `<label class="oq" style="margin-top:8px"><input type="checkbox" id="ndctk" ${L.chuaTK ? "checked" : ""}><span><b>Chỉ người chưa có tài khoản (${ctk})</b><em>Bấm vào từng người, chọn "Tạo tài khoản đăng nhập"</em></span></label>` : ""}
    <div class="muc"><b>${l.length} người</b><span class="mut">${qt} quản trị đang hoạt động</span></div>
    <div class="ds">${l.length ? l.map((n) => `<div class="vr${n.hoat_dong ? "" : " da_dong"}" data-nd="${n.id}"><i></i>
      <div class="n"><h3>${esc(n.ho_ten)}</h3>
        <div class="mut">${esc(VAI[n.vai_tro] || n.vai_tro)}${n.khoa_phong_id ? " · " + esc(tenKhoa(n.khoa_phong_id)) : ""}</div>
        ${nhan(n) ? `<div class="row" style="gap:4px;margin-top:5px">${nhan(n)}</div>` : ""}</div>
      <div class="p"><span>${esc(n.so_dien_thoai || "")}</span></div></div>`).join("") : '<div class="ds-trong">Không tìm thấy.</div>'}</div>
    <button class="full" id="ndthem" style="margin-top:14px">Thêm người</button>
  </div>
  <div id="ndkhung"></div>`;
    $("#ndtim").oninput = (e) => {
      L.loc = e.target.value;
      const vt = e.target.selectionStart;
      veDS();
      const o = $("#ndtim");
      o.focus();
      o.setSelectionRange(vt, vt);
    };
    $("#ndkhoa").onchange = (e) => {
      L.locKhoa = e.target.value;
      veDS();
    };
    if ($("#ndctk")) $("#ndctk").onchange = (e) => {
      L.chuaTK = e.target.checked;
      veDS();
    };
    $("#ndthem").onclick = formThem;
    $$("[data-nd]").forEach((el) => el.onclick = () => moNguoi(el.dataset.nd));
    if (L.dangMo) moNguoi(L.dangMo, true);
  }
  var chonKhoa = (id, chon) => `<select id="${id}"><option value="">Chưa gắn</option>${nguoi().khoa.map((k) => `<option value="${k.id}" ${k.id === chon ? "selected" : ""}>${esc(k.ten)}</option>`).join("")}</select>`;
  var chonVai = (id, chon) => `<select id="${id}">${Object.entries(VAI).map(([k, t]) => `<option value="${k}" ${k === chon ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  function moNguoi(id, giuChoCu) {
    const n = timNguoi(id);
    if (!n) return;
    L.dangMo = id;
    const minh = n.id === app().me.id;
    $("#ndkhung").innerHTML = `<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>${esc(n.ho_ten)}</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <div class="mut">${esc(n.so_dien_thoai || "chưa có số")}${n.chuc_vu ? " · " + esc(n.chuc_vu) : ""}</div>
    <label for="ndht">Họ tên</label>
    <input id="ndht" value="${esc(n.ho_ten || "")}" autocomplete="off">
    <label for="ndvai">Vai trò</label>
    ${chonVai("ndvai", n.vai_tro)}
    <label for="ndkp">Khoa / phòng</label>
    ${chonKhoa("ndkp", n.khoa_phong_id)}
    <label for="ndcv">Chức vụ</label>
    <input id="ndcv" value="${esc(n.chuc_vu || "")}" placeholder="vd Điều dưỡng trưởng">
    <div class="muc"><b>Quyền riêng</b></div>
    ${CO.map(([k, t, g]) => `<label class="oq"><input type="checkbox" id="nd_${k}" ${n[k] ? "checked" : ""}>
      <span><b>${t}</b><em>${g}</em></span></label>`).join("")}
    <button class="full" id="ndluu">Lưu</button>
    <div class="muc"><b>Tài khoản đăng nhập</b></div>
    <label for="ndsdt">Số điện thoại (tên đăng nhập)</label>
    <div class="row">
      <input id="ndsdt" type="tel" inputmode="numeric" autocomplete="off" value="${esc(n.so_dien_thoai || "")}">
      <button class="sec" id="ndlusdt">Đổi số</button>
    </div>
    ${n.auth_id ? '<button class="sec full" id="ndmk">Đặt lại mật khẩu</button>' : `<button class="full" id="ndtk">Tạo tài khoản đăng nhập</button><p class="mut">${n.so_dien_thoai ? "Đăng nhập bằng số " + esc(n.so_dien_thoai) + ". Mật khẩu tạm hiện một lần." : "Nhập số điện thoại ở trên và bấm Đổi số trước."}</p>`}
    ${minh ? '<p class="mut">Không khoá được tài khoản của chính mình.</p>' : `<button class="sec full" id="ndkhoa2">${n.hoat_dong ? "Khoá tài khoản" : "Mở lại tài khoản"}</button>`}
    <div id="ndbao"></div>
  </div>`;
    if (!giuChoCu) $("#ndct").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ndxong").onclick = () => {
      L.dangMo = null;
      $("#ndkhung").innerHTML = "";
    };
    $("#ndluu").onclick = async () => {
      const b = $("#ndluu");
      app().ban(b, true);
      const f = { ho_ten: $("#ndht").value, vai_tro: $("#ndvai").value, khoa_phong_id: $("#ndkp").value, chuc_vu: $("#ndcv").value };
      CO.forEach(([k]) => {
        f[k] = $("#nd_" + k).checked;
      });
      try {
        await luuNguoi(n.id, f);
      } catch (e) {
        app().ban(b, false);
        return toast(e.message);
      }
      toast("Đã lưu");
      veDS();
    };
    $("#ndlusdt").onclick = () => {
      const moi = ($("#ndsdt").value || "").replace(/\D/g, ""), sai = kiemSoMoi(n, moi);
      if (sai) return toast(sai);
      if (!confirm(n.ho_ten + " sẽ đăng nhập bằng số " + moi + " kể từ bây giờ. Đổi?")) return;
      goi("doi_sdt", { nguoi_id: n.id, so_dien_thoai: moi }, (r) => {
        toast(r.co_tk ? "Đã đổi số và tên đăng nhập" : "Đã đổi số (người này chưa có tài khoản)");
        veDS();
      });
    };
    if ($("#ndmk")) $("#ndmk").onclick = () => goi("mat_khau", { nguoi_id: n.id }, (r) => khoeMatKhau(n.ho_ten, r.mat_khau), false);
    if ($("#ndtk")) $("#ndtk").onclick = () => goi("tao_tk", { nguoi_id: n.id }, (r) => {
      veDS();
      khoeMatKhau(n.ho_ten, r.mat_khau);
    });
    if ($("#ndkhoa2")) $("#ndkhoa2").onclick = () => {
      const dong = n.hoat_dong;
      if (dong && !confirm("Khoá tài khoản " + n.ho_ten + "? Người này sẽ không đăng nhập được nữa.")) return;
      goi("khoa", { nguoi_id: n.id, khoa: dong }, () => {
        toast(dong ? "Đã khoá" : "Đã mở lại");
        veDS();
      });
    };
  }
  function formThem() {
    L.dangMo = null;
    $("#ndkhung").innerHTML = `<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Thêm người</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="ndthoten">Họ tên</label>
    <input id="ndthoten" placeholder="vd Nguyễn Văn An" autocomplete="off">
    <label for="ndtsdt">Số điện thoại</label>
    <input id="ndtsdt" inputmode="numeric" placeholder="vd 0909123456" autocomplete="off">
    <label for="ndtvai">Vai trò</label>
    ${chonVai("ndtvai", "nhan_vien")}
    <label for="ndtkp">Khoa / phòng</label>
    ${chonKhoa("ndtkp", null)}
    <label for="ndtcv">Chức vụ</label>
    <input id="ndtcv" placeholder="để trống cũng được">
    <button class="full" id="ndtluu">Tạo tài khoản</button>
    <p class="mut">Mật khẩu tạm chỉ hiện một lần. Người dùng đổi mật khẩu khi đăng nhập.</p>
    <div id="ndbao"></div>
  </div>`;
    $("#ndct").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ndxong").onclick = () => {
      $("#ndkhung").innerHTML = "";
    };
    $("#ndtluu").onclick = () => {
      const ten = $("#ndthoten").value.trim();
      goi(
        "them",
        {
          ho_ten: ten,
          so_dien_thoai: $("#ndtsdt").value.trim(),
          vai_tro: $("#ndtvai").value,
          khoa_phong_id: $("#ndtkp").value || null,
          chuc_vu: $("#ndtcv").value.trim() || null
        },
        (r) => {
          veDS();
          khoeMatKhau(ten, r.mat_khau);
        }
      );
    };
  }
  async function goi(action, than, xong, napLai = true) {
    const nut = $("#ndtluu") || $("#ndtk") || $("#ndmk");
    if (nut) app().ban(nut, true);
    let r;
    try {
      r = await quanTri(action, than, { napLai });
    } catch (e) {
      if (nut && nut.isConnected) app().ban(nut, false);
      return toast(e.message);
    }
    if (nut && nut.isConnected) app().ban(nut, false);
    if (r.trungTen) {
      if (confirm(r.loi + "\n\nBấm OK nếu đây là người KHÁC trùng tên và vẫn muốn tạo mới.")) return goi(action, { ...than, van_tao: true }, xong, napLai);
      Object.assign(L, { dangMo: r.id, loc: "", locKhoa: "", chuaTK: false });
      return veDS();
    }
    xong(r.data);
  }
  function khoeMatKhau(ten, mk) {
    const el = $("#ndbao");
    if (!el) return;
    el.innerHTML = `<div class="luu-mk"><b>Mật khẩu tạm của ${esc(ten)}</b>
    <div class="mk">${esc(mk)}</div>
    <button class="sec" id="ndchep">Sao chép</button>
    <p>Cung cấp mật khẩu cho người dùng. Sau khi đóng sẽ không xem lại được.</p></div>`;
    $("#ndchep").onclick = async () => {
      try {
        await navigator.clipboard.writeText(mk);
        toast("Đã sao chép");
      } catch (e) {
        const r = document.createRange();
        r.selectNode(el.querySelector(".mk"));
        const s = getSelection();
        s.removeAllRanges();
        s.addRange(r);
        toast("Đã chọn. Bấm giữ để sao chép");
      }
    };
  }
  async function veLoaiViec() {
    const so = document.createElement("div");
    so.className = "vw";
    so.innerHTML = `<div class="vwh"><b>${ic("thu-muc", "Danh mục loại việc")}</b><span><button class="sec" id="lvx">Đóng</button></span></div><div class="vwb" id="lvb" style="overflow:auto;padding:14px"></div>`;
    document.body.appendChild(so);
    $("#lvx").onclick = () => so.remove();
    const k = $("#lvb");
    let ds;
    try {
      ds = await dsLoaiViec2();
    } catch (e) {
      k.innerHTML = '<p style="color:#b91c1c">' + esc(e.message) + "</p>";
      return;
    }
    const o = (x) => `<div class="card" data-id="${x.id || ""}"><label class="mut">Nhóm</label><input class="lv_n" value="${esc(x.nhom || "")}"><label class="mut">Tên loại việc</label><input class="lv_t" value="${esc(x.ten || "")}">
   <label class="mut">Thư mục Drive tham khảo (dán link, chỉ đọc)</label><input class="lv_f" value="${esc(x.thu_muc_goc || "")}">
   <label class="mut">Từ khóa giúp AI nhận ra</label><input class="lv_g" value="${esc(x.goi_y || "")}">
   <label class="mut">Các bước thực hiện: mỗi dòng một bước, theo dạng <b>Tên bước | gợi ý cho người làm | nút</b> (nút để trống, hoặc ghi <b>ai</b> / <b>doi_chieu</b>). Để trống nếu không chia bước.</label>
   <textarea class="lv_b" rows="6" placeholder="Lấy mẫu kỳ trước | Mở thư mục Drive, chọn báo cáo kỳ gần nhất | ai">${esc(buocThanhChu(x.buoc))}</textarea>
   <label><input type="checkbox" class="lv_h" ${x.hoat_dong === false ? "" : "checked"}> Đang dùng</label>
   <div style="margin-top:6px"><button class="lv_s">${ic("luu", "Lưu")}</button> ${x.id ? '<button class="sec dng lv_d">Xóa</button>' : ""}</div></div>`;
    k.innerHTML = `<p class="mut">Mỗi loại việc gắn một thư mục Drive để AI lấy mẫu và hồ sơ căn cứ (chỉ đọc) và một bộ bước thực hiện. Việc giao theo loại nào thực hiện theo các bước của loại đó.</p><button class="full" id="lvm">${ic("them", "Thêm loại việc")}</button><div id="lvl">${ds.map(o).join("")}</div>`;
    const gan = (c) => {
      const v = (s) => c.querySelector(s).value;
      c.querySelector(".lv_s").onclick = async () => {
        try {
          const d2 = await luuLoaiViec2(c.dataset.id, {
            nhom: v(".lv_n"),
            ten: v(".lv_t"),
            thu_muc_goc: v(".lv_f"),
            goi_y: v(".lv_g"),
            buoc: v(".lv_b"),
            hoat_dong: c.querySelector(".lv_h").checked
          });
          c.dataset.id = d2.id;
          toast("Đã lưu");
        } catch (e) {
          toast(e.message);
        }
      };
      const d = c.querySelector(".lv_d");
      if (d) d.onclick = async () => {
        if (!confirm("Xóa loại việc này? Các việc đã gắn sẽ bỏ gắn loại.")) return;
        try {
          await xoaLoaiViec2(c.dataset.id);
          c.remove();
        } catch (e) {
          toast(e.message);
        }
      };
    };
    k.querySelectorAll("#lvl .card").forEach(gan);
    $("#lvm").onclick = () => {
      const t = document.createElement("div");
      t.innerHTML = o({});
      const c = t.firstElementChild;
      $("#lvl").prepend(c);
      gan(c);
    };
  }
  window.ND = { ve: veNguoiDung, taiKhoan: veTaiKhoan, loaiViec: veLoaiViec };
})();

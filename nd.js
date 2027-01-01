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
    const d = lay(await mayChu().rpc("nguoi_dung_ds")) || {};
    return {
      nguoi: d.nguoi || [],
      chucDanh: d.chuc_danh || [],
      quyen: d.quyen || [],
      phanHe: d.phan_he || [],
      khoa: d.khoa || [],
      ngheNghiep: d.nghe_nghiep || []
    };
  }
  async function luuNguoi(id, f) {
    const than = {
      p_id: id,
      p_ho_ten: f.ho_ten,
      p_khoa: f.khoa_phong_id,
      p_chuc_vu: f.chuc_vu,
      p_chuc_danh: f.chuc_danh_ma,
      p_khong_truc: f.khong_truc,
      p_quyen: f.quyen
    };
    if (f.nghe_nghiep_ma === null || f.nghe_nghiep_ma === void 0) return lay(await mayChu().rpc("luu_nguoi_dung", than));
    const r = await mayChu().rpc("luu_nguoi_dung", { ...than, p_nghe_nghiep: f.nghe_nghiep_ma });
    if (r.error && thieuHam(r.error)) return lay(await mayChu().rpc("luu_nguoi_dung", than));
    return lay(r);
  }
  var luuNgheNghiep = (d) => mayChu().rpc("luu_nghe_nghiep", {
    p_ma: d.ma,
    p_ten: d.ten,
    p_mo_ta: d.mo_ta,
    p_hoat_dong: d.hoat_dong,
    p_thu_tu: d.thu_tu ?? null
  }).then(lay);
  var luuChucDanh = (ma, nhanTB, quyen) => mayChu().rpc("luu_chuc_danh", { p_ma: ma, p_nhan_tb: nhanTB, p_quyen: quyen }).then(lay);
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
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);

  // src/tai_khoan/nghiep_vu.js
  var TEN_NGAN = {
    quan_tri: "Quản trị",
    toan_vien: "Điều hành toàn viện",
    quan_ly_khoa: "Điều hành khoa/phòng",
    xep_lich_truc: "Xếp lịch trực",
    quan_ly_vat_tu: "Quản lý vật tư",
    ky_phieu_vat_tu: "Ký phiếu vật tư",
    lap_don_vat_tu: "Lập đơn vật tư",
    nhap_tai_chinh: "Nhập tài chính",
    xem_tai_chinh: "Xem tài chính",
    gan_icd: "Gán mã ICD",
    duyet_thong_bao: "Duyệt thông báo"
  };
  var PHAN_HE_GOC = "qlhc";
  var PHAN_HE_GOC_TEN = "Quản lý hành chính";
  var SAO_LUU_HAN_MS = 36 * 36e5;
  var SDT = /^0\d{9}$/;
  var khongDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();
  var quyenTK = (me = toi()) => {
    const q = (m) => coQuyen(m, me);
    return {
      quanTri: q("quan_tri"),
      toanVien: q("toan_vien"),
      quanLyVatTu: q("quan_ly_vat_tu"),
      loaiViec: q("toan_vien") || q("quan_tri"),
      soanVanBan: q("soan_van_ban"),
      chamCong: ["cham_cong", "xac_nhan_cong", "cham_cong_toan_vien", "ngay_le_cong"].some(q),
      vanBanDen: ["trinh_van_ban", "phe_van_ban", "xem_van_ban_den", "xem_lich_cong_ty"].some(q)
    };
  };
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
  var S = { ds: [], khoa: [], chucDanh: [], quyen: [], phanHe: [], ngheNghiep: [] };
  var nguoi = () => S;
  var vaoDuoc = (me = toi()) => coQuyen("quan_tri", me);
  var datDS = (r) => {
    S.ds = r.nguoi || [];
    S.khoa = r.khoa || [];
    S.chucDanh = r.chuc_danh || r.chucDanh || [];
    S.quyen = r.quyen || [];
    S.phanHe = r.phan_he || r.phanHe || [];
    S.ngheNghiep = r.nghe_nghiep || r.ngheNghiep || [];
    return S;
  };
  async function napNguoi() {
    return datDS(await dsNguoi());
  }
  var tenKhoa = (id) => (S.khoa.find((k) => k.id === id) || {}).ten || "";
  var timChucDanh = (ma) => S.chucDanh.find((c) => c.ma === ma) || null;
  var tenChucDanh = (ma) => (timChucDanh(ma) || {}).ten || "Nhân viên";
  var macDinh = (ma) => (timChucDanh(ma) || {}).quyen || [];
  var demTheoChucDanh = (ds, ma) => ds.filter((n) => n.chuc_danh_ma === ma && n.hoat_dong).length;
  function doiChucDanh(tick, cuMacDinh, moiMacDinh) {
    const s = new Set(tick || []);
    (cuMacDinh || []).forEach((q) => {
      if (!(moiMacDinh || []).includes(q)) s.delete(q);
    });
    (moiMacDinh || []).forEach((q) => s.add(q));
    return [...s];
  }
  var nguonQuyen = (ma, chucDanh, coTick) => macDinh(chucDanh).includes(ma) ? coTick ? "theo chức danh" : "đã thu lại so với chức danh" : coTick ? "cấp riêng" : "";
  var timNguoi = (id) => S.ds.find((x) => x.id === id) || null;
  var phanHeCua = (ma, dsQuyen = S.quyen) => (dsQuyen.find((q) => q.ma === ma) || {}).phan_he_ma || PHAN_HE_GOC;
  var tenPhanHe = (ma, dsPhanHe = S.phanHe) => (dsPhanHe.find((p) => p.ma === ma) || {}).ten || (ma === PHAN_HE_GOC ? PHAN_HE_GOC_TEN : ma);
  function nhomQuyen(dsQuyen = S.quyen, dsPhanHe = S.phanHe) {
    const thuTu = [PHAN_HE_GOC, ...dsPhanHe.map((p) => p.ma).filter((m) => m !== PHAN_HE_GOC)];
    return thuTu.map((ma) => ({
      ma,
      ten: tenPhanHe(ma, dsPhanHe),
      laGoc: ma === PHAN_HE_GOC,
      quyen: dsQuyen.filter((q) => (q.phan_he_ma || PHAN_HE_GOC) === ma)
    })).filter((n) => n.quyen.length);
  }
  var quyenChucDanh = (dsQuyen = S.quyen) => dsQuyen.filter((q) => (q.phan_he_ma || PHAN_HE_GOC) === PHAN_HE_GOC);
  var phanHeNgoai = (dsPhanHe = S.phanHe) => dsPhanHe.filter((p) => p.ma !== PHAN_HE_GOC);
  var laLamPhanHe = (n, ma, dsQuyen = S.quyen) => !!n.hoat_dong && (n.quyen || []).some((q) => phanHeCua(q, dsQuyen) === ma);
  var demLamPhanHe = (ds, ma, dsQuyen = S.quyen) => ds.filter((n) => laLamPhanHe(n, ma, dsQuyen)).length;
  var nhacChuaTK = (n, tick, dsQuyen = S.quyen) => !n.auth_id && (tick || []).some((q) => phanHeCua(q, dsQuyen) !== PHAN_HE_GOC) ? "Người này chưa có tài khoản nên chưa đăng nhập được phần mềm " + tenPhanHe(phanHeCua((tick || []).find((q) => phanHeCua(q, dsQuyen) !== PHAN_HE_GOC), dsQuyen)) + "." : "";
  var ngayVN = (t) => {
    const d = new Date(t);
    return isNaN(d) ? "" : d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
  };
  function lichSuVai(n, maPhanHe, dsQuyen = S.quyen) {
    return (n.lich_su_vai || []).filter((x) => phanHeCua(x.ma, dsQuyen) === maPhanHe).map((x) => ((dsQuyen.find((q) => q.ma === x.ma) || {}).ten || x.ma) + ": " + ngayVN(x.cap_luc) + " – " + ngayVN(x.ket_thuc_luc));
  }
  function locNguoi(ds, { loc = "", locKhoa = "", chuaTK = false, phanHe = "", chuaNghe = false } = {}) {
    const q = khongDau(loc), so = loc.replace(/\D/g, "");
    return ds.filter((n) => (!locKhoa || n.khoa_phong_id === locKhoa) && (!chuaTK || !n.auth_id && n.hoat_dong) && (!phanHe || laLamPhanHe(n, phanHe)) && (!chuaNghe || laChuaNghe(n)) && (!q || khongDau(n.ho_ten).includes(q) || !!so && (n.so_dien_thoai || "").includes(so)));
  }
  var demQuanTri = (ds) => ds.filter((n) => (n.quyen || []).includes("quan_tri") && n.hoat_dong).length;
  var demChuaTK = (ds) => ds.filter((n) => !n.auth_id && n.hoat_dong).length;
  function nhanQuyen(n) {
    const t = (n.quyen || []).filter((q) => TEN_NGAN[q]).map((q) => [TEN_NGAN[q], ""]);
    phanHeNgoai().filter((p) => laLamPhanHe({ ...n, hoat_dong: true }, p.ma)).forEach((p) => t.push([p.ten, ""]));
    if (n.khong_truc) t.push(["Không trực", ""]);
    if (!n.hoat_dong) t.push(["Đã khoá", "red"]);
    if (!n.auth_id) t.push(["Chưa có tài khoản", "amb"]);
    return t;
  }
  function thanLuu(f) {
    const hop = new Set(S.quyen.length ? S.quyen.map((q) => q.ma) : Object.keys(TEN_NGAN));
    return {
      ho_ten: f.ho_ten,
      khoa_phong_id: f.khoa_phong_id || null,
      chuc_vu: String(f.chuc_vu || "").trim() || null,
      chuc_danh_ma: f.chuc_danh_ma,
      khong_truc: !!f.khong_truc,
      nghe_nghiep_ma: f.nghe_nghiep_ma === void 0 || f.nghe_nghiep_ma === null ? null : String(f.nghe_nghiep_ma).trim(),
      quyen: [...new Set(f.quyen || [])].filter((m) => hop.has(m)).map((m) => ({ ma: m, khoa_them: (f.khoa_them || {})[m] || null }))
    };
  }
  function formDatQuyen(n, ma, co) {
    const q = (n.quyen || []).filter((x) => x !== ma).concat(co ? [ma] : []);
    return {
      ho_ten: n.ho_ten,
      khoa_phong_id: n.khoa_phong_id,
      chuc_vu: n.chuc_vu,
      chuc_danh_ma: n.chuc_danh_ma,
      nghe_nghiep_ma: null,
      khong_truc: !!n.khong_truc,
      quyen: q,
      khoa_them: Object.fromEntries((n.quyen_them || []).filter((x) => q.includes(x.ma) && x.khoa_phong_id).map((x) => [x.ma, x.khoa_phong_id]))
    };
  }
  async function luuChucDanh2(ma, nhanTB, quyen) {
    let r;
    try {
      r = await luuChucDanh(ma, !!nhanTB, [...new Set(quyen || [])]);
    } catch (e) {
      throw new Error(loiVN(e.message));
    }
    if (r && r.nguoi) datDS(r);
    else await napNguoi();
    return S;
  }
  async function luuNguoi2(id, f) {
    const ht = String(f.ho_ten || "").trim().replace(/\s+/g, " ");
    if (ht.length < 2) throw new Error("Họ tên quá ngắn");
    if (!f.chuc_danh_ma) throw new Error("Chọn chức danh");
    const dong0 = thanLuu({ ...f, ho_ten: ht });
    let dong;
    try {
      dong = await luuNguoi(id, dong0);
    } catch (e) {
      throw new Error(loiVN(e.message));
    }
    const i = S.ds.findIndex((x) => x.id === id);
    if (i >= 0 && dong) S.ds[i] = dong;
    return dong;
  }
  var coNgheNghiep = () => S.ngheNghiep.length > 0;
  var timNghe = (ma) => S.ngheNghiep.find((d) => d.ma === ma) || null;
  var tenNghe = (ma) => (timNghe(ma) || {}).ten || "";
  var ngheChon = (maDangCo) => S.ngheNghiep.filter((d) => d.hoat_dong !== false || d.ma === maDangCo);
  var laChuaNghe = (n) => !!n.hoat_dong && !n.nghe_nghiep_ma;
  var demChuaNghe = (ds) => ds.filter(laChuaNghe).length;
  var demTheoNghe = (ds, ma) => ds.filter((n) => n.nghe_nghiep_ma === ma && n.hoat_dong).length;
  function taoMaNghe(ten, dsMa = S.ngheNghiep.map((d) => d.ma)) {
    let goc = khongDau(ten).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 36).replace(/_+$/, "");
    if (!/^[a-z]/.test(goc)) goc = ("nghe_" + goc).replace(/_+$/, "");
    if (goc.length < 2) goc = "nghe";
    let ma = goc, i = 2;
    while (dsMa.includes(ma)) ma = goc + "_" + i++;
    return ma;
  }
  async function luuNghe(f) {
    const ten = String(f.ten || "").trim().replace(/\s+/g, " ");
    if (ten.length < 2) throw new Error("Nhập tên nghề nghiệp");
    const ma = f.ma || taoMaNghe(ten);
    if (S.ngheNghiep.some((d) => d.ma !== ma && khongDau(d.ten) === khongDau(ten))) throw new Error("Đã có nghề nghiệp tên " + ten);
    let ds;
    try {
      ds = await luuNgheNghiep({ ma, ten, mo_ta: String(f.mo_ta || "").trim() || null, hoat_dong: f.hoat_dong !== false });
    } catch (e) {
      throw new Error(loiVN(e.message));
    }
    if (Array.isArray(ds)) S.ngheNghiep = ds;
    return { ma, ds: S.ngheNghiep };
  }
  function kiemSoMoi(n, moi) {
    moi = String(moi || "").replace(/\D/g, "");
    if (moi === (n.so_dien_thoai || "")) return "Số không đổi";
    if (!SDT.test(moi)) return "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0";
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
    if (/duplicate key/i.test(m)) return /ma_nv/i.test(m) ? "Mã nhân viên này đã có" : "Số điện thoại này đã có tài khoản";
    if (/so_dien_thoai_check/i.test(m)) return "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0";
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
  var $$ = (s) => [...document.querySelectorAll(s)];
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
  ${q.soanVanBan ? `<button class="sec full" id="vbds">${ic("tai-lieu", "Soạn văn bản")}</button>` : ""}
  ${q.vanBanDen ? `<button class="sec full" id="vdds">${ic("nhan", "Văn bản đến")}</button>` : ""}
  ${q.chamCong ? `<button class="sec full" id="ccds">${ic("bang", "Chấm công")}</button>` : ""}
  ${q.loaiViec ? `<button class="sec full" id="lvds">${ic("thu-muc", "Danh mục loại việc")}</button>` : ""}
  ${q.quanTri ? `<button class="sec full chi-dien-thoai" id="ndql">${ic("nguoi", "Người dùng và phân quyền")}</button>` : ""}
  <button class="sec full" id="ra">${ic("ra", "Đăng xuất")}</button></div>`;
  function ganChucNang() {
    if ($("#kh")) $("#kh").onclick = () => app().moTep(["kh.js"], () => window.KH.ve());
    if ($("#vppq")) $("#vppq").onclick = () => app().moMan(() => app().moTep(["vpp.js"], () => window.VPP.qt()));
    if ($("#vppg")) $("#vppg").onclick = () => app().moMan(() => app().moTep(["vpp.js"], () => window.VPP.gia()));
    if ($("#vbds")) $("#vbds").onclick = () => app().veTab("vb");
    if ($("#vdds")) $("#vdds").onclick = () => app().veTab("vd");
    if ($("#ccds")) $("#ccds").onclick = () => app().veTab("cc");
    if ($("#lvds")) $("#lvds").onclick = veLoaiViec;
    if ($("#ndql")) $("#ndql").onclick = veNguoiDung;
    if ($("#ra")) $("#ra").onclick = () => app().dangXuat();
  }
  var L = { loc: "", locKhoa: "", chuaTK: false, phanHe: "", chuaNghe: false, dangMo: null };
  async function veNguoiDung() {
    if (!vaoDuoc(app().me)) return toast("Chức năng dành cho quản trị");
    H = H0;
    khung().innerHTML = '<p class="mut">Đang tải danh sách…</p>';
    Object.assign(L, { loc: "", locKhoa: "", chuaTK: false, phanHe: "", chuaNghe: false, dangMo: null });
    try {
      await napNguoi();
    } catch (e) {
      return khung().innerHTML = baoLoi(e);
    }
    veDS();
  }
  function veDS() {
    const { ds, khoa } = nguoi(), l = locNguoi(ds, L), qt = demQuanTri(ds), ctk = demChuaTK(ds);
    const coNghe = coNgheNghiep(), cnn = coNghe ? demChuaNghe(ds) : 0;
    const nhan = (n) => nhanQuyen(n).map(([t, k]) => `<span class="tag${k ? " " + k : ""}">${esc(t)}</span>`).join(" ");
    khung().innerHTML = `<div class="card">
    <h3>Người dùng và phân quyền</h3>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
      <input id="ndtim" placeholder="Tìm theo tên hoặc số điện thoại" value="${esc(L.loc)}" style="flex:1;min-width:180px">
      <select id="ndkhoa" aria-label="Lọc theo khoa" style="width:auto">
        <option value="">Tất cả khoa</option>
        ${khoa.map((k) => `<option value="${k.id}" ${k.id === L.locKhoa ? "selected" : ""}>${esc(k.ten)}</option>`).join("")}
      </select>
      ${phanHeNgoai().length ? `<select id="ndph" aria-label="Lọc theo phân hệ" style="width:auto">
        <option value="">Mọi phân hệ</option>
        ${phanHeNgoai().map((p) => `<option value="${p.ma}" ${p.ma === L.phanHe ? "selected" : ""}>Đang làm ${esc(p.ten)} (${demLamPhanHe(ds, p.ma)})</option>`).join("")}
      </select>` : ""}
    </div>
    ${ctk || L.chuaTK ? `<label class="oq" style="margin-top:8px"><input type="checkbox" id="ndctk" ${L.chuaTK ? "checked" : ""}><span><b>Chỉ người chưa có tài khoản (${ctk})</b><em>Bấm vào từng người, chọn "Tạo tài khoản đăng nhập"</em></span></label>` : ""}
    ${coNghe && (cnn || L.chuaNghe) ? `<label class="oq" style="margin-top:8px"><input type="checkbox" id="ndcnn" ${L.chuaNghe ? "checked" : ""}><span><b>Chỉ người chưa có nghề nghiệp (${cnn})</b><em>Bấm vào từng người, chọn nghề nghiệp rồi bấm Lưu</em></span></label>` : ""}
    <div class="muc"><b>${l.length} người</b><span class="mut">${qt} quản trị đang hoạt động</span></div>
    <div class="ds">${l.length ? l.map((n) => `<div class="vr${n.hoat_dong ? "" : " da_dong"}" data-nd="${n.id}"><i></i>
      <div class="n"><h3>${esc(n.ho_ten)}</h3>
        <div class="mut">${esc(tenChucDanh(n.chuc_danh_ma))}${n.nghe_nghiep_ma ? " · " + esc(tenNghe(n.nghe_nghiep_ma)) : ""}${n.khoa_phong_id ? " · " + esc(tenKhoa(n.khoa_phong_id)) : ""}</div>
        ${nhan(n) ? `<div class="row" style="gap:4px;margin-top:5px">${nhan(n)}</div>` : ""}</div>
      <div class="p"><span>${esc(n.so_dien_thoai || "")}</span></div></div>`).join("") : '<div class="ds-trong">Không tìm thấy.</div>'}</div>
    <button class="full" id="ndthem" style="margin-top:14px">Thêm người</button>
    <button class="sec full" id="ndcd">Chức danh và quyền mặc định</button>
    ${coNghe ? '<button class="sec full" id="ndnnm">Danh mục nghề nghiệp</button>' : ""}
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
    if ($("#ndph")) $("#ndph").onchange = (e) => {
      L.phanHe = e.target.value;
      veDS();
    };
    if ($("#ndcnn")) $("#ndcnn").onchange = (e) => {
      L.chuaNghe = e.target.checked;
      veDS();
    };
    if ($("#ndnnm")) $("#ndnnm").onclick = () => moNgheNghiep();
    $("#ndthem").onclick = formThem;
    $("#ndcd").onclick = () => moChucDanh();
    $$("[data-nd]").forEach((el) => el.onclick = () => moNguoi(el.dataset.nd));
    if (L.dangMo) moNguoi(L.dangMo, true);
  }
  var H0 = { hop: () => $("#ndkhung"), xong: () => veDS() };
  var H = H0;
  var veVao = (html) => {
    const o = H.hop();
    if (!o) return false;
    o.innerHTML = html;
    return true;
  };
  var dongKhung = () => {
    const o = H.hop();
    if (o) o.innerHTML = "";
  };
  var chonKhoa = (id, chon) => `<select id="${id}"><option value="">Chưa gắn</option>${nguoi().khoa.map((k) => `<option value="${k.id}" ${k.id === chon ? "selected" : ""}>${esc(k.ten)}</option>`).join("")}</select>`;
  var chonCD = (id, chon) => `<select id="${id}">${nguoi().chucDanh.map((c) => `<option value="${c.ma}" ${c.ma === chon ? "selected" : ""}>${esc(c.ten)}</option>`).join("")}</select>`;
  var chonNghe = (id, chon) => `<select id="${id}"><option value="">Chưa chọn</option>${ngheChon(chon).map((d) => `<option value="${d.ma}" ${d.ma === chon ? "selected" : ""}>${esc(d.ten)}${d.hoat_dong === false ? " (đã ẩn)" : ""}</option>`).join("")}</select>`;
  var dongNhanTB = (ma) => {
    const c = timChucDanh(ma);
    return c && c.duoc_nhan_tb_khoa ? "Nhận thông báo gửi đến lãnh đạo khoa/phòng." : "Không nhận thông báo gửi đến lãnh đạo khoa/phòng.";
  };
  function oQuyen(tick, cd, them, n) {
    const nhom = nhomQuyen(), coNhieu = nhom.length > 1;
    const mot = (q) => {
      const co = tick.includes(q.ma), nguon = nguonQuyen(q.ma, cd, co);
      return `<label class="oq"><input type="checkbox" data-q="${q.ma}" ${co ? "checked" : ""}>
      <span><b>${esc(q.ten)}</b><em>${esc(q.mo_ta || "")}${nguon ? " (" + nguon + ")" : ""}</em></span></label>
      ${q.theo_khoa && co ? `<div class="f" style="margin:0 0 8px 34px"><label class="mut" for="qk_${q.ma}">Thêm khoa/phòng ngoài khoa của người này (không bắt buộc)</label>
        <select id="qk_${q.ma}" data-qk="${q.ma}"><option value="">Không thêm</option>${nguoi().khoa.map((k) => `<option value="${k.id}" ${k.id === (them[q.ma] || "") ? "selected" : ""}>${esc(k.ten)}</option>`).join("")}</select></div>` : ""}`;
    };
    return nhom.map((g) => {
      const ls = !g.laGoc && n ? lichSuVai(n, g.ma) : [];
      return (coNhieu ? `<div class="mut" style="margin:12px 0 2px;font-weight:600">${esc(g.ten)}${g.laGoc ? "" : " · giao riêng từng người"}</div>` : "") + g.quyen.map(mot).join("") + (ls.length ? `<div class="mut" style="margin:0 0 8px">Đã làm: ${ls.map(esc).join("; ")}</div>` : "");
    }).join("") + (n ? `<div class="mut" id="ndnhacpt" role="status" style="color:#b45309">${esc(nhacChuaTK(n, tick))}</div>` : "");
  }
  var docTick = (hop) => [...hop.querySelectorAll("[data-q]")].filter((x) => x.checked).map((x) => x.dataset.q);
  var docThem = (hop) => Object.fromEntries([...hop.querySelectorAll("[data-qk]")].map((x) => [x.dataset.qk, x.value]).filter((x) => x[1]));
  function moNguoi(id, giuChoCu) {
    const n = timNguoi(id);
    if (!n) return;
    L.dangMo = id;
    const minh = n.id === app().me.id;
    if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>${esc(n.ho_ten)}</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <div class="mut">${esc(n.so_dien_thoai || "chưa có số")}${n.chuc_vu ? " · " + esc(n.chuc_vu) : ""}</div>
    <label for="ndht">Họ tên</label>
    <input id="ndht" value="${esc(n.ho_ten || "")}" autocomplete="off">
    <label for="ndkp">Khoa / phòng</label>
    ${chonKhoa("ndkp", n.khoa_phong_id)}
    <label for="ndcdm">Chức danh</label>
    ${chonCD("ndcdm", n.chuc_danh_ma)}
    <div class="mut" id="ndnhan">${dongNhanTB(n.chuc_danh_ma)}</div>
    ${coNgheNghiep() ? `<label for="ndnn">Nghề nghiệp</label>
    ${chonNghe("ndnn", n.nghe_nghiep_ma || "")}
    <div class="mut">Chuyên môn người này đang làm. App Xét nghiệm tại nhà dựa vào đây để cấp quyền xem kết quả.</div>` : ""}
    <label for="ndcv">Chức vụ ghi trên hồ sơ</label>
    <input id="ndcv" value="${esc(n.chuc_vu || "")}" placeholder="vd Bác sĩ, Kế toán viên">
    <div class="muc"><b>Quyền sử dụng</b><span class="mut">Chức danh có sẵn quyền mặc định. Tick thêm hoặc bỏ tick để giao quyền riêng cho người này.</span></div>
    <div id="ndq">${oQuyen(n.quyen || [], n.chuc_danh_ma, Object.fromEntries((n.quyen_them || []).map((x) => [x.ma, x.khoa_phong_id])), n)}</div>
    <label class="oq"><input type="checkbox" id="ndkt" ${n.khong_truc ? "checked" : ""}>
      <span><b>Không xếp trực</b><em>Nghỉ phép, thai sản, hợp đồng: không xếp vào lịch trực</em></span></label>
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
  </div>`)) return;
    if (!giuChoCu) $("#ndct").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ndxong").onclick = () => {
      L.dangMo = null;
      dongKhung();
    };
    let cd = n.chuc_danh_ma;
    const veQuyen = (tick) => {
      const th = docThem($("#ndq"));
      $("#ndq").innerHTML = oQuyen(tick, cd, th, n);
      ganQuyen();
    };
    const ganQuyen = () => $$("#ndq [data-q]").forEach((x) => x.onchange = () => veQuyen(docTick($("#ndq"))));
    ganQuyen();
    $("#ndcdm").onchange = (e) => {
      const moi = e.target.value, tick = doiChucDanh(docTick($("#ndq")), macDinh(cd), macDinh(moi));
      cd = moi;
      $("#ndnhan").textContent = dongNhanTB(moi);
      veQuyen(tick);
    };
    $("#ndluu").onclick = async () => {
      const b = $("#ndluu");
      const f = {
        ho_ten: $("#ndht").value,
        khoa_phong_id: $("#ndkp").value,
        chuc_vu: $("#ndcv").value,
        chuc_danh_ma: cd,
        nghe_nghiep_ma: $("#ndnn") ? $("#ndnn").value : null,
        khong_truc: $("#ndkt").checked,
        quyen: docTick($("#ndq")),
        khoa_them: docThem($("#ndq"))
      };
      if (minh && (n.quyen || []).includes("quan_tri") && !f.quyen.includes("quan_tri") && !confirm("Bỏ quyền Quản trị của chính mình? Sau khi lưu sẽ không vào lại màn này được.")) return;
      app().ban(b, true);
      try {
        await luuNguoi2(n.id, f);
      } catch (e) {
        app().ban(b, false);
        return toast(e.message);
      }
      toast("Đã lưu");
      H.xong();
    };
    $("#ndlusdt").onclick = () => {
      const moi = ($("#ndsdt").value || "").replace(/\D/g, ""), sai = kiemSoMoi(n, moi);
      if (sai) return toast(sai);
      if (!confirm(n.ho_ten + " sẽ đăng nhập bằng số " + moi + " kể từ bây giờ. Đổi?")) return;
      goi("doi_sdt", { nguoi_id: n.id, so_dien_thoai: moi }, (r) => {
        toast(r.co_tk ? "Đã đổi số và tên đăng nhập" : "Đã đổi số (người này chưa có tài khoản)");
        H.xong();
      });
    };
    if ($("#ndmk")) $("#ndmk").onclick = () => goi("mat_khau", { nguoi_id: n.id }, (r) => khoeMatKhau(n.ho_ten, r.mat_khau), false);
    if ($("#ndtk")) $("#ndtk").onclick = () => goi("tao_tk", { nguoi_id: n.id }, (r) => {
      H.xong();
      khoeMatKhau(n.ho_ten, r.mat_khau);
    });
    if ($("#ndkhoa2")) $("#ndkhoa2").onclick = () => {
      const dong = n.hoat_dong;
      if (dong && !confirm("Khoá tài khoản " + n.ho_ten + "? Người này sẽ không đăng nhập được nữa.")) return;
      goi("khoa", { nguoi_id: n.id, khoa: dong }, () => {
        toast(dong ? "Đã khoá" : "Đã mở lại");
        H.xong();
      });
    };
  }
  function moChucDanh(chon) {
    L.dangMo = null;
    const ds = nguoi().chucDanh;
    if (!ds.length) return toast("Chưa có danh mục chức danh");
    const c = timChucDanh(chon) || ds[0], so = demTheoChucDanh(nguoi().ds, c.ma);
    if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Chức danh và quyền mặc định</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="cdchon">Chức danh</label>
    ${chonCD("cdchon", c.ma)}
    <div class="mut">${so} người đang giữ chức danh này. Thay đổi áp cho tất cả, trừ quyền đã giao riêng từng người.</div>
    <label class="oq"><input type="checkbox" id="cdnhan" ${c.duoc_nhan_tb_khoa ? "checked" : ""}>
      <span><b>Lãnh đạo khoa/phòng</b><em>Nhận thông báo gửi đến lãnh đạo khoa/phòng (lịch công tác, đổi trực, nhắc việc của khoa)</em></span></label>
    <div class="muc"><b>Quyền mặc định</b></div>
    <div id="cdq">${quyenChucDanh().map((q) => `<label class="oq"><input type="checkbox" data-q="${q.ma}" ${c.quyen.includes(q.ma) ? "checked" : ""}>
      <span><b>${esc(q.ten)}</b><em>${esc(q.mo_ta || "")}</em></span></label>`).join("")}</div>
    <button class="full" id="cdluu">Lưu chức danh</button>
  </div>`)) return;
    $("#ndct").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ndxong").onclick = dongKhung;
    $("#cdchon").onchange = (e) => moChucDanh(e.target.value);
    $("#cdluu").onclick = async () => {
      const b = $("#cdluu"), tick = docTick($("#cdq"));
      if (!confirm("Lưu quyền mặc định của chức danh " + c.ten + "? Áp ngay cho " + so + " người.")) return;
      app().ban(b, true);
      try {
        await luuChucDanh2(c.ma, $("#cdnhan").checked, tick);
      } catch (e) {
        app().ban(b, false);
        return toast(e.message);
      }
      toast("Đã lưu");
      await H.xong(true);
      moChucDanh(c.ma);
    };
  }
  var NGHE_MOI = "__moi";
  function moNgheNghiep(chon) {
    L.dangMo = null;
    const ds = nguoi().ngheNghiep, moi = chon === NGHE_MOI || !ds.length;
    const d = moi ? { ma: "", ten: "", mo_ta: "", hoat_dong: true } : timNghe(chon) || ds[0];
    const so = moi ? 0 : demTheoNghe(nguoi().ds, d.ma);
    if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Danh mục nghề nghiệp</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="nnchon">Nghề nghiệp</label>
    <select id="nnchon">${ds.map((x) => `<option value="${x.ma}" ${!moi && x.ma === d.ma ? "selected" : ""}>${esc(x.ten)}${x.hoat_dong === false ? " (đã ẩn)" : ""}</option>`).join("")}
      <option value="${NGHE_MOI}" ${moi ? "selected" : ""}>Thêm nghề mới…</option></select>
    <div class="mut">${moi ? "Nhập tên nghề mới rồi bấm Lưu." : so + " người đang làm nghề này."}</div>
    <label for="nnten">Tên nghề nghiệp</label>
    <input id="nnten" value="${esc(d.ten || "")}" autocomplete="off" placeholder="vd Kỹ thuật viên phục hồi chức năng">
    <label for="nnmt">Ghi chú</label>
    <input id="nnmt" value="${esc(d.mo_ta || "")}" autocomplete="off" placeholder="để trống cũng được">
    <label class="oq"><input type="checkbox" id="nnhd" ${d.hoat_dong === false ? "" : "checked"}>
      <span><b>Đang dùng</b><em>Bỏ tick thì nghề này không còn trong ô chọn. Người đang làm nghề này vẫn giữ nguyên.</em></span></label>
    <button class="full" id="nnluu">Lưu nghề nghiệp</button>
  </div>`)) return;
    $("#ndct").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ndxong").onclick = dongKhung;
    $("#nnchon").onchange = (e) => moNgheNghiep(e.target.value);
    $("#nnluu").onclick = async () => {
      const b = $("#nnluu");
      app().ban(b, true);
      let r;
      try {
        r = await luuNghe({ ma: moi ? "" : d.ma, ten: $("#nnten").value, mo_ta: $("#nnmt").value, hoat_dong: $("#nnhd").checked });
      } catch (e) {
        app().ban(b, false);
        return toast(e.message);
      }
      toast("Đã lưu");
      await H.xong(true);
      moNgheNghiep(r.ma);
    };
  }
  function formThem() {
    L.dangMo = null;
    if (!veVao(`<div class="card" id="ndct">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <h3>Thêm người</h3><button class="sec" id="ndxong" aria-label="Đóng">✕</button></div>
    <label for="ndthoten">Họ tên</label>
    <input id="ndthoten" placeholder="vd Nguyễn Văn An" autocomplete="off">
    <label for="ndtsdt">Số điện thoại</label>
    <input id="ndtsdt" inputmode="numeric" placeholder="vd 0909123456" autocomplete="off">
    <label for="ndtcd">Chức danh</label>
    ${chonCD("ndtcd", "nhan_vien")}
    <label for="ndtkp">Khoa / phòng</label>
    ${chonKhoa("ndtkp", null)}
    <label for="ndtcv">Chức vụ</label>
    <input id="ndtcv" placeholder="để trống cũng được">
    <button class="full" id="ndtluu">Tạo tài khoản</button>
    <p class="mut">Mật khẩu tạm chỉ hiện một lần. Người dùng đổi mật khẩu khi đăng nhập. Quyền mặc định theo chức danh; nghề nghiệp và quyền riêng chọn sau khi tạo.</p>
    <div id="ndbao"></div>
  </div>`)) return;
    $("#ndct").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ndxong").onclick = dongKhung;
    $("#ndtluu").onclick = () => {
      const ten = $("#ndthoten").value.trim();
      goi(
        "them",
        {
          ho_ten: ten,
          so_dien_thoai: $("#ndtsdt").value.trim(),
          chuc_danh_ma: $("#ndtcd").value,
          khoa_phong_id: $("#ndtkp").value || null,
          chuc_vu: $("#ndtcv").value.trim() || null
        },
        (r) => {
          H.xong();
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
      Object.assign(L, { dangMo: r.id, loc: "", locKhoa: "", chuaTK: false, phanHe: "", chuaNghe: false });
      return H.xong();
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
  async function trong(hop, xong) {
    try {
      await napNguoi();
    } catch (e) {
      toast(e.message);
      return false;
    }
    H = { hop, xong };
    L.dangMo = null;
    return true;
  }
  async function datQuyen(id, ma, co) {
    await napNguoi();
    const n = timNguoi(id);
    if (!n) throw new Error("Không tìm thấy người dùng");
    return luuNguoi2(id, formDatQuyen(n, ma, co));
  }
  window.ND = {
    ve: veNguoiDung,
    taiKhoan: veTaiKhoan,
    loaiViec: veLoaiViec,
    datQuyen,
    sua: async (hop, xong, id) => {
      if (await trong(hop, xong) && timNguoi(id)) moNguoi(id);
    },
    them: async (hop, xong) => {
      if (await trong(hop, xong)) formThem();
    },
    chucDanh: async (hop, xong) => {
      if (await trong(hop, xong)) moChucDanh();
    },
    ngheNghiep: async (hop, xong) => {
      if (await trong(hop, xong)) {
        if (coNgheNghiep()) moNgheNghiep();
        else dongKhung();
      }
    },
    coNgheNghiep: () => coNgheNghiep()
  };
})();

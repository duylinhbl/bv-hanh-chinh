// TỰ SINH từ src/viec/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/viec/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };
  var _hd = null;
  var hangDoi = () => _hd || window.BVAPP.hangDoi;

  // src/viec/du_lieu.js
  var KHO = "anh";
  var thieuHam = (e) => e && (e.code === "PGRST202" || /Could not find the function/i.test(e.message || ""));
  async function dsViec(pv, toiId) {
    const r = await mayChu().rpc("viec_ds", { p_pv: pv });
    if (!r.error && r.data) return { viec: r.data.viec || [], ph: r.data.ph || [], gh: r.data.gh || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    let q = mayChu().from("viec").select("*").neq("trang_thai", "huy").order("han", { nullsFirst: false }).limit(500);
    if (pv === "toi") q = q.eq("nguoi_nhan", toiId);
    const [a, b] = await Promise.all([q, pv === "toi" ? mayChu().from("viec_phoi_hop").select("viec(*)").eq("nguoi_id", toiId) : { data: [] }]);
    return { viec: lay(a) || [], ph: b.error ? [] : (b.data || []).map((x) => x.viec), gh: [] };
  }
  async function trangViec(pv, { nam, tu, tt, trang, co }) {
    const r = await mayChu().rpc("viec_trang", { p_pv: pv, p_nam: nam || null, p_tu: tu || "", p_tt: tt || "", p_trang: trang || 1, p_co: co });
    if (!r.error && r.data) return r.data;
    if (r.error && !thieuHam(r.error)) throw r.error;
    return null;
  }
  async function moViec(id) {
    const r = await mayChu().rpc("viec_mo", { p_id: id });
    if (!r.error && r.data) return { viec: r.data.viec || null, cn: r.data.cn || [], ph: r.data.ph || [], gh: r.data.gh || [], nhap: r.data.nhap || [], vbd: r.data.vbd || null };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [v, cn, ph] = await Promise.all([
      mayChu().from("viec").select("*").eq("id", id).maybeSingle(),
      mayChu().from("cap_nhat_hien_trang").select("*").eq("viec_id", id).order("gio_bam", { ascending: false }),
      mayChu().from("viec_phoi_hop").select("nguoi_id").eq("viec_id", id)
    ]);
    return { viec: v.data || null, cn: cn.data || [], ph: (ph.data || []).map((x) => x.nguoi_id), gh: [], nhap: [] };
  }
  async function duLieuForm() {
    const r = await mayChu().rpc("viec_form");
    if (!r.error && r.data) return { nguoi: r.data.nguoi || [], loai: r.data.loai || [], khoa: r.data.khoa || [], lanhDao: r.data.lanh_dao || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [a, b] = await Promise.all([
      mayChu().from("nguoi_dung").select("id,ho_ten,chuc_vu,khoa_phong(ten)").eq("hoat_dong", true).order("ho_ten"),
      mayChu().from("loai_viec").select("id,nhom,ten,buoc,can_cu").eq("hoat_dong", true).order("thu_tu")
    ]);
    return { nguoi: lay(a) || [], loai: b.data || [], khoa: [], lanhDao: [] };
  }
  var giaoViec = (p) => mayChu().rpc("giao_viec", p).then(lay);
  var soMayPush = (nguoiId) => mayChu().rpc("so_may_push", { p_nguoi: nguoiId }).then(lay);
  async function taiTep(duongDan, tep, mime) {
    const { error } = await mayChu().storage.from(KHO).upload(duongDan, tep, { contentType: mime, upsert: true });
    if (error) throw error;
  }
  var boTepKhoiViec = (ids) => mayChu().from("viec").update({ file_path: null, file_ten: null }).in("id", [].concat(ids)).then(lay);
  var doiHan = (id, han) => mayChu().from("viec").update({ han }).eq("id", id).then(lay);
  var xinGiaHan = (viecId, han, lyDo) => mayChu().rpc("viec_xin_gia_han", { p_viec_id: viecId, p_han_de_nghi: han, p_ly_do: lyDo }).then(lay);
  var huyGiaHan = (id) => mayChu().rpc("viec_huy_gia_han", { p_id: id }).then(lay);
  var duyetGiaHan = (id, dongY, yKien) => mayChu().rpc("viec_duyet_gia_han", { p_id: id, p_dong_y: dongY, p_y_kien: yKien || null }).then(lay);
  var luuBuoc = (id, buoc) => mayChu().from("viec").update({ cac_buoc: buoc }).eq("id", id).then(lay);
  var themPhoiHop = (id, nguoiId) => mayChu().from("viec_phoi_hop").insert({ viec_id: id, nguoi_id: nguoiId }).then(lay);
  var boPhoiHop = (id, nguoiId) => mayChu().from("viec_phoi_hop").delete().eq("viec_id", id).eq("nguoi_id", nguoiId).then(lay);
  async function xoaViec(id) {
    const n = (lay(await mayChu().from("viec").delete().eq("id", id).select("id")) || []).length;
    if (n) try {
      const { data } = await mayChu().storage.from(KHO).list(String(id), { limit: 1e3 });
      let ds = (data || []).map((f) => id + "/" + f.name);
      if (ds.length) {
        const dung = new Set((lay(await mayChu().from("viec").select("file_path").in("file_path", ds)) || []).map((x) => x.file_path));
        ds = ds.filter((p) => !dung.has(p));
      }
      if (ds.length) await mayChu().storage.from(KHO).remove(ds);
    } catch (_) {
    }
    return n;
  }
  var kyAnh = (paths) => mayChu().storage.from(KHO).createSignedUrls(paths, 3600).then((r) => r.data || []);
  var kyTep = (path, ten2) => mayChu().storage.from(KHO).createSignedUrl(path, 3600, { download: ten2 || true }).then((r) => r.data && r.data.signedUrl || null);
  var kyTepVbd = (path, ten2) => mayChu().storage.from("van-ban-den").createSignedUrl(path, 3600, ten2 === null ? void 0 : { download: ten2 || true }).then((r) => r.data && r.data.signedUrl || null);
  async function guiCapNhat(o) {
    const h = hangDoi();
    await h.them(o);
    await h.day();
    return (await h.tatCa()).filter((x) => x.viec_id === o.viec_id).length;
  }
  async function taiVanBan(nhapId) {
    const r = await mayChu().functions.invoke("soan-mau", { body: { action: "tai_nhap", nhap_id: nhapId } });
    if (!r.error) return r.data || { loi: "Máy chủ không trả kết quả" };
    let m = r.error.message || "Không tải được file Word";
    try {
      const j = await r.error.context.json();
      if (j && j.loi) m = j.loi;
    } catch (_) {
    }
    return { loi: m };
  }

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
  var coQuyen = (ma, me2 = toi()) => !!me2 && (Array.isArray(me2.quyen) ? me2.quyen.includes(ma) : !!(QUYEN_CU[ma] && QUYEN_CU[ma](me2)));
  var laLanhDao = (me2 = toi()) => coQuyen("toan_vien", me2) || coQuyen("quan_ly_khoa", me2);

  // src/viec/nghiep_vu.js
  var NGAY = 864e5;
  var TOI_DA_THE = 6;
  var TOI_DA_PH = 5;
  var DONG = ["da_dong", "huy"];
  var qua = (v, bay = Date.now()) => !!v.han && Date.parse(v.han) < bay && !DONG.includes(v.trang_thai);
  function moTaHan(v, bay = Date.now()) {
    if (!v || !v.han) return null;
    const d = new Date(v.han), h2 = (n) => String(n).padStart(2, "0");
    const chu = `${h2(d.getHours())}:${h2(d.getMinutes())} · ${h2(d.getDate())}/${h2(d.getMonth() + 1)}/${d.getFullYear()}`;
    if (DONG.includes(v.trang_thai)) return { chu, muc: "", con: "" };
    const ms = d.getTime() - bay, gio = Math.abs(ms) / 36e5, ngay = Math.floor(gio / 24);
    const bao = ngay >= 1 ? ngay + " ngày" : Math.max(1, Math.floor(gio)) + " giờ";
    return ms < 0 ? { chu, muc: "qua", con: "Quá hạn " + bao } : { chu, muc: gio <= 24 ? "gan" : "", con: "Còn " + bao };
  }
  var thuHan = (v) => v.han ? Date.parse(v.han) : 9e15;
  var laViecKhoa = (v) => !!v && !v.nguoi_nhan && !!v.khoa_nhan;
  var tenNoiNhan = (v, tenFn) => laViecKhoa(v) ? v.khoa_nhan_ten || "Khoa/phòng" : tenFn(v.nguoi_nhan);
  var nhanNoiNhan = (v) => laViecKhoa(v) ? "Khoa/phòng nhận: " : "Chủ trì: ";
  var chuanPH = (d, toiId) => (d || []).filter((v) => v && v.trang_thai !== "huy" && v.nguoi_nhan !== toiId).map((v) => ({ ...v, ph: true }));
  var gopPH = (d, ph) => {
    const co = new Set((d || []).map((v) => v.id));
    return (d || []).concat((ph || []).filter((v) => !co.has(v.id) && v.trang_thai !== "huy")).sort((a, b) => thuHan(a) - thuHan(b));
  };
  var locTuGiao = (d, toiId) => (d || []).filter((v) => !(v.tu_giao && v.nguoi_giao !== toiId));
  function locGan(data, soNgay, bay = Date.now()) {
    const moc = bay + soNgay * NGAY;
    const g = data.filter((v) => !v.han || Date.parse(v.han) <= moc).sort((a, b) => thuHan(a) - thuHan(b));
    return { sap: g, xa: data.length - g.length };
  }
  function catTrang(ds, trang, co) {
    const tong = (ds || []).length, soTrang = Math.max(1, Math.ceil(tong / co)), t = Math.min(Math.max(1, Math.floor(+trang) || 1), soTrang);
    return { ds: (ds || []).slice((t - 1) * co, t * co), tong, trang: t, soTrang, tu: (t - 1) * co };
  }
  function dem(data, bay = Date.now()) {
    const nay = new Date(bay).toDateString();
    return { qua: data.filter((v) => qua(v, bay)).length, homNay: data.filter((v) => v.han && new Date(v.han).toDateString() === nay).length, mo: data.length };
  }
  var THU = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  var ngayHomNay = (bay = Date.now()) => {
    const d = new Date(bay), z = (n) => String(n).padStart(2, "0");
    return `${THU[d.getDay()]}, ${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`;
  };
  var namCua = (v) => new Date(v.han || v.tao_luc).getFullYear();
  function bangNam(data, nam, namNay = (/* @__PURE__ */ new Date()).getFullYear()) {
    const nams = [...new Set((data || []).map(namCua))].sort((x, y) => y - x), n = nam || namNay;
    if (!nams.includes(n)) {
      nams.push(n);
      nams.sort((x, y) => y - x);
    }
    const ds = (data || []).filter((v) => namCua(v) === n);
    return { nams, nam: n, ds, mo: ds.filter((v) => v.trang_thai !== "da_dong").length };
  }
  var LOC_TT = [["", "Tất cả"], ["chua_xong", "Chưa hoàn thành"], ["qua_han", "Quá hạn"], ["cho_xac_nhan", "Chờ xác nhận"], ["gia_han", "Đề nghị gia hạn"], ["da_dong", "Đã hoàn thành"]];
  function khopTT(v, tt, bay = Date.now()) {
    switch (tt || "") {
      case "":
        return true;
      case "chua_xong":
        return !DONG.includes(v.trang_thai);
      case "qua_han":
        return qua(v, bay);
      case "cho_xac_nhan":
        return v.trang_thai === "cho_xac_nhan";
      case "gia_han":
        return !!v.ghCho;
      case "da_dong":
        return v.trang_thai === "da_dong";
      default:
        return true;
    }
  }
  function locViec(ds, { tu = "", tt = "" } = {}, tenFn = () => "", bay = Date.now()) {
    const tus = boDau(tu).split(/\s+/).filter(Boolean);
    return (ds || []).filter((v) => {
      if (!khopTT(v, tt, bay)) return false;
      if (!tus.length) return true;
      const chu = boDau([v.tieu_de, v.mo_ta, tenNoiNhan(v, tenFn), tenFn(v.nguoi_giao)].filter(Boolean).join(" "));
      return tus.every((t) => chu.includes(t));
    });
  }
  var MOI_TRANG = 20;
  async function moTrangNam(pv, loc, ca, tenFn = () => "") {
    const d = await trangViec(pv, { nam: loc.nam, tu: (loc.tu || "").trim(), tt: loc.tt, trang: loc.trang, co: MOI_TRANG });
    if (d) {
      const co = d.co || MOI_TRANG;
      return {
        nam: d.nam,
        nams: d.nams || [d.nam],
        tongNam: d.tong_nam || 0,
        mo: d.mo || 0,
        tong: d.tong || 0,
        trang: d.trang || 1,
        soTrang: d.so_trang || 1,
        tu: ((d.trang || 1) - 1) * co,
        ds: (d.viec || []).map(({ gh_cho, ...v }) => gh_cho ? { ...v, ghCho: true } : v)
      };
    }
    const b = bangNam(ca, loc.nam), c = catTrang(locViec(b.ds, loc, tenFn), loc.trang, MOI_TRANG);
    return { nam: b.nam, nams: b.nams, tongNam: b.ds.length, mo: b.mo, ...c };
  }
  var ganGiaHan = (ds, gh) => {
    const c = new Set(gh || []);
    return (ds || []).map((v) => c.has(v.id) ? { ...v, ghCho: true } : v);
  };
  var dsBuoc = (v) => Array.isArray(v && v.cac_buoc) && v.cac_buoc.length ? v.cac_buoc : null;
  var buocDang = (B2) => {
    const i = B2.findIndex((b) => !b.xong);
    return i < 0 ? B2.length : i;
  };
  var buocTuLoai = (l) => {
    const B2 = (l && Array.isArray(l.buoc) ? l.buoc : []).map((b) => ({ ten: b.ten, goi_y: b.goi_y || "", nut: b.nut || null, xong: false }));
    return B2.length ? B2 : null;
  };
  function ghiBuoc(v, boQua, ghi, toiId, luc = (/* @__PURE__ */ new Date()).toISOString()) {
    const B2 = dsBuoc(v);
    if (!B2) throw new Error("Việc này không chạy theo bước");
    const i = buocDang(B2);
    if (i >= B2.length) throw new Error("Đã xong cả các bước");
    ghi = (ghi || "").trim();
    if (boQua && !ghi) throw new Error("Bỏ qua bước thì ghi lý do vào ô ghi chú");
    const M = B2.map((x) => ({ ...x }));
    M[i] = { ...M[i], xong: true, bo_qua: !!boQua, luc, boi: toiId, ghi: ghi || null };
    const xongHet = M.every((x) => x.xong);
    return {
      M,
      i,
      xongHet,
      trangThai: xongHet && v.trang_thai !== "da_dong" ? "cho_xac_nhan" : null,
      ghiChu: (boQua ? "Bỏ qua bước " : "Hoàn thành bước ") + (i + 1) + ". " + M[i].ten + (ghi ? ": " + ghi : "")
    };
  }
  function quyen(v, me2, PHs = [], GH = []) {
    const mo = !DONG.includes(v.trang_thai), B2 = dsBuoc(v);
    const laNhan = v.nguoi_nhan === me2.id || laViecKhoa(v) && !!v.la_nhan, laNguoiGiao = v.nguoi_giao === me2.id;
    const laGiao = laNguoiGiao || coQuyen("toan_vien", me2);
    const laPH = PHs.includes(me2.id), phMo = laPH && mo;
    const ghCho = (GH || []).find((g) => g.trang_thai === "cho_duyet") || null;
    const opts = [];
    if (laNhan && !B2) opts.push(["dang_lam", "Đang thực hiện"], ["cho_xac_nhan", "Báo hoàn thành"]);
    if (laNguoiGiao && !B2) opts.push(["da_dong", "Xác nhận hoàn thành"]);
    return {
      laNhan,
      laNguoiGiao,
      laGiao,
      laPH,
      phMo,
      opts,
      ghCho,
      duocLam: (laNhan || laNguoiGiao) && v.trang_thai !== "da_dong",
      capNhat: (laNhan || opts.length > 0 || phMo) && !B2,
      ghiThemBuoc: !!B2 && ((laNhan || laNguoiGiao) && v.trang_thai !== "da_dong" || phMo),
      // v224: chỉ người giao dời hạn; người nhận chỉ ĐẶT hạn khi việc chưa có hạn (máy chủ chặn y vậy: viec_cot_bi_chan)
      doiHan: (laNguoiGiao || laNhan && !v.han) && v.trang_thai !== "da_dong",
      xacNhan: v.trang_thai === "cho_xac_nhan" && laNguoiGiao,
      // v224d: người nhận báo "đã nhận việc" (moi → dang_lam); máy chủ báo lại cho người giao
      nhanViec: laNhan && !laNguoiGiao && v.trang_thai === "moi",
      suaPH: laNguoiGiao && mo && !laViecKhoa(v),
      // 2.9.0: việc giao cho khoa/phòng không có chủ trì nên không có phối hợp
      // 2.3.0: chủ trì (không phải tự giao) đề nghị gia hạn khi việc có hạn, đang mở, chưa báo hoàn thành, chưa có đề nghị chờ.
      xinGiaHan: laNhan && !laNguoiGiao && !!v.han && ["moi", "dang_lam"].includes(v.trang_thai) && !ghCho,
      duyetGiaHan: laNguoiGiao && mo && !!ghCho,
      rutGiaHan: !!ghCho && ghCho.nguoi_xin === me2.id,
      xoa: coQuyen("quan_tri", me2) || laNguoiGiao,
      // 2.9.0: người nhận việc là trưởng khoa/phòng, phụ trách, điều dưỡng trưởng (quyền soan_vb_viec theo chức danh) soạn văn bản ngay trong việc.
      soanVB: laNhan && mo && coQuyen("soan_vb_viec", me2)
    };
  }
  var boDau = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  var khoaNgan = (u) => (u.khoa_phong && u.khoa_phong.ten || "").replace(/^(KHOA|PHÒNG) /, "");
  var laQuanTri = (me2 = toi()) => coQuyen("quan_tri", me2);
  var nguoiNhanDuoc = (ds, me2) => ds.filter((u) => laLanhDao(me2) || u.id === me2.id);
  var locNguoi = (ds, q) => {
    const x = boDau(q);
    return ds.filter((u) => !x || boDau(u.ho_ten + " " + khoaNgan(u)).includes(x));
  };
  var KHONG_KHOA = "(Chưa xếp khoa/phòng)";
  var tenKhoa = (u) => u && u.khoa_phong && u.khoa_phong.ten || KHONG_KHOA;
  function dsKhoaPH(ds, loaiTru = []) {
    const dem2 = /* @__PURE__ */ new Map();
    (ds || []).forEach((u) => {
      if (!loaiTru.includes(u.id)) dem2.set(tenKhoa(u), (dem2.get(tenKhoa(u)) || 0) + 1);
    });
    return [...dem2].sort((a, b) => a[0].localeCompare(b[0], "vi")).map(([ten2, so]) => ({ ten: ten2, so }));
  }
  var nguoiTrongKhoa = (ds, khoa, loaiTru = []) => (ds || []).filter((u) => tenKhoa(u) === khoa && !loaiTru.includes(u.id));
  var duPH = (PHs) => PHs.length >= TOI_DA_PH;
  var oNgay = (d) => {
    const z = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
  };
  function hanSau(n, bay = /* @__PURE__ */ new Date()) {
    const d = new Date(bay);
    d.setDate(d.getDate() + n);
    d.setHours(17, 0, 0, 0);
    if (d < bay) d.setDate(d.getDate() + 1);
    return oNgay(d);
  }
  var oNgayGio = (iso, bay = Date.now()) => oNgay(new Date(iso ? Date.parse(iso) : bay + NGAY));
  var giaoDuocKhoa = (me2 = toi()) => coQuyen("toan_vien", me2);
  function datKhoa(kh, id, co) {
    const i = kh.indexOf(id);
    if (co && i < 0) kh.push(id);
    if (!co && i >= 0) kh.splice(i, 1);
    return kh;
  }
  var lanhDaoKhoa = (LD, khoaId) => (LD || []).filter((l) => l.khoa_id === khoaId);
  function tomTatNhanKhoa(LD, ks, kh) {
    if (!kh.length) return "Chưa chọn khoa/phòng";
    const chon = (ks || []).filter((k) => kh.includes(k.id));
    const ten2 = [...new Set(chon.flatMap((k) => lanhDaoKhoa(LD, k.id).map((l) => l.ho_ten)))];
    const trong = chon.filter((k) => !lanhDaoKhoa(LD, k.id).length).map((k) => k.ten);
    return (ten2.length ? "Nhận việc: " + ten2.join(", ") + "." : "") + (trong.length ? (ten2.length ? " " : "") + "Chưa có lãnh đạo nhận việc: " + trong.join(", ") + "." : "");
  }
  function kiemForm(F, bay = Date.now()) {
    if (!F.tt) return "Nhập tên công việc";
    if (F.kh) {
      if (!F.kh.length) return "Chọn khoa/phòng nhận việc";
    } else if (!F.nn) return "Chọn người chủ trì";
    if (!F.han) return "Chọn hạn hoàn thành";
    if (hanDaQua(F.han, bay)) return "Hạn hoàn thành đã qua";
    if ((F.ph || []).length > TOI_DA_PH) return "Tối đa " + TOI_DA_PH + " người phối hợp";
    return null;
  }
  var laAnh = (f) => !!f && (/^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name));
  async function moDanhSach(pv, san) {
    const me2 = toi();
    const d = san ? { viec: san.viec || [], ph: san.ph || [], gh: san.gh || [] } : await dsViec(pv, me2.id);
    const ca = ganGiaHan(pv === "toi" ? gopPH(d.viec, chuanPH(d.ph, me2.id)) : locTuGiao(d.viec, me2.id), d.gh);
    return { tho: d, ca, mo: ca.filter((v) => !DONG.includes(v.trang_thai)) };
  }
  async function moChiTiet(id) {
    const d = await moViec(id);
    if (!d.viec) return null;
    const GH = d.gh || [];
    return { v: d.viec, cn: d.cn, PHs: d.ph, GH, nhap: d.nhap || [], vbd: d.vbd || null, q: quyen(d.viec, toi(), d.ph, GH) };
  }
  var FORM = null;
  async function moForm(bay = Date.now()) {
    if (!FORM || bay - FORM.luc > 10 * 6e4) FORM = { luc: bay, ...await duLieuForm() };
    return { nguoi: nguoiNhanDuoc(FORM.nguoi, toi()), loai: FORM.loai, khoa: FORM.khoa || [], lanhDao: FORM.lanhDao || [], giaoKhoa: giaoDuocKhoa() && (FORM.khoa || []).length > 0 };
  }
  async function moChonPH(bay = Date.now()) {
    if (!FORM || bay - FORM.luc > 10 * 6e4) FORM = { luc: bay, ...await duLieuForm() };
    return FORM.nguoi;
  }
  var nhomLoai = (LV) => {
    const g = {};
    (LV || []).forEach((l) => {
      (g[l.nhom] = g[l.nhom] || []).push(l);
    });
    return g;
  };
  var soMayPush2 = (id) => soMayPush(id);
  async function giao(F, tep, LV, uid, mime, duoi) {
    const loi = kiemForm(F);
    if (loi) throw new Error(loi);
    const theoKhoa = !!(F.kh && F.kh.length);
    if (theoKhoa) F = { ...F, nn: null, ph: [] };
    const me2 = toi(), vid = uid(), fp = tep ? `${vid}/giao-${uid()}.${duoi(tep.name)}` : null;
    const l = (LV || []).find((x) => String(x.id) === String(F.lcv)) || null;
    const kq = await giaoViec({
      p_id: vid,
      p_tieu_de: F.tt,
      p_mo_ta: F.ms || null,
      p_nguoi_nhan: F.nn,
      p_han: new Date(F.han).toISOString(),
      p_uu_tien: F.ut,
      p_loai_viec_id: l ? l.id : null,
      p_thu_muc_dc: l ? l.can_cu || null : null,
      p_cac_buoc: buocTuLoai(l),
      p_file_path: fp,
      p_file_ten: tep ? tep.name : null,
      p_phoi_hop: F.ph || [],
      ...theoKhoa ? { p_khoa: F.kh } : {}
    });
    let canhTep = "";
    if (tep) try {
      await taiTep(fp, tep, mime);
    } catch (_) {
      canhTep = " Tệp đính kèm chưa tải lên được, gửi lại tệp ở mục Cập nhật tiến độ.";
      await boTepKhoiViec(kq && kq.ids || vid).catch(() => {
      });
    }
    if (theoKhoa) return baoGiaoKhoa(kq, F.kh.length) + canhTep;
    const canh = F.nn !== me2.id && !(kq && kq.so_may) ? " Người chủ trì chưa bật nhận thông báo trên thiết bị." : "";
    return "Đã giao việc" + ((F.ph || []).length ? " cho " + (F.ph.length + 1) + " người." : ".") + canh + canhTep;
  }
  var taiVanBan2 = (nhapId) => taiVanBan(nhapId).catch((e) => ({ loi: e && e.message || "Không tải được file Word" }));
  function baoGiaoKhoa(kq, soKhoa) {
    const trong = kq && kq.khoa_trong || [];
    return "Đã giao việc cho " + soKhoa + " khoa/phòng." + (trong.length ? " Chưa có lãnh đạo nhận việc ở: " + trong.join(", ") + ". Cập nhật chức danh ở màn Người dùng để có người nhận." : "") + (kq && kq.so_nguoi > 0 && !kq.so_may ? " Lãnh đạo khoa/phòng nhận việc chưa bật nhận thông báo trên thiết bị." : "");
  }
  async function capNhat(id, { trangThai, ghiChu, f }, { uid, layViTri, nen }) {
    const anh = laAnh(f), tep = anh ? null : f;
    if (!ghiChu && !f && !trangThai) throw new Error("Chưa nhập nội dung cập nhật");
    const hoanTat = trangThai === "cho_xac_nhan", gio = (/* @__PURE__ */ new Date()).toISOString();
    const [gps, anhN] = await Promise.all([hoanTat ? layViTri() : { vi_tri_loi: "Cập nhật thường, không lấy vị trí" }, anh ? nen(f) : null]);
    const con = await guiCapNhat({ ma_khach: uid(), viec_id: id, trang_thai: trangThai, ghi_chu: ghiChu, anh: anhN, tep, tep_ten: tep ? tep.name : null, gio_bam: gio, ...gps });
    return con ? "Đã lưu, tự gửi khi có kết nối" : !hoanTat ? "Đã gửi cập nhật" : gps.vi_do ? "Đã báo hoàn thành (có vị trí)" : "Đã báo hoàn thành, không lấy được vị trí: " + (gps.vi_tri_loi || "");
  }
  var DA_NHAN = /* @__PURE__ */ new Set();
  function nhanViec(id, tb) {
    if (DA_NHAN.has(id)) return Promise.resolve(null);
    DA_NHAN.add(id);
    return capNhat(id, { trangThai: "dang_lam", ghiChu: "Đã nhận việc" }, tb).catch((e) => {
      DA_NHAN.delete(id);
      throw e;
    });
  }
  async function lamBuoc(v, boQua, ghi, f, { uid, layViTri, nen }) {
    const me2 = toi(), r = ghiBuoc(v, boQua, ghi, me2.id);
    await luuBuoc(v.id, r.M);
    const anh = laAnh(f), gio = (/* @__PURE__ */ new Date()).toISOString();
    const [gps, anhN] = await Promise.all([r.trangThai ? layViTri() : { vi_tri_loi: "Không lấy vị trí khi ghi bước" }, anh ? nen(f) : null]);
    await guiCapNhat({ ma_khach: uid(), viec_id: v.id, trang_thai: r.trangThai, buoc: r.i, ghi_chu: r.ghiChu, anh: anhN, tep: f && !anh ? f : null, tep_ten: f && !anh ? f.name : null, gio_bam: gio, ...gps });
    return r.xongHet ? "Đã hoàn thành các bước và báo hoàn thành" : "Đã ghi bước " + (r.i + 1);
  }
  async function chotViec(id, trangThai, ghiChu, uid, viTriLoi) {
    const con = await guiCapNhat({ ma_khach: uid(), viec_id: id, trang_thai: trangThai, ghi_chu: ghiChu, anh: null, tep: null, tep_ten: null, gio_bam: (/* @__PURE__ */ new Date()).toISOString(), ...viTriLoi ? { vi_tri_loi: viTriLoi } : {} });
    return con === 0;
  }
  var hanDaQua = (oGiaTri, bay = Date.now()) => !(new Date(oGiaTri).getTime() >= bay - 6e5);
  async function doiHan2(id, oGiaTri) {
    if (!oGiaTri) throw new Error("Chọn hạn");
    if (hanDaQua(oGiaTri)) throw new Error("Hạn mới đã qua. Chọn hạn khác");
    await doiHan(id, new Date(oGiaTri).toISOString());
  }
  function kiemGiaHan(v, oGiaTri, lyDo, bay = Date.now()) {
    if (!oGiaTri) return "Chọn hạn đề nghị";
    const t = new Date(oGiaTri).getTime();
    if (!(t > bay) || v.han && !(t > Date.parse(v.han))) return "Hạn đề nghị phải sau hạn hiện tại";
    if (!(lyDo || "").trim()) return "Nhập lý do gia hạn";
    return null;
  }
  async function xinGiaHan2(v, oGiaTri, lyDo) {
    const loi = kiemGiaHan(v, oGiaTri, lyDo);
    if (loi) throw new Error(loi);
    await xinGiaHan(v.id, new Date(oGiaTri).toISOString(), lyDo.trim());
  }
  async function duyetGiaHan2(id, dongY, yKien) {
    if (!dongY && !(yKien || "").trim()) throw new Error("Nhập lý do không đồng ý");
    await duyetGiaHan(id, !!dongY, (yKien || "").trim() || null);
  }
  var huyGiaHan2 = (id) => huyGiaHan(id);
  var TEN_GH = { cho_duyet: "Chờ duyệt", dong_y: "Đồng ý", tu_choi: "Không đồng ý", huy: "Đã rút" };
  async function themPH(id, nguoiId, PHs) {
    if (duPH(PHs)) throw new Error("Việc này đã đủ " + TOI_DA_PH + " người phối hợp (tối đa " + TOI_DA_PH + ")");
    if (PHs.includes(nguoiId)) throw new Error("Người này đã phối hợp");
    await themPhoiHop(id, nguoiId);
  }
  var boPH = (id, nguoiId) => boPhoiHop(id, nguoiId);
  async function xoa(id) {
    if (!await xoaViec(id)) throw new Error("Không xóa được: chỉ người giao việc được xóa");
  }
  var kyAnh2 = (paths) => kyAnh(paths);
  var kyTep2 = (p, t) => kyTep(p, t);
  var kyTepVbd2 = (p, t) => kyTepVbd(p, t);
  var tenTepVbd = (t) => /\.[a-z0-9]{2,5}$/i.test(t.file_ten || "") ? t.file_ten : (t.file_ten || "tep") + ((t.file_path || "").match(/\.[a-z0-9]{2,5}$/i) || [""])[0];
  var kyHieuVbd = (b) => [b.hinh_thuc, b.so_ky_hieu].filter(Boolean).join(" ") + (b.so_den ? " · Số đến " + b.so_den + "/" + b.nam : "");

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

  // src/viec/giao_dien.js
  var me = () => app().me;
  var ten = (id) => app().ten(id);
  var conMoi = (l) => l === app().luot();
  var thietBi = () => ({ uid: app().uid, layViTri: app().viTri, nen: app().nen });
  var veHan = (h) => `Hạn <b class="han-ct">${h.chu}</b>${h.con ? ` <span class="tag han-${h.muc || "thuong"}">${h.con}</span>` : ""}`;
  var laLanhDao2 = () => laLanhDao(me());
  var chonXem = (cur) => !laLanhDao2() ? "" : `<div class="chon2" role="tablist" aria-label="Xem việc">` + [["toi", "Việc được giao"], ["giao", "Việc đã giao"]].map(([k, t]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-xem="${k}">${t}</button>`).join("") + `</div>`;
  var ganChonXem = (cur) => $$("[data-xem]").forEach((b) => b.onclick = () => {
    if (b.dataset.xem !== cur) app().veTab(b.dataset.xem);
  });
  var dsThe = (ds, trong) => ds.length ? `<div class="ds">${ds.join("")}</div>` : `<div class="ds"><div class="ds-trong">${trong}</div></div>`;
  var ghiLoc = (hien, xa) => `${hien} việc${xa ? `, còn ${xa} việc ở danh sách theo năm` : ""}`;
  var daiSo = (o) => `<div class="kpi">${o.map(([n, nhan, lop]) => `<div class="${lop}"><b>${n}</b><span>${nhan}</span></div>`).join("")}</div>`;
  var soDem = (d) => daiSo([[d.qua, "QUÁ HẠN", "r"], [d.homNay, "HẠN HÔM NAY", "a"], [d.mo, "ĐANG XỬ LÝ", ""]]);
  var thanhTrang = (t) => t.soTrang < 2 ? "" : `<div class="trang-ds"><button type="button" class="sec" data-tr="-1"${t.trang < 2 ? " disabled" : ""}>Trước</button><span>Trang ${t.trang}/${t.soTrang}</span><button type="button" class="sec" data-tr="1"${t.trang >= t.soTrang ? " disabled" : ""}>Sau</button></div>`;
  function veGan(o, ds, trong, veThe, trang = 1) {
    if (!o) return;
    const t = catTrang(ds, trang, TOI_DA_THE);
    o.innerHTML = dsThe(t.ds.map(veThe), trong) + thanhTrang(t);
    o.querySelectorAll(".vr[data-id]").forEach((c) => c.onclick = () => chiTiet(c.dataset.id));
    o.querySelectorAll("[data-tr]").forEach((n) => n.onclick = () => veGan(o, ds, trong, veThe, t.trang + +n.dataset.tr));
  }
  var gan = () => $$(".card[data-id],.vr[data-id]").forEach((c) => c.onclick = () => chiTiet(c.dataset.id));
  async function dsToi(san, lang) {
    const l = app().luot();
    if (!san && !lang) khung().innerHTML = "Đang tải…";
    try {
      const pst = app().push.trangThai();
      const s = await moDanhSach("toi", san);
      if (!san) app().luuKhoi({ viec: s.tho.viec, ph: s.tho.ph, gh: s.tho.gh || [] });
      if (!conMoi(l) || !khung()) return;
      const { sap, xa } = locGan(s.mo, 3);
      const kpi = `<div class="hero"><b>${ngayHomNay()}</b></div>` + chonXem("toi") + soDem(dem(s.mo));
      const theBat = await app().push.the(pst);
      if (!conMoi(l) || !khung()) return;
      khung().innerHTML = `<div class="hai"><div>${theBat}${kpi}<div class="muc"><b>Sắp đến hạn</b><span>${ghiLoc(sap.length, xa)}</span></div><div id="gan"></div></div><div id="bnam"></div></div>`;
      veGan($("#gan"), sap, "Không có việc đến hạn trong 3 ngày tới.", (v) => app().the({ ...v, ben: v.ph ? "Phối hợp, chủ trì: " + ten(v.nguoi_nhan) : v.tu_giao ? "Tự giao" : "Người giao: " + ten(v.nguoi_giao) + (laViecKhoa(v) ? " · Giao " + (v.khoa_nhan_ten || "khoa/phòng") : "") }));
      gan();
      ganChonXem("toi");
      app().push.gan();
      veBangNam("toi", s.ca);
    } catch (e) {
      if (lang) throw e;
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e);
    }
  }
  async function dsGiao() {
    const l = app().luot();
    khung().innerHTML = "Đang tải…";
    try {
      const s = await moDanhSach("giao");
      if (!conMoi(l) || !khung()) return;
      const con = s.ca.filter((v) => v.trang_thai !== "da_dong"), { sap, xa } = locGan(con, 7);
      khung().innerHTML = `<div class="hai"><div>` + chonXem("giao") + soDem(dem(con)) + `<div class="muc"><b>Sắp đến hạn</b><span>${ghiLoc(sap.length, xa)}</span></div><div id="gan"></div></div><div id="bnam"></div></div>`;
      veGan($("#gan"), sap, "Không có việc đến hạn trong 7 ngày tới.", (v) => app().the({ ...v, ben: nhanNoiNhan(v) + tenNoiNhan(v, ten) }));
      gan();
      ganChonXem("giao");
      veBangNam("giao", s.ca);
    } catch (e) {
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e);
    }
  }
  function veBangNam(pv, ca) {
    const o = $("#bnam");
    if (!o) return;
    const loc = { nam: null, tu: "", tt: "", trang: 1 }, l = app().luot();
    let lan = 0, cho = 0;
    o.innerHTML = `<div class="muc"><b>Danh sách việc theo năm</b><span class="mut" id="bnamdem"></span>
    <select id="nnam" aria-label="Chọn năm"></select></div>
    <div class="loc-viec"><input id="tviec" type="search" enterkeyhint="search" autocomplete="off" placeholder="Tìm theo tên việc, người thực hiện" aria-label="Tìm việc">
    <select id="lttv" aria-label="Lọc theo tình trạng">${LOC_TT.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div>
    <div id="bnamds"><div class="ds"><div class="ds-trong">Đang tải…</div></div></div>`;
    const vung = o.querySelector("#bnamds");
    const veDs = async () => {
      const so = ++lan;
      let b;
      try {
        b = await moTrangNam(pv, loc, ca, ten);
      } catch (e) {
        if (so === lan && conMoi(l) && vung.isConnected) vung.innerHTML = baoLoi(e);
        return;
      }
      if (so !== lan || !conMoi(l) || !vung.isConnected) return;
      loc.nam = b.nam;
      loc.trang = b.trang;
      o.querySelector("#nnam").innerHTML = b.nams.map((y) => `<option value="${y}" ${y === b.nam ? "selected" : ""}>${y}</option>`).join("");
      const dangLoc = !!(loc.tu.trim() || loc.tt);
      o.querySelector("#bnamdem").textContent = dangLoc ? `Tìm thấy ${b.tong}/${b.tongNam} việc` : `${b.tongNam} việc${b.mo ? ", " + b.mo + " chưa hoàn thành" : ""}`;
      vung.innerHTML = b.ds.length ? `<div class="ds"><table class="tb tb-nam"><thead><tr><th>STT</th><th>Nội dung</th><th>Hạn hoàn thành</th><th>Tình trạng</th></tr></thead><tbody>${b.ds.map((v, i) => `<tr data-id="${v.id}"><td>${b.tu + i + 1}</td><td>${esc(v.tieu_de)}${v.ph ? ' <span class="mut">(phối hợp)</span>' : ""}${pv === "giao" ? `<div class="mut">${esc(tenNoiNhan(v, ten))}</div>` : ""}</td><td class="han${qua(v) ? " qua" : ""}">${v.han ? app().dmy(new Date(v.han)) : "Chưa có hạn"}</td><td class="mut">${esc(app().nhanGon(v))}${v.ghCho ? ' <span class="tag amb">Đề nghị gia hạn</span>' : ""}</td></tr>`).join("")}</tbody></table></div>${thanhTrang(b)}` : `<div class="ds"><div class="ds-trong">${b.tongNam ? "Không có việc phù hợp điều kiện tìm." : "Năm này chưa có việc."}</div></div>`;
      vung.querySelectorAll("tr[data-id]").forEach((r) => r.onclick = () => chiTiet(r.dataset.id));
      vung.querySelectorAll("[data-tr]").forEach((n) => n.onclick = () => {
        loc.trang += +n.dataset.tr;
        veDs();
      });
    };
    veDs();
    o.querySelector("#nnam").onchange = (e) => {
      loc.nam = +e.target.value;
      loc.trang = 1;
      veDs();
    };
    o.querySelector("#tviec").oninput = (e) => {
      loc.tu = e.target.value;
      loc.trang = 1;
      clearTimeout(cho);
      cho = setTimeout(veDs, 300);
    };
    o.querySelector("#lttv").onchange = (e) => {
      loc.tt = e.target.value;
      loc.trang = 1;
      veDs();
    };
  }
  function oChonPH(box, ds, loaiTru, khoa, chon) {
    const ks = dsKhoaPH(ds, loaiTru);
    box.innerHTML = `<select id="phk" aria-label="Khoa/phòng của người phối hợp"><option value="">Chọn khoa/phòng…</option>${ks.map((k2) => `<option value="${esc(k2.ten)}">${esc(k2.ten)} (${k2.so})</option>`).join("")}</select><select id="phn" aria-label="Người phối hợp" style="margin-top:6px" disabled><option value="">Chọn khoa/phòng trước</option></select>`;
    const k = box.querySelector("#phk"), n = box.querySelector("#phn");
    const veNguoi = () => {
      const ng = nguoiTrongKhoa(ds, k.value, loaiTru);
      n.innerHTML = `<option value="">${k.value ? "Chọn người (" + ng.length + ")…" : "Chọn khoa/phòng trước"}</option>` + ng.map((u) => `<option value="${u.id}">${esc(u.ho_ten)}${u.chuc_vu ? " · " + esc(u.chuc_vu) : ""}</option>`).join("");
      n.disabled = !k.value;
    };
    if (khoa && ks.some((x) => x.ten === khoa)) k.value = khoa;
    veNguoi();
    k.onchange = veNguoi;
    n.onchange = () => {
      if (n.value) chon(n.value, k.value, n);
    };
  }
  async function formViec() {
    const l = app().luot(), m = me();
    khung().innerHTML = "Đang tải…";
    let F0;
    try {
      F0 = await moForm();
    } catch (e) {
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e);
      return;
    }
    if (!conMoi(l) || !khung()) return;
    const ds = F0.nguoi, LV = F0.loai, nv = !laLanhDao(m), KS = F0.khoa, LD = F0.lanhDao, KH = [];
    let cheDo = F0.giaoKhoa ? "khoa" : "nguoi";
    const oKhoa = !F0.giaoKhoa ? "" : `<div class="f r2"><label>Giao cho</label><div class="chon2" role="tablist" aria-label="Giao cho">${[["khoa", "Khoa/phòng"], ["nguoi", "Một người"]].map(([k, t]) => `<button type="button" role="tab" data-gc="${k}">${t}</button>`).join("")}</div></div>
  <div class="f r2" id="khbox"><label>Khoa/phòng nhận việc</label><label class="o-tick o-tv"><input id="kall" type="checkbox"> Tất cả khoa/phòng</label>
  <div class="ds-tick">${KS.map((k) => `<label class="o-tick"><input type="checkbox" data-k="${k.id}"> ${esc(k.ten)}</label>`).join("")}</div>
  <div class="mut" id="kln">${esc(tomTatNhanKhoa(LD, KS, KH))}</div><div class="mut">Lãnh đạo khoa/phòng theo chức danh thấy việc, cập nhật tiến độ và báo hoàn thành. Chọn nhiều khoa/phòng thì mỗi nơi nhận một việc riêng.</div></div>`;
    khung().innerHTML = `<div class="card fgiao"><div class="f r2"><label>Tên công việc</label><input id="tt"></div><div class="f r2"><label>Nội dung</label><textarea id="ms"></textarea></div>
  ${oKhoa}<div class="f" id="nnbox"><label>Người chủ trì${nv ? "" : " (trong phạm vi khoa/phòng được phụ trách)"}</label>
  <input id="nq" placeholder="Tìm theo tên" autocomplete="off"><select id="nn"></select><div id="pcb" class="mut" style="margin-top:6px"></div></div>
  ${nv ? "" : `<div class="f r2" id="phbox"><label>Người phối hợp (không bắt buộc, tối đa ${TOI_DA_PH})</label><div id="phc"></div><div id="phds" class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"></div><div class="mut">Người chủ trì báo hoàn thành. Người phối hợp xem việc và gửi ghi chú, ảnh, tệp.</div></div>`}
  <div class="f"><label>Hạn hoàn thành</label><input id="han" type="datetime-local"><div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${[["17:00 hôm nay", 0], ["Ngày mai", 1], ["3 ngày", 3], ["1 tuần", 7], ["1 tháng", 30]].map((x) => `<button type="button" class="sec" data-hn="${x[1]}" style="padding:6px 10px">${x[0]}</button>`).join("")}</div></div>
  <div class="f"><label>Mức độ ưu tiên</label><select id="ut"><option value="1">Bình thường</option><option value="2">Gấp</option><option value="0">Thấp</option></select></div>
  <div class="f"><label>Loại việc</label><select id="lcv"></select><div class="mut" id="lcvb"></div></div>
  <div class="f r2"><label>Tệp đính kèm Word, Excel, PDF (không bắt buộc, tối đa 25 MB)</label><input id="tepg" type="file" accept=".doc,.docx,.xls,.xlsx,.pdf"></div>
  <div class="f r2"><button class="full" id="g"><i class="ic" data-i="gui"></i> Giao việc</button><p class="mut" id="loi"></p></div></div>`;
    const pcb = async () => {
      const id = $("#nn").value, el = $("#pcb");
      if (!el) return;
      if (!id || id === m.id) {
        el.textContent = "";
        return;
      }
      const n = await soMayPush2(id).catch(() => null);
      if (!$("#nn") || $("#nn").value !== id) return;
      el.innerHTML = n > 0 ? '<i class="ic" data-i="chuong"></i> Đã bật nhận thông báo (' + n + " thiết bị)" : '<span style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Chưa bật nhận thông báo trên thiết bị: người này không nhận được tin báo ngay. Bật tại mục Tài khoản, nút Bật thông báo.</span>';
    };
    const dien = (q) => {
      const ls = locNguoi(ds, q), kt = khoaNgan;
      $("#nn").innerHTML = ls.map((u) => `<option value="${u.id}" ${u.id === m.id ? "selected" : ""}>${esc(u.ho_ten)}${u.id === m.id ? " (tự giao)" : ""}${kt(u) ? " · " + esc(kt(u)) : ""}</option>`).join("") || '<option value="">Không tìm thấy</option>';
      if (q && ls.length) $("#nn").value = ls[0].id;
    };
    const g = nhomLoai(LV);
    $("#lcv").innerHTML = '<option value="">Chưa phân loại</option>' + Object.keys(g).map((n) => `<optgroup label="${esc(n)}">${g[n].map((x) => `<option value="${x.id}">${esc(x.ten)}</option>`).join("")}</optgroup>`).join("");
    $("#lcv").onchange = () => {
      const x = LV.find((y) => String(y.id) === $("#lcv").value), B2 = buocTuLoai(x) || [];
      $("#lcvb").innerHTML = B2.length ? "Quy trình " + B2.length + " bước: " + B2.map((b, i) => i + 1 + ". " + esc(b.ten)).join("; ") : "";
    };
    $$("[data-hn]").forEach((b) => b.onclick = () => {
      $("#han").value = hanSau(+b.dataset.hn);
    });
    $("#han").value = hanSau(1);
    const PH = [], tenU = (id) => (ds.find((u) => u.id === id) || {}).ho_ten || ten(id);
    let khPH = "";
    const vePH = () => {
      const c = $("#phc");
      if (!c) return;
      const nn = $("#nn").value, i = PH.indexOf(nn);
      if (i >= 0) PH.splice(i, 1);
      if (duPH(PH)) c.innerHTML = `<div class="mut">Đã đủ ${TOI_DA_PH} người phối hợp. Bỏ bớt một người để thêm người khác.</div>`;
      else oChonPH(c, ds, [m.id, nn, ...PH], khPH, (id, kh) => {
        khPH = kh;
        if (!PH.includes(id)) PH.push(id);
        vePH();
      });
      $("#phds").innerHTML = PH.map((id) => `<button type="button" class="sec" data-bph="${id}" style="padding:4px 10px">${esc(tenU(id))} ✕</button>`).join("");
      $$("[data-bph]").forEach((b) => b.onclick = () => {
        PH.splice(PH.indexOf(b.dataset.bph), 1);
        vePH();
      });
    };
    dien("");
    $("#nq").oninput = () => {
      dien($("#nq").value);
      pcb();
      vePH();
    };
    $("#nn").onchange = () => {
      pcb();
      vePH();
    };
    pcb();
    vePH();
    const veCheDo = () => {
      $$("[data-gc]").forEach((b) => {
        const on = b.dataset.gc === cheDo;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", on);
      });
      if ($("#khbox")) $("#khbox").hidden = cheDo !== "khoa";
      $("#nnbox").hidden = cheDo === "khoa";
      if ($("#phbox")) $("#phbox").hidden = cheDo === "khoa";
    };
    const veKhoa = () => {
      $("#kln").textContent = tomTatNhanKhoa(LD, KS, KH);
      $("#kall").checked = KS.length > 0 && KH.length === KS.length;
    };
    $$("[data-gc]").forEach((b) => b.onclick = () => {
      cheDo = b.dataset.gc;
      veCheDo();
    });
    $$("[data-k]").forEach((c) => c.onchange = () => {
      datKhoa(KH, c.dataset.k, c.checked);
      veKhoa();
    });
    if ($("#kall")) $("#kall").onchange = () => {
      const co = $("#kall").checked;
      $$("[data-k]").forEach((c) => {
        c.checked = co;
        datKhoa(KH, c.dataset.k, co);
      });
      veKhoa();
    };
    veCheDo();
    $("#g").onclick = async () => {
      const nut = $("#g");
      if (nut.disabled) return;
      const tep = $("#tepg").files[0] || null, lt = app().tep.kiem(tep);
      if (lt) return $("#loi").textContent = lt;
      const F = { tt: $("#tt").value.trim(), ms: $("#ms").value || null, nn: $("#nn").value, han: $("#han").value, ut: +$("#ut").value, lcv: $("#lcv").value, ph: PH.slice(), ...cheDo === "khoa" ? { kh: KH.slice() } : {} };
      const loi = kiemForm(F);
      if (loi) return $("#loi").textContent = loi;
      app().ban(nut);
      try {
        const bao = await giao(F, tep, LV, app().uid, tep ? app().tep.MIME[app().tep.duoi(tep.name)] : null, app().tep.duoi);
        toast(bao);
        app().veTab(F.kh ? "giao" : "toi");
      } catch (e) {
        if (nut.isConnected) app().ban(nut, false);
        const el = $("#loi");
        if (el) el.textContent = "Không giao được: " + (e.message || e);
      }
    };
  }
  function theVanBan(v, nhap, q) {
    if (!q.soanVB && !(nhap || []).length) return "";
    const dong = (nhap || []).map((n) => `<div class="tlm"><b>${esc(n.ten_file || n.ve_viec || "Văn bản")}</b>
    <div class="mut">${esc(ten(n.nguoi_id))} · ${app().fmt(n.sua_luc)}${n.ten_file ? "" : " · chưa dựng Word"}</div>
    <div>${n.ten_file ? `<a href="#" data-tnhap="${n.id}"><i class="ic" data-i="tai-ve"></i> Tải Word</a>` : ""}${q.soanVB && n.nguoi_id === me().id ? `${n.ten_file ? " · " : ""}<a href="#" data-snhap="${n.id}"><i class="ic" data-i="soan"></i> Sửa</a>` : ""}</div></div>`).join("");
    return `<div class="card"><label>Văn bản</label>${dong || '<p class="mut">Chưa có văn bản soạn từ công việc này.</p>'}
    ${q.soanVB ? '<button class="sec full" id="soanvb" style="margin-top:8px"><i class="ic" data-i="soan"></i> Soạn văn bản</button>' : ""}</div>`;
  }
  function theVbd(b) {
    if (!b) return "";
    const tep = (b.tep || []).map((t, k) => {
      const n = tenTepVbd(t);
      return `<div class="vbd-tep"><a href="#" data-vxem="${k}">${app().tep.bieuTuong(n)} ${esc(n)}</a> <a href="#" class="mut" data-vtai="${esc(t.file_path)}" data-xt="${esc(n)}"><i class="ic" data-i="tai-ve"></i> Tải bản gốc</a></div>`;
    }).join("");
    return `<div class="card"><label>Văn bản đến</label><div class="mut">${esc(kyHieuVbd(b))}</div><div>${esc(b.trich_yeu)}</div>${tep}
    <a href="#" data-vbd="${b.id}"><i class="ic" data-i="xem"></i> Quá trình xử lý văn bản</a></div>`;
  }
  var chiTiet = (id) => app().moMan(() => veChiTiet(id));
  var tepLink = (p, t) => `<a href="#" data-tai="${esc(p)}" data-xt="${esc(t || "")}">${app().tep.bieuTuong(t)} ${esc(t || "Tệp đính kèm")}</a> · <a href="#" data-xp="${esc(p)}" data-xt="${esc(t || "")}"><i class="ic" data-i="xem"></i> Xem</a>`;
  async function veChiTiet(id) {
    const l = app().luot();
    let d;
    try {
      d = await moChiTiet(id);
    } catch (_) {
      d = null;
    }
    if (!conMoi(l) || !khung()) return;
    if (!d) {
      khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button><p class="mut" style="margin-top:10px">Không mở được công việc. Kiểm tra kết nối mạng; hoặc việc đã bị xóa, không còn quyền xem.</p>';
      $("#lui").onclick = app().quayLai;
      return;
    }
    const { v, cn, PHs, GH, q, nhap, vbd } = d, m = me(), B2 = dsBuoc(v), iB = B2 ? buocDang(B2) : -1, fmt = app().fmt, tag = app().tag;
    const thanhBuoc = !B2 ? "" : `<div class="card bsteps">${B2.map((b, i) => `<div class="bs ${b.xong ? b.bo_qua ? "bqua" : "xong" : i === iB ? "dang" : ""}" data-bs="${i}"><i>${b.xong ? b.bo_qua ? "–" : "✓" : i + 1}</i><span>${esc(b.ten)}</span>${b.luc ? `<small>${fmt(b.luc)}${b.boi ? " · " + esc(ten(b.boi)) : ""}</small>` : ""}${b.ghi ? `<small>${esc(b.ghi)}</small>` : ""}</div>`).join("")}</div>`;
    const cardBuoc = !B2 ? "" : iB >= B2.length ? `<div class="card" style="border-left:4px solid #15803d"><b>Đã hoàn thành ${B2.length} bước.</b> <span class="mut">${v.trang_thai === "da_dong" ? "Việc đã hoàn thành." : "Chờ người giao xác nhận hoàn thành."}</span></div>` : `<div class="card bnow"><div class="mut">Bước ${iB + 1}/${B2.length}</div><h3>${esc(B2[iB].ten)}</h3>${B2[iB].goi_y ? `<p class="mut">${esc(B2[iB].goi_y)}</p>` : ""}
      ${q.duocLam ? `
      <label>Kết quả thực hiện (không bắt buộc)</label><textarea id="bgc" rows="2"></textarea>
      <label><i class="ic" data-i="dinh-kem"></i> Hồ sơ kèm theo</label><input id="bdk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
      <button class="full" id="bxong">Hoàn thành bước${iB + 1 < B2.length ? ", chuyển bước " + (iB + 2) : ", báo hoàn thành"}</button>
      <button class="sec" id="bbo" style="width:100%;margin-top:6px">Bỏ qua bước</button>` : `<p class="mut">Chỉ ${laViecKhoa(v) ? "lãnh đạo khoa/phòng nhận việc" : "người chủ trì"} hoặc người giao việc cập nhật được bước.</p>`}</div>`;
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><h3>${esc(v.tieu_de)}</h3>${tag(v.trang_thai)}<p>${esc(v.mo_ta || "")}</p>
  <div class="mut">Người giao: ${esc(ten(v.nguoi_giao))}<br>${nhanNoiNhan(v)}${esc(tenNoiNhan(v, ten))}${v.han ? "<br>" + veHan(moTaHan(v)) : '<br><b style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Chưa có hạn hoàn thành</b>'}${q.doiHan ? ` · <a href="#" id="dhan"><i class="ic" data-i="cho"></i> ${v.han ? "Đổi" : "Đặt"} hạn</a><div id="hanbox" style="display:none;margin-top:6px"><input id="han2" type="datetime-local" aria-label="Hạn hoàn thành"> <button class="sec" id="luuhan">Lưu hạn</button></div>` : ""}${q.xinGiaHan ? ` · <a href="#" id="xgh"><i class="ic" data-i="cho"></i> Đề nghị gia hạn</a>` : ""}</div>${v.file_path ? `<p>${tepLink(v.file_path, v.file_ten)}</p>` : ""}</div>
  ${theVbd(vbd)}${thanhBuoc}${cardBuoc}${theVanBan(v, nhap, q)}
  ${q.capNhat ? `<div class="card"><label>Cập nhật tiến độ</label><select id="st" aria-label="Tình trạng"><option value="">Giữ nguyên tình trạng</option>${q.opts.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select>
  <label>Ghi chú</label><textarea id="gc"></textarea><label><i class="ic" data-i="dinh-kem"></i> Ảnh hoặc tệp Word, Excel, PDF (tối đa 25 MB)</label><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
  <button class="full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button><p class="mut">Vị trí chỉ ghi nhận khi báo hoàn thành.</p></div>` : ""}
  ${q.ghiThemBuoc ? `<div class="card"><label>Ghi chú, hồ sơ bổ sung</label><textarea id="gc" rows="2"></textarea><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf"><button class="sec full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button></div>` : ""}
  <div class="timeline">${cn.map((c) => `<div class="it"><b>${esc(ten(c.nguoi_id))}</b> <span class="mut">${fmt(c.gio_bam)}</span> ${c.trang_thai ? tag(c.trang_thai) : ""}<div>${esc(c.ghi_chu || "")}</div>${c.anh_path ? `<img data-anh="${c.id}" alt="Ảnh hiện trường" loading="lazy" decoding="async" width="320" height="240" style="background:var(--line,#ddd)">` : ""}${c.file_path ? `<div>${tepLink(c.file_path, c.file_ten)}</div>` : ""}${c.co_vi_tri ? app().bando(c) : `<div class="mut" style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Không có vị trí${c.vi_tri_loi ? ": " + esc(c.vi_tri_loi) : ""}</div>`}</div>`).join("") || '<p class="mut">Chưa có cập nhật.</p>'}</div>`;
    const the1 = () => khung().querySelector(".card");
    const moVB = (f) => app().moMan(() => app().moTep(["vanban.js"], () => f(window.VANBAN)));
    if ($("#soanvb")) $("#soanvb").onclick = () => moVB((VB) => VB.soanChoViec({ id: v.id, tieu_de: v.tieu_de }));
    $$("[data-snhap]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      moVB((VB) => VB.soanChoViec({ id: v.id, tieu_de: v.tieu_de }, a.dataset.snhap));
    });
    $$("[data-tnhap]").forEach((a) => a.onclick = async (e) => {
      e.preventDefault();
      if (a.getAttribute("aria-busy")) return;
      a.setAttribute("aria-busy", "true");
      const r = await taiVanBan2(a.dataset.tnhap);
      a.removeAttribute("aria-busy");
      if (r.loi || !r.url) return toast(r.loi || "Không tải được file Word");
      app().taiVe(r.url, r.ten);
    });
    if (q.xoa) {
      const nk = cn.filter((c) => c.nguoi_id !== m.id).length;
      khung().insertAdjacentHTML("beforeend", `<button class="full dng" id="xoa" style="margin-top:10px"><i class="ic" data-i="xoa"></i> Xóa công việc${laQuanTri(m) && v.nguoi_giao !== m.id ? " (quản trị)" : ""}</button>`);
      $("#xoa").onclick = async () => {
        if (!confirm("Xóa công việc và toàn bộ lịch sử cập nhật? Không khôi phục được." + (nk ? "\n\nCó " + nk + " cập nhật của người khác sẽ bị xóa theo." : ""))) return;
        app().ban($("#xoa"));
        try {
          await xoa(id);
          toast("Đã xóa công việc");
          app().ve();
        } catch (e) {
          toast(e.message || "Không xóa được");
          if ($("#xoa")) app().ban($("#xoa"), false);
        }
      };
    }
    const hanChu = (h) => moTaHan({ han: h, trang_thai: "da_dong" }).chu;
    if (GH.length || q.xinGiaHan) {
      const g = q.ghCho, cu = GH.filter((x) => x !== g);
      const theGH = (g ? `<b>Đề nghị gia hạn đến ${hanChu(g.han_de_nghi)}</b><div class="mut">${esc(ten(g.nguoi_xin))}, ${fmt(g.tao_luc)}. Lý do: ${esc(g.ly_do)}</div>` + (q.duyetGiaHan ? `<label for="ghyk">Ý kiến (bắt buộc khi không đồng ý)</label><textarea id="ghyk" rows="2"></textarea>
        <button class="full" id="ghdy">Đồng ý gia hạn</button><button class="sec" id="ghtc" style="width:100%;margin-top:6px">Không đồng ý</button>` : q.rutGiaHan ? `<p class="mut">Chờ ${esc(ten(v.nguoi_giao))} duyệt.</p><button class="sec" id="ghrut">Rút đề nghị</button>` : `<p class="mut">Chờ người giao duyệt.</p>`) : "") + (q.xinGiaHan ? `<div id="ghbox" style="display:none"><b>Đề nghị gia hạn</b><label for="ghhan">Hạn đề nghị</label><input id="ghhan" type="datetime-local">
        <label for="ghld">Lý do</label><textarea id="ghld" rows="2"></textarea><button class="full" id="ghgui">Gửi đề nghị</button></div>` : "") + (cu.length ? `<div class="mut" style="margin-top:6px">${cu.map((x) => `Gia hạn đến ${hanChu(x.han_de_nghi)}: ${TEN_GH[x.trang_thai] || x.trang_thai}${x.y_kien ? ". Ý kiến: " + esc(x.y_kien) : ""}`).join("<br>")}</div>` : "");
      const an = !g && !cu.length;
      khung().querySelector(".card").insertAdjacentHTML("afterend", `<div class="card" id="giahan" style="${an ? "display:none;" : ""}${g && q.duyetGiaHan ? "border:2px solid var(--amb,#b45309)" : ""}">${theGH}</div>`);
      const lamGH = async (nut, viecLam, bao) => {
        if (nut.disabled) return;
        app().ban(nut);
        try {
          await viecLam();
          toast(bao);
          veChiTiet(id);
        } catch (e) {
          if (nut.isConnected) app().ban(nut, false);
          toast(e.message || "Không gửi được");
        }
      };
      if ($("#xgh")) $("#xgh").onclick = (e) => {
        e.preventDefault();
        $("#giahan").style.display = "";
        $("#ghbox").style.display = "block";
        $("#ghhan").value = oNgayGio(new Date(Math.max(Date.parse(v.han), Date.now()) + NGAY).toISOString());
        $("#ghld").focus();
      };
      if ($("#ghgui")) $("#ghgui").onclick = () => {
        const han = $("#ghhan").value, ld = $("#ghld").value;
        lamGH($("#ghgui"), () => xinGiaHan2(v, han, ld), "Đã gửi đề nghị gia hạn đến " + ten(v.nguoi_giao));
      };
      if ($("#ghdy")) $("#ghdy").onclick = () => {
        const yk = $("#ghyk").value;
        lamGH($("#ghdy"), () => duyetGiaHan2(g.id, true, yk), "Đã đồng ý gia hạn");
      };
      if ($("#ghtc")) $("#ghtc").onclick = () => {
        const yk = $("#ghyk").value;
        lamGH($("#ghtc"), () => duyetGiaHan2(g.id, false, yk), "Đã gửi ý kiến không đồng ý");
      };
      if ($("#ghrut")) $("#ghrut").onclick = () => {
        if (confirm("Rút đề nghị gia hạn?")) lamGH($("#ghrut"), () => huyGiaHan2(g.id), "Đã rút đề nghị gia hạn");
      };
    }
    $("#lui").onclick = app().quayLai;
    if (PHs.length || q.suaPH) {
      const them = q.suaPH ? duPH(PHs) ? `<div class="mut" style="margin-top:6px">Đã đủ ${TOI_DA_PH} người phối hợp. Bỏ bớt một người để thêm người khác.</div>` : `<button type="button" class="sec" id="phth" style="width:auto;margin-top:8px">+ Thêm người phối hợp</button><div id="phchon" style="margin-top:6px"></div>` : "";
      the1().insertAdjacentHTML("beforeend", `<div class="mut" id="phx" style="margin-top:6px"><b>Phối hợp:</b> ${PHs.length ? PHs.map((p) => esc(ten(p)) + (q.suaPH ? ` <a href="#" data-xph="${p}" aria-label="Bỏ ${esc(ten(p))}">✕</a>` : "")).join(", ") : "chưa có"}${them}</div>`);
      $$("[data-xph]").forEach((a) => a.onclick = async (e) => {
        e.preventDefault();
        if (!confirm("Bỏ " + ten(a.dataset.xph) + " khỏi danh sách phối hợp?")) return;
        try {
          await boPH(id, a.dataset.xph);
          toast("Đã bỏ người phối hợp");
          veChiTiet(id);
        } catch (er) {
          toast("Không bỏ được: " + er.message);
        }
      });
      if ($("#phth")) $("#phth").onclick = async () => {
        const b = $("#phth"), l2 = app().luot();
        b.disabled = true;
        b.textContent = "Đang tải danh sách…";
        let ds;
        try {
          ds = await moChonPH();
        } catch (er) {
          if (b.isConnected) {
            b.disabled = false;
            b.textContent = "+ Thêm người phối hợp";
          }
          return toast("Không tải được danh sách: " + er.message);
        }
        if (!conMoi(l2) || !$("#phchon")) return;
        b.remove();
        oChonPH($("#phchon"), ds, [v.nguoi_nhan, v.nguoi_giao, ...PHs], "", async (n, _kh, s2) => {
          const tenN = (ds.find((u) => u.id === n) || {}).ho_ten || ten(n);
          s2.disabled = true;
          try {
            await themPH(id, n, PHs);
            toast("Đã thêm " + tenN + " và gửi thông báo");
            veChiTiet(id);
          } catch (er) {
            toast("Không thêm được: " + er.message);
            if (s2.isConnected) {
              s2.disabled = false;
              s2.value = "";
            }
          }
        });
      };
    }
    if (q.xacNhan) {
      the1().insertAdjacentHTML("afterend", `<div class="card" style="border:2px solid #2e7d4f"><b>${esc(tenNoiNhan(v, ten))} đã báo hoàn thành, chờ xác nhận.</b>
      <button class="full" id="xnd">Xác nhận hoàn thành</button><button class="sec" id="xnl" style="width:100%;margin-top:6px"><i class="ic" data-i="hoan-tac"></i> Yêu cầu làm lại</button></div>`);
      const chot = async (tt, gc) => {
        const nut = [$("#xnd"), $("#xnl")];
        nut.forEach((b) => b.disabled = true);
        if (!await chotViec(id, tt, gc, app().uid)) {
          nut.forEach((b) => b && (b.disabled = false));
          return toast("Chưa gửi được. Xem lý do ở dòng trạng thái góc trên bên phải.");
        }
        toast(tt === "da_dong" ? "Đã xác nhận hoàn thành" : "Đã yêu cầu làm lại");
        if (tt === "da_dong") app().ve();
        else veChiTiet(id);
      };
      $("#xnd").onclick = () => chot("da_dong", "Xác nhận hoàn thành");
      $("#xnl").onclick = () => {
        const g = prompt("Nội dung cần làm lại:");
        if (g === null) return;
        chot("dang_lam", g.trim() || "Yêu cầu làm lại");
      };
    }
    if (q.nhanViec) nhanViec(id, thietBi()).then((r) => {
      if (r && conMoi(l)) toast("Đã báo nhận việc đến " + ten(v.nguoi_giao));
    }, () => {
    });
    const lamBuoc2 = async (bo) => {
      const nut = [$("#bxong"), $("#bbo")];
      if (nut.some((x) => x && x.disabled)) return;
      nut.forEach((x) => x && (x.disabled = true));
      const ghi = $("#bgc").value, f = $("#bdk").files[0] || null;
      try {
        toast(await lamBuoc(v, bo, ghi, f, thietBi()));
        veChiTiet(id);
      } catch (e) {
        nut.forEach((x) => x && x.isConnected && (x.disabled = false));
        toast(e.message.startsWith("Bỏ qua") ? e.message : "Không lưu được: " + e.message);
      }
    };
    if ($("#bxong")) $("#bxong").onclick = () => lamBuoc2(false);
    if ($("#bbo")) $("#bbo").onclick = () => lamBuoc2(true);
    $$("[data-xp]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      app().xemTep(a.dataset.xp, a.dataset.xt, id);
    });
    $$("[data-vxem]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      const t = (vbd.tep || [])[+a.dataset.vxem];
      app().moTep(["vanbanden.js"], () => window.VANBANDEN.xemTep(t));
    });
    $$("[data-vtai]").forEach((a) => a.onclick = async (e) => {
      e.preventDefault();
      const u = await kyTepVbd2(a.dataset.vtai, a.dataset.xt).catch(() => null);
      if (!u) return toast("Không tải được tệp");
      location.href = u;
    });
    $$("[data-vbd]").forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      app().moMan(() => app().moTep(["vanbanden.js"], () => window.VANBANDEN.veChiTiet(a.dataset.vbd)));
    });
    $$("[data-tai]").forEach((a) => a.onclick = async (e) => {
      e.preventDefault();
      if (a.getAttribute("aria-busy")) return;
      a.setAttribute("aria-busy", "true");
      const u = await kyTep2(a.dataset.tai, a.dataset.xt).catch(() => null);
      a.removeAttribute("aria-busy");
      if (!u) return toast("Không tải được tệp, thử lại");
      location.href = u;
    });
    const anh = cn.filter((c) => c.anh_path);
    if (anh.length) kyAnh2(anh.map((c) => c.anh_path)).then((ds) => {
      if (!conMoi(l)) return;
      ds.forEach((r, i) => {
        const im = r && r.signedUrl && document.querySelector('img[data-anh="' + anh[i].id + '"]');
        if (im) {
          im.src = r.signedUrl;
          im.removeAttribute("width");
          im.removeAttribute("height");
          im.style.background = "";
        }
      });
    }).catch(() => {
    });
    if ($("#gui")) $("#gui").onclick = () => guiCapNhat2(id);
    if ($("#dhan")) {
      $("#dhan").onclick = (e) => {
        e.preventDefault();
        $("#hanbox").style.display = "block";
        $("#han2").value = oNgayGio(v.han);
      };
      $("#luuhan").onclick = async () => {
        try {
          await doiHan2(id, $("#han2").value);
          toast("Đã lưu hạn hoàn thành");
          veChiTiet(id);
        } catch (e) {
          toast(/^(Chọn hạn|Hạn mới đã qua)/.test(e.message) ? e.message : "Không lưu được hạn: " + e.message);
        }
      };
    }
  }
  async function guiCapNhat2(id) {
    const b = $("#gui");
    const f = $("#dk").files[0] || null, st = $("#st"), gc = $("#gc");
    const lt = laAnh(f) ? null : app().tep.kiem(f);
    if (lt) return toast(lt);
    const o = { trangThai: st && st.value || null, ghiChu: gc && gc.value.trim() || null, f };
    if (!o.ghiChu && !f && !o.trangThai) return toast("Chưa nhập nội dung cập nhật");
    app().ban(b);
    try {
      toast(await capNhat(id, o, thietBi()));
    } catch (e) {
      toast(e.message || "Không gửi được");
    }
    if (b.isConnected) app().ban(b, false);
    veChiTiet(id);
  }
  window.VIEC = { dsToi, dsGiao, formViec, chiTiet, veChiTiet };
})();

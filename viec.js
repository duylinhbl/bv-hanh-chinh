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
    if (!r.error && r.data) return { viec: r.data.viec || [], ph: r.data.ph || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    let q = mayChu().from("viec").select("*").neq("trang_thai", "huy").order("han", { nullsFirst: false }).limit(500);
    if (pv === "toi") q = q.eq("nguoi_nhan", toiId);
    const [a, b] = await Promise.all([q, pv === "toi" ? mayChu().from("viec_phoi_hop").select("viec(*)").eq("nguoi_id", toiId) : { data: [] }]);
    return { viec: lay(a) || [], ph: b.error ? [] : (b.data || []).map((x) => x.viec) };
  }
  async function moViec(id) {
    const r = await mayChu().rpc("viec_mo", { p_id: id });
    if (!r.error && r.data) return { viec: r.data.viec || null, cn: r.data.cn || [], ph: r.data.ph || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [v, cn, ph] = await Promise.all([
      mayChu().from("viec").select("*").eq("id", id).maybeSingle(),
      mayChu().from("cap_nhat_hien_trang").select("*").eq("viec_id", id).order("gio_bam", { ascending: false }),
      mayChu().from("viec_phoi_hop").select("nguoi_id").eq("viec_id", id)
    ]);
    return { viec: v.data || null, cn: cn.data || [], ph: (ph.data || []).map((x) => x.nguoi_id) };
  }
  async function duLieuForm() {
    const r = await mayChu().rpc("viec_form");
    if (!r.error && r.data) return { nguoi: r.data.nguoi || [], loai: r.data.loai || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const [a, b] = await Promise.all([
      mayChu().from("nguoi_dung").select("id,ho_ten,chuc_vu,khoa_phong(ten)").eq("hoat_dong", true).order("ho_ten"),
      mayChu().from("loai_viec").select("id,nhom,ten,buoc,can_cu").eq("hoat_dong", true).order("thu_tu")
    ]);
    return { nguoi: lay(a) || [], loai: b.data || [] };
  }
  var giaoViec = (p) => mayChu().rpc("giao_viec", p).then(lay);
  var soMayPush = (nguoiId) => mayChu().rpc("so_may_push", { p_nguoi: nguoiId }).then(lay);
  async function taiTep(duongDan, tep, mime) {
    const { error } = await mayChu().storage.from(KHO).upload(duongDan, tep, { contentType: mime, upsert: true });
    if (error) throw error;
  }
  var boTepKhoiViec = (id) => mayChu().from("viec").update({ file_path: null, file_ten: null }).eq("id", id).then(lay);
  var doiHan = (id, han) => mayChu().from("viec").update({ han }).eq("id", id).then(lay);
  var luuBuoc = (id, buoc) => mayChu().from("viec").update({ cac_buoc: buoc }).eq("id", id).then(lay);
  var themPhoiHop = (id, nguoiId) => mayChu().from("viec_phoi_hop").insert({ viec_id: id, nguoi_id: nguoiId }).then(lay);
  var boPhoiHop = (id, nguoiId) => mayChu().from("viec_phoi_hop").delete().eq("viec_id", id).eq("nguoi_id", nguoiId).then(lay);
  async function xoaViec(id) {
    const n = (lay(await mayChu().from("viec").delete().eq("id", id).select("id")) || []).length;
    if (n) try {
      const { data } = await mayChu().storage.from(KHO).list(String(id), { limit: 1e3 });
      const ds = (data || []).map((f) => id + "/" + f.name);
      if (ds.length) await mayChu().storage.from(KHO).remove(ds);
    } catch (_) {
    }
    return n;
  }
  var kyAnh = (paths) => mayChu().storage.from(KHO).createSignedUrls(paths, 3600).then((r) => r.data || []);
  var kyTep = (path, ten2) => mayChu().storage.from(KHO).createSignedUrl(path, 3600, { download: ten2 || true }).then((r) => r.data && r.data.signedUrl || null);
  async function guiCapNhat(o) {
    const h = hangDoi();
    await h.them(o);
    await h.day();
    return (await h.tatCa()).filter((x) => x.viec_id === o.viec_id).length;
  }

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};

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
  var chuanPH = (d, toiId) => (d || []).filter((v) => v && v.trang_thai !== "huy" && v.nguoi_nhan !== toiId).map((v) => ({ ...v, ph: true }));
  var gopPH = (d, ph) => {
    const co = new Set((d || []).map((v) => v.id));
    return (d || []).concat((ph || []).filter((v) => !co.has(v.id) && v.trang_thai !== "huy")).sort((a, b) => thuHan(a) - thuHan(b));
  };
  var locTuGiao = (d, toiId) => (d || []).filter((v) => !(v.tu_giao && v.nguoi_giao !== toiId));
  function locGan(data, soNgay, bay = Date.now()) {
    const moc = bay + soNgay * NGAY;
    const g = data.filter((v) => !v.han || Date.parse(v.han) <= moc).sort((a, b) => thuHan(a) - thuHan(b));
    return { sap: g.slice(0, TOI_DA_THE), xa: data.length - Math.min(g.length, TOI_DA_THE) };
  }
  function dem(data, bay = Date.now()) {
    const nay = new Date(bay).toDateString();
    return { qua: data.filter((v) => qua(v, bay)).length, homNay: data.filter((v) => v.han && new Date(v.han).toDateString() === nay).length, mo: data.length };
  }
  var loiChao = (gio) => gio < 11 ? "Chào buổi sáng" : gio < 14 ? "Chào buổi trưa" : gio < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  var tenGoi = (hoTen) => (hoTen || "").split(" ").slice(-1)[0];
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
      ghiChu: (boQua ? "⤼ Bỏ qua bước " : "✓ Xong bước ") + (i + 1) + ". " + M[i].ten + (ghi ? " — " + ghi : "")
    };
  }
  function quyen(v, me2, PHs = []) {
    const mo = !DONG.includes(v.trang_thai), B2 = dsBuoc(v);
    const laNhan = v.nguoi_nhan === me2.id, laNguoiGiao = v.nguoi_giao === me2.id;
    const laGiao = laNguoiGiao || me2.vai_tro === "tchc" || me2.vai_tro === "bgd";
    const laPH = PHs.includes(me2.id), phMo = laPH && mo;
    const opts = [];
    if (laNhan && !B2) opts.push(["dang_lam", "Đang làm"], ["cho_xac_nhan", "Báo hoàn thành (chờ xác nhận)"]);
    if (laNguoiGiao && !B2) opts.push(["da_dong", "Xác nhận đóng việc"]);
    return {
      laNhan,
      laNguoiGiao,
      laGiao,
      laPH,
      phMo,
      opts,
      duocLam: (laNhan || laNguoiGiao) && v.trang_thai !== "da_dong",
      capNhat: (laNhan || opts.length > 0 || phMo) && !B2,
      ghiThemBuoc: !!B2 && ((laNhan || laNguoiGiao) && v.trang_thai !== "da_dong" || phMo),
      // v224: chỉ người giao dời hạn; người nhận chỉ ĐẶT hạn khi việc chưa có hạn (máy chủ chặn y vậy: viec_cot_bi_chan)
      doiHan: (laNguoiGiao || laNhan && !v.han) && v.trang_thai !== "da_dong",
      soanAI: v.trang_thai !== "da_dong" && (laNhan || laNguoiGiao) && !B2,
      xacNhan: v.trang_thai === "cho_xac_nhan" && laNguoiGiao,
      // v224d: người nhận báo "đã nhận việc" (moi → dang_lam); máy chủ báo lại cho người giao
      nhanViec: laNhan && !laNguoiGiao && v.trang_thai === "moi",
      suaPH: laNguoiGiao && mo,
      xoa: !!me2.la_quan_tri || laNguoiGiao
    };
  }
  var boDau = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  var khoaNgan = (u) => (u.khoa_phong && u.khoa_phong.ten || "").replace(/^(KHOA|PHÒNG) /, "");
  var nguoiNhanDuoc = (ds, me2) => ds.filter((u) => me2.vai_tro !== "nhan_vien" || u.id === me2.id);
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
  function kiemForm(F) {
    if (!F.tt) return "Nhập tên việc";
    if (!F.nn) return "Chọn người nhận";
    if (!F.han) return "Chọn hạn hoàn thành để app nhắc đúng hẹn";
    if ((F.ph || []).length > TOI_DA_PH) return "Tối đa " + TOI_DA_PH + " người phối hợp";
    return null;
  }
  var laAnh = (f) => !!f && (/^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name));
  async function moDanhSach(pv, san) {
    const me2 = toi();
    const d = san ? { viec: san.viec || [], ph: san.ph || [] } : await dsViec(pv, me2.id);
    const ca = pv === "toi" ? gopPH(d.viec, chuanPH(d.ph, me2.id)) : locTuGiao(d.viec, me2.id);
    return { tho: d, ca, mo: ca.filter((v) => !DONG.includes(v.trang_thai)) };
  }
  async function moChiTiet(id) {
    const d = await moViec(id);
    if (!d.viec) return null;
    return { v: d.viec, cn: d.cn, PHs: d.ph, q: quyen(d.viec, toi(), d.ph) };
  }
  var FORM = null;
  async function moForm(bay = Date.now()) {
    if (!FORM || bay - FORM.luc > 10 * 6e4) FORM = { luc: bay, ...await duLieuForm() };
    return { nguoi: nguoiNhanDuoc(FORM.nguoi, toi()), loai: FORM.loai };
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
      p_phoi_hop: F.ph || []
    });
    let canhTep = "";
    if (tep) try {
      await taiTep(fp, tep, mime);
    } catch (_) {
      canhTep = " Nhưng file đính kèm chưa tải lên được, hãy gửi lại file ở phần cập nhật.";
      await boTepKhoiViec(vid).catch(() => {
      });
    }
    const canh = F.nn !== me2.id && !(kq && kq.so_may) ? " Lưu ý: người nhận chưa bật thông báo trên máy, hãy nhắc họ." : "";
    return "Đã giao việc" + ((F.ph || []).length ? " cho " + (F.ph.length + 1) + " người." : ".") + canh + canhTep;
  }
  async function capNhat(id, { trangThai, ghiChu, f }, { uid, layViTri, nen }) {
    const anh = laAnh(f), tep = anh ? null : f;
    if (!ghiChu && !f && !trangThai) throw new Error("Chưa có nội dung");
    const hoanTat = trangThai === "cho_xac_nhan", gio = (/* @__PURE__ */ new Date()).toISOString();
    const [gps, anhN] = await Promise.all([hoanTat ? layViTri() : { vi_tri_loi: "Cập nhật thường, không lấy vị trí" }, anh ? nen(f) : null]);
    const con = await guiCapNhat({ ma_khach: uid(), viec_id: id, trang_thai: trangThai, ghi_chu: ghiChu, anh: anhN, tep, tep_ten: tep ? tep.name : null, gio_bam: gio, ...gps });
    return con ? "Đã lưu, sẽ gửi khi có mạng" : !hoanTat ? "Đã gửi" : gps.vi_do ? "Đã báo hoàn thành (có vị trí)" : "Đã báo hoàn thành, nhưng KHÔNG có vị trí: " + (gps.vi_tri_loi || "");
  }
  var DA_NHAN = /* @__PURE__ */ new Set();
  function nhanViec(id, tb) {
    if (DA_NHAN.has(id)) return Promise.resolve(null);
    DA_NHAN.add(id);
    return capNhat(id, { trangThai: "dang_lam", ghiChu: "Đã nhận việc (mở ra xem)" }, tb).catch((e) => {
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
    return r.xongHet ? "Xong cả quy trình, đã báo hoàn thành" : "Đã ghi bước " + (r.i + 1);
  }
  async function chotViec(id, trangThai, ghiChu, uid, viTriLoi) {
    const con = await guiCapNhat({ ma_khach: uid(), viec_id: id, trang_thai: trangThai, ghi_chu: ghiChu, anh: null, tep: null, tep_ten: null, gio_bam: (/* @__PURE__ */ new Date()).toISOString(), ...viTriLoi ? { vi_tri_loi: viTriLoi } : {} });
    return con === 0;
  }
  async function doiHan2(id, oGiaTri) {
    if (!oGiaTri) throw new Error("Chọn hạn");
    await doiHan(id, new Date(oGiaTri).toISOString());
  }
  async function themPH(id, nguoiId, PHs) {
    if (duPH(PHs)) throw new Error("Việc này đã đủ " + TOI_DA_PH + " người phối hợp (tối đa " + TOI_DA_PH + ")");
    if (PHs.includes(nguoiId)) throw new Error("Người này đã phối hợp");
    await themPhoiHop(id, nguoiId);
  }
  var boPH = (id, nguoiId) => boPhoiHop(id, nguoiId);
  async function xoa(id) {
    if (!await xoaViec(id)) throw new Error("Không xóa được: mục này không phải do bạn tạo");
  }
  var baoCaoWord = (v, cn) => (cn || []).find((c) => c.file_path && /\.docx$/i.test(c.file_ten || "")) || (v.file_path && /\.docx$/i.test(v.file_ten || "") ? v : null);
  var kyAnh2 = (paths) => kyAnh(paths);
  var kyTep2 = (p, t) => kyTep(p, t);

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

  // src/viec/giao_dien.js
  var me = () => app().me;
  var ten = (id) => app().ten(id);
  var conMoi = (l) => l === app().luot();
  var thietBi = () => ({ uid: app().uid, layViTri: app().viTri, nen: app().nen });
  var veHan = (h) => `Hạn <b class="han-ct">${h.chu}</b>${h.con ? ` <span class="tag han-${h.muc || "thuong"}">${h.con}</span>` : ""}`;
  var laLanhDao = () => me().vai_tro !== "nhan_vien";
  var chonXem = (cur) => !laLanhDao() ? "" : `<div class="chon2" role="tablist" aria-label="Xem việc">` + [["toi", "Của tôi"], ["giao", "Tôi giao"]].map(([k, t]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-xem="${k}">${t}</button>`).join("") + `</div>`;
  var ganChonXem = (cur) => $$("[data-xem]").forEach((b) => b.onclick = () => {
    if (b.dataset.xem !== cur) app().veTab(b.dataset.xem);
  });
  var dsThe = (ds, trong) => ds.length ? `<div class="ds">${ds.join("")}</div>` : `<div class="ds"><div class="ds-trong">${trong}</div></div>`;
  var ghiLoc = (hien, xa) => `${hien} việc${xa ? ` · +${xa} việc nữa ở danh sách năm` : ""}`;
  var daiSo = (o) => `<div class="kpi">${o.map(([n, nhan, lop]) => `<div class="${lop}"><b>${n}</b><span>${nhan}</span></div>`).join("")}</div>`;
  var soDem = (d) => daiSo([[d.qua, "QUÁ HẠN", "r"], [d.homNay, "HÔM NAY", "a"], [d.mo, "ĐANG MỞ", ""]]);
  var gan = () => $$(".card[data-id],.vr[data-id]").forEach((c) => c.onclick = () => chiTiet(c.dataset.id));
  async function dsToi(san, lang) {
    const l = app().luot();
    if (!san && !lang) khung().innerHTML = "Đang tải…";
    try {
      const pst = app().push.trangThai();
      const s = await moDanhSach("toi", san);
      if (!san) app().luuKhoi({ viec: s.tho.viec, ph: s.tho.ph });
      if (!conMoi(l) || !khung()) return;
      const { sap, xa } = locGan(s.mo, 3), m = me();
      const kpi = `<div class="hero"><b>${loiChao((/* @__PURE__ */ new Date()).getHours())}, ${esc(tenGoi(m.ho_ten))}</b></div>` + chonXem("toi") + soDem(dem(s.mo));
      const theBat = await app().push.the(pst);
      if (!conMoi(l) || !khung()) return;
      khung().innerHTML = `<div class="hai"><div>${theBat}${kpi}<div class="muc"><b>Cần làm</b><span>${ghiLoc(sap.length, xa)}</span></div>` + dsThe(sap.map((v) => app().the({ ...v, ben: v.ph ? "Phối hợp · chủ trì " + ten(v.nguoi_nhan) : v.tu_giao ? "Tự giao" : "Giao bởi " + ten(v.nguoi_giao) })), "Không có việc nào tới hạn trong 3 ngày.") + `</div><div id="bnam"></div></div>`;
      gan();
      ganChonXem("toi");
      app().push.gan();
      veBangNam("toi", null, s.ca);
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
      khung().innerHTML = `<div class="hai"><div>` + chonXem("giao") + soDem(dem(con)) + `<div class="muc"><b>Sắp tới hạn</b><span>${ghiLoc(sap.length, xa)}</span></div>` + dsThe(sap.map((v) => app().the({ ...v, ben: ten(v.nguoi_nhan) })), "Không có việc nào tới hạn trong 7 ngày.") + `</div><div id="bnam"></div></div>`;
      gan();
      ganChonXem("giao");
      veBangNam("giao", null, s.ca);
    } catch (e) {
      if (conMoi(l) && khung()) khung().innerHTML = baoLoi(e);
    }
  }
  function veBangNam(pv, nam, data) {
    const o = $("#bnam");
    if (!o) return;
    const b = bangNam(data, nam);
    o.innerHTML = `<div class="muc"><b>Việc trong năm</b><span class="mut">${b.ds.length} việc${b.mo ? ", " + b.mo + " đang mở" : ""}</span>
    <select id="nnam" aria-label="Chọn năm">${b.nams.map((y) => `<option value="${y}" ${y === b.nam ? "selected" : ""}>${y}</option>`).join("")}</select></div>
    ${b.ds.length ? `<div class="ds"><table class="tb tb-nam"><thead><tr><th>STT</th><th>Nội dung</th><th>Đến hạn</th><th>Tình trạng</th></tr></thead><tbody>${b.ds.map((v, i) => `<tr data-id="${v.id}"><td>${i + 1}</td><td>${esc(v.tieu_de)}${v.ph ? ' <span class="mut">(phối hợp)</span>' : ""}${pv === "giao" ? `<div class="mut">${esc(ten(v.nguoi_nhan))}</div>` : ""}</td><td class="han${qua(v) ? " qua" : ""}">${v.han ? app().dmy(new Date(v.han)) : "chưa có"}</td><td class="mut">${esc(app().nhanGon(v))}</td></tr>`).join("")}</tbody></table></div>` : '<div class="ds"><div class="ds-trong">Năm này chưa có việc nào.</div></div>'}`;
    const nsel = o.querySelector("#nnam");
    if (nsel) nsel.onchange = () => veBangNam(pv, +nsel.value, data);
    o.querySelectorAll("tr[data-id]").forEach((r) => r.onclick = () => chiTiet(r.dataset.id));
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
    const ds = F0.nguoi, LV = F0.loai, nv = m.vai_tro === "nhan_vien";
    khung().innerHTML = `<div class="card fgiao"><div class="f r2"><label>Việc cần làm</label><input id="tt"></div><div class="f r2"><label>Mô tả</label><textarea id="ms"></textarea></div>
  <div class="f"><label>Người nhận ${nv ? "" : "(chỉ hiện người trong khoa/phòng bạn phụ trách)"}</label>
  <input id="nq" placeholder="Gõ tên để lọc…" autocomplete="off"><select id="nn"></select><div id="pcb" class="mut" style="margin-top:6px"></div></div>
  ${nv ? "" : `<div class="f r2"><label>Người phối hợp (không bắt buộc, tối đa ${TOI_DA_PH})</label><div id="phc"></div><div id="phds" class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"></div><div class="mut">Người nhận ở trên là người chủ trì, báo hoàn thành. Người phối hợp xem được việc và gửi ghi chú, ảnh, file.</div></div>`}
  <div class="f"><label>Hạn</label><input id="han" type="datetime-local"><div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${[["Hôm nay 17h", 0], ["Ngày mai", 1], ["3 ngày", 3], ["1 tuần", 7], ["1 tháng", 30]].map((x) => `<button type="button" class="sec" data-hn="${x[1]}" style="padding:6px 10px">${x[0]}</button>`).join("")}</div></div>
  <div class="f"><label>Mức độ</label><select id="ut"><option value="1">Thường</option><option value="2">Gấp</option><option value="0">Thấp</option></select></div>
  <div class="f"><label>Loại việc</label><select id="lcv"></select><div class="mut" id="lcvb"></div></div>
  <div class="f r2"><label>Đính kèm file Word / Excel / PDF (không bắt buộc, tối đa 25 MB)</label><input id="tepg" type="file" accept=".doc,.docx,.xls,.xlsx,.pdf"></div>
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
      el.innerHTML = n > 0 ? '<i class="ic" data-i="chuong"></i> Người này đã bật thông báo (' + n + " máy)" : '<span style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Người này chưa bật thông báo trên máy, nên sẽ không có tin báo ngay. Hãy nhắc họ mở app → tab "Tôi" → bật thông báo.</span>';
    };
    const dien = (q) => {
      const ls = locNguoi(ds, q), kt = khoaNgan;
      $("#nn").innerHTML = ls.map((u) => `<option value="${u.id}" ${u.id === m.id ? "selected" : ""}>${esc(u.ho_ten)}${u.id === m.id ? " (tôi)" : ""}${kt(u) ? " · " + esc(kt(u)) : ""}</option>`).join("") || '<option value="">Không có ai khớp</option>';
      if (q && ls.length) $("#nn").value = ls[0].id;
    };
    const g = nhomLoai(LV);
    $("#lcv").innerHTML = '<option value="">— Chưa xếp loại —</option>' + Object.keys(g).map((n) => `<optgroup label="${esc(n)}">${g[n].map((x) => `<option value="${x.id}">${esc(x.ten)}</option>`).join("")}</optgroup>`).join("");
    $("#lcv").onchange = () => {
      const x = LV.find((y) => String(y.id) === $("#lcv").value), B2 = buocTuLoai(x) || [];
      $("#lcvb").innerHTML = B2.length ? "Việc này sẽ chạy theo " + B2.length + " bước: " + B2.map((b, i) => i + 1 + ". " + esc(b.ten)).join(" → ") : "";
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
      if (duPH(PH)) c.innerHTML = `<div class="mut">Đã đủ ${TOI_DA_PH} người phối hợp (tối đa ${TOI_DA_PH}). Bỏ bớt một người để thêm người khác.</div>`;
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
    $("#g").onclick = async () => {
      const nut = $("#g");
      if (nut.disabled) return;
      const tep = $("#tepg").files[0] || null, lt = app().tep.kiem(tep);
      if (lt) return $("#loi").textContent = lt;
      const F = { tt: $("#tt").value.trim(), ms: $("#ms").value || null, nn: $("#nn").value, han: $("#han").value, ut: +$("#ut").value, lcv: $("#lcv").value, ph: PH.slice() };
      const loi = kiemForm(F);
      if (loi) return $("#loi").textContent = loi;
      app().ban(nut);
      try {
        const bao = await giao(F, tep, LV, app().uid, tep ? app().tep.MIME[app().tep.duoi(tep.name)] : null, app().tep.duoi);
        toast(bao);
        app().veTab("toi");
      } catch (e) {
        if (nut.isConnected) app().ban(nut, false);
        const el = $("#loi");
        if (el) el.textContent = "Không giao được: " + (e.message || e);
      }
    };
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
      khung().innerHTML = '<button class="sec" id="lui">← Quay lại</button><p class="mut" style="margin-top:10px">Không mở được việc này: mạng chập chờn, hoặc việc đã bị xoá/không còn quyền xem. Bấm Quay lại rồi thử lại.</p>';
      $("#lui").onclick = app().quayLai;
      return;
    }
    const { v, cn, PHs, q } = d, m = me(), B2 = dsBuoc(v), iB = B2 ? buocDang(B2) : -1, fmt = app().fmt, tag = app().tag;
    const thanhBuoc = !B2 ? "" : `<div class="card bsteps">${B2.map((b, i) => `<div class="bs ${b.xong ? b.bo_qua ? "bqua" : "xong" : i === iB ? "dang" : ""}" data-bs="${i}"><i>${b.xong ? b.bo_qua ? "⤼" : "✓" : i + 1}</i><span>${esc(b.ten)}</span>${b.luc ? `<small>${fmt(b.luc)}${b.boi ? " · " + esc(ten(b.boi)) : ""}</small>` : ""}${b.ghi ? `<small>${esc(b.ghi)}</small>` : ""}</div>`).join("")}</div>`;
    const cardBuoc = !B2 ? "" : iB >= B2.length ? `<div class="card" style="border-left:4px solid #15803d"><b>✓ Đã xong cả ${B2.length} bước.</b> <span class="mut">${v.trang_thai === "da_dong" ? "Việc đã đóng." : "Đang chờ người giao xác nhận đóng việc."}</span></div>` : `<div class="card bnow"><div class="mut">Bước ${iB + 1}/${B2.length}</div><h3>${esc(B2[iB].ten)}</h3>${B2[iB].goi_y ? `<p class="mut">${esc(B2[iB].goi_y)}</p>` : ""}
      ${q.duocLam ? `${B2[iB].nut === "ai" ? '<button class="full" id="bai"><i class="ic" data-i="ai"></i> Làm bước này cùng AI</button>' : B2[iB].nut === "doi_chieu" ? '<button class="full" id="bdc"><i class="ic" data-i="tim"></i> Đối chiếu báo cáo với hồ sơ</button>' : ""}
      <label>Ghi lại kết quả bước này (không bắt buộc)</label><textarea id="bgc" rows="2"></textarea>
      <label><i class="ic" data-i="dinh-kem"></i> Hồ sơ của bước này</label><input id="bdk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
      <button class="full" id="bxong">✓ Xong bước này${iB + 1 < B2.length ? ", sang bước " + (iB + 2) : ", báo hoàn thành"}</button>
      <button class="sec" id="bbo" style="width:100%;margin-top:6px">⤼ Bỏ qua bước này</button>` : '<p class="mut">Chỉ người nhận hoặc người giao việc mới ghi được bước.</p>'}</div>`;
    khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button>
  <div class="card" style="margin-top:10px"><h3>${esc(v.tieu_de)}</h3>${tag(v.trang_thai)}<p>${esc(v.mo_ta || "")}</p>
  <div class="mut">Giao: ${esc(ten(v.nguoi_giao))} → ${esc(ten(v.nguoi_nhan))}${PHs.length ? " (chủ trì)" : ""}${v.han ? "<br>" + veHan(moTaHan(v)) : '<br><b style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Chưa có hạn nên app không nhắc được</b>'}${q.doiHan ? ` · <a href="#" id="dhan"><i class="ic" data-i="cho"></i> ${v.han ? "Đổi" : "Đặt"} hạn</a><div id="hanbox" style="display:none;margin-top:6px"><input id="han2" type="datetime-local"> <button class="sec" id="luuhan">Lưu hạn</button></div>` : ""}</div>${v.file_path ? `<p>${tepLink(v.file_path, v.file_ten)}</p>` : ""}</div>
  ${thanhBuoc}${cardBuoc}
  ${q.capNhat ? `<div class="card"><label>Cập nhật hiện trạng</label><select id="st"><option value="">Giữ nguyên trạng thái</option>${q.opts.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select>
  <label>Ghi chú</label><textarea id="gc"></textarea><label><i class="ic" data-i="dinh-kem"></i> Ảnh hoặc file Word / Excel / PDF (chụp ảnh tại chỗ hoặc chọn file, tối đa 25 MB)</label><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf">
  <button class="full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button><p class="mut">Vị trí GPS chỉ lấy khi báo hoàn thành.</p></div>` : ""}
  ${q.ghiThemBuoc ? `<div class="card"><label>Ghi chú thêm / gửi hồ sơ ngoài các bước</label><textarea id="gc" rows="2"></textarea><input id="dk" type="file" accept="image/*,.doc,.docx,.xls,.xlsx,.pdf"><button class="sec full" id="gui"><i class="ic" data-i="anh"></i> Gửi cập nhật</button></div>` : ""}
  <div class="timeline">${cn.map((c) => `<div class="it"><b>${esc(ten(c.nguoi_id))}</b> <span class="mut">${fmt(c.gio_bam)}</span> ${c.trang_thai ? tag(c.trang_thai) : ""}<div>${esc(c.ghi_chu || "")}</div>${c.anh_path ? `<img data-anh="${c.id}" alt="Ảnh hiện trường" loading="lazy" decoding="async" width="320" height="240" style="background:var(--line,#ddd)">` : ""}${c.file_path ? `<div>${tepLink(c.file_path, c.file_ten)}</div>` : ""}${c.co_vi_tri ? app().bando(c) : `<div class="mut" style="color:#b45309"><i class="ic" data-i="canh-bao"></i> Không có vị trí${c.vi_tri_loi ? ": " + esc(c.vi_tri_loi) : ""}</div>`}</div>`).join("") || '<p class="mut">Chưa có cập nhật.</p>'}</div>`;
    const the1 = () => khung().querySelector(".card");
    if (q.xoa) {
      const nk = cn.filter((c) => c.nguoi_id !== m.id).length;
      khung().insertAdjacentHTML("beforeend", `<button class="full dng" id="xoa" style="margin-top:10px"><i class="ic" data-i="xoa"></i> Xóa việc này${m.la_quan_tri && v.nguoi_giao !== m.id ? " (quản trị)" : ""}</button>`);
      $("#xoa").onclick = async () => {
        if (!confirm("Xóa vĩnh viễn việc này cùng lịch sử cập nhật?" + (nk ? "\n\nViệc này đã có " + nk + " cập nhật của người khác, xóa là mất luôn." : ""))) return;
        app().ban($("#xoa"));
        try {
          await xoa(id);
          toast("Đã xóa");
          app().ve();
        } catch (e) {
          toast(e.message || "Lỗi");
          if ($("#xoa")) app().ban($("#xoa"), false);
        }
      };
    }
    $("#lui").onclick = app().quayLai;
    if (PHs.length || q.suaPH) {
      const them = q.suaPH ? duPH(PHs) ? `<div class="mut" style="margin-top:6px">Đã đủ ${TOI_DA_PH} người phối hợp (tối đa ${TOI_DA_PH}). Bỏ bớt một người để thêm người khác.</div>` : `<button type="button" class="sec" id="phth" style="width:auto;margin-top:8px">+ Thêm người phối hợp</button><div id="phchon" style="margin-top:6px"></div>` : "";
      the1().insertAdjacentHTML("beforeend", `<div class="mut" id="phx" style="margin-top:6px"><b>Phối hợp:</b> ${PHs.length ? PHs.map((p) => esc(ten(p)) + (q.suaPH ? ` <a href="#" data-xph="${p}" aria-label="Bỏ ${esc(ten(p))}">✕</a>` : "")).join(", ") : "chưa có"}${them}</div>`);
      $$("[data-xph]").forEach((a) => a.onclick = async (e) => {
        e.preventDefault();
        if (!confirm("Bỏ " + ten(a.dataset.xph) + " khỏi danh sách phối hợp?")) return;
        try {
          await boPH(id, a.dataset.xph);
          toast("Đã bỏ");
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
          return toast("Chưa tải được danh sách người: " + er.message);
        }
        if (!conMoi(l2) || !$("#phchon")) return;
        b.remove();
        oChonPH($("#phchon"), ds, [v.nguoi_nhan, v.nguoi_giao, ...PHs], "", async (n, _kh, s2) => {
          const tenN = (ds.find((u) => u.id === n) || {}).ho_ten || ten(n);
          s2.disabled = true;
          try {
            await themPH(id, n, PHs);
            toast("Đã thêm " + tenN + ", app đã báo cho họ");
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
    if (q.soanAI) {
      the1().insertAdjacentHTML("beforeend", '<button class="sec" id="tlmo" style="width:auto;margin-top:8px"><i class="ic" data-i="ai"></i> Soạn văn bản cùng AI</button>');
      $("#tlmo").onclick = () => app().troLy(id);
    }
    if (q.xacNhan) {
      the1().insertAdjacentHTML("afterend", `<div class="card" style="border:2px solid #2e7d4f"><b>${esc(ten(v.nguoi_nhan))} đã báo hoàn thành, chờ xác nhận.</b>
      <button class="full" id="xnd">✓ Xác nhận, đóng việc</button><button class="sec" id="xnl" style="width:100%;margin-top:6px"><i class="ic" data-i="hoan-tac"></i> Chưa đạt, yêu cầu làm lại</button></div>`);
      const chot = async (tt, gc) => {
        const nut = [$("#xnd"), $("#xnl")];
        nut.forEach((b) => b.disabled = true);
        if (!await chotViec(id, tt, gc, app().uid)) {
          nut.forEach((b) => b && (b.disabled = false));
          return toast("Chưa gửi được, bấm dòng chữ góc trên bên phải để xem lý do");
        }
        toast(tt === "da_dong" ? "Đã đóng việc" : "Đã trả lại để làm lại");
        if (tt === "da_dong") app().ve();
        else veChiTiet(id);
      };
      $("#xnd").onclick = () => chot("da_dong", "Đã xem và xác nhận hoàn thành");
      $("#xnl").onclick = () => {
        const g = prompt("Cần làm lại điểm nào? (ghi ngắn để người nhận biết)");
        if (g === null) return;
        chot("dang_lam", g.trim() || "Chưa đạt, làm lại");
      };
    }
    if (q.nhanViec) nhanViec(id, thietBi()).then((r) => {
      if (r && conMoi(l)) toast("Đã báo " + ten(v.nguoi_giao) + ": bạn đã nhận việc");
    }, () => {
    });
    if ($("#bai")) $("#bai").onclick = () => app().troLy(id);
    if ($("#bdc")) $("#bdc").onclick = () => {
      const t = baoCaoWord(v, cn);
      if (!t) return toast("Chưa có báo cáo Word nào trong việc này để đối chiếu");
      app().doiChieuUI(id, t.file_path);
    };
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
    $$("[data-tai]").forEach((a) => a.onclick = async (e) => {
      e.preventDefault();
      if (a.getAttribute("aria-busy")) return;
      a.setAttribute("aria-busy", "true");
      const u = await kyTep2(a.dataset.tai, a.dataset.xt).catch(() => null);
      a.removeAttribute("aria-busy");
      if (!u) return toast("Không lấy được file, thử lại");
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
          toast("Đã lưu hạn, app sẽ nhắc đúng hẹn");
          veChiTiet(id);
        } catch (e) {
          toast(e.message === "Chọn hạn" ? e.message : "Không lưu được hạn: " + e.message);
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
    if (!o.ghiChu && !f && !o.trangThai) return toast("Chưa có nội dung");
    app().ban(b);
    try {
      toast(await capNhat(id, o, thietBi()));
    } catch (e) {
      toast(e.message || "Lỗi");
    }
    if (b.isConnected) app().ban(b, false);
    veChiTiet(id);
  }
  window.VIEC = { dsToi, dsGiao, formViec, chiTiet, veChiTiet };
})();

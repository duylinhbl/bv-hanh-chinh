// TỰ SINH từ src/vat_tu/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/vat_tu/
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/vat_tu/nghiep_vu.js
  var nghiep_vu_exports = {};
  __export(nghiep_vu_exports, {
    BAO_CHOT: () => BAO_CHOT,
    GIOI_HAN_GIA: () => GIOI_HAN_GIA,
    GIOI_HAN_TIM: () => GIOI_HAN_TIM,
    NHOM: () => NHOM,
    NHOM_MA: () => NHOM_MA,
    TEN_IN: () => TEN_IN,
    bangDan: () => bangDan,
    boDvt: () => boDvt,
    boMon: () => boMon,
    chenhGia: () => chenhGia,
    chotDon: () => chotDon2,
    coVuotNhom: () => coVuotNhom,
    conChoGhi: () => conChoGhi,
    daNhanHang: () => daNhanHang2,
    datDangDung: () => datDangDung2,
    datNghe: () => datNghe,
    demGia: () => demGia,
    dinhMuc: () => dinhMuc,
    docSo: () => docSo,
    doiKy: () => doiKy2,
    doiSL: () => doiSL,
    don: () => don,
    donGia: () => donGia,
    duocNopDon: () => duocNopDon,
    ghiNot: () => ghiNot,
    guiDon: () => guiDon2,
    khongDau: () => khongDau,
    kyMo: () => kyMo,
    laTrungTen: () => laTrungTen,
    locGia: () => locGia,
    luuGia: () => luuGia,
    moDonKhoa: () => moDonKhoa,
    moGia: () => moGia2,
    moQT: () => moQT2,
    napDon: () => napDon,
    ngayVN: () => ngayVN,
    nhanHangDuoc: () => nhanHangDuoc,
    oDinhMuc: () => oDinhMuc,
    phieuCapPhat: () => phieuCapPhat2,
    sapXep: () => sapXep,
    soLuong: () => soLuong,
    suaDuoc: () => suaDuoc,
    suaDuocDon: () => suaDuocDon,
    suaSLPhong: () => suaSLPhong2,
    tenNguoiKy: () => tenNguoiKy,
    thangVN: () => thangVN,
    themMon: () => themMon2,
    themMonDM: () => themMonDM,
    thuHoiDon: () => thuHoiDon,
    tien: () => tien,
    timHang: () => timHang,
    tomTatKy: () => tomTatKy,
    tongCaDon: () => tongCaDon,
    tongDon: () => tongDon,
    tongHop: () => tongHop2,
    tongNhom: () => tongNhom,
    tongNhomDon: () => tongNhomDon,
    vuotCuaKhoa: () => vuotCuaKhoa
  });

  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/vat_tu/du_lieu.js
  var thieuHam = (e) => e && (e.code === "PGRST202" || /Could not find the function/i.test(e.message || ""));
  var soHoa = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, Number(v)]));
  var dongDon = (x) => ({
    ma: x.ma,
    so_luong: Number(x.so_luong),
    so_luong_khoa: x.so_luong_khoa == null ? null : Number(x.so_luong_khoa),
    ghi_chu: x.ghi_chu || "",
    ten: x.ten || x.ma,
    nhom: x.nhom || "",
    dvt: x.dvt || ""
  });
  var dmPhang = (x) => ({ ...x, ten: x.vpp_danh_muc?.ten, nhom: x.vpp_danh_muc?.nhom, dvt: x.vpp_danh_muc?.dvt });
  var thangNay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit" }).format(/* @__PURE__ */ new Date());
  var thangKy = (ky) => String(ky.thang).slice(0, 7);
  var kyKhoa = (ks) => {
    const tn = thangNay(), dc = ks.filter((x) => thangKy(x) <= tn), mo = (x) => x.trang_thai === "mo";
    return dc.find((x) => thangKy(x) === tn && mo(x)) || dc.find(mo) || dc.find((x) => thangKy(x) === tn) || dc[0] || null;
  };
  var kyPhong = (ks, kyId) => {
    const tn = thangNay();
    return ks.find((k) => k.id === kyId) || ks.find((k) => thangKy(k) === tn) || ks.find((k) => thangKy(k) <= tn) || ks[0] || null;
  };
  async function moVatTu(khoaId) {
    const r = await mayChu().rpc("vat_tu_mo");
    if (!r.error && r.data) {
      const d2 = r.data;
      return {
        khoaId: d2.khoa_id || khoaId || null,
        ky: d2.ky || null,
        don: d2.don || null,
        dong: (d2.dong || []).map(dongDon),
        gia: soHoa(d2.gia),
        toKhoa: d2.to_khoa || null,
        hanMuc: soHoa(d2.han_muc)
      };
    }
    if (r.error && !thieuHam(r.error)) throw r.error;
    const ks = lay(await mayChu().from("vpp_ky").select("*").order("thang", { ascending: false }).limit(24)) || [];
    const ky = kyKhoa(ks);
    const kq = { khoaId: khoaId || null, ky, don: null, dong: [], gia: {}, toKhoa: null, hanMuc: {} };
    if (!ky || !khoaId) return kq;
    const nam = new Date(ky.thang).getFullYear();
    const [d, bg2, vk, hm] = await Promise.all([
      mayChu().from("vpp_dang_ky").select("*").eq("ky_id", ky.id).eq("khoa_phong_id", khoaId).maybeSingle(),
      mayChu().from("vpp_bao_gia").select("ma,don_gia").eq("ky_id", ky.id),
      mayChu().from("vpp_khoa").select("to_so,khoi,khoa_phong(ten)").eq("khoa_phong_id", khoaId).maybeSingle(),
      mayChu().from("vpp_han_muc").select("nhom,so_tien_thang").eq("nam", nam).eq("khoa_phong_id", khoaId)
    ]);
    kq.don = lay(d) || null;
    kq.gia = Object.fromEntries((bg2.data || []).map((x) => [x.ma, Number(x.don_gia)]));
    kq.toKhoa = vk.data ? { to_so: vk.data.to_so, khoi: vk.data.khoi, ten: vk.data.khoa_phong?.ten || "" } : null;
    (hm.data || []).forEach((x) => {
      kq.hanMuc[x.nhom] = Number(x.so_tien_thang);
    });
    if (kq.don) {
      const ct = lay(await mayChu().from("vpp_dang_ky_ct").select("ma,so_luong,so_luong_khoa,ghi_chu,vpp_danh_muc(ten,nhom,dvt)").eq("dang_ky_id", kq.don.id)) || [];
      kq.dong = ct.map((x) => dongDon(dmPhang(x)));
    }
    return kq;
  }
  async function timDM(kd, nhom, gioiHan) {
    let q = mayChu().from("vpp_danh_muc").select("ma,ten,nhom,dvt").eq("dang_dung", true).order("ten").limit(gioiHan);
    if (kd) q = q.ilike("kd", "%" + kd + "%");
    if (nhom) q = q.eq("nhom", nhom);
    return lay(await q) || [];
  }
  var taoDon = (kyId, khoaId) => mayChu().from("vpp_dang_ky").insert({ ky_id: kyId, khoa_phong_id: khoaId }).select().single().then(lay);
  var themDong = (donId, ma, sl) => mayChu().from("vpp_dang_ky_ct").insert({ dang_ky_id: donId, ma, so_luong: sl }).then(lay);
  var ghiSL = (donId, ma, sl) => mayChu().from("vpp_dang_ky_ct").update({ so_luong: sl }).eq("dang_ky_id", donId).eq("ma", ma).then(lay);
  var boDong = (donId, ma) => mayChu().from("vpp_dang_ky_ct").delete().eq("dang_ky_id", donId).eq("ma", ma).then(lay);
  var daNhanHang = (donId, ghi) => mayChu().rpc("vpp_da_nhan_hang", { p_don: donId, p_ghi: ghi || null }).then(lay);
  var thuHoi = (donId) => mayChu().rpc("vpp_thu_hoi", { p_don: donId }).then(lay);
  var guiDon = (donId, toiId) => mayChu().from("vpp_dang_ky").update({ trang_thai: "da_gui", nguoi_gui: toiId, gui_luc: (/* @__PURE__ */ new Date()).toISOString(), ly_do_tra: null }).eq("id", donId).then(lay);
  var nguoiKy = (donId) => mayChu().rpc("vpp_nguoi_ky", { p_don: donId || null }).then(lay);
  async function moQT(kyId) {
    const r = await mayChu().rpc("vat_tu_qt", { p_ky: kyId || null });
    if (!r.error && r.data) return { laTCHC: !!r.data.la_tchc, kyDs: r.data.ky_ds || [], ky: r.data.ky || null, tinhHinh: r.data.tinh_hinh || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const laTCHC = !!(await mayChu().rpc("co_quyen", { p_quyen: "quan_ly_vat_tu", p_khoa: null })).data;
    const kyDs = lay(await mayChu().from("vpp_ky").select("*").order("thang", { ascending: false }).limit(12)) || [];
    const ky = kyPhong(kyDs, kyId);
    return { laTCHC, kyDs, ky, tinhHinh: ky ? await tinhHinh(ky.id) : [] };
  }
  var tinhHinh = async (kyId) => lay(await mayChu().rpc("vpp_tinh_hinh", { p_ky: kyId })) || [];
  async function moDon(id) {
    const r = await mayChu().rpc("vat_tu_don", { p_id: id });
    if (!r.error) return r.data ? { don: r.data.don, dong: (r.data.dong || []).map((x) => ({ ...dongDon(x), don_gia: Number(x.don_gia || 0) })) } : null;
    if (!thieuHam(r.error)) throw r.error;
    const don2 = lay(await mayChu().from("vpp_dang_ky").select("*").eq("id", id).maybeSingle());
    if (!don2) return null;
    const [ct, bg2] = await Promise.all([
      mayChu().from("vpp_dang_ky_ct").select("ma,so_luong,so_luong_khoa,vpp_danh_muc(ten,nhom,dvt)").eq("dang_ky_id", id),
      mayChu().from("vpp_bao_gia").select("ma,don_gia").eq("ky_id", don2.ky_id)
    ]);
    const gia = Object.fromEntries((bg2.data || []).map((x) => [x.ma, Number(x.don_gia)]));
    return { don: don2, dong: (lay(ct) || []).map((x) => ({ ...dongDon(dmPhang(x)), don_gia: gia[x.ma] || 0 })) };
  }
  var suaSLPhong = (donId, ma, sl) => mayChu().rpc("vpp_sua_sl", { p_don: donId, p_ma: ma, p_sl: sl }).then(lay);
  var chotDon = (id, thayDoi) => mayChu().from("vpp_dang_ky").update(thayDoi).eq("id", id).then(lay);
  var doiKy = (id, thayDoi) => mayChu().from("vpp_ky").update(thayDoi).eq("id", id).then(lay);
  var tongHop = (kyId) => mayChu().rpc("vpp_tong_hop", { p_ky: kyId }).then(lay);
  var phieuCapPhat = (kyId) => mayChu().rpc("vpp_phieu_cap_phat", { p_ky: kyId }).then(lay);
  async function moGia(kyId, caNgung) {
    const r = await mayChu().rpc("vat_tu_gia", { p_ky: kyId || null, p_ca: !!caNgung });
    if (!r.error && r.data) return { kyDs: r.data.ky_ds || [], ky: r.data.ky || null, dvt: r.data.dvt || [], bangGia: r.data.bang_gia || [] };
    if (r.error && !thieuHam(r.error)) throw r.error;
    const kyDs = lay(await mayChu().from("vpp_ky").select("*").order("thang", { ascending: false }).limit(12)) || [];
    const ky = kyPhong(kyDs, kyId);
    const [dv, bg2] = await Promise.all([
      mayChu().from("vpp_dvt").select("dvt").order("dvt"),
      ky ? mayChu().rpc("vpp_bang_gia", { p_ky: ky.id, p_ca: !!caNgung }) : { data: [] }
    ]);
    return { kyDs, ky, dvt: (dv.data || []).map((x) => x.dvt), bangGia: lay(bg2) || [] };
  }
  var datGia = (kyId, ma, gia) => mayChu().rpc("vpp_dat_gia", { p_ky: kyId, p_ma: ma, p_gia: gia }).then(lay);
  var themMon = (ten, nhom, dvt, gia, ep) => mayChu().rpc("vpp_them_mon", { p_ten: ten, p_nhom: nhom, p_dvt: dvt, p_gia: gia, p_ep: !!ep }).then(lay);
  var datDangDung = (ma, dangDung) => mayChu().from("vpp_danh_muc").update({ dang_dung: !!dangDung }).eq("ma", ma).then(lay);

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);

  // src/vat_tu/nghiep_vu.js
  var NHOM = { VPP: "Văn phòng phẩm", DCHC: "Dụng cụ hành chính", BM: "Biểu mẫu" };
  var NHOM_MA = ["VPP", "DCHC", "BM"];
  var TEN_IN = { VPP: "VĂN PHÒNG PHẨM", DCHC: "DỤNG CỤ HÀNH CHÍNH", BM: "BIỂU MẪU" };
  var GIOI_HAN_TIM = 60;
  var GIOI_HAN_GIA = 150;
  var CHO_GHI_MS = 400;
  var khongDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();
  var tien = (n) => Number(n || 0).toLocaleString("vi-VN") + " đ";
  var ngayVN = (s) => {
    const d = new Date(s);
    return isNaN(d) ? "" : d.toLocaleDateString("vi-VN");
  };
  var thangVN = (s) => {
    const d = new Date(s);
    return isNaN(d) ? "" : "tháng " + (d.getMonth() + 1) + "/" + d.getFullYear();
  };
  var boDvt = (ten, dvt) => {
    const r = new RegExp("\\s*\\(\\s*" + String(dvt || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\)\\s*$", "i");
    return String(ten || "").replace(r, "").trim() || ten;
  };
  var sapXep = (ds) => ds.sort((a, b) => a.nhom.localeCompare(b.nhom) || a.ten.localeCompare(b.ten, "vi"));
  var soLuong = (v) => Number(String(v).replace(",", "."));
  var donGia = (v) => Number(String(v).replace(/[.\s]/g, "").replace(",", "."));
  var dinhMuc = (hanMuc, nhom) => Number(hanMuc[nhom]) > 0 ? Number(hanMuc[nhom]) : null;
  var tongNhom = (dong, nhom) => dong.filter((d) => d.nhom === nhom).reduce((s, d) => s + d.so_luong * d.don_gia, 0);
  var tongDon = (dong) => dong.reduce((s, d) => s + d.so_luong * d.don_gia, 0);
  function oDinhMuc(chi, hm) {
    chi = Number(chi || 0);
    const chuaDat = hm === null || hm === void 0;
    const muc = chuaDat ? null : Number(hm);
    return { chi, hm: muc, chuaDat, trong: !chi && chuaDat, vuot: !chuaDat && chi > muc, du: chuaDat ? 0 : chi - muc };
  }
  var coVuotNhom = (h, k) => oDinhMuc(h["chi_" + k], h["hm_" + k]).vuot;
  var duocNopDon = (me = toi()) => coQuyen("quan_ly_vat_tu", me) || coQuyen("lap_don_vat_tu", me);
  var kyMo = (ky) => !!ky && ky.trang_thai === "mo";
  var suaDuoc = (ky, don2) => kyMo(ky) && !!don2 && ["nhap", "tra_lai"].includes(don2.trang_thai);
  var S = { khoaId: null, ky: null, don: null, dong: [], hanMuc: {}, gia: {}, toKhoa: null };
  var don = () => S;
  var nghe = { veLai: () => {
  }, bao: () => {
  } };
  var datNghe = (n) => {
    nghe = { ...nghe, ...n };
  };
  async function napDon() {
    const me = toi();
    const r = await moVatTu(me.khoa_phong_id);
    dangTaoDon = null;
    Object.assign(S, r);
    S.dong = sapXep(r.dong.map((d) => ({ ...d, don_gia: r.gia[d.ma] || 0 })));
    return S;
  }
  var suaDuocDon = () => suaDuoc(S.ky, S.don);
  var tongNhomDon = (n) => tongNhom(S.dong, n);
  var tongCaDon = () => tongDon(S.dong);
  var dangTaoDon = null;
  function bacDon() {
    if (S.don) return Promise.resolve(S.don);
    if (!dangTaoDon) dangTaoDon = taoDon(S.ky.id, S.khoaId || toi().khoa_phong_id).then((d) => {
      S.don = d;
      return d;
    }).finally(() => {
      dangTaoDon = null;
    });
    return dangTaoDon;
  }
  var dangThem = {};
  var choGhi = {};
  var henGhi = null;
  async function themMon2(ma, tt = {}) {
    if (S.dong.some((x) => x.ma === ma)) return false;
    S.dong.push({
      ma,
      so_luong: 1,
      ghi_chu: "",
      ten: tt.ten || ma,
      nhom: tt.nhom || "",
      dvt: tt.dvt || "",
      don_gia: Number(S.gia[ma] || 0),
      so_luong_khoa: null
    });
    sapXep(S.dong);
    const viec = (async () => {
      await bacDon();
      await themDong(S.don.id, ma, 1);
    })();
    dangThem[ma] = viec;
    try {
      await viec;
      return true;
    } catch (e) {
      delete choGhi[ma];
      S.dong = S.dong.filter((x) => x.ma !== ma);
      throw e;
    } finally {
      delete dangThem[ma];
    }
  }
  function doiSL(ma, v) {
    const sl = soLuong(v);
    if (!(sl > 0)) throw new Error("Số lượng phải lớn hơn 0");
    const d = S.dong.find((x) => x.ma === ma);
    if (!d || d.so_luong === sl) return false;
    if (!choGhi[ma]) choGhi[ma] = { cu: d.so_luong };
    choGhi[ma].sl = sl;
    d.so_luong = sl;
    clearTimeout(henGhi);
    henGhi = setTimeout(ghiNot, CHO_GHI_MS);
    return true;
  }
  var conChoGhi = () => Object.keys(choGhi).length > 0;
  async function ghiNot() {
    clearTimeout(henGhi);
    henGhi = null;
    const viec = Object.entries(choGhi);
    if (!viec.length) return;
    viec.forEach(([ma]) => delete choGhi[ma]);
    if (!S.don) return;
    for (const [ma, v] of viec) {
      if (dangThem[ma]) {
        try {
          await dangThem[ma];
        } catch (_) {
          continue;
        }
      }
      try {
        await ghiSL(S.don.id, ma, v.sl);
      } catch (e) {
        const d = S.dong.find((x) => x.ma === ma);
        if (d) d.so_luong = v.cu;
        nghe.bao("Không lưu được số lượng: " + (e.message || e));
        nghe.veLai(ma);
      }
    }
  }
  async function boMon(ma) {
    const cu = S.dong.find((x) => x.ma === ma);
    if (!cu) return false;
    delete choGhi[ma];
    S.dong = S.dong.filter((x) => x.ma !== ma);
    try {
      await boDong(S.don.id, ma);
      return true;
    } catch (e) {
      S.dong.push(cu);
      sapXep(S.dong);
      throw e;
    }
  }
  var thuHoiDon = () => thuHoi(S.don.id);
  var nhanHangDuoc = (d = S.don, me = toi()) => !!d && d.trang_thai === "da_duyet" && !d.nhan_hang_luc && duocNopDon(me);
  var daNhanHang2 = (ghi) => daNhanHang(S.don.id, (ghi || "").trim());
  async function guiDon2() {
    if (!S.dong.length) throw new Error("Chưa chọn món nào");
    await ghiNot();
    return guiDon(S.don.id, toi().id);
  }
  var timHang = (q, nhom) => {
    const k = khongDau(q);
    return !k && !nhom ? Promise.resolve(null) : timDM(k, nhom, GIOI_HAN_TIM);
  };
  async function tenNguoiKy(donId) {
    try {
      const d = await nguoiKy(donId);
      const r = Array.isArray(d) ? d[0] : d;
      return { tchc: r && r.tchc_ten || "", khoa: r && r.khoa_ten || "" };
    } catch (e) {
      return { tchc: "", khoa: "" };
    }
  }
  async function moQT2(kyId) {
    const r = await moQT(kyId);
    return { ...r, tomTat: tomTatKy(r.tinhHinh) };
  }
  function tomTatKy(hang) {
    const vuot = {};
    for (const [k, ten] of [["vpp", "VPP"], ["dchc", "DCHC"], ["bm", "BM"]]) {
      const ds = hang.filter((h) => coVuotNhom(h, k));
      if (ds.length) vuot[ten] = { so: ds.length, tien: ds.reduce((a, h) => a + oDinhMuc(h["chi_" + k], h["hm_" + k]).du, 0) };
    }
    return {
      cho: hang.filter((h) => h.trang_thai === "da_gui").length,
      duyet: hang.filter((h) => h.trang_thai === "da_duyet").length,
      chua: hang.filter((h) => ["chua_lap", "nhap"].includes(h.trang_thai)).length,
      tong: hang.reduce((s, h) => s + Number(h.thanh_tien || 0), 0),
      vuot,
      coVuot: Object.keys(vuot).length > 0
    };
  }
  var vuotCuaKhoa = (h) => !h ? [] : [["vpp", "VPP"], ["dchc", "DCHC"], ["bm", "BM"]].filter(([k]) => coVuotNhom(h, k)).map(([k, n]) => ({ nhom: n, du: oDinhMuc(h["chi_" + k], h["hm_" + k]).du }));
  async function moDonKhoa(id, ky, laTCHC) {
    const r = await moDon(id);
    if (!r) return null;
    const dong = sapXep(r.dong);
    return {
      don: r.don,
      dong,
      tong: dong.reduce((s, x) => s + x.so_luong * x.don_gia, 0),
      suaSLDuoc: !!laTCHC && ["da_gui", "da_duyet"].includes(r.don.trang_thai) && !r.don.nhan_hang_luc && kyMo(ky)
    };
  }
  async function suaSLPhong2(donId, ma, v, kyId) {
    const sl = soLuong(v);
    if (!(sl > 0)) throw new Error("Số lượng phải lớn hơn 0");
    await suaSLPhong(donId, ma, sl);
    return tinhHinh(kyId);
  }
  var BAO_CHOT = { da_duyet: "Đã duyệt", tra_lai: "Đã trả lại khoa", da_gui: "Đã bỏ duyệt" };
  async function chotDon2(id, tt, lyDo) {
    if (!BAO_CHOT[tt]) throw new Error("Trạng thái không hợp lệ");
    const ly = String(lyDo || "").trim();
    if (tt === "tra_lai" && !ly) throw new Error("Ghi lý do trả lại để khoa biết sửa gì");
    await chotDon(id, { trang_thai: tt, nguoi_duyet: toi().id, duyet_luc: (/* @__PURE__ */ new Date()).toISOString(), ly_do_tra: tt === "tra_lai" ? ly : null });
    return BAO_CHOT[tt];
  }
  async function doiKy2(ky, tt) {
    if (!["khoa", "mo"].includes(tt)) throw new Error("Trạng thái kỳ không hợp lệ");
    const u = { trang_thai: tt };
    if (tt === "khoa") {
      u.nguoi_khoa = toi().id;
      u.khoa_luc = (/* @__PURE__ */ new Date()).toISOString();
    }
    await doiKy(ky.id, u);
    ky.trang_thai = tt;
    return tt === "khoa" ? "Đã khoá kỳ" : "Đã mở lại kỳ";
  }
  async function tongHop2(kyId) {
    const data = await tongHop(kyId) || [];
    const nhom = NHOM_MA.map((n) => {
      const ds = data.filter((x) => x.nhom === n);
      return { nhom: n, ds, tong: ds.reduce((s, x) => s + Number(x.thanh_tien), 0) };
    }).filter((x) => x.ds.length);
    return { data, nhom, tong: data.reduce((s, x) => s + Number(x.thanh_tien), 0) };
  }
  var bangDan = (data) => data.map((x) => [x.nhom, x.ma, x.ten, x.dvt, x.so_luong, x.don_gia, x.thanh_tien].join("	")).join("\n");
  async function phieuCapPhat2(kyId) {
    const data = await phieuCapPhat(kyId) || [];
    const bo = /* @__PURE__ */ new Map();
    for (const r of data) {
      const k = r.khoa_phong_id + "|" + r.nhom;
      if (!bo.has(k)) bo.set(k, { khoa: r.khoa_ten, to: r.to_so, nhom: r.nhom, ds: [], tong: 0 });
      const t = bo.get(k);
      t.ds.push(r);
      t.tong += Number(r.thanh_tien);
    }
    return [...bo.values()];
  }
  var moGia2 = (kyId, caNgung) => moGia(kyId, caNgung);
  function locGia(ds, { q, nhom, chiDoi }) {
    const k = khongDau(q);
    return ds.filter((x) => (!k || khongDau(x.ten).includes(k) || khongDau(x.ma).includes(k)) && (!nhom || x.nhom === nhom) && (!chiDoi || x.nguon === "sua"));
  }
  var demGia = (ds) => ({ doi: ds.filter((x) => x.nguon === "sua").length, trong: ds.filter((x) => !Number(x.don_gia)).length });
  var chenhGia = (x) => {
    const g = Number(x.don_gia), t = x.gia_truoc == null ? null : Number(x.gia_truoc);
    return t != null && g && g !== t ? g - t : null;
  };
  async function luuGia(kyId, dong, v) {
    const g = donGia(v);
    if (!(g >= 0)) throw new Error("Đơn giá không hợp lệ");
    await datGia(kyId, dong.ma, g);
    dong.don_gia = g;
    dong.nguon = "sua";
    return g;
  }
  async function themMonDM({ ten, nhom, dvt, gia }, ep) {
    ten = String(ten || "").trim();
    if (!ten) throw new Error("Chưa có tên hàng");
    return themMon(ten, nhom, dvt, Number(gia || 0), ep);
  }
  var laTrungTen = (e) => /trùng tên/.test(e && e.message || "");
  var datDangDung2 = (ma, dangDung) => datDangDung(ma, dangDung);
  var DV = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
  function baSo(n, daiHon) {
    const t = Math.floor(n / 100), c = Math.floor(n % 100 / 10), d = n % 10;
    const r = [];
    if (t || daiHon) r.push(DV[t] + " trăm");
    if (c > 1) {
      r.push(DV[c] + " mươi");
      if (d === 1) r.push("mốt");
      else if (d === 4) r.push("tư");
      else if (d === 5) r.push("lăm");
      else if (d) r.push(DV[d]);
    } else if (c === 1) {
      r.push("mười");
      if (d === 5) r.push("lăm");
      else if (d) r.push(DV[d]);
    } else if (d) {
      if (t || daiHon) r.push("lẻ");
      r.push(DV[d]);
    }
    return r.join(" ");
  }
  function docSo(n) {
    n = Math.round(Number(n) || 0);
    if (n === 0 || !Number.isFinite(n)) return "Không đồng";
    if (n < 0) return "Âm " + docSo(-n).toLowerCase();
    const DON = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ", " triệu tỷ"];
    const nhom = [];
    let x = n;
    while (x > 0) {
      nhom.push(x % 1e3);
      x = Math.floor(x / 1e3);
    }
    const r = [];
    for (let i = nhom.length - 1; i >= 0; i--) {
      if (nhom[i] === 0) continue;
      r.push(baSo(nhom[i], i < nhom.length - 1) + DON[i]);
    }
    const s = r.join(" ").replace(/\s+/g, " ").trim();
    return s.charAt(0).toUpperCase() + s.slice(1) + " đồng chẵn";
  }

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/vat_tu/giao_dien.js
  var { NHOM: NHOM2, NHOM_MA: NHOM_MA2, TEN_IN: TEN_IN2, tien: tien2, ngayVN: ngayVN2, thangVN: thangVN2 } = nghiep_vu_exports;
  var moMan = (f) => {
    const a = app();
    return a && a.moMan ? a.moMan(f) : f();
  };
  var ban = (nut, b) => {
    const f = app().ban;
    if (f && nut) f(nut, b);
  };
  var the = (h) => `<div class="card">${h}</div>`;
  var loi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";
  var luiQT = () => '<button class="sec" id="vluiq" style="margin-bottom:10px">← Tài khoản</button>';
  var vuotChu = (v) => v.map((x) => `${x.nhom} vượt ${tien2(x.du)}`).join(" · ");
  var tim = { q: "", nhom: "" };
  datNghe({ bao: toast, veLai: (ma) => {
    const S2 = don(), d = S2.dong.find((x) => x.ma === ma);
    const i = document.querySelector(`[data-osl="${ma}"]`);
    if (i && d) i.value = d.so_luong;
    veDon();
    veTong();
  } });
  async function ve() {
    const n = $("#nd");
    n.innerHTML = '<p class="mut">Đang tải…</p>';
    try {
      await napDon();
    } catch (e) {
      return n.innerHTML = loi(e);
    }
    if (!$("#nd")) return;
    const S2 = don(), me = app().me;
    if (!me.khoa_phong_id)
      return n.innerHTML = the('<h3>Vật tư dùng trong tháng</h3><p class="mut">Tài khoản chưa gắn khoa/phòng. Báo phòng Tổ chức Hành chính.</p>');
    if (!S2.ky)
      return n.innerHTML = the('<h3>Vật tư dùng trong tháng</h3><p class="mut">Chưa có kỳ đăng ký nào.</p>');
    const { ky, don: don2 } = S2;
    n.innerHTML = the(`
    <div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">Vật tư ${esc(thangVN2(ky.thang))}</h3>
      ${nhanTT(don2)}
    </div>
    ${kyMo(ky) ? ky.han_dang_ky ? `<p class="mut">Hạn đăng ký: <b>${esc(ngayVN2(ky.han_dang_ky))}</b></p>` : "" : `<p class="canhbao">Kỳ này đã chốt${ky.khoa_luc ? " lúc " + esc(ngayVN2(ky.khoa_luc)) : ""}, không đăng ký hay sửa được nữa. Cần bổ sung thì báo phòng Tổ chức Hành chính.</p>`}
    ${don2 && don2.trang_thai === "tra_lai" && don2.ly_do_tra ? `<p class="canhbao nang">Phòng trả lại: ${esc(don2.ly_do_tra)}</p>` : ""}
  `) + `<div class="hai hai-vt">
      <div id="vdon"></div>
      <div id="vchon"></div>
    </div><div id="vtong" class="thanh-tong" hidden></div>`;
    veDon();
    veChon();
    veTong();
  }
  var nhanTT = (don2) => !don2 ? '<span class="tag">Chưa lập</span>' : {
    nhap: '<span class="tag">Đang nhập</span>',
    da_gui: '<span class="tag bq">Đã gửi, chờ duyệt</span>',
    da_duyet: don2.nhan_hang_luc ? '<span class="tag grn">Khoa đã nhận hàng</span>' : '<span class="tag grn">Phòng đã duyệt</span>',
    tra_lai: '<span class="tag red">Phòng trả lại</span>'
  }[don2.trang_thai] || "";
  var gioVN = (x) => new Date(x).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  var dongNhanHang = (d) => d && d.nhan_hang_luc ? `<p class="mut">Khoa đã nhận hàng lúc ${gioVN(d.nhan_hang_luc)}${d.nhan_hang_ghi ? `. <b style="color:#b45309">Báo thiếu/sai: ${esc(d.nhan_hang_ghi)}</b>` : ""}</p>` : "";
  function veTong() {
    const o = $("#vtong");
    if (!o) return;
    const S2 = don(), co = NHOM_MA2.filter((n) => S2.dong.some((d) => d.nhom === n));
    if (!co.length) return o.hidden = true;
    o.hidden = false;
    o.innerHTML = co.map((n) => {
      const t = tongNhomDon(n), hm = dinhMuc(S2.hanMuc, n), vuot = hm !== null && t > hm;
      return `<span class="${vuot ? "vuot" : ""}"><b>${NHOM2[n]}</b> ${tien2(t)}${hm !== null ? " / " + tien2(hm) : ""}</span>`;
    }).join("") + `<span class="tong-cong"><b>Cộng</b> ${tien2(tongCaDon())}</span>`;
  }
  function veDon() {
    const o = $("#vdon");
    if (!o) return;
    const S2 = don(), sua = suaDuocDon(), { don: don2 } = S2;
    if (!S2.dong.length) {
      o.innerHTML = the("<h3>Hàng đã chọn</h3>");
      return;
    }
    let h = "";
    for (const nh of NHOM_MA2) {
      const ds = S2.dong.filter((d) => d.nhom === nh);
      if (!ds.length) continue;
      const t = tongNhomDon(nh), hm = dinhMuc(S2.hanMuc, nh), vuot = hm !== null && t > hm;
      h += `<h4 style="margin:14px 0 6px">${NHOM2[nh]}</h4>
      <div class="cuon"><table class="tb tb-vpp tb-don"><thead><tr><th>Tên hàng</th><th>ĐVT</th><th class="num">SL</th><th class="num">Thành tiền</th><th></th></tr></thead><tbody>`;
      for (const d of ds) {
        h += `<tr><td data-nhan="Tên hàng">${esc(boDvt(d.ten, d.dvt))}${d.so_luong_khoa != null && d.so_luong_khoa !== d.so_luong ? `<div class="mut">Khoa đăng ký ${d.so_luong_khoa}, phòng sửa còn ${d.so_luong}</div>` : ""}</td><td data-nhan="ĐVT">${esc(d.dvt)}</td>
        <td class="num" data-nhan="SL">${sua ? `<input class="sl" type="number" inputmode="decimal" min="0.01" step="any" value="${d.so_luong}" data-sl="${esc(d.ma)}" aria-label="Số lượng ${esc(d.ten)}">` : d.so_luong}</td>
        <td class="num" data-nhan="Thành tiền">${d.don_gia ? tien2(d.so_luong * d.don_gia) : '<span class="mut">chưa có giá</span>'}</td>
        <td class="bo">${sua ? `<button class="lnk" data-bo="${esc(d.ma)}" aria-label="Bỏ ${esc(d.ten)}">✕</button>` : ""}</td></tr>`;
      }
      h += `</tbody><tfoot><tr><td colspan="3">Cộng ${NHOM2[nh].toLowerCase()}</td>
      <td class="num ${vuot ? "do" : ""}"><b>${tien2(t)}</b></td><td></td></tr>`;
      h += `<tr><td colspan="3" class="mut">Định mức tháng</td><td class="num mut">${hm !== null ? tien2(hm) : "chưa đặt"}</td><td></td></tr>`;
      h += `</tfoot></table></div>`;
      if (vuot) h += `<p class="canhbao nang">Vượt định mức ${tien2(t - hm)}</p>`;
    }
    const cg = S2.dong.filter((d) => !d.don_gia).length, nop = duocNopDon();
    o.innerHTML = the(`<h3>Hàng đã chọn <span class="mut">(${S2.dong.length} món)</span></h3>${h}
    <p style="margin-top:12px"><b>Tổng cộng: ${tien2(tongCaDon())}</b></p>
    ${cg ? `<p class="mut">${cg} món chưa có giá</p>` : ""}
    ${sua ? nop ? `<button class="full" id="vgui">${don2 && don2.trang_thai === "tra_lai" ? "Gửi lại" : "Gửi"}</button>` : "" : `<button class="sec full" id="vin"><i class="ic" data-i="in"></i> In</button>
         ${don2 && don2.trang_thai === "da_gui" && nop ? '<button class="sec full" id="vthu">Sửa lại</button>' : don2 && don2.trang_thai === "da_duyet" ? nhanHangDuoc() ? `<p class="mut">Phòng đã duyệt. Nhận hàng xong thì bấm xác nhận; thiếu hoặc sai món nào ghi vào ô dưới, phòng sẽ được báo ngay.</p>
                <label for="vnhg">Thiếu / sai (bỏ trống nếu đủ)</label><textarea id="vnhg" rows="2"></textarea>
                <button class="full" id="vnhan"><i class="ic" data-i="xong"></i> Khoa đã nhận hàng</button>` : dongNhanHang(don2) || '<p class="mut">Phòng đã duyệt. Cần sửa thì nhờ phòng trả lại đơn.</p>' : ""}`}
  `);
    o.querySelectorAll("[data-sl]").forEach((i) => i.onchange = () => doiSL2(i.dataset.sl, i.value));
    o.querySelectorAll("[data-bo]").forEach((b) => b.onclick = () => boMon2(b.dataset.bo));
    if ($("#vin")) $("#vin").onclick = inGiay;
    if ($("#vthu")) $("#vthu").onclick = thuHoi2;
    if ($("#vnhan")) $("#vnhan").onclick = nhanHang;
    if ($("#vgui")) $("#vgui").onclick = gui;
  }
  function veChon() {
    const o = $("#vchon");
    if (!o) return;
    if (!suaDuocDon() && don().don) {
      o.innerHTML = the("<h3>Chọn hàng</h3>");
      return;
    }
    o.innerHTML = the(`<h3>Chọn hàng</h3>
    <label for="vq">Tên hàng</label>
    <input id="vq" placeholder="Tìm tên hàng" autocomplete="off" value="${esc(tim.q)}">
    <label for="vnhom">Nhóm</label>
    <select id="vnhom">
      <option value="">Tất cả</option>
      ${Object.entries(NHOM2).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}
    </select>
    <div id="vkq" style="margin-top:10px"></div>
`);
    $("#vnhom").value = tim.nhom;
    let hen = null;
    const go = () => {
      tim.q = $("#vq").value;
      tim.nhom = $("#vnhom").value;
      timHang2();
    };
    $("#vq").oninput = () => {
      clearTimeout(hen);
      hen = setTimeout(go, 250);
    };
    $("#vq").onkeydown = (e) => {
      if (e.key === "Enter") {
        clearTimeout(hen);
        go();
      }
    };
    $("#vnhom").onchange = go;
    if (tim.q || tim.nhom) timHang2();
  }
  async function timHang2() {
    const o = $("#vkq");
    if (!o) return;
    if (!khongDau(tim.q) && !tim.nhom) return o.innerHTML = "";
    o.innerHTML = '<p class="mut">Đang tìm…</p>';
    let data;
    try {
      data = await timHang(tim.q, tim.nhom);
    } catch (e) {
      if ($("#vkq")) o.innerHTML = loi(e);
      return;
    }
    if (!$("#vkq")) return;
    if (!data.length) return o.innerHTML = '<p class="mut">Không tìm thấy</p>';
    const daCo = Object.fromEntries(don().dong.map((d) => [d.ma, d.so_luong])), GH = GIOI_HAN_TIM;
    o.innerHTML = `<div class="cuon"><table class="tb tb-vpp"><tbody>${data.map((d) => `<tr
      data-ten="${esc(d.ten)}" data-nhom="${esc(d.nhom)}" data-dvt="${esc(d.dvt)}">
      <td>${esc(d.ten)}<div class="mut">${NHOM2[d.nhom]} · ${esc(d.dvt)}</div></td>
      <td class="num">${d.ma in daCo ? oSL(d.ma, daCo[d.ma], d.ten) : `<button class="sec" data-them="${esc(d.ma)}">Thêm</button>`}</td></tr>`).join("")}</tbody></table></div>
    ${data.length >= GH ? `<p class="mut">${GH}/${GH}+ món</p>` : ""}`;
    o.querySelectorAll("[data-them]").forEach((b) => b.onclick = () => them(b.dataset.them, b));
    ganOSL(o);
  }
  var oSL = (ma, sl, ten) => `<span class="dem" data-ma="${esc(ma)}">
  <button type="button" class="sec dem-n" data-bot="${esc(ma)}" aria-label="Bớt ${esc(ten)}">−</button>
  <input class="dem-o" type="number" inputmode="decimal" min="0.01" step="any" value="${sl}"
         data-osl="${esc(ma)}" aria-label="Số lượng ${esc(ten)}">
  <button type="button" class="sec dem-n" data-cong="${esc(ma)}" aria-label="Thêm ${esc(ten)}">+</button>
  <button type="button" class="sec dem-x" data-bo="${esc(ma)}" aria-label="Bỏ ${esc(ten)} khỏi đơn"><i class="ic" data-i="xoa"></i></button></span>`;
  function ganOSL(o) {
    const lam = (ma, sl) => sl > 0 ? doiSL2(ma, sl) : boMon2(ma);
    o.querySelectorAll("[data-osl]").forEach((i) => {
      i.onchange = () => lam(i.dataset.osl, soLuong(i.value));
      i.onkeydown = (e) => {
        if (e.key === "Enter") i.blur();
      };
    });
    const so = (ma) => {
      const d = don().dong.find((x) => x.ma === ma);
      return d ? d.so_luong : 0;
    };
    o.querySelectorAll("[data-cong],[data-bot],[data-bo]").forEach((b) => b.onmousedown = (e) => e.preventDefault());
    o.querySelectorAll("[data-cong]").forEach((b) => b.onclick = () => lam(b.dataset.cong, so(b.dataset.cong) + 1));
    o.querySelectorAll("[data-bot]").forEach((b) => b.onclick = () => lam(b.dataset.bot, so(b.dataset.bot) - 1));
    o.querySelectorAll("[data-bo]").forEach((b) => b.onclick = () => boMon2(b.dataset.bo));
  }
  async function them(ma, nut) {
    const tr = nut && nut.closest("tr"), m = tr && tr.dataset || {};
    const viec = themMon2(ma, { ten: m.ten, nhom: m.nhom, dvt: m.dvt });
    veDon();
    veTong();
    if (tr) {
      const td = tr.querySelector("td:last-child");
      if (td) {
        td.innerHTML = oSL(ma, 1, m.ten || ma);
        ganOSL(tr);
        const i = td.querySelector("[data-osl]");
        if (i) {
          i.focus();
          i.select();
        }
      }
    }
    try {
      await viec;
    } catch (e) {
      veDon();
      veTong();
      timHang2();
      toast("Không thêm được: " + (e.message || e));
    }
  }
  function doiSL2(ma, v) {
    try {
      if (!doiSL(ma, v)) return;
      const d = don().dong.find((x) => x.ma === ma);
      const i = document.querySelector(`[data-osl="${ma}"]`);
      if (i && d && Number(i.value) !== d.so_luong) i.value = d.so_luong;
      veDon();
      veTong();
    } catch (e) {
      toast(e.message || e);
    }
  }
  async function boMon2(ma) {
    const viec = boMon(ma);
    veDon();
    veTong();
    const o = document.querySelector(`[data-ma="${ma}"]`), td = o && o.closest("td");
    if (td) {
      td.innerHTML = `<button class="sec" data-them="${esc(ma)}">Thêm</button>`;
      const b = td.querySelector("[data-them]");
      if (b) b.onclick = () => them(ma, b);
    }
    try {
      await viec;
    } catch (e) {
      veDon();
      veTong();
      timHang2();
      toast("Không bỏ được: " + (e.message || e));
    }
  }
  async function nhanHang() {
    const nut = $("#vnhan"), ghi = $("#vnhg") && $("#vnhg").value || "";
    try {
      ban(nut, true);
      await daNhanHang2(ghi);
      toast(ghi.trim() ? "Đã xác nhận, phòng đã được báo phần thiếu/sai" : "Đã xác nhận khoa nhận đủ hàng");
      ve();
    } catch (e) {
      toast("Không xác nhận được: " + (e.message || e));
      ban(nut, false);
    }
  }
  async function thuHoi2() {
    const nut = $("#vthu");
    try {
      ban(nut, true);
      await thuHoiDon();
      toast("Đã thu hồi. Sửa xong gửi lại");
      ve();
    } catch (e) {
      toast(e.message || e);
      ban(nut, false);
    }
  }
  async function gui() {
    const nut = $("#vgui");
    try {
      ban(nut, true);
      await guiDon2();
      toast("Đã gửi đơn lên phòng");
      ve();
    } catch (e) {
      toast("Không gửi được: " + (e.message || e));
      ban(nut, false);
    }
  }
  var TT = {
    chua_lap: '<span class="tag">Chưa lập</span>',
    nhap: '<span class="tag">Đang nhập</span>',
    da_gui: '<span class="tag bq">Chờ duyệt</span>',
    da_duyet: '<span class="tag grn">Đã duyệt</span>',
    tra_lai: '<span class="tag red">Đã trả lại</span>'
  };
  var qt = { ky: null, hang: [], moDon: null, laTCHC: false };
  var o3 = (chi, hm, nhan) => {
    const o = oDinhMuc(chi, hm);
    if (o.trong) return `<td class="num" data-nhan="${nhan || ""}"></td>`;
    return `<td class="num ${o.vuot ? "do" : ""}" data-nhan="${nhan || ""}">${o.chi ? tien2(o.chi) : "—"}<div class="mut">${o.chuaDat ? "chưa đặt ĐM" : "/ " + tien2(o.hm)}${o.vuot ? " · +" + tien2(o.du) : ""}</div></td>`;
  };
  async function veQT() {
    const n = $("#nd");
    n.innerHTML = '<p class="mut">Đang tải…</p>';
    let r;
    try {
      r = await moQT2(qt.ky && qt.ky.id);
    } catch (e) {
      if ($("#nd")) n.innerHTML = luiQT() + the(loi(e));
      ganLui();
      return;
    }
    if (!$("#nd")) return;
    qt.laTCHC = r.laTCHC;
    if (!r.ky) {
      n.innerHTML = luiQT() + the('<h3>Quản lý kỳ</h3><p class="mut">Chưa có kỳ nào.</p>');
      ganLui();
      return;
    }
    qt.ky = r.ky;
    qt.hang = r.tinhHinh;
    const { cho, duyet, chua, tong, vuot, coVuot } = r.tomTat;
    n.innerHTML = luiQT() + the(`
    <div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">Kỳ ${esc(thangVN2(qt.ky.thang))}</h3>
      <span class="tag ${qt.ky.trang_thai === "mo" ? "grn" : "bq"}">${{ mo: "Đang mở", khoa: "Đã khoá", da_duyet: "Đã duyệt chi", da_thanh_toan: "Đã thanh toán" }[qt.ky.trang_thai]}</span>
    </div>
    <label for="qky">Chọn kỳ</label>
    <select id="qky">${r.kyDs.map((k) => `<option value="${k.id}"${k.id === qt.ky.id ? " selected" : ""}>${thangVN2(k.thang)}</option>`).join("")}</select>
    <p class="mut">${duyet} khoa đã duyệt · ${cho} chờ duyệt · ${chua} chưa gửi · tạm tính <b>${tien2(tong)}</b></p>
    ${coVuot ? `<p class="canhbao nang">${Object.entries(vuot).map(([nh, v]) => `<b>${nh}</b>: ${v.so} khoa vượt ${tien2(v.tien)}`).join("<br>")}</p>` : ""}
    ${qt.ky.trang_thai === "mo" ? (cho ? `<p class="canhbao">Còn ${cho} đơn chờ duyệt, khoá kỳ thì mấy đơn đó không vào bảng tổng hợp.</p>` : "") + '<button class="full" id="qkhoa">Khoá kỳ và gom bảng tổng hợp</button>' : '<button class="sec full" id="qmo">Mở lại kỳ</button><button class="sec full" id="qcp"><i class="ic" data-i="in"></i> In phiếu cấp phát</button>'}
  `) + `<div id="qds"></div><div id="qth"></div>`;
    $("#qky").onchange = (e) => {
      qt.ky = r.kyDs.find((k) => k.id === e.target.value);
      qt.moDon = null;
      veQT();
    };
    ganLui();
    if ($("#qkhoa")) $("#qkhoa").onclick = () => doiKy3("khoa");
    if ($("#qmo")) $("#qmo").onclick = () => doiKy3("mo");
    if ($("#qcp")) $("#qcp").onclick = inCapPhat;
    veDS();
    if (qt.ky.trang_thai !== "mo") veTongHop();
  }
  var ganLui = () => {
    if ($("#vluiq")) $("#vluiq").onclick = () => {
      const a = app();
      a.quayLai ? a.quayLai() : a.veTab("tk");
    };
  };
  function veDS() {
    const o = $("#qds");
    if (!o) return;
    o.innerHTML = the(`<h3>Đơn từng khoa</h3>
    <div class="cuon"><table class="tb tb-vpp tb-khoa"><thead><tr><th>Tổ</th><th>Khoa / phòng</th>
      <th class="num">VPP</th><th class="num">DCHC</th><th class="num">BM</th><th>Tình trạng</th></tr></thead><tbody>
    ${qt.hang.map((h) => `<tr${h.dang_ky_id ? ` data-don="${h.dang_ky_id}" data-khoa="${esc(h.ten)}" style="cursor:pointer"` : ""}>
      <td class="num to" data-nhan="Tổ">${h.to_so}</td>
      <td class="khoa"><b>${esc(h.ten)}</b><div class="mut">Tổ ${h.to_so} · ${h.khoi === "VP" ? "khối văn phòng" : "khối khoa"}</div></td>
      ${["vpp", "dchc", "bm"].map((k, i) => o3(h["chi_" + k], h["hm_" + k], NHOM_MA2[i])).join("")}
      <td data-nhan="Tình trạng">${TT[h.trang_thai] || esc(h.trang_thai)}</td></tr>`).join("")}
    </tbody></table></div>
`);
    o.querySelectorAll("[data-don]").forEach((tr) => tr.onclick = () => xemDon(tr.dataset.don, tr.dataset.khoa));
  }
  function xemDon(id, tenKhoa) {
    return moMan(() => veXemDon(id, tenKhoa));
  }
  async function veXemDon(id, tenKhoa) {
    const o = $("#qth");
    if (!o) return;
    o.innerHTML = the('<p class="mut">Đang tải đơn…</p>');
    let r;
    try {
      r = await moDonKhoa(id, qt.ky, qt.laTCHC);
    } catch (e) {
      if ($("#qth")) o.innerHTML = the(loi(e));
      return;
    }
    if (!$("#qth")) return;
    if (!r) return o.innerHTML = the('<p class="mut">Không tìm thấy đơn này.</p>');
    const { don: d, dong: ds, tong, suaSLDuoc } = r;
    const v = vuotCuaKhoa(qt.hang.find((x) => x.dang_ky_id === id));
    qt.moDon = id;
    o.innerHTML = the(`<div class="row" style="justify-content:space-between;align-items:baseline">
      <h3 style="margin:0">${esc(tenKhoa)}</h3>${d.nhan_hang_luc ? '<span class="tag grn">Khoa đã nhận hàng</span>' : TT[d.trang_thai] || ""}</div>${dongNhanHang(d)}
    ${d.gui_luc ? `<p class="mut">Gửi lúc ${esc(ngayVN2(d.gui_luc))}</p>` : ""}
    ${v.length ? `<p class="canhbao nang">${vuotChu(v)}</p>` : ""}
    <div class="cuon"><table class="tb tb-vpp"><thead><tr><th>Tên hàng</th><th>Nhóm</th><th>ĐVT</th><th class="num">SL</th><th class="num">Thành tiền</th></tr></thead><tbody>
    ${ds.map((x) => `<tr><td>${esc(x.ten)}${x.so_luong_khoa != null && x.so_luong_khoa !== x.so_luong ? `<div class="mut">Khoa đăng ký ${x.so_luong_khoa} ${esc(x.dvt)}</div>` : ""}</td>
      <td>${x.nhom}</td><td>${esc(x.dvt)}</td>
      <td class="num">${suaSLDuoc ? `<input class="sl-sua" type="number" inputmode="decimal" min="0.01" step="any" value="${x.so_luong}"
                data-sua="${esc(x.ma)}" aria-label="Số lượng ${esc(x.ten)}">` : x.so_luong}</td>
      <td class="num">${x.don_gia ? tien2(x.so_luong * x.don_gia) : '<span class="mut">—</span>'}</td></tr>`).join("")}
    </tbody><tfoot><tr><td colspan="4"><b>Cộng</b></td><td class="num"><b>${tien2(tong)}</b></td></tr></tfoot></table></div>
    ${d.trang_thai === "da_gui" ? `
      <button class="full" id="qduyet">Duyệt đơn này</button>
      <label for="qlydo" style="margin-top:10px">Lý do trả lại</label>
      <input id="qlydo" placeholder="Lý do">
      <button class="sec full" id="qtra">Trả lại khoa</button>` : ""}
    ${d.trang_thai === "da_duyet" && !d.nhan_hang_luc ? '<button class="sec full" id="qhoan">Bỏ duyệt</button>' : ""}`);
    o.querySelectorAll("[data-sua]").forEach((i) => {
      i.onkeydown = (e) => {
        if (e.key === "Enter") i.blur();
      };
      i.onchange = async () => {
        try {
          qt.hang = await suaSLPhong2(id, i.dataset.sua, i.value, qt.ky.id);
        } catch (e) {
          return toast("Không sửa được: " + (e.message || e));
        }
        toast("Đã sửa số lượng");
        veDS();
        veXemDon(id, tenKhoa);
      };
    });
    if ($("#qduyet")) $("#qduyet").onclick = () => chotDon3(id, "da_duyet");
    if ($("#qhoan")) $("#qhoan").onclick = () => chotDon3(id, "da_gui");
    if ($("#qtra")) $("#qtra").onclick = () => chotDon3(id, "tra_lai", $("#qlydo").value);
  }
  async function chotDon3(id, tt, ly) {
    try {
      toast(await chotDon2(id, tt, ly));
      veQT();
    } catch (e) {
      toast(/lý do/.test(e.message || "") ? e.message : "Không lưu được: " + (e.message || e));
    }
  }
  async function doiKy3(tt) {
    try {
      toast(await doiKy2(qt.ky, tt));
      veQT();
    } catch (e) {
      toast("Không đổi được: " + (e.message || e));
    }
  }
  async function veTongHop() {
    const o = $("#qth");
    if (!o || qt.moDon) return;
    o.innerHTML = the('<p class="mut">Đang gom…</p>');
    let r;
    try {
      r = await tongHop2(qt.ky.id);
    } catch (e) {
      if ($("#qth")) o.innerHTML = the(loi(e));
      return;
    }
    if (!$("#qth")) return;
    if (!r.data.length) return o.innerHTML = the('<h3>Bảng tổng hợp</h3><p class="mut">Chưa có đơn nào được duyệt.</p>');
    const h = r.nhom.map((g) => `<h4 style="margin:14px 0 6px">${NHOM2[g.nhom]} <span class="mut">(${g.ds.length} mặt hàng)</span></h4>
      <div class="cuon"><table class="tb tb-vpp"><thead><tr><th>Mã</th><th>Tên hàng</th><th>ĐVT</th><th class="num">SL</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead><tbody>
      ${g.ds.map((x) => `<tr><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.dvt)}</td>
        <td class="num">${Number(x.so_luong)}</td>
        <td class="num">${Number(x.don_gia) ? tien2(x.don_gia) : '<span class="mut">—</span>'}</td>
        <td class="num">${Number(x.thanh_tien) ? tien2(x.thanh_tien) : ""}</td></tr>`).join("")}
      </tbody><tfoot><tr><td colspan="5"><b>Cộng ${NHOM2[g.nhom].toLowerCase()}</b></td><td class="num"><b>${tien2(g.tong)}</b></td></tr></tfoot></table></div>`).join("");
    o.innerHTML = the(`<h3>Bảng tổng hợp gửi đối tác</h3>
    ${h}<p style="margin-top:12px"><b>Tổng cả ba nhóm: ${tien2(r.tong)}</b></p>
    <button class="sec" id="qchep">Sao chép bảng</button>`);
    $("#qchep").onclick = async () => {
      try {
        await navigator.clipboard.writeText(bangDan(r.data));
        toast("Đã sao chép, dán thẳng vào Excel được");
      } catch (e) {
        toast("Trình duyệt không cho sao chép, bôi đen bảng rồi Ctrl+C");
      }
    };
  }
  var bg = { ky: null, ds: [], dvt: [], q: "", nhom: "", chiDoi: false, caNgung: false };
  async function veGia(kyId) {
    const n = $("#nd");
    n.innerHTML = '<p class="mut">Đang tải bảng giá…</p>';
    let r;
    try {
      r = await moGia2(kyId || bg.ky && bg.ky.id, bg.caNgung);
    } catch (e) {
      if ($("#nd")) n.innerHTML = luiQT() + the(loi(e));
      ganLui();
      return;
    }
    if (!$("#nd")) return;
    if (!r.ky) {
      n.innerHTML = luiQT() + the('<p class="mut">Chưa có kỳ nào.</p>');
      ganLui();
      return;
    }
    bg.ky = r.ky;
    bg.ds = r.bangGia;
    if (r.dvt.length) bg.dvt = r.dvt;
    const { doi, trong } = demGia(bg.ds);
    n.innerHTML = luiQT() + the(`
    <h3>Danh mục và giá ${esc(thangVN2(bg.ky.thang))}</h3>
    <label for="gky">Kỳ</label>
    <select id="gky">${r.kyDs.map((k) => `<option value="${k.id}"${k.id === bg.ky.id ? " selected" : ""}>${thangVN2(k.thang)}</option>`).join("")}</select>
    <label for="gq">Tìm tên hàng</label>
    <input id="gq" placeholder="Tìm tên hàng" autocomplete="off" value="${esc(bg.q)}">
    <label for="gnhom">Nhóm</label>
    <select id="gnhom"><option value="">Tất cả</option>
      ${Object.entries(NHOM2).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
    <label class="oto"><input type="checkbox" id="gdoi"${bg.chiDoi ? " checked" : ""}> Chỉ hiện món đã đổi giá kỳ này</label>
    <label class="oto"><input type="checkbox" id="gngung"${bg.caNgung ? " checked" : ""}> Hiện cả món đã ngừng dùng</label>
    <p class="mut">Đã sửa <b>${doi}</b> món${trong ? ` · <b>${trong}</b> món chưa có giá` : ""}</p>
  `) + the(`<h3>Thêm món vào danh mục</h3>
    <label for="dten">Tên hàng</label><input id="dten" autocomplete="off">
    <div class="hai">
      <div><label for="dn2">Nhóm</label><select id="dn2">
        ${Object.entries(NHOM2).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
      <div><label for="dd2">Đơn vị tính</label><select id="dd2">
        ${bg.dvt.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join("")}</select></div>
      <div><label for="dg2">Đơn giá</label><input id="dg2" type="number" inputmode="decimal" min="0" step="any" value=""></div>
    </div>
    <button class="full" id="dthem">Thêm vào danh mục</button>
    <div id="dbao"></div>`) + '<div id="gkq"></div>';
    ganLui();
    $("#gky").onchange = (e) => veGia(e.target.value);
    let hen = null;
    $("#gq").oninput = () => {
      clearTimeout(hen);
      hen = setTimeout(() => {
        bg.q = $("#gq").value;
        veBangGia();
      }, 250);
    };
    $("#gnhom").value = bg.nhom;
    $("#gnhom").onchange = (e) => {
      bg.nhom = e.target.value;
      veBangGia();
    };
    $("#gdoi").onchange = (e) => {
      bg.chiDoi = e.target.checked;
      veBangGia();
    };
    $("#gngung").onchange = (e) => {
      bg.caNgung = e.target.checked;
      veGia(bg.ky.id);
    };
    $("#dthem").onclick = () => themMon3(false);
    veBangGia();
  }
  function veBangGia() {
    const o = $("#gkq");
    if (!o) return;
    const ds = locGia(bg.ds, bg), GHG = GIOI_HAN_GIA;
    if (!ds.length) return o.innerHTML = the('<p class="mut">Không có món nào khớp.</p>');
    o.innerHTML = the(`<div class="cuon"><table class="tb tb-vpp"><thead><tr>
      <th>Tên hàng</th><th>ĐVT</th><th class="num">Giá kỳ trước</th><th class="num">Giá kỳ này</th><th class="num">Chênh</th><th></th></tr></thead><tbody>
    ${ds.slice(0, GHG).map((x) => {
      const g = Number(x.don_gia), t = x.gia_truoc == null ? null : Number(x.gia_truoc), ch = chenhGia(x), ngung = x.dang_dung === false;
      return `<tr${ngung ? ' class="mo"' : ""}><td>${esc(x.ten)}<div class="mut">${x.nhom} · ${esc(x.ma)}${ngung ? " · ngừng dùng" : ""}</div></td>
        <td>${esc(x.dvt)}</td>
        <td class="num mut">${t ? tien2(t) : "—"}</td>
        <td class="num"><input class="sl" type="number" inputmode="decimal" min="0" step="any"
            value="${g || ""}" data-gia="${esc(x.ma)}" aria-label="Đơn giá ${esc(x.ten)}"></td>
        <td class="num ${ch && ch > 0 ? "do" : ""}">${ch == null ? "" : (ch > 0 ? "+" : "") + ch.toLocaleString("vi-VN")}</td>
        <td><button class="lnk" data-tat="${esc(x.ma)}" data-dd="${ngung ? 0 : 1}"
            aria-label="${ngung ? "Dùng lại" : "Ngừng dùng"} ${esc(x.ten)}">${ngung ? '<i class="ic" data-i="chay"></i>' : '<i class="ic" data-i="tam-dung"></i>'}</button></td></tr>`;
    }).join("")}
    </tbody></table></div>${ds.length > GHG ? `<p class="mut">Hiện ${GHG}/${ds.length} món. Gõ tên để thu hẹp.</p>` : ""}`);
    o.querySelectorAll("[data-gia]").forEach((i) => i.onchange = () => luuGia2(i.dataset.gia, i.value, i));
    o.querySelectorAll("[data-tat]").forEach((b) => b.onclick = () => tatMon(b.dataset.tat, b.dataset.dd === "1"));
  }
  async function luuGia2(ma, v, o) {
    const d = bg.ds.find((x) => x.ma === ma);
    if (!d) return;
    try {
      await luuGia(bg.ky.id, d, v);
    } catch (e) {
      return toast(/hợp lệ/.test(e.message || "") ? e.message : "Không lưu được: " + (e.message || e));
    }
    o.classList.add("luu-xong");
    toast("Đã lưu giá");
    veBangGia();
  }
  async function themMon3(ep) {
    const nut = $("#dthem"), bao = $("#dbao");
    ban(nut, true);
    let ma;
    try {
      ma = await themMonDM({ ten: $("#dten").value, nhom: $("#dn2").value, dvt: $("#dd2").value, gia: $("#dg2").value }, ep);
    } catch (e) {
      ban(nut, false);
      if (/Chưa có tên/.test(e.message || "")) return toast(e.message);
      bao.innerHTML = `<p class="canhbao nang">${esc(e.message || e)}</p>${laTrungTen(e) ? '<button class="sec" id="dep">Vẫn thêm</button>' : ""}`;
      if ($("#dep")) $("#dep").onclick = () => themMon3(true);
      return;
    }
    ban(nut, false);
    bao.innerHTML = "";
    $("#dten").value = "";
    $("#dg2").value = "";
    toast("Đã thêm, mã " + ma);
    veGia(bg.ky && bg.ky.id);
  }
  async function tatMon(ma, dang) {
    try {
      await datDangDung2(ma, !dang);
    } catch (e) {
      return toast("Không đổi được: " + (e.message || e));
    }
    toast(dang ? "Đã ngừng dùng" : "Đã dùng lại");
    veGia(bg.ky && bg.ky.id);
  }
  async function inGiay() {
    const S2 = don();
    if (!S2.dong.length) return toast("Chưa chọn món nào");
    const nut = $("#vin");
    ban(nut, true);
    const ky2 = await tenNguoiKy(S2.don && S2.don.id);
    ban(nut, false);
    const d = new Date(S2.don && S2.don.gui_luc ? S2.don.gui_luc : Date.now());
    const sNgay = `Dầu Tiếng, ngày ${String(d.getDate()).padStart(2, "0")} tháng ${String(d.getMonth() + 1).padStart(2, "0")} năm ${d.getFullYear()}`;
    const t = new Date(S2.ky.thang);
    const sThang = `THÁNG ${t.getMonth() + 1} / ${t.getFullYear()}`;
    const tenKhoa = S2.toKhoa && S2.toKhoa.ten || "", soTo = S2.toKhoa ? S2.toKhoa.to_so : "";
    let h = "";
    for (const nh of NHOM_MA2) {
      const ds = S2.dong.filter((x) => x.nhom === nh);
      if (!ds.length) continue;
      h += `<section class="to-in">
      <img class="in-logo" src="logo.png" alt="" width="64" height="64">
      <div class="in-dau">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div>
      <div class="in-khoa">KHOA/ PHÒNG: ${esc(tenKhoa)}</div>
      ${soTo ? `<div class="in-to">TỔ ${soTo}</div>` : ""}
      <h1 class="in-tieu">GIẤY ĐỀ NGHỊ CUNG CẤP ${TEN_IN2[nh]} ${sThang}</h1>
      <table class="in-bang"><thead><tr>
        <th style="width:8%">STT</th><th>TÊN HÀNG</th><th style="width:12%">NHÓM</th>
        <th style="width:10%">ĐVT</th><th style="width:10%">SL</th><th style="width:20%">GHI CHÚ</th>
      </tr></thead><tbody>
      ${ds.map((x, i) => `<tr><td class="gi">${i + 1}</td><td>${esc(x.ten)}</td><td class="gi">${nh}</td>
        <td class="gi">${esc(x.dvt)}</td><td class="gi">${x.so_luong}</td><td>${esc(x.ghi_chu || "")}</td></tr>`).join("")}
      </tbody></table>
      <div class="in-ngay">${sNgay}</div>
      <div class="in-ky"><div><b>Phòng TCHC</b><div class="in-ten">${esc(ky2.tchc)}</div></div>
        <div><b>Trưởng khoa/phòng</b><div class="in-ten">&nbsp;</div></div></div>
    </section>`;
    }
    raGiay(h);
  }
  async function inCapPhat() {
    const nut = $("#qcp");
    ban(nut, true);
    let to, ky2;
    try {
      [to, ky2] = await Promise.all([phieuCapPhat2(qt.ky.id), tenNguoiKy(null)]);
    } catch (e) {
      ban(nut, false);
      return toast("Không lấy được dữ liệu: " + (e.message || e));
    }
    ban(nut, false);
    if (!to.length) return toast("Chưa có đơn nào được duyệt trong kỳ này");
    const d = /* @__PURE__ */ new Date();
    const sNgay = `Ngày ${String(d.getDate()).padStart(2, "0")} tháng ${String(d.getMonth() + 1).padStart(2, "0")} năm ${d.getFullYear()}`;
    const so = (x) => Number(x) ? Number(x).toLocaleString("vi-VN") : "";
    const h = to.map((t) => `<section class="to-in">
      <img class="in-logo" src="logo.png" alt="" width="64" height="64">
      <div class="in-dau">CÔNG TY CAO SU DẦU TIẾNG</div>
      <div class="in-dau">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div>
      <div class="in-to">TỔ ${t.to}</div>
      <h1 class="in-tieu">PHIẾU CẤP PHÁT</h1>
      <div class="in-giua">Đối tượng xuất: ${esc(t.khoa)}, ${TEN_IN2[t.nhom]}</div>
      <table class="in-bang in-cp"><thead><tr>
        <th style="width:7%">STT</th><th>Tên hàng và quy cách phẩm chất</th>
        <th style="width:11%">Đơn vị tính</th><th style="width:10%">Số lượng</th>
        <th style="width:14%">Giá đơn vị</th><th style="width:16%">Thành tiền</th>
      </tr></thead><tbody>
      ${t.ds.map((x, i) => `<tr><td class="gi">${i + 1}</td><td>${esc(x.ten)}</td><td class="gi">${esc(x.dvt)}</td>
        <td class="gi">${Number(x.so_luong)}</td><td class="ph">${so(x.don_gia)}</td><td class="ph">${so(x.thanh_tien)}</td></tr>`).join("")}
      <tr><td class="gi"></td><td><b>Cộng</b></td><td></td><td></td><td></td>
        <td class="ph"><b>${t.tong.toLocaleString("vi-VN")}</b></td></tr>
      </tbody></table>
      <div class="in-chu">- Cộng thành tiền (viết bằng chữ): <i>${esc(docSo(t.tong))}</i></div>
      <div class="in-ngay">${sNgay}</div>
      <div class="in-ky in-ky4">
        <div><b>PTCHC</b><div class="in-ten">${esc(ky2.tchc)}</div></div>
        <div><b>NGƯỜI NHẬN CẤP PHÁT</b><div class="in-ten">&nbsp;</div></div>
        <div><b>NGƯỜI CẤP PHÁT</b><div class="in-ten">&nbsp;</div></div>
        <div><b>NGƯỜI LẬP PHIẾU</b><div class="in-ten">&nbsp;</div></div>
      </div>
    </section>`).join("");
    raGiay(h);
  }
  function raGiay(h) {
    let o = document.getElementById("vinra");
    if (!o) {
      o = document.createElement("div");
      o.id = "vinra";
      document.body.appendChild(o);
    }
    o.innerHTML = h;
    document.body.classList.add("dang-in");
    const xong = () => {
      document.body.classList.remove("dang-in");
      o.innerHTML = "";
    };
    window.addEventListener("afterprint", xong, { once: true });
    setTimeout(() => {
      try {
        window.print();
      } catch (e) {
        xong();
        toast("Trình duyệt không mở được hộp in");
      }
    }, 50);
  }
  addEventListener("pagehide", () => {
    if (conChoGhi()) ghiNot();
  });
  addEventListener("visibilitychange", () => {
    if (document.hidden && conChoGhi()) ghiNot();
  });
  window.VPP = { ve, qt: veQT, gia: veGia, dm: veGia, laTCHC: () => qt.laTCHC, docSo, ghiNot };
})();

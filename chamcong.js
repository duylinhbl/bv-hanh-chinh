// TỰ SINH từ src/cham_cong/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/cham_cong/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/cham_cong/du_lieu.js
  var sb = () => mayChu();
  var rpc = async (ham, thamSo) => lay(await sb().rpc(ham, thamSo));
  var dsBang = (thang) => rpc("bang_cong_ds", { p_thang: thang });
  var moBang = (khoaId, thang) => rpc("bang_cong_mo", { p_khoa: khoaId, p_thang: thang });
  var ghiO = (bangId, ds) => rpc("bang_cong_ghi", { p_bang: bangId, p_o: ds });
  var ghiLamThem = (bangId, ds) => rpc("bang_cong_ghi_lam_them", { p_bang: bangId, p_o: ds });
  var ghiAbc = (bangId, ds) => rpc("bang_cong_ghi_abc", { p_bang: bangId, p_ds: ds });
  var xacNhan = (bangId) => rpc("bang_cong_xac_nhan", { p_bang: bangId });
  var moLai = (bangId) => rpc("bang_cong_mo_lai", { p_bang: bangId });
  var luuNguoi = (nguoiId2, nhom, theoGio) => rpc("cham_cong_nguoi_luu", { p_nguoi: nguoiId2, p_nhom: nhom, p_theo_gio: theoGio });
  var dsNgayLe = (nam) => rpc("ngay_le_ds", { p_nam: nam });
  var luuNgayLe = (ngay, ten, xoa) => rpc("ngay_le_luu", { p_ngay: ngay, p_ten: ten, p_xoa: !!xoa });
  var luuDanhMuc = (loai, ds) => rpc("dm_cham_cong_luu", { p_loai: loai, p_ds: ds });
  var nhatKy = (bangId) => rpc("bang_cong_nhat_ky", { p_bang: bangId });
  var lechToanVien = (thang) => rpc("bang_cong_lech_ds", { p_thang: thang });

  // src/cham_cong/nghiep_vu_ky_hieu.js
  var ngayThang = (d) => d.slice(8, 10) + "/" + d.slice(5, 7);
  var thangNam = (d) => d.slice(5, 7) + "/" + d.slice(0, 4);
  function dungKiem(r) {
    const ca = {}, lech = {};
    const nghi = new Set((r.nghi || []).map((x) => x.n + "|" + x.d));
    if (!Array.isArray(r.kh_rieng)) return { co: false, khRieng: /* @__PURE__ */ new Set(), ca, bu: /* @__PURE__ */ new Set(), khongBu: /* @__PURE__ */ new Set(), lech, nghi };
    (r.ca || []).forEach((x) => {
      ca[x.n + "|" + x.d] = x.k || [];
    });
    (r.lech || []).forEach((x) => {
      lech[x.n + "|" + x.d] = x.loi;
    });
    return { co: true, khRieng: new Set(r.kh_rieng), ca, bu: new Set(r.bu || []), khongBu: new Set(r.khong_bu || []), lech, nghi };
  }
  function loiKyHieu(S, nguoi, ngay, ma) {
    if (!ma || !S.kiem.co) return null;
    const k = S.kh[ma];
    if (!k || !k.hoat_dong) return `Ký hiệu ${ma} không có trong danh mục`;
    if (k.la_phep_nam) {
      const loai = (S.ngay.find((x) => x.ngay === ngay) || {}).loai;
      const ten = { t7: "thứ 7", cn: "chủ nhật", le: "ngày lễ" }[loai];
      if (ten) return `Ngày ${ngayThang(ngay)} là ${ten}, không chấm được ${ma}`;
    }
    const K = S.kiem, caNgay = K.ca[nguoi.id + "|" + ngay];
    if (caNgay && (caNgay.includes(ma) || ma === "Tˣ" && caNgay.includes("T"))) return null;
    if (caNgay && ma === "I" && caNgay.includes("I'") && caNgay.includes("T")) return null;
    if (!k.dung_chung && !K.khRieng.has(ma)) return `${S.khoa.ten} không dùng ký hiệu ${ma}`;
    if (k.kiem_lich === "ca") {
      if (!caNgay) return `${nguoi.ho_ten} không có ca trực ngày ${ngayThang(ngay)}, không chấm được ${ma}`;
      if (!caNgay.length) return `${nguoi.ho_ten} ngày ${ngayThang(ngay)} trực ngoại viện, không chấm được ${ma}`;
      return `${nguoi.ho_ten} ngày ${ngayThang(ngay)} trực ca ${caNgay.join(", ")}, không chấm được ${ma}`;
    }
    if (k.kiem_lich === "bu") {
      if (K.khongBu.has(nguoi.id)) return `${nguoi.ho_ten} trực không bù, không chấm được ${ma}`;
      if (!K.bu.has(nguoi.id)) return `${nguoi.ho_ten} không có ca trực trong tháng ${thangNam(ngay)}, không chấm được ${ma}`;
    }
    return null;
  }
  function loiChan(S, ngay, ma) {
    if (!ma) return null;
    const k = S.kh[ma] || (S.dm.ky_hieu || []).find((x) => x.ma === ma);
    if (!k || !k.hoat_dong) return `Ký hiệu ${ma} không có trong danh mục`;
    if (k.la_phep_nam) {
      const loai = (S.ngay.find((x) => x.ngay === ngay) || {}).loai;
      const ten = { t7: "thứ 7", cn: "chủ nhật", le: "ngày lễ" }[loai];
      if (ten) return `Ngày ${ngayThang(ngay)} là ${ten}, không chấm được ${ma}`;
    }
    return null;
  }
  function loiChanNhieuNgay(S, ngays, ma) {
    for (const d of ngays) {
      const l = loiChan(S, d, ma);
      if (l) return l;
    }
    return null;
  }
  var kyHieuDuoc = (S, nguoi, ngay) => S.dm.ky_hieu.filter((k) => k.hoat_dong && !loiChan(S, ngay, k.ma));
  var lechKyHieu = (S, nguoi, ngay, ma) => loiChan(S, ngay, ma) ? null : loiKyHieu(S, nguoi, ngay, ma);
  var loiO = (S, nguoiId2, ngay) => S.kiem.lech[nguoiId2 + "|" + ngay] || null;
  var soLech = (S) => Object.keys(S.kiem.lech).length;
  function dsLech(S) {
    const ten = Object.fromEntries(S.nguoi.map((n) => [n.id, n.ho_ten]));
    return Object.entries(S.kiem.lech).map(([kh, loi]) => {
      const [n, d] = kh.split("|");
      return { n, ten: ten[n] || "", d, k: (S.o[kh] || {}).k || "", loi };
    }).sort((a, b) => a.ten.localeCompare(b.ten, "vi") || a.d.localeCompare(b.d));
  }
  var kyHieuRiengChon = (S) => S.dm.ky_hieu.filter((k) => k.hoat_dong && !k.dung_chung);
  var coRieng = (S, ma) => S.kiem.khRieng.has(ma);
  function luuKyHieuKhoa(S, ds) {
    const sai = ds.find((ma) => !kyHieuRiengChon(S).some((k) => k.ma === ma));
    if (sai) throw new Error(`Ký hiệu ${sai} không có trong danh mục hoặc là ký hiệu chung`);
    return luuDanhMuc("khoa_ky_hieu", [{ khoa_phong_id: S.khoa.id, ky_hieu: ds }]);
  }
  var loiLamThem = (S, nguoi, ngay, gio2) => gio2 > 0 && S.kiem.nghi.has(nguoi.id + "|" + ngay) ? `Ngày ${ngayThang(ngay)} ${nguoi.ho_ten} nghỉ phép, không ghi làm thêm giờ` : null;
  var coCaTruc = (S, nguoi, ngay) => !!S.kiem.ca[nguoi.id + "|" + ngay];

  // src/chung/ngay.js
  var TH = ["CN", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"];
  var TH_NGAN = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  var p2 = (x) => String(x).padStart(2, "0");
  var iso = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  var pd = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  var add = (s, n) => {
    const d = pd(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  var dm = (s) => {
    const d = pd(s);
    return p2(d.getDate()) + "/" + p2(d.getMonth() + 1);
  };
  var homNay = () => iso(/* @__PURE__ */ new Date());

  // src/cham_cong/nghiep_vu.js
  var PHIEN = [["", "Không trực"], ["24", "24/24"], ["12", "12/24"], ["nv", "Ngoại viện"]];
  var lam1 = (x) => Math.floor(Math.round(x * 1e3) / 100) / 10;
  var so = (x) => x == null || x === "" ? "" : String(Math.round(x * 10) / 10).replace(".", ",");
  var dauThang = (s) => s.slice(0, 7) + "-01";
  var thangTruoc = (s) => {
    const d = pd(dauThang(s));
    d.setMonth(d.getMonth() - 1);
    return iso(d);
  };
  var thangSau = (s) => {
    const d = pd(dauThang(s));
    d.setMonth(d.getMonth() + 1);
    return iso(d);
  };
  var tenThang = (s) => p2(pd(s).getMonth() + 1) + "/" + pd(s).getFullYear();
  function dungBang(r) {
    const dm2 = r.dm, kh = Object.fromEntries(dm2.ky_hieu.map((k) => [k.ma, k]));
    const nk = {};
    (dm2.nhom_ky_hieu || []).forEach((x) => {
      (nk[x.nhom_cong_ma] = nk[x.nhom_cong_ma] || {})[x.ky_hieu_ma] = x;
    });
    const le = Object.fromEntries((r.ngay_le || []).map((x) => [x.ngay, x.ten]));
    const o = {}, lt = {}, abc = {};
    r.o.forEach((x) => {
      o[x.n + "|" + x.d] = x;
    });
    r.lam_them.forEach((x) => {
      lt[x.n + "|" + x.d] = +x.g;
    });
    r.abc.forEach((x) => {
      abc[x.n] = x;
    });
    const ngay = [];
    for (let d = r.bang.thang; d <= r.bang.den; d = add(d, 1)) {
      const t = pd(d).getDay();
      ngay.push({ ngay: d, so: +d.slice(8), thu: TH_NGAN[t], loai: le[d] ? "le" : t === 6 ? "t7" : t === 0 ? "cn" : "thuong", le: le[d] || "" });
    }
    return {
      bang: r.bang,
      khoa: r.khoa,
      quyen: r.quyen,
      nguoi: r.nguoi,
      o,
      lt,
      abc,
      ngay,
      dm: dm2,
      kh,
      nk,
      ts: dm2.tham_so,
      nhomMa: Object.fromEntries(dm2.nhom.map((n) => [n.ma, n])),
      kiem: dungKiem(r)
    };
  }
  async function moBang2(khoaId, thang) {
    return dungBang(await moBang(khoaId, dauThang(thang)));
  }
  var dsBang2 = (thang) => dsBang(dauThang(thang));
  var daKhoa = (S) => S.bang.trang_thai === "da_xac_nhan";
  var suaDuoc = (S) => !daKhoa(S) && (S.quyen.cham || S.quyen.xac_nhan);
  var chamAbcDuoc = (S) => !daKhoa(S) && !!(S.quyen.abc ?? S.quyen.xac_nhan);
  var xemAbc = (S) => !!(S.quyen.xem_abc ?? true);
  var moLaiDuoc = (S) => daKhoa(S) && !!S.quyen.xac_nhan;
  function congO(S, o, nguoi, loai) {
    if (!o || !o.k || nguoi.cham_theo_gio) return 0;
    if (o.c != null) return +o.c;
    const k = S.kh[o.k];
    if (!k) return 0;
    const rieng = (S.nk[nguoi.nhom_cong] || {})[o.k], cot = "cong_" + loai;
    let v = +(rieng || k)[cot];
    if (o.l && +k.cong_lan_banh && (loai === "thuong" || loai === "le")) v += +k.cong_lan_banh;
    return v;
  }
  var laINV = (o) => !!o && o.p === "nv" && (o.k === "I" || o.k === "T");
  function chuO(o, nguoi) {
    if (!o) return "";
    if (nguoi && nguoi.cham_theo_gio && o.g != null && (!o.k || o.k === "X")) return so(o.g);
    const k = o.k || "", p = o.p;
    if (!p) return k + (o.g != null ? " " + so(o.g) : "");
    if (laINV(o) || k === "I'" && p === "nv") return k + "NV";
    if (["T", "I", "TC", "TP", "Tˣ"].includes(k)) return k;
    if (k === "X" && p === "nv") return "XNV";
    if (!k) return p === "nv" ? "NV" : "T";
    return k + "T";
  }
  function tongNguoi(S, nguoi) {
    const t = { cong: 0, gio: 0, p24: 0, p12: 0, nv: 0, p: 0, lanBanh: 0, vang: 0, tru: 0, ngayCC: 0, dem: {} };
    S.ngay.forEach((n) => {
      const o = S.o[nguoi.id + "|" + n.ngay];
      if (!o) return;
      t.cong += congO(S, o, nguoi, n.loai);
      if (o.g != null) t.gio += +o.g;
      if (o.p === "24" || laINV(o)) t.p24++;
      else if (o.p === "12") t.p12++;
      if (o.p === "nv") t.nv++;
      if (o.l) t.lanBanh++;
      if (o.k) {
        t.dem[o.k] = (t.dem[o.k] || 0) + 1;
        const k = S.kh[o.k];
        if (k) {
          if (k.la_phep_nam) t.p++;
          if (k.tinh_vang) t.vang++;
          t.tru += +k.tru_chuyen_can;
          if (!(+k.tru_chuyen_can > 0)) t.ngayCC++;
        }
      }
    });
    t.cong = Math.round(t.cong * 10) / 10;
    t.gio = Math.round(t.gio * 10) / 10;
    t.tienGio = nguoi.cham_theo_gio ? Math.round(t.gio * +S.ts.don_gia_gio_hop_dong) : 0;
    return t;
  }
  var heSoLamThem = (S, loai) => +S.ts[loai === "le" ? "he_so_lam_them_le" : loai === "thuong" ? "he_so_lam_them_thuong" : "he_so_lam_them_cuoi_tuan"];
  function lamThemNguoi(S, nguoi) {
    let gio2 = 0, quyDoi = 0;
    S.ngay.forEach((n) => {
      const g = S.lt[nguoi.id + "|" + n.ngay];
      if (g) {
        gio2 += g;
        quyDoi += g * heSoLamThem(S, n.loai);
      }
    });
    return { gio: Math.round(gio2 * 10) / 10, cong: lam1(quyDoi / +S.ts.gio_mot_cong) };
  }
  function abcNguoi(S, nguoi, t = tongNguoi(S, nguoi)) {
    const a = S.abc[nguoi.id] || {}, ch = a.ch == null ? +S.ts.diem_chap_hanh : +a.ch, cm = a.cm == null ? +S.ts.diem_chuyen_mon : +a.cm;
    const maxCC = +S.ts.diem_chuyen_can, coTruc = nguoi.nhom_cong === "tai_xe" || t.p24 + t.p12 + t.nv > 0;
    const chuyenCan = coTruc ? maxCC : Math.min(maxCC, t.ngayCC);
    const nhom = S.nhomMa[nguoi.nhom_cong] || { so_ngay_tuan: 7 };
    const khongXep = t.vang >= +S.ts.ngay_vang_khong_xep_loai;
    const tong = ch == null || cm == null ? null : Math.min(100, Math.round((ch + cm + chuyenCan) * 10) / 10);
    let hang = "";
    if (khongXep) hang = "Không xét";
    else if (tong != null) {
      const h = S.dm.hang.filter((x) => x.so_ngay_tuan === nhom.so_ngay_tuan).sort((x, y) => y.diem_tu - x.diem_tu).find((x) => tong >= +x.diem_tu);
      hang = h ? h.hang : "Không xét";
    }
    return { chapHanh: ch, chuyenMon: cm, chuyenCan, tong, hang, soNgayTuan: nhom.so_ngay_tuan, ghiChu: a.gc || "" };
  }
  var MUC_CM = [50, 40, 30, 20, 0];
  var TEN_MUC_CM = ["Hoàn thành nhiệm vụ 100%", "Hoàn thành nhiệm vụ từ 95 - 99%", "Hoàn thành nhiệm vụ từ 90 - 94%", "Hoàn thành nhiệm vụ từ 85 - 89%", "Hoàn thành nhiệm vụ dưới 85%"];
  function kiemDiem(S, ch, cm) {
    const n = (v) => v === "" || v == null ? null : Number(String(v).replace(",", "."));
    const a = n(ch), b = n(cm);
    if (a != null && (isNaN(a) || a < 0 || a > +S.ts.diem_chap_hanh || !Number.isInteger(a))) return "Điểm Điều 4 là số nguyên từ 0 đến " + so(+S.ts.diem_chap_hanh);
    if (b != null && !MUC_CM.includes(b)) return "Điểm chuyên môn chỉ 50, 40, 30, 20 hoặc 0";
    return null;
  }
  var docSo = (v) => v === "" || v == null ? null : Number(String(v).replace(",", "."));
  function tongKhoa(S) {
    const c = { cong: 0, gio: 0, p24: 0, p12: 0, nv: 0, p: 0, ngay: {} };
    S.nguoi.forEach((n) => {
      const t = tongNguoi(S, n);
      ["cong", "gio", "p24", "p12", "nv", "p"].forEach((k) => {
        c[k] += t[k];
      });
      S.ngay.forEach((d) => {
        const o = S.o[n.id + "|" + d.ngay];
        if (o && (o.k || o.p || o.g != null)) c.ngay[d.ngay] = (c.ngay[d.ngay] || 0) + 1;
      });
    });
    c.cong = Math.round(c.cong * 10) / 10;
    c.gio = Math.round(c.gio * 10) / 10;
    return c;
  }
  function kiemO(S, nguoi, v) {
    if (v.ky_hieu && !S.kh[v.ky_hieu]) return "Ký hiệu không có trong danh mục";
    const g = docSo(v.so_gio);
    if (g != null && (isNaN(g) || g < 0.5 || g > 24)) return "Số giờ từ 0,5 đến 24";
    if (g != null && !nguoi.cham_theo_gio) return "Người này không chấm theo giờ";
    return null;
  }
  async function ghiNhieuNgay(S, nguoi, ngays, v) {
    const loi = kiemO(S, nguoi, v) || (v.tu_dong ? null : loiChanNhieuNgay(S, ngays, v.ky_hieu));
    if (loi) throw new Error(loi);
    await ghiO(S.bang.id, ngays.map((ngay) => ({
      nguoi_id: nguoi.id,
      ngay,
      ky_hieu: v.ky_hieu || null,
      phien: v.phien || null,
      so_gio: docSo(v.so_gio),
      lan_banh: !!v.lan_banh,
      tu_dong: !!v.tu_dong
    })));
  }
  async function ghiLamThem2(S, nguoi, ngay, gio2) {
    const g = docSo(gio2);
    if (g != null && (isNaN(g) || g < 0 || g > 24)) throw new Error("Số giờ làm thêm từ 0 đến 24");
    const loi = loiLamThem(S, nguoi, ngay, g || 0);
    if (loi) throw new Error(loi);
    await ghiLamThem(S.bang.id, [{ nguoi_id: nguoi.id, ngay, so_gio: g || 0 }]);
  }
  async function ghiAbc2(S, ds) {
    for (const x of ds) {
      const loi = kiemDiem(S, x.chap_hanh, x.chuyen_mon);
      if (loi) throw new Error(loi);
    }
    await ghiAbc(S.bang.id, ds.map((x) => ({ nguoi_id: x.nguoi_id, chap_hanh: docSo(x.chap_hanh), chuyen_mon: docSo(x.chuyen_mon), ghi_chu: x.ghi_chu || null })));
  }
  var xacNhan2 = (S) => xacNhan(S.bang.id);
  var chuNk = (x) => !x ? "Theo lịch trực" : (x.k || "") + (x.p ? "/" + ({ 24: "24/24", 12: "12/24", nv: "NV" }[x.p] || x.p) : "") + (x.g != null ? " " + so(x.g) + " giờ" : "") || "Trống";
  async function nhatKy2(S) {
    return (await nhatKy(S.bang.id)).map((x) => ({ ten: x.ten, ngay: x.d, cu: x.cu ? chuNk(x.cu) + (x.cu.t ? "" : " (theo lịch)") : "Trống", moi: chuNk(x.moi), nguoiSua: x.nguoi_sua || "", luc: x.luc }));
  }
  var lechToanVien2 = (thang) => lechToanVien(dauThang(thang));
  var moLai2 = (S) => moLai(S.bang.id);
  var luuNguoi2 = (nguoi, nhom, theoGio) => luuNguoi(nguoi.id, nhom, !!theoGio);
  var dsNgayLe2 = (nam) => dsNgayLe(nam);
  function luuNgayLe2(ngay, ten, daCo = []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay || "")) throw new Error("Chưa chọn ngày");
    if (!(ten || "").trim()) throw new Error("Chưa nhập tên ngày lễ");
    if (daCo.some((x) => x.ngay === ngay)) throw new Error("Ngày lễ đã có");
    return luuNgayLe(ngay, ten.trim(), false);
  }
  var xoaNgayLe = (ngay) => luuNgayLe(ngay, null, true);
  function luuDanhMuc2(loai, ds) {
    const bad = ds.find((x) => Object.entries(x).some(([k, v]) => !["ma", "hang", "so_ngay_tuan"].includes(k) && (v === "" || v == null || isNaN(+v) || +v < 0)));
    if (bad) throw new Error("Số không hợp lệ ở dòng " + (bad.ma || bad.hang));
    return luuDanhMuc(loai, ds);
  }
  var COT_NGAY = 2;
  function tenCot(i) {
    let s = "";
    i++;
    while (i > 0) {
      const m = (i - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      i = Math.floor((i - 1) / 26);
    }
    return s;
  }
  function trangChamCong(S) {
    const N = S.ngay.length, cTong = COT_NGAY + N, w = cTong + 10;
    const r = [], merges = [];
    const dong = () => Array.from({ length: w }, () => null);
    const r1 = dong();
    r1[0] = { v: TEN_BV, s: 4 };
    r.push(r1);
    const r2 = dong();
    r2[0] = { v: S.khoa.ten, s: 4 };
    r.push(r2);
    const r3 = dong();
    r3[0] = { v: "BẢNG CHẤM CÔNG", s: 6 };
    r.push(r3);
    merges.push(`A3:${tenCot(w - 1)}3`);
    const t = pd(S.bang.thang);
    const r4 = dong();
    r4[0] = { v: `Tháng ${p2(t.getMonth() + 1)} Năm ${t.getFullYear()}`, s: 7 };
    r.push(r4);
    merges.push(`A4:${tenCot(w - 1)}4`);
    const h1 = dong(), h2 = dong();
    h1[0] = { v: "TT", s: 1 };
    h1[1] = { v: "HỌ TÊN", s: 1 };
    h2[0] = { v: "", s: 1 };
    h2[1] = { v: "", s: 1 };
    merges.push("A5:A6", "B5:B6");
    S.ngay.forEach((n, i) => {
      h1[COT_NGAY + i] = { v: n.so, s: n.loai === "thuong" ? 1 : 8 };
      h2[COT_NGAY + i] = { v: n.thu, s: n.loai === "thuong" ? 1 : 8 };
    });
    const tieu = ["SỐ CÔNG", "SỐ GIỜ", "C. TRỰC", "", "", "P", "XÉT ABC", "", "", ""];
    const tieu2 = ["", "", "24/24", "12/24", "NV", "", "A", "B", "C", "KK"];
    tieu.forEach((v, i) => {
      h1[cTong + i] = { v, s: 1 };
      h2[cTong + i] = { v: tieu2[i], s: 1 };
    });
    [0, 1, 5].forEach((i) => merges.push(`${tenCot(cTong + i)}5:${tenCot(cTong + i)}6`));
    merges.push(`${tenCot(cTong + 2)}5:${tenCot(cTong + 4)}5`, `${tenCot(cTong + 6)}5:${tenCot(cTong + 9)}5`);
    r.push(h1, h2);
    S.nguoi.forEach((n, i) => {
      const d = dong(), tg = tongNguoi(S, n), a = abcNguoi(S, n, tg);
      d[0] = { v: i + 1, s: 2 };
      d[1] = { v: n.ho_ten, s: 3 };
      S.ngay.forEach((x, j) => {
        d[COT_NGAY + j] = { v: chuO(S.o[n.id + "|" + x.ngay], n), s: x.loai === "thuong" ? 2 : 5 };
      });
      const vals = [n.cham_theo_gio ? "" : tg.cong, tg.gio || "", tg.p24 || "", tg.p12 || "", tg.nv || "", tg.p || ""];
      vals.forEach((v, k) => {
        d[cTong + k] = { v, s: 2 };
      });
      ["A", "B", "C", "KK"].forEach((h, k) => {
        d[cTong + 6 + k] = { v: a.hang === h ? "x" : "", s: 2 };
      });
      r.push(d);
    });
    const c = tongKhoa(S), dc = dong();
    dc[0] = { v: "", s: 1 };
    dc[1] = { v: "CỘNG", s: 1 };
    S.ngay.forEach((x, j) => {
      dc[COT_NGAY + j] = { v: c.ngay[x.ngay] || "", s: 1 };
    });
    [c.cong, c.gio || "", c.p24 || "", c.p12 || "", c.nv || "", c.p || "", "", "", "", ""].forEach((v, k) => {
      dc[cTong + k] = { v, s: 1 };
    });
    r.push(dc, dong());
    const ky = dong();
    ky[1] = { v: S.khoa.loai === "khoa" ? "TRƯỞNG KHOA" : "TRƯỞNG PHÒNG", s: 9 };
    ky[cTong] = { v: "LẬP BẢNG", s: 9 };
    r.push(ky);
    const cols = [5, 26, ...S.ngay.map(() => 4.6), 8, 7, 6, 6, 6, 5, 4, 4, 4, 4];
    return { ten: S.khoa.ten, rows: r, merges, cols };
  }
  function trangLamThem(S) {
    const N = S.ngay.length, cTong = COT_NGAY + N, w = cTong + 3, r = [], merges = [];
    const dong = () => Array.from({ length: w }, () => null);
    const t = pd(S.bang.thang);
    [
      [TEN_BV, 4],
      [S.khoa.ten, 4],
      ["BẢNG CHẤM CÔNG LÀM THÊM GIỜ", 6],
      [`Tháng ${p2(t.getMonth() + 1)} Năm ${t.getFullYear()}`, 7]
    ].forEach(([v, s], i2) => {
      const d = dong();
      d[0] = { v, s };
      r.push(d);
      if (s !== 4) merges.push(`A${i2 + 1}:${tenCot(w - 1)}${i2 + 1}`);
    });
    const h = dong();
    h[0] = { v: "TT", s: 1 };
    h[1] = { v: "HỌ TÊN", s: 1 };
    S.ngay.forEach((n, i2) => {
      h[COT_NGAY + i2] = { v: n.so, s: n.loai === "thuong" ? 1 : 8 };
    });
    h[cTong] = { v: "TỔNG SỐ GIỜ", s: 1 };
    h[cTong + 1] = { v: "SỐ CÔNG", s: 1 };
    h[cTong + 2] = { v: "KÝ", s: 1 };
    r.push(h);
    let i = 0;
    S.nguoi.forEach((n) => {
      const lt = lamThemNguoi(S, n);
      if (!lt.gio) return;
      const d = dong();
      d[0] = { v: ++i, s: 2 };
      d[1] = { v: n.ho_ten, s: 3 };
      S.ngay.forEach((x, j) => {
        const g = S.lt[n.id + "|" + x.ngay];
        d[COT_NGAY + j] = { v: g ? g : "", s: x.loai === "thuong" ? 2 : 5 };
      });
      d[cTong] = { v: lt.gio, s: 2 };
      d[cTong + 1] = { v: lt.cong, s: 2 };
      d[cTong + 2] = { v: "", s: 2 };
      r.push(d);
    });
    r.push(dong());
    const ky = dong();
    ky[1] = { v: "TRƯỞNG KHOA", s: 9 };
    ky[cTong] = { v: "LẬP BẢNG", s: 9 };
    r.push(ky);
    return { ten: "Làm thêm " + S.khoa.ten, rows: r, merges, cols: [5, 26, ...S.ngay.map(() => 4.6), 10, 8, 10] };
  }
  function trangAbc(S) {
    const w = 22, r = [], merges = [], dong = () => Array.from({ length: w }, () => null), t = pd(S.bang.thang), ts = S.ts;
    const o = (v, s = 2) => ({ v, s });
    const tieu = (v, s) => {
      const d = dong();
      d[0] = o(v, s);
      r.push(d);
      merges.push(`A${r.length}:${tenCot(w - 1)}${r.length}`);
    };
    [[TEN_BV, 4], [(S.khoa.ten_vb || S.khoa.ten).toUpperCase(), 4]].forEach(([v, s]) => {
      const d = dong();
      d[0] = o(v, s);
      r.push(d);
    });
    tieu(`BẢNG CHẤM ĐIỂM THI ĐUA VÀ XẾP HẠNG A, B, C, K THÁNG ${p2(t.getMonth() + 1)} NĂM ${t.getFullYear()}`, 6);
    tieu("(Căn cứ Quyết định số 813/QĐ-CSDT ngày 04/12/2025 của Tổng Giám đốc Công ty)", 7);
    const nhom = [[7, "I/", "Đối với Người lao động làm việc từ 6-7 ngày trong tuần"], [5, "II/", "Đối với Người lao động làm việc từ 5 ngày trong tuần"]];
    nhom.forEach(([sn, so_, ten]) => {
      const ds = S.nguoi.filter((n) => (S.nhomMa[n.nhom_cong] || { so_ngay_tuan: 7 }).so_ngay_tuan === sn);
      if (!ds.length) return;
      const h = S.dm.hang.filter((x) => x.so_ngay_tuan === sn).sort((x, y) => y.diem_tu - x.diem_tu);
      const nguong = h.map((x, i) => `${x.hang} từ ${so(+x.diem_tu)}${i ? " - " + so(+h[i - 1].diem_tu - 1) : ""} điểm${i ? "" : " trở lên"}`);
      const r0 = dong();
      r0[0] = o(so_, 4);
      r0[1] = o(ten, 4);
      r.push(r0);
      const h1 = dong(), h2 = dong(), i1 = r.length + 1, i2 = i1 + 1;
      [
        ["TT", 0],
        ["HỌ VÀ TÊN", 1],
        ["Mã số nhân viên", 2],
        [`Điều 4: Thực hiện 5 nhiệm vụ (${so(+ts.diem_chap_hanh)} điểm)`, 3],
        [`Điều 6: Thực hiện chuyên cần (tối đa ${so(+ts.diem_chuyen_can)} điểm)`, 4]
      ].forEach(([v, c]) => {
        h1[c] = o(v, 1);
        h2[c] = o("", 1);
        merges.push(`${tenCot(c)}${i1}:${tenCot(c)}${i2}`);
      });
      h1[5] = o(`Điều 5: Thực hiện nhiệm vụ chuyên môn (${so(+ts.diem_chuyen_mon)} điểm)`, 1);
      merges.push(`F${i1}:J${i1}`);
      TEN_MUC_CM.forEach((v, k) => {
        h2[5 + k] = o(`${v} (${MUC_CM[k]} điểm)`, 1);
        if (k) h1[5 + k] = o("", 1);
      });
      h1[10] = o("Điều 12: Nghỉ vượt chế độ", 1);
      h1[12] = o("Điều 13: Nghỉ không lý do", 1);
      merges.push(`K${i1}:L${i1}`, `M${i1}:O${i1}`);
      ["Nghỉ 1 ngày/năm (-2 điểm)", "Nghỉ 2 ngày/năm (-4 điểm)", "Nghỉ 1 ngày (-30 điểm)", "Nghỉ 2 ngày (-60 điểm)", "Nghỉ từ 3 - 4 ngày không xếp hạng cả năm"].forEach((v, k) => {
        h2[10 + k] = o(v, 1);
        if (![0, 2].includes(k)) h1[10 + k] = o("", 1);
      });
      h1[15] = o("Tổng số điểm", 1);
      h2[15] = o("", 1);
      merges.push(`P${i1}:P${i2}`);
      h1[16] = o("XẾP HẠNG", 1);
      merges.push(`Q${i1}:U${i1}`);
      [...nguong, `Không xét dưới ${so(+h[h.length - 1].diem_tu)} điểm`].forEach((v, k) => {
        h2[16 + k] = o(v, 1);
        if (k) h1[16 + k] = o("", 1);
      });
      h1[21] = o("Cá nhân ký tên", 1);
      h2[21] = o("", 1);
      merges.push(`V${i1}:V${i2}`);
      r.push(h1, h2);
      const dem = {};
      ds.forEach((n, i) => {
        const a = abcNguoi(S, n), d = dong();
        [i + 1, n.ho_ten, n.ma_nv || "", a.chapHanh, a.chuyenCan].forEach((v, k) => {
          d[k] = o(v, k === 1 ? 3 : 2);
        });
        MUC_CM.forEach((m, k) => {
          d[5 + k] = o(a.chuyenMon === m ? m : "", 2);
        });
        for (let k = 10; k < 15; k++) d[k] = o("", 2);
        d[15] = o(a.tong ?? "", 2);
        const vt = h.findIndex((x) => x.hang === a.hang), cot = vt >= 0 ? vt : h.length;
        for (let k = 0; k <= h.length; k++) d[16 + k] = o(k === cot ? vt >= 0 ? a.hang : "x" : "", 2);
        dem[cot] = (dem[cot] || 0) + 1;
        d[21] = o("", 2);
        r.push(d);
      });
      const tg = dong();
      tg[1] = o("Tổng", 1);
      for (let k = 0; k <= h.length; k++) tg[16 + k] = o(dem[k] ? String(dem[k]).padStart(2, "0") : "", 1);
      r.push(tg, dong());
    });
    const ky = dong();
    ky[1] = o("GIÁM ĐỐC", 9);
    ky[8] = o(S.khoa.ten, 9);
    ky[16] = o("NGƯỜI LẬP BẢNG", 9);
    r.push(ky);
    return { ten: "ABC " + S.khoa.ten, rows: r, merges, cols: [5, 26, 10, 12, 12, 11, 11, 11, 11, 11, 9, 9, 9, 9, 11, 8, 8, 8, 8, 8, 8, 12] };
  }
  var TEN_BV = "BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG";
  function duLieuIn(S, nguoiLap) {
    const t = pd(S.bang.thang), coGio = S.nguoi.some((n) => n.cham_theo_gio), xemHang = xemAbc(S);
    const kyTruc = (n, p) => {
      const d = {};
      S.ngay.forEach((x) => {
        const o = S.o[n.id + "|" + x.ngay];
        if (o && o.k && (o.p === p || p === "24" && laINV(o))) d[o.k] = (d[o.k] || 0) + 1;
      });
      return Object.entries(d).map(([k, v]) => v + " " + k).join(", ");
    };
    const dong = S.nguoi.map((n, i) => {
      const tg = tongNguoi(S, n), a = xemHang ? abcNguoi(S, n, tg) : { hang: "" };
      return {
        stt: i + 1,
        ten: n.ho_ten,
        chucDanh: n.chuc_danh || "",
        o: S.ngay.map((x) => chuO(S.o[n.id + "|" + x.ngay], n)),
        cong: n.cham_theo_gio ? "" : so(tg.cong),
        gio: so(tg.gio || ""),
        p24: tg.p24 || "",
        k24: kyTruc(n, "24"),
        p12: tg.p12 || "",
        k12: kyTruc(n, "12"),
        nv: tg.nv || "",
        p: tg.p || "",
        hang: a.hang
      };
    });
    const c = tongKhoa(S);
    return {
      benhVien: TEN_BV,
      khoa: S.khoa.ten,
      laKhoa: S.khoa.loai === "khoa",
      thang: p2(t.getMonth() + 1),
      nam: t.getFullYear(),
      coGio,
      xemHang,
      ngay: S.ngay.map((x) => ({ so: p2(x.so), thu: x.thu, nghi: x.loai !== "thuong" })),
      dong,
      cong: { cong: so(c.cong), gio: so(c.gio || ""), p24: c.p24 || "", p12: c.p12 || "", nv: c.nv || "", p: c.p || "" },
      nguoiXacNhan: daKhoa(S) ? S.bang.nguoi_xac_nhan || "" : "",
      nguoiLap: nguoiLap || ""
    };
  }
  var tenTep = (S, toanVien) => `Bang cham cong ${toanVien ? "toan vien" : S.khoa.ten} ${tenThang(S.bang.thang).replace("/", "-")}.xlsx`;
  function xuatExcel(dsS) {
    const trang = [];
    dsS.forEach((S) => {
      trang.push(trangChamCong(S));
      if (S.nguoi.some((n) => lamThemNguoi(S, n).gio)) trang.push(trangLamThem(S));
      if (S.quyen.xem_abc === true && S.nguoi.length) trang.push(trangAbc(S));
    });
    return dungXlsx(trang);
  }
  async function moToanVien(dsKhoa, thang, cungLuc = 4) {
    const kq = new Array(dsKhoa.length);
    let i = 0;
    const chay = async () => {
      while (i < dsKhoa.length) {
        const j = i++;
        kq[j] = await moBang2(dsKhoa[j].id, thang);
      }
    };
    await Promise.all(Array.from({ length: Math.min(cungLuc, dsKhoa.length) }, chay));
    return kq;
  }
  var STYLE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font><font><i/><sz val="11"/><name val="Times New Roman"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EDE9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="10">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="2" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  var xmlEsc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  function xmlTrang(t) {
    const rows = t.rows.map((d, i) => `<row r="${i + 1}">${d.map((c, j) => {
      if (!c) return "";
      const ref = tenCot(j) + (i + 1), s = c.s ? ` s="${c.s}"` : "";
      if (typeof c.v === "number") return `<c r="${ref}"${s}><v>${c.v}</v></c>`;
      return c.v === "" ? `<c r="${ref}"${s}/>` : `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(c.v)}</t></is></c>`;
    }).join("")}</row>`).join("");
    const cols = `<cols>${t.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`;
    const mg = t.merges.length ? `<mergeCells count="${t.merges.length}">${t.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${cols}<sheetData>${rows}</sheetData>${mg}<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  }
  var tenTrang = (ten, dung) => {
    let b = ten.replace(/[\\/?*[\]:]/g, " ").slice(0, 31).trim() || "Trang", s = b, i = 2;
    while (dung.has(s)) s = b.slice(0, 28) + " " + i++;
    dung.add(s);
    return s;
  };
  function dungXlsx(trang) {
    const dung = /* @__PURE__ */ new Set(), ten = trang.map((t) => tenTrang(t.ten, dung));
    const tep = [
      ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${trang.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
      ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${ten.map((t, i) => `<sheet name="${xmlEsc(t)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${trang.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${trang.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", STYLE],
      ...trang.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, xmlTrang(t)])
    ];
    return zipKhongNen(tep);
  }
  var BANG_CRC = null;
  function crc32(b) {
    if (!BANG_CRC) {
      BANG_CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c2 = n;
        for (let k = 0; k < 8; k++) c2 = c2 & 1 ? 3988292384 ^ c2 >>> 1 : c2 >>> 1;
        BANG_CRC[n] = c2 >>> 0;
      }
    }
    let c = 4294967295;
    for (let i = 0; i < b.length; i++) c = BANG_CRC[(c ^ b[i]) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }
  function zipKhongNen(tep) {
    const enc = new TextEncoder(), phan = [], muc = [];
    let vt = 0;
    const u16 = (v) => [v & 255, v >> 8 & 255], u32 = (v) => [v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255];
    for (const [ten, noi] of tep) {
      const tn = enc.encode(ten), d = enc.encode(noi), crc = crc32(d);
      const dau = [80, 75, 3, 4, ...u16(20), ...u16(2048), ...u16(0), ...u16(0), ...u16(33), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(tn.length), ...u16(0)];
      phan.push(Uint8Array.from(dau), tn, d);
      muc.push([80, 75, 1, 2, ...u16(20), ...u16(20), ...u16(2048), ...u16(0), ...u16(0), ...u16(33), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(tn.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(vt)], tn);
      vt += dau.length + tn.length + d.length;
    }
    const tm = [], dauTm = vt;
    let lon = 0;
    for (let i = 0; i < muc.length; i += 2) {
      tm.push(Uint8Array.from(muc[i]), muc[i + 1]);
      lon += muc[i].length + muc[i + 1].length;
    }
    const het = Uint8Array.from([80, 75, 5, 6, ...u16(0), ...u16(0), ...u16(tep.length), ...u16(tep.length), ...u32(lon), ...u32(dauTm), ...u16(0)]);
    const all = [...phan, ...tm, het], n = all.reduce((s, x) => s + x.length, 0), out = new Uint8Array(n);
    let p = 0;
    all.forEach((x) => {
      out.set(x, p);
      p += x.length;
    });
    return out;
  }

  // src/cham_cong/giao_dien_in.js
  var CSS = {
    1: "b k g",
    2: "k g",
    3: "k",
    4: "b",
    5: "k g n",
    6: "b g to",
    7: "i g",
    8: "b k g n",
    9: "b g ky"
  };
  var escH = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var soCot = (chu) => [...chu].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  var oTen = (ten) => {
    const m = /^([A-Z]+)(\d+)$/.exec(ten);
    return [+m[2] - 1, soCot(m[1])];
  };
  var so2 = (v) => typeof v === "number" ? String(Math.round(v * 10) / 10).replace(".", ",") : v;
  function bangHtml(trang) {
    const gop = /* @__PURE__ */ new Map(), che = /* @__PURE__ */ new Set();
    trang.merges.forEach((m) => {
      const [a, b] = m.split(":").map(oTen);
      gop.set(a[0] + "|" + a[1], [b[0] - a[0] + 1, b[1] - a[1] + 1]);
      for (let r = a[0]; r <= b[0]; r++) for (let c = a[1]; c <= b[1]; c++) if (r !== a[0] || c !== a[1]) che.add(r + "|" + c);
    });
    const w = trang.cols.length, tong = trang.cols.reduce((x, y) => x + y, 0);
    const cot = trang.cols.map((x) => `<col style="width:${(x * 100 / tong).toFixed(2)}%">`).join("");
    const dong = trang.rows.map((row, r) => {
      let html = "";
      for (let c = 0; c < w; c++) {
        if (che.has(r + "|" + c)) continue;
        const o = row[c], g = gop.get(r + "|" + c);
        let cs = g ? g[1] : 1, rs = g ? g[0] : 1;
        if (!g && o && o.s === 4) {
          while (c + cs < w && !row[c + cs] && !che.has(r + "|" + (c + cs))) cs++;
        }
        const lop = o ? CSS[o.s] || "" : "";
        html += `<td${cs > 1 ? ` colspan="${cs}"` : ""}${rs > 1 ? ` rowspan="${rs}"` : ""}${lop ? ` class="${lop}"` : ""}>${o ? escH(so2(o.v)) : ""}</td>`;
        c += cs - 1;
      }
      return `<tr>${html}</tr>`;
    }).join("");
    return `<table><colgroup>${cot}</colgroup>${dong}</table>`;
  }
  function tachDau(trang) {
    let k = 0;
    while (k < trang.rows.length && trang.rows[k].every((o, c) => c === 0 ? o && o.s === 4 : !o)) k++;
    const doi = (m) => m.replace(/\d+/g, (d) => +d - k);
    return { dau: trang.rows.slice(0, k).map((r) => r[0].v), than: Object.assign({}, trang, { rows: trang.rows.slice(k), merges: trang.merges.map(doi) }) };
  }
  function trangHtml(trang, tieuDe) {
    const { dau, than } = tachDau(trang);
    return `<!doctype html><meta charset="utf-8"><title>${escH(tieuDe)}</title><style>
  @page{size:A4 landscape;margin:8mm}body{font:11px 'Times New Roman',serif;color:#000;margin:0}
  table{border-collapse:collapse;width:100%;table-layout:fixed}td{padding:2px 2px;font-size:10px;vertical-align:middle;overflow-wrap:anywhere}
  td.k{border:1px solid #000}td.g{text-align:center}td.b{font-weight:bold}td.i{font-style:italic}td.to{font-size:14px;padding:4px 0}
  td.n{background:#e6e6e6;-webkit-print-color-adjust:exact;print-color-adjust:exact}td.ky{height:70px;vertical-align:top;white-space:nowrap;overflow:visible}
  .dv{font-weight:bold;text-align:center;display:inline-block;margin-bottom:4px}</style>${dau.length ? `<div class="dv">${dau.map(escH).join("<br>")}</div>` : ""}${bangHtml(than)}<script>setTimeout(()=>print(),300)<\/script>`;
  }

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var $$ = (s) => [...document.querySelectorAll(s)];
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);
  var hop = (tieu, dong, nut) => B().hop(tieu, dong, nut);
  var khung = () => document.querySelector("#nd");
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/cham_cong/giao_dien.js
  var ic = (i, chu = "") => `<i class="ic" data-i="${i}"></i>${chu ? " " + chu : ""}`;
  var conMoi = (l) => l === app().luot();
  var thuNgay = (s) => {
    const t = pd(s).getDay();
    return (t === 0 ? "Chủ nhật" : "Thứ " + TH[t].toLowerCase()) + " " + dm(s);
  };
  var C = { thang: dauThang(homNay()), khoaId: null, ds: null, S: null, the: "cong", o: null, cuon: null };
  var TEN_THE = [["cong", "Chấm công"], ["lt", "Làm thêm giờ"], ["abc", "Xét ABC"], ["dm", "Danh mục"]];
  var tt = (S) => daKhoa(S) ? '<span class="tag grn">Đã xác nhận</span>' : '<span class="tag amb">Đang chấm</span>';
  var nguoiId = (id) => C.S.nguoi.find((n) => n.id === id);
  async function ve() {
    const l = app().luot();
    khung().innerHTML = "Đang tải…";
    try {
      C.ds = await dsBang2(C.thang);
      if (!conMoi(l)) return;
      const ks = C.ds.khoa;
      if (!ks.length) {
        khung().innerHTML = '<div class="card"><h3>Bảng chấm công</h3><p class="mut">Không có khoa/phòng được chấm công.</p></div>';
        return;
      }
      if (!ks.some((k) => k.id === C.khoaId)) C.khoaId = (ks.find((k) => k.id === C.ds.khoa_toi) || ks[0]).id;
      C.S = await moBang2(C.khoaId, C.thang);
      if (!conMoi(l)) return;
      C.o = null;
      veMan();
    } catch (e) {
      if (conMoi(l)) khung().innerHTML = baoLoi(e);
    }
  }
  async function napLai(giuO) {
    const l = app().luot(), lu = $(".cct");
    C.cuon = lu ? [lu.scrollLeft, lu.scrollTop] : null;
    try {
      C.S = await moBang2(C.khoaId, C.thang);
      if (!conMoi(l)) return;
      if (!giuO) C.o = null;
      veMan();
    } catch (e) {
      toast(e.message);
    }
  }
  function veMan() {
    const S = C.S, q = S.quyen;
    const ks = C.ds.khoa, the4 = TEN_THE.filter(([k]) => (k !== "dm" || q.toan_vien || C.ds.quyen.ngay_le) && (k !== "abc" || xemAbc(S)));
    const the = the4.some(([k]) => k === C.the) ? C.the : C.the = "cong";
    khung().innerHTML = `<div class="card cc-dau">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
      <h3 style="margin:0">Bảng chấm công</h3>
      <span class="row" style="gap:6px"><button class="sec" id="cctr" aria-label="Tháng trước">‹</button><b>Tháng ${tenThang(C.thang)}</b><button class="sec" id="ccsa" aria-label="Tháng sau">›</button></span></div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">
      ${ks.length > 1 ? `<select id="cck" aria-label="Khoa/phòng">${ks.map((k) => `<option value="${k.id}"${k.id === C.khoaId ? " selected" : ""}>${esc(k.ten)}${k.trang_thai === "da_xac_nhan" ? " · Đã xác nhận" : ""}</option>`).join("")}</select>` : `<b>${esc(S.khoa.ten)}</b>`}
      ${tt(S)}${S.bang.xac_nhan_luc ? `<span class="mut">${esc(S.bang.nguoi_xac_nhan || "")} · ${dm(S.bang.xac_nhan_luc.slice(0, 10))}</span>` : ""}</div>
    <div class="chon2 cc-the" role="tablist" aria-label="Bảng chấm công" style="grid-template-columns:repeat(${the4.length},1fr)">${the4.map(([k, t]) => `<button role="tab" aria-selected="${k === the}" class="${k === the ? "on" : ""}" data-the="${k}">${t}</button>`).join("")}</div>
  </div><div id="cco"></div><div id="ccnd"></div>
  <div class="row cc-nut" style="gap:8px;flex-wrap:wrap;margin:10px 0">
    ${q.xac_nhan && !daKhoa(S) ? `<button id="ccxn">${ic("xong", "Xác nhận bảng công")}</button>` : ""}
    ${moLaiDuoc(S) ? `<button class="sec" id="ccml">${ic("hoan-tac", "Mở lại")}</button>` : ""}
    <button class="sec" id="ccin">${ic("in", "In / lưu PDF")}</button>
    <button class="sec" id="ccx">${ic("tai-ve", "Xuất Excel")}</button>
    <button class="sec" id="ccnk">Nhật ký sửa</button>
    ${q.toan_vien ? '<button class="sec" id="cclt">Ô lệch toàn viện</button>' : ""}
    ${q.toan_vien && ks.length > 1 ? `<button class="sec" id="ccxt">${ic("tai-ve", "Xuất toàn viện")}</button>` : ""}</div>`;
    $("#cctr").onclick = () => {
      C.thang = thangTruoc(C.thang);
      ve();
    };
    $("#ccsa").onclick = () => {
      C.thang = thangSau(C.thang);
      ve();
    };
    if ($("#cck")) $("#cck").onchange = (e) => {
      C.khoaId = e.target.value;
      ve();
    };
    $$("[data-the]").forEach((b) => b.onclick = () => {
      C.the = b.dataset.the;
      C.o = null;
      veMan();
    });
    if ($("#ccxn")) $("#ccxn").onclick = xacNhan3;
    if ($("#ccml")) $("#ccml").onclick = moLai3;
    $("#ccx").onclick = () => taiExcel([C.S], tenTep(C.S, false));
    $("#ccin").onclick = () => C.the === "lt" ? inTrang(trangLamThem(C.S)) : C.the === "abc" ? inTrang(trangAbc(C.S)) : inBang(C.S);
    $("#ccnk").onclick = veNhatKy;
    if ($("#cclt")) $("#cclt").onclick = veLechToanVien;
    if ($("#ccxt")) $("#ccxt").onclick = xuatToanVien;
    ({ cong: veCong, lt: veLamThem, abc: veAbc, dm: veDanhMuc })[the]();
    const lu = $(".cct");
    if (lu && C.cuon) {
      [lu.scrollLeft, lu.scrollTop] = C.cuon;
      C.cuon = null;
    }
  }
  var dauNgay = (S) => S.ngay.map((n) => `<th class="${n.loai === "thuong" ? "" : "nn"}" title="${esc(n.le)}">${n.so}<br><small>${n.thu}</small></th>`).join("");
  function veCong() {
    const S = C.S, coGio = S.nguoi.some((n) => n.cham_theo_gio), sua = suaDuoc(S), c = tongKhoa(S);
    $("#ccnd").innerHTML = `<div class="cct"><table class="ccb"><thead><tr><th class="cn">Họ tên</th>${dauNgay(S)}
    <th>Số<br>công</th>${coGio ? "<th>Số<br>giờ</th>" : ""}<th>24/24</th><th>12/24</th><th>NV</th><th>P</th></tr></thead><tbody>
    ${S.nguoi.map((n) => {
      const t = tongNguoi(S, n);
      return `<tr><td class="cn">${esc(n.ho_ten)}${n.trong_khoa ? "" : ' <small class="mut">(đã chuyển)</small>'}<br><small class="mut">${esc(n.chuc_danh || "")}${n.cham_theo_gio ? " · chấm theo giờ" : ""}</small></td>
      ${S.ngay.map((d) => {
        const o = S.o[n.id + "|" + d.ngay], lech2 = loiO(S, n.id, d.ngay);
        return `<td class="${d.loai === "thuong" ? "" : "nn"}${o && o.t ? " tay" : ""}${lech2 ? " lech" : ""}${C.o === n.id + "|" + d.ngay ? " chon" : ""}"${lech2 ? ` title="${esc(lech2)}"` : ""}${sua ? ` data-o="${n.id}|${d.ngay}"` : ""}>${esc(chuO(o, n))}</td>`;
      }).join("")}
      <td><b>${n.cham_theo_gio ? "" : so(t.cong)}</b></td>${coGio ? `<td>${so(t.gio || "")}</td>` : ""}<td>${t.p24 || ""}</td><td>${t.p12 || ""}</td><td>${t.nv || ""}</td><td>${t.p || ""}</td></tr>`;
    }).join("")}
    </tbody><tfoot><tr><td class="cn"><b>Cộng</b></td>${S.ngay.map((d) => `<td>${c.ngay[d.ngay] || ""}</td>`).join("")}
      <td><b>${so(c.cong)}</b></td>${coGio ? `<td>${so(c.gio || "")}</td>` : ""}<td>${c.p24 || ""}</td><td>${c.p12 || ""}</td><td>${c.nv || ""}</td><td>${c.p || ""}</td></tr></tfoot></table></div>`;
    const lech = dsLech(S);
    if (lech.length) $("#ccnd").insertAdjacentHTML("beforeend", `<div class="card"><h3>Ô lệch lịch trực (${lech.length})</h3>
    ${lech.map((x) => `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line)"${sua ? ` data-ol="${x.n}|${x.d}"` : ""}>
      <span><b>${esc(x.ten)}</b> · ${dm(x.d)} · ${esc(x.k || "Trống")}</span><span class="mut">${esc(x.loi)}</span></div>`).join("")}</div>`);
    $$("[data-o]").forEach((td) => td.onclick = () => {
      C.o = td.dataset.o;
      veO();
      $$(".ccb td.chon").forEach((x) => x.classList.remove("chon"));
      td.classList.add("chon");
    });
    $$("[data-ol]").forEach((d) => d.onclick = () => {
      C.o = d.dataset.ol;
      veO();
    });
    if (C.o) veO();
  }
  function veO() {
    const S = C.S, [id, ngay] = C.o.split("|"), n = nguoiId(id), o = S.o[C.o] || {}, d = S.ngay.find((x) => x.ngay === ngay);
    const kh = kyHieuDuoc(S, n, ngay), con = S.ngay.filter((x) => x.ngay > ngay), lech = loiO(S, id, ngay);
    $("#cco").innerHTML = `<div class="card cc-o"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(n.ho_ten)} · ${thuNgay(ngay)}${d.le ? " · " + esc(d.le) : ""}</h3><button class="sec" id="ccod">Đóng</button></div>
    ${lech ? `<p class="cc-lech">${esc(lech)}</p>` : ""}<p class="cc-lech" id="cccb" style="display:none"></p><div class="cc-kh-nut">${kh.map((k) => `<button type="button" class="${o.k === k.ma ? "" : "sec"}" data-kh="${esc(k.ma)}" title="${esc(k.ten)}">${esc(k.ma)}</button>`).join("")}<button type="button" class="${!o.k ? "" : "sec"}" data-kh="">Trống</button></div>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px">
      <label>Trực <select id="ccp">${PHIEN.map(([v, t]) => `<option value="${v}"${(o.p || "") === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      ${n.cham_theo_gio ? `<label>Số giờ <input id="ccg" inputmode="decimal" style="width:70px" value="${o.g != null ? so(o.g) : ""}"></label>` : ""}
      <label id="cclbw" style="${o.k === "TP" ? "" : "display:none"}"><input type="checkbox" id="cclb"${o.l ? " checked" : ""}> Có lăn bánh</label>
      ${con.length ? `<label>Đến ngày <select id="ccden"><option value="">${dm(ngay)}</option>${con.map((x) => `<option value="${x.ngay}">${dm(x.ngay)}</option>`).join("")}</select></label>` : ""}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button id="ccol">${ic("luu", "Lưu")}</button>
      ${o.t ? `<button class="sec" id="ccotd">${ic("lam-moi", "Theo lịch trực")}</button>` : ""}</div></div>`;
    let chon = o.k || "";
    const canh = () => {
      const l = lechKyHieu(S, n, ngay, chon);
      $("#cccb").textContent = l || "";
      $("#cccb").style.display = l ? "" : "none";
    };
    $$("[data-kh]").forEach((b) => b.onclick = () => {
      chon = b.dataset.kh;
      $$("[data-kh]").forEach((x) => x.className = x === b ? "" : "sec");
      $("#cclbw").style.display = chon === "TP" ? "" : "none";
      canh();
    });
    $("#ccod").onclick = () => {
      C.o = null;
      $("#cco").innerHTML = "";
      $$(".ccb td.chon").forEach((x) => x.classList.remove("chon"));
    };
    const ghi = async (b, v) => {
      const den = $("#ccden") ? $("#ccden").value : "", ngays = den ? S.ngay.filter((x) => x.ngay >= ngay && x.ngay <= den).map((x) => x.ngay) : [ngay];
      b.disabled = true;
      try {
        await ghiNhieuNgay(S, n, ngays, v);
        toast("Đã lưu");
        await napLai(false);
      } catch (e) {
        toast(e.message);
      } finally {
        b.disabled = false;
      }
    };
    $("#ccol").onclick = (e) => ghi(e.currentTarget, { ky_hieu: chon, phien: $("#ccp").value, so_gio: $("#ccg") ? $("#ccg").value : null, lan_banh: $("#cclb").checked });
    if ($("#ccotd")) $("#ccotd").onclick = (e) => ghi(e.currentTarget, { tu_dong: true });
    $("#cco").scrollIntoView({ block: "nearest" });
  }
  function veLamThem() {
    const S = C.S, sua = suaDuoc(S);
    $("#ccnd").innerHTML = `<div class="cct"><table class="ccb"><thead><tr><th class="cn">Họ tên</th>${dauNgay(S)}<th>Tổng<br>giờ</th><th>Số<br>công</th></tr></thead><tbody>
    ${S.nguoi.map((n) => {
      const t = lamThemNguoi(S, n);
      return `<tr><td class="cn">${esc(n.ho_ten)}</td>
      ${S.ngay.map((d) => `<td class="${d.loai === "thuong" ? "" : "nn"}${C.o === n.id + "|" + d.ngay ? " chon" : ""}"${sua ? ` data-lt="${n.id}|${d.ngay}"` : ""}>${so(S.lt[n.id + "|" + d.ngay] || "")}</td>`).join("")}
      <td>${so(t.gio || "")}</td><td><b>${so(t.cong || "")}</b></td></tr>`;
    }).join("")}</tbody></table></div>`;
    $$("[data-lt]").forEach((td) => td.onclick = () => {
      C.o = td.dataset.lt;
      veOLamThem();
      $$(".ccb td.chon").forEach((x) => x.classList.remove("chon"));
      td.classList.add("chon");
    });
    if (C.o) veOLamThem();
  }
  function veOLamThem() {
    const S = C.S, [id, ngay] = C.o.split("|"), n = nguoiId(id), g = S.lt[C.o];
    $("#cco").innerHTML = `<div class="card cc-o"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(n.ho_ten)} · ${thuNgay(ngay)}</h3><button class="sec" id="ccod">Đóng</button></div>
    <div class="row" style="gap:10px;margin-top:8px"><label>Số giờ làm thêm <input id="ccltg" inputmode="decimal" style="width:80px" value="${g ? so(g) : ""}"></label>
    <button id="ccltl">${ic("luu", "Lưu")}</button>${g ? `<button class="dng" id="ccltx">${ic("xoa", "Xóa")}</button>` : ""}</div></div>`;
    $("#ccod").onclick = () => {
      C.o = null;
      $("#cco").innerHTML = "";
    };
    const ghi = async (b, gio2) => {
      if (docSo(gio2) > 0 && coCaTruc(S, n, ngay) && !loiLamThem(S, n, ngay, docSo(gio2)) && !await hop(`Ngày ${dm(ngay)} ${n.ho_ten} có ca trực`, ["Vẫn ghi làm thêm giờ ngày này?"], [["Quay lại", "sec", false], ["Vẫn ghi", "", true]])) return;
      b.disabled = true;
      try {
        await ghiLamThem2(S, n, ngay, gio2);
        toast("Đã lưu");
        await napLai(false);
      } catch (e) {
        toast(e.message);
      } finally {
        b.disabled = false;
      }
    };
    $("#ccltl").onclick = (e) => ghi(e.currentTarget, $("#ccltg").value);
    if ($("#ccltx")) $("#ccltx").onclick = (e) => ghi(e.currentTarget, 0);
    $("#cco").scrollIntoView({ block: "nearest" });
  }
  function veAbc() {
    const S = C.S, sua = chamAbcDuoc(S), ts = S.ts;
    const o = (id, cot, v, max) => sua ? `<input data-abc="${id}|${cot}" inputmode="decimal" style="width:64px" value="${v == null ? "" : so(v)}" aria-label="${cot} tối đa ${max}">` : so(v);
    const cm = (id, v) => sua ? `<select data-abc="${id}|cm" aria-label="Chuyên môn">${MUC_CM.map((m, k) => `<option value="${m}"${m === v ? " selected" : ""} title="${TEN_MUC_CM[k]}">${m}</option>`).join("")}</select>` : so(v);
    $("#ccnd").innerHTML = `<div class="cct"><table class="ccb abc"><thead><tr><th class="cn">Họ tên</th><th>Điều 4<br><small>${so(+ts.diem_chap_hanh)}</small></th><th>Điều 5<br><small>${so(+ts.diem_chuyen_mon)}</small></th><th>Điều 6<br><small>${so(+ts.diem_chuyen_can)}</small></th><th>Tổng</th><th>Hạng</th></tr></thead><tbody>
    ${S.nguoi.map((n) => {
      const a = abcNguoi(S, n);
      return `<tr><td class="cn">${esc(n.ho_ten)}<br><small class="mut">${a.soNgayTuan === 5 ? "5 ngày/tuần" : "6–7 ngày/tuần"}</small></td>
      <td>${o(n.id, "ch", a.chapHanh, ts.diem_chap_hanh)}</td><td>${cm(n.id, a.chuyenMon)}</td><td>${so(a.chuyenCan)}</td><td><b>${so(a.tong)}</b></td><td><b>${esc(a.hang)}</b></td></tr>`;
    }).join("")}
    </tbody></table></div>${sua ? `<button id="ccabl" style="margin-top:10px">${ic("luu", "Lưu điểm")}</button>` : ""}`;
    if ($("#ccabl")) $("#ccabl").onclick = async (e) => {
      const b = e.currentTarget, ds = {};
      $$("[data-abc]").forEach((i) => {
        const [id, cot] = i.dataset.abc.split("|");
        (ds[id] = ds[id] || { nguoi_id: id })[cot === "ch" ? "chap_hanh" : "chuyen_mon"] = i.value.trim();
      });
      b.disabled = true;
      try {
        await ghiAbc2(S, Object.values(ds));
        toast("Đã lưu");
        await napLai(false);
      } catch (er) {
        toast(er.message);
      } finally {
        b.disabled = false;
      }
    };
  }
  async function veDanhMuc() {
    const S = C.S, q = S.quyen, nd = $("#ccnd"), nam = +C.thang.slice(0, 4), l = app().luot();
    nd.innerHTML = "Đang tải…";
    let le = null;
    if (C.ds.quyen.ngay_le || q.ngay_le) {
      try {
        le = await dsNgayLe2(nam);
      } catch (e) {
        nd.innerHTML = baoLoi(e);
        return;
      }
    }
    if (!conMoi(l) || C.the !== "dm") return;
    const so3 = (v) => `<input inputmode="decimal" style="width:54px" value="${so(v)}"`;
    nd.innerHTML = `${le ? `<div class="card"><h3>Ngày lễ năm ${nam}</h3>
      ${le.ds.map((x) => `<div class="row" style="justify-content:space-between;padding:5px 0;border-top:1px solid var(--line)"><span><b>${dm(x.ngay)}/${nam}</b> ${esc(x.ten)}${x.nguoi || x.luc ? `<br><small class="mut">${esc(x.nguoi || "")}${x.luc ? " · " + ngayGio(x.luc) : ""}</small>` : ""}</span>${le.quyen ? `<button class="dng" data-xle="${x.ngay}">${ic("xoa", "Xóa")}</button>` : ""}</div>`).join("") || '<p class="mut">Chưa có ngày lễ.</p>'}
      ${le.quyen ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input type="date" id="ccleng"><input id="cclet" placeholder="Tên ngày lễ" maxlength="80"><button id="cclel">${ic("them", "Thêm")}</button></div>` : ""}</div>` : ""}
    ${q.toan_vien ? `<div class="card"><h3>Nhóm chấm công: ${esc(S.khoa.ten)}</h3><div class="cct"><table class="ccb"><thead><tr><th class="cn">Họ tên</th><th>Nhóm</th><th>Chấm theo giờ</th><th></th></tr></thead><tbody>
      ${S.nguoi.map((n) => `<tr><td class="cn">${esc(n.ho_ten)}</td><td><select data-nh="${n.id}">${S.dm.nhom.map((x) => `<option value="${x.ma}"${x.ma === n.nhom_cong ? " selected" : ""}>${esc(x.ten)}</option>`).join("")}</select></td>
        <td><input type="checkbox" data-tg="${n.id}"${n.cham_theo_gio ? " checked" : ""}></td><td><button class="sec" data-ln="${n.id}">${ic("luu", "Lưu")}</button></td></tr>`).join("")}</tbody></table></div></div>
    ${S.kiem.co ? `<div class="card"><h3>Ký hiệu riêng: ${esc(S.khoa.ten)}</h3><div class="row" style="gap:6px 14px;flex-wrap:wrap">
      ${kyHieuRiengChon(S).map((k) => `<label><input type="checkbox" data-khr="${esc(k.ma)}"${coRieng(S, k.ma) ? " checked" : ""}> <b>${esc(k.ma)}</b> ${esc(k.ten)}</label>`).join("")}</div>
      <button class="sec" id="ccdmr" style="margin-top:8px">${ic("luu", "Lưu ký hiệu")}</button></div>` : ""}
    <div class="card"><h3>Ký hiệu và số công</h3><div class="cct"><table class="ccb"><thead><tr><th class="cn">Ký hiệu</th><th>Ngày thường</th><th>Thứ 7</th><th>Chủ nhật</th><th>Lễ</th><th>Lăn bánh</th></tr></thead><tbody>
      ${S.dm.ky_hieu.map((k) => `<tr data-dmk="${esc(k.ma)}"><td class="cn"><b>${esc(k.ma)}</b> ${esc(k.ten)}</td>${["cong_thuong", "cong_t7", "cong_cn", "cong_le", "cong_lan_banh"].map((c) => `<td>${so3(k[c])} data-c="${c}"></td>`).join("")}</tr>`).join("")}
      </tbody></table></div><button class="sec" id="ccdmk" style="margin-top:8px">${ic("luu", "Lưu số công")}</button></div>
    <div class="card"><h3>Ngưỡng xếp hạng ABC</h3><div class="cct"><table class="ccb"><thead><tr><th class="cn">Hạng</th><th>5 ngày/tuần</th><th>6–7 ngày/tuần</th></tr></thead><tbody>
      ${["A", "B", "C", "KK"].map((h) => `<tr><td class="cn"><b>${h}</b> từ</td>${[5, 7].map((s) => {
      const x = S.dm.hang.find((y) => y.hang === h && y.so_ngay_tuan === s);
      return `<td>${x ? `${so3(x.diem_tu)} data-hg="${s}|${h}">` : ""}</td>`;
    }).join("")}</tr>`).join("")}
      </tbody></table></div><button class="sec" id="ccdmh" style="margin-top:8px">${ic("luu", "Lưu ngưỡng")}</button></div>
    <div class="card"><h3>Tham số</h3>${S.dm.tham_so_ds.map((t) => `<div class="row" style="justify-content:space-between;padding:4px 0;border-top:1px solid var(--line)"><span>${esc(t.ten)}</span><input inputmode="decimal" style="width:96px" value="${so(t.gia_tri)}" data-ts="${t.ma}"></div>`).join("")}
      <button class="sec" id="ccdmt" style="margin-top:8px">${ic("luu", "Lưu tham số")}</button></div>` : ""}`;
    const chay = async (b, f, sau) => {
      b.disabled = true;
      try {
        await f();
        toast("Đã lưu");
        if (sau) await sau();
      } catch (e) {
        toast(e.message);
      } finally {
        b.disabled = false;
      }
    };
    const so22 = (v) => String(v).trim().replace(",", ".");
    $$("[data-xle]").forEach((b) => b.onclick = async () => {
      if (!await hop("Xóa ngày lễ " + dm(b.dataset.xle) + "?", [], [["Quay lại", "sec", false], ["Xóa", "dng", true]])) return;
      chay(b, () => xoaNgayLe(b.dataset.xle), () => napLai(false));
    });
    if ($("#cclel")) $("#cclel").onclick = (e) => {
      const ng = $("#ccleng").value, t = $("#cclet").value;
      chay(e.currentTarget, () => luuNgayLe2(ng, t, le.ds), () => napLai(false));
    };
    $$("[data-ln]").forEach((b) => b.onclick = () => {
      const id = b.dataset.ln, nh = $(`[data-nh="${id}"]`).value, tg = $(`[data-tg="${id}"]`).checked;
      chay(b, () => luuNguoi2(nguoiId(id), nh, tg), () => napLai(false));
    });
    if ($("#ccdmr")) $("#ccdmr").onclick = (e) => {
      const ds = [...$$("[data-khr]")].filter((i) => i.checked).map((i) => i.dataset.khr);
      chay(e.currentTarget, () => luuKyHieuKhoa(C.S, ds), () => napLai(false));
    };
    if ($("#ccdmk")) $("#ccdmk").onclick = (e) => {
      const ds = [...$$("[data-dmk]")].map((tr) => Object.assign({ ma: tr.dataset.dmk }, Object.fromEntries([...tr.querySelectorAll("[data-c]")].map((i) => [i.dataset.c, so22(i.value)]))));
      chay(e.currentTarget, () => luuDanhMuc2("ky_hieu", ds), () => napLai(false));
    };
    if ($("#ccdmh")) $("#ccdmh").onclick = (e) => {
      const ds = [...$$("[data-hg]")].map((i) => {
        const [s, h] = i.dataset.hg.split("|");
        return { so_ngay_tuan: +s, hang: h, diem_tu: so22(i.value) };
      });
      chay(e.currentTarget, () => luuDanhMuc2("hang", ds), () => napLai(false));
    };
    if ($("#ccdmt")) $("#ccdmt").onclick = (e) => {
      const ds = [...$$("[data-ts]")].map((i) => ({ ma: i.dataset.ts, gia_tri: so22(i.value) }));
      chay(e.currentTarget, () => luuDanhMuc2("tham_so", ds), () => napLai(false));
    };
  }
  async function xacNhan3(e) {
    const b = e.currentTarget, S = C.S, nl = soLech(S);
    if (!await hop(
      `Xác nhận bảng chấm công tháng ${tenThang(S.bang.thang)}?`,
      [
        S.khoa.ten + ". Sau khi xác nhận bảng bị khóa, phòng TCKT nhận thông báo.",
        ...nl ? [`Còn ${nl} ô lệch lịch trực (tô đỏ).`] : []
      ],
      [["Quay lại", "sec", false], ["Xác nhận", "", true]]
    )) return;
    b.disabled = true;
    try {
      await xacNhan2(S);
      toast("Đã xác nhận");
      await ve();
    } catch (er) {
      toast(er.message);
      b.disabled = false;
    }
  }
  async function moLai3(e) {
    const b = e.currentTarget;
    if (!await hop("Mở lại bảng chấm công để sửa?", [], [["Quay lại", "sec", false], ["Mở lại", "", true]])) return;
    b.disabled = true;
    try {
      await moLai2(C.S);
      toast("Đã mở lại");
      await ve();
    } catch (er) {
      toast(er.message);
      b.disabled = false;
    }
  }
  function taiExcel(dsS, ten) {
    const u = URL.createObjectURL(new Blob([xuatExcel(dsS)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const a = document.createElement("a");
    a.href = u;
    a.download = ten;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2e4);
  }
  async function xuatToanVien(e) {
    const b = e.currentTarget;
    b.disabled = true;
    toast("Đang lấy bảng công các khoa/phòng…");
    try {
      const ds = await moToanVien(C.ds.khoa, C.thang);
      taiExcel(ds, tenTep(ds[0], true));
    } catch (er) {
      toast(er.message);
    } finally {
      b.disabled = false;
    }
  }
  var gio = (s) => {
    const d = new Date(s);
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  };
  var ngayGio = (s) => {
    const d = new Date(s), p = (v) => String(v).padStart(2, "0");
    return `${dm(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)} ${gio(s)}`;
  };
  async function veNhatKy() {
    const l = app().luot();
    $("#cco").innerHTML = '<div class="card">Đang tải…</div>';
    try {
      const ds = await nhatKy2(C.S);
      if (!conMoi(l)) return;
      $("#cco").innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Nhật ký sửa ô</h3><button class="sec" id="ccod">Đóng</button></div>
      ${ds.length ? ds.map((x) => `<div style="padding:4px 0;border-top:1px solid var(--line)"><b>${esc(x.ten)}</b> · ${dm(x.ngay)}: ${esc(x.cu)} → ${esc(x.moi)}
        <br><small class="mut">${esc(x.nguoiSua)} · ${ngayGio(x.luc)}</small></div>`).join("") : '<p class="mut">Chưa có lần sửa nào.</p>'}</div>`;
      $("#ccod").onclick = () => {
        $("#cco").innerHTML = "";
      };
    } catch (e) {
      if (conMoi(l)) {
        $("#cco").innerHTML = "";
        toast(e.message);
      }
    }
  }
  async function veLechToanVien() {
    const l = app().luot();
    $("#cco").innerHTML = '<div class="card">Đang tải…</div>';
    try {
      const ds = await lechToanVien2(C.thang);
      if (!conMoi(l)) return;
      $("#cco").innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Ô lệch lịch trực tháng ${tenThang(C.thang)} (${ds.length})</h3><button class="sec" id="ccod">Đóng</button></div>
      ${ds.length ? ds.map((x) => `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line)"><span><b>${esc(x.khoa)}</b> · ${esc(x.ten)} · ${dm(x.d)} · ${esc(x.k || "Trống")}</span><span class="mut">${esc(x.loi)}</span></div>`).join("") : '<p class="mut">Không có ô lệch.</p>'}</div>`;
      $("#ccod").onclick = () => {
        $("#cco").innerHTML = "";
      };
    } catch (e) {
      if (conMoi(l)) {
        $("#cco").innerHTML = "";
        toast(e.message);
      }
    }
  }
  function inTrang(trang) {
    const w = window.open("", "_blank");
    if (!w) return toast("Trình duyệt chặn cửa sổ in");
    w.document.write(trangHtml(trang, `${trang.ten} ${tenThang(C.S.bang.thang)}`));
    w.document.close();
  }
  function inBang(S) {
    const D = duLieuIn(S, (app().me || {}).ho_ten), w = window.open("", "_blank");
    if (!w) return toast("Trình duyệt chặn cửa sổ in");
    const nn = (x, v) => `<td${x.nghi ? ' class="n"' : ""}>${esc(v)}</td>`;
    const truc = (so3, ky) => `${so3}${ky ? `<br><small>${esc(ky)}</small>` : ""}`;
    const hang = (h) => D.xemHang ? ["A", "B", "C", "KK"].map((x) => `<td>${h === x ? "x" : ""}</td>`).join("") : "";
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Bảng chấm công ${esc(D.khoa)} ${D.thang}-${D.nam}</title><style>
  @page{size:A4 landscape;margin:8mm}body{font:11px 'Times New Roman',serif;color:#000}table{border-collapse:collapse;width:100%}
  td,th{border:1px solid #000;padding:2px 1px;text-align:center;font-size:10px}td.t{text-align:left;padding-left:3px;white-space:nowrap}
  .n{background:#e6e6e6;-webkit-print-color-adjust:exact;print-color-adjust:exact}small{font-size:8px}h2{text-align:center;margin:6px 0 2px}.c{text-align:center;margin:0 0 6px;font-weight:bold}
  .k{display:flex;justify-content:space-between;text-align:center;font-weight:bold;margin-top:14px}.k div{min-width:200px}.k p{margin:50px 0 0}</style>
  <div style="font-weight:bold;text-align:center;display:inline-block">${esc(D.benhVien)}<br>${esc(D.khoa)}</div>
  <h2>BẢNG CHẤM CÔNG</h2><p class="c">Tháng ${D.thang} năm ${D.nam}</p>
  <table><tr><th rowspan="2">TT</th><th rowspan="2">Họ và tên</th>${D.ngay.map((x) => `<th${x.nghi ? ' class="n"' : ""}>${x.so}</th>`).join("")}
    <th rowspan="2">Số<br>công</th>${D.coGio ? '<th rowspan="2">Số<br>giờ</th>' : ""}<th colspan="3">Công trực</th><th rowspan="2">P</th>${D.xemHang ? '<th colspan="4">Xét ABC</th>' : ""}</tr>
  <tr>${D.ngay.map((x) => `<th${x.nghi ? ' class="n"' : ""}>${x.thu}</th>`).join("")}<th>24/24</th><th>12/24</th><th>NV</th>${D.xemHang ? "<th>A</th><th>B</th><th>C</th><th>KK</th>" : ""}</tr>
  ${D.dong.map((r) => `<tr><td>${r.stt}</td><td class="t">${esc(r.ten)}</td>${r.o.map((v, j) => nn(D.ngay[j], v)).join("")}
    <td><b>${esc(r.cong)}</b></td>${D.coGio ? `<td>${esc(r.gio)}</td>` : ""}<td>${truc(r.p24, r.k24)}</td><td>${truc(r.p12, r.k12)}</td><td>${r.nv}</td><td>${r.p}</td>${hang(r.hang)}</tr>`).join("")}
  <tr><td></td><td class="t"><b>Cộng</b></td>${D.ngay.map((x) => nn(x, "")).join("")}<td><b>${esc(D.cong.cong)}</b></td>${D.coGio ? `<td>${esc(D.cong.gio)}</td>` : ""}
    <td>${D.cong.p24}</td><td>${D.cong.p12}</td><td>${D.cong.nv}</td><td>${D.cong.p}</td>${D.xemHang ? "<td></td><td></td><td></td><td></td>" : ""}</tr></table>
  <div class="k"><div>${D.laKhoa ? "TRƯỞNG KHOA" : "TRƯỞNG PHÒNG"}<p>${esc(D.nguoiXacNhan)}</p></div>
    <div><span style="font-weight:normal;font-style:italic">Dầu Tiếng, ngày ..... tháng ..... năm ${D.nam}</span><br>NGƯỜI LẬP BẢNG<p>${esc(D.nguoiLap)}</p></div></div>
  <script>setTimeout(()=>print(),300)<\/script>`);
    w.document.close();
  }
  window.CHAMCONG = { ve };
})();

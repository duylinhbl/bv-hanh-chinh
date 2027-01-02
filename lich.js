// TỰ SINH từ src/lich_truc/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/lich_truc/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };
  var baoLui = (ham, e) => {
    try {
      const m = String(e && (e.message || e.code) || e || "không có dữ liệu");
      mayChu().rpc("ghi_loi", {
        p_chu_ky: ("lùi " + ham + ": " + m).slice(0, 120),
        p_thong_diep: m.slice(0, 300),
        p_chi_tiet: "",
        p_ver: globalThis.APPV || "",
        p_man_hinh: ham,
        p_thao_tac: "lùi",
        p_ua: globalThis.navigator && navigator.userAgent || ""
      }).then(() => {
      }, () => {
      });
    } catch (_) {
    }
  };

  // src/lich_truc/du_lieu.js
  var sb = () => mayChu();
  async function moManHinh(hom, toiId) {
    try {
      const r = await sb().rpc("lich_truc_mo", { p_tu: hom });
      if (!r.error && r.data && r.data.nguoi) return r.data;
      baoLui("lich_truc_mo", r.error);
    } catch (e2) {
      baoLui("lich_truc_mo", e2);
    }
    const [a, b, c, d, e, mine, ky] = await Promise.all([
      sb().rpc("ds_nguoi_truc"),
      sb().from("vi_tri_truc").select("*").order("id"),
      sb().from("cam_truc_chung").select("a,b"),
      sb().rpc("duoc_xep"),
      sb().from("nhom_truc").select("*").order("thu_tu"),
      sb().from("lich_truc").select("ngay,vi_tri_id,thu_tu").eq("nguoi_id", toiId).gte("ngay", hom).order("ngay").limit(40),
      sb().from("lich_truc_ky").select("*").order("tu_ngay", { ascending: false }).limit(12)
    ]);
    const doi = lay(await sb().from("doi_truc").select("*").gte("tao_luc", new Date(Date.now() - 45 * 864e5).toISOString()).order("tao_luc", { ascending: false }).limit(40)) || [];
    return { nguoi: lay(a), vi_tri: lay(b), cam: lay(c), duoc_xep: lay(d), nhom: lay(e), mine: lay(mine), ky: lay(ky), doi, lap_nghi: false, loai_nghi: [], don_nghi: [], don_nghi_ds_thang: [] };
  }
  async function caTrongKy(tu, den) {
    return lay(await sb().from("lich_truc").select("ngay,vi_tri_id,thu_tu,nguoi_id").gte("ngay", tu).lte("ngay", den).limit(5e3)) || [];
  }
  async function phuTrongKy(tu, den) {
    return lay(await sb().rpc("lich_truc_phu", { p_tu: tu, p_den: den })) || { ngoai: [], le: [] };
  }
  async function nghiTrongKy(tu, den) {
    return lay(await sb().rpc("nghi_phep_tren_lich", { p_tu: tu, p_den: den })) || [];
  }
  async function luuCa(tu, den, hang) {
    return lay(await sb().rpc("luu_lich_truc", { p_tu: tu, p_den: den, p_hang: hang }));
  }
  async function kyLienTruoc(tu) {
    return (lay(await sb().from("lich_truc_ky").select("*").lt("tu_ngay", tu).order("tu_ngay", { ascending: false }).limit(1)) || [])[0] || null;
  }
  async function taoKy(tu, den) {
    return lay(await sb().from("lich_truc_ky").insert({ tu_ngay: tu, den_ngay: den }).select().single());
  }
  async function xoaKy(kyId) {
    return lay(await sb().rpc("xoa_ky_truc", { p_ky: kyId }));
  }
  async function congBo(kyId) {
    return lay(await sb().rpc("cong_bo_lich_truc", { p_ky: kyId }));
  }
  function ghiNhatKy(nguoiLuu, duLieu) {
    try {
      sb().from("nhat_ky_hoc").insert({ loai: "lich_truc", nguoi_luu: nguoiLuu, du_lieu: duLieu }).then(() => {
      }, () => {
      });
    } catch (_) {
    }
  }
  async function caSapToi(nguoiId, hom) {
    return lay(await sb().from("lich_truc").select("ngay,vi_tri_id,thu_tu").eq("nguoi_id", nguoiId).gt("ngay", hom).order("ngay").limit(30)) || [];
  }
  async function dsNhom() {
    return lay(await sb().from("nhom_truc").select("id,vi_tri_id,ten,thanh_vien,thu_tu").order("vi_tri_id").order("thu_tu")) || [];
  }
  async function themNhom(viTriId, ten, thanhVien) {
    return lay(await sb().from("nhom_truc").insert({ vi_tri_id: viTriId, ten, thanh_vien: thanhVien }).select().single());
  }
  async function suaNhom(id, ten, thanhVien) {
    return lay(await sb().from("nhom_truc").update({ ten, thanh_vien: thanhVien }).eq("id", id).select().single());
  }
  async function xoaNhom(id) {
    const r = await sb().from("nhom_truc").delete().eq("id", id).select("id");
    const d = lay(r);
    if (!d || !d.length) throw new Error("Không xóa được nhóm này: nhóm không còn, hoặc không thuộc khoa được phân công");
    return d;
  }
  async function taoDoi(p) {
    return lay(await sb().rpc("tao_doi_truc", p));
  }
  async function xuLyDoi(buoc, id, dongY, yKien) {
    const goi = { b: "tra_loi_doi_b", k: "khth_duyet_doi" }[buoc];
    if (buoc === "h") return lay(await sb().rpc("huy_doi_truc", { p_id: id }));
    if (!goi) throw new Error("Bước không hợp lệ");
    const p = { p_id: id, p_dong_y: dongY };
    if (!dongY) p.p_y_kien = yKien;
    return lay(await sb().rpc(goi, p));
  }
  async function donNghiThang(thang) {
    return lay(await sb().rpc("don_nghi_ds", { p_thang: thang })) || { don: [], ds_thang: [] };
  }
  async function taoDonNghi(p) {
    return lay(await sb().rpc("tao_don_nghi", p));
  }
  async function xuLyDonNghi(buoc, id, dongY, yKien) {
    if (buoc === "h") return lay(await sb().rpc("huy_don_nghi", { p_id: id }));
    const goi = { d: "duyet_don_nghi", x: "khth_xac_nhan_don_nghi" }[buoc];
    if (!goi) throw new Error("Bước không hợp lệ");
    const p = { p_id: id, p_dong_y: dongY };
    if (!dongY) p.p_y_kien = yKien;
    return lay(await sb().rpc(goi, p));
  }

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);

  // src/chung/ngay.js
  var TH = ["CN", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"];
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
  var LA_NGAY = /^\d{4}-\d{2}-\d{2}$/;
  var laNgay = (s) => typeof s === "string" && LA_NGAY.test(s);
  var days = (a, b) => {
    const r = [];
    if (!laNgay(a) || !laNgay(b)) return r;
    for (let d = a; d <= b; d = add(d, 1)) r.push(d);
    return r;
  };
  var homNay = () => iso(/* @__PURE__ */ new Date());

  // src/lich_truc/nghiep_vu.js
  var BS3 = ["Nguyễn Đắc Lộc", "Nguyễn Hữu Danh", "Tô Văn Châu"];
  var CHAU = "Tô Văn Châu";
  var laBS = (p) => !!p && (p.nghe_nghiep_ma ? p.nghe_nghiep_ma === "bac_si" : /\bbs\b|bác s/i.test((p.chuc_vu || "") + " " + (p.chuyen_mon || "")));
  function dungDanhBa(o) {
    const C2 = { P: o.nguoi || [], PM: {}, VT: o.vi_tri || [], CAM: o.cam || [], NAME: {}, NHOM: {}, duocXep: !!o.duoc_xep };
    (o.nhom || []).forEach((g) => (C2.NHOM[g.vi_tri_id] = C2.NHOM[g.vi_tri_id] || []).push(g));
    C2.P.forEach((p) => {
      C2.PM[p.id] = p;
    });
    const chu = (p) => p.ho_ten.trim().split(/\s+/), dem = {};
    C2.P.filter((p) => !p.khong_truc).forEach((p) => {
      const k = chu(p).slice(-1)[0];
      dem[k] = (dem[k] || 0) + 1;
    });
    C2.P.forEach((p) => {
      const w = chu(p), k = w.slice(-1)[0];
      C2.NAME[p.id] = p.ten_goi || (dem[k] > 1 && !p.khong_truc ? w.slice(-2).join(" ") : k);
    });
    C2.tenViTri = Object.fromEntries(C2.VT.map((v) => [v.id, v.ten]));
    C2.LE = {};
    return C2;
  }
  var C = dungDanhBa({});
  var LOAI = {};
  var danhBa = () => C;
  var idTen = (t, c = C) => (c.P.find((p) => p.ho_ten === t) || {}).id;
  var laNgoai = (v) => typeof v === "string" && v.startsWith("~");
  var tenNgoai = (v) => laNgoai(v) ? v.slice(1) : "";
  var tenNgan = (id, c = C) => {
    if (laNgoai(id)) return tenNgoai(id);
    const p = c.PM[id];
    return p ? (laBS(p) ? "BS " : "") + c.NAME[id] : "?";
  };
  var hoTen = (id, c = C) => (c.PM[id] || {}).ho_ten || "?";
  var khoaNgan = (k) => (k || "").replace(/^(KHOA|PHÒNG) /, "");
  function canhBao(m, ngay, c = C) {
    const w = [], ids = [0, 1].map((i) => m[`${ngay}|2|${i}`]).filter(Boolean);
    for (const [k, v] of Object.entries(m)) if (k.startsWith(ngay) && v && c.PM[v] && c.PM[v].khong_truc && laViTriTruc(k.split("|")[1], c)) w.push(`${c.NAME[v]} không tham gia trực`);
    if (ids.length === 2) {
      const [x, y] = ids;
      if (x === y) w.push("Trực viện: trùng một người");
      else {
        if (c.CAM.some((p) => p.a === x && p.b === y || p.a === y && p.b === x)) w.push(`Trực viện: ${c.NAME[x]} và ${c.NAME[y]} không trực chung`);
        const kx = c.PM[x] && c.PM[x].khoa, ky = c.PM[y] && c.PM[y].khoa;
        if (kx && kx === ky && kx !== "KHOA KHÁM BỆNH") w.push(`Trực viện: cùng ${kx} (chỉ Khoa Khám bệnh được 2 bác sĩ)`);
      }
    }
    const ld = m[`${ngay}|1|0`], bs3 = BS3.map((t) => idTen(t, c)), ch = idTen(CHAU, c);
    if (ld && bs3.includes(ld) && !ids.includes(ld)) w.push(`${c.NAME[ld]} trực lãnh đạo thì cũng là bác sĩ trực viện (cột 1)`);
    if (ch && ids.includes(ch) && ![0, 1].map((i) => m[`${ngay}|4|${i}`]).includes(ch)) w.push("Châu trực viện thì trực luôn Siêu âm");
    return [...new Set(w)];
  }
  var ngaySai = (m, dsNgay, c = C) => dsNgay.filter((n) => canhBao(m, n, c).length);
  function tuDong(m, key, c = C) {
    const [n, vt] = key.split("|"), out = [];
    if (vt === "1") {
      const v = m[key];
      if (v && BS3.map((t) => idTen(t, c)).includes(v)) out.push([`${n}|2|0`, v]);
    }
    if (vt === "1" || vt === "2") {
      const ch = idTen(CHAU, c), m2 = { ...m };
      out.forEach(([k, v]) => {
        m2[k] = v;
      });
      if (ch && [0, 1].some((i) => m2[`${n}|2|${i}`] === ch) && ![0, 1].some((i) => m2[`${n}|4|${i}`] === ch)) out.push([`${n}|4|0`, ch]);
    }
    return out;
  }
  function ungVien(vt, cur, tatCa, c = C) {
    let g = vt.nhom === "truc" ? c.P.filter((p) => !p.khong_truc) : c.P.slice();
    if (!tatCa && vt.nhom !== "cbvc") {
      const gy = vt.goi_y_khoa || [];
      if (gy.length) g = g.filter((p) => gy.includes(p.khoa));
      if (vt.nguoi_cho_phep && vt.nguoi_cho_phep.length) g = g.filter((p) => vt.nguoi_cho_phep.includes(p.id));
      else if (vt.ma === "truc_vien") g = g.filter(laBS);
    }
    if (cur && c.PM[cur] && !g.some((p) => p.id === cur)) g = [c.PM[cur], ...g];
    return g;
  }
  var viTri = (id, c = C) => c.VT.find((v) => v.id === +id);
  var nhomCuaViTri = (vtId, c = C) => c.NHOM[vtId] || null;
  var tenO = (vtId, thuTu, c = C) => {
    const v = c.VT.find((x) => x.id === +vtId);
    return v && v.nhan_o && v.nhan_o[+thuTu] || "";
  };
  var moTaCa = (vtId, thuTu, c = C) => {
    const t = tenO(vtId, thuTu, c);
    return (c.tenViTri[vtId] || "") + (t ? " · " + t : "");
  };
  var nguoiTrongO = (vtId, thuTu, id, c = C) => {
    const t = tenO(vtId, thuTu, c);
    return (t ? t + " " : "") + tenNgan(id, c);
  };
  var laLe = (ngay, c = C) => !!(c.LE || {})[ngay];
  var tenLe = (ngay, c = C) => (c.LE || {})[ngay] || "";
  var coLamNgay = (ngay, c = C) => {
    const d = pd(ngay).getDay();
    return d === 0 || d === 6 || laLe(ngay, c);
  };
  var laViTriTruc = (vtId, c = C) => {
    const v = c.VT.find((x) => x.id === +vtId);
    return !v || v.nhom === "truc";
  };
  var viTriTrongNgay = (ngay, c = C) => {
    const cb = coLamNgay(ngay, c);
    return c.VT.filter((v) => v.nhom === "truc" || cb && v.nhom === "cbvc");
  };
  var viTriBaoCao = (c = C) => c.VT.find((v) => v.nhom === "bao_cao") || null;
  function dienBaoCao(m, tu, den, ids, dsNgay, c = C) {
    const v = viTriBaoCao(c), out = { ...m };
    if (!v) return out;
    const ds = (ids || []).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).slice(0, v.so_nguoi);
    dsNgay.filter((n) => n >= tu && n <= den).forEach((n) => {
      for (let i = 0; i < v.so_nguoi; i++) out[`${n}|${v.id}|${i}`] = ds[i] || null;
    });
    return out;
  }
  function tomTatBaoCao(m, dsNgay, c = C) {
    const v = viTriBaoCao(c), out = [];
    if (!v) return out;
    dsNgay.forEach((n) => {
      const ids = Array.from({ length: v.so_nguoi }, (_, i) => m[`${n}|${v.id}|${i}`]).filter(Boolean), k = ids.join(",");
      const t = out[out.length - 1];
      if (!ids.length) return;
      if (t && t.k === k && add(t.den, 1) === n) t.den = n;
      else out.push({ tu: n, den: n, ids, k });
    });
    return out.map(({ tu, den, ids }) => ({ tu, den, ids }));
  }
  var kyMoiMacDinh = (ds) => {
    const tu = ds.length ? add(ds[0].den_ngay, 1) : homNay();
    return { tu, den: add(tu, 13) };
  };
  var thanhBang = (hang, ngoai) => {
    const m = {};
    (hang || []).forEach((r) => {
      m[`${r.ngay}|${r.vi_tri_id}|${r.thu_tu}`] = r.nguoi_id;
    });
    (ngoai || []).forEach((r) => {
      m[`${r.ngay}|${r.vi_tri_id}|${r.thu_tu}`] = "~" + r.ten;
    });
    return m;
  };
  var thanhHang = (m) => Object.entries(m).filter(([, v]) => v && v !== "~").map(([k, v]) => {
    const [ngay, vt, tt] = k.split("|");
    return laNgoai(v) ? { ngay, vi_tri_id: +vt, thu_tu: +tt, ten_ngoai: tenNgoai(v) } : { ngay, vi_tri_id: +vt, thu_tu: +tt, nguoi_id: v };
  });
  function chepLich(src, tuCu, tuMoi, denMoi, c = C) {
    const off = Math.round((pd(tuMoi) - pd(tuCu)) / 864e5), m = {};
    for (const [k, v] of Object.entries(src)) {
      const [n, vt, tt] = k.split("|"), nn = add(n, off), x = c.VT.find((q) => q.id === +vt) || { nhom: "truc" };
      if (nn > denMoi || !v) continue;
      if (x.nhom === "bao_cao" || laNgoai(v) || x.nhom === "cbvc" && !coLamNgay(nn, c)) continue;
      if (x.nhom === "truc" && c.PM[v] && c.PM[v].khong_truc) continue;
      m[`${nn}|${vt}|${tt}`] = v;
    }
    return m;
  }
  function nguoiThayDoi(m0, m1) {
    const ca = (mm) => {
      const r = {};
      for (const [k, v] of Object.entries(mm)) {
        if (!v || laNgoai(v)) continue;
        const [n, vt] = k.split("|");
        (r[v] = r[v] || /* @__PURE__ */ new Set()).add(n + "|" + vt);
      }
      return r;
    };
    const a = ca(m0), b = ca(m1), ids = /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...ids].filter((i) => [...a[i] || []].sort().join() !== [...b[i] || []].sort().join());
  }
  function nhatKyThayDoi(ky, m0, m1, c = C) {
    const kk = (mm) => Object.fromEntries(Object.entries(mm).filter(([, v]) => v)), a0 = kk(m0), a1 = kk(m1), them = [], bo = [], doi = [];
    for (const [k, v] of Object.entries(a1)) {
      if (!(k in a0)) them.push([k, v]);
      else if (a0[k] !== v) doi.push([k, a0[k], v]);
    }
    for (const [k, v] of Object.entries(a0)) if (!(k in a1)) bo.push([k, v]);
    const ng = [...new Set(Object.keys(a1).map((k) => k.split("|")[0]))];
    return { tu: ky.tu_ngay, den: ky.den_ngay, trang_thai: ky.trang_thai, anh_chup: Object.entries(a1), them, bo, doi, ngay_con_canh_bao: ng.filter((n) => canhBao(m1, n, c).length) };
  }
  var TRANG_THAI_DOI = { cho_b: ["Chờ người được đề nghị trả lời", "amb"], cho_khth: ["Chờ phòng KHTH duyệt", "amb"], da_doi: ["Đã đổi", "grn"], tu_choi: ["Không đồng ý", "red"], huy: ["Đã hủy", ""] };
  var DANG_CHO_DOI = ["cho_b", "cho_khth"];
  var QUY_TRINH_DOI = "Người được đề nghị đồng ý, phòng KHTH duyệt thì lịch đổi ngay. Lãnh đạo khoa/phòng và Ban Giám đốc nhận thông báo.";
  function doiDuocThay(dts, me, duocXep, laQT) {
    return dts.filter((x) => x.nguoi_a === me || x.nguoi_b === me || duocXep || laQT);
  }
  function hanhDongDoi(x, me, duocXep) {
    const act = [];
    if (x.trang_thai === "cho_b" && x.nguoi_b === me) act.push(["b1", "Đồng ý", ""], ["b0", "Không đồng ý", "sec"]);
    if (x.trang_thai === "cho_khth" && duocXep) act.push(["k1", "Duyệt đổi trực", ""], ["k0", "Không đồng ý", "sec"]);
    if (x.nguoi_a === me && DANG_CHO_DOI.includes(x.trang_thai)) act.push(["h", "Hủy đề nghị", "sec"]);
    return act;
  }
  var boDau = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  function nguoiDoiDuoc(q, me, c = C) {
    const x = boDau(q);
    return c.P.filter((p) => p.id !== me && !p.khong_truc).filter((p) => !x || boDau(p.ho_ten + " " + (p.khoa || "")).includes(x)).slice(0, 60);
  }
  async function moManHinh2() {
    const hom = homNay(), t = toi(), o = await moManHinh(hom, t.id);
    C = dungDanhBa(o);
    LOAI = Object.fromEntries((o.loai_nghi || []).map((l) => [l.ma, l.ten]));
    return {
      hom,
      laQT: coQuyen("quan_tri", t),
      duocXep: C.duocXep,
      caCuaToi: o.mine || [],
      ky: o.ky || [],
      doi: doiDuocThay(o.doi || [], t.id, C.duocXep, coQuyen("quan_tri", t)),
      toiId: t.id,
      lapNghi: !!o.lap_nghi,
      loaiNghi: o.loai_nghi || [],
      ...dongThangDon(o.don_nghi, o.don_nghi_ds_thang, dauThang(hom), hom)
    };
  }
  var TRANG_THAI_DN = { cho_truong: ["Chờ duyệt", "amb"], cho_khth: ["Chờ phòng KHTH xác nhận", "amb"], da_duyet: ["Đã duyệt", "grn"], tu_choi: ["Không đồng ý", "red"], huy: ["Đã hủy", ""] };
  var DANG_CHO_DN = ["cho_truong", "cho_khth"];
  var LUI_TOI_DA_DN = 31;
  function hanhDongDon(x, me) {
    const act = [];
    if (x.duyet_duoc) act.push(["d1", "Duyệt", ""], ["d0", "Không đồng ý", "sec"]);
    if (x.xac_nhan_duoc) act.push(["x1", "Xác nhận đổi lịch", ""], ["x0", "Không đồng ý", "sec"]);
    if (x.nguoi_lap === me && DANG_CHO_DN.includes(x.trang_thai)) act.push(["h", "Hủy", "sec"]);
    return act;
  }
  var khoaCua = (id, c = C) => (c.PM[id] || {}).khoa || null;
  var nguoiNghiDuoc = (me, c = C) => {
    const k = khoaCua(me, c);
    return k ? c.P.filter((p) => p.khoa === k) : [];
  };
  function nguoiThayDuoc(vt, cur, nguoiNghi, me, c = C) {
    const k = khoaCua(me, c), nghe = vt.nghe_nghiep || [], cho = vt.nguoi_cho_phep || [];
    const g = c.P.filter((p) => p.khoa === k && !p.khong_truc && p.id !== nguoiNghi && (!nghe.length || nghe.includes(p.nghe_nghiep_ma)) && (!cho.length || cho.includes(p.id)));
    return cur && cur !== nguoiNghi && c.PM[cur] && !g.some((p) => p.id === cur) ? [c.PM[cur], ...g] : g;
  }
  var ngayKhoang = (tu, den) => tu === den ? dm(tu) : `${dm(tu)} – ${dm(den)}`;
  var moTaDon = (x, c = C) => `${hoTen(x.nguoi_nghi, c)} · ${tenLoai(x.loai_nghi_ma)} ${ngayKhoang(x.tu_ngay, x.den_ngay)}`;
  var tenLoai = (ma) => LOAI[ma] || "Nghỉ";
  function dongCaDon(x, c = C) {
    const out = [];
    (x.ca || []).forEach((v) => {
      const theoNgay = {};
      (v.ca_moi || []).forEach((r) => {
        (theoNgay[r.ngay] = theoNgay[r.ngay] || []).push(r);
      });
      Object.keys(theoNgay).sort().forEach((n) => out.push(`${c.tenViTri[v.vi_tri_id] || ""} ${dm(n)}: ` + theoNgay[n].sort((a, b) => a.thu_tu - b.thu_tu).map((r) => nguoiTrongO(v.vi_tri_id, r.thu_tu, r.nguoi_id, c)).join(", ")));
    });
    return out;
  }
  function caCuaNguoiNghi(mAll, nguoiNghi, tu, den, hom = homNay(), ky = []) {
    const bd = tu > hom ? tu : hom, vts = /* @__PURE__ */ new Set();
    if (bd > den) return [];
    for (const [k, v] of Object.entries(mAll)) {
      const [n, vt] = k.split("|");
      if (v === nguoiNghi && n >= bd && n <= den) vts.add(+vt);
    }
    const ds = days(bd, den).filter((n) => !ky.length || ky.some((x) => n >= x.tu_ngay && n <= x.den_ngay));
    return [...vts].sort((a, b) => a - b).map((vt) => [vt, ds]);
  }
  function goiYChayDoi(m, goc, vt, ds, nguoiNghi) {
    if (!vt || vt.so_nguoi !== 2) return m;
    const k = (n, i) => `${n}|${vt.id}|${i}`;
    const con = new Set(ds.flatMap((n) => [goc[k(n, 0)], goc[k(n, 1)]]).filter((x) => x && x !== nguoiNghi));
    const moc = ds.find((n) => goc[k(n, 0)] === nguoiNghi || goc[k(n, 1)] === nguoiNghi);
    if (con.size !== 2 || !moc) return m;
    const oNghi = goc[k(moc, 0)] === nguoiNghi ? 0 : 1, giu = goc[k(moc, 1 - oNghi)];
    if (!giu || !con.has(giu)) return m;
    const kia = [...con].find((x) => x !== giu), dau = oNghi === 0 ? [kia, giu] : [giu, kia], r = { ...m };
    ds.filter((n) => n >= moc).forEach((n) => {
      const le = Math.round((pd(n) - pd(moc)) / 864e5) % 2 === 1, cap = le ? [dau[1], dau[0]] : dau;
      r[k(n, 0)] = cap[0];
      r[k(n, 1)] = cap[1];
    });
    return r;
  }
  function goiYDon(m, goc, ca, nguoiNghi, c = C) {
    return ca.reduce((r, [vtId, ds]) => goiYChayDoi(r, goc, c.VT.find((v) => v.id === vtId), ds, nguoiNghi), m);
  }
  function bangDon(mAll, ca, nguoiNghi, c = C) {
    const goc = {}, m = {};
    ca.forEach(([vtId, ds]) => {
      const vt = c.VT.find((v) => v.id === vtId), so = vt ? vt.so_nguoi : 1;
      ds.forEach((n) => {
        for (let i = 0; i < so; i++) {
          const k = `${n}|${vtId}|${i}`, v = mAll[k] || null;
          goc[k] = v;
          m[k] = v === nguoiNghi ? null : v;
        }
      });
    });
    return { goc, m };
  }
  var thanhCaDon = (m) => Object.keys(m).sort().map((k) => {
    const [ngay, vt, tt] = k.split("|");
    return { vi_tri_id: +vt, ngay, thu_tu: +tt, nguoi_id: m[k] || null };
  });
  function kiemDon(f, hom = homNay(), c = C) {
    if (!f.nguoiNghi) return "Chọn người nghỉ";
    if (!f.loai) return "Chọn loại nghỉ";
    if (!laNgay(f.tu) || !laNgay(f.den)) return "Chọn ngày";
    if (f.den < f.tu) return "Đến ngày phải sau từ ngày";
    if (f.tu < add(hom, -LUI_TOI_DA_DN)) return `Chỉ ghi đơn nghỉ trong vòng ${LUI_TOI_DA_DN} ngày đã qua`;
    if (days(f.tu, f.den).length > 366) return "Mỗi đơn tối đa 366 ngày";
    if (String(f.lyDo || "").length > 300) return "Lý do tối đa 300 ký tự";
    const m = f.m || {}, nhom = {};
    for (const [k, v] of Object.entries(m)) {
      if (!v) continue;
      const [n, vt] = k.split("|");
      if (v === f.nguoiNghi) return `${hoTen(f.nguoiNghi, c)} nghỉ, không xếp ca ngày ${dm(n)}`;
      const g = n + "|" + vt;
      if ((nhom[g] = nhom[g] || /* @__PURE__ */ new Set()).has(v)) return `Ngày ${dm(n)} có một người trực hai ô`;
      nhom[g].add(v);
    }
    return null;
  }
  function canhBaoDon(mAll, m, c = C) {
    const moi = { ...mAll, ...m }, ds = [...new Set(Object.keys(m).map((k) => k.split("|")[0]))].sort();
    return ds.map((n) => [n, canhBao(moi, n, c).filter((w) => !canhBao(mAll, n, c).includes(w))]).filter(([, w]) => w.length);
  }
  async function moCaDon(tu, den, hom = homNay()) {
    const bd = tu > hom ? tu : hom;
    return bd > den ? {} : thanhBang(await caTrongKy(bd, den));
  }
  function guiDon(f) {
    const loi = kiemDon(f);
    if (loi) throw new Error(loi);
    return taoDonNghi({
      p_nguoi_nghi: f.nguoiNghi,
      p_loai: f.loai,
      p_tu: f.tu,
      p_den: f.den,
      p_ly_do: String(f.lyDo || "").trim() || null,
      p_ca: thanhCaDon(f.m || {})
    });
  }
  var dauThang = (n) => n.slice(0, 8) + "01";
  var tenThang = (t) => `Tháng ${+t.slice(5, 7)}/${t.slice(0, 4)}`;
  var dsThangDon = (ds, hom) => [.../* @__PURE__ */ new Set([...ds || [], dauThang(hom)])].sort().reverse();
  function dongThangDon(don, ds, thang, hom) {
    return { donNghi: don || [], thangDon: thang, dsThangDon: dsThangDon(ds, hom), coDonNghi: !!(ds && ds.length || don && don.length) };
  }
  async function donNghiThang2(thang) {
    const o = await donNghiThang(thang);
    return dongThangDon(o.don, o.ds_thang, o.thang || dauThang(thang), homNay());
  }
  var xuLyDon = (ma, id, yKien) => xuLyDonNghi(ma[0], id, ma[1] === "1", yKien);
  function viTriSuaDuoc(c = C, me = toi()) {
    if (!me) return [];
    const coNhom = c.VT.filter((v) => v.nhom === "truc");
    if (c.duocXep) return coNhom;
    const khoaToi = (c.PM[me.id] || {}).khoa;
    if (!coQuyen("quan_ly_khoa", me) || !khoaToi) return [];
    return coNhom.filter((v) => (v.goi_y_khoa || []).includes(khoaToi));
  }
  var suaNhomDuoc = (c = C, me = toi()) => viTriSuaDuoc(c, me).length > 0;
  function ungVienNhom(vt, c = C) {
    const khoa = vt.goi_y_khoa || [];
    const duoc = c.P.filter((p) => !p.khong_truc);
    const trong = duoc.filter((p) => khoa.includes(p.khoa));
    return trong.length ? [...trong, ...duoc.filter((p) => !khoa.includes(p.khoa))] : duoc;
  }
  function kiemNhom(ten, ids, vt) {
    const t = String(ten || "").trim();
    if (!t) return "Nhóm phải có tên";
    const ds = (ids || []).filter(Boolean);
    if (!ds.length) return "Nhóm phải có ít nhất một người";
    if (new Set(ds).size !== ds.length) return "Một người có tên hai lần trong nhóm";
    if (vt && ds.length > vt.so_nguoi) return `Vị trí ${vt.ten} mỗi ca chỉ xếp ${vt.so_nguoi} người`;
    return null;
  }
  async function moNhom() {
    const nhom = await dsNhom();
    const vt = viTriSuaDuoc();
    return {
      viTri: vt,
      nhomTheoViTri: Object.fromEntries(vt.map((v) => [v.id, nhom.filter((g) => g.vi_tri_id === v.id)]))
    };
  }
  async function luuNhom(id, viTriId, ten, ids) {
    const vt = C.VT.find((v) => v.id === viTriId);
    const loi = kiemNhom(ten, ids, vt);
    if (loi) throw new Error(loi);
    const t = String(ten).trim(), ds = ids.filter(Boolean);
    return id ? suaNhom(id, t, ds) : themNhom(viTriId, t, ds);
  }
  var xoaNhom2 = (id) => xoaNhom(id);
  async function moKy(ky) {
    const [hang, phu] = await Promise.all([caTrongKy(ky.tu_ngay, ky.den_ngay), phuTrongKy(ky.tu_ngay, ky.den_ngay).catch(() => null)]);
    C.LE = Object.fromEntries((phu && phu.le || []).map((l) => [l.ngay, l.ten]));
    return thanhBang(hang, phu && phu.ngoai);
  }
  var NGHE_NGAN = { bac_si: "BS", y_si: "YS", dieu_duong: "ĐD", ho_sinh: "HS", ktv_xet_nghiem: "KTV", ktv_hinh_anh: "KTV", ktv_khac: "KTV", lai_xe: "TX", cong_nghe_thong_tin: "CNTT" };
  var THU_NGHE = ["bac_si", "y_si", "dieu_duong", "ho_sinh", "ktv_xet_nghiem", "ktv_hinh_anh", "ktv_khac", "lai_xe", "cong_nghe_thong_tin"];
  var tenNghi = (id, c = C) => {
    const p = c.PM[id];
    if (!p) return "?";
    const t = p.nghe_nghiep_ma ? NGHE_NGAN[p.nghe_nghiep_ma] : laBS(p) ? "BS" : "";
    return (t ? t + " " : "") + c.NAME[id];
  };
  function ghiChuNghi(ds, c = C) {
    const theoNgay = {};
    (ds || []).forEach((r) => {
      const a = theoNgay[r.ngay] = theoNgay[r.ngay] || [];
      if (!a.includes(r.nguoi_id)) a.push(r.nguoi_id);
    });
    const hang = (id) => {
      const i = THU_NGHE.indexOf((c.PM[id] || {}).nghe_nghiep_ma);
      return i < 0 ? THU_NGHE.length : i;
    };
    return Object.fromEntries(Object.entries(theoNgay).map(([n, ids]) => [n, ids.slice().sort((x, y) => hang(x) - hang(y) || tenNghi(x, c).localeCompare(tenNghi(y, c), "vi")).map((id) => tenNghi(id, c)).join(", ") + " nghỉ phép"]));
  }
  function nghiTheoKhoang(ds, c = C) {
    const theoNguoi = {};
    (ds || []).forEach((r) => {
      const a = theoNguoi[r.nguoi_id] = theoNguoi[r.nguoi_id] || [];
      if (!a.includes(r.ngay)) a.push(r.ngay);
    });
    const hang = (id) => {
      const i = THU_NGHE.indexOf((c.PM[id] || {}).nghe_nghiep_ma);
      return i < 0 ? THU_NGHE.length : i;
    }, out = [];
    Object.entries(theoNguoi).forEach(([id, ngay]) => ngay.sort().forEach((n) => {
      const t = out.find((x) => x.id === id && add(x.den, 1) === n);
      if (t) t.den = n;
      else out.push({ id, tu: n, den: n });
    }));
    return out.sort((x, y) => (x.tu < y.tu ? -1 : x.tu > y.tu ? 1 : 0) || hang(x.id) - hang(y.id) || tenNghi(x.id, c).localeCompare(tenNghi(y.id, c), "vi"));
  }
  function khoangNgay(tu, den) {
    const [y1, m1, d1] = tu.split("-"), [y2, m2, d2] = den.split("-"), cuoi = `${d2}/${m2}/${y2}`;
    if (tu === den) return cuoi;
    return (y1 !== y2 ? `${d1}/${m1}/${y1}` : m1 !== m2 ? `${d1}/${m1}` : d1) + " - " + cuoi;
  }
  var dongNghi = (x, c = C) => `${tenNghi(x.id, c)} nghỉ phép ${x.tu === x.den ? "ngày" : "từ"} ${khoangNgay(x.tu, x.den)}`;
  var NGHI = [];
  async function nghiTrongKy2(ky) {
    NGHI = [];
    try {
      NGHI = await nghiTrongKy(ky.tu_ngay, ky.den_ngay) || [];
      return ghiChuNghi(NGHI);
    } catch (_) {
      return {};
    }
  }
  var nghiDaNap = () => NGHI;
  var taoKy2 = (tu, den) => taoKy(tu, den);
  async function xoaKy2(ky) {
    if (!coQuyen("quan_tri")) throw new Error("Chỉ quản trị được xóa kỳ lịch");
    return xoaKy(ky.id);
  }
  async function luuKy(ky, m0, m1) {
    await luuCa(ky.tu_ngay, ky.den_ngay, thanhHang(m1));
    const bao = ky.trang_thai === "cong_bo" ? nguoiThayDoi(m0, m1).length : 0;
    ghiNhatKy(toi().id, nhatKyThayDoi(ky, m0, m1));
    return bao;
  }
  var congBo2 = (ky) => congBo(ky.id);
  async function chepTuKyTruoc(ky) {
    const truoc = await kyLienTruoc(ky.tu_ngay);
    if (!truoc) return null;
    const le = C.LE;
    const src = await moKy(truoc);
    C.LE = le;
    return chepLich(src, truoc.tu_ngay, ky.tu_ngay, ky.den_ngay);
  }
  var caSapToi2 = (nguoiId) => caSapToi(nguoiId, homNay());
  var CA_TRUC_THAY = "thay";
  function guiDoi(caA, nguoiB, caB, lyDo) {
    if (!nguoiB) throw new Error("Chọn người đổi");
    if (!caB) throw new Error("Chọn ca nhận lại");
    const [ng, vt, tt] = caA.split("|"), c = caB !== CA_TRUC_THAY ? caB.split("|") : [null, null, null];
    return taoDoi({ p_ngay_a: ng, p_vt_a: +vt, p_tt_a: +tt, p_nguoi_b: nguoiB, p_ngay_b: c[0], p_vt_b: c[1] ? +c[1] : null, p_tt_b: c[2] ? +c[2] : null, p_ly_do: lyDo });
  }
  var xuLyDoi2 = (ma, id, yKien) => xuLyDoi(ma[0], id, ma[1] === "1", yKien);

  // src/lich_truc/nghiep_vu_kiem.js
  var ngayThang = (d) => d.slice(8, 10) + "/" + d.slice(5, 7);
  var ngayDu = (d) => ngayThang(d) + "/" + d.slice(0, 4);
  function loiXep(m, nghi, c, hom) {
    const N = new Set((nghi || []).map((r) => r.ngay + "|" + r.nguoi_id)), out = [];
    Object.keys(m).sort().forEach((k) => {
      const id = m[k], ngay = k.split("|")[0], p = id && c.PM[id];
      if (!id || ngay < hom) return;
      const ten = p ? p.ho_ten : "?";
      const vt = (c.VT || []).find((v) => v.id === +k.split("|")[1]);
      if (p && p.khong_truc && (!vt || vt.nhom === "truc")) out.push(`${ten} không tham gia trực, không xếp ca được`);
      else if (N.has(ngay + "|" + id)) out.push(`Ngày ${ngayThang(ngay)}: ${ten} nghỉ phép, không xếp ca được`);
    });
    return [...new Set(out)];
  }
  var loiNghiNgay = (m, nghi, c, ngay, hom) => loiXep(Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith(ngay + "|"))), nghi, c, hom).filter((x) => x.startsWith("Ngày "));
  function loiKy(tu, den, ds) {
    if (!tu || !den) return "Chọn từ ngày và đến ngày";
    if (den < tu) return "Đến ngày phải sau từ ngày";
    const k = (ds || []).filter((x) => x.tu_ngay <= den && tu <= x.den_ngay).sort((x, y) => x.tu_ngay < y.tu_ngay ? -1 : 1)[0];
    return k ? `Đã có kỳ lịch ${ngayDu(k.tu_ngay)} – ${ngayDu(k.den_ngay)} trùng các ngày này` : null;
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
  var veLoi = (e) => {
    const k = khung();
    if (k) k.innerHTML = baoLoi(e);
  };
  var moMan = (f) => {
    const a = B();
    return a && a.moMan ? a.moMan(f) : f();
  };
  var quayLai = () => {
    const a = B();
    return a && a.quayLai ? a.quayLai() : null;
  };

  // src/lich_truc/giao_dien.js
  var thuNgay = (n) => `${TH[pd(n).getDay()]} ${dm(n)}${tenLe(n) ? " (" + tenLe(n) + ")" : ""}`;
  var nutKy = (k) => k.trang_thai === "nhap" ? '<span class="tag amb">Nháp</span>' : '<span class="tag grn">Đã công bố</span>';
  var quayLai2 = '<button class="sec" id="lui">← Quay lại</button>';
  var S = null;
  async function ve() {
    khung().innerHTML = "Đang tải…";
    try {
      const s = S = await moManHinh2(), vtn = danhBa().tenViTri;
      if (!khung()) return;
      khung().innerHTML = donNghiHtml(s) + doiHtml(s, vtn) + `<div class="luoi l2"><div class="card"><h3>Ca trực sắp tới</h3>${s.caCuaToi.map((r) => `<div class="row" style="justify-content:space-between;padding:4px 0"><b>${thuNgay(r.ngay)}</b><span>${esc(moTaCa(r.vi_tri_id, r.thu_tu))} ${r.ngay > s.hom ? `<button class="sec" style="padding:4px 10px;font-size:13px" data-dt="${r.ngay}|${r.vi_tri_id}|${r.thu_tu}"><i class="ic" data-i="lam-moi"></i> Đổi trực</button>` : ""}</span></div>`).join("") || '<p class="mut">Chưa có ca nào được công bố.</p>'}</div>
    <div class="card"><h3>Lịch trực toàn viện</h3>${s.ky.map((k) => `<div class="row" style="justify-content:space-between;padding:6px 0"><span>${dm(k.tu_ngay)} – ${dm(k.den_ngay)} ${nutKy(k)}</span><span><button class="sec" data-xem="${k.id}"><i class="ic" data-i="xem"></i> Xem</button> ${s.duocXep ? `<button data-sua="${k.id}"><i class="ic" data-i="soan"></i> Sửa</button>` : ""} ${s.laQT ? `<button class="dng" data-xoa="${k.id}"><i class="ic" data-i="xoa"></i> Xóa</button>` : ""}</span></div>`).join("") || '<p class="mut">Chưa có kỳ lịch.</p>'}
    ${s.duocXep ? '<button class="full" id="moiky"><i class="ic" data-i="lich"></i> Tạo kỳ lịch mới</button>' : ""}
    ${suaNhomDuoc() ? '<button class="sec full" id="nhomtua" style="margin-top:8px"><i class="ic" data-i="nguoi"></i> Nhóm tua trực</button>' : ""}
    ${s.lapNghi ? '<button class="sec full" id="nghiphep" style="margin-top:8px"><i class="ic" data-i="lich"></i> Nghỉ phép</button>' : ""}</div></div>`;
      ganDoi();
      ganDonNghi();
      $$("[data-dt]").forEach((b) => b.onclick = () => moMan(() => formDoi(b.dataset.dt)));
      const kmap = Object.fromEntries(s.ky.map((k) => [k.id, k]));
      $$("[data-xem]").forEach((b) => b.onclick = () => moMan(() => xem(kmap[b.dataset.xem])));
      $$("[data-sua]").forEach((b) => b.onclick = () => moMan(() => soan(kmap[b.dataset.sua])));
      $$("[data-xoa]").forEach((b) => b.onclick = () => xoaKy3(kmap[b.dataset.xoa]));
      if ($("#moiky")) $("#moiky").onclick = () => moMan(() => kyMoi(s.ky));
      if ($("#nhomtua")) $("#nhomtua").onclick = () => moMan(() => manNhom());
      if ($("#nghiphep")) $("#nghiphep").onclick = () => moMan(() => formDonNghi(s));
    } catch (e) {
      veLoi(e);
    }
  }
  async function manNhom() {
    khung().innerHTML = "Đang tải…";
    try {
      const g = await moNhom(), vtn = danhBa().tenViTri;
      if (!khung()) return;
      if (!g.viTri.length) {
        khung().innerHTML = `${quayLai2}<div class="card" style="margin-top:10px"><p class="mut">Không có vị trí trực nào thuộc khoa này.</p></div>`;
        $("#lui").onclick = quayLai;
        return;
      }
      khung().innerHTML = `${quayLai2}
    <div class="card" style="margin-top:10px"><h3>Nhóm tua trực</h3></div>
    ${g.viTri.map((v) => `<div class="card"><h3>${esc(v.ten)}<span class="mut" style="font-weight:400;font-size:13px"> · mỗi ca ${v.so_nguoi} người</span></h3>
      ${(g.nhomTheoViTri[v.id] || []).map((n) => `<div class="row" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)">
        <span><b>${esc(n.ten)}</b><br><span class="mut">${esc((n.thanh_vien || []).map((i) => hoTen(i)).join(", "))}</span></span>
        <span><button class="sec" data-sn="${n.id}"><i class="ic" data-i="soan"></i> Sửa</button>
        <button class="dng" data-xn="${n.id}"><i class="ic" data-i="xoa"></i> Xóa</button></span></div>`).join("") || '<p class="mut">Chưa có nhóm tua nào.</p>'}
      <button class="sec full" data-tn="${v.id}" style="margin-top:8px"><i class="ic" data-i="them"></i> Thêm nhóm</button></div>`).join("")}`;
      $("#lui").onclick = quayLai;
      const nmap = {};
      g.viTri.forEach((v) => (g.nhomTheoViTri[v.id] || []).forEach((n) => {
        nmap[n.id] = n;
      }));
      $$("[data-tn]").forEach((b) => b.onclick = () => moMan(() => formNhom(null, +b.dataset.tn)));
      $$("[data-sn]").forEach((b) => b.onclick = () => moMan(() => formNhom(nmap[b.dataset.sn], nmap[b.dataset.sn].vi_tri_id)));
      $$("[data-xn]").forEach((b) => b.onclick = async () => {
        const n = nmap[b.dataset.xn];
        if (!await hop(
          `Xóa nhóm ${n.ten}?`,
          ["Lịch trực đã công bố giữ nguyên, chỉ bỏ khuôn xếp nhanh."],
          [["Quay lại", "sec", false], ["Xóa", "dng", true]]
        )) return;
        try {
          await xoaNhom2(n.id);
          toast("Đã xóa nhóm");
          manNhom();
        } catch (e) {
          toast(e.message);
        }
      });
    } catch (e) {
      veLoi(e);
    }
  }
  function formNhom(n, viTriId) {
    const vt = danhBa().VT.find((v) => v.id === viTriId);
    const uv = ungVienNhom(vt);
    const dang = n && n.thanh_vien || [];
    const o = (i) => `<select data-tv="${i}"><option value="">—</option>${uv.map((p) => `<option value="${p.id}" ${dang[i] === p.id ? "selected" : ""}>${esc(p.ho_ten)}${p.khoa ? " · " + esc(khoaNgan(p.khoa)) : ""}</option>`).join("")}</select>`;
    khung().innerHTML = `${quayLai2}<div class="card" style="margin-top:10px">
    <h3>${n ? "Sửa nhóm" : "Thêm nhóm"} · ${esc(vt.ten)}</h3>
    <label for="ntn">Tên nhóm</label><input id="ntn" value="${n ? esc(n.ten) : ""}" placeholder="N1">
    <label>Người trong tua (tối đa ${vt.so_nguoi})</label>
    ${Array.from({ length: vt.so_nguoi }, (_, i) => o(i)).join("")}
    <button class="full" id="nluu">Lưu</button><p class="mut" id="loi"></p></div>`;
    $("#lui").onclick = quayLai;
    $("#nluu").onclick = async () => {
      const b = $("#nluu"), ten = $("#ntn").value, ids = [...$$("[data-tv]")].map((s) => s.value).filter(Boolean);
      $("#loi").textContent = "";
      try {
        b.disabled = true;
        await luuNhom(n ? n.id : null, viTriId, ten, ids);
        toast(n ? "Đã lưu nhóm" : "Đã thêm nhóm");
        quayLai();
      } catch (e) {
        $("#loi").textContent = e.message;
      } finally {
        b.disabled = false;
      }
    };
  }
  var caTxt = (n, v, tt) => n ? `${thuNgay(n)} · ${moTaCa(v, tt)}` : "";
  function doiHtml(s, vtn) {
    if (!s.doi.length) return "";
    const ht = (id) => esc(hoTen(id));
    const cards = s.doi.map((x) => {
      const t = TRANG_THAI_DOI[x.trang_thai] || [x.trang_thai, ""];
      const act = hanhDongDoi(x, s.toiId, s.duocXep);
      return `<div class="card" style="border-left:5px solid var(--gold)"><div class="row" style="justify-content:space-between"><b><i class="ic" data-i="lam-moi"></i> ${ht(x.nguoi_a)} đổi với ${ht(x.nguoi_b)}</b><span class="tag ${t[1]}">${t[0]}</span></div>
      <div class="mut">${ht(x.nguoi_a)}: ${esc(caTxt(x.ngay_a, x.vt_a, x.tt_a))}<br>${x.ngay_b ? ht(x.nguoi_b) + ": " + esc(caTxt(x.ngay_b, x.vt_b, x.tt_b)) : ht(x.nguoi_b) + " trực thay (không trả ca)"}${x.ly_do ? "<br>Lý do: " + esc(x.ly_do) : ""}${x.y_kien_tu_choi ? '<br><span style="color:var(--red)">' + esc(x.y_kien_tu_choi) + "</span>" : ""}</div>
      ${act.length ? `<div class="row" style="margin-top:8px">${act.map((a) => `<button class="${a[2]}" data-da="${a[0]}|${x.id}">${a[1]}</button>`).join("")}</div>` : ""}</div>`;
    }).join("");
    return `<div class="card" style="padding:10px 12px 2px"><h3>Đổi trực</h3>${cards}</div>`;
  }
  function ganDoi() {
    $$("[data-da]").forEach((b) => b.onclick = async () => {
      const [ma, id] = b.dataset.da.split("|");
      let yKien = null;
      if (ma.endsWith("0")) yKien = prompt("Lý do (không bắt buộc):") || null;
      if (ma === "k1" && !confirm("Duyệt đổi trực? Lịch trực được cập nhật ngay; lãnh đạo khoa/phòng và Ban Giám đốc nhận thông báo.")) return;
      if (ma === "h" && !confirm("Hủy đề nghị đổi trực này?")) return;
      b.disabled = true;
      try {
        await xuLyDoi2(ma, id, yKien);
      } catch (e) {
        b.disabled = false;
        return toast("Lỗi: " + e.message);
      }
      toast("Đã ghi nhận");
      ve();
    });
  }
  function formDoi(key) {
    const [ng, vt, tt] = key.split("|"), me = S.toiId;
    khung().innerHTML = `${quayLai2}<div class="card" style="margin-top:10px"><h3><i class="ic" data-i="lam-moi"></i> Đổi trực</h3>
   <div class="mut">Ca hiện tại: <b>${thuNgay(ng)} · ${esc(moTaCa(vt, tt))}</b></div>
   <label>Đổi với ai</label><input id="nq" placeholder="Gõ tên để lọc…" autocomplete="off"><select id="nb"></select>
   <label>Ca nhận lại (của người được đề nghị)</label><select id="cb"></select>
   <label>Lý do</label><textarea id="ld"></textarea>
   <button class="full" id="gd"><i class="ic" data-i="gui"></i> Gửi đề nghị đổi trực</button><p class="mut">${esc(QUY_TRINH_DOI)}</p><p class="mut" id="loi"></p></div>`;
    let luot = 0;
    const caB = async () => {
      const b = $("#nb").value, l = ++luot;
      const thay = `<option value="${CA_TRUC_THAY}">Không đổi lại (trực thay)</option>`;
      $("#cb").innerHTML = '<option value="">— Chọn —</option>' + thay;
      if (!b) return;
      let ds = [];
      try {
        ds = await caSapToi2(b);
      } catch (e) {
        return toast("Lỗi: " + e.message);
      }
      if (l !== luot || !$("#cb")) return;
      $("#cb").innerHTML = '<option value="">— Chọn —</option>' + ds.map((r) => `<option value="${r.ngay}|${r.vi_tri_id}|${r.thu_tu}">${thuNgay(r.ngay)} · ${esc(moTaCa(r.vi_tri_id, r.thu_tu))}</option>`).join("") + thay;
    };
    const dien = (q) => {
      const l = nguoiDoiDuoc(q, me);
      $("#nb").innerHTML = l.map((p) => `<option value="${p.id}">${esc(p.ho_ten)}${p.khoa ? " · " + esc(khoaNgan(p.khoa)) : ""}${p.nam_sinh ? " · " + p.nam_sinh : ""}</option>`).join("") || '<option value="">Không tìm thấy</option>';
      if (q && l.length) $("#nb").value = l[0].id;
      caB();
    };
    $("#nq").oninput = () => dien($("#nq").value);
    $("#nb").onchange = caB;
    dien("");
    $("#lui").onclick = quayLai;
    $("#gd").onclick = async () => {
      const nguoiB = $("#nb").value, caNhan = $("#cb").value, lyDo = $("#ld").value;
      if (!nguoiB) return $("#loi").textContent = "Chọn người đổi";
      if (!caNhan) return $("#loi").textContent = "Chọn ca nhận lại";
      $("#gd").disabled = true;
      try {
        await guiDoi(key, nguoiB, caNhan, lyDo);
      } catch (e) {
        if ($("#gd")) {
          $("#gd").disabled = false;
          $("#loi").textContent = e.message;
        }
        return;
      }
      toast("Đã gửi đề nghị đổi trực");
      quayLai();
    };
  }
  var nhanO = (vtId, i) => {
    const t = tenO(vtId, i);
    return t ? `<div class="mut" style="font-size:13px;margin-top:4px">${esc(t)}</div>` : "";
  };
  function donNghiHtml(s) {
    if (!s.coDonNghi) return "";
    const chon = s.dsThangDon.map((t) => `<option value="${t}"${t === s.thangDon ? " selected" : ""}>${tenThang(t)}</option>`).join("");
    return `<div class="card" style="padding:10px 12px 2px"><div class="row" style="justify-content:space-between"><h3>Đơn nghỉ</h3>
    <select id="dnthang" style="width:auto">${chon}</select></div><div id="dnds">${dsDonHtml(s)}</div></div>`;
  }
  function dsDonHtml(s) {
    const ht = (id) => esc(hoTen(id));
    if (!s.donNghi.length) return '<p class="mut">Không có đơn.</p>';
    return s.donNghi.map((x) => {
      const t = TRANG_THAI_DN[x.trang_thai] || [x.trang_thai, ""], act = hanhDongDon(x, s.toiId);
      const dong = [
        ...dongCaDon(x).map(esc),
        x.ly_do ? "Lý do: " + esc(x.ly_do) : "",
        "Người lập: " + ht(x.nguoi_lap),
        x.y_kien_tu_choi ? '<span style="color:var(--red)">' + esc(x.y_kien_tu_choi) + "</span>" : ""
      ].filter(Boolean);
      return `<div class="card" style="border-left:5px solid var(--gold)"><div class="row" style="justify-content:space-between"><b><i class="ic" data-i="lich"></i> ${esc(moTaDon(x))}</b><span class="tag ${t[1]}">${t[0]}</span></div>
      <div class="mut">${dong.join("<br>")}</div>
      ${act.length ? `<div class="row" style="margin-top:8px">${act.map((a) => `<button class="${a[2]}" data-np="${a[0]}|${x.id}">${a[1]}</button>`).join("")}</div>` : ""}</div>`;
    }).join("");
  }
  async function veDon(thang) {
    try {
      Object.assign(S, await donNghiThang2(thang));
    } catch (e) {
      return toast("Lỗi: " + e.message);
    }
    if (!$("#dnds")) return;
    $("#dnds").innerHTML = dsDonHtml(S);
    ganDonNghi();
  }
  function ganDonNghi() {
    if ($("#dnthang")) $("#dnthang").onchange = (e) => veDon(e.target.value);
    $$("[data-np]").forEach((b) => b.onclick = async () => {
      const [ma, id] = b.dataset.np.split("|");
      let yKien = null;
      if (ma.endsWith("0")) yKien = prompt("Lý do (không bắt buộc):") || null;
      if (ma === "x1" && !confirm("Xác nhận đổi lịch trực?")) return;
      if (ma === "h" && !confirm("Hủy đơn này?")) return;
      b.disabled = true;
      try {
        await xuLyDon(ma, id, yKien);
      } catch (e) {
        b.disabled = false;
        return toast("Lỗi: " + e.message);
      }
      toast(ma === "x1" ? "Đã đổi lịch" : "Đã ghi nhận");
      if (S && S.thangDon !== dauThang(S.hom)) veDon(S.thangDon);
      else ve();
    });
  }
  function formDonNghi(s) {
    const dsNguoi = nguoiNghiDuoc(s.toiId), mai = add(homNay(), 1);
    khung().innerHTML = `${quayLai2}<div class="card" style="margin-top:10px"><h3><i class="ic" data-i="lich"></i> Nghỉ phép</h3>
   <label>Người nghỉ</label><select id="npng"><option value="">Chọn</option>${dsNguoi.map((p) => `<option value="${p.id}">${esc(p.ho_ten)}</option>`).join("")}</select>
   <label>Loại nghỉ</label><select id="nplo">${s.loaiNghi.map((l) => `<option value="${esc(l.ma)}">${esc(l.ten)}</option>`).join("")}</select>
   <label>Từ ngày</label><input id="nptu" type="date" value="${mai}">
   <label>Đến ngày</label><input id="npden" type="date" value="${mai}">
   <label>Lý do</label><input id="npld" maxlength="300"></div>
   <div id="npca"></div>
   <div class="card"><button class="full" id="npgui"><i class="ic" data-i="gui"></i> Gửi</button><p class="mut" id="loi"></p></div>`;
    $("#lui").onclick = quayLai;
    let F = null, luot = 0;
    const veBang = async () => {
      const nguoiNghi = $("#npng").value, tu = $("#nptu").value, den = $("#npden").value, l = ++luot;
      F = null;
      $("#loi").textContent = "";
      $("#npca").innerHTML = "";
      if (!nguoiNghi || !tu || !den || den < tu) return;
      $("#npca").innerHTML = '<div class="card">Đang tải…</div>';
      let mAll;
      try {
        mAll = await moCaDon(tu, den);
      } catch (e) {
        if (l === luot && $("#npca")) $("#npca").innerHTML = baoLoi(e);
        return;
      }
      if (l !== luot || !$("#npca")) return;
      const ca = caCuaNguoiNghi(mAll, nguoiNghi, tu, den, homNay(), s.ky), b = bangDon(mAll, ca, nguoiNghi);
      F = { nguoiNghi, tu, den, mAll, goc: b.goc, m: goiYDon(b.m, b.goc, ca, nguoiNghi) };
      const o = (vt, k) => `<option value="">Trống</option>${nguoiThayDuoc(vt, F.m[k], nguoiNghi, s.toiId).map((p) => `<option value="${p.id}"${p.id === F.m[k] ? " selected" : ""}>${esc(tenNgan(p.id))}</option>`).join("")}`;
      $("#npca").innerHTML = ca.map(([vtId, ds]) => {
        const vt = viTri(vtId);
        return ds.map((n) => `<div class="card"><h3>${esc(vt.ten)} · ${thuNgay(n)}</h3>${Array.from({ length: vt.so_nguoi }, (_, i) => {
          const k = `${n}|${vtId}|${i}`;
          return nhanO(vtId, i) + `<select data-npk="${k}" style="margin-bottom:4px">${o(vt, k)}</select>`;
        }).join("")}</div>`).join("");
      }).join("");
      $$("[data-npk]").forEach((x) => x.onchange = () => {
        F.m[x.dataset.npk] = x.value || null;
      });
    };
    ["#npng", "#nptu", "#npden"].forEach((id) => {
      $(id).onchange = veBang;
    });
    $("#npgui").onclick = async () => {
      const nut = $("#npgui"), g = { nguoiNghi: $("#npng").value, loai: $("#nplo").value, tu: $("#nptu").value, den: $("#npden").value, lyDo: $("#npld").value };
      if (!F) {
        $("#loi").textContent = kiemDon(g) || "Đang tải lịch trực";
        return;
      }
      const f = { ...F, ...g, m: { ...F.m } };
      const loi = kiemDon(f);
      if (loi) {
        $("#loi").textContent = loi;
        return;
      }
      const cb = canhBaoDon(f.mAll, f.m);
      if (cb.length && !await hop(
        "Sai quy tắc trực",
        cb.map(([n, w]) => `${thuNgay(n)}: ${w.join(" · ")}`),
        [["Quay lại", "sec", false], ["Vẫn gửi", "", true]]
      )) return;
      $("#loi").textContent = "";
      nut.disabled = true;
      try {
        await guiDon(f);
      } catch (e) {
        if ($("#npgui")) {
          $("#npgui").disabled = false;
          $("#loi").textContent = e.message;
        }
        return;
      }
      toast("Đã gửi");
      quayLai();
    };
  }
  async function xoaKy3(ky) {
    if (!confirm(`Xóa kỳ lịch ${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)} cùng toàn bộ phân công trong kỳ? Không khôi phục được.`)) return;
    try {
      await xoaKy2(ky);
    } catch (e) {
      return toast("Lỗi: " + e.message);
    }
    toast("Đã xóa kỳ lịch");
    ve();
  }
  function kyMoi(ds) {
    const g = kyMoiMacDinh(ds);
    khung().innerHTML = `${quayLai2}<div class="card" style="margin-top:10px"><label>Từ ngày (thường là thứ Hai)</label><input id="tu" type="date" value="${g.tu}"><label>Đến ngày</label><input id="den" type="date" value="${g.den}"><button class="full" id="tao"><i class="ic" data-i="lich"></i> Tạo kỳ lịch</button><p class="mut" id="loi"></p></div>`;
    $("#lui").onclick = quayLai;
    $("#tao").onclick = async () => {
      const tu = $("#tu").value, den = $("#den").value, loi = loiKy(tu, den, ds);
      if (loi) {
        $("#loi").textContent = loi;
        return;
      }
      $("#tao").disabled = true;
      let ky;
      try {
        ky = await taoKy2(tu, den);
      } catch (e) {
        if ($("#tao")) {
          $("#tao").disabled = false;
          $("#loi").textContent = e.message;
        }
        return;
      }
      soan(ky);
    };
  }
  async function soan(ky) {
    khung().innerHTML = "Đang tải…";
    let m, m0, gc;
    try {
      [m, gc] = await Promise.all([moKy(ky), nghiTrongKy2(ky)]);
    } catch (e) {
      veLoi(e);
      return;
    }
    if (!khung()) return;
    m0 = { ...m };
    const C2 = danhBa(), dsNgay = days(ky.tu_ngay, ky.den_ngay);
    let tatca = false;
    const opt = (vt, cur) => {
      const o = (p) => `<option value="${p.id}" ${p.id === cur ? "selected" : ""}>${esc(tenNgan(p.id))} · ${esc(khoaNgan(p.khoa))}${p.nam_sinh ? " · " + p.nam_sinh : ""}${p.khong_truc ? " (không trực)" : ""}</option>`;
      const ngoai = vt.nhom === "cbvc" ? (laNgoai(cur) && cur !== "~" ? `<option value="${esc(cur)}" selected>${esc(tenNgoai(cur))} (ngoài danh sách)</option>` : "") + '<option value="~">Người ngoài danh sách…</option>' : "";
      return `<option value="">Trống</option>${ngoai}${ungVien(vt, cur, tatca).map(o).join("")}`;
    };
    const nhomOpt = (v, n) => {
      const cur = Array.from({ length: v.so_nguoi }, (_, i) => m[`${n}|${v.id}|${i}`] || "").join(",");
      return '<option value="">Chọn nhóm</option>' + nhomCuaViTri(v.id).map((g) => {
        const ds = g.thanh_vien.slice(0, v.so_nguoi);
        return `<option value="${g.id}" ${ds.join(",") === cur ? "selected" : ""}>${esc(g.ten)} · NT ${esc(C2.NAME[ds[0]] || "?")}: ${esc(ds.map((i) => C2.NAME[i] || "?").join(", "))}</option>`;
      }).join("");
    };
    const oNgay = (n, loc) => viTriTrongNgay(n).filter(loc).map((v) => `<label>${esc(v.ten)}</label>` + (nhomCuaViTri(v.id) ? `<select data-g="${n}|${v.id}" style="margin-bottom:4px">${nhomOpt(v, n)}</select>` : "") + Array.from({ length: v.so_nguoi }, (_, i) => nhanO(v.id, i) + `<select data-k="${n}|${v.id}|${i}" style="margin-bottom:4px">${opt(v, m[`${n}|${v.id}|${i}`])}</select>` + (v.nhom === "cbvc" ? `<input data-ngoai="${n}|${v.id}|${i}" maxlength="40" placeholder="Họ tên" style="display:none;margin-bottom:4px">` : "")).join("")).join("");
    const vbc = viTriBaoCao();
    const bcNgay = (n) => {
      const ds = vbc ? Array.from({ length: vbc.so_nguoi }, (_, i) => m[`${n}|${vbc.id}|${i}`]).filter(Boolean) : [];
      return ds.length ? `<label>${esc(vbc.ten)}</label><div style="margin-bottom:4px">${esc(ds.map((id) => tenNgan(id)).join(", "))}</div>` : "";
    };
    const bcThe = () => {
      if (!vbc) return "";
      const ds = tomTatBaoCao(m, dsNgay), mo = (p) => `<option value="${p.id}">${esc(tenNgan(p.id))} · ${esc(khoaNgan(p.khoa))}</option>`, ung = ungVien(vbc, null, true);
      return `<div class="card"><h3>${esc(vbc.ten)}</h3>${ds.map((x) => `<div>Từ ${dm(x.tu)} đến ${dm(x.den)}: ${esc(x.ids.map((id) => tenNgan(id)).join(", "))}</div>`).join("")}
      <div class="row"><div><label>Từ ngày</label><input id="bctu" type="date" min="${ky.tu_ngay}" max="${ky.den_ngay}" value="${ky.tu_ngay}"></div><div><label>Đến ngày</label><input id="bcden" type="date" min="${ky.tu_ngay}" max="${ky.den_ngay}" value="${ky.den_ngay}"></div></div>
      ${Array.from({ length: vbc.so_nguoi }, (_, i) => `<select data-bc="${i}" style="margin-bottom:4px"><option value="">Trống</option>${ung.map(mo).join("")}</select>`).join("")}
      <div class="row"><button class="sec" id="bcdien">Ghi</button><button class="sec" id="bcbo">Bỏ các ngày này</button></div></div>`;
    };
    const gcSoan = (n) => gc[n] ? `<label>Ghi chú</label><div style="margin-bottom:4px">${esc(gc[n])}</div>` : "";
    const setCell = (key, id) => {
      m[key] = id || null;
      const el = document.querySelector(`[data-k="${key}"]`);
      if (!el) return;
      if (id && ![...el.options].some((o) => o.value === id)) {
        const o = document.createElement("option");
        o.value = id;
        o.textContent = tenNgan(id);
        el.appendChild(o);
      }
      el.value = id || "";
    };
    const dung = () => {
      khung().innerHTML = `${quayLai2}
    <div class="card" style="margin-top:10px"><h3>${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)} ${nutKy(ky)}</h3>
    <div class="row"><button class="sec" id="cp"><i class="ic" data-i="bang"></i> Sao chép từ kỳ trước</button><button class="sec" id="in"><i class="ic" data-i="in"></i> In</button></div>
    <label style="font-weight:400;margin-top:8px"><input id="ta" type="checkbox" style="width:auto" ${tatca ? "checked" : ""}> Hiện toàn bộ nhân sự</label></div>
    ${bcThe()}
    ${dsNgay.map((n) => `<div class="card ngay" data-n="${n}"><h3>${thuNgay(n)}<span class="loisl"></span></h3>${oNgay(n, (v) => v.nhom !== "cbvc")}${bcNgay(n)}${gcSoan(n)}${oNgay(n, (v) => v.nhom === "cbvc")}</div>`).join("")}
    <div class="card"><button class="full" id="luu">Lưu</button>${ky.trang_thai === "nhap" ? '<button class="full" id="cb"><i class="ic" data-i="loa"></i> Công bố lịch</button>' : ""}<p class="mut" id="loi"></p></div>`;
      const canh = (n) => [...loiNghiNgay(m, nghiDaNap(), C2, n, homNay()), ...canhBao(m, n)];
      const wr = () => $$("[data-n]").forEach((c) => {
        const w = canh(c.dataset.n);
        c.classList.toggle("coloi", w.length > 0);
        const b = c.querySelector(".loisl");
        if (b) b.textContent = w.length || "";
      });
      const baoNgay = async (n, cu) => {
        const moi = canh(n).filter((x) => !cu.includes(x));
        if (moi.length) await hop(`Sai quy tắc trực: ${thuNgay(n)}`, moi, [["OK", "", true]]);
      };
      $$("[data-k]").forEach((s) => s.onchange = async () => {
        const n = s.dataset.k.split("|")[0], cu = canh(n), o = $(`[data-ngoai="${s.dataset.k}"]`);
        if (s.value === "~" && o) {
          o.style.display = "";
          o.value = "";
          o.focus();
          m[s.dataset.k] = null;
          return;
        }
        if (o) o.style.display = "none";
        m[s.dataset.k] = s.value || null;
        tuDong(m, s.dataset.k).forEach(([k, id]) => setCell(k, id));
        wr();
        await baoNgay(n, cu);
      });
      $$("[data-ngoai]").forEach((o) => o.onchange = () => {
        const k = o.dataset.ngoai, t = o.value.trim();
        m[k] = t ? "~" + t : null;
        if (t) {
          o.style.display = "none";
          const sl = $(`[data-k="${k}"]`);
          sl.innerHTML = opt(C2.VT.find((v) => v.id === +k.split("|")[1]), m[k]);
        }
      });
      if ($("#bcdien")) {
        const ghi = (ids) => {
          const tu = $("#bctu").value, den = $("#bcden").value;
          if (!tu || !den || den < tu) {
            $("#loi").textContent = "Chọn từ ngày, đến ngày trực báo cáo";
            return;
          }
          if (ids && !ids.some(Boolean)) {
            $("#loi").textContent = "Chọn người trực báo cáo";
            return;
          }
          m = dienBaoCao(m, tu, den, ids || [], dsNgay);
          dung();
        };
        $("#bcdien").onclick = () => ghi([...$$("[data-bc]")].map((x) => x.value));
        $("#bcbo").onclick = () => ghi(null);
      }
      $$("[data-g]").forEach((s) => s.onchange = async () => {
        const [n, vt] = s.dataset.g.split("|"), v = C2.VT.find((x) => x.id === +vt), g = (nhomCuaViTri(vt) || []).find((x) => String(x.id) === s.value);
        const cu = canh(n);
        for (let i = 0; i < v.so_nguoi; i++) setCell(`${n}|${vt}|${i}`, g ? g.thanh_vien[i] : null);
        wr();
        await baoNgay(n, cu);
      });
      wr();
      $("#lui").onclick = quayLai;
      $("#ta").onchange = () => {
        tatca = $("#ta").checked;
        dung();
      };
      $("#in").onclick = () => inLich(ky, m, gc);
      $("#cp").onclick = async () => {
        let src;
        try {
          src = await chepTuKyTruoc(ky);
        } catch (e) {
          return toast("Lỗi: " + e.message);
        }
        if (!src) return toast("Chưa có kỳ trước");
        m = src;
        dung();
        toast("Đã sao chép. Kiểm tra lại rồi bấm Lưu");
      };
      const nut = () => [$("#luu"), $("#cb")].filter(Boolean);
      const sv = async () => {
        if (nut().some((b) => b.disabled)) return false;
        const chan = loiXep(m, nghiDaNap(), C2, homNay());
        if (chan.length) {
          await hop(`Còn ${chan.length} ca không xếp được`, chan, [["OK", "", true]]);
          return false;
        }
        $("#loi").textContent = "";
        nut().forEach((b) => b.disabled = true);
        try {
          const bao = await luuKy(ky, m0, m);
          m0 = { ...m };
          toast(bao ? `Đã lưu và gửi thông báo đến ${bao} người có thay đổi` : "Đã lưu");
          return true;
        } catch (e) {
          if ($("#loi")) $("#loi").textContent = "Không lưu được: " + e.message;
          return false;
        } finally {
          nut().forEach((b) => b.disabled = false);
        }
      };
      $("#luu").onclick = sv;
      if ($("#cb")) $("#cb").onclick = async () => {
        const xau = ngaySai(m, dsNgay);
        if (xau.length) {
          const ds = xau.map((n) => `${thuNgay(n)}: ${canhBao(m, n).join(" · ")}`);
          if (!await hop(
            `Còn ${xau.length} ngày sai quy tắc trực`,
            ds,
            [["Quay lại", "sec", false], ["Vẫn công bố", "", true]]
          )) return;
        }
        if (!await sv()) return;
        try {
          await congBo2(ky);
        } catch (e) {
          if ($("#loi")) $("#loi").textContent = e.message;
          return;
        }
        ky.trang_thai = "cong_bo";
        toast("Đã công bố và gửi thông báo đến người có ca");
        quayLai();
      };
    };
    dung();
  }
  async function xem(ky) {
    khung().innerHTML = "Đang tải…";
    let m, gc;
    try {
      [m, gc] = await Promise.all([moKy(ky), nghiTrongKy2(ky)]);
    } catch (e) {
      veLoi(e);
      return;
    }
    if (!khung()) return;
    const C2 = danhBa();
    khung().innerHTML = `${quayLai2}<div class="card" style="margin-top:10px"><h3>${dm(ky.tu_ngay)} – ${dm(ky.den_ngay)}</h3><button class="sec" id="in"><i class="ic" data-i="in"></i> In / lưu PDF</button></div>` + days(ky.tu_ngay, ky.den_ngay).map((n) => `<div class="card"><h3>${thuNgay(n)}</h3>${C2.VT.filter((v) => v.nhom === "truc" || v.nhom === "bao_cao" || v.nhom === "cbvc" && coLamNgay(n)).map((v) => {
      const l = [0, 1, 2].map((i) => [i, m[`${n}|${v.id}|${i}`]]).filter(([, id]) => id).map(([i, id]) => nguoiTrongO(v.id, i, id)).join(", ");
      return l ? `<div class="row" style="justify-content:space-between"><span class="mut">${esc(v.ten)}</span><span>${esc(l)}</span></div>` : "";
    }).join("")}${gc[n] ? `<div class="row" style="justify-content:space-between"><span class="mut">Ghi chú</span><span>${esc(gc[n])}</span></div>` : ""}</div>`).join("");
    $("#lui").onclick = quayLai;
    $("#in").onclick = () => inLich(ky, m, gc);
  }
  function inLich(ky, m, gc = {}) {
    const C2 = danhBa(), ds = days(ky.tu_ngay, ky.den_ngay), cols = C2.VT.filter((v) => v.nhom === "truc");
    const cell = (n, v) => [0, 1, 2].map((i) => m[`${n}|${v.id}|${i}`]).filter(Boolean).map((id, i) => nhomCuaViTri(v.id) && i === 0 ? `<b>${esc(tenNgan(id))}</b>` : esc(tenNgan(id))).join("<br>");
    const cb = C2.VT.filter((v) => v.nhom === "cbvc");
    const rows = ds.map((n, i) => (i && i % 7 === 0 ? `<tr class="sp"><td colspan="${2 + cols.length}"></td></tr>` : "") + `<tr><td>${TH[pd(n).getDay()]}</td><td>${dm(n)}</td>${cols.map((v) => `<td>${cell(n, v)}</td>`).join("")}</tr>`).join("");
    const cbr = ds.filter((n) => coLamNgay(n)).map((n) => `<tr><td>${TH[pd(n).getDay()]}</td><td>${dm(n)}${tenLe(n) ? " (" + esc(tenLe(n)) + ")" : ""}</td>${cb.map((v) => `<td>${cell(n, v)}</td>`).join("")}</tr>`).join("");
    const vbc = viTriBaoCao(), dong = (t) => `<p style="margin:2px 0">- ${esc(t)}</p>`;
    const bcr = nghiTheoKhoang(nghiDaNap()).map((x) => dong(dongNghi(x))).join("") + (vbc ? tomTatBaoCao(m, ds).map((x) => dong(`${vbc.ten} (Từ ${khoangNgay(x.tu, x.den)}): ${x.ids.map((id) => tenNghi(id)).join(", ")}`)).join("") : "");
    const w = window.open("", "_blank");
    if (!w) return toast("Trình duyệt chặn cửa sổ in");
    const nam = (s) => pd(s).getFullYear();
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Lịch trực ${dm(ky.tu_ngay)}-${dm(ky.den_ngay)}</title><style>
  @page{size:A4;margin:10mm}body{font:12px 'Times New Roman',serif;color:#000}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:3px 4px;text-align:center;font-size:11px}.h{border:0;font-size:12px}.sp td{border:0;height:10px}h2{text-align:center;margin:10px 0}
  .t{display:flex;justify-content:space-between;text-align:center;font-weight:bold}</style>
  <div class="t"><div>CÔNG TY TNHH MTV CAO SU DẦU TIẾNG<br>BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</div><div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>Độc lập - Tự do - Hạnh phúc</div></div>
  <h2>LỊCH TRỰC TUẦN BỆNH VIỆN TỪ NGÀY ${dm(ky.tu_ngay)}/${nam(ky.tu_ngay)} ĐẾN NGÀY ${dm(ky.den_ngay)}/${nam(ky.den_ngay)}</h2>
  <table><tr><th>Thứ</th><th>Ngày</th>${cols.map((v) => `<th>${esc(v.ten)}${v.nhan_o ? `<br><span style="font-weight:400">${esc(v.nhan_o.join(" / "))}</span>` : ""}</th>`).join("")}</tr>${rows}</table>
  <p><b>* CBVC LÀM NGÀY:</b></p>${bcr}<table style="width:60%"><tr><th>Thứ</th><th>Ngày</th>${cb.map((v) => `<th>${esc(v.ten)}</th>`).join("")}</tr>${cbr}</table>
  <div class="t" style="margin-top:20px;justify-content:flex-end"><div>TP. Hồ Chí Minh, ngày ... tháng ... năm ${nam(ky.tu_ngay)}<br>GIÁM ĐỐC</div></div>
  <script>setTimeout(()=>print(),300)<\/script>`);
    w.document.close();
  }
  window.LICH = { ve };
})();

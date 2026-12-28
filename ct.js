// TỰ SINH từ src/lich_ct/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/lich_ct/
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

  // src/lich_ct/du_lieu.js
  var sb = () => mayChu();
  var theoLich = (ds, khoa) => {
    const r = {};
    (ds || []).forEach((x) => (r[x.lich_id] = r[x.lich_id] || []).push(x[khoa]));
    return r;
  };
  function danhBaTrenMay() {
    try {
      const c = JSON.parse(localStorage.getItem("bv_danhba_v1") || "null");
      return c && c.length ? c : null;
    } catch (_) {
      return null;
    }
  }
  async function danhBaMayChu() {
    return lay(await sb().from("danh_ba").select("id,ho_ten,chuc_vu").order("ho_ten")) || [];
  }
  async function lichTrongKhoang(tu, den) {
    try {
      const r = await sb().rpc("lich_ct_mo", { p_tu: tu, p_den: den });
      if (!r.error && r.data && r.data.ev) {
        const o = r.data;
        return { quyen: !!o.quyen, ev: o.ev || [], tp: theoLich(o.tp, "nguoi_id"), tk: theoLich(o.tk, "khoa_id") };
      }
      baoLui("lich_ct_mo", r.error);
    } catch (e) {
      baoLui("lich_ct_mo", e);
    }
    const [q, r0] = await Promise.all([
      sb().rpc("duoc_phat"),
      sb().from("lich_cong_tac").select("*").gte("ngay", tu).lte("ngay", den).order("ngay").order("gio_bd")
    ]);
    const ev = lay(r0) || [], ids = ev.map((e) => e.id);
    let tp = {}, tk = {};
    if (ids.length) {
      const [a, b] = await Promise.all([
        sb().from("lich_cong_tac_tp").select("lich_id,nguoi_id").in("lich_id", ids).limit(5e3),
        sb().from("lich_cong_tac_khoa").select("lich_id,khoa_id").in("lich_id", ids).limit(5e3)
      ]);
      tp = theoLich(lay(a), "nguoi_id");
      tk = theoLich(lay(b), "khoa_id");
    }
    return { quyen: !!(q && q.data), ev, tp, tk };
  }
  async function duLieuForm() {
    try {
      const r = await sb().rpc("lich_ct_form");
      if (!r.error && r.data && r.data.khoa) return r.data;
      baoLui("lich_ct_form", r.error);
    } catch (e) {
      baoLui("lich_ct_form", e);
    }
    const [k, n, l] = await Promise.all([sb().rpc("ds_khoa"), sb().rpc("ds_nguoi_truc"), sb().rpc("ds_lanh_dao")]);
    return { khoa: lay(k) || [], nguoi: lay(n) || [], lanh_dao: lay(l) || [] };
  }
  async function luuLich(p) {
    return lay(await sb().rpc("luu_lich_cong_tac", p));
  }
  async function xoaLich(id) {
    return (lay(await sb().from("lich_cong_tac").delete().eq("id", id).select("id")) || []).length;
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
  var coQuyen = (ma, me = toi()) => !!me && (Array.isArray(me.quyen) ? me.quyen.includes(ma) : !!(QUYEN_CU[ma] && QUYEN_CU[ma](me)));

  // src/chung/ngay.js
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
  var monday = (s) => {
    const w = (pd(s).getDay() + 6) % 7;
    return add(s, -w);
  };
  var homNay = () => iso(/* @__PURE__ */ new Date());

  // src/lich_ct/nghiep_vu.js
  var hm = (t) => t ? t.slice(0, 5) : "";
  var gioTxt = (e) => e.gio_bd ? hm(e.gio_bd) + (e.gio_kt ? "–" + hm(e.gio_kt) : "") : e.gio_kt ? "đến " + hm(e.gio_kt) : "Cả ngày";
  var gioParse = (s) => {
    const m = [...(s || "").toLowerCase().matchAll(/(\d{1,2})\s*(?:h|:|giờ)\s*(\d{1,2})?/g)].map((x) => p2(Math.min(23, +x[1])) + ":" + p2(Math.min(59, +(x[2] || 0))));
    return { bd: m[0] || null, kt: m[1] || null };
  };
  var ngan = (t, n) => {
    t = (t || "").replace(/\s+/g, " ").trim();
    return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t;
  };
  var f = (s) => [...s.normalize("NFC")].map((c) => c === "đ" ? "d" : c === "Đ" ? "D" : c.normalize("NFD")[0]).join("").toLowerCase();
  var khoaNgan = (k) => (k || "").replace(/^(KHOA|PHÒNG) /, "");
  function phanTich(raw, homIso) {
    let t = raw.normalize("NFC").replace(/\s+/g, " ").trim(), n = f(t);
    const o = {};
    let tpText = "";
    const mm = /(thanh phan|\btp\b)\s*[:\-]?\s*/.exec(n);
    if (mm) {
      tpText = t.slice(mm.index + mm[0].length);
      t = t.slice(0, mm.index);
      n = n.slice(0, mm.index);
    }
    let idx = -1, len = 0;
    const dd = /(dia diem\s*[:\-]?\s*)/.exec(n);
    if (dd) {
      idx = dd.index;
      len = dd[0].length;
    } else {
      const re = /\btai\s+/g;
      let x;
      while (x = re.exec(n)) {
        idx = x.index;
        len = x[0].length;
      }
    }
    if (idx >= 0) {
      o.dia_diem = t.slice(idx + len).replace(/[\s.,;]+$/, "").trim();
      t = t.slice(0, idx);
      n = n.slice(0, idx);
    }
    const cut = (m2) => {
      t = t.slice(0, m2.index) + " " + t.slice(m2.index + m2[0].length);
      n = n.slice(0, m2.index) + " " + n.slice(m2.index + m2[0].length);
    };
    let m = /(\d{1,2})\s*(?:h|:|gio)\s*(\d{1,2})?\s*(?:-|–|den|toi)\s*(\d{1,2})\s*(?:h|:|gio)?\s*(\d{1,2})?/.exec(n);
    if (m && +m[1] < 24 && +m[3] < 24) {
      o.gio_bd = p2(m[1]) + ":" + p2(m[2] || 0);
      o.gio_kt = p2(m[3]) + ":" + p2(m[4] || 0);
      cut(m);
    } else {
      m = /(\d{1,2})\s*(?:h|:|gio)\s*(\d{1,2})?/.exec(n);
      if (m && +m[1] < 24) {
        o.gio_bd = p2(m[1]) + ":" + p2(m[2] || 0);
        cut(m);
      }
    }
    const hom = /* @__PURE__ */ new Date(homIso + "T00:00:00");
    m = /(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*(\d{4}|\d{2}))?/.exec(n);
    if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) {
      const y = m[3] ? +m[3] < 100 ? 2e3 + +m[3] : +m[3] : hom.getFullYear();
      o.ngay = `${y}-${p2(m[2])}-${p2(m[1])}`;
      cut(m);
    } else if (m = /\bngay mai\b/.exec(n)) {
      const d = new Date(hom);
      d.setDate(d.getDate() + 1);
      o.ngay = iso(d);
      cut(m);
    } else if (m = /\bhom nay\b/.exec(n)) {
      o.ngay = homIso;
      cut(m);
    } else if (m = /\b(?:thu\s*([2-7])|chu nhat|cn)\b/.exec(n)) {
      const w = m[1] ? +m[1] - 1 : 0;
      const d = new Date(hom);
      while (d.getDay() !== w) d.setDate(d.getDate() + 1);
      o.ngay = iso(d);
      cut(m);
    }
    t = t.replace(/\s+/g, " ").trim();
    for (let i = 0; i < 3; i++) t = t.replace(/^(lúc|vào|ngày|từ|vào lúc)\s+/i, "").replace(/\s+(lúc|vào|ngày|từ|đến|tới|vào lúc)$/i, "").replace(/^[\s,;:\-–.]+|[\s,;:\-–.]+$/g, "");
    o.noi_dung = t;
    o.tp = tpText.split(/,|;|\n|&|\bvà\b/i).map((x) => x.replace(/[\s.]+$/, "").trim()).filter(Boolean);
    return o;
  }
  var PREFIX = /^(bs|ds|ys|ktv|kt|dd|nhs|cn|ths|cki|ckii|pgd|gd|pho giam doc|giam doc|truong khoa|truong phong|bac si|duoc si|y si|dieu duong|ho sinh|thac si)\.?\s+/;
  var HINT = { bs: /bac s|\bbs\b/, "bac si": /bac s|\bbs\b/, ds: /duoc/, "duoc si": /duoc/, nhs: /nhs|ho sinh/, "ho sinh": /nhs|ho sinh/, dd: /dieu duong|\bdd\b/, "dieu duong": /dieu duong|\bdd\b/, ys: /y s[yi]|\bys\b/, "y si": /y s[yi]|\bys\b/, ktv: /ky thuat|ktv/, kt: /ky thuat|ktv/ };
  var KTV = ["ktv_xet_nghiem", "ktv_hinh_anh", "ktv_khac"];
  var HINT_NGHE = {
    bs: ["bac_si"],
    "bac si": ["bac_si"],
    ds: ["duoc_si"],
    "duoc si": ["duoc_si"],
    nhs: ["ho_sinh"],
    "ho sinh": ["ho_sinh"],
    dd: ["dieu_duong"],
    "dieu duong": ["dieu_duong"],
    ys: ["y_si"],
    "y si": ["y_si"],
    ktv: KTV,
    kt: KTV
  };
  var khopNghe = (p, h, re = HINT[h]) => p.nghe_nghiep_ma ? (HINT_NGHE[h] || []).includes(p.nghe_nghiep_ma) : !!re && re.test(f((p.chuc_vu || "") + " " + (p.chuyen_mon || "")));
  var biDanhKhoa = (ks) => (ks || []).map((k) => {
    const b = f(k.ten).replace(/^(khoa|phong) /, "");
    return { id: k.id, al: [b, f(k.ten), ...b === "ban giam doc" ? ["bgd", "ban giam doc"] : [], ...b === "kham benh" ? ["kb"] : []] };
  });
  function timNguoi(tok, PL, khoa) {
    let nt = f(tok).replace(/\./g, " ").replace(/\s+/g, " ").trim();
    const hints = [];
    for (; ; ) {
      const m = PREFIX.exec(nt);
      if (!m) break;
      hints.push(m[1]);
      nt = nt.slice(m[0].length);
    }
    if (nt === "toan vien" || nt === "toan benh vien") return { khoa: khoa.map((k) => k.id) };
    const kk = khoa.find((k) => k.al.includes(nt));
    if (kk) return { khoa: [kk.id] };
    let c = PL.filter((p) => {
      const full = f(p.ho_ten);
      return full === nt || (" " + full + " ").includes(" " + nt + " ") || f(p.ten_goi || "") === nt;
    });
    const ex = c.filter((p) => f(p.ho_ten) === nt || f(p.ten_goi || "") === nt);
    if (ex.length) c = ex;
    for (const h of hints) {
      const re = HINT[h];
      if (!re) continue;
      const c2 = c.filter((p) => khopNghe(p, h, re));
      if (c2.length) c = c2;
    }
    return { ids: c.map((p) => p.id) };
  }
  function apDanNhanh(txt, e, sel, kh, PL, khoa, homIso) {
    const r = phanTich(txt, homIso), e2 = { ...e }, sel2 = new Set(sel), kh2 = new Set(kh), amb = [], thieu = [];
    for (const k of ["ngay", "gio_bd", "gio_kt", "dia_diem", "noi_dung"]) if (r[k]) e2[k] = r[k];
    let ok = 0;
    for (const tok of r.tp) {
      const x = timNguoi(tok, PL, khoa);
      if (x.khoa) {
        x.khoa.forEach((i) => kh2.add(i));
        ok++;
      } else if (x.ids.length === 1) {
        sel2.add(x.ids[0]);
        ok++;
      } else if (x.ids.length > 1) amb.push({ tok, ids: x.ids });
      else thieu.push(tok);
    }
    const ghi = `Đã tách: ${r.ngay ? "ngày " + r.ngay.split("-").reverse().join("/") : "chưa thấy ngày"}${r.gio_bd ? ", " + r.gio_bd + (r.gio_kt ? "–" + r.gio_kt : "") : ", chưa thấy giờ"}; thành phần: ${ok} khớp${amb.length ? ", " + amb.length + " cần chọn" : ""}${thieu.length ? ", " + thieu.length + " không thấy" : ""}. Kiểm tra lại các ô bên dưới.`;
    return { e: e2, sel: sel2, kh: kh2, amb, thieu, ghi };
  }
  function khungThang(y, m) {
    const tu = monday(iso(new Date(y, m, 1))), den = add(monday(iso(new Date(y, m + 1, 0))), 6);
    return { tu, den };
  }
  var demTheoNgay = (ev) => {
    const co = {};
    (ev || []).forEach((e) => {
      if (!e.huy) co[e.ngay] = (co[e.ngay] || 0) + 1;
    });
    return co;
  };
  var tuanCua = (ngay) => Array.from({ length: 7 }, (_, i) => add(monday(ngay), i));
  var duocSuaXoa = (e, t) => e.nguoi_tao === t.id || !!t.laQT;
  var TEN = {};
  var tenNguoi = (id) => (TEN[id] || {}).ho_ten || "?";
  var timTrongDanhBa = (q, boQua) => {
    q = q.trim().toLowerCase();
    return q ? Object.values(TEN).filter((p) => p.ho_ten.toLowerCase().includes(q) && !boQua.has(p.id)).slice(0, 8) : [];
  };
  async function moThang(y, m) {
    if (!Object.keys(TEN).length) {
      const c = danhBaTrenMay() || await danhBaMayChu();
      TEN = {};
      c.forEach((p) => {
        TEN[p.id] = p;
      });
    }
    const { tu, den } = khungThang(y, m), t = toi(), d = await lichTrongKhoang(tu, den);
    const ev = d.ev || [];
    const emap = Object.fromEntries(ev.map((e) => [e.id, { ...e, tp: d.tp[e.id] || [], khoa: d.tk[e.id] || [] }]));
    return { tu, den, ev, tp: d.tp, emap, quyen: d.quyen || coQuyen("quan_tri", t), toiId: t.id, laQT: coQuyen("quan_tri", t), co: demTheoNgay(ev) };
  }
  var FORM = null;
  var FORM_LUC = 0;
  async function moForm() {
    if (!FORM || Date.now() - FORM_LUC > 6e5) {
      FORM = await duLieuForm();
      FORM_LUC = Date.now();
    }
    return { ks: FORM.khoa || [], PL: FORM.nguoi || [], LD: FORM.lanh_dao || [], khoa: biDanhKhoa(FORM.khoa) };
  }
  var lanhDaoKhoa = (LD, khoaId) => (LD || []).filter((x) => x.khoa_id === khoaId).map((x) => x.ho_ten).join(", ");
  var datKhoa = (kh, id, co) => {
    const s = new Set(kh);
    if (co) s.add(id);
    else s.delete(id);
    return s;
  };
  function nguoiNhanKhoa(LD, ks, kh) {
    const ten = (ks || []).filter((k) => kh.has(k.id)).map((k) => lanhDaoKhoa(LD, k.id)).filter(Boolean).join(", ");
    return kh.size ? "Nhận thông báo: " + (ten || "khoa/phòng đã chọn chưa có lãnh đạo nhận thông báo") : "Chưa chọn khoa/phòng";
  }
  function kiemLich(v) {
    const g = gioParse(v.gio);
    if (!v.ngay) return "Chọn ngày";
    if (!String(v.noi_dung || "").trim()) return "Nhập nội dung";
    if (g.bd && g.kt && g.kt <= g.bd) return "Giờ kết thúc phải sau giờ bắt đầu";
    return null;
  }
  var ngayDaQua = (ngay, hom) => !!ngay && ngay < hom;
  function luu(v, idSua, sel, kh, huy) {
    const g = gioParse(v.gio), loi = huy ? null : kiemLich(v);
    if (loi) throw new Error(loi);
    return luuLich({ p_id: idSua || null, p_ngay: v.ngay, p_gio_bd: g.bd, p_gio_kt: g.kt, p_noi_dung: v.noi_dung, p_dia_diem: v.dia_diem, p_nguoi: [...sel], p_khoa: [...kh], p_rieng: false, p_toan_vien: !!v.toan_vien, p_huy: !!huy });
  }
  async function xoa(id) {
    const n = await xoaLich(id);
    if (!n) throw new Error("Không xóa được: chỉ người tạo được xóa");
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
  var moMan = (f2) => {
    const a = B();
    return a && a.moMan ? a.moMan(f2) : f2();
  };
  var quayLai = () => {
    const a = B();
    return a && a.quayLai ? a.quayLai() : null;
  };

  // src/lich_ct/giao_dien.js
  var view = { y: 0, m: 0 };
  var chon = homNay();
  var S = null;
  var datChon = (d) => {
    chon = d;
    const n = pd(d);
    view = { y: n.getFullYear(), m: n.getMonth() };
  };
  async function ve() {
    datChon(chon);
    khung().innerHTML = "Đang tải…";
    try {
      await dung();
    } catch (e) {
      khung().innerHTML = baoLoi(e);
    }
  }
  async function dung() {
    const s = S = await moThang(view.y, view.m), hom = homNay();
    let grid = "";
    for (const d of luoi(s.tu, s.den)) {
      const x = pd(d), ngoai = x.getMonth() !== view.m, t = monday(chon) === monday(d);
      grid += `<button data-d="${d}" style="padding:8px 0;border-radius:8px;background:${d === chon ? "var(--pri)" : t ? "var(--line)" : "transparent"};color:${d === chon ? "#fff" : ngoai ? "var(--mut)" : "var(--tx)"};${d === hom ? "font-weight:800;outline:1px solid var(--pri)" : "font-weight:500"}">${x.getDate()}<div style="height:6px;font-size:8px;line-height:6px">${s.co[d] ? "●".repeat(Math.min(s.co[d], 3)) : ""}</div></button>`;
    }
    const tuan = tuanCua(chon);
    const the = (e) => {
      const ps = s.tp[e.id] || [], toiCo = ps.includes(s.toiId);
      return `<div class="card" data-ex="${e.id}" style="cursor:pointer;${toiCo ? "border-color:var(--pri);border-width:2px;" : ""}${e.huy ? "opacity:.55;" : ""}">
    <div style="${e.huy ? "text-decoration:line-through" : ""}"><b>${gioTxt(e)}</b> · ${esc(ngan(e.noi_dung, 60))} ${e.huy ? '<span class="tag red">Đã hủy</span>' : toiCo ? '<span class="tag grn">Có tham dự</span>' : ""}${e.toan_vien ? '<span class="tag">Toàn viện</span>' : ""}</div>
    <div class="ct" id="ct-${e.id}" style="display:none;margin-top:8px;border-top:1px solid var(--line);padding-top:8px">
      <div style="white-space:pre-wrap">${esc(e.noi_dung)}</div>${e.dia_diem ? `<div class="mut" style="white-space:pre-wrap"><i class="ic" data-i="vi-tri"></i> ${esc(e.dia_diem)}</div>` : ""}
      <div class="mut"><i class="ic" data-i="nguoi"></i> ${ps.length ? ps.map((i) => esc(tenNguoi(i))).join(", ") : "Chưa có thành phần"}</div>
      ${duocSuaXoa(e, { id: s.toiId, laQT: s.laQT }) ? `<div class="row" style="margin-top:6px">${!e.huy ? `<button class="sec" data-sua="${e.id}"><i class="ic" data-i="soan"></i> Sửa</button>` : ""}<button class="sec dng" data-xoa="${e.id}" style="margin-left:6px"><i class="ic" data-i="xoa"></i> Xóa</button></div>` : ""}</div></div>`;
    };
    khung().innerHTML = `<div class="ctwrap"><div class="ctl"><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><button class="sec" id="pv">‹</button><b>Tháng ${view.m + 1}/${view.y}</b><button class="sec" id="nx">›</button></div>
   <div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:2px"><div class="mut">T2</div><div class="mut">T3</div><div class="mut">T4</div><div class="mut">T5</div><div class="mut">T6</div><div class="mut">T7</div><div class="mut">CN</div>${grid}</div></div><div id="ctdet" class="card ctdet"></div></div>
   <div class="ctr"><div class="row" style="justify-content:space-between;margin:4px 0 8px"><b>Tuần ${dm(tuan[0])} – ${dm(tuan[6])}</b>${s.quyen ? '<button id="them"><i class="ic" data-i="them"></i> Thêm lịch</button>' : ""}</div>
   ${tuan.map((d) => {
      const l = s.ev.filter((e) => e.ngay === d);
      return `<div class="dayh${d === hom ? " hom" : ""}${d === chon ? " chon" : ""}">${TH_NGAN[pd(d).getDay()]} ${dm(d)}${d === hom ? " · Hôm nay" : ""}</div>${l.map(the).join("") || '<div class="mut" style="margin-bottom:6px">Chưa có lịch</div>'}`;
    }).join("")}</div></div>`;
    $$("[data-d]").forEach((b) => b.onclick = () => {
      datChon(b.dataset.d);
      veLai();
    });
    $("#pv").onclick = () => {
      view.m--;
      if (view.m < 0) {
        view.m = 11;
        view.y--;
      }
      chon = iso(new Date(view.y, view.m, 1));
      veLai();
    };
    $("#nx").onclick = () => {
      view.m++;
      if (view.m > 11) {
        view.m = 0;
        view.y++;
      }
      chon = iso(new Date(view.y, view.m, 1));
      veLai();
    };
    if ($("#them")) $("#them").onclick = () => moMan(() => form(null));
    const wide = () => window.matchMedia("(min-width:900px)").matches;
    const bindAct = (root) => {
      root.querySelectorAll("[data-xoa]").forEach((b) => b.onclick = () => xoa2(b.dataset.xoa));
      root.querySelectorAll("[data-sua]").forEach((b) => b.onclick = () => moMan(() => form(s.emap[b.dataset.sua])));
    };
    const showDet = (id) => {
      const e = s.emap[id];
      if (!e) return;
      const x = document.getElementById("ct-" + id);
      $$("[data-ex]").forEach((d) => d.classList.toggle("sel", d.dataset.ex === id));
      $("#ctdet").innerHTML = `<div class="mut" style="font-weight:700;letter-spacing:.3px">CHI TIẾT LỊCH</div><div style="margin:6px 0"><b><i class="ic" data-i="lich"></i> ${pd(e.ngay).getDate()}/${pd(e.ngay).getMonth() + 1} · ${gioTxt(e)}</b></div>${x.innerHTML}`;
      $("#ctdet").style.display = "block";
      bindAct($("#ctdet"));
    };
    $$("[data-ex]").forEach((d) => d.onclick = (ev) => {
      if (ev.target.closest("button")) return;
      if (wide()) {
        showDet(d.dataset.ex);
        return;
      }
      const x = document.getElementById("ct-" + d.dataset.ex);
      x.style.display = x.style.display === "none" ? "block" : "none";
    });
    if (wide()) {
      const f1 = document.querySelector("[data-ex]");
      if (f1) showDet(f1.dataset.ex);
      else $("#ctdet").style.display = "none";
    }
    bindAct(document);
  }
  var veLai = () => dung().catch((e) => {
    khung().innerHTML = baoLoi(e);
  });
  function luoi(tu, den) {
    const r = [];
    for (let d = tu; d <= den; ) {
      r.push(d);
      const x = pd(d);
      x.setDate(x.getDate() + 1);
      d = iso(x);
    }
    return r;
  }
  async function xoa2(id) {
    if (!confirm("Xóa vĩnh viễn lịch này?")) return;
    try {
      await xoa(id);
    } catch (e) {
      return toast(e.message.startsWith("Không xóa") ? e.message : "Lỗi: " + e.message);
    }
    toast("Đã xóa");
    ve();
  }
  async function form(e) {
    khung().innerHTML = "Đang tải…";
    let F;
    try {
      F = await moForm();
    } catch (er) {
      khung().innerHTML = baoLoi(er);
      return;
    }
    const { ks, PL, LD, khoa } = F;
    let amb = [], thieu = [], ghi = "";
    const sua = !!e;
    let sel = new Set(e ? e.tp : []), kh = new Set(e && e.khoa ? e.khoa : []);
    const ui = () => {
      khung().innerHTML = `<button class="sec" id="lui">← Quay lại</button><div class="card" style="margin-top:10px">
    ${sua ? "" : `<label>Nhập nhanh (tự tách ngày, giờ, địa điểm, thành phần)</label><textarea id="dan" placeholder="Ví dụ: Họp giao ban 8h-9h ngày 12/11 tại phòng họp. Thành phần: BS Quốc, DS Thành, KHTH"></textarea><button class="sec" id="pt" style="margin-top:6px"><i class="ic" data-i="ai"></i> Phân tích</button>${ghi ? `<div class="mut" style="margin-top:6px">${esc(ghi)}</div>` : ""}
    ${amb.map((a, i) => `<div class="card" style="margin:8px 0"><div class="mut">Có nhiều người tên "${esc(a.tok)}", chọn đúng người:</div>${a.ids.map((id) => {
        const p = PL.find((x) => x.id === id);
        return `<button class="sec" data-pick="${i}|${id}" style="margin:4px 4px 0 0">${esc(p.ho_ten)} · ${esc(khoaNgan(p.khoa))}${p.nam_sinh ? " · " + p.nam_sinh : ""}</button>`;
      }).join("")}</div>`).join("")}
    ${thieu.length ? `<div class="banner">Không tìm thấy: ${thieu.map(esc).join(", ")}. Chọn thêm ở mục Thành phần tham dự.</div>` : ""}`}
    <label>Ngày</label><input id="ng" type="date" value="${e ? e.ngay : chon}">
    <label>Giờ</label><input id="gio" placeholder="8h-9h" value="${e && (e.gio_bd || e.gio_kt) ? gioTxt(e).replace("đến ", "-") : ""}">
    <label>Nội dung</label><textarea id="nd2">${e ? esc(e.noi_dung || "") : ""}</textarea><label>Địa điểm</label><input id="dd" value="${e ? esc(e.dia_diem || "") : ""}">
    <label>Thành phần tham dự</label>
    <label class="o-tick o-tv"><input id="rt" type="checkbox" ${e && e.toan_vien ? "checked" : ""}> Toàn viện</label>
    <div class="mut" id="rtgc"${e && e.toan_vien ? "" : " hidden"}>Mọi tài khoản xem được lịch này.</div>
    <div id="kwrap"${e && e.toan_vien ? " hidden" : ""}><div class="mut" style="margin-top:8px">Khoa/phòng (thông báo đến lãnh đạo khoa/phòng theo chức danh):</div>
    <div class="ds-tick">${ks.map((k) => `<label class="o-tick"><input type="checkbox" data-k="${k.id}" ${kh.has(k.id) ? "checked" : ""}> ${esc(k.ten)}</label>`).join("")}</div>
    <div class="mut" id="kln">${esc(nguoiNhanKhoa(LD, ks, kh))}</div></div>
    <div class="mut" style="margin-top:8px">Từng người:</div><div id="chips" style="margin:4px 0">${[...sel].map((i) => `<span class="tag" data-x="${i}" style="margin:2px;padding:4px 10px">${esc(tenNguoi(i))} ✕</span>`).join("") || '<span class="mut">Chưa chọn</span>'}</div>
    <input id="tim" placeholder="Gõ tên để thêm…"><div id="kq"></div>
    <button class="full" id="luu">${sua ? '<i class="ic" data-i="luu"></i> Lưu và nhắn người liên quan' : '<i class="ic" data-i="luu"></i> Tạo lịch và nhắn thành phần'}</button>${sua ? '<button class="full dng" id="huy"><i class="ic" data-i="loi"></i> Hủy lịch này</button>' : ""}<p class="mut" id="loi"></p></div>`;
      $("#lui").onclick = quayLai;
      if ($("#pt")) $("#pt").onclick = () => {
        const txt = $("#dan").value;
        if (!txt.trim()) return;
        keep();
        const r = apDanNhanh(txt, e, sel, kh, PL, khoa, homNay());
        e = r.e;
        sel = r.sel;
        kh = r.kh;
        amb = r.amb;
        thieu = r.thieu;
        ghi = r.ghi;
        ui();
      };
      $$("[data-pick]").forEach((b) => b.onclick = () => {
        const [i, id] = b.dataset.pick.split("|");
        keep();
        sel.add(id);
        amb.splice(+i, 1);
        ui();
      });
      $$("[data-k]").forEach((c) => c.onchange = () => {
        kh = datKhoa(kh, c.dataset.k, c.checked);
        $("#kln").textContent = nguoiNhanKhoa(LD, ks, kh);
      });
      $("#rt").onchange = () => {
        $("#kwrap").hidden = $("#rt").checked;
        $("#rtgc").hidden = !$("#rt").checked;
      };
      $$("[data-x]").forEach((c) => c.onclick = () => {
        sel.delete(c.dataset.x);
        keep();
        ui();
      });
      $("#tim").oninput = () => {
        $("#kq").innerHTML = timTrongDanhBa($("#tim").value, sel).map((p) => `<div class="card" data-a="${p.id}" style="padding:8px 12px;margin:4px 0">${esc(p.ho_ten)} <span class="mut">${esc(p.chuc_vu || "")}</span></div>`).join("");
        $$("[data-a]").forEach((c) => c.onclick = () => {
          sel.add(c.dataset.a);
          keep();
          ui();
        });
      };
      const gui = async (huy) => {
        keep();
        $("#loi").textContent = "";
        const nut = [$("#luu"), $("#huy")].filter(Boolean);
        if (nut.some((b) => b.disabled)) return;
        nut.forEach((b) => b.disabled = true);
        const ngay = $("#ng").value, v = { ngay, gio: $("#gio").value, noi_dung: $("#nd2").value, dia_diem: $("#dd").value, toan_vien: $("#rt").checked };
        const loi = huy ? null : kiemLich(v);
        if (loi) {
          nut.forEach((b) => b.disabled = false);
          $("#loi").textContent = loi;
          return;
        }
        if (!sua && !huy && ngayDaQua(ngay, homNay()) && !await hop(`Ngày ${dm(ngay)} đã qua`, ["Vẫn lưu lịch cho ngày này?"], [["Quay lại", "sec", false], ["Vẫn lưu", "", true]])) {
          nut.forEach((b) => b.disabled = false);
          return;
        }
        try {
          await luu(v, sua ? e.id : null, sel, kh, huy);
        } catch (er) {
          nut.forEach((b) => b.disabled = false);
          if ($("#loi")) $("#loi").textContent = er.message;
          else toast("Chưa lưu được: " + er.message);
          return;
        }
        chon = ngay;
        toast(huy ? "Đã hủy lịch và gửi thông báo đến thành phần" : "Đã lưu và gửi thông báo đến thành phần");
        quayLai();
      };
      $("#luu").onclick = () => gui(false);
      if ($("#huy")) $("#huy").onclick = () => {
        if (confirm("Hủy lịch và thông báo đến thành phần tham dự?")) gui(true);
      };
    };
    const keep = () => {
      const v = (id) => $(id) ? $(id).value : "", g = gioParse(v("#gio"));
      e = { ...e || { id: null, tp: [], khoa: [] }, ngay: v("#ng") || e && e.ngay || chon, gio_bd: g.bd, gio_kt: g.kt, noi_dung: v("#nd2"), dia_diem: v("#dd"), toan_vien: $("#rt") ? $("#rt").checked : !!(e && e.toan_vien) };
      e.tp = [...sel];
      e.khoa = [...kh];
    };
    ui();
  }
  window.LICHCT = { ve };
})();

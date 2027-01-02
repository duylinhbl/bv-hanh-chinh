// TỰ SINH từ src/khung/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/khung/
var BVNV = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/khung/nghiep_vu.js
  var nghiep_vu_exports = {};
  __export(nghiep_vu_exports, {
    KDB: () => KDB,
    KVC: () => KVC,
    TEP_DUOI: () => TEP_DUOI,
    TEP_MAX: () => TEP_MAX,
    TEP_MIME: () => TEP_MIME,
    THU_LAI_HONG_MS: () => THU_LAI_HONG_MS,
    THU_TU_TT: () => THU_TU_TT,
    boQua: () => boQua,
    chuKy: () => chuKy,
    chuSoVbd: () => chuSoVbd,
    coQuyen: () => coQuyen,
    dangKyPush: () => dangKyPush2,
    dangNhap: () => dangNhap2,
    dangXuat: () => dangXuat2,
    day: () => day,
    demChuaDoc: () => demChuaDoc2,
    demVanBanDen: () => demVanBanDen2,
    docDanhBaMay: () => docDanhBaMay,
    docKhoi: () => docKhoi,
    doiMatKhau: () => doiMatKhau2,
    duoiTep: () => duoiTep,
    emailTu: () => emailTu,
    ghiLoi: () => ghiLoi2,
    guiMot: () => guiMot,
    huyPush: () => huyPush2,
    ketNoi: () => ketNoi3,
    kiemMatKhau: () => kiemMatKhau,
    kiemTep: () => kiemTep,
    laLanhDao: () => laLanhDao,
    linkTep: () => linkTep2,
    linkXem: () => linkXem2,
    luuKhoi: () => luuKhoi,
    maGoc: () => maGoc,
    napDanhBa: () => napDanhBa,
    phien: () => phien2,
    qAdd: () => qAdd,
    qAll: () => qAll,
    qDel: () => qDel,
    taiKhoiDong: () => taiKhoiDong,
    thayChamCong: () => thayChamCong,
    thayQuanTri: () => thayQuanTri,
    thaySoanVB: () => thaySoanVB,
    thayVanBanDen: () => thayVanBanDen,
    thayVatTu: () => thayVatTu,
    tinhHang: () => tinhHang,
    truocTT: () => truocTT,
    xoaKhoi: () => xoaKhoi,
    xoaMuc: () => xoaMuc2
  });

  // src/chung/may_chu.js
  var _sb = null;
  var ketNoi = (cfg) => {
    _sb = globalThis.supabase.createClient(cfg.URL, cfg.KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    globalThis.BV_MAY_CHU = _sb;
    return _sb;
  };
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/khung/du_lieu.js
  var ketNoi2 = (cfg) => ketNoi(cfg);
  var phien = () => mayChu().auth.getSession();
  var dangNhap = (email, matKhau) => mayChu().auth.signInWithPassword({ email, password: matKhau });
  var dangXuat = () => mayChu().auth.signOut();
  async function doiMatKhau(matKhau) {
    const a = await mayChu().auth.updateUser({ password: matKhau });
    if (a.error) throw a.error;
    lay(await mayChu().rpc("doi_mat_khau_xong"));
  }
  var khoiDong = () => mayChu().rpc("khoi_dong");
  var hoSoTheoTaiKhoan = (authId) => mayChu().from("nguoi_dung").select("*").eq("auth_id", authId).maybeSingle();
  var dsDanhBa = async () => lay(await mayChu().from("danh_ba").select("id,ho_ten,chuc_vu").order("ho_ten")) || [];
  var demVanBanDen = async () => lay(await mayChu().rpc("van_ban_den_dem"));
  async function demChuaDoc(nguoiId) {
    const r = await mayChu().from("thong_bao_nguoi_nhan").select("*", { count: "exact", head: true }).eq("nguoi_id", nguoiId).is("da_doc_luc", null);
    if (r.error) throw r.error;
    return r.count || 0;
  }
  var ghiLoi = (p) => {
    mayChu().rpc("ghi_loi", p).then(() => {
    }, () => {
    });
  };
  async function linkTep(duongDan, ten) {
    const r = await mayChu().storage.from("anh").createSignedUrl(duongDan, 3600, { download: ten || true });
    return r.data && r.data.signedUrl || null;
  }
  async function linkXem(duongDan) {
    const r = await mayChu().storage.from("anh").createSignedUrl(duongDan, 3600);
    return r.data && r.data.signedUrl || null;
  }
  async function taiLen(duongDan, tep, mime) {
    const { error } = await mayChu().storage.from("anh").upload(duongDan, tep, { contentType: mime, upsert: true });
    if (error) throw error;
  }
  async function dsTepCua(thuMuc) {
    const { data } = await mayChu().storage.from("anh").list(thuMuc, { limit: 1e3 });
    return data || [];
  }
  async function xoaTep(ds) {
    if (ds.length) await mayChu().storage.from("anh").remove(ds);
  }
  async function ghiCapNhat(dong) {
    const { error } = await mayChu().from("cap_nhat_hien_trang").insert(dong);
    if (error && error.code !== "23505") throw error;
  }
  async function suaViec(id, o) {
    const { error } = await mayChu().from("viec").update(o).eq("id", id);
    if (error) throw error;
  }
  async function suaViecNeuTruoc(id, o, ds) {
    const { error } = await mayChu().from("viec").update(o).eq("id", id).in("trang_thai", ds);
    if (error) throw error;
  }
  async function xoaMuc(bang, id) {
    const r = await mayChu().from(bang).delete().eq("id", id).select("id");
    if (r.error) throw r.error;
    return (r.data || []).length;
  }
  async function dangKyPush(j, ua) {
    lay(await mayChu().rpc("dang_ky_push", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: ua }));
  }
  var huyPush = (endpoint) => mayChu().rpc("huy_dang_ky_push", { p_endpoint: endpoint });

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);
  var laLanhDao = (me = toi()) => coQuyen("toan_vien", me) || coQuyen("quan_ly_khoa", me);

  // src/khung/nghiep_vu.js
  var thayVatTu = (m) => !!m && ["quan_tri", "quan_ly_vat_tu", "nhap_tai_chinh", "lap_don_vat_tu"].some((q) => coQuyen(q, m));
  var thaySoanVB = (m) => !!m && coQuyen("soan_van_ban", m);
  var thayChamCong = (m) => !!m && ["cham_cong", "xac_nhan_cong", "cham_cong_toan_vien", "ngay_le_cong"].some((q) => coQuyen(q, m));
  var thayQuanTri = (m) => !!m && coQuyen("quan_tri", m);
  var thayVanBanDen = (m) => !!m && ["trinh_van_ban", "phe_van_ban", "xem_van_ban_den", "xem_lich_cong_ty"].some((q) => coQuyen(q, m));
  var ketNoi3 = ketNoi2;
  var TEP_DUOI = ["doc", "docx", "xls", "xlsx", "pdf"];
  var TEP_MAX = 25 * 1024 * 1024;
  var TEP_MIME = { doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pdf: "application/pdf" };
  var duoiTep = (n) => {
    const s = String(n || "");
    return s.includes(".") ? s.split(".").pop().toLowerCase() : "";
  };
  var kiemTep = (f) => !f ? null : !TEP_DUOI.includes(duoiTep(f.name)) ? "Chỉ nhận file Word (.doc, .docx), Excel (.xls, .xlsx) hoặc PDF" : f.size > TEP_MAX ? "File quá 25 MB" : null;
  var linkTep2 = linkTep;
  var linkXem2 = linkXem;
  var KDB = "bv_danhba_v1";
  var KVC = "bv_khoi_v1";
  var tokUid = () => {
    try {
      const k = Object.keys(localStorage).find((x) => /^sb-.+-auth-token$/.test(x));
      const t = k && JSON.parse(localStorage.getItem(k));
      return t && t.user && t.user.id || null;
    } catch (_) {
      return null;
    }
  };
  var docKhoi = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KVC) || "null"), u = tokUid();
      return c && u && c.uid === u && c.me ? c : null;
    } catch (_) {
      return null;
    }
  };
  var luuKhoi = (o) => {
    try {
      const u = tokUid();
      if (!u) return;
      const c = docKhoi() || {};
      localStorage.setItem(KVC, JSON.stringify({ ...c, ...o, uid: u }));
    } catch (_) {
    }
  };
  var xoaKhoi = () => {
    try {
      localStorage.removeItem(KVC);
      localStorage.removeItem(KDB);
    } catch (_) {
    }
  };
  var docDanhBaMay = () => {
    try {
      return JSON.parse(localStorage.getItem(KDB) || "null");
    } catch (_) {
      return null;
    }
  };
  async function napDanhBa() {
    let d;
    try {
      d = await dsDanhBa();
    } catch (_) {
      return null;
    }
    try {
      localStorage.setItem(KDB, JSON.stringify(d));
    } catch (_) {
    }
    return d;
  }
  var phien2 = phien;
  async function taiKhoiDong(authId) {
    const r = await khoiDong();
    let k = r.error ? null : r.data, loiMang = false;
    if (!k || !k.me) {
      const f = await hoSoTheoTaiKhoan(authId);
      if (f.error) loiMang = true;
      else k = f.data ? { me: f.data } : null;
    }
    return { k, loiMang };
  }
  var demChuaDoc2 = () => demChuaDoc(toi().id);
  var demVanBanDen2 = async () => +await demVanBanDen() || 0;
  var chuSoVbd = (n) => !n ? "" : n > 99 ? "99+" : String(n);
  async function dangXuat2() {
    await dangXuat();
    xoaKhoi();
  }
  var emailTu = (sdt) => String(sdt || "").replace(/\D/g, "") + "@bv.local";
  async function dangNhap2(sdt, matKhau) {
    const { error } = await dangNhap(emailTu(sdt), matKhau);
    return error ? "Sai số điện thoại hoặc mật khẩu" : "";
  }
  var kiemMatKhau = (a, b) => a.length < 8 ? "Ít nhất 8 ký tự" : a !== b ? "Hai mật khẩu chưa khớp" : "";
  async function doiMatKhau2(a) {
    try {
      await doiMatKhau(a);
      return "";
    } catch (e) {
      return e.message || String(e);
    }
  }
  var boQua = (m, ct) => /\b(zaloJSV2|isReCreate)\b/.test(m + " " + ct) || /^js: Script error\.?$/.test(m) && !/\.js:\d/.test(ct || "");
  var chuKy = (m, stack) => {
    const dong = String(stack || "").split("\n").find((x) => /(app|kh|lich|ct|viec|thongbao|tracuu|vpp|nd)(\.min)?\.js/.test(x)) || "";
    const noi = (dong.match(/(\w+(?:\.min)?\.js)[^:]*:(\d+)(?::(\d+))?/) || []).slice(1, 4).filter(Boolean).join(":");
    return (String(m).replace(/^(promise|js): /, "").slice(0, 90) + (noi ? " @" + noi : "")).slice(0, 120);
  };
  var loiCuoi = "";
  function ghiLoi2(o) {
    try {
      const m = String(o.m), ct = String(o.ct || "");
      if (boQua(m, ct)) return;
      const k = chuKy(m, ct);
      if (loiCuoi === k) return;
      loiCuoi = k;
      ghiLoi({ p_chu_ky: k, p_thong_diep: m.slice(0, 300), p_chi_tiet: ct.slice(0, 1500), p_ver: o.ver, p_man_hinh: o.man || "", p_thao_tac: o.thaoTac || "", p_ua: o.ua || "" });
    } catch (_) {
    }
  }
  var moIdb = () => new Promise((res, rej) => {
    let r;
    try {
      r = indexedDB.open("bv", 1);
    } catch (e) {
      return rej(e);
    }
    const tre = setTimeout(() => rej(new Error("IndexedDB không phản hồi")), 3e3);
    r.onupgradeneeded = () => r.result.createObjectStore("q", { keyPath: "ma_khach" });
    r.onsuccess = () => {
      clearTimeout(tre);
      const db = r.result;
      db.onclose = () => {
        idb = moIdbAnToan();
      };
      res(db);
    };
    r.onerror = () => {
      clearTimeout(tre);
      rej(r.error);
    };
  });
  var moIdbAnToan = () => {
    const p = moIdb();
    p.catch(() => {
    });
    return p;
  };
  var idb = null;
  var qMem = /* @__PURE__ */ new Map();
  var idbHong = false;
  var qopMem = (m, f) => {
    const s = { put: (o) => (qMem.set(o.ma_khach, o), {}), getAll: () => ({ result: [...qMem.values()] }), delete: (k) => (qMem.delete(k), {}) };
    const r = f(s);
    return r && r.result;
  };
  var qop1 = async (m, f) => {
    if (idbHong) return qopMem(m, f);
    if (!idb) idb = moIdbAnToan();
    const db = await idb;
    return new Promise((res, rej) => {
      const t = db.transaction("q", m), s = t.objectStore("q"), r = f(s);
      t.oncomplete = () => res(r.result);
      t.onerror = () => rej(t.error);
    });
  };
  var qop = async (m, f) => {
    try {
      return await qop1(m, f);
    } catch (e) {
      idb = moIdbAnToan();
      try {
        return await qop1(m, f);
      } catch (e2) {
        idbHong = true;
        console.warn("IndexedDB hỏng, dùng hàng đợi tạm", e2);
        return qopMem(m, f);
      }
    }
  };
  var qAdd = (o) => qop("readwrite", (s) => s.put(o));
  var qAll = () => qop("readonly", (s) => s.getAll());
  var qDel = (k) => qop("readwrite", (s) => s.delete(k));
  var THU_TU_TT = ["moi", "dang_lam", "cho_xac_nhan", "da_dong"];
  var truocTT = (t) => {
    const i = THU_TU_TT.indexOf(t);
    return i > 0 ? THU_TU_TT.slice(0, i) : [];
  };
  var maGoc = (o) => String(o.ma_khach).replace(/^hong-/, "");
  async function guiMot(o, chiTien = false) {
    let anh = null, tep = null;
    if (o.anh) {
      anh = `${o.viec_id}/${o.ma_khach}.jpg`;
      await taiLen(anh, o.anh, "image/jpeg");
    }
    if (o.tep) {
      const d = duoiTep(o.tep_ten);
      tep = `${o.viec_id}/${o.ma_khach}-f.${d}`;
      await taiLen(tep, o.tep, TEP_MIME[d]);
    }
    await ghiCapNhat({ viec_id: o.viec_id, nguoi_id: toi().id, trang_thai: o.trang_thai, buoc: Number.isInteger(o.buoc) ? o.buoc : null, ghi_chu: o.ghi_chu, anh_path: anh, file_path: tep, file_ten: o.tep ? o.tep_ten : null, vi_do: o.vi_do, kinh_do: o.kinh_do, vi_tri_loi: o.vi_tri_loi || null, do_chinh_xac: o.do_chinh_xac || null, gio_bam: o.gio_bam, ma_khach: o.ma_khach });
    if (!o.trang_thai) return;
    const sua = { trang_thai: o.trang_thai, ...o.trang_thai === "da_dong" ? { dong_luc: (/* @__PURE__ */ new Date()).toISOString() } : {} };
    if (!chiTien) return suaViec(o.viec_id, sua);
    const ds = truocTT(o.trang_thai);
    if (ds.length) await suaViecNeuTruoc(o.viec_id, sua, ds);
  }
  var THU_LAI_HONG_MS = 5 * 60 * 1e3;
  var dangDay = false;
  async function day(tuy = {}) {
    if (dangDay || !toi().id || !navigator.onLine) return null;
    dangDay = true;
    let loi = "";
    try {
      const ds = (await qAll()).sort((x, y) => String(x.gio_bam || "").localeCompare(String(y.gio_bam || "")));
      for (const o of ds) {
        if (o.hong && !(tuy && tuy.caHong) && Date.now() - (o.thu_luc || 0) < THU_LAI_HONG_MS) continue;
        try {
          await guiMot(o.hong ? { ...o, ma_khach: maGoc(o) } : o, !!o.hong);
          await qDel(o.ma_khach);
        } catch (e) {
          const m = String(e && e.message || e);
          console.warn(m);
          loi = m;
          if (o.hong) await qAdd({ ...o, loi: m, thu_luc: Date.now() });
          else {
            const n = (o.so_loi || 0) + 1;
            await qAdd(n >= 3 ? { ...o, so_loi: n, hong: true, loi: m, thu_luc: Date.now() } : { ...o, so_loi: n });
          }
          if (!navigator.onLine) break;
        }
      }
    } finally {
      dangDay = false;
    }
    return loi;
  }
  async function tinhHang() {
    const ds = await qAll();
    return { ds, cho: ds.filter((o) => !o.hong), hong: ds.filter((o) => o.hong) };
  }
  async function xoaMuc2(bang, id) {
    let n;
    try {
      n = await xoaMuc(bang, id);
    } catch (e) {
      return "Lỗi: " + e.message;
    }
    if (!n) return "Không xóa được: chỉ người tạo được xóa";
    if (bang === "viec") try {
      await xoaTep((await dsTepCua(String(id))).map((f) => id + "/" + f.name));
    } catch (_) {
    }
    return "";
  }
  var dangKyPush2 = (j, ua) => dangKyPush(j, ua);
  var huyPush2 = huyPush;
  return __toCommonJS(nghiep_vu_exports);
})();
// 2.2.0: vi tương tác (lớp giao diện, dùng chung cho mọi màn). Không gọi máy chủ, không đụng dữ liệu.
// Ghép vào app.js TRƯỚC src/khung/giao_dien.js (tools/thu_gon.sh). Chỉ chuyển động transform/opacity để giữ 60fps;
// người bật "giảm chuyển động" thì số hiện ngay, thanh tab nhảy thẳng tới chỗ mới.
// - Thanh trượt dưới tab: nav dưới (hoặc nav dọc trên máy tính), Của tôi/Tôi giao, tab bảng Excel, tháng ở Kế hoạch.
// - Số KPI chạy từ số cũ (lần đầu từ 0) tới số mới khi mở màn; số không đổi thì không chạy lại.
// Phần tính toán (soKpi, vietSo, diem, viTri) là hàm thuần; không có document (node) thì chỉ trả các hàm này để kiểm thử (tests/hieu_ung.test.js).
const HIEU_UNG=(()=>{
  const THOI_GIAN_SO=650;                      // ms chạy số
  const NHOM_TAB=[                             // [bộ chọn khung tab, kiểu thanh]
    ['nav','nav'],['.chon2','nen'],['.vwtabs','duoi'],['.nh-t','duoi']];
  const MOC=100;                               // thanh ngang/dọc rộng MOC px, co giãn bằng scale (không đổi width khi chạy)

  // ---- hàm thuần ----
  // Đọc số trong ô KPI: "12", "1.234.567" (kiểu Việt Nam). Có chữ/đơn vị khác thì không chạy (trả null).
  const soKpi=t=>{const s=String(t||'').trim();if(!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(s))return null;
    return {so:+s.replace(/[.,]/g,''),nhom:/[.,]/.test(s)}};
  const vietSo=(n,nhom)=>nhom?Math.round(n).toLocaleString('vi-VN'):String(Math.round(n));
  const diem=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);   // nhanh đầu, chậm cuối
  // Vị trí thanh theo kiểu: o = {x,y,w,h} của tab đang chọn trong khung.
  const viTri=(kieu,o)=>{
    if(kieu==='nen')return {transform:`translate(${o.x}px,${o.y}px)`,width:o.w+'px',height:o.h+'px'};
    if(kieu==='doc')return {transform:`translate(0,${o.y}px) scaleY(${o.h/MOC})`};
    if(kieu==='tren')return {transform:`translate(${o.x}px,0) scaleX(${o.w/MOC})`};
    return {transform:`translate(${o.x}px,${o.y+o.h-3}px) scaleX(${o.w/MOC})`};   // duoi
  };
  if(typeof document==='undefined')return {soKpi,vietSo,diem,viTri,NHOM_TAB};

  // ---- trên trình duyệt ----
  const itChuyen=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SO_CU=new Map();                       // nhãn KPI -> số đã hiện lần trước
  const CHO_CU=new Map();                      // bộ chọn tab -> vị trí thanh lần trước (khung vẽ lại vẫn trượt tiếp từ đó)

  function chaySo(b){
    b.dataset.hu='1';
    const goc=soKpi(b.textContent),nut=b.firstChild;
    if(!goc||!nut||nut.nodeType!==3)return;
    const nhan=(b.nextElementSibling||b.previousElementSibling||{}).textContent||'';   // nhãn ô số
    const tu=SO_CU.has(nhan)?SO_CU.get(nhan):0;SO_CU.set(nhan,goc.so);
    if(tu===goc.so||itChuyen())return;
    const bd=performance.now();
    // Đổi nodeValue của nút chữ (không thay nút) để bộ theo dõi DOM không bị gọi mỗi khung hình.
    const buoc=t=>{if(!b.isConnected)return;const k=diem((t-bd)/THOI_GIAN_SO);
      const v=vietSo(tu+(goc.so-tu)*k,goc.nhom);if(nut.nodeValue!==v)nut.nodeValue=v;if(k<1)requestAnimationFrame(buoc)};   // số không đổi thì không ghi
    nut.nodeValue=vietSo(tu,goc.nhom);requestAnimationFrame(buoc);
  }

  function datThanh(khung,boChon,kieu0){
    const on=khung.querySelector(':scope > .on');
    let tt=khung.querySelector(':scope > .tt');
    const kieu=kieu0==='nav'?(getComputedStyle(khung).flexDirection==='column'?'doc':'tren'):kieu0;
    if(!on||!khung.offsetWidth){if(tt)tt.style.opacity='0';return}
    const o={x:on.offsetLeft,y:on.offsetTop,w:on.offsetWidth,h:on.offsetHeight};
    const an=khung.matches('nav')&&on.dataset.t==='moi';   // nút Giao việc tròn nổi: không gạch dưới
    const moi=!tt;
    if(moi){tt=document.createElement('span');tt.className='tt tt-'+kieu;tt.setAttribute('aria-hidden','true');
      khung.appendChild(tt);khung.classList.add('co-tt')}
    else if(!tt.classList.contains('tt-'+kieu)){tt.className='tt tt-'+kieu;tt.removeAttribute('style')}
    const dich=viTri(kieu,o),cu=CHO_CU.get(boChon);
    if(moi&&cu&&cu.kieu===kieu&&!itChuyen()){
      // Khung vừa vẽ lại (vd. đổi Của tôi -> Tôi giao): đặt thanh ở chỗ cũ, rồi mới trượt sang.
      tt.style.transition='none';Object.assign(tt.style,cu.dich);tt.getBoundingClientRect();tt.style.transition='';
    }else if(moi){tt.style.transition='none';Object.assign(tt.style,dich);tt.getBoundingClientRect();tt.style.transition=''}
    Object.assign(tt.style,dich);tt.style.opacity=an?'0':'1';
    CHO_CU.set(boChon,{kieu,dich});
  }

  let hen=0;
  const quet=()=>{hen=0;
    document.querySelectorAll('.kpi b:not([data-hu])').forEach(chaySo);
    for(const [bc,kieu] of NHOM_TAB)document.querySelectorAll(bc).forEach(k=>datThanh(k,bc,kieu));
  };
  const henQuet=()=>{if(!hen)hen=requestAnimationFrame(quet)};
  const batDau=()=>{
    new MutationObserver(henQuet).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    addEventListener('resize',()=>{document.querySelectorAll('.tt').forEach(t=>t.style.transition='none');henQuet();
      requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('.tt').forEach(t=>t.style.transition='')))},{passive:true});
    // Safari trên iPhone chỉ bật :active (nút lún khi bấm) khi trang có nghe touchstart.
    document.addEventListener('touchstart',()=>{},{passive:true});
    henQuet();
  };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',batDau,{once:true}):batDau();
  return {soKpi,vietSo,diem,viTri,quet};
})();
(()=>{
const $=s=>document.querySelector(s), app=$('#app');
const BAN='1.1.0';window.APPV=BAN;   // index.html so khớp số này để biết máy có đang chạy mã cũ không (v211)
// v221: khung app tách 3 lớp. Tệp này là GIAO DIỆN khung; luật + máy chủ ở src/khung/nghiep_vu.js → du_lieu.js,
// đóng gói thành biến BVNV ngay trước tệp này trong app.js (tools/thu_gon.sh). Ở đây không có kết nối máy chủ.
const NV=BVNV;NV.ketNoi(BV);
let me=null, tab='toi', DB={};
const TRA_CUU=true;    // bật/tắt menu Tra cứu (xem ghi chú ở hàm dựng thanh điều hướng)
const ten=id=>(DB[id]&&DB[id].ho_ten)||'(không rõ)';
// Danh bạ (id, họ tên, chức vụ) đổi rất ít: mở app thì dùng ngay bản đã lưu trên máy, làm mới ngầm (v210).
const datDB=d=>{DB={};(d||[]).forEach(u=>DB[u.id]=u)};
async function napDanhBa(){const d=await NV.napDanhBa();if(d)datDB(d);return d||[]}
function danhBaNhanh(){const c=NV.docDanhBaMay();
  if(c&&c.length){datDB(c);napDanhBa();return Promise.resolve(c)}return napDanhBa()}
// v211: lần mở trước lưu hồ sơ + việc của tôi + số tin trên máy; mở app vẽ ngay từ đó (không chờ mạng)
// rồi hỏi máy chủ MỘT lượt (hàm khoi_dong) và vẽ lại nếu có gì khác. Chỉ dùng khi đúng người đang đăng nhập;
// đăng xuất thì xoá (máy dùng chung ở khoa).
const {docKhoi,luuKhoi,xoaKhoi}=NV;
let SAN=null;   // dữ liệu có sẵn cho lần vẽ màn Việc kế tiếp {viec,ph,dem}; dùng một lần rồi bỏ
let VD_THE=null; // 2.19.0: thẻ Văn bản đến mở sẵn khi đi từ thông báo (?t=vd&the=moi); dùng một lần rồi bỏ
const TT={moi:'Mới',dang_lam:'Đang thực hiện',cho_xac_nhan:'Chờ xác nhận',da_dong:'Hoàn thành',huy:'Đã hủy'};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=d=>d?new Date(d).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
const uid=()=>crypto.randomUUID();
const {TEP_MIME,duoiTep,kiemTep}=NV;
const bieuTuongTep=n=>/^xls/.test(duoiTep(n))?'':duoiTep(n)==='pdf'?'':/^(jpe?g|png|webp)$/.test(duoiTep(n))?'':'';
const linkTep=NV.linkTep;
window.BVAPP={xoaMuc,$,esc,fmt,toast,hop,moMan,chiTiet,ban,veTab(t){doiTab(t)},get me(){return me}};
function toast(m){const t=$('#toast');t.textContent=m;t.className='on';setTimeout(()=>t.className='',2600)}

/* Hộp thoại chặn giữa màn hình. Dùng cho cảnh báo mà người dùng BẮT BUỘC phải thấy —
   anh Linh 08/12: "cảnh báo các cặp đôi ko trực với nhau thì hiện popup ra luôn chứ
   ko ghi 1 dòng chữ đỏ, chả ai xem cả". Trả về giá trị của nút được bấm.
   nut = [[nhãn, lớp css, giá trị], …] */
function hop(tieu,dong,nut){
  return new Promise(res=>{
    const cu=$('#hopnen');if(cu)cu.remove();
    const truoc=document.activeElement;
    const d=document.createElement('div');
    d.id='hopnen';d.className='hopnen';
    d.innerHTML=`<div class="hop" role="alertdialog" aria-modal="true" aria-labelledby="hopt">
      <h3 id="hopt">${esc(tieu)}</h3>
      <ul class="hopds">${(dong||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <div class="row hopnut">${(nut||[['OK','',true]]).map((n,i)=>
        `<button class="${n[1]||''}" data-nut="${i}">${esc(n[0])}</button>`).join('')}</div></div>`;
    document.body.appendChild(d);
    const xong=v=>{document.removeEventListener('keydown',ph,true);d.remove();
      if(truoc&&truoc.focus)try{truoc.focus()}catch(_){}res(v)};
    const ph=e=>{if(e.key==='Escape'){e.preventDefault();xong(null)}};
    document.addEventListener('keydown',ph,true);
    d.querySelectorAll('[data-nut]').forEach(b=>b.onclick=()=>xong((nut||[['OK','',true]])[+b.dataset.nut][2]));
    d.onclick=e=>{if(e.target===d)xong(null)};
    d._dong=()=>xong(null);   // v224: phím Back đóng hộp thoại như bấm ra ngoài
    const f=d.querySelector('button');if(f)f.focus();
  });
}
const tag=s=>`<span class="tag ${s==='da_dong'?'grn':s==='cho_xac_nhan'?'amb':''}">${TT[s]||s}</span>`;

// ---- hàng đợi gửi cập nhật khi mất mạng: luật + IndexedDB ở src/khung/nghiep_vu.js ----
const {qAdd,qAll,qDel}=NV;
async function day(t){const loi=await NV.day(t&&t.caHong?t:{});if(loi!==null)await demHang(loi)}
// Đếm việc còn trong hàng đợi. Mục gửi hỏng được tự gửi lại; bấm vào thì gửi lại ngay, chỉ hỏi bỏ khi vẫn không gửi được.
async function demHang(loi){
  const {ds,cho,hong}=await NV.tinhHang(),b=$('#hang');
  if(!b)return;
  b.textContent=hong.length?`${hong.length} cập nhật gửi hỏng`:cho.length?`${cho.length} cập nhật chờ gửi`:'';
  b.style.cursor=ds.length?'pointer':'';
  b.onclick=!ds.length?null:async()=>{
    toast('Đang thử gửi lại…');await day({caHong:true});
    const con=(await NV.tinhHang()).hong;
    if(!con.length){toast(hong.length?'Đã gửi xong':'Đã thử gửi lại');return}
    if(!confirm(con.length+' cập nhật vẫn chưa gửi được:\n\n'+con.map(o=>'• '+(o.ghi_chu||'(không ghi chú)')+'\n  Lỗi: '+(o.loi||'')).join('\n')+'\n\nBỏ các mục này đi?'))return;
    for(const o of con)await qDel(o.ma_khach);
    toast('Đã bỏ');await demHang('')};
  if(loi&&hong.length)toast('Có cập nhật không gửi được: '+loi.slice(0,90));
}
addEventListener('online',day);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)day()});

// ---- đăng nhập ----
function manHinhDangNhap(){
  app.innerHTML=`<div class="login"><img class="lg" src="logo.png" alt="" width="36" height="36"><h1>Bệnh viện đa khoa Cao su Dầu Tiếng</h1><div class="mut">Quản lý hành chính</div>
  <p class="gioi-thieu">Giao và theo dõi việc, lịch công tác, lịch trực, thông báo và vật tư của bệnh viện. Đăng nhập bằng số điện thoại.</p>
  <label for="sdt">Số điện thoại</label><input id="sdt" name="sdt" inputmode="tel" autocomplete="username" spellcheck="false" enterkeyhint="next" placeholder="vd: 0909…">
  <label for="mk">Mật khẩu</label><input id="mk" name="mk" type="password" autocomplete="current-password" enterkeyhint="go">
  <button class="full" id="vao"><i class="ic" data-i="khoa"></i> Đăng nhập</button><p class="mut" id="loi" role="alert"></p><p class="mut quen">Quên mật khẩu? Báo phòng Tổ chức Hành chính để được đặt lại.</p></div>`;
  // Enter ở ô mật khẩu là đăng nhập luôn, khỏi phải với tay bấm nút
  $('#mk').onkeydown=e=>{if(e.key==='Enter')$('#vao').click()};
  $('#sdt').onkeydown=e=>{if(e.key==='Enter')$('#mk').focus()};
  $('#vao').onclick=async()=>{
    const loi=$('#loi');                       // giữ sẵn: màn hình có thể vẽ lại trong lúc chờ mạng
    ban($('#vao'));if(loi)loi.textContent='';
    const sai=await NV.dangNhap($('#sdt').value,$('#mk').value);
    ban($('#vao'),false);
    if(sai){if(loi)loi.textContent=sai}else khoiDong();
  };
}
function manHinhDoiMK(){
  app.innerHTML=`<div class="login"><h1>Đặt mật khẩu mới</h1><div class="mut">Tối thiểu 8 ký tự.</div>
  <label>Mật khẩu mới</label><input id="m1" type="password" autocomplete="new-password">
  <label>Nhập lại</label><input id="m2" type="password" autocomplete="new-password">
  <button class="full" id="luu">Lưu</button><p class="mut" id="loi"></p></div>`;
  $('#luu').onclick=async()=>{
    // Chụp cả ô nhập lẫn chỗ hiện lỗi TRƯỚC mọi await: đổi mật khẩu xong là khung() vẽ lại
    // cả màn, nên lần bấm thứ hai quay lại thì #loi đã không còn. Khoá nút luôn cho khỏi bấm đôi.
    const nut=$('#luu'),loi=$('#loi'),a=$('#m1').value,b=$('#m2').value;
    const noi=m=>{if(loi)loi.textContent=m};
    const sai=NV.kiemMatKhau(a,b);if(sai)return noi(sai);
    ban(nut);
    const loiMK=await NV.doiMatKhau(a);
    if(loiMK){ban(nut,false);return noi(loiMK)}
    me.phai_doi_mat_khau=false;toast('Đã đổi mật khẩu');khung();
  };
}

// ---- khung chính ----
// Nút đang xử lý thì GIỮ NGUYÊN nhãn và thêm vòng xoay (aria-busy), không đổi chữ:
// đổi chữ làm người dùng mất chỗ bám và nút nhảy kích thước.
// Nhiều thẻ trong app là <div> bấm được (thẻ việc, thẻ thông báo, dòng bảng).
// Chuột thì bấm được, nhưng bàn phím thì không tới được. Mỗi lần màn hình vẽ lại,
// gắn role=button + tabindex cho chúng và cho Enter/Space hoạt động như một cú bấm.
const BAM='[data-id],[data-tb],[data-ex],[data-lv],.tb tbody tr';
function nutHoa(goc){
  (goc||document).querySelectorAll(BAM).forEach(el=>{
    if(el.hasAttribute('role')||el.tagName==='BUTTON'||el.tagName==='A')return;
    el.setAttribute('role','button'); el.setAttribute('tabindex','0');
  });
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const el=e.target.closest&&e.target.closest(BAM);
  if(!el||el.tagName==='BUTTON'||el.tagName==='A'||el.tagName==='INPUT'||el.tagName==='TEXTAREA')return;
  e.preventDefault(); el.click();
});
new MutationObserver(()=>nutHoa()).observe(document.documentElement,{childList:true,subtree:true});

function ban(b,on=true){ if(!b)return b; b.disabled=!!on; if(on)b.setAttribute('aria-busy','true'); else b.removeAttribute('aria-busy'); return b }

/* Ai thấy menu Vật tư — MỘT chỗ duy nhất cho cả nút trên thanh điều hướng lẫn cửa vào #vt
   (v209, anh Linh 11/12: "chỉ những ai lên vật tư mới thấy menu vật tư, 2 PGĐ không cần thấy").
   Trước đây nút và cửa dùng hai điều kiện khác nhau: nút thiếu duoc_nop_don nên chị Kim Chi
   (vai trò nhân viên, có cờ) không thấy nút; còn BGĐ và mọi trưởng khoa (kể cả bác sĩ) đều thấy.
   Nay chỉ còn: quản trị, người nhập chi phí (Thảo), và người được bật cờ "Nộp đơn vật tư".
   Máy chủ chặn theo đúng luật này ở hàm duoc_len_vt() trong RLS các bảng vpp_dang_ky*. */
const thayVatTu=NV.thayVatTu;
// Màn Soạn văn bản chỉ hiện với người có quyền (TCHC, KHTH, BGĐ, quản trị).
const thaySoanVB=NV.thaySoanVB;window.thaySoanVB=thaySoanVB;const thayChamCong=NV.thayChamCong;const thayVanBanDen=NV.thayVanBanDen;
window.thayVatTu=thayVatTu;
function khung(){
  const lanh=NV.laLanhDao(me);
  // Ai thấy menu Vật tư: trưởng khoa (gồm điều dưỡng trưởng), TCHC, BGĐ, quản trị, người nhập TC.
  const vt=thayVatTu(me);
  // 2.20.0: nút Văn bản đến ở đầu trang (điện thoại) và mục Văn bản ở thanh bên (máy tính), chỉ người có quyền Văn bản đến.
  // Thanh dưới điện thoại giữ tối đa 7 nút (mục may-tinh ẩn dưới 900px).
  const vbd=thayVanBanDen(me);
  // 3.0.0: mục Quản trị (bảng điều khiển) chỉ ở thanh bên máy tính, chỉ người có quyền Quản trị hệ thống.
  const qtr=NV.thayQuanTri(me);
  // Quá 7 nút thì nhãn chữ chen nhau không đọc nổi — bỏ chữ, chỉ còn biểu tượng.
  // 2.2.1: "Tôi" chuyển lên đầu trang (bấm vào tên), thanh dưới tối đa 7 nút nên luôn có chữ, mỗi ô rộng ≥ 44px ở màn 320px.
  const soNut=5+(TRA_CUU?1:0)+(vt?1:0);
  const navCls=soNut>7?' class="gon"':'';
  // Menu Tra cứu (tracuu.js, tự sinh từ src/tra_cuu/): đầu mối + ICD-10 + Thuốc & BHYT.
  // v220: bỏ tc.js (từ điển dữ liệu y tế, chưa từng gắn vào menu); các bảng tu_dien_* vẫn để nguyên trên máy chủ.
  app.innerHTML=`<header><div class="hdr-top"><img class="lg" src="logo.png" alt="" width="42" height="42"><span class="ten" id="hdtoi" data-t="tk" role="button" tabindex="0" aria-label="Tài khoản của tôi: ${esc(me.ho_ten)}">${esc(me.ho_ten)}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><small>${esc(me.chuc_vu||'')}</small></span><small><span id="hang"></span> v${BAN}</small>${vbd?`<button class="hd-vbd" id="hdvbd" data-t="vd" aria-label="Văn bản đến"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 16h6"/></svg><span id="vbddem" class="tag red" style="display:none"></span></button>`:''}</div><div class="hdr-chao" id="chao"></div></header>
  <main id="nd"></main>
  <nav${navCls}><button data-t="toi"><svg viewBox="0 0 24 24"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9"/></svg><span>Việc</span></button><button data-t="ct"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span>Lịch</span></button><button data-t="lt"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Trực</span></button>${TRA_CUU?`<button data-t="tc"><svg viewBox="0 0 24 24"><path d="M10.5 3.5h3a4 4 0 014 4v9a4 4 0 01-4 4h-3a4 4 0 01-4-4v-9a4 4 0 014-4z"/><path d="M6.5 12h11"/></svg><span>Tra cứu</span></button>`:''}${vt?`<button data-t="vt"><svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg><span>Vật tư</span></button>`:''}${qtr?`<button data-t="qt" class="may-tinh"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg><span>Quản trị</span></button>`:''}${vbd?`<button data-t="vd" class="may-tinh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 16h6"/></svg><span>Văn bản</span><span id="vbddem2" class="tag red" style="display:none;padding:0 6px"></span></button>`:''}<button data-t="tb"><svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg><span>Tin</span><span id="dem" class="tag red" style="display:none;padding:0 6px"></span></button><button data-t="moi"><i><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6"/></svg></i><span class="l">Giao<span class="vh"> việc</span></span></button></nav>`;
  document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>doiTab(b.dataset.t));
  const hv=$('#hdvbd');if(hv)hv.onclick=()=>doiTab('vd');
  const hd=$('#hdtoi');hd.onclick=()=>doiTab('tk');hd.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();doiTab('tk')}};
  // 2.7.0: dùng chung danh sách TABS, trước đây chép tay ở đây nên thêm tab mới là mở bằng link không vào được.
  const h=(location.hash||'').slice(1); if(h&&h!==tab&&TABS.includes(h))tab=h;
  datGoc();   // v224: mục gốc + 1 bước tab, để Back ở gốc không thoát nhầm
  // v210: KHÔNG giữ kết nối realtime (websocket) suốt phiên nữa — trăm người mở app là trăm kết nối
  // treo trên máy chủ chỉ để đếm số tin chưa đọc. Tin mới đã có thông báo đẩy (push): service worker
  // nhận push thì nhắn trang tự đếm lại; quay lại app cũng đếm lại (tối đa 1 lần/30 giây).
  const s=SAN;ve();SAN=null;day();s&&s.dem!=null?datDem(s.dem):demTB();demVbd();
}
let demLuc=0;
const demLai=()=>{if(!me||Date.now()-demLuc<30e3)return;demLuc=Date.now();demTB();demVbd()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)demLai()});
function coTinMoi(){if(!me)return;demLuc=Date.now();demTB();demVbd();if(tab==='tb'&&!manCon.length&&window.THONGBAO)THONGBAO.ve()}
// Ghi nhận lỗi: thiếu MÀN HÌNH và THAO TÁC thì nhìn log cũng không sửa được.
// Nhớ nút/ô vừa chạm gần nhất để biết người dùng đang làm gì lúc nổ.
let thaoTacCuoi='';
document.addEventListener('pointerdown',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('button,a,[data-id],[data-tb],input,select,textarea');
  if(!el)return;
  thaoTacCuoi=(el.id?'#'+el.id+' ':'')+(el.tagName||'').toLowerCase()+' '
    +String(el.textContent||el.getAttribute('placeholder')||'').trim().slice(0,40);
},true);

const PHIEN_BAN=BAN;
// Lọc (Zalo tự chèn, "Script error." rỗng), chữ ký, chống dội: src/khung/nghiep_vu.js (ghiLoi).
const ghiLoi=(m,ct)=>NV.ghiLoi({m,ct,ver:PHIEN_BAN,man:(typeof tab!=='undefined'?tab:'')||'',thaoTac:thaoTacCuoi,ua:navigator.userAgent});
window.addEventListener('unhandledrejection',e=>{const n=$('#nd');const m=e.reason&&e.reason.message||e.reason;if(n)n.innerHTML='<p class="mut">Lỗi: '+esc(m)+'</p>';ghiLoi('promise: '+m,e.reason&&e.reason.stack)});
window.addEventListener('error',e=>ghiLoi('js: '+e.message,(e.error&&e.error.stack)||((e.filename||'')+':'+e.lineno)));
// 1.0.2: luật an toàn nội dung (CSP) của máy chủ web chặn hoặc báo chặn thứ gì thì ghi vào loi_app để rà trước khi siết.
window.addEventListener('securitypolicyviolation',e=>ghiLoi('csp: '+e.effectiveDirective+' '+String(e.blockedURI||'').replace(/[?#].*$/,''),(e.sourceFile||'')+':'+(e.lineNumber||'')+(e.disposition==='report'?' (chỉ báo)':'')));
/* v224: LỊCH SỬ ĐIỀU HƯỚNG (nút Back điện thoại, vuốt lùi, nút "← Quay lại").
   Lỗi cũ (anh Linh 12/12: "back không về trang trước, nó về đâu ấy"):
   - nhiều màn con (Đổi trực, Tạo/Sửa/Xem kỳ trực, form Lịch công tác, Phân tích kế hoạch, các màn Vật tư…)
     KHÔNG ghi vào lịch sử, nên Back nhảy luôn sang tab trước đó;
   - quay lại một mục của tab khác thì chỉ vẽ gốc tab, Back lần sau "không ăn";
   - hộp thoại / khung xem tệp đang mở mà bấm Back thì màn dưới bị đổi, khung vẫn đè lên;
   - mở từ thông báo đẩy không ghi bước tab, Back nhảy sang chỗ khác;
   - ở gốc tab Việc bấm Back là thoát app luôn.
   Cách mới: MỖI bước (đổi tab, mở màn con) là một mục lịch sử có số n; mục nhớ đủ để dựng lại
   (tab nào + chồng màn con lúc đó). Back = dựng lại đúng mục trước. Khung phủ đang mở thì Back chỉ đóng khung.
   Ở mục gốc: chưa ở gốc tab Việc thì về đó (và ghi lại 1 bước); đã ở đó thì nhắc "bấm lần nữa để thoát". */
let manCon=[];                         // chồng màn con đang mở trên tab hiện tại
// LUOT tăng mỗi lần đổi màn. Màn nào tải xong mà LUOT đã khác (người dùng đã bấm sang chỗ khác)
// thì bỏ, không đè lên màn mới — bấm nhanh 2 việc liền là trước v209 màn nhảy qua lại.
let LUOT=0;
const TABS=['toi','giao','ct','lt','tc','vt','vb','cc','vd','tb','moi','tk','qt'];
const BUOC=new Map();                  // n -> {tab, chong}
let SO_BUOC=0, HIEN=0;                 // HIEN = số của mục đang đứng (0 = mục gốc)
function ghiBuoc(){
  const n=++SO_BUOC; BUOC.set(n,{tab,chong:manCon.slice()}); HIEN=n;
  try{ history.pushState({n},'','#'+tab) }catch(e){}
}
let daGoc=false;
function datGoc(){                     // gọi 1 lần khi vào app: mục hiện tại thành mục gốc, đặt 1 bước tab lên trên
  if(daGoc)return; daGoc=true;
  try{ history.replaceState({goc:1},'',location.pathname+location.search) }catch(e){}
  ghiBuoc();
}
function doiTab(t,tuLichSu){
  tab=t; manCon=[]; LUOT++;
  if(!tuLichSu) ghiBuoc();
  ve();
}
function moMan(veMan){
  LUOT++; manCon.push(veMan); ghiBuoc();
  return veMan();
}
// Khung phủ trên cùng (hộp thoại .hopnen hoặc khung xem/soạn .vw), null nếu không có.
const lopTren=()=>{const ds=document.querySelectorAll('body > .hopnen, body > .vw');return ds.length?ds[ds.length-1]:null};
function dongLop(l){
  if(l._dong){ l._dong(); return }
  const x=[...l.querySelectorAll('.vwh button')].find(b=>/Đóng/.test(b.textContent));
  x?x.click():l.remove();
}
window.addEventListener('popstate',e=>{
  if(!me)return;
  const s=e.state||{};
  const l=lopTren();
  if(l){                                     // đang có khung phủ: Back chỉ đóng khung, đứng yên tại màn
    dongLop(l);
    try{ history.pushState(HIEN?{n:HIEN}:{goc:1},'','#'+tab) }catch(_){}
    return;
  }
  const b=s.n&&BUOC.get(s.n);
  if(b){
    HIEN=s.n; LUOT++; tab=b.tab; manCon=b.chong.slice();
    const tren=manCon[manCon.length-1];
    tren?tren():ve();
    return;
  }
  if(s.goc){                                 // tới mục gốc
    HIEN=0;
    if(tab!=='toi'||manCon.length){ tab='toi'; manCon=[]; LUOT++; ghiBuoc(); ve(); return }
    toast('Bấm Quay lại lần nữa để thoát');  // đứng ở mục gốc: bấm tiếp là rời app như bình thường
    return;
  }
  // mục không còn nhớ (tải lại trang giữa chừng): về gốc tab theo dấu # của mục đó
  const t=(location.hash||'').slice(1); if(TABS.includes(t))tab=t;
  manCon=[]; LUOT++; ve();
});
// v210: màn ít dùng (kế hoạch chi phí, tra cứu thuốc, vật tư, người dùng) chỉ tải mã khi mở tới.
// Mã đã nằm sẵn trong bộ nhớ đệm của service worker nên lần mở đầu cũng gần như tức thì.
const NAP={};
// v211: bản đưa lên dùng tệp đã thu gọn (*.min.js, sinh bằng tools/thu_gon.sh); chạy thẳng mã nguồn thì MIN=''.
const MIN=/\.min\.js/.test((document.querySelector('script[src*="app."]')||{}).src||'')?'.min.js':'.js';
const nap=f=>NAP[f]||(NAP[f]=new Promise((ok,no)=>{const t=document.createElement('script');t.src=f.replace(/\.js$/,MIN)+'?v='+BAN;
  t.onload=ok;t.onerror=()=>{delete NAP[f];t.remove();no(new Error('Không tải được màn này, kiểm tra mạng rồi thử lại'))};document.head.appendChild(t)}));
// v215: màn Việc (viec.min.js) nạp sẵn bằng thẻ defer; thiếu (trang cũ, mạng rớt giữa chừng) thì nạp như màn khác.
const viec=f=>window.VIEC?f(window.VIEC):mo(['viec.js'],()=>f(window.VIEC));
// v216: màn Thông báo nạp khi mở lần đầu (không cần lúc khởi động).
const thongBao=f=>window.THONGBAO?f(window.THONGBAO):mo(['thongbao.js'],()=>f(window.THONGBAO));
// v218: màn Tài khoản, Người dùng & phân quyền, Danh mục loại việc chuyển sang src/tai_khoan/ (nd.js, nạp khi mở).
const taiKhoan=()=>window.ND?window.ND.taiKhoan():mo(['nd.js'],()=>window.ND.taiKhoan());
const mo=(fs,fn)=>{const l=LUOT;if(!fs.every(f=>NAP[f]&&NAP[f].xong)&&$('#nd'))$('#nd').innerHTML='Đang tải…';
  return fs.reduce((p,f)=>p.then(()=>nap(f).then(()=>{NAP[f].xong=1})),Promise.resolve()).then(()=>{if(l===LUOT)fn()}).catch(e=>toast(e.message))};
function ve(){
  LUOT++;chao('');   // mỗi lần đổi màn thì xoá lời chào, màn nào cần sẽ tự đặt lại
  // Màn Giao nay nằm trong màn Việc nên nút Việc vẫn sáng khi đang xem việc mình giao.
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===(tab==='giao'?'toi':tab)));
  const hd=$('#hdtoi');if(hd)hd.classList.toggle('on',tab==='tk');
  const hv=$('#hdvbd');if(hv)hv.classList.toggle('on',tab==='vd');
  if(tab==='tc'&&!TRA_CUU)tab='toi';
  if(tab==='vt'&&!thayVatTu(me))tab='toi';
  if(tab==='vb'&&!thaySoanVB(me))tab='toi';
  if(tab==='cc'&&!thayChamCong(me))tab='toi';
  if(tab==='vd'&&!thayVanBanDen(me))tab='toi';
  if(tab==='giao'&&!NV.laLanhDao(me))tab='toi';
  if(tab==='qt'&&!NV.thayQuanTri(me))tab='toi';   // 3.0.0: bảng điều khiển chỉ quản trị, chỉ máy tính (màn tự báo khi màn hình hẹp)
  // Rời màn Vật tư lúc còn số lượng chờ ghi thì ghi nốt rồi hãy đi.
  if(tab!=='vt'&&window.VPP&&window.VPP.ghiNot)window.VPP.ghiNot();
  ({toi:()=>{const s=SAN;SAN=null;return viec(V=>V.dsToi(s))},giao:()=>viec(V=>V.dsGiao()),ct:()=>window.LICHCT?LICHCT.ve():mo(['ct.js'],()=>LICHCT.ve()),lt:()=>window.LICH?LICH.ve():mo(['lich.js'],()=>LICH.ve()),tc:()=>window.TRACUU?TRACUU.ve():mo(['tracuu.js'],()=>TRACUU.ve()),vt:()=>mo(['vpp.js'],()=>window.VPP.ve()),vb:()=>mo(['vanban.js'],()=>window.VANBAN.ve()),cc:()=>mo(['chamcong.js'],()=>window.CHAMCONG.ve()),qt:()=>mo(['quantri.js'],()=>window.QUANTRI.ve()),vd:()=>mo(['vanbanden.js'],()=>{const t=VD_THE;VD_THE=null;window.VANBANDEN.ve(t)}),tb:()=>thongBao(T=>T.ve()),moi:()=>viec(V=>V.formViec()),tk:taiKhoan})[tab]();
}
const qua=v=>v.han&&new Date(v.han)<new Date()&&!(['da_dong','huy'].includes(v.trang_thai));
// Quy trình theo bước: [{ten,goi_y,nut,xong,luc,boi,ghi,bo_qua}]
const dsBuoc=v=>Array.isArray(v&&v.cac_buoc)&&v.cac_buoc.length?v.cac_buoc:null;
const buocDang=B=>{const i=B.findIndex(b=>!b.xong);return i<0?B.length:i};
const nhanBuoc=v=>{const B=dsBuoc(v);if(!B)return '';const i=buocDang(B);
  return i>=B.length?'<span class="tag grn">Xong các bước</span>':`<span class="tag bq">Bước ${i+1}/${B.length}: ${esc(B[i].ten)}</span>`};
// Một việc = một hàng: rãnh màu trạng thái · tên việc + dòng phụ · hạn bên phải.
// Dòng phụ gộp người giao và tình trạng bằng dấu chấm giữa, thay cho một dãy nhãn.
const nhanGon=v=>{const B=dsBuoc(v);if(B){const i=buocDang(B);return i>=B.length?'Xong các bước':`Bước ${i+1}/${B.length}: ${B[i].ten}`}
  return TT[v.trang_thai]||v.trang_thai};
// Ngày kiểu Việt Nam: 05/12. Không dùng toLocaleDateString vì có máy trả về 05-12.
const dmy=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0');
const ngayGio=h=>{const d=new Date(h);return[dmy(d),
  (d.getHours()||d.getMinutes())?d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'']};
const the=v=>{const [ng,gi]=v.han?ngayGio(v.han):['',''];
  const phu=[v.ben,qua(v)?'Quá hạn':nhanGon(v),v.uu_tien==2?'Gấp':'',v.ghCho?'Đề nghị gia hạn':''].filter(Boolean).join(' · ');
  return `<div class="vr ${qua(v)?'qua':v.trang_thai}" data-id="${v.id}"><i></i>`
    +`<div class="n"><h3>${esc(v.tieu_de)}</h3><div class="mut">${esc(phu)}</div></div>`
    +`<div class="p">${ng?`<b>${ng}</b>${gi?`<span>${gi}</span>`:''}`:'<span>chưa có hạn</span>'}</div></div>`};
// Lời chào nằm TRONG banner (đủ chỗ cho cú lượn), nên các màn khác phải tự xoá đi.
const chao=t=>{const e=document.getElementById('chao');if(e)e.textContent=t||'';return''};
// Xóa: người tạo (giao việc / phát thông báo / tạo lịch) hoặc quản trị. Máy chủ chặn bằng RLS.
async function xoaMuc(loai,id,hoi,sau){if(!confirm(hoi))return;
  const loi=await NV.xoaMuc(loai,id);   // xoá việc thì nghiệp vụ dọn luôn tệp của việc
  if(loi)return toast(loi);
  toast('Đã xóa');sau()}
const bando=c=>{const la=+c.vi_do,lo=+c.kinh_do,d=0.004;return `<div class="mut"><i class="ic" data-i="vi-tri"></i> ${la.toFixed(5)}, ${lo.toFixed(5)}${c.do_chinh_xac?' (sai số ±'+c.do_chinh_xac+' m)':''} · <a href="https://www.google.com/maps?q=${la},${lo}" target="_blank" rel="noopener">Mở Google Maps</a></div><iframe class="bd" loading="lazy" title="Bản đồ" src="https://www.openstreetmap.org/export/embed.html?bbox=${lo-d},${la-d},${lo+d},${la+d}&layer=mapnik&marker=${la},${lo}"></iframe>`};
const napJs=u=>new Promise((ok,ko)=>{const t=document.createElement('script');const h=setTimeout(()=>ko(new Error('Bộ xem file tải quá lâu (mạng chậm hoặc bị chặn). Bấm Tải ở trên để mở bằng Word/Excel.')),20000);t.src=u;t.onload=()=>{clearTimeout(h);ok()};t.onerror=()=>{clearTimeout(h);ko(new Error('Không tải được bộ xem file, kiểm tra mạng'))};document.head.appendChild(t)});
let xlsxP,mamP;
const taiXlsx=()=>xlsxP||(xlsxP=napJs('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'));
const taiMam=()=>mamP||(mamP=napJs('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.4.2/mammoth.browser.min.js'));
function sach(html){const t=document.createElement('template');t.innerHTML=html;t.content.querySelectorAll('script,iframe,object,embed,link,style').forEach(e=>e.remove());t.content.querySelectorAll('*').forEach(e=>{[...e.attributes].forEach(a=>{if(/^on/i.test(a.name)||(/^(href|src)$/i.test(a.name)&&/^\s*javascript:/i.test(a.value)))e.removeAttribute(a.name)})});return t.innerHTML}

// ---- Trình xem Word tự viết (không cần tải thư viện ngoài, không bị treo) ----
async function giaiNen(buf,ten){
  const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-70000);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('Không phải file Word hợp lệ');
  let n=dv.getUint16(e+10,true),o=dv.getUint32(e+16,true);
  for(;n>0;n--){
    const m=dv.getUint16(o+10,true),cs=dv.getUint32(o+20,true),nl=dv.getUint16(o+28,true),xl=dv.getUint16(o+30,true),cl=dv.getUint16(o+32,true),lh=dv.getUint32(o+42,true);
    const nm=new TextDecoder().decode(u8.subarray(o+46,o+46+nl));
    if(nm===ten){const st=lh+30+dv.getUint16(lh+26,true)+dv.getUint16(lh+28,true),dt=u8.subarray(st,st+cs);
      if(m===0)return dt;
      return new Uint8Array(await new Response(new Blob([dt]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
    o+=46+nl+xl+cl}
  throw new Error('Không thấy nội dung trong file Word');
}
async function docxHtml(buf){
  const xml=new TextDecoder().decode(await giaiNen(buf,'word/document.xml'));
  const d=new DOMParser().parseFromString(xml,'application/xml');
  if(d.querySelector('parsererror'))throw new Error('File Word bị lỗi cấu trúc');
  const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',L=(el,t)=>[...el.children].filter(c=>c.localName===t);
  const val=(el,t)=>{const x=L(el,t)[0];return x?x.getAttributeNS(W,'val')||x.getAttribute('w:val')||'':null};
  const bat=(rp,t)=>{if(!rp)return false;const x=L(rp,t)[0];if(!x)return false;const v=x.getAttributeNS(W,'val')||x.getAttribute('w:val');return v!=='0'&&v!=='false'};
  const txt=el=>{let r='';(function w(n){for(const c of n.children){
    if(c.localName==='Fallback')continue;
    if(c.localName==='t')r+=c.textContent;else if(c.localName==='tab')r+=' ';else if(c.localName==='br'||c.localName==='cr')r+='\n';else w(c)}})(el);return r};
  const HL={yellow:'#ffff00',green:'#00ff00',cyan:'#00ffff',magenta:'#ff00ff',blue:'#9ec5ff',red:'#ff9d9d',darkYellow:'#cccc00',lightGray:'#d3d3d3'};
  const xoa=r=>r.parentNode&&r.parentNode.localName==='del';
  const run=r=>{let t=txt(r);if(!t&&xoa(r)){(function w(n){for(const c of n.children)if(c.localName==='delText')t+=c.textContent;else w(c)})(r)}
    if(!t)return '';t=esc(t).replace(/\n/g,'<br>');const rp=L(r,'rPr')[0];
    if(bat(rp,'b'))t='<b>'+t+'</b>';if(bat(rp,'i'))t='<i>'+t+'</i>';if(rp&&L(rp,'u')[0]&&val(rp,'u')!=='none')t='<u>'+t+'</u>';
    let st='';const mau=rp&&val(rp,'color'),hl=rp&&val(rp,'highlight'),sh=rp&&L(rp,'shd')[0];
    if(mau&&/^[0-9a-f]{6}$/i.test(mau)&&mau.toLowerCase()!=='000000')st+='color:#'+mau+';';
    if(hl&&HL[hl])st+='background:'+HL[hl]+';';else if(sh){const f=sh.getAttributeNS(W,'fill')||sh.getAttribute('w:fill');if(f&&/^[0-9a-f]{6}$/i.test(f)&&f.toLowerCase()!=='ffffff')st+='background:#'+f+';'}
    if(bat(rp,'strike')||xoa(r)){st+='text-decoration:line-through;';if(xoa(r)&&!/color:/.test(st))st+='color:#c00;'}
    if(rp&&val(rp,'vertAlign')==='superscript')t='<sup>'+t+'</sup>';else if(rp&&val(rp,'vertAlign')==='subscript')t='<sub>'+t+'</sub>';
    return st?`<span style="${st}">${t}</span>`:t};
  const para=p=>{const pp=L(p,'pPr')[0];const jc=pp?val(pp,'jc'):'';const al=jc==='center'?'center':jc==='right'||jc==='end'?'right':jc==='both'?'justify':'left';
    let h='';(function w(n){for(const c of n.children){if(c.localName==='Fallback')continue;if(c.localName==='r')h+=run(c);else if(c.localName==='p')continue;else w(c)}})(p);
    const ind=pp&&L(pp,'ind')[0],A=(e,k)=>e?parseInt(e.getAttributeNS(W,k)||e.getAttribute('w:'+k)||0):0,fl=A(ind,'firstLine'),lf=A(ind,'left'),rt=A(ind,'right'),hg=A(ind,'hanging');
    const sp=pp&&L(pp,'spacing')[0],bf=sp?A(sp,'before'):0,af=sp?A(sp,'after'):0,ln=sp?A(sp,'line'):0,lr=sp?(sp.getAttributeNS(W,'lineRule')||sp.getAttribute('w:lineRule')||'auto'):'auto';
    const st=`text-align:${al};margin:${(bf/20).toFixed(1)}pt 0 ${(af/20).toFixed(1)}pt 0;${ln&&lr==='auto'?'line-height:'+(ln/240).toFixed(2)+';':''}${fl>0?'text-indent:'+(fl/20)+'pt;':''}${hg>0?'text-indent:-'+(hg/20)+'pt;':''}${lf>0?'padding-left:'+(lf/20+(hg>0?0:0))+'pt;':''}${rt>0?'padding-right:'+(rt/20)+'pt;':''}`;
    return `<p style="${st}">${h||'&nbsp;'}</p>`};
  const bang=t=>{const pr=L(t,'tblPr')[0],bd=pr&&L(pr,'tblBorders')[0],cob=!!bd&&[...bd.children].some(c=>!/^(none|nil)$/.test(c.getAttributeNS(W,'val')||c.getAttribute('w:val')||'')),kv=cob?'1px solid #666':'none';return `<table style="border-collapse:collapse;width:100%;margin:6px 0">`+L(t,'tr').map(tr=>'<tr>'+L(tr,'tc').map(tc=>`<td style="border:${kv};padding:3px 6px;vertical-align:${(tc=>{const v=L(tc,'tcPr')[0]&&L(L(tc,'tcPr')[0],'vAlign')[0];return v&&(v.getAttributeNS(W,'val')||v.getAttribute('w:val'))==='center'?'middle':'top'})(tc)}">${L(tc,'p').map(para).join('')||''}</td>`).join('')+'</tr>').join('')+'</table>'};
  let out='';const body=d.getElementsByTagNameNS(W,'body')[0];
  for(const c of body.children){if(c.localName==='p')out+=para(c);else if(c.localName==='tbl')out+=bang(c);else if(c.localName==='sdt'){const k=L(c,'sdtContent')[0];if(k)for(const x of k.children){if(x.localName==='p')out+=para(x);else if(x.localName==='tbl')out+=bang(x)}}}
  return out;
}
async function xemTep(path,ten,viecId,urlSan,textDP){
  const ov=document.createElement('div');ov.className='vw';
  ov.innerHTML=`<div class="vwh"><b>${esc(ten||'Tệp')}</b><span><a id="vwtai" href="#" download><i class="ic" data-i="tai-ve"></i> Tải</a> <button class="sec" id="vwx">Đóng</button></span></div><div class="vwb" id="vwb">Đang mở…</div>`;
  document.body.appendChild(ov);ov.querySelector('#vwx').onclick=()=>{const cap=ov.dataset.vb&&viecId;ov.remove();if(cap)viec(V=>V.veChiTiet(viecId))};
  const b=ov.querySelector('#vwb');
  try{
    const url=urlSan||await linkTep(path,ten);if(!url)throw new Error('Không lấy được đường dẫn file');ov.querySelector('#vwtai').href=url;
    const d=duoiTep(ten);
    if(d==='pdf'||/^(jpe?g|png|webp)$/.test(d)){const u2=urlSan||await NV.linkXem(path);ov.querySelector('#vwtai').href=urlSan||await linkTep(path,ten)||u2;b.style.padding='0';b.innerHTML=d==='pdf'?`<iframe src="${u2}" style="width:100%;height:100%;border:0"></iframe>`:`<img src="${u2}" alt="Ảnh đính kèm" loading="lazy" decoding="async" style="max-width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--soft);border-radius:8px">`;return}
    const hen=(pr,ms,tb)=>Promise.race([pr,new Promise((_,no)=>setTimeout(()=>no(new Error(tb||'Mở file quá lâu')),ms))]);
    if(textDP){
      const bn='<div class="vwdoc" style="white-space:pre-wrap;font-family:\'Times New Roman\',serif;font-size:17px;line-height:1.5">'+esc(textDP)+'</div><p class="mut" style="padding:8px">Đây là bản xem nhanh nội dung. File Word tải về có đủ quốc hiệu, bảng, chữ ký đúng mẫu bệnh viện.</p>';
      b.innerHTML=bn;
      try{const bf=await hen((async()=>(await fetch(url)).arrayBuffer())(),15000);const h=await docxHtml(bf);if(document.body.contains(ov))b.innerHTML='<div class="vwdoc" style="font-family:\'Times New Roman\',serif;font-size:17px">'+sach(h)+'</div>'}catch(er){b.dataset.err=String(er.message||er)}
      return}
    const buf=await hen((async()=>(await fetch(url)).arrayBuffer())(),20000,'Tải file quá lâu, kiểm tra mạng rồi mở lại');
    if(d==='xlsx'||d==='xls'){
      await taiXlsx();const wb=XLSX.read(buf,{type:'array'});
      const ve1=i=>{const ws=wb.Sheets[wb.SheetNames[i]];const r=XLSX.utils.decode_range(ws['!ref']||'A1');
        const cat=r.e.r>1000||r.e.c>40;if(cat){r.e.r=Math.min(r.e.r,1000);r.e.c=Math.min(r.e.c,40);ws['!ref']=XLSX.utils.encode_range(r)}
        ov.querySelector('#vwt').innerHTML=sach(XLSX.utils.sheet_to_html(ws,{header:'',footer:''}))+(cat?'<p class="mut">Chỉ hiển thị 1000 dòng × 40 cột đầu, tải file để xem đủ.</p>':'');
        ov.querySelectorAll('.vwtab').forEach((x,k)=>x.classList.toggle('on',k===i))};
      b.innerHTML=`<div class="vwtabs">${wb.SheetNames.map((n,i)=>`<button class="vwtab sec" data-i="${i}">${esc(n)}</button>`).join('')}</div><div id="vwt" class="vwt"></div>`;
      b.querySelectorAll('.vwtab').forEach(x=>x.onclick=()=>ve1(+x.dataset.i));ve1(0);
    }else if(d==='docx'){
      b.innerHTML='<div class="vwdoc" style="font-family:\'Times New Roman\',serif;font-size:17px">'+sach(await hen(docxHtml(buf),15000,'Không đọc được file này, bấm Tải ở trên để mở bằng Word'))+'</div>';
    }else b.innerHTML='<p>File .doc đời cũ chưa xem trực tiếp được, bấm "Tải" ở trên để mở bằng Word.</p>';
  }catch(e){b.innerHTML='<p style="color:#b91c1c">Không mở được file: '+esc(e.message||String(e))+'</p>'}
}
// ---- tải tệp về máy (dùng chung cho mọi màn) ----
async function taiVe(url,ten){
  try{const b=await (await fetch(url)).blob(),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=ten||'van-ban.docx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000)}
  catch(_){const a=document.createElement('a');a.href=url;a.download=ten||'';document.body.appendChild(a);a.click();a.remove()}}
// v215: màn Việc nằm ở src/viec/ (3 lớp, đóng gói thành viec.js). Giữ tên chiTiet cho link đẩy ?v=.
function chiTiet(id){ return viec(V=>V.chiTiet(id)) }
// Nút "← Quay lại" đi đúng đường lịch sử như phím Back, để chồng màn con không lệch.
const quayLai=()=>manCon.length?history.back():ve();
const nen=f=>new Promise(res=>{if(!f)return res(null);const i=new Image();i.onload=()=>{const k=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);c.toBlob(b=>res(b),'image/jpeg',.8)};i.onerror=()=>res(null);i.src=URL.createObjectURL(f)});
const viTri=()=>new Promise(res=>{if(!navigator.geolocation)return res({vi_tri_loi:'Máy không hỗ trợ định vị'});
  const lay=(cao,tiep)=>navigator.geolocation.getCurrentPosition(p=>res({vi_do:p.coords.latitude,kinh_do:p.coords.longitude,do_chinh_xac:Math.round(p.coords.accuracy)}),e=>e.code!==1&&tiep?tiep():res({vi_tri_loi:e.code===1?'Chưa cho phép định vị (bật Vị trí cho trình duyệt trong Cài đặt)':e.code===3?'Hết thời gian chờ GPS':'Không xác định được vị trí'}),{enableHighAccuracy:cao,timeout:cao?5000:3000,maximumAge:30000});
  lay(true,()=>lay(false,null))});

async function demTB(){
  try{datDem(await NV.demChuaDoc())}catch(_){}
}
// 2.20.0: số văn bản đến đang chờ trên nút đầu trang và mục thanh bên. Người không có quyền thì thôi.
async function demVbd(){
  if(!me||!thayVanBanDen(me))return;
  let n=0;try{n=await NV.demVanBanDen()}catch(_){return}
  ['#vbddem','#vbddem2'].forEach(s=>{const e=$(s);if(e){e.textContent=NV.chuSoVbd(n);e.style.display=n?'inline-block':'none'}});
}
function datDem(count){
  const e=$('#dem');if(!e)return;e.textContent=count||'';e.style.display=count?'inline-block':'none';
  try{navigator.setAppBadge&&(count?navigator.setAppBadge(count):navigator.clearAppBadge())}catch(_){}
}
// v216: màn Thông báo (danh sách, chi tiết, duyệt, soạn) chuyển sang src/thong_bao/ (thongbao.js, nạp khi mở).
// ---- thông báo đẩy ----
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
const pushHoTro=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
async function pushTrangThai(){
  if(!pushHoTro())return /iphone|ipad/i.test(navigator.userAgent)?'ios':'khong';
  if(Notification.permission==='denied')return 'chan';
  // Có trình duyệt (trong Zalo, chế độ ẩn danh…) mà serviceWorker.ready không bao giờ xong:
  // chờ nó là màn Việc treo "Đang tải…" mãi. Quá 2 giây thì coi như không hỗ trợ.
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),2000))]);
  if(!reg)return 'khong';
  const sub=await reg.pushManager.getSubscription();
  return sub&&Notification.permission==='granted'?'bat':'tat';
}
async function batPush(){
  const p=await Notification.requestPermission();if(p!=='granted')throw new Error('Chưa cho phép thông báo trên thiết bị');
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(BV.VAPID)});
  const j=sub.toJSON();
  await NV.dangKyPush(j,navigator.userAgent);
}
// tự đăng ký lại: máy đã cho phép thông báo nhưng đăng ký bị mất/hết hạn ở máy chủ -> ghi lại, không cần bấm gì
async function dongBoPush(ep){
  try{
    if(!pushHoTro()||Notification.permission!=='granted'||!me)return;
    const k='push_db_'+me.id,gan=+(localStorage.getItem(k)||0);
    if(!ep&&Date.now()-gan<6*3600e3)return;
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(BV.VAPID)});
    const j=sub.toJSON();
    await NV.dangKyPush(j,navigator.userAgent);
    try{localStorage.setItem(k,String(Date.now()))}catch(_){}
  }catch(_){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dongBoPush()});
async function tatPush(){const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub){await NV.huyPush(sub.endpoint);await sub.unsubscribe()}}
async function theBatPush(p){
  const st=await (p||pushTrangThai());
  if(st==='bat')return'';
  const msg={ios:'Trên iPhone: bấm nút Chia sẻ, chọn "Thêm vào Màn hình chính", mở lại từ biểu tượng trên màn hình chính rồi bật thông báo.',chan:'Thông báo đang bị chặn. Cho phép lại trong Cài đặt của trình duyệt hoặc thiết bị.',khong:'Thiết bị này chưa hỗ trợ thông báo đẩy.'}[st];
  return `<div class="banner">${msg?esc(msg):'<b>Bật thông báo</b> để nhận tin ngay khi có việc, lịch trực, lịch họp.'}${st==='tat'?'<div><button id="bpush" style="margin-top:8px"><i class="ic" data-i="chuong"></i> Bật thông báo trên thiết bị này</button></div>':''}</div>`;
}
function ganNutPush(){const b=$('#bpush');if(b)b.onclick=async()=>{ban(b);try{await batPush();toast('Đã bật thông báo');ve()}catch(e){toast(e.message||'Không bật được');ban(b,false)}}}
function diDen(u){
  try{const q=new URL(u,location.href).searchParams;
    // v224: sang tab bằng một bước lịch sử (đang ở đúng gốc tab thì thôi), rồi mới mở màn con —
    // Back từ màn mở bằng thông báo về gốc tab đó, không nhảy sang chỗ khác.
    const sang=t=>{if(tab!==t||manCon.length)doiTab(t)};
    if(q.get('tb')){sang('tb');thongBao(T=>T.chiTiet(q.get('tb')))}
    else if(q.get('v')||q.get('viec')){sang('toi');chiTiet(q.get('v')||q.get('viec'))} // v223: thông báo nhắc hạn cũ dùng ?viec=
    else if(['lt','giao','vt'].includes(q.get('t'))){sang(q.get('t'))} // v224c: nhắc quá hạn tổng hợp (giao), nhắc/tự khoá vật tư (vt); ve() tự chặn tab không có quyền
    else if(q.get('t')==='vd'){VD_THE=q.get('the')||null;if(tab!=='vd'||manCon.length)doiTab('vd');else ve()} // 2.19.0: văn bản mới → thẳng thẻ Mới
    else if(q.get('ct')){sang('ct')}
  }catch(_){}
}
// ---- bàn phím ảo ----
// Bàn phím bật lên thì vùng nhìn thấy co lại, nhưng thanh điều hướng và thanh tổng
// vẫn bám đáy khung TRANG nên chúng nhảy loạn, có máy còn nằm đè lên bàn phím.
// Cách xử: lúc bàn phím mở thì giấu thanh điều hướng và thả thanh tổng về dòng
// bình thường — màn hình thành một trang cuộn thẳng, không còn gì bập bềnh.
(function banPhim(){
  // Cách cũ chỉ đo visualViewport: KHÔNG ăn trên Android. Android (và PWA cài vào máy)
  // thu nhỏ luôn khung trang khi bàn phím bật, nên innerHeight cũng co theo và
  // hiệu số innerHeight − vv.height ≈ 0 — không bao giờ vượt ngưỡng.
  // Nay lấy mốc chính là CON TRỎ đang nằm trong ô nhập; visualViewport chỉ là dấu phụ
  // cho trường hợp bàn phím đóng mà con trỏ vẫn còn trong ô.
  const vv=window.visualViewport;
  let dang=false, hen=null;
  const oNhap=e=>e&&/^(INPUT|TEXTAREA)$/.test(e.tagName)
    && !/^(checkbox|radio|button|submit|file)$/.test(e.type||'');
  const dat=mo=>{ if(mo===dang)return; dang=mo; document.body.classList.toggle('ban-phim',mo) };
  const xet=()=>{
    const co=oNhap(document.activeElement);
    const che=vv?Math.max(0, window.innerHeight - vv.height - vv.offsetTop):0;
    dat(co || che>120);
  };
  // Chờ một nhịp rồi mới xét: chuyển từ ô này sang ô kia có một khoảnh khắc không ô nào
  // được chọn, xét ngay là thanh điều hướng chớp tắt.
  const hoan=()=>{clearTimeout(hen);hen=setTimeout(xet,80)};
  document.addEventListener('focusin',hoan,true);
  document.addEventListener('focusout',hoan,true);
  if(vv){vv.addEventListener('resize',hoan); vv.addEventListener('scroll',hoan)}
})();
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.tin)coTinMoi();if(e.data&&e.data.dongbo&&me)dongBoPush(true);if(e.data&&e.data.di&&me)diDen(e.data.di)});
// Hồ sơ người đăng nhập. 2.23.0: quyền phát tin theo danh sách quyền (me.quyen), không còn theo cờ của khoa.
function apDung(data){
  me={...data};delete me.khoa_phong;
}
/* v211 — mở app (nhật ký thật 11/12: v210 vẫn chờ 3 lượt nối đuôi, 1,3–3 giây):
   1. Có bản lưu của đúng người này trên máy → vẽ màn Việc NGAY, chưa chờ mạng.
   2. Hỏi máy chủ MỘT lượt khoi_dong(): hồ sơ + việc của tôi + việc phối hợp + số tin chưa đọc.
      Hàm chạy bằng quyền người gọi nên RLS áp y như hỏi lẻ từng bảng.
   3. Có gì khác bản lưu thì vẽ lại; hồ sơ/quyền đổi thì dựng lại cả khung.
   Hàm khoi_dong lỗi (chưa có, mạng chập chờn) thì lùi về cách hỏi hồ sơ của v210. */
async function khoiDong(){
  const c=docKhoi(),dbc=NV.docDanhBaMay();
  let daVe=false;
  if(c&&dbc&&dbc.length&&!c.me.phai_doi_mat_khau&&c.me.hoat_dong!==false){
    datDB(dbc);apDung(c.me);SAN=c.viec?{viec:c.viec,ph:c.ph,dem:c.dem}:null;khung();daVe=true}
  const {data:{session},error:se}=await NV.phien();
  // Đang hiện bản lưu mà làm mới phiên lỗi vì mạng: giữ màn hiện tại, không đá ra màn đăng nhập.
  if(!session&&se&&daVe)return toast('Mạng chậm, đang hiện dữ liệu đã lưu trên máy');
  if(!session){me=null;SAN=null;xoaKhoi();return manHinhDangNhap()}
  const dbp=daVe?null:danhBaNhanh();
  // 1 lượt khoi_dong(); không có kết quả thì nghiệp vụ hỏi hồ sơ kiểu cũ cho chắc rồi mới quyết đăng xuất.
  const {k,loiMang}=await NV.taiKhoiDong(session.user.id);
  if(dbp)await dbp.catch(()=>{});else napDanhBa().catch(()=>{});
  if(loiMang&&daVe)return toast('Mạng chậm, đang hiện dữ liệu đã lưu trên máy');
  if(!k||!k.me){await NV.dangXuat();me=null;return manHinhDangNhap()}
  // So bằng ===false chứ không phải !hoat_dong: nếu vì lý do gì đó cột này không
  // về trong câu truy vấn thì cả viện mất đường đăng nhập, mà đó là hỏng nặng hơn nhiều.
  if(k.me.hoat_dong===false){await NV.dangXuat();me=null;manHinhDangNhap();
    const e=$('#loi');if(e)e.textContent='Tài khoản này đã bị khoá. Liên hệ Phòng Tổ chức Hành chính.';return}
  const cu=daVe?JSON.stringify(me):null;
  apDung(k.me);
  const moi=k.viec?{viec:k.viec,ph:k.ph,dem:k.dem}:null;
  if(moi)luuKhoi({me:k.me,...moi});else luuKhoi({me:k.me});
  if(me.phai_doi_mat_khau){SAN=null;manHinhDoiMK()}
  else if(!daVe||JSON.stringify(me)!==cu){SAN=moi;khung()}
  else if(moi){datDem(moi.dem);
    const khac=JSON.stringify([c.viec,c.ph])!==JSON.stringify([moi.viec,moi.ph]);
    if(khac&&tab==='toi'&&!manCon.length&&$('#nd'))window.VIEC.dsToi(moi,true).catch(()=>{})}
  dongBoPush();
}
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});
  // v211: máy tính để mở app cả ngày thì không bao giờ tải lại trang, cứ chạy bản cũ (nhật ký 11/12: một máy
  // vẫn bản cũ sau nhiều giờ). Quay lại app sau ≥30 phút thì hỏi xem có bản mới; bản mới đã nhận quyền điều khiển
  // thì tải lại trang lúc người dùng rời app, và chỉ khi không đang mở dở màn con nào (không mất chữ đang gõ).
  let hoiBan=Date.now(),coBanMoi=false;const coSW=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(coSW)coBanMoi=true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(coBanMoi&&!manCon.length&&['toi','giao','ct','lt','tb','tk'].includes(tab))location.reload();return}
    if(Date.now()-hoiBan>30*60e3){hoiBan=Date.now();navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})}});
}
// v215: dịch vụ của khung app cho các màn đã tách 3 lớp (src/chung/ung_dung.js). Đặt ở cuối vì các hằng
// (tag, the, nen…) khai báo sau dòng window.BVAPP đầu tệp. Hàng đợi gửi cập nhật vẫn nằm ở đây (dùng chung).
Object.assign(window.BVAPP,{lichSu:()=>({tab,sau:manCon.length,hien:HIEN}),moTep:mo,dangXuat:async()=>{await NV.dangXuat();me=null;manHinhDangNhap()},luot:()=>LUOT,datDem,demVbd,ve,diDen,quayLai,luuKhoi,ten,the,tag,dmy,nhanGon,uid,viTri,nen,bando,xemTep,taiVe,
  get DB(){return DB},push:{trangThai:pushTrangThai,bat:batPush,tat:tatPush,the:theBatPush,gan:ganNutPush},
  tep:{kiem:kiemTep,MIME:TEP_MIME,duoi:duoiTep,bieuTuong:bieuTuongTep},hangDoi:{them:qAdd,day,tatCa:qAll}});
// v212: chờ các tệp defer (lich, ct) chạy xong rồi mới mở app — v211 vẽ từ bản lưu quá sớm, mở thẳng tab Lịch thì LICHCT chưa có.
const batDau=()=>khoiDong().then(()=>{if(me&&location.search){const u=location.search;history.replaceState(history.state,'',location.pathname+location.hash);diDen(u)}});
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',batDau,{once:true}):batDau();
})();

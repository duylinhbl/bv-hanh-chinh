// TỰ SINH từ src/van_ban/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/van_ban/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/van_ban/du_lieu.js
  var thieuHam = (e) => e && (e.code === "PGRST202" || /Could not find the function/i.test(e.message || ""));
  async function moVanBan() {
    try {
      const r = await mayChu().rpc("van_ban_mo");
      if (r.error) throw r.error;
      const d = r.data || {};
      return {
        duocSoan: !!d.duoc_soan,
        khoaToi: d.khoa_toi || "",
        mau: d.mau || [],
        canCu: d.can_cu || [],
        nhiemVu: d.nhiem_vu || [],
        doiChieu: d.doi_chieu || []
      };
    } catch (e) {
      if (!thieuHam(e)) throw e;
      const [m, c, v, d] = await Promise.all([
        mayChu().from("mau_van_ban").select("ma,ten,loai,mo_ta,ky_hieu,o_nhap,khung_muc,thu_tu").eq("hoat_dong", true).order("thu_tu"),
        mayChu().from("dm_can_cu").select("id,loai,so_hieu,ngay,co_quan,trich_yeu,noi_dung_ap_dung,linh_vuc,trang_thai,thay_the_boi,da_tra,ghi_chu").eq("hoat_dong", true).order("id"),
        mayChu().from("dm_nhiem_vu").select("id,nhom,noi_dung,loai_vb,ai_ky,thoi_gian,luu_y,thu_tu").eq("hoat_dong", true).order("nhom"),
        mayChu().from("dm_doi_chieu").select("nhom,linh_vuc,so_hieu_ds").order("nhom")
      ]);
      return {
        duocSoan: true,
        khoaToi: "",
        mau: lay(m) || [],
        canCu: lay(c) || [],
        nhiemVu: lay(v) || [],
        doiChieu: lay(d) || []
      };
    }
  }
  var COT_NHAP = "id,mau_ma,ve_viec,o_nhap,can_cu_ids,du_toan,ten_file,storage_path,tao_luc,sua_luc,viec_id,nguoi_id";
  async function dsNhap(toiId, soLuong = 20) {
    return lay(await mayChu().from("van_ban_nhap").select(COT_NHAP).or(`nguoi_id.eq.${toiId},viec_id.is.null`).order("tao_luc", { ascending: false }).limit(soLuong)) || [];
  }
  async function layNhap(id) {
    return lay(await mayChu().from("van_ban_nhap").select(COT_NHAP).eq("id", id).maybeSingle());
  }
  async function themNhap(nguoiId, o) {
    const r = lay(await mayChu().from("van_ban_nhap").insert({
      nguoi_id: nguoiId,
      mau_ma: o.mauMa,
      ve_viec: o.veViec,
      o_nhap: o.oNhap || {},
      can_cu_ids: o.canCuIds || [],
      du_toan: o.duToan || [],
      viec_id: o.viecId || null
    }).select("id").single());
    if (!r || !r.id) throw new Error("Máy chủ không trả về mã bản nháp");
    return r.id;
  }
  async function suaNhap(id, o) {
    lay(await mayChu().from("van_ban_nhap").update({
      mau_ma: o.mauMa,
      ve_viec: o.veViec,
      o_nhap: o.oNhap || {},
      can_cu_ids: o.canCuIds || [],
      du_toan: o.duToan || [],
      sua_luc: (/* @__PURE__ */ new Date()).toISOString()
    }).eq("id", id));
  }
  async function ghepWord(body) {
    const r = await mayChu().functions.invoke("soan-mau", { body: { action: "ghep", ...body } });
    if (!r.error) return r.data || { loi: "Máy chủ không trả kết quả" };
    let m = r.error.message || "Lỗi không rõ";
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

  // src/van_ban/nghiep_vu.js
  var THU_BAC = [
    "Điều lệ Đảng",
    "Hiến pháp",
    "Luật",
    "Bộ luật",
    "Pháp lệnh",
    "Nghị quyết",
    "Nghị định",
    "Chỉ thị",
    "Kết luận",
    "Quyết định",
    "Quy định",
    "Quy chế",
    "Thông tư",
    "Thông tư liên tịch",
    "Thông tri",
    "Hướng dẫn",
    "Văn bản hợp nhất",
    "Quy chuẩn",
    "Điều lệ",
    "Đề án",
    "Kế hoạch",
    "Chương trình",
    "Công văn",
    "Thông báo",
    "Văn bản khác"
  ];
  var HET_HIEU_LUC = "Hết hiệu lực";
  var CHUA_CO = "Chưa có văn bản";
  var TU_NOI_BO = ["bệnh viện", "công ty", "sở ", "ubnd", "ủy ban", "tỉnh", "thành phố", "hđnd"];
  function laVbNoiBo(cc) {
    const cq = (cc.co_quan || "").toLowerCase();
    return TU_NOI_BO.some((t) => cq.includes(t));
  }
  function khoaSapXep(cc) {
    const loai = cc.loai || "Văn bản khác";
    let bac = THU_BAC.indexOf(loai);
    if (bac < 0) bac = THU_BAC.length;
    if (laVbNoiBo(cc)) bac += 100;
    if (cc.trang_thai === CHUA_CO && !cc.so_hieu) bac += 200;
    return [bac, (cc.ngay || "9999-99-99").replace(/-/g, "")];
  }
  function sapTheoThuBac(ds) {
    return (ds || []).slice().sort((a, b) => {
      const x = khoaSapXep(a), y = khoaSapXep(b);
      return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0);
    });
  }
  function vietNgay(ngay) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ngay || ""));
    if (!m) return "";
    const thang = Number(m[2]), ngayTrongThang = Number(m[3]);
    return ` ngày ${String(ngayTrongThang).padStart(2, "0")} tháng ${thang < 3 ? String(thang).padStart(2, "0") : thang} năm ${m[1]}`;
  }
  function thuongChuDau(s) {
    s = (s || "").trim();
    if (!s || s.length > 1 && s[1] === s[1].toUpperCase() && /[A-ZĐ]/.test(s[1])) return s;
    return s[0].toLowerCase() + s.slice(1);
  }
  function nguoiBanHanh(cc) {
    const cq = (cc.co_quan || "").trim(), loai = cc.loai || "";
    if (loai === "Thông tư" || loai === "Thông tư liên tịch") {
      return cq.split(/\s*-\s*|\s*,\s*| và /).filter(Boolean).map((bo) => bo.startsWith("Bộ ") ? "Bộ trưởng " + bo : bo).join(" và ");
    }
    if (loai === "Quyết định" && /^UBND/.test(cq)) return "Ủy ban nhân dân" + cq.slice(4);
    return cq;
  }
  function vietDongCanCu(cc) {
    const loai = (cc.loai || "").trim(), soHieu = (cc.so_hieu || "").trim();
    let trichYeu = (cc.trich_yeu || "").trim();
    const ngay = vietNgay(cc.ngay);
    if (!soHieu) return "Căn cứ " + trichYeu;
    if (loai === "Luật" || loai === "Bộ luật" || loai === "Pháp lệnh" || /^(Luật|Bộ luật|Pháp lệnh) /.test(trichYeu)) {
      let suaDoi = "";
      const m = /\s*\((đã được sửa đổi[^)]*)\)\s*$/.exec(trichYeu);
      if (m) {
        suaDoi = " (" + m[1] + ")";
        trichYeu = trichYeu.slice(0, m.index);
      }
      return `Căn cứ ${trichYeu} số ${soHieu}${ngay}${suaDoi}`;
    }
    if (loai === "Văn bản hợp nhất") return `Căn cứ ${loai} số ${soHieu}${ngay} của ${cc.co_quan || ""} hợp nhất ${trichYeu}`;
    if (loai === "Quy chuẩn") return `Căn cứ ${trichYeu} ${soHieu}`;
    const nbh = nguoiBanHanh(cc);
    return `Căn cứ ${loai} số ${soHieu}${ngay}` + (nbh ? ` của ${nbh}` : "") + " " + thuongChuDau(trichYeu);
  }
  function dsCanCuHienThi(ds) {
    return sapTheoThuBac(ds).map((cc) => ({ ...cc, dong: vietDongCanCu(cc), noiBo: laVbNoiBo(cc) }));
  }
  function canCuDaChon(ds, ids) {
    const chon = new Set((ids || []).map(Number));
    return sapTheoThuBac((ds || []).filter((cc) => chon.has(Number(cc.id)) && cc.trang_thai !== HET_HIEU_LUC)).map((cc) => ({ ...cc, dong: vietDongCanCu(cc) }));
  }
  var boDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  var cacChu = (tu) => boDau(tu).split(/\s+/).filter(Boolean);
  function locCanCu(ds, tu, linhVuc) {
    const t = cacChu(tu);
    return (ds || []).filter((cc) => {
      if (linhVuc && !String(cc.linh_vuc || "").includes(linhVuc)) return false;
      if (!t.length) return true;
      const k = boDau(`${cc.loai || ""} ${cc.so_hieu || ""} ${cc.trich_yeu || ""} ${cc.noi_dung_ap_dung || ""} ${cc.co_quan || ""}`);
      return t.every((w) => k.includes(w));
    });
  }
  function canCuChonDuoc(ds, ids) {
    const chon = new Set((ids || []).map(Number));
    return (ds || []).filter((cc) => cc.trang_thai !== HET_HIEU_LUC || chon.has(Number(cc.id)));
  }
  function locMau(ds, tu) {
    const t = cacChu(tu);
    if (!t.length) return ds || [];
    return (ds || []).filter((m) => {
      const k = boDau(`${m.ten || ""} ${m.mo_ta || ""} ${m.ky_hieu || ""}`);
      return t.every((w) => k.includes(w));
    });
  }
  function goiYCanCu(doiChieu, canCu, nhom) {
    const d = (doiChieu || []).find((x) => x.nhom === nhom);
    if (!d || !d.so_hieu_ds) return [];
    const ds = d.so_hieu_ds.split(";").map((s) => s.trim()).filter(Boolean);
    return (canCu || []).filter((cc) => cc.so_hieu && ds.includes(cc.so_hieu) && cc.trang_thai !== HET_HIEU_LUC).map((cc) => Number(cc.id));
  }
  function theoNhom(nhiemVu) {
    const map = /* @__PURE__ */ new Map();
    for (const v of nhiemVu || []) {
      if (!map.has(v.nhom)) map.set(v.nhom, []);
      map.get(v.nhom).push(v);
    }
    return [...map.entries()].map(([nhom, ds]) => ({ nhom, ds }));
  }
  function boTenLoaiLap(loaiTen, veViec) {
    const goc = (veViec || "").trim();
    let v = goc.replace(/^về việc\s*/i, "");
    const t = (loaiTen || "").trim();
    if (t && v.toLowerCase().startsWith(t.toLowerCase() + " ")) v = v.slice(t.length + 1).trim();
    if (v !== goc) v = v.charAt(0).toUpperCase() + v.slice(1);
    return v;
  }
  var TEN_LOAI = {
    to_trinh: "Tờ trình",
    quyet_dinh: "Quyết định",
    ke_hoach: "Kế hoạch",
    bao_cao: "Báo cáo",
    thong_bao: "Thông báo",
    giay_moi: "Giấy mời"
  };
  var loaiTenCuaKhung = (mau) => mau && TEN_LOAI[mau.loai] || "Văn bản";
  var LA_MA = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  var soLaMa = (n) => LA_MA[n - 1] || String(n);
  function dungThan(mau, veViec, oNhap, dsChon, donViSoan) {
    if (!mau) return "";
    const vv = boTenLoaiLap(loaiTenCuaKhung(mau), veViec);
    const o = {};
    for (const [k, v] of Object.entries(oNhap || {})) o[k] = typeof v === "string" ? v.trim() : v;
    const dongCanCu = (dsChon || []).map((cc, i) => cc.dong + (i === dsChon.length - 1 ? "," : ";")).join("\n");
    const chung = {
      can_cu: dongCanCu,
      don_vi_soan: donViSoan || "Phòng Tổ chức Hành chính",
      vv_thuong: thuongChuDau(vv) || "[...]",
      vv_hoa: vv || "[...]"
    };
    const cacDong = [];
    let soMuc = 0;
    for (const muc of mau.khung_muc || []) {
      const maTrong = [...String(muc.cau_mau || "").matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]).filter((k) => !(k in chung));
      if (muc.bo_khi_trong && maTrong.length && maTrong.every((k) => !o[k])) continue;
      let nd = String(muc.cau_mau || "");
      for (const [k, v] of Object.entries(chung)) nd = nd.split("{" + k + "}").join(v);
      for (const [k, v] of Object.entries(o)) if (typeof v === "string") nd = nd.split("{" + k + "}").join(v || "[...]");
      nd = nd.replace(/\{[a-z_]+\}/g, "[...]").trim();
      if (!nd) continue;
      if (muc.tieu_de) cacDong.push(soLaMa(++soMuc) + ". " + muc.tieu_de);
      cacDong.push(nd);
    }
    return cacDong.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function kiemForm(mau, veViec, oNhap, dsChon) {
    if (!mau) return "Chọn loại văn bản";
    if (!String(veViec || "").trim()) return "Ghi nội dung Về việc";
    if (String(veViec).trim().length > 300) return "Nội dung Về việc quá dài, rút gọn còn một dòng";
    for (const x of mau.o_nhap || []) {
      if (x.bat_buoc && !String((oNhap || {})[x.ma] || "").trim()) return 'Điền mục "' + x.nhan + '"';
    }
    if (!(dsChon || []).length) return "Chọn ít nhất một căn cứ pháp lý";
    return "";
  }
  function nhacCanCu(dsChon) {
    const loi2 = [];
    if (!(dsChon || []).some((cc) => /bệnh viện|công ty/i.test(cc.co_quan || ""))) {
      loi2.push("Chưa có căn cứ của bệnh viện hoặc của Công ty.");
    }
    const canKiem = (dsChon || []).filter((cc) => cc.trang_thai === "Cần kiểm tra" || cc.trang_thai === "Cần đối chiếu");
    if (canKiem.length) loi2.push(canKiem.length + " căn cứ đang ở trạng thái cần kiểm tra lại.");
    const chuaTra = (dsChon || []).filter((cc) => !cc.da_tra);
    if (chuaTra.length) loi2.push(chuaTra.length + " căn cứ chưa tra lại số hiệu, ngày ban hành.");
    return loi2;
  }
  async function moMan() {
    const d = await moVanBan();
    return { ...d, canCu: dsCanCuHienThi(d.canCu), nhom: theoNhom(d.nhiemVu) };
  }
  var dsNhap2 = () => dsNhap((toi() || {}).id);
  var layNhap2 = (id) => layNhap(id);
  async function luuNhap(id, o) {
    if (id) {
      await suaNhap(id, o);
      return id;
    }
    const me = toi();
    if (!me || !me.id) throw new Error("Chưa đăng nhập");
    return themNhap(me.id, o);
  }
  async function dungWord(mau, veViec, oNhap, dsChon, canCuIds, nhapId, donViSoan, viecId = null) {
    const loi2 = kiemForm(mau, veViec, oNhap, dsChon);
    if (loi2) return { loi: loi2 };
    const than = dungThan(mau, veViec, oNhap, dsChon, donViSoan);
    let id = nhapId;
    try {
      id = await luuNhap(nhapId, { mauMa: mau.ma, veViec, oNhap, canCuIds, duToan: [], viecId });
    } catch (e) {
      return { loi: "Không lưu được bản nháp: " + (e.message || e) };
    }
    const r = await ghepWord({ mau_ma: mau.ma, ve_viec: boTenLoaiLap(loaiTenCuaKhung(mau), veViec), than, nhap_id: id });
    if (r.loi) return { loi: r.loi, nhapId: id };
    return { ...r, nhapId: id };
  }

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var $ = (s) => document.querySelector(s);
  var $$ = (s) => [...document.querySelectorAll(s)];
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/van_ban/giao_dien.js
  var moMan2 = (f) => {
    const a = app();
    return a && a.moMan ? a.moMan(f) : f();
  };
  var ban = (nut, b) => {
    const f = app().ban;
    if (f && nut) f(nut, b);
  };
  var the = (h) => `<div class="card">${h}</div>`;
  var loi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";
  var ngayGon = (s) => {
    const d = new Date(s);
    return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
  };
  var C = null;
  async function ve() {
    const n = $("#nd");
    n.innerHTML = '<p class="mut">Đang tải…</p>';
    let nhap = [];
    try {
      C = await moMan();
      nhap = await dsNhap2();
    } catch (e) {
      return n.innerHTML = loi(e);
    }
    if (!$("#nd")) return;
    if (!C.duocSoan) return n.innerHTML = the('<h3>Soạn văn bản</h3><p class="mut">Chức năng này mở cho phòng Tổ chức Hành chính, phòng Kế hoạch Tổng hợp và Ban Giám đốc. Cần dùng thì báo quản trị cấp quyền.</p>');
    n.innerHTML = the(`<h3>Soạn văn bản</h3>
    <button class="full" id="vbmoi">Soạn văn bản mới</button>`) + (C.canCu.length ? "" : the(`<b>Danh mục căn cứ còn trống</b>
      <p class="mut">Chưa nạp căn cứ pháp lý nào. Vẫn soạn được, nhưng phải tự nhập căn cứ vào mục nội dung.</p>`)) + the(`<b>Bản nháp gần đây</b>` + (nhap.length ? `<div class="ds">${nhap.map((x) => {
      const m = C.mau.find((y) => y.ma === x.mau_ma);
      return `<div class="vr" data-np="${x.id}"><i></i><div class="n">
            <h3>${esc(x.ve_viec || "(chưa ghi Về việc)")}</h3>
            <div class="mut">${esc(m ? m.ten : x.mau_ma || "")} · ${ngayGon(x.sua_luc || x.tao_luc)}${x.ten_file ? " · đã dựng Word" : ""}</div>
          </div></div>`;
    }).join("")}</div>` : '<p class="mut">Chưa có bản nháp nào.</p>'));
    $("#vbmoi").onclick = () => moMan2(() => veForm(null));
    [...$$("[data-np]")].forEach((d) => d.onclick = () => {
      const x = nhap.find((y) => String(y.id) === d.dataset.np);
      if (x) moMan2(() => veForm(x));
    });
  }
  function veForm(nhap, viec = null) {
    const n = $("#nd");
    const S = {
      nhapId: nhap ? nhap.id : null,
      viecId: nhap && nhap.viec_id || viec && viec.id || null,
      mauMa: nhap ? nhap.mau_ma : "",
      veViec: nhap ? nhap.ve_viec : viec ? viec.tieu_de || "" : "",
      oNhap: nhap ? { ...nhap.o_nhap || {} } : {},
      ids: nhap ? (nhap.can_cu_ids || []).map(Number) : [],
      tim: "",
      timMau: "",
      nhom: "",
      moCanCu: false,
      kq: null
    };
    const mau = () => C.mau.find((m) => m.ma === S.mauMa) || null;
    const daChon = () => canCuDaChon(C.canCu, S.ids);
    const donViSoan = () => (C.khoaToi || "").trim() || "Phòng Tổ chức Hành chính";
    const thu = () => {
      if ($("#vbvv")) S.veViec = $("#vbvv").value;
      [...$$("[data-o]")].forEach((e) => {
        S.oNhap[e.dataset.o] = e.value;
      });
    };
    const veCanCu = () => {
      if (!S.moCanCu && !S.tim.trim()) return "";
      const ds = locCanCu(canCuChonDuoc(C.canCu, S.ids), S.tim);
      const chon = new Set(S.ids);
      return `<div class="vbcc">${ds.length ? ds.slice(0, 80).map((cc) => `
      <label class="vlb"><input type="checkbox" class="vck" data-cc="${cc.id}" ${chon.has(Number(cc.id)) ? "checked" : ""}>
        <span><b>${esc(cc.so_hieu || cc.trich_yeu)}</b>${cc.so_hieu ? " — " + esc(cc.trich_yeu) : ""}
        <br><span class="mut">${esc(cc.loai)}${cc.co_quan ? " · " + esc(cc.co_quan) : ""}${cc.trang_thai !== "Còn hiệu lực" ? " · " + esc(cc.trang_thai) : ""}${cc.da_tra ? "" : " · chưa tra lại"}</span></span></label>`).join("") : '<p class="mut">Không có căn cứ nào khớp.</p>'}
      ${ds.length > 80 ? `<p class="mut">Hiện 80/${ds.length} căn cứ</p>` : ""}</div>`;
    };
    const veMan = () => {
      const m = mau(), ds = daChon(), nhac = nhacCanCu(ds);
      n.innerHTML = `<button class="sec" id="vblui" style="margin-bottom:10px">← ${S.viecId ? "Công việc" : "Soạn văn bản"}</button>` + (viec ? the(`<b>Văn bản cho công việc</b><p class="mut">${esc(viec.tieu_de || "")}. Người xem được công việc này xem và tải được văn bản.</p>`) : "") + the(`<b>1. Loại văn bản</b>
      <input id="vbtimmau" placeholder="Tìm loại văn bản" value="${esc(S.timMau)}">
      ${C.mau.map((x) => `<label class="vlb" data-mau="${esc(x.ma)}"${locMau([x], S.timMau).length || x.ma === S.mauMa ? "" : ' style="display:none"'}><input type="radio" name="vbmau" class="vck" value="${esc(x.ma)}" ${x.ma === S.mauMa ? "checked" : ""}>
        <span><b>${esc(x.ten)}</b><br><span class="mut">${esc(x.mo_ta || "")}</span></span></label>`).join("")}`) + the(`<b>2. Về việc</b>
      <input id="vbvv" placeholder="Ví dụ: Sửa chữa máy X-quang tại Khoa Chẩn đoán hình ảnh" value="${esc(S.veViec || "")}">
      ${C.nhom.length ? `<select id="vbnv"><option value="">Hoặc chọn nội dung có sẵn trong danh mục…</option>
        ${C.nhom.map((g) => `<optgroup label="${esc(g.nhom)}">${g.ds.map((v) => `<option value="${v.id}">${esc(v.noi_dung)}</option>`).join("")}</optgroup>`).join("")}</select>` : ""}`) + the(`<b>3. Căn cứ pháp lý</b> <span class="mut">(${ds.length} đã chọn)</span>
      ${ds.length ? `<div class="vbdong">${ds.map((cc) => `<div class="tlm"><span class="mut">${esc(cc.dong)};</span></div>`).join("")}</div>` : '<p class="mut">Chưa chọn căn cứ nào.</p>'}
      ${nhac.length ? `<p class="mut">${nhac.map((x) => esc(x)).join(" ")}</p>` : ""}
      ${S.nhom && goiYCanCu(C.doiChieu, C.canCu, S.nhom).length ? '<button class="sec" id="vbgy">Lấy căn cứ gợi ý của nhóm này</button>' : ""}
      <input id="vbtim" placeholder="Tìm theo số hiệu, trích yếu" value="${esc(S.tim)}">
      <button class="sec full" id="vbmocc">${S.moCanCu ? "Thu gọn danh mục" : "Xem toàn bộ danh mục"}</button>
      <div id="vbccds">${veCanCu()}</div>`) + (m ? the(`<b>4. Nội dung</b>
      ${(m.o_nhap || []).map((o) => o.kieu === "area" ? `<label class="mut" style="display:block;margin-top:8px">${esc(o.nhan)}</label><textarea data-o="${esc(o.ma)}" rows="4" placeholder="${esc(o.goi_y || "")}">${esc(S.oNhap[o.ma] || "")}</textarea>` : `<label class="mut" style="display:block;margin-top:8px">${esc(o.nhan)}</label><input data-o="${esc(o.ma)}" placeholder="${esc(o.goi_y || "")}" value="${esc(S.oNhap[o.ma] || "")}">`).join("")}
`) : the('<b>4. Nội dung</b><p class="mut">Chọn loại văn bản ở mục 1 trước.</p>')) + the(`<b>5. Dựng văn bản</b>
      <button class="sec full" id="vbxem">Xem trước thân văn bản</button>
      <button class="full" id="vbdung">Dựng file Word</button>
      <p class="mut" id="vbtt"></p><div id="vbkq"></div>`);
      $("#vblui").onclick = () => {
        const a = app();
        a && a.quayLai ? a.quayLai() : ve();
      };
      [...$$("input[name=vbmau]")].forEach((r) => r.onchange = () => {
        thu();
        S.mauMa = r.value;
        S.kq = null;
        veMan();
      });
      $("#vbvv").oninput = () => {
        S.veViec = $("#vbvv").value;
      };
      if ($("#vbnv")) $("#vbnv").onchange = () => {
        const v = C.nhiemVu.find((x) => String(x.id) === $("#vbnv").value);
        if (!v) return;
        thu();
        S.veViec = v.noi_dung;
        S.nhom = v.nhom;
        if (!S.mauMa && v.loai_vb) {
          const t = v.loai_vb.split(";")[0].trim().toLowerCase();
          const k = C.mau.find((x) => (x.ten || "").toLowerCase().includes(t));
          if (k) S.mauMa = k.ma;
        }
        veMan();
      };
      $("#vbmocc").onclick = () => {
        thu();
        S.moCanCu = !S.moCanCu;
        veMan();
      };
      if ($("#vbgy")) $("#vbgy").onclick = () => {
        thu();
        const them = goiYCanCu(C.doiChieu, C.canCu, S.nhom);
        S.ids = [.../* @__PURE__ */ new Set([...S.ids, ...them])];
        veMan();
      };
      $("#vbtim").oninput = () => {
        S.tim = $("#vbtim").value;
        $("#vbccds").innerHTML = veCanCu();
        gangCanCu();
      };
      $("#vbtimmau").oninput = () => {
        S.timMau = $("#vbtimmau").value;
        const hien = new Set(locMau(C.mau, S.timMau).map((x) => x.ma));
        [...$$("[data-mau]")].forEach((l) => {
          l.style.display = hien.has(l.dataset.mau) || l.dataset.mau === S.mauMa ? "" : "none";
        });
      };
      gangCanCu();
      $("#vbxem").onclick = () => {
        thu();
        const m2 = mau();
        if (!m2) return toast("Chọn loại văn bản ở mục 1");
        const than = dungThan(m2, S.veViec, S.oNhap, daChon(), donViSoan());
        const dong = (than || "(chưa có nội dung)").split("\n").filter((x) => x.trim());
        app().hop("Thân văn bản sẽ đưa vào khung Word", dong, [["Đóng", "sec", true]]);
      };
      $("#vbdung").onclick = dung;
      if (S.kq) veKQ();
    };
    function gangCanCu() {
      [...$$("[data-cc]")].forEach((c) => c.onchange = () => {
        const id = Number(c.dataset.cc);
        S.ids = c.checked ? [.../* @__PURE__ */ new Set([...S.ids, id])] : S.ids.filter((x) => x !== id);
        const k = $(".vbdong"), ds = daChon();
        if (k) k.innerHTML = ds.map((cc) => `<div class="tlm"><span class="mut">${esc(cc.dong)};</span></div>`).join("");
      });
    }
    async function dung() {
      thu();
      const m2 = mau(), nut = $("#vbdung"), tt = $("#vbtt");
      const loiForm = kiemForm(m2, S.veViec, S.oNhap, daChon());
      if (loiForm) return toast(loiForm);
      ban(nut, true);
      tt.textContent = "Đang dựng file Word…";
      let r;
      try {
        r = await dungWord(m2, S.veViec, S.oNhap, daChon(), S.ids, S.nhapId, donViSoan(), S.viecId);
      } catch (e) {
        ban(nut, false);
        tt.textContent = "Lỗi: " + (e && e.message || e);
        return;
      }
      ban(nut, false);
      if (r.nhapId) S.nhapId = r.nhapId;
      if (r.loi) {
        tt.textContent = r.loi;
        return;
      }
      tt.textContent = "Đã dựng xong. Mở ra đọc lại toàn văn trước khi in, trình ký.";
      S.kq = r;
      veKQ();
    }
    function veKQ() {
      const k = $("#vbkq");
      if (!k || !S.kq) return;
      k.innerHTML = `<div class="tlm" style="border-left-color:#15803d">
      <b>${esc(S.kq.ten || "Văn bản")}</b>
      <div class="aia"><button class="sec" id="vbxemf">Xem</button> <button class="sec" id="vbtai">Tải Word</button></div></div>`;
      $("#vbxemf").onclick = () => app().xemTep(null, S.kq.ten, null, S.kq.url, S.kq.text);
      $("#vbtai").onclick = () => app().taiVe(S.kq.url, S.kq.ten);
    }
    veMan();
  }
  async function soanChoViec(viec, nhapId = null) {
    const n = $("#nd");
    if (!n) return;
    n.innerHTML = '<p class="mut">Đang tải…</p>';
    let nhap = null;
    try {
      if (!C) C = await moMan();
      if (nhapId) nhap = await layNhap2(nhapId);
    } catch (e) {
      if ($("#nd")) $("#nd").innerHTML = loi(e);
      return;
    }
    if (!$("#nd")) return;
    if (nhapId && !nhap) {
      $("#nd").innerHTML = loi("Không mở được văn bản này");
      return;
    }
    veForm(nhap, viec);
  }
  window.VANBAN = { ve, soanChoViec };
})();

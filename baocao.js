// TỰ SINH từ src/bao_cao/ bằng tools/thu_gon.sh — ĐỪNG SỬA TỆP NÀY, sửa trong src/bao_cao/
(() => {
  // src/chung/may_chu.js
  var _sb = null;
  var mayChu = () => _sb || globalThis.BV_MAY_CHU || window.BVAPP.sb;
  var lay = (r) => {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  };

  // src/bao_cao/du_lieu.js
  async function goi(than) {
    const { data, error } = await mayChu().functions.invoke("bao-cao-thang", { body: than });
    if (!error && data && data.ok !== false) return data;
    let loi = data && data.loi || error && error.message || "Máy chủ không trả lời";
    if (error && error.context && typeof error.context.json === "function") {
      try {
        loi = (await error.context.json()).loi || loi;
      } catch (e) {
      }
    }
    throw new Error(loi);
  }
  var xemTruoc = (ky) => goi({ dry: true, ...ky ? { ky } : {} });
  var guiThu = (ky) => goi({ thu: true, ...ky ? { ky } : {} });
  var boDong = async (ky, dong, bo2) => {
    lay(await mayChu().rpc("bc_thang_bo_dong", { p_ky: ky, p_dong: dong, p_bo: bo2 }));
  };
  var lichSu = async () => lay(await mayChu().from("bc_thang_log").select("ky,luc,nguon,ok,thu,ten_file,loi").eq("dry", false).order("luc", { ascending: false }).limit(12)) || [];

  // src/chung/phien.js
  var _toi = null;
  var toi = () => _toi || typeof window !== "undefined" && window.BVAPP && window.BVAPP.me || {};
  var coQuyen = (ma, me = toi()) => !!me && Array.isArray(me.quyen) && me.quyen.includes(ma);

  // src/bao_cao/nghiep_vu.js
  var vaoDuoc = (me) => coQuyen("quan_tri", me);
  var p2 = (x) => String(x).padStart(2, "0");
  var dmy = (s) => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "";
  var ngayGio = (s) => {
    if (!s) return "";
    const t = new Date(s);
    return `${p2(t.getDate())}/${p2(t.getMonth() + 1)}/${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())}`;
  };
  var thangNam = (ky) => ky ? `${ky.slice(5, 7)}/${ky.slice(0, 4)}` : "";
  async function nap() {
    const [x, ls] = await Promise.all([xemTruoc(), lichSu()]);
    return chuanHoa(x, ls);
  }
  function chuanHoa(x, ls) {
    const k = x.ky || {}, ct = new Set(x.chuyen_tiep || []);
    return {
      ky: k.ky || "",
      thang: thangNam(k.tu),
      thangKH: thangNam(k.kh_tu),
      tu: dmy(k.tu),
      den: dmy(k.den),
      ngayGui: dmy(x.ngay_gui),
      daGuiLuc: x.da_gui_luc || null,
      tenFile: x.ten_file || "",
      congViec: x.cong_viec || [],
      keHoach: (x.ke_hoach || []).map((d) => ({ d, chuyenTiep: ct.has(d) })),
      daBo: x.da_bo || [],
      lichSu: (ls || []).map((r) => ({ ...r, thang: thangNam(r.ky) }))
    };
  }
  var bo = (d, dong) => boDong(d.ky, dong, true);
  var layLai = (d, dong) => boDong(d.ky, dong, false);
  var guiThu2 = (d) => guiThu(d.ky ? d.ky.slice(0, 7) : "");
  var ketQua = (r) => r.ok ? r.thu ? "Gửi thử" : "Đã gửi" : "Lỗi";

  // src/chung/khung.js
  var B = () => window.BVAPP;
  var esc = (s) => B().esc(s);
  var toast = (m) => B().toast(m);
  var baoLoi = (e) => '<p class="mut">Lỗi: ' + esc(e && e.message || e) + "</p>";

  // src/chung/ung_dung.js
  var app = () => window.BVAPP;

  // src/bao_cao/giao_dien.js
  var O = null;
  var con = (o) => o && o.isConnected;
  async function ve(o) {
    if (o) O = o;
    if (!con(O)) return;
    if (!vaoDuoc(app().me)) {
      O.innerHTML = '<div class="card"><p class="mut">Chức năng dành cho quản trị.</p></div>';
      return;
    }
    const l = app().luot();
    O.innerHTML = '<div class="card"><p class="mut">Đang tải…</p></div>';
    let d;
    try {
      d = await nap();
    } catch (e) {
      if (l === app().luot() && con(O)) O.innerHTML = baoLoi(e);
      return;
    }
    if (l === app().luot() && con(O)) veBang(d);
  }
  function veBang(d) {
    const dong = (x) => `<li>${esc(x.replace(/^- /, ""))}</li>`;
    O.innerHTML = `<div class="qt-hai">
    <div class="card"><h3>Báo cáo tháng ${esc(d.thang)}</h3>
      <p class="mut">Gửi ông Hồng Chí Bình, Phòng KHĐT · ${d.daGuiLuc ? "Đã gửi " + esc(ngayGio(d.daGuiLuc)) : "Ngày gửi " + esc(d.ngayGui) + " 08:45"}</p>
      <div class="muc"><b>Công tác từ ${esc(d.tu)} đến ${esc(d.den)}</b></div><ul>${d.congViec.map(dong).join("")}</ul>
      <div class="muc"><b>Kế hoạch tháng ${esc(d.thangKH)}</b></div>
      <ul>${d.keHoach.map((x, i) => `<li>${esc(x.d.replace(/^- /, ""))}${x.chuyenTiep ? ` <span class="tag amb">Chuyển tiếp</span> <button class="sec" data-bo="${i}">Bỏ</button>` : ""}</li>`).join("")}</ul>
      ${d.daBo.length ? `<div class="muc"><b>Đã bỏ</b></div><ul>${d.daBo.map((x, i) => `<li class="mut">${esc(x.replace(/^- /, ""))} <button class="sec" data-ll="${i}">Lấy lại</button></li>`).join("")}</ul>` : ""}
      <div class="row"><button class="sec" id="bcnap">Tải lại</button><button class="sec" id="bcthu">Gửi thử</button></div></div>
    <div class="card"><h3>Lịch sử gửi</h3><table class="qt-bang"><thead><tr><th>Tháng</th><th>Lúc</th><th>Kết quả</th></tr></thead><tbody>${d.lichSu.map((r) => `<tr><td>${esc(r.thang)}</td><td>${esc(ngayGio(r.luc))}</td><td>${r.ok ? ketQua(r) : '<span class="tag red">Lỗi</span> ' + esc(r.loi || "")}</td></tr>`).join("") || '<tr><td colspan="3" class="mut">Không có.</td></tr>'}</tbody></table></div></div>`;
    const lam = (b, viec, bao) => {
      b.disabled = true;
      viec().then(() => {
        toast(bao);
        ve();
      }, (e) => {
        b.disabled = false;
        toast(e.message);
      });
    };
    O.querySelectorAll("[data-bo]").forEach((b) => b.onclick = (e) => lam(e.currentTarget, () => bo(d, d.keHoach[+b.dataset.bo].d), "Đã bỏ"));
    O.querySelectorAll("[data-ll]").forEach((b) => b.onclick = (e) => lam(e.currentTarget, () => layLai(d, d.daBo[+b.dataset.ll]), "Đã lấy lại"));
    O.querySelector("#bcnap").onclick = () => ve();
    O.querySelector("#bcthu").onclick = (e) => {
      if (confirm("Gửi thử bản này tới duylinhbl@gmail.com?")) lam(e.currentTarget, () => guiThu2(d), "Đã gửi thử");
    };
  }
  window.BAOCAO = { ve };
})();

// 2.2.1: khám app trên màn nhỏ theo vai người dùng, bằng máy chủ giả (không chạm dữ liệu thật).
// Chạy trên CI khi lời commit có "[kham]" (xem .github/workflows/kiem-thu.yml), hoặc tay: node tools/kham_man_nho.js [thư mục ảnh]
// In ra từng màn: chữ/khối tràn ngang, ô bấm nhỏ hơn 44px, chữ bị cắt, chữ nhỏ hơn 12px; kèm ảnh JPEG (dòng KMN_ANH, chia khúc).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { moTab } = require('../tests/trinh_duyet_gia.js');
const { RPC_QT } = require('../tests/quan_tri_gia.js');
const THU_MUC = process.argv[2] || '';
const ngay = d => new Date(Date.now() + d * 864e5).toISOString();
const VIEC = [
  { id: 'v1', tieu_de: 'Khám sức khỏe định kỳ cho công nhân nông trường Bà Rịa - Kampong Thom đợt 2 năm 2026', han: ngay(-2), trang_thai: 'dang_lam', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v2', tieu_de: 'Tổng hợp báo cáo chi phí tháng 12 gửi Tổng công ty', han: ngay(0.2), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v3', tieu_de: 'Sửa máy lạnh phòng Hành chính', han: ngay(1), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u1' },
  { id: 'v4', tieu_de: 'Rà soát hồ sơ nhân sự hết hạn hợp đồng quý I/2027 và đề xuất ký tiếp', han: ngay(2), trang_thai: 'cho_xac_nhan', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v5', tieu_de: 'Kiểm kê tài sản cố định cuối năm', han: ngay(20), trang_thai: 'dang_lam', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
];
const VAI = {
  quan_tri: { id: 'u1', ho_ten: 'Bùi Lê Duy Linh', chuc_vu: 'Trưởng phòng Tổ chức Hành chính', auth_id: 'a1', vai_tro: 'tchc', la_quan_tri: true, quyen: ['quan_tri', 'toan_vien', 'quan_ly_vat_tu', 'trinh_van_ban', 'xem_lich_cong_ty'], hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null },
  truong_khoa: { id: 'u1', ho_ten: 'Trần Văn Khám', chuc_vu: 'Trưởng khoa Khám bệnh', chuc_danh_ma: 'truong_khoa', auth_id: 'a1', vai_tro: 'nhan_vien', la_quan_tri: false, quyen: ['quan_ly_khoa', 'soan_vb_viec', 'xac_nhan_cong', 'cham_cong', 'ngay_le_cong'], hoat_dong: true, khoa_phong_id: 'k1', vat_tu: false, khoa_phong: { ten: 'KHOA KHÁM BỆNH' } },
  // 2.18.0: lãnh đạo phê văn bản đến.
  sep: { id: 'u2', ho_ten: 'Bùi Minh Quốc', chuc_vu: 'Phó Giám đốc', chuc_danh_ma: 'pho_giam_doc', auth_id: 'a1', vai_tro: 'nhan_vien', la_quan_tri: false, quyen: ['toan_vien', 'phe_van_ban'], hoat_dong: true, khoa_phong_id: null, vat_tu: false, khoa_phong: null },
  nhan_vien: { id: 'u1', ho_ten: 'Nguyễn Thị Kim Hằng', chuc_vu: 'Điều dưỡng', auth_id: 'a1', vai_tro: 'nhan_vien', la_quan_tri: false, quyen: [], hoat_dong: true, khoa_phong_id: null, vat_tu: false, khoa_phong: null },
};
// 2.9.0: việc giao cho cả khoa (không có người chủ trì) và một bản văn bản đã soạn cho việc đó, để chụp màn của trưởng khoa.
const VIEC_KHOA = { id: 'v6', tieu_de: 'Rà soát quy trình tiếp đón người bệnh tại khoa, báo cáo trước ngày 25/12', han: ngay(5), trang_thai: 'moi', nguoi_nhan: null, khoa_nhan: 'k1', khoa_nhan_ten: 'KHOA KHÁM BỆNH', la_nhan: true, nguoi_giao: 'u2' };
const NHAP_KHOA = [{ id: 'n1', viec_id: 'v6', nguoi_id: 'u1', ten_file: 'Bao cao - Ra soat quy trinh tiep don.docx', ve_viec: 'Báo cáo rà soát quy trình tiếp đón người bệnh', tao_luc: ngay(-0.1) }];
// 2.12.0: quản trị có 9 việc đến hạn trong 3 ngày (khối Sắp đến hạn sang trang 2) và 25 việc trong năm (bảng theo năm 2 trang).
const cuoiNam = new Date(new Date().getFullYear(), 11, 31, 12).getTime();
const VIEC_THEM = Array.from({ length: 20 }, (_, i) => ({ id: 'p' + i, tieu_de: ['Báo cáo an toàn bức xạ', 'Hợp đồng bảo trì thang máy', 'Đề xuất mua văn phòng phẩm', 'Lịch trực Tết', 'Hồ sơ PCCC'][i % 5] + ' (' + (i + 1) + ')',
  han: i < 5 ? ngay(0.3 + i * 0.4) : new Date(Math.min(Date.now() + (4 + i) * 864e5, cuoiNam)).toISOString(), trang_thai: i % 4 ? 'moi' : 'dang_lam', nguoi_nhan: 'u1', nguoi_giao: 'u2' }));
const TUY_VAI = { truong_khoa: { viec: [VIEC_KHOA, ...VIEC], viecMo: VIEC_KHOA, nhap: NHAP_KHOA, mo: 'v6', vbdViec: true }, quan_tri: { viec: [...VIEC, ...VIEC_THEM] }, sep: { vbdPhe: true } };
const MAN = [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 1280, height: 800 }];
// 2.7.5: thêm cỡ máy tính 1280px, chỉ chụp màn đăng nhập và màn chính của quản trị để so giao diện trên máy tính.
const MAN_HINH = { toi: 'Việc của tôi', giao: 'Tôi giao', moi: 'Giao việc', chitiet: 'Chi tiết việc', soanvb: 'Soạn văn bản từ việc', ct: 'Lịch công tác', lt: 'Lịch trực', np: 'Nghỉ phép', lx: 'Xem lịch trực', ls: 'Sửa lịch trực', li: 'In lịch trực', vbs: 'Soạn văn bản (tìm căn cứ)', cc: 'Chấm công', cco: 'Chấm công (sửa ô)', cclt: 'Làm thêm giờ', ccabc: 'Xét ABC', ccdm: 'Danh mục chấm công', tc: 'Tra cứu', vt: 'Vật tư', tb: 'Tin', tk: 'Tôi' };

// Khám một màn: chạy trong trang.
const kham = () => {
  const W = innerWidth, ds = [...document.querySelectorAll('body *')];
  const thay = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0; };
  const trongCuon = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) return true; } return false; };
  const ten = e => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' «' + (e.textContent || e.value || e.placeholder || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '»';
  const ngoai = [], nho = {}, cat = [];
  let chuNho = 0;
  for (const e of ds) {
    if (!thay(e)) continue;
    const r = e.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !trongCuon(e) && getComputedStyle(e).position !== 'fixed') ngoai.push(ten(e) + ' ' + Math.round(r.left) + '→' + Math.round(r.right));
    const bam = e.matches('button,a[href],input:not([type=hidden]),select,textarea,[role=tab],[data-id],[data-tb],[onclick],label[for]');
    if (bam && (r.height < 44 || r.width < 44) && !e.closest('nav') ) { const k = ten(e).replace(/«.*»/, '') + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); nho[k] = nho[k] || ten(e); }
    const s = getComputedStyle(e);
    if ((s.overflow === 'hidden' || s.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 2 && e.children.length === 0 && s.textOverflow !== 'ellipsis') cat.push(ten(e));
    if (e.children.length === 0 && (e.textContent || '').trim() && parseFloat(s.fontSize) < 12) chuNho++;
  }
  // Nút thanh dưới khám riêng: cả khối nút là chỗ bấm
  const nav = [...document.querySelectorAll('nav > button')].filter(thay).map(b => { const r = b.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); });
  return { tran: document.documentElement.scrollWidth - W, ngoai: ngoai.slice(0, 12), so_ngoai: ngoai.length, nho: Object.values(nho).length ? Object.entries(nho).slice(0, 15).map(([k]) => k) : [], so_nho: Object.keys(nho).length, cat: cat.slice(0, 8), chu_nho: chuNho, nav, chu: (document.querySelector('#nd') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300) };
};

const inAnh = async (p, ten) => {
  const buf = await p.screenshot({ fullPage: true, type: 'jpeg', quality: 50 });
  if (THU_MUC) { fs.mkdirSync(THU_MUC, { recursive: true }); fs.writeFileSync(path.join(THU_MUC, ten + '.jpg'), buf); }
  const b64 = buf.toString('base64'), K = 7000;
  for (let i = 0; i * K < b64.length; i++) console.log(`KMN_ANH ${ten} ${i} ${b64.slice(i * K, (i + 1) * K)}`);
  console.log(`KMN_ANH_HET ${ten} ${Math.ceil(b64.length / K)}`);
};

(async () => {
  const b = await chromium.launch();
  for (const man of MAN) {
    // Vai 1: người mở app lần đầu (chưa đăng nhập)
    { const { p, loi } = await moTab(b, VAI.nhan_vien, 'toi', true, { khach: true, man, viec: VIEC });
      await p.waitForSelector('#sdt', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400);
      console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai: 'khach', ten: 'dang_nhap', loi, ...(await p.evaluate(kham)) }));
      await inAnh(p, `${man.width}_khach_dang_nhap`); await p.close(); }
    // 2.9.0: máy tính chụp thêm màn giao việc và chi tiết việc; thêm vai trưởng khoa (nhận việc giao cho khoa, soạn văn bản).
    for (const vai of man.width >= 1000 ? ['quan_tri', 'truong_khoa', 'sep'] : ['quan_tri', 'nhan_vien', 'truong_khoa', 'sep']) {
      const tv = TUY_VAI[vai] || {};
      const { p, loi } = await moTab(b, VAI[vai], 'toi', true, { man, viec: tv.viec || VIEC, viecMo: tv.viecMo, nhap: tv.nhap, vbdPhe: tv.vbdPhe, vbdViec: tv.vbdViec, khoaToi: vai === 'quan_tri' ? 'PHÒNG TCHC' : undefined, coKy: vai === 'quan_tri' });
      await p.waitForTimeout(1800);
      const cac = vai === 'sep' ? ['vd', 'vdct', 'vdxem'] : vai === 'truong_khoa' ? ['toi', 'chitiet', 'soanvb', 'cc', 'cco', 'cclt', 'ccabc', 'ccdm'] : man.width >= 1000 ? ['toi', 'moi', 'chitiet', 'vd', 'vdct', 'vdxem', 'vdlich'] : vai === 'quan_tri' ? ['toi', 'giao', 'moi', 'chitiet', 'ct', 'lt', 'np', 'lx', 'ls', 'li', 'vbs', 'vd', 'vdct', 'vdxem', 'vdlich', 'tc', 'vt', 'tb', 'tk'] : ['toi', 'moi', 'chitiet', 'ct', 'lt', 'tc', 'tb', 'tk'];
      for (const t of cac) {
        if (t === 'chitiet') { await p.evaluate(() => window.BVAPP.veTab('toi')); await p.waitForTimeout(500); await p.evaluate(id => window.BVAPP.chiTiet(id), tv.mo || 'v1'); await p.waitForSelector('#lui', { timeout: 3000 }).catch(() => {}); }
        // 2.14.0: màn Nghỉ phép của quản trị (phòng TCHC), chọn tài xế Thực để hiện ca phải xếp lại.
        else if (t === 'np') { await p.evaluate(() => window.BVAPP.veTab('lt')); await p.waitForTimeout(800); const co = await p.$('#nghiphep'); if (!co) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Chưa có nút Nghỉ phép' })); continue; } await co.click(); await p.waitForSelector('#npng', { timeout: 3000 }).catch(() => {}); await p.selectOption('#npng', 'u5').catch(() => {}); await p.waitForTimeout(800); await p.selectOption('[data-npk$="|11|0"]', 'u7').catch(() => {}); await p.waitForTimeout(300); }
        // 2.15.0: ghi chú nghỉ phép trên màn Xem, màn Sửa (trên Hấp sấy, Viện phí) và bản in.
        else if (t === 'lx' || t === 'ls' || t === 'li') {
          await p.evaluate(() => window.BVAPP.veTab('lt')); await p.waitForTimeout(800);
          const nut = await p.$(t === 'ls' ? '[data-sua]' : '[data-xem]'); if (!nut) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Chưa có kỳ lịch' })); continue; }
          await nut.click(); await p.waitForTimeout(1000);
          if (t === 'li') {
            const pop = await Promise.all([p.waitForEvent('popup', { timeout: 4000 }), p.click('#in')]).then(r => r[0]).catch(() => null);
            if (!pop) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Không mở được bản in' })); continue; }
            await pop.setViewportSize({ width: 900, height: 1200 }).catch(() => {}); await pop.waitForTimeout(800);
            await inAnh(pop, `${man.width}_${vai}_${t}`); await pop.close().catch(() => {}); continue;
          }
        }
        // 2.15.0: màn Soạn văn bản, gõ ô tìm loại văn bản và ô tìm căn cứ.
        else if (t === 'vbs') {
          await p.evaluate(() => window.BVAPP.veTab('vb')); await p.waitForSelector('#vbmoi', { timeout: 4000 }).catch(() => {});
          if (!(await p.$('#vbmoi'))) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Chưa có màn Soạn văn bản' })); continue; }
          await p.click('#vbmoi'); await p.waitForSelector('#vbtimmau', { timeout: 3000 }).catch(() => {});
          await p.fill('#vbtimmau', 'to trinh').catch(() => {}); await p.fill('#vbtim', 'nd 30').catch(() => {}); await p.dispatchEvent('#vbtim', 'input').catch(() => {});
        }
        // 2.16.0: màn Chấm công: bảng tháng, sửa một ô, làm thêm giờ, xét ABC, danh mục (ngày lễ).
        else if (t.startsWith('cc')) {
          await p.evaluate(() => window.BVAPP.veTab('cc')); await p.waitForSelector('.ccb', { timeout: 4000 }).catch(() => {});
          if (!(await p.$('.ccb'))) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Chưa có màn Chấm công' })); continue; }
          if (t === 'cco') { await p.click('[data-o$="|2026-12-08"]').catch(() => {}); await p.waitForTimeout(400); }
          if (t === 'cclt' || t === 'ccabc' || t === 'ccdm') { await p.click(`[data-the="${t === 'cclt' ? 'lt' : t === 'ccabc' ? 'abc' : 'dm'}"]`).catch(() => {}); await p.waitForTimeout(600); }
        }
        // 2.18.0: màn Văn bản đến (người trình: Mới; lãnh đạo: Chờ phê) và chi tiết kèm form trình / phê.
        else if (t === 'vd' || t === 'vdct' || t === 'vdxem' || t === 'vdlich') {
          await p.evaluate(() => document.querySelectorAll('body > .vw').forEach(x => (x._dong ? x._dong() : x.remove())));
          await p.evaluate(() => window.BVAPP.veTab('vd')); await p.waitForSelector('.vbd-the', { timeout: 4000 }).catch(() => {});
          if (!(await p.$('.vbd-the'))) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Chưa có màn Văn bản đến' })); continue; }
          // 2.19.0: bấm dòng là mở ngay tệp (khung xem có Thông tin, Trình/Phê, Văn bản sau); vdct bấm Thông tin để chụp chi tiết.
          if (t === 'vdct' || t === 'vdxem') { await p.click('[data-vbd]').catch(() => {}); await p.waitForSelector('#vbdf .card', { timeout: 3000 }).catch(() => {}); }
          if (t === 'vdct') { await p.click('#vbdxtt').catch(() => {}); await p.waitForTimeout(300); }
          if (t === 'vdxem') { await p.waitForSelector('.vbd-trang canvas', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800); }
          if (t === 'vdlich') { await p.click('[data-the="lich"]').catch(() => {}); await p.waitForSelector('.lct-tep canvas', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1200); }
        }
        else if (t === 'soanvb') { const co = await p.$('#soanvb'); if (!co) { console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, khong_co: 'Chưa có nút Soạn văn bản' })); continue; } await co.click(); await p.waitForTimeout(1500); }
        else await p.evaluate(x => window.BVAPP.veTab(x), t);
        await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 0));
        console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai, ten: t, loi: loi.splice(0), ...(await p.evaluate(kham)) }));
        await inAnh(p, `${man.width}_${vai}_${t}`);
      }
      await p.close();
    }
    // 3.1.0: bảng điều khiển quản trị (máy tính): sửa người ngay trong ô bên phải, Bảng quyền có Cấp/Thu, Danh mục chức danh.
    if (man.width >= 1000) {
      const { p, loi } = await moTab(b, { ...VAI.quan_tri, id: 'u1' }, 'qt', true, { man, rpc: RPC_QT });
      await p.waitForSelector('.qt-luoi', { timeout: 8000 }).catch(() => {});
      for (const t of ['qtnd', 'qtbq', 'qtdm']) {
        if (t === 'qtnd') { await p.click('[data-qm="nd"]').catch(() => {}); await p.waitForTimeout(300); await p.click('[data-qn="u2"]').catch(() => {});
          await p.waitForSelector('#qtsua', { timeout: 3000 }).catch(() => {}); await p.click('#qtsua').catch(() => {}); await p.waitForSelector('#qtct #ndct', { timeout: 8000 }).catch(() => {}); }
        if (t === 'qtbq') { await p.click('[data-qm="bq"]').catch(() => {}); await p.waitForTimeout(300); await p.click('[data-qq="quan_ly_khoa"]').catch(() => {}); }
        if (t === 'qtdm') { await p.click('[data-qm="dm"]').catch(() => {}); await p.waitForSelector('#qtct #cdchon', { timeout: 4000 }).catch(() => {}); }
        await p.waitForTimeout(700); await p.evaluate(() => scrollTo(0, 0));
        console.log('KMN_KQ ' + JSON.stringify({ man: man.width, vai: 'quan_tri', ten: t, loi: loi.splice(0), ...(await p.evaluate(kham)) }));
        await inAnh(p, `${man.width}_quan_tri_${t}`);
      }
      await p.close();
    }
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

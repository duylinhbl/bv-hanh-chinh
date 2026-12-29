// Chụp ảnh màn hình cho slide tập huấn (máy chủ giả, dữ liệu thử, không chạm dữ liệu thật).
// In ảnh JPEG ra log (dòng TH_ANH, chia khúc) và vị trí các ô cần đánh số (dòng TH_KHUNG).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { gia, defers, BAN, LOAI, root } = require('../tests/trinh_duyet_gia.js');
const ngay = d => new Date(Date.now() + d * 864e5).toISOString();
const ND = {
  nv: { id: 'u1', ho_ten: 'Nguyễn Thị Mai', chuc_vu: 'Điều dưỡng', auth_id: 'a1', vai_tro: 'nhan_vien', la_quan_tri: false, quyen: [], hoat_dong: true, khoa_phong_id: 'k2', vat_tu: false, khoa_phong: { ten: 'KHOA NỘI' } },
  tk: { id: 'u1', ho_ten: 'Trần Văn Khám', chuc_vu: 'Trưởng khoa Khám bệnh', chuc_danh_ma: 'truong_khoa', auth_id: 'a1', vai_tro: 'truong_khoa', la_quan_tri: false, quyen: ['quan_ly_khoa', 'soan_vb_viec', 'xac_nhan_cong', 'cham_cong', 'ngay_le_cong', 'lap_don_vat_tu'], hoat_dong: true, khoa_phong_id: 'k1', vat_tu: true, khoa_phong: { ten: 'KHOA KHÁM BỆNH' } },
  qt: { id: 'u1', ho_ten: 'Bùi Lê Duy Linh', chuc_vu: 'Trưởng phòng Tổ chức Hành chính', auth_id: 'a1', vai_tro: 'tchc', la_quan_tri: true, quyen: ['quan_tri', 'toan_vien', 'quan_ly_vat_tu', 'trinh_van_ban', 'xem_lich_cong_ty'], hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null },
  sep: { id: 'u2', ho_ten: 'Bùi Minh Quốc', chuc_vu: 'Phó Giám đốc', chuc_danh_ma: 'pho_giam_doc', auth_id: 'a1', vai_tro: 'nhan_vien', la_quan_tri: false, quyen: ['toan_vien', 'phe_van_ban'], hoat_dong: true, khoa_phong_id: null, vat_tu: false, khoa_phong: null },
};
const VIEC_NV = [
  { id: 'v1', tieu_de: 'Kiểm tra cơ số thuốc tủ trực khoa Nội tháng 12', noi_dung: 'Đối chiếu sổ theo dõi, bổ sung thuốc thiếu.', han: ngay(-1), trang_thai: 'dang_lam', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v2', tieu_de: 'Nộp bảng tổng hợp chăm sóc người bệnh cấp I', han: ngay(0.25), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v3', tieu_de: 'Vệ sinh, khử khuẩn buồng bệnh số 3', han: ngay(1), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v4', tieu_de: 'Cập nhật danh sách người bệnh BHYT chuyển tuyến', han: ngay(3), trang_thai: 'dang_lam', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v5', tieu_de: 'Tập huấn phòng cháy chữa cháy khoa Nội', han: ngay(12), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
];
const VIEC_TK = [
  { id: 'v6', tieu_de: 'Rà soát quy trình tiếp đón người bệnh tại khoa, báo cáo trước ngày 31/12', han: ngay(4), trang_thai: 'moi', nguoi_nhan: null, khoa_nhan: 'k1', khoa_nhan_ten: 'KHOA KHÁM BỆNH', la_nhan: true, nguoi_giao: 'u2' },
  { id: 'v7', tieu_de: 'Báo cáo số lượt khám sức khỏe công nhân tháng 12', han: ngay(0.3), trang_thai: 'dang_lam', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
  { id: 'v8', tieu_de: 'Kiểm tra máy đo huyết áp phòng khám số 2', han: ngay(2), trang_thai: 'cho_xac_nhan', nguoi_nhan: 'u3', nguoi_giao: 'u1' },
  { id: 'v9', tieu_de: 'Lập dự trù văn phòng phẩm tháng 01/2027', han: ngay(6), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' },
];
const DB = {
  nv: [['u1', 'Nguyễn Thị Mai', 'Điều dưỡng'], ['u2', 'Lê Thị Phượng', 'Trưởng khoa Nội'], ['u3', 'Trần Thị Tua', 'Điều dưỡng']],
  tk: [['u1', 'Trần Văn Khám', 'Trưởng khoa Khám bệnh'], ['u2', 'Bùi Minh Quốc', 'Phó Giám đốc'], ['u3', 'Trần Thị Tua', 'Điều dưỡng']],
  qt: [['u1', 'Bùi Lê Duy Linh', 'Trưởng phòng TCHC'], ['u2', 'Bùi Minh Quốc', 'Phó Giám đốc'], ['u3', 'Lê Thanh Thảo', 'Chuyên viên']],
  sep: [['u1', 'Bùi Lê Duy Linh', 'Trưởng phòng TCHC'], ['u2', 'Bùi Minh Quốc', 'Phó Giám đốc']],
};
const NHAP_KHOA = [{ id: 'n1', viec_id: 'v6', nguoi_id: 'u1', ten_file: 'Bao cao - Ra soat quy trinh tiep don.docx', ve_viec: 'Báo cáo rà soát quy trình tiếp đón người bệnh', tao_luc: ngay(-0.1) }];

const DOI_TEN = [['Nguyễn Hữu Danh', 'Nguyễn Văn An'], ['Lại Thị Kim Hoàng', 'Lê Thị Bình'], ['Lê Thị Mỹ Hạnh', 'Phạm Thị Cúc'], ['Phan Trần Thông', 'Trần Văn Dũng'], ['Võ Minh Hoàng', 'Hồ Văn Em'], ['Bác sĩ Hợp Đồng', 'Đỗ Văn Phúc'],
  ['Võ Thành Thực', 'Lý Văn Hải'], ['Trần Nhật Nam', 'Đặng Văn Sơn'], ['Nguyễn Văn Lộc', 'Mai Văn Tâm'], ['Lê Thanh Thảo', 'Ngô Thị Hoa'], ['Nguyễn Văn Thử', 'Nguyễn Văn Bảy'], ['Trần Thị Tua', 'Trần Thị Tư'], ['Lê Nghỉ', 'Lê Văn Tám'],
  ["KY={id:'ky1',thang:'2099-01-01'", "KY={id:'ky1',thang:'2027-01-01'"], ['Thực', 'Hải'], ['Lộc', 'Tâm'], ['phụ Nam', 'phụ Sơn'], ['chính Nam', 'chính Sơn']];
const LICH = [
  { id: 'e1', ngay: '2026-12-28', gio_bd: '07:30', gio_kt: '08:30', noi_dung: 'Giao ban Ban Giám đốc', dia_diem: 'Phòng họp tầng 2', toan_vien: false },
  { id: 'e2', ngay: '2026-12-30', gio_bd: '14:00', gio_kt: '16:00', noi_dung: 'Kiểm tra công tác chống nhiễm khuẩn các khoa lâm sàng', dia_diem: 'Các khoa lâm sàng', toan_vien: false },
  { id: 'e3', ngay: '2026-12-31', gio_bd: '07:00', gio_kt: '11:00', noi_dung: 'Khám sức khỏe định kỳ công nhân nông trường', dia_diem: 'Khoa Khám bệnh', toan_vien: false },
  { id: 'e4', ngay: '2027-01-02', gio_bd: '07:45', gio_kt: '09:00', noi_dung: 'Họp chuẩn bị Hội nghị người lao động năm 2027', dia_diem: 'Hội trường', toan_vien: true },
  { id: 'e5', ngay: '2027-01-03', gio_bd: '08:00', gio_kt: '10:00', noi_dung: 'Trực Tết Dương lịch, Ban Giám đốc đi kiểm tra các khoa', dia_diem: 'Các khoa', toan_vien: false },
  { id: 'e6', ngay: '2026-12-29', gio_bd: '14:00', gio_kt: '15:00', noi_dung: 'Tập huấn sử dụng app Quản lý hành chính', dia_diem: 'Hội trường', toan_vien: true }];
async function mo(b, vai, hash, tuy = {}) {
  const me = ND[vai], db = DB[vai].map(([id, ho_ten, chuc_vu]) => ({ id, ho_ten, chuc_vu }));
  const man = tuy.man || { width: 390, height: 844 };
  const p = await b.newPage({ viewport: man, deviceScaleFactor: tuy.dsf || 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const push = tuy.push || 'bat';
  await p.addInitScript(m => {
    try {
      Object.defineProperty(Notification, 'permission', { get: () => m === 'bat' ? 'granted' : 'default' });
      Notification.requestPermission = async () => 'granted';
      const reg = { pushManager: { getSubscription: async () => m === 'bat' ? { endpoint: 'x', toJSON() { return { endpoint: 'x', keys: {} }; } } : null, subscribe: async () => ({ toJSON() { return {}; } }) } };
      navigator.serviceWorker.register = async () => reg;
      Object.defineProperty(navigator.serviceWorker, 'ready', { get: () => Promise.resolve(reg) });
    } catch (_) {}
  }, push);
  let script = gia(me, true, { viec: tuy.viec, viecMo: tuy.viecMo, nhap: tuy.nhap, vbdPhe: tuy.vbdPhe, vbdViec: tuy.vbdViec, coKy: tuy.coKy, khoaToi: tuy.khoaToi, khach: tuy.khach, xepLich: vai === 'qt' });
  script = script.replace('const BANG={', 'const BANG={danh_ba:' + JSON.stringify(db) + ',');
  for (const [a, c] of DOI_TEN) script = script.split(a).join(c);
  script = script.replace("lich_ct_mo')return{data:{quyen:true,ev:[]", "lich_ct_mo')return{data:{quyen:" + (vai === 'qt') + ",ev:" + JSON.stringify(LICH));
  const html = `<!doctype html><html><head><link rel="stylesheet" href="style.min.css"><style>#toast{display:none!important}</style></head><body><div id="app"></div><div id="toast"></div>
    <script>${script}</script>${defers.map(f => `<script defer src="${f}?v=${BAN}"></script>`).join('')}</body></html>`;
  await p.route('https://app.test/**', r => { const u = new URL(r.request().url()); const f = u.pathname.slice(1);
    if (!f) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    const fp = path.join(root, f); return fs.existsSync(fp) ? r.fulfill({ contentType: LOAI[f.split('.').pop()] || 'text/plain', body: fs.readFileSync(fp) }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('https://app.test/');
  if (!tuy.khach) await p.evaluate(([m, d]) => { localStorage.setItem('sb-x-auth-token', '{"user":{"id":"a1"}}'); localStorage.setItem('bv_danhba_v1', JSON.stringify(d));
    localStorage.setItem('bv_khoi_v1', JSON.stringify({ uid: 'a1', me: m, viec: [], ph: [], dem: 0 })); }, [me, db]);
  await p.goto('https://app.test/#' + hash); await p.reload();
  await p.waitForTimeout(1800);
  return p;
}
const tab = async (p, t) => { await p.evaluate(x => window.BVAPP.veTab(x), t); await p.waitForTimeout(1000); };
const bam = async (p, sel) => { await p.click(sel, { timeout: 3000 }).catch(e => console.log('TH_LOI bam', sel, e.message.slice(0, 80))); await p.waitForTimeout(700); };
const cuonToi = async (p, sel, tren = 70) => { await p.evaluate(([s, t]) => { const e = document.querySelector(s); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - t); }, [sel, tren]); await p.waitForTimeout(400); };

async function chup(p, ten, khung = []) {
  const k = await p.evaluate(ds => ds.map(s => { const e = typeof s === 'string' ? document.querySelector(s) : [...document.querySelectorAll(s[0])].find(x => x.textContent.includes(s[1]));
    if (!e) return null; const r = e.getBoundingClientRect(); return { s: typeof s === 'string' ? s : s.join(':'), x: r.left, y: r.top, w: r.width, h: r.height }; }), khung);
  const vp = p.viewportSize();
  console.log('TH_KHUNG ' + JSON.stringify({ ten, vp, k }));
  const buf = await p.screenshot({ type: 'jpeg', quality: 88 });
  const b64 = buf.toString('base64'), K = 8000;
  for (let i = 0; i * K < b64.length; i++) console.log(`TH_ANH ${ten} ${i} ${b64.slice(i * K, (i + 1) * K)}`);
}

(async () => {
  const b = await chromium.launch();
  const lam = async (ten, f) => { try { await f(); } catch (e) { console.log('TH_LOI', ten, e.message.slice(0, 200)); } };
  // 1. Đăng nhập
  await lam('dang_nhap', async () => { const p = await mo(b, 'nv', 'toi', { khach: true }); await p.waitForSelector('#sdt', { timeout: 5000 }).catch(() => {});
    await p.fill('#sdt', '0909 123 456').catch(() => {}); await chup(p, '01_dang_nhap', ['#sdt', '#mk', ['button', 'Đăng nhập']]); await p.close(); });
  // 2. Bật thông báo (màn Tôi, chưa bật)
  await lam('bat_tb', async () => { const p = await mo(b, 'nv', 'toi', { push: 'tat', viec: VIEC_NV }); await chup(p, '02_viec_chua_bat_tb', ['#bpush']);
    await tab(p, 'tk'); await chup(p, '03_toi_bat_tb', ['#bp', '#nd h3']); await p.close(); });
  // 3. Nhân viên: màn chính, chi tiết, cập nhật, tự giao, tin, lịch, trực, đổi trực, tra cứu
  await lam('nv', async () => {
    const p = await mo(b, 'nv', 'toi', { viec: VIEC_NV, viecMo: VIEC_NV[0] });
    await chup(p, '04_viec_cua_toi', ['nav', 'header', ['nav button', 'Giao'], ['nav button', 'Tin']]);
    await p.evaluate(() => window.BVAPP.chiTiet('v1')); await p.waitForSelector('#lui', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(800);
    await chup(p, '05_chi_tiet_viec', ['#xgh']);
    await p.selectOption('#st', 'cho_xac_nhan').catch(() => {}); await p.fill('#gc', 'Đã đối chiếu sổ, bổ sung 2 loại thuốc thiếu.').catch(() => {});
    await cuonToi(p, '#st', 140); await chup(p, '06_cap_nhat_tien_do', ['#st', '#gc', '#dk', '#gui']);
    await tab(p, 'moi'); await p.fill('#tt', 'Chuẩn bị hồ sơ bàn giao ca trực Tết').catch(() => {}); await p.fill('#ms', 'Sắp xếp hồ sơ, kiểm tra thuốc và dụng cụ trước ngày 31/12.').catch(() => {});
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    await chup(p, '07_giao_viec_tu_giao', ['#tt', '#ms', '#nn', '#han']);
    await cuonToi(p, '#g', 500); await chup(p, '08_giao_viec_nut', ['#g']);
    await tab(p, 'tb'); await chup(p, '09_tin', [['.card', 'Họp giao ban']]);
    await bam(p, 'text=Họp giao ban'); await chup(p, '10_tin_chi_tiet', []);
    await tab(p, 'ct'); await chup(p, '11_lich_cong_tac', []);
    await p.evaluate(() => scrollTo(0, 420)); await p.waitForTimeout(300); await chup(p, '11b_lich_cong_tac_tuan', []);
    await tab(p, 'lt'); await cuonToi(p, '[data-dt]', 200); await chup(p, '12_lich_truc', ['[data-dt]']);
    await bam(p, '[data-dt]'); await p.fill('#nq', 'Tư').catch(() => {}); await p.dispatchEvent('#nq', 'input').catch(() => {}); await p.waitForTimeout(500);
    await p.fill('#ld', 'Bận việc gia đình').catch(() => {});
    await chup(p, '13_doi_truc', ['#nq', '#nb', '#cb', '#ld', '#gd']);
    await tab(p, 'tc'); await chup(p, '14_tra_cuu', []);
    await tab(p, 'tk'); await chup(p, '15_toi', []);
    await p.close();
  });
  // 4. Trưởng khoa
  await lam('tk', async () => {
    const p = await mo(b, 'tk', 'toi', { viec: VIEC_TK, viecMo: VIEC_TK[0], nhap: NHAP_KHOA, vbdViec: true, coKy: true });
    await chup(p, '20_tk_viec', []);
    await tab(p, 'giao'); await chup(p, '21_tk_toi_giao', []);
    await tab(p, 'moi'); await p.fill('#tt', 'Kiểm tra hồ sơ khám sức khỏe').catch(() => {});
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await chup(p, '22_tk_giao_viec', ['#tt', '#ms', '#nn']);
    await p.evaluate(() => scrollTo(0, 380)); await p.waitForTimeout(300); await chup(p, '22b_tk_giao_viec_duoi', []);
    await cuonToi(p, '#tt', -300); await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(x => /Giao cho/.test(x.textContent)); if (l) scrollTo(0, l.getBoundingClientRect().top + scrollY - 120); }); await p.waitForTimeout(400);
    await tab(p, 'toi'); await p.evaluate(() => window.BVAPP.chiTiet('v6')); await p.waitForTimeout(1200);
    await chup(p, '25_tk_viec_khoa', ['#soanvb']);
    await bam(p, '#soanvb'); await p.waitForTimeout(800); await chup(p, '26_tk_soan_vb', []);
    await tab(p, 'lt'); await chup(p, '27_tk_truc', ['#nghiphep', ['button', 'Duyệt']]); await cuonToi(p, '#nghiphep', 520); await chup(p, '27b_tk_nut_nghi_phep', ['#nghiphep']);
    await bam(p, '#nghiphep'); await p.selectOption('#npng', 'u3').catch(() => {}); await p.waitForTimeout(500); await p.fill('#npld', 'Việc gia đình').catch(() => {});
    await chup(p, '28_tk_nghi_phep', ['#npng']);
    await tab(p, 'vt'); await chup(p, '29_tk_vat_tu', []);
    await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(300); await chup(p, '29b_tk_vat_tu_duoi', []);
    await p.evaluate(() => scrollTo(0, 0));
    await tab(p, 'tk'); await cuonToi(p, '.tkn', 90); await chup(p, '34_tk_toi_chuc_nang', ['#vbds', '#ccds', '#ra']);
    await tab(p, 'cc'); await p.waitForSelector('.ccb', { timeout: 4000 }).catch(() => {}); await chup(p, '30_tk_cham_cong', ['.ccb']);
    await bam(p, '[data-o$="|2026-12-08"]'); await chup(p, '31_tk_cham_cong_sua_o', [['button', 'Đóng'], ['button', 'B1/2'], ['button', 'TC']]);
    await p.keyboard.press('Escape').catch(() => {}); await tab(p, 'cc'); await p.waitForSelector('.ccb', { timeout: 4000 }).catch(() => {});
    await bam(p, '[data-the="lt"]'); await chup(p, '32_tk_lam_them', []);
    await bam(p, '[data-the="abc"]'); await chup(p, '33_tk_abc', []);
    await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(300); await chup(p, '33b_tk_abc_duoi', []);
    await p.close();
  });
  // 5. Trưởng khoa trên máy tính: chấm công
  await lam('tk_mt', async () => {
    const p = await mo(b, 'tk', 'toi', { viec: VIEC_TK, man: { width: 1366, height: 768 }, dsf: 1.5 });
    await chup(p, '40_mt_tk_viec', []);
    await tab(p, 'cc'); await p.waitForSelector('.ccb', { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500); await chup(p, '41_mt_cham_cong', []);
    await bam(p, '[data-the="abc"]'); await chup(p, '42_mt_abc', []);
    await p.close();
  });
  // 6. Văn bản đến: TCHC trình, lãnh đạo phê
  await lam('vbd', async () => {
    const p = await mo(b, 'qt', 'toi', { viec: VIEC_NV.slice(0, 3) });
    await chup(p, '50_qt_viec', ['header']);
    await tab(p, 'vd'); await p.waitForSelector('.vbd-the', { timeout: 4000 }).catch(() => {}); await chup(p, '51_vbd_moi', []);
    await bam(p, '[data-vbd]'); await p.waitForSelector('#vbdf .card', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(1500); await chup(p, '52_vbd_xem_tep', []);
    await bam(p, '#vbdxtt'); await chup(p, '53_vbd_thong_tin', []);
    await p.close();
    const q = await mo(b, 'sep', 'toi', { vbdPhe: true });
    await tab(q, 'vd'); await q.waitForSelector('.vbd-the', { timeout: 4000 }).catch(() => {}); await chup(q, '54_sep_cho_phe', []);
    await bam(q, '[data-vbd]'); await q.waitForTimeout(1500); await chup(q, '55_sep_xem', []);
    await q.close();
  });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

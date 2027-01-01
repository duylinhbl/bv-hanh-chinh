// 3.0.0: màn Bảng điều khiển quản trị mở trên TRÌNH DUYỆT THẬT: máy tính, đủ mục, bấm người/quyền, sửa; điện thoại và nhân viên không vào.
// 3.1.0: một chỗ phân quyền trên máy tính: sửa người ngay trong ô bên phải, cấp/thu từng người ở Bảng quyền, mục Danh mục.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua quan_tri_man: chưa cài playwright'); process.exit(0); }
const { moTab } = require('./trinh_duyet_gia.js');
const { QT, RPC_QT } = require('./quan_tri_gia.js');
const MAY = { width: 1366, height: 860 };

(async () => {
  const b = await chromium.launch();
  const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', quyen: ['quan_tri'], hoat_dong: true, khoa_phong_id: 'k1' };
  const { p, loi } = await moTab(b, me, 'qt', true, { man: MAY, rpc: RPC_QT });
  await p.waitForSelector('.qt-luoi', { timeout: 8000 });
  kiem(await p.$('nav button[data-t="qt"]') !== null && await p.isVisible('nav button[data-t="qt"]'), 'máy tính: thanh bên có mục Quản trị');
  const tq = await p.textContent('#qtnd');
  kiem(/Người đang làm/.test(tq) && /Chưa có tài khoản/.test(tq) && /1\/2/.test(tq), 'Tổng quan: số người, chưa tài khoản, kiểm thử đêm');
  kiem(/Kiểm thử đêm chưa đạt/.test(tq) && /E2 BGĐ/.test(tq), 'Tổng quan: mục cần xem nêu kiểm thử chưa đạt');
  await p.click('[data-qd="chuaTK"]'); await p.waitForTimeout(200);
  kiem((await p.$$('[data-qn]')).length === 1 && /Trần Thị Chưa/.test(await p.textContent('#qtnd')), 'bấm "chưa có tài khoản": sang Người dùng, đã lọc đúng');
  await p.uncheck('#qtctk'); await p.waitForTimeout(200);
  await p.click('[data-qn="u1"]'); await p.waitForSelector('#qtsua', { timeout: 3000 });
  const ct = await p.textContent('#qtct');
  kiem(/Xếp lịch trực/.test(ct) && /Cấp thêm/.test(ct) && /3\.0\.0: cấp bù/.test(ct), 'chi tiết người: quyền kèm nguồn, lịch sử cấp');
  await p.click('[data-qm="bq"]'); await p.waitForTimeout(200);
  kiem(/Mặc định theo chức danh/.test(await p.textContent('#qtnd')) && /Trưởng khoa/.test(await p.textContent('#qtnd')), 'Bảng quyền: nhóm, chức danh mặc định');
  await p.click('[data-qq="quan_ly_khoa"]'); await p.waitForTimeout(200);
  kiem(/Trần Thị Chưa/.test(await p.textContent('#qtqn')) && /Mặc định/.test(await p.textContent('#qtqn')), 'bấm quyền: ai đang có và nguồn');
  // 1.1.0: mục Báo cáo (báo cáo tháng gửi Công ty): xem trước, dòng chuyển tiếp có nút Bỏ, dòng đã bỏ có nút Lấy lại.
  await p.click('[data-qm="bc"]'); await p.waitForSelector('#qtbc [data-bo]', { timeout: 5000 }).catch(() => {});
  const bc = await p.textContent('#qtnd');
  kiem(/Báo cáo tháng 12\/2026/.test(bc) && /Ngày gửi 04\/01\/2027/.test(bc) && /Tổ chức hội nghị Người lao động/.test(bc) && /Kế hoạch tháng 01\/2027/.test(bc), 'Báo cáo: xem trước kỳ, ngày gửi, công tác, kế hoạch');
  kiem((await p.$$('#qtbc [data-bo]')).length === 1 && (await p.$$('#qtbc [data-ll]')).length === 1 && /Chuyển tiếp/.test(bc) && /Đã bỏ/.test(bc), 'Báo cáo: dòng chuyển tiếp có Bỏ, dòng đã bỏ có Lấy lại');
  await p.click('#qtbc [data-bo]'); await p.waitForTimeout(400);
  const tb = await p.evaluate(() => (window.TS || []).filter(x => x[0] === 'bc_thang_bo_dong').map(x => x[1]));
  kiem(tb.length === 1 && tb[0].p_ky === '2026-12-01' && tb[0].p_bo === true && /100 giường/.test(tb[0].p_dong), 'Bỏ: ghi đúng kỳ, đúng dòng');
  kiem((await p.evaluate(() => (window.FN || []).every(x => x && x.dry === true))), 'mở mục Báo cáo chỉ xem trước, không gửi');
  await p.click('[data-qm="ht"]'); await p.waitForTimeout(200);
  const ht = await p.textContent('#qtnd');
  kiem(/Lỗi phần mềm 7 ngày/.test(ht) && /Lỗi thử/.test(ht) && /3 MB/.test(ht), 'Hệ thống: lỗi app, sao lưu');
  await p.click('[data-qm="nd"]'); await p.waitForTimeout(200); await p.click('[data-qn="u1"]'); await p.waitForSelector('#qtsua');
  await p.click('#qtsua'); await p.waitForSelector('#qtct #ndct', { timeout: 8000 });
  kiem(await p.$('.qt') !== null && /Nguyễn Văn Thử/.test(await p.textContent('#qtct #ndct')) && !/Người dùng và phân quyền/.test(await p.textContent('#nd')),
    '3.1.0 nút Sửa: khung sửa mở ngay trong bảng điều khiển, đúng người');
  p.on('dialog', d => d.accept());
  await p.click('[data-qm="bq"]'); await p.waitForTimeout(200); await p.click('[data-qq="xep_lich_truc"]'); await p.waitForTimeout(200);
  await p.selectOption('#qtcapn', 'u2'); await p.click('#qtcap'); await p.waitForTimeout(600);
  const ts = await p.evaluate(() => (window.TS || []).filter(x => x[0] === 'luu_nguoi_dung').map(x => x[1]));
  const q1 = ts[0] && ts[0].p_quyen.map(x => x.ma).sort().join();
  kiem(ts.length === 1 && ts[0].p_id === 'u2' && q1 === 'quan_ly_khoa,xep_lich_truc' && ts[0].p_chuc_danh === 'truong_khoa',
    '3.1.0 Bảng quyền, Cấp: lưu đúng người, thêm quyền, giữ quyền đang có' + (ts[0] ? ' (' + q1 + ')' : ''));
  await p.click('[data-qq="quan_ly_khoa"]'); await p.waitForTimeout(200); await p.click('[data-thu="u2"]'); await p.waitForTimeout(600);
  const ts2 = await p.evaluate(() => (window.TS || []).filter(x => x[0] === 'luu_nguoi_dung').map(x => x[1]));
  kiem(ts2.length === 2 && ts2[1].p_id === 'u2' && !ts2[1].p_quyen.some(x => x.ma === 'quan_ly_khoa'), '3.1.0 Bảng quyền, Thu: bỏ quyền của đúng người');
  await p.click('[data-qm="dm"]'); await p.waitForSelector('#qtct #cdchon', { timeout: 3000 }).catch(() => {});
  kiem(/Quyền mặc định/.test(await p.textContent('#qtct')) && await p.$('#cdluu') !== null, '3.1.0 Danh mục: chức danh và quyền mặc định sửa ngay trong bảng điều khiển');
  const g = await p.evaluate(() => GOI);
  kiem(g.filter(x => x === 'rpc:quan_tri_mo').length >= 1 && !g.some(x => /^from:(nguoi_dung_quyen|loi_app|sao_luu_log)/.test(x)), 'mở bằng hàm gộp quan_tri_mo, không hỏi lẻ bảng');
  kiem(loi.length === 0, 'không có lỗi JS' + (loi.length ? ': ' + loi[0] : ''));
  await p.close();

  // 3.1.1 (lỗi anh Linh 31/12 "Cannot set properties of null (setting 'innerHTML')"): khung sửa đang nạp mà rời mục, rời màn
  // thì khung sửa bỏ qua, không vẽ lỗi đè lên màn đang xem.
  const cham = { ...RPC_QT, nguoi_dung_ds: { ...RPC_QT.nguoi_dung_ds, tre: 800 } };
  const r4 = await moTab(b, me, 'qt', true, { man: MAY, rpc: cham });
  await r4.p.waitForSelector('.qt-luoi', { timeout: 8000 });
  await r4.p.click('[data-qm="dm"]'); await r4.p.waitForTimeout(50); await r4.p.click('[data-qm="ht"]'); await r4.p.waitForTimeout(1500);
  const ht4 = await r4.p.textContent('#nd');
  kiem(/Lỗi phần mềm 7 ngày/.test(ht4) && !/Cannot set properties|Lỗi:/.test(ht4), 'rời mục Danh mục khi khung sửa đang nạp: mục Hệ thống vẫn hiện đúng');
  await r4.p.click('[data-qm="nd"]'); await r4.p.click('[data-qn="u2"]'); await r4.p.click('#qtsua'); await r4.p.waitForTimeout(50);
  await r4.p.evaluate(() => window.BVAPP.veTab('tb')); await r4.p.waitForTimeout(1500);
  kiem(!/Cannot set properties|Bảng điều khiển/.test(await r4.p.textContent('#nd')), 'rời bảng điều khiển khi khung sửa đang nạp: màn khác không bị vẽ đè, không báo lỗi');
  kiem(r4.loi.length === 0, 'không có lỗi JS khi rời giữa chừng' + (r4.loi.length ? ': ' + r4.loi[0] : ''));
  await r4.p.close();

  // Điện thoại: không có mục, mở thẳng thì báo chỉ dùng trên máy tính
  const r2 = await moTab(b, me, 'qt', true, { rpc: { quan_tri_mo: QT } });
  await r2.p.waitForSelector('#nd .card', { timeout: 8000 });
  kiem(!(await r2.p.isVisible('nav button[data-t="qt"]').catch(() => false)), 'điện thoại: không hiện mục Quản trị');
  kiem(/Chỉ dùng trên máy tính/.test(await r2.p.textContent('#nd')), 'điện thoại mở thẳng: báo chỉ dùng trên máy tính');
  await r2.p.close();

  // Nhân viên không có quyền Quản trị: không có mục, mở thẳng thì về màn Việc
  const nv = { ...me, quyen: ['xep_lich_truc'] };
  const r3 = await moTab(b, nv, 'qt', true, { man: MAY, rpc: { quan_tri_mo: QT } });
  await r3.p.waitForSelector('#nd', { timeout: 8000 }); await r3.p.waitForTimeout(1500);
  kiem(await r3.p.$('nav button[data-t="qt"]') === null && await r3.p.$('.qt') === null, 'không có quyền Quản trị: không thấy, không mở được');
  await r3.p.close();
  await b.close();
  ket('quan_tri_man');
})().catch(e => { console.log('✗ lỗi chạy: ' + e.message); process.exit(1); });

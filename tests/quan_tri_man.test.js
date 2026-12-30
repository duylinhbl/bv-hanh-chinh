// 3.0.0: màn Bảng điều khiển quản trị mở trên TRÌNH DUYỆT THẬT: máy tính, đủ 4 mục, bấm người/quyền, mở màn sửa; điện thoại và nhân viên không vào.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua quan_tri_man: chưa cài playwright'); process.exit(0); }
const { moTab } = require('./trinh_duyet_gia.js');
const QT = { data: { luc: new Date().toISOString(), so_bang: 89,
  ds: { nguoi: [
      { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', hoat_dong: true, chuc_danh_ma: 'nhan_vien', khoa_phong_id: 'k1', quyen: ['quan_tri', 'xep_lich_truc'] },
      { id: 'u2', ho_ten: 'Trần Thị Chưa', auth_id: null, hoat_dong: true, chuc_danh_ma: 'truong_khoa', khoa_phong_id: 'k2', quyen: ['quan_ly_khoa'] }],
    quyen: [{ ma: 'quan_tri', ten: 'Quản trị hệ thống', nhom: 'Hệ thống' }, { ma: 'quan_ly_khoa', ten: 'Điều hành khoa/phòng', nhom: 'Điều hành, thông báo', theo_khoa: true },
      { ma: 'xep_lich_truc', ten: 'Xếp lịch trực', nhom: 'Lịch trực, nghỉ' }],
    chuc_danh: [{ ma: 'nhan_vien', ten: 'Nhân viên', quyen: [] }, { ma: 'truong_khoa', ten: 'Trưởng khoa', quyen: ['quan_ly_khoa'] }],
    khoa: [{ id: 'k1', ten: 'PHÒNG TCHC' }, { id: 'k2', ten: 'KHOA NỘI' }], phan_he: [], nghe_nghiep: [] },
  cap: [{ id: 1, nguoi: 'u1', ma: 'xep_lich_truc', cap: true, cap_luc: '2026-12-30T01:00:00Z', ghi_chu: '3.0.0: cấp bù' }],
  push: ['u1'], loi: [{ id: 1, luc: new Date().toISOString(), nguoi: 'Nguyễn Văn Thử', man: 'lt', thong_diep: 'Lỗi thử', so_lan: 2, ver: '3.0.0' }],
  sao_luu: [{ luc: new Date().toISOString(), ok: true, so_bang: 89, so_dong: 1000, so_tep: 10, byte: 3e6 }],
  kiem_thu: [{ luc: new Date().toISOString(), ten: 'A1 RLS', dat: true }, { luc: new Date().toISOString(), ten: 'E2 BGĐ', dat: false, chi_tiet: 'sai' }] }, error: null };
const MAY = { width: 1366, height: 860 };

(async () => {
  const b = await chromium.launch();
  const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', quyen: ['quan_tri'], hoat_dong: true, khoa_phong_id: 'k1' };
  const { p, loi } = await moTab(b, me, 'qt', true, { man: MAY, rpc: { quan_tri_mo: QT } });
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
  await p.click('[data-qm="ht"]'); await p.waitForTimeout(200);
  const ht = await p.textContent('#qtnd');
  kiem(/Lỗi phần mềm 7 ngày/.test(ht) && /Lỗi thử/.test(ht) && /3 MB/.test(ht), 'Hệ thống: lỗi app, sao lưu');
  await p.click('[data-qm="nd"]'); await p.waitForTimeout(200); await p.click('[data-qn="u1"]'); await p.waitForSelector('#qtsua');
  await p.click('#qtsua'); await p.waitForSelector('#ndct', { timeout: 8000 });
  kiem(/Người dùng và phân quyền/.test(await p.textContent('#nd')), 'nút Sửa: mở màn Người dùng và phân quyền đúng người');
  const g = await p.evaluate(() => GOI);
  kiem(g.filter(x => x === 'rpc:quan_tri_mo').length >= 1 && !g.some(x => /^from:(nguoi_dung_quyen|loi_app|sao_luu_log)/.test(x)), 'mở bằng hàm gộp quan_tri_mo, không hỏi lẻ bảng');
  kiem(loi.length === 0, 'không có lỗi JS' + (loi.length ? ': ' + loi[0] : ''));
  await p.close();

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

// 2.4.1 — Màn "Nhóm tua trực" mở trên TRÌNH DUYỆT THẬT và bấm hết các nút.
// Vì sao phải có bài này: 2.4.0 ra với hai lỗi chỉ lộ lúc chạy, bài kiểm tĩnh không thấy —
// nút Quay lại gắn sai, và $$('[data-tv]').map (NodeList không có .map) làm trắng màn
// trên máy chị Thu Hương. Lớp nghiệp vụ kiểm bằng node là đủ cho luật, không đủ cho DOM.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua nhom_tua: chưa cài playwright'); process.exit(0); }
const { moTab } = require('./trinh_duyet_gia.js');

(async () => {
  const b = await chromium.launch();
  const me = { id: 'u1', ho_ten: 'Nguyễn Thu Hương', auth_id: 'a1', vai_tro: 'truong_khoa',
    quyen: ['quan_ly_khoa'], hoat_dong: true, khoa_phong_id: 'k1', khoa_phong: { ten: 'KHOA KHÁM BỆNH' } };

  // Trưởng khoa: thấy nút, mở được màn
  const { p, loi } = await moTab(b, me, 'lt', true, { xepLich: false });
  await p.waitForSelector('#nhomtua', { timeout: 8000 });
  kiem(true, 'trưởng khoa thấy nút "Nhóm tua trực" ở màn Lịch trực');

  await p.click('#nhomtua');
  await p.waitForSelector('[data-tn]', { timeout: 8000 });
  const chu = await p.textContent('#nd');
  kiem(/Trực chính/.test(chu), 'màn hiện vị trí trực của khoa mình');
  kiem(!/Sản/.test(chu), 'KHÔNG hiện vị trí trực của khoa khác');
  kiem(/N1/.test(chu), 'hiện nhóm tua đang có');

  // Sửa nhóm: mở form, đủ ô chọn người
  await p.click('[data-sn]');
  await p.waitForSelector('#ntn', { timeout: 8000 });
  const soO = await p.$$eval('[data-tv]', e => e.length);
  kiem(soO === 2, 'form mở đúng số ô bằng số người một ca (2)');
  const ten = await p.inputValue('#ntn');
  kiem(ten === 'N1', 'form điền sẵn tên nhóm đang sửa');
  const nguoi = await p.$$eval('[data-tv]:first-of-type option', o => o.map(x => x.textContent));
  kiem(!nguoi.some(t => /Lê Nghỉ/.test(t)), 'người đang để "không xếp trực" không có trong ô chọn');

  // Bấm Lưu — đây chính là chỗ vỡ ở 2.4.0
  await p.selectOption('[data-tv="0"]', { index: 1 });
  await p.click('#nluu');
  await p.waitForTimeout(600);
  kiem(loi.length === 0, 'bấm Lưu không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));
  const sauLuu = await p.textContent('#nd');
  kiem(!/is not a function|undefined/.test(sauLuu), 'sau khi Lưu màn không hiện lỗi kỹ thuật');

  // Lưu khi chưa chọn ai: báo tại màn, không văng
  await p.click('[data-sn]').catch(() => {});
  await p.waitForSelector('#ntn', { timeout: 8000 });
  await p.selectOption('[data-tv="0"]', { value: '' });
  await p.selectOption('[data-tv="1"]', { value: '' }).catch(() => {});
  await p.click('#nluu');
  await p.waitForTimeout(400);
  kiem(/ít nhất một người/.test(await p.textContent('#loi')), 'nhóm rỗng: báo ngay tại màn, không gọi máy chủ');
  kiem(loi.length === 0, 'không có lỗi JS trong cả luồng' + (loi.length ? ': ' + loi[0] : ''));
  await p.close();

  // Nhân viên thường: không thấy nút
  const nv = { ...me, vai_tro: 'nhan_vien', quyen: [] };
  const r2 = await moTab(b, nv, 'lt', true, { xepLich: false });
  await r2.p.waitForSelector('#nd .card', { timeout: 8000 });
  kiem(await r2.p.$('#nhomtua') === null, 'nhân viên thường không thấy nút "Nhóm tua trực"');
  await r2.p.close();

  await b.close();
  ket('nhom_tua');
})().catch(e => { console.log('✗ lỗi chạy:', e); process.exit(1); });

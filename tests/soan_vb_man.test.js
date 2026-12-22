// 2.7.0 — Màn "Soạn văn bản" mở trên TRÌNH DUYỆT THẬT và bấm hết các nút.
// Vì sao phải có bài này: 2.4.0 ra với lỗi chỉ lộ lúc chạy (NodeList không có .map) làm trắng màn.
// Bài kiểm bằng node đủ cho luật nghiệp vụ, không đủ cho DOM. Quy ước mục 6: mở trình duyệt thật trước khi đưa lên.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua soan_vb_man: chưa cài playwright'); process.exit(0); }
const { moTab } = require('./trinh_duyet_gia.js');

(async () => {
  const b = await chromium.launch();
  const soan = { id: 'u1', ho_ten: 'Bùi Lê Duy Linh', auth_id: 'a1', vai_tro: 'truong_khoa', la_quan_tri: false,
    hoat_dong: true, khoa_phong_id: 'k1', khoa_phong: { ten: 'PHÒNG TCHC' }, quyen: ['quan_ly_khoa', 'soan_van_ban'] };
  const thuong = { ...soan, ho_ten: 'Nhân Viên Thường', vai_tro: 'nhan_vien', quyen: [] };

  // ---- người không có quyền: không thấy nút trên thanh điều hướng ----
  {
    const { p } = await moTab(b, thuong, 'toi', true);
    await p.waitForSelector('nav button', { timeout: 8000 });
    kiem(await p.$('nav button[data-t="vb"]') === null, 'không ai có nút Văn bản trên thanh dưới (thanh dưới tối đa 7 nút)');
    const vao = await p.evaluate(() => window.thaySoanVB(window.BVAPP.me));
    kiem(vao === false, 'người không có quyền thì cờ mở màn Soạn văn bản là false');
    await p.close();
  }

  // ---- người có quyền ----
  const { p, loi } = await moTab(b, soan, 'vb', true);
  await p.waitForSelector('#vbmoi', { timeout: 8000 });
  kiem(await p.evaluate(() => window.thaySoanVB(window.BVAPP.me)) === true, 'người có quyền mở được màn Soạn văn bản');
  const chu0 = await p.textContent('#nd');
  kiem(/Soạn văn bản/.test(chu0) && /Bản nháp gần đây/.test(chu0), 'màn mở ra có phần giới thiệu và mục bản nháp');
  kiem(!/Danh mục căn cứ còn trống/.test(chu0), 'đã có căn cứ thì không hiện lời nhắc danh mục trống');

  await p.click('#vbmoi');
  await p.waitForSelector('#vbvv', { timeout: 8000 });
  kiem(loi.length === 0, 'mở form soạn không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));
  const chu1 = await p.textContent('#nd');
  kiem(/1\. Loại văn bản/.test(chu1) && /5\. Dựng văn bản/.test(chu1), 'form đủ 5 mục theo thứ tự');
  kiem(/Chọn loại văn bản ở mục 1 trước/.test(chu1), 'chưa chọn loại thì mục Nội dung nhắc chọn loại trước');

  kiem(!/Chọn loại văn bản, chọn căn cứ pháp lý|Chỗ nào bỏ trống/.test(chu1 + chu0), '2.15.0: không còn dòng hướng dẫn trên màn');
  // 2.15.0: ô tìm loại văn bản lọc tại chỗ
  await p.fill('#vbtimmau', 'quyet dinh');
  await p.waitForTimeout(200);
  kiem((await p.$$eval('[data-mau]', e => e.filter(x => x.style.display !== 'none').map(x => x.dataset.mau))).join() === 'qd_giam_doc', 'gõ "quyet dinh" chỉ còn khung Quyết định');
  await p.fill('#vbtimmau', '');
  await p.waitForTimeout(200);
  kiem((await p.$$eval('[data-mau]', e => e.filter(x => x.style.display !== 'none').length)) === 2, 'xoá ô tìm thì hiện lại đủ loại');
  // 2.15.0: ô tìm căn cứ có sẵn, gõ là ra, không phải bấm mở danh mục
  kiem(await p.$('#vbtim') !== null && (await p.$$('[data-cc]')).length === 0, 'ô tìm căn cứ có sẵn, chưa gõ thì chưa hiện danh sách');
  await p.fill('#vbtim', 'qh15');
  await p.waitForTimeout(200);
  kiem((await p.$$eval('[data-cc]', e => e.map(x => x.dataset.cc))).join() === '1', 'gõ số hiệu thì ra đúng căn cứ');
  await p.fill('#vbtim', 'nd 30');
  await p.waitForTimeout(200);
  kiem((await p.$$eval('[data-cc]', e => e.map(x => x.dataset.cc))).join() === '2', 'gõ "nd 30" ra Nghị định 30/2020 (nhiều chữ, không dấu)');
  await p.fill('#vbtim', '');
  await p.waitForTimeout(200);
  kiem((await p.$$('[data-cc]')).length === 0, 'xoá ô tìm thì danh sách thu lại');

  // Chọn loại văn bản -> các ô nhập hiện ra đúng theo khung
  await p.click('input[name="vbmau"]');
  await p.waitForSelector('[data-o="tinh_hinh"]', { timeout: 8000 });
  const soO = await p.$$eval('[data-o]', e => e.length);
  kiem(soO === 3, 'chọn khung Tờ trình thì hiện đúng 3 ô nhập của khung đó');
  kiem(loi.length === 0, 'đổi loại văn bản không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));

  // Chọn nội dung V/v từ danh mục -> điền sẵn ô Về việc
  await p.selectOption('#vbnv', { index: 1 });
  await p.waitForTimeout(300);
  kiem((await p.inputValue('#vbvv')).startsWith('Mua sắm'), 'chọn nội dung trong danh mục thì điền sẵn ô Về việc');
  kiem(await p.$('#vbgy') !== null, 'nhóm nhiệm vụ có căn cứ gợi ý thì hiện nút lấy gợi ý');

  // Lấy căn cứ gợi ý -> dòng căn cứ hiện đúng thể thức
  await p.click('#vbgy');
  await p.waitForTimeout(300);
  const chu2 = await p.textContent('#nd');
  kiem(/Căn cứ Nghị định số 30\/2020\/NĐ-CP ngày 05 tháng 3 năm 2020 của Chính phủ về công tác văn thư/.test(chu2),
    'dòng căn cứ in ra đúng thể thức Nghị định 30 (ngày 05, tháng 3)');
  kiem(/Chưa có căn cứ của bệnh viện/.test(chu2), 'nhắc chưa có căn cứ của bệnh viện');

  // Mở danh mục, tích thêm căn cứ của bệnh viện
  await p.click('#vbmocc');
  await p.waitForSelector('[data-cc]', { timeout: 8000 });
  kiem((await p.$$eval('[data-cc]', e => e.length)) === 3, 'danh mục hiện đủ 3 căn cứ');
  await p.click('[data-cc="3"]');
  await p.waitForTimeout(300);
  kiem(/của Bệnh viện Đa khoa Cao su Dầu Tiếng bảng giá dịch vụ/.test(await p.textContent('.vbdong')), 'tích thêm căn cứ thì danh sách đã chọn cập nhật ngay');
  kiem(loi.length === 0, 'tích căn cứ không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));

  // Tìm trong danh mục
  await p.fill('#vbtim', 'van thu');
  await p.waitForTimeout(300);
  kiem((await p.$$eval('[data-cc]', e => e.length)) === 1, 'ô tìm lọc đúng, không dấu');
  kiem(loi.length === 0, 'gõ ô tìm không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));

  // Thiếu nội dung bắt buộc: báo tại chỗ, không dựng
  await p.click('#vbdung');
  await p.waitForTimeout(400);
  kiem(/Tình hình thực tế/.test(await p.textContent('#toast')), 'thiếu mục bắt buộc thì báo ngay, không gọi máy chủ');
  kiem(loi.length === 0, 'bấm Dựng lúc thiếu dữ liệu không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));

  // Điền đủ rồi xem trước thân văn bản
  await p.fill('[data-o="tinh_hinh"]', 'Máy X-quang hỏng từ ngày 02/12/2026.');
  await p.fill('[data-o="de_nghi"]', 'Cho chủ trương sửa chữa.');
  await p.click('#vbxem');
  await p.waitForTimeout(400);
  const xem = await p.textContent('body');
  kiem(/Phòng Tổ chức Hành chính kính trình Giám đốc Bệnh viện/.test(xem), 'xem trước điền đúng tên phòng của người soạn');
  kiem(/\.\/\.$|\.\/\./.test(xem), 'xem trước kết thúc đúng thể thức ./.');
  kiem(loi.length === 0, 'xem trước không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));
  await p.click('.hopnut button').catch(() => {});
  await p.waitForTimeout(200);

  // Dựng file Word — chỗ gọi máy chủ, cũng là chỗ dễ vỡ nhất
  await p.click('#vbdung');
  await p.waitForSelector('#vbxemf', { timeout: 8000 });
  kiem(loi.length === 0, 'bấm Dựng file Word không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));
  const sau = await p.textContent('#nd');
  kiem(/To trinh - Sua chua may X-quang\.docx/.test(sau), 'dựng xong hiện tên file Word');
  kiem(!/is not a function|undefined|NaN/.test(sau), 'sau khi dựng màn không hiện lỗi kỹ thuật');
  const goi = await p.evaluate(() => window.GOI);
  kiem(goi.includes('fn:soan-mau:ghep'), 'gọi soan-mau với thao tác ghep (đợt này chưa dùng AI)');
  kiem(!goi.some(g => /^fn:(ai-file|doi-chieu)/.test(g)), 'không gọi hàm AI nào của màn Việc cũ');

  // Quay lại
  await p.click('#vblui');
  await p.waitForSelector('#vbmoi', { timeout: 8000 });
  kiem(loi.length === 0, 'bấm Quay lại không văng lỗi JS' + (loi.length ? ': ' + loi[0] : ''));

  // ---- vào màn từ màn Tài khoản ----
  {
    const { p: p3, loi: loi3 } = await moTab(b, soan, 'tk', true);
    await p3.waitForSelector('#vbds', { timeout: 8000 });
    kiem(true, 'màn Tài khoản có mục Soạn văn bản');
    await p3.click('#vbds');
    await p3.waitForSelector('#vbmoi', { timeout: 8000 });
    kiem(loi3.length === 0, 'vào màn Soạn văn bản từ màn Tài khoản không văng lỗi JS' + (loi3.length ? ': ' + loi3[0] : ''));
    await p3.close();
  }

  // ---- màn Việc không còn phần AI ----
  {
    const { p: p2, loi: loi2 } = await moTab(b, soan, 'toi', true);
    await p2.waitForSelector('.vr', { timeout: 8000 });
    await p2.click('.vr');
    await p2.waitForTimeout(800);
    const ct = await p2.textContent('#nd');
    kiem(!/Soạn văn bản với AI|Làm việc này cùng AI|Đối chiếu báo cáo/.test(ct), 'chi tiết việc không còn nút AI nào');
    kiem(loi2.length === 0, 'mở chi tiết việc sau khi gỡ AI không văng lỗi JS' + (loi2.length ? ': ' + loi2[0] : ''));
    await p2.close();
  }

  await b.close();
  ket('soan_vb_man');
})().catch(e => { console.error(e); process.exit(1); });

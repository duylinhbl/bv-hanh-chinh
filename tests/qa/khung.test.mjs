// QA — Khung app (src/khung): đăng nhập, mật khẩu, tệp đính kèm, hàng đợi gửi cập nhật khi mất mạng, ghi lỗi, nút theo quyền.
// Đạt: câu báo, lượt gửi, trạng thái hàng đợi đúng kỳ vọng. Không đạt: khác kỳ vọng, gửi trùng, mất bản cập nhật.
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { src, sbGia, OK, LOI, cho, VAI } from './mau.mjs';

const K = await src('khung/nghiep_vu.js'), MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
const MB = 1024 * 1024;
console.warn = () => {};   // hàng đợi báo "IndexedDB hỏng" khi chạy bằng node (không có IndexedDB): đúng thiết kế, tắt cho gọn

describe('Tệp đính kèm — biên, dữ liệu hỏng (chỉ Word, Excel, PDF; tối đa 25 MB)', () => {
  it('PDF đúng 25 MB → được; 25 MB + 1 byte → "File quá 25 MB"', () => {
    assert.equal(K.kiemTep({ name: 'a.pdf', size: 25 * MB }), null); assert.equal(K.kiemTep({ name: 'a.pdf', size: 25 * MB + 1 }), 'File quá 25 MB');
  });
  it('đuôi viết hoa .DOCX, .Xls → được', () => { assert.equal(K.kiemTep({ name: 'A.DOCX', size: 1 }), null); assert.equal(K.kiemTep({ name: 'b.Xls', size: 1 }), null); });
  it('đuôi lạ (.exe, .pdf.exe, .jpg), không đuôi → chặn', () => ['a.exe', 'a.pdf.exe', 'a.jpg', 'a.'].forEach(n => assert.match(K.kiemTep({ name: n, size: 1 }) || '', /Chỉ nhận file/, n)));
  it('tên tệp đúng chữ "pdf" mà không có dấu chấm → phải chặn', { todo: 'Lỗi nhỏ: duoiTep("pdf") trả "pdf" (split(".").pop() của chuỗi không có dấu chấm), tệp tên "pdf" không đuôi lọt qua' }, () => {
    assert.match(K.kiemTep({ name: 'pdf', size: 1 }) || '', /Chỉ nhận file/);
  });
  it('không có tệp (null) → không báo lỗi; tên null → chặn', () => { assert.equal(K.kiemTep(null), null); assert.match(K.kiemTep({ name: null, size: 1 }), /Chỉ nhận file/); });
});

describe('Đăng nhập, mật khẩu', () => {
  it('số điện thoại có dấu cách, gạch → email chỉ số: "0909 123-456" → 0909123456@bv.local', () => assert.equal(K.emailTu('0909 123-456'), '0909123456@bv.local'));
  it('số điện thoại rỗng/null → "@bv.local" (máy chủ từ chối, app báo sai)', () => { assert.equal(K.emailTu(''), '@bv.local'); assert.equal(K.emailTu(null), '@bv.local'); });
  it('mật khẩu 7 ký tự → "Ít nhất 8 ký tự"; 8 ký tự khớp → được; không khớp → báo', () => {
    assert.equal(K.kiemMatKhau('1234567', '1234567'), 'Ít nhất 8 ký tự'); assert.equal(K.kiemMatKhau('12345678', '12345678'), '');
    assert.equal(K.kiemMatKhau('12345678', '12345679'), 'Hai mật khẩu chưa khớp');
  });
  it('sai mật khẩu: một câu chung "Sai số điện thoại hoặc mật khẩu" (không lộ tài khoản có hay không)', async () => {
    const sb = sbGia({}); sb.auth = { signInWithPassword: async () => ({ error: { message: 'Invalid login credentials' } }) }; MC.datMayChu(sb);
    assert.equal(await K.dangNhap('0909123456', 'x'), 'Sai số điện thoại hoặc mật khẩu');
  });
  it('mở app: khoi_dong lỗi → lùi hỏi hồ sơ theo tài khoản; cả hai lỗi → báo lỗi mạng, không treo', async () => {
    MC.datMayChu(sbGia({ 'rpc:khoi_dong': LOI('timeout'), 'from:nguoi_dung': OK({ id: 'nv1' }) }));
    assert.deepEqual(await K.taiKhoiDong('auth1'), { k: { me: { id: 'nv1' } }, loiMang: false });
    MC.datMayChu(sbGia({ 'rpc:khoi_dong': LOI('timeout'), 'from:nguoi_dung': LOI('Failed to fetch') }));
    assert.deepEqual(await K.taiKhoiDong('auth1'), { k: null, loiMang: true });
  });
  it('số văn bản đến máy chủ trả null/chữ → 0; > 99 → "99+"', async () => {
    MC.datMayChu(sbGia({ 'rpc:van_ban_den_dem': OK(null) })); assert.equal(await K.demVanBanDen(), 0);
    MC.datMayChu(sbGia({ 'rpc:van_ban_den_dem': OK('abc') })); assert.equal(await K.demVanBanDen(), 0);
    assert.equal(K.chuSoVbd(100), '99+'); assert.equal(K.chuSoVbd(0), '');
  });
});

describe('Nút theo quyền (luật 3.0.0: quyền một nguồn; Quản trị chỉ quản trị hệ thống, không tự có Soạn văn bản)', () => {
  it('Quản trị không thấy Soạn văn bản; người có soan_van_ban thì thấy', () => { assert.equal(K.thaySoanVB(VAI.quanTri), false); assert.equal(K.thaySoanVB({ quyen: ['soan_van_ban'] }), true); });
  it('trưởng khoa có lap_don_vat_tu thấy Vật tư; nhân viên thường thì không', () => { assert.equal(K.thayVatTu(VAI.truongKhoa), true); assert.equal(K.thayVatTu(VAI.nhanVien), false); });
  it('người null → không thấy gì, không ném lỗi', () => { ['thayVatTu', 'thaySoanVB', 'thayChamCong', 'thayQuanTri', 'thayVanBanDen'].forEach(f => assert.equal(K[f](null), false, f)); });
});

describe('Ghi lỗi app (loi_app) — trùng, rác', () => {
  it('cùng một lỗi liên tiếp → chỉ ghi 1 lần', () => {
    const sb = sbGia({ 'rpc:ghi_loi': OK(null) }); MC.datMayChu(sb);
    K.ghiLoi({ m: 'js: x is null', ct: 'at app.js:10:5' }); K.ghiLoi({ m: 'js: x is null', ct: 'at app.js:10:5' });
    assert.equal(sb.goi.filter(g => g.ten === 'ghi_loi').length, 1);
  });
  it('lỗi của Zalo/trình duyệt ngoài app ("Script error." không có tệp .js) → bỏ qua', () => { assert.equal(K.boQua('js: Script error.', ''), true); assert.equal(K.boQua('zaloJSV2 undefined', ''), true); });
  it('thông điệp rất dài: chữ ký ≤ 120 ký tự, thông điệp ≤ 300, chi tiết ≤ 1500', () => {
    const sb = sbGia({ 'rpc:ghi_loi': OK(null) }); MC.datMayChu(sb);
    K.ghiLoi({ m: 'x'.repeat(5000), ct: 'y'.repeat(5000) });
    const p = sb.goi.find(g => g.ten === 'ghi_loi').p;
    assert.ok(p.p_chu_ky.length <= 120 && p.p_thong_diep.length <= 300 && p.p_chi_tiet.length <= 1500);
  });
  it('máy chủ ghi lỗi hỏng → không ném lỗi ra app', () => { MC.datMayChu({ rpc() { throw new Error('mất mạng'); } }); assert.doesNotThrow(() => K.ghiLoi({ m: 'lỗi khác', ct: '' })); });
});

describe('Hàng đợi gửi cập nhật việc khi mất mạng — đồng thời, thử lại', () => {
  before(() => { Object.defineProperty(globalThis.navigator, 'onLine', { value: true, configurable: true }); PH.datToi(VAI.nhanVien); });
  const muc = (ma, gio) => ({ ma_khach: ma, viec_id: 'v1', trang_thai: 'dang_lam', ghi_chu: '', gio_bam: gio });
  it('gửi theo thứ tự giờ bấm, gửi xong thì xoá khỏi hàng đợi', async () => {
    const thuTu = []; MC.datMayChu(sbGia({ 'from:cap_nhat_hien_trang': c => { thuTu.push(c[0][1].ma_khach); return OK(null); }, 'from:viec': OK(null) }));
    await K.qAdd(muc('b', '2027-01-10T09:02')); await K.qAdd(muc('a', '2027-01-10T09:01'));
    assert.equal(await K.day(), ''); assert.deepEqual(thuTu, ['a', 'b']); assert.equal((await K.tinhHang()).ds.length, 0);
  });
  it('gọi day() hai lần cùng lúc: lần 2 trả null ngay, mỗi bản cập nhật chỉ gửi 1 lần', async () => {
    let n = 0; MC.datMayChu(sbGia({ 'from:cap_nhat_hien_trang': () => { n++; return cho(80).then(() => OK(null)); }, 'from:viec': OK(null) }));
    await K.qAdd(muc('c', '2027-01-10T09:03'));
    const [r1, r2] = await Promise.all([K.day(), K.day()]);
    assert.equal(r2, null); assert.equal(r1, ''); assert.equal(n, 1);
  });
  it('máy chủ lỗi 3 lần → bản cập nhật chuyển sang "hỏng", không mất; chưa tới 5 phút thì không thử lại', async () => {
    MC.datMayChu(sbGia({ 'from:cap_nhat_hien_trang': LOI('503 Service Unavailable'), 'from:viec': OK(null) }));
    await K.qAdd(muc('d', '2027-01-10T09:04'));
    for (let i = 0; i < 3; i++) assert.equal(await K.day(), '503 Service Unavailable');
    const h = await K.tinhHang(); assert.equal(h.hong.length, 1); assert.equal(h.hong[0].so_loi, 3);
    let goi = 0; MC.datMayChu(sbGia({ 'from:cap_nhat_hien_trang': () => { goi++; return OK(null); }, 'from:viec': OK(null) }));
    await K.day(); assert.equal(goi, 0, 'thử lại bản hỏng trước 5 phút');
    await K.day({ caHong: true }); assert.equal(goi, 1); assert.equal((await K.tinhHang()).ds.length, 0);
  });
  it('bản đã gửi trước đó (máy chủ báo trùng 23505) → coi như đã gửi, xoá khỏi hàng đợi', async () => {
    MC.datMayChu(sbGia({ 'from:cap_nhat_hien_trang': LOI('duplicate key', '23505'), 'from:viec': OK(null) }));
    await K.qAdd(muc('e', '2027-01-10T09:05')); assert.equal(await K.day(), ''); assert.equal((await K.tinhHang()).ds.length, 0);
  });
  it('bản hỏng gửi lại: chỉ đổi trạng thái việc khi việc còn ở bước trước (không lùi việc đã đóng)', async () => {
    const lenh = []; MC.datMayChu(sbGia({ 'from:cap_nhat_hien_trang': OK(null), 'from:viec': c => { lenh.push(c.map(x => x[0]).join(',')); return OK(null); } }));
    await K.qAdd({ ...muc('hong-f', '2027-01-10T09:06'), trang_thai: 'cho_xac_nhan', hong: true, thu_luc: 0 });
    await K.day(); assert.deepEqual(lenh, ['update,eq,in']);
  });
  it('mất mạng (navigator.onLine = false) → không gửi, trả null', async () => {
    Object.defineProperty(globalThis.navigator, 'onLine', { value: false, configurable: true });
    assert.equal(await K.day(), null);
    Object.defineProperty(globalThis.navigator, 'onLine', { value: true, configurable: true });
  });
  it('thứ tự trạng thái việc: trước "chờ xác nhận" là mới, đang làm; trạng thái lạ → rỗng', () => {
    assert.deepEqual(K.truocTT('cho_xac_nhan'), ['moi', 'dang_lam']); assert.deepEqual(K.truocTT('moi'), []); assert.deepEqual(K.truocTT('xyz'), []);
  });
});

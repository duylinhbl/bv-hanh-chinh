// QA — Thông báo (src/thong_bao), Việc (src/viec), Văn bản đến (src/van_ban_den).
// Nguồn kỳ vọng: luật phát thông báo 21/12, 29/12; giao việc 08/12, 2.9.0, 2.22.0; văn bản đến 23/12, 30/12 (theo VNPT).
// Đạt: quyền, tham số gửi máy chủ, câu báo đúng kỳ vọng; form sai không gọi máy chủ. Không đạt: khác kỳ vọng.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { src, sbGia, OK, LOI, tre, VAI } from './mau.mjs';

const TB = await src('thong_bao/nghiep_vu.js'), VI = await src('viec/nghiep_vu.js'), VB = await src('van_ban_den/nghiep_vu.js');
const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), N = await src('chung/ngay.js');

describe('Thông báo — quyền phát (luật 29/12: chỉ BGĐ, trưởng/phụ trách 4 phòng, Thảo, Huy, Hiền, Nhật; Kim Chi chỉ ĐD trưởng; 3.0.0: Quản trị không tự phát toàn viện)', () => {
  it('BGĐ (toan_vien): phạm vi toàn viện, tự phát không qua duyệt', () => assert.deepEqual(TB.quyenPhat(VAI.bgd), { pv: 'toan_vien', phat: true, tuPhat: true }));
  it('Kim Chi (phat_tb_dd_truong): phạm vi ĐD trưởng, phải qua duyệt', () => assert.deepEqual(TB.quyenPhat(VAI.ddTruong), { pv: 'dd_truong', phat: true, tuPhat: false }));
  it('trưởng khoa: chỉ trong khoa mình', () => assert.equal(TB.quyenPhat(VAI.truongKhoa).pv, 'khoa'));
  it('trưởng khoa chưa gắn khoa (khoa_phong_id null): không phát được', () => assert.equal(TB.quyenPhat({ ...VAI.truongKhoa, khoa_phong_id: null }).phat, false));
  it('Quản trị, nhân viên thường: không phát được', () => { assert.equal(TB.quyenPhat(VAI.quanTri).phat, false); assert.equal(TB.quyenPhat(VAI.nhanVien).phat, false); });
});

describe('Thông báo — tham số gửi (luật 21/12: không tick Toàn bộ nhân viên = chỉ trưởng + ĐD trưởng khoa)', () => {
  it('trưởng khoa tick toàn viện + khoa khác: app ép về đúng khoa mình, toàn viện = false', () => {
    const p = TB.thamSoPhat({ tieuDe: 'Họp', noiDung: 'Giao ban', toanVien: true, khoa: ['kNgoai'] }, TB.quyenPhat(VAI.truongKhoa), VAI.truongKhoa);
    assert.equal(p.p_toan_vien, false); assert.deepEqual(p.p_khoa, ['kNhi']);
  });
  it('tin khẩn: nhắc lại sau 2 giờ; tin thường 24 giờ', () => {
    const q = TB.quyenPhat(VAI.bgd);
    assert.equal(TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true, khan: true }, q, VAI.bgd).p_nhac_gio, 2);
    assert.equal(TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true }, q, VAI.bgd).p_nhac_gio, 24);
  });
  it('không tick Toàn bộ nhân viên: không gửi p_toan_bo; tick thì gửi true; Kim Chi tick cũng không gửi', () => {
    const q = TB.quyenPhat(VAI.bgd);
    assert.equal('p_toan_bo' in TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true }, q, VAI.bgd), false);
    assert.equal(TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true, toanBo: true }, q, VAI.bgd).p_toan_bo, true);
    assert.equal('p_toan_bo' in TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true, toanBo: true }, TB.quyenPhat(VAI.ddTruong), VAI.ddTruong), false);
  });
  it('tiêu đề / nội dung rỗng hoặc toàn khoảng trắng → chặn', () => {
    const q = TB.quyenPhat(VAI.bgd);
    assert.throws(() => TB.thamSoPhat({ tieuDe: '  ', noiDung: 'b' }, q, VAI.bgd), /Nhập tiêu đề/);
    assert.throws(() => TB.thamSoPhat({ tieuDe: 'a', noiDung: null }, q, VAI.bgd), /Nhập nội dung/);
  });
  it('không toàn viện và không chọn khoa → "Chọn ít nhất một khoa/phòng nhận"', () => assert.throws(() => TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b' }, TB.quyenPhat(VAI.bgd), VAI.bgd), /ít nhất một khoa/));
  it('không có quyền → chặn trước khi gửi', () => assert.throws(() => TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b' }, TB.quyenPhat(VAI.nhanVien), VAI.nhanVien), /chưa có quyền/));
  it('không đồng ý duyệt mà không ghi ý kiến → chặn', async () => { await assert.rejects(TB.duyet('t1', false, '  '), /Ghi ý kiến/); });
  it('xoá tin không phải của mình (máy chủ xoá 0 dòng) → báo "chỉ người tạo được xóa"', async () => {
    MC.datMayChu(sbGia({ 'from:thong_bao': OK([]) })); await assert.rejects(TB.xoa('t1'), /chỉ người tạo/);
  });
});

describe('Thông báo — chuỗi, liên kết, dữ liệu hỏng', () => {
  it('liên kết nội bộ hợp lệ ?t=vd&the=moi → giữ; liên kết ngoài, javascript:, rỗng → bỏ', () => {
    assert.equal(TB.diDen({ di_den: '?t=vd&the=moi' }), '?t=vd&the=moi');
    ['https://x.com', 'javascript:alert(1)', '?t=<b>', '', null, 5].forEach(v => assert.equal(TB.diDen({ di_den: v }), null, String(v)));
    assert.equal(TB.diDen(null), null);
  });
  it('cắt tiêu đề theo từ, không đứt ngang chữ', () => assert.equal(TB.catTu('Họp giao ban toàn viện sáng thứ hai', 14), 'Họp giao ban…'));
  it('cắt chuỗi null/undefined → chuỗi rỗng', () => { assert.equal(TB.catTu(null, 10), ''); assert.equal(TB.catTu(undefined, 10), ''); });
  it('tách nội dung: nhãn Địa điểm, Thành phần (danh sách tên), dòng đầu là ngày thành Thời gian', () => {
    const r = TB.tachNoiDung('15/12 08:00\nHọp giao ban\nĐịa điểm: Hội trường\nThành phần: BGĐ, Trưởng khoa , ');
    assert.deepEqual(r.muc, [['Thời gian', '15/12 08:00'], ['Địa điểm', 'Hội trường'], ['Thành phần', ['BGĐ', 'Trưởng khoa']]]);
    assert.equal(r.than, 'Họp giao ban');
  });
  it('tách nội dung rỗng/null → không mục, thân rỗng', () => assert.deepEqual(TB.tachNoiDung(null), { than: '', muc: [] }));
  it('người nhận mở tin lần đầu → ghi đã đọc; đã đọc hoặc không phải người nhận → không ghi (luật 12/12: mở ra là đã đọc)', () => {
    assert.equal(TB.tuGhiDaDoc({ laNguoiNhan: true }), true); assert.equal(TB.tuGhiDaDoc({ laNguoiNhan: true, daDocLuc: 'x' }), false);
    assert.equal(TB.tuGhiDaDoc({ laNguoiNhan: false }), false); assert.equal(TB.tuGhiDaDoc(null), false);
  });
  it('danh sách khoa giữ 10 phút: lần 2 trong 10 phút không hỏi máy chủ; quá 10 phút thì hỏi lại', async () => {
    TB.quenForm(); const sb = sbGia({ 'rpc:thong_bao_form': OK({ khoa: [{ id: 'k' }], pham_vi: [] }) }); MC.datMayChu(sb);
    const t0 = 1_000_000; await TB.moForm(null, t0).catch(() => {}); const n1 = sb.goi.length;
    await TB.moForm(null, t0 + 9 * 60000).catch(() => {}); assert.equal(sb.goi.length, n1, 'trong 10 phút vẫn hỏi');
    await TB.moForm(null, t0 + 11 * 60000).catch(() => {}); assert.ok(sb.goi.length > n1, 'quá 10 phút không hỏi lại');
  });
});

describe('Việc — hạn, form giao việc (luật 2.22.0: hạn không ở quá khứ, cho chậm 10 phút; tối đa 5 người phối hợp)', () => {
  const BAY = Date.parse('2027-01-10T09:00:00+07:00');
  const F = x => ({ tt: 'Sửa máy in', nn: 'nv1', han: '2027-01-12T17:00', ph: [], ...x });
  it('form đủ → hợp lệ', () => assert.equal(VI.kiemForm(F(), BAY), null));
  it('thiếu tên / người chủ trì / hạn → báo đúng câu', () => {
    assert.equal(VI.kiemForm(F({ tt: '' }), BAY), 'Nhập tên công việc'); assert.equal(VI.kiemForm(F({ nn: '' }), BAY), 'Chọn người chủ trì');
    assert.equal(VI.kiemForm(F({ han: '' }), BAY), 'Chọn hạn hoàn thành');
  });
  it('giao theo khoa mà không chọn khoa → chặn; có khoa thì không cần người chủ trì', () => {
    assert.equal(VI.kiemForm(F({ kh: [], nn: '' }), BAY), 'Chọn khoa/phòng nhận việc'); assert.equal(VI.kiemForm(F({ kh: ['kNhi'], nn: '' }), BAY), null);
  });
  it('hạn trước bây giờ 9 phút → được (cho chậm 10 phút); trước 11 phút → "Hạn hoàn thành đã qua"', () => {
    assert.equal(VI.hanDaQua(new Date(BAY - 9 * 60000).toISOString(), BAY), false);
    assert.equal(VI.kiemForm(F({ han: new Date(BAY - 11 * 60000).toISOString() }), BAY), 'Hạn hoàn thành đã qua');
  });
  it('hạn sai dạng ("abc") → coi là đã qua, chặn', () => assert.equal(VI.hanDaQua('abc', BAY), true));
  it('5 người phối hợp → được; 6 → chặn; thêm người thứ 6 qua nút → chặn, không gọi máy chủ', async () => {
    assert.equal(VI.kiemForm(F({ ph: [1, 2, 3, 4, 5] }), BAY), null); assert.equal(VI.kiemForm(F({ ph: [1, 2, 3, 4, 5, 6] }), BAY), 'Tối đa 5 người phối hợp');
    const sb = sbGia({}); MC.datMayChu(sb);
    await assert.rejects(VI.themPH('v1', 'x', ['a', 'b', 'c', 'd', 'e']), /đã đủ 5/); await assert.rejects(VI.themPH('v1', 'a', ['a']), /đã phối hợp/);
    assert.equal(sb.goi.length, 0);
  });
  it('hạn mặc định sau 1 ngày lúc 17:00; đã quá 17:00 thì vẫn sau hiện tại', () => {
    assert.equal(VI.hanSau(1, new Date(2027, 0, 10, 9, 0)), '2027-01-11T17:00');
    assert.equal(VI.hanSau(0, new Date(2027, 0, 10, 18, 0)), '2027-01-11T17:00');
  });
  it('gia hạn: hạn đề nghị phải sau hạn hiện tại và sau bây giờ; lý do bắt buộc', () => {
    const v = { han: '2027-01-12T10:00:00Z' };
    assert.equal(VI.kiemGiaHan(v, '', 'x', BAY), 'Chọn hạn đề nghị');
    assert.equal(VI.kiemGiaHan(v, '2027-01-12T10:00:00Z', 'x', BAY), 'Hạn đề nghị phải sau hạn hiện tại');
    assert.equal(VI.kiemGiaHan(v, '2027-01-13T10:00:00Z', '  ', BAY), 'Nhập lý do gia hạn');
    assert.equal(VI.kiemGiaHan(v, '2027-01-13T10:00:00Z', 'thiếu vật tư', BAY), null);
    assert.equal(VI.kiemGiaHan({}, 'xyz', 'a', BAY), 'Hạn đề nghị phải sau hạn hiện tại');
  });
  it('xin gia hạn khi máy chủ chậm 150 ms: chờ xong, gửi hạn dạng ISO, lý do đã cắt khoảng trắng', { timeout: 2000 }, async () => {
    const sb = sbGia({ 'rpc:viec_xin_gia_han': tre(150, OK(null)) }); MC.datMayChu(sb);
    await VI.xinGiaHan({ id: 'v1', han: '2027-01-12T10:00:00Z' }, '2099-01-13T10:00:00Z', '  thiếu vật tư ');
    assert.deepEqual(sb.goi[0].p, { p_viec_id: 'v1', p_han_de_nghi: '2099-01-13T10:00:00.000Z', p_ly_do: 'thiếu vật tư' });
  });
  it('không đồng ý gia hạn mà không có lý do → chặn', async () => { await assert.rejects(VI.duyetGiaHan('g1', false, ''), /Nhập lý do không đồng ý/); });
});

describe('Việc — danh sách, trang, quá hạn (luật 08/12: việc tự giao là việc riêng; 2.12.0: 6 thẻ/trang)', () => {
  const BAY = Date.parse('2027-01-10T09:00:00Z');
  it('quá hạn: hạn trước bây giờ và chưa đóng; đã đóng/huỷ hoặc không có hạn → không quá hạn', () => {
    assert.equal(VI.qua({ han: '2027-01-09T00:00:00Z', trang_thai: 'moi' }, BAY), true);
    assert.equal(VI.qua({ han: '2027-01-09T00:00:00Z', trang_thai: 'da_dong' }, BAY), false);
    assert.equal(VI.qua({ trang_thai: 'moi' }, BAY), false);
  });
  it('việc nhân viên tự giao cho mình không hiện ở màn Giao của người khác', () => assert.deepEqual(VI.locTuGiao([{ id: 1, tu_giao: true, nguoi_giao: 'nv1' }, { id: 2 }], 'tk1').map(v => v.id), [2]));
  it('chia trang 13 việc, 6 việc/trang: 3 trang; trang 99 → về trang cuối; trang "abc", 0, âm → trang 1', () => {
    const ds = Array.from({ length: 13 }, (_, i) => i);
    assert.equal(VI.catTrang(ds, 1, 6).soTrang, 3); assert.deepEqual(VI.catTrang(ds, 99, 6).ds, [12]);
    ['abc', 0, -3, null].forEach(t => assert.equal(VI.catTrang(ds, t, 6).trang, 1, String(t)));
  });
  it('danh sách rỗng/null → 1 trang rỗng', () => assert.deepEqual(VI.catTrang(null, 1, 6), { ds: [], tong: 0, trang: 1, soTrang: 1, tu: 0 }));
  it('tìm không dấu, nhiều từ phải khớp đủ các từ', () => {
    const ds = [{ id: 1, tieu_de: 'Sửa máy in phòng TCHC' }, { id: 2, tieu_de: 'Sửa máy lạnh' }];
    assert.deepEqual(VI.locViec(ds, { tu: 'sua may in' }).map(v => v.id), [1]);
  });
  it('gộp việc phối hợp: không trùng việc mình chủ trì, bỏ việc huỷ, xếp theo hạn', () => {
    const r = VI.gopPH([{ id: 1, han: '2027-01-12' }], [{ id: 1 }, { id: 2, han: '2027-01-11' }, { id: 3, trang_thai: 'huy' }]);
    assert.deepEqual(r.map(v => v.id), [2, 1]);
  });
});

describe('Văn bản đến — trình, phê (luật 23/12: trình sếp Quốc phê, sếp Nữ xem để biết; 30/12 theo VNPT)', () => {
  const homNay = N.homNay(), homQua = N.add(homNay, -1);
  it('trình thiếu lãnh đạo xử lý chính → chặn; hạn đã qua → chặn; hạn hôm nay → được', () => {
    assert.equal(VB.kiemTrinh({}), 'Chọn lãnh đạo xử lý chính');
    assert.equal(VB.kiemTrinh({ xuLy: 'quoc', han: homQua }), 'Hạn xử lý đã qua');
    assert.equal(VB.kiemTrinh({ xuLy: 'quoc', han: homNay }), null);
  });
  it('trình: người xử lý chính bị bỏ khỏi danh sách xem để biết; ghi chú cắt khoảng trắng', async () => {
    const sb = sbGia({ 'rpc:van_ban_den_trinh': OK(null) }); MC.datMayChu(sb);
    await VB.trinh('v1', { xuLy: 'quoc', xem: ['quoc', 'nu'], ghiChu: '  gấp ' });
    assert.deepEqual(sb.goi[0].p, { p_id: 'v1', p_xu_ly: 'quoc', p_xem: ['nu'], p_han: null, p_ghi_chu: 'gấp' });
  });
  it('phê giao việc thiếu khoa chủ trì → chặn; chỉ lưu mà còn chọn khoa → chặn', () => {
    assert.equal(VB.kiemPhe({}, true), 'Chọn khoa/phòng chủ trì');
    assert.equal(VB.kiemPhe({ phoiHop: ['k'] }, false), 'Bỏ chọn khoa/phòng nếu chỉ lưu');
    assert.equal(VB.kiemPhe({}, false), null);
  });
  it('phê: khoa chủ trì không lặp trong phối hợp', async () => {
    const sb = sbGia({ 'rpc:van_ban_den_phe': OK(null) }); MC.datMayChu(sb);
    await VB.phe('v1', { chuTri: 'kNhi', phoiHop: ['kNhi', 'kNgoai'] }, true);
    assert.deepEqual(sb.goi[0].p.p_phoi_hop, ['kNgoai']);
  });
  it('thẻ mặc định: có văn bản chờ phê → Chờ phê; người không có quyền nào → Sổ văn bản đến', () => {
    assert.equal(VB.theMacDinh({ phe: true, trinh: true }, { cho_phe: 2 }), 'cho_phe'); assert.equal(VB.theMacDinh(null, null), 'so');
  });
  it('số trang: 0, rỗng, chữ → 1; 21 văn bản → 2 trang', () => { [0, '', 'x', null].forEach(v => assert.equal(VB.soTrang(v), 1)); assert.equal(VB.soTrang(21), 2); });
  it('tên tệp tập đoàn không có đuôi: lấy đuôi tệp đã lưu; không có gì → "tep"', () => {
    assert.equal(VB.tenTep({ file_ten: 'Công văn 12', file_path: 'a/b.pdf' }), 'Công văn 12.pdf'); assert.equal(VB.tenTep({}), 'tep');
  });
  it('máy chủ chậm khi trình: chờ đủ, trả kết quả; máy chủ báo lỗi: lỗi đi lên', { timeout: 2000 }, async () => {
    MC.datMayChu(sbGia({ 'rpc:van_ban_den_trinh': tre(150, OK({ so_den: 5 })) })); assert.deepEqual(await VB.trinh('v1', { xuLy: 'q' }), { so_den: 5 });
    MC.datMayChu(sbGia({ 'rpc:van_ban_den_trinh': LOI('Văn bản đã trình') })); await assert.rejects(VB.trinh('v1', { xuLy: 'q' }), { message: /đã trình/ });
  });
});

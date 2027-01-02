// QA — các phân hệ còn lại: Lịch công tác, Tài khoản, Soạn văn bản, Kế hoạch – sử dụng, Tra cứu, Quản trị, Lịch công ty.
// Đạt: câu báo, chuỗi hiển thị, mã sinh ra đúng kỳ vọng. Không đạt: khác kỳ vọng hoặc ném lỗi ở ca không được ném.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { src, sbGia, OK, LOI, VAI } from './mau.mjs';

const LC = await src('lich_ct/nghiep_vu.js'), TK = await src('tai_khoan/nghiep_vu.js'), VB = await src('van_ban/nghiep_vu.js');
const KH = await src('ke_hoach/nghiep_vu.js'), TC = await src('tra_cuu/nghiep_vu.js'), QT = await src('quan_tri/nghiep_vu.js'), LCT = await src('lich_cong_ty/nghiep_vu.js');
const MC = await src('chung/may_chu.js');

describe('Lịch công tác — giờ, form', () => {
  it('đọc giờ: "7h30 - 11h" → 07:30–11:00; "14 giờ" → 14:00; "8:05" → 08:05', () => {
    assert.deepEqual(LC.gioParse('7h30 - 11h'), { bd: '07:30', kt: '11:00' }); assert.deepEqual(LC.gioParse('14 giờ'), { bd: '14:00', kt: null });
    assert.deepEqual(LC.gioParse('8:05'), { bd: '08:05', kt: null });
  });
  it('giờ rỗng/null/chữ → cả ngày (không giờ)', () => ['', null, 'sáng'].forEach(v => assert.deepEqual(LC.gioParse(v), { bd: null, kt: null })));
  it('giờ quá giới hạn "25h70" → kẹp 23:59 (không ném lỗi)', () => assert.deepEqual(LC.gioParse('25h70'), { bd: '23:59', kt: null }));
  it('thiếu ngày / nội dung rỗng → chặn; giờ kết thúc trước hoặc bằng giờ bắt đầu → chặn', () => {
    assert.equal(LC.kiemLich({ noi_dung: 'Họp' }), 'Chọn ngày'); assert.equal(LC.kiemLich({ ngay: '2027-01-12', noi_dung: '  ' }), 'Nhập nội dung');
    assert.equal(LC.kiemLich({ ngay: '2027-01-12', noi_dung: 'Họp', gio: '9h - 8h' }), 'Giờ kết thúc phải sau giờ bắt đầu');
    assert.equal(LC.kiemLich({ ngay: '2027-01-12', noi_dung: 'Họp', gio: '9h - 9h' }), 'Giờ kết thúc phải sau giờ bắt đầu');
    assert.equal(LC.kiemLich({ ngay: '2027-01-12', noi_dung: 'Họp', gio: '9h - 10h' }), null);
  });
  it('sửa/xoá lịch theo quyền máy chủ tính (luật 29/12: toàn viện chỉ Linh + Thảo thêm lịch)', () => {
    assert.equal(LC.duocSuaXoa({ id: 1 }, { quyen: false }), false); assert.equal(LC.duocSuaXoa({ id: 1 }, { quyen: true }), true); assert.equal(LC.duocSuaXoa(null, { quyen: true }), false);
  });
  it('xoá lịch không phải của mình (máy chủ xoá 0 dòng) → báo "chỉ người tạo được xóa"', async () => {
    MC.datMayChu(sbGia({ 'rpc:xoa_lich': OK(0), 'from:lich_cong_tac': OK([]) }));
    await assert.rejects(LC.xoa('e1'), /chỉ người tạo/);
  });
  it('ngày đã qua: hôm qua → đã qua; hôm nay, rỗng → chưa qua', () => { assert.equal(LC.ngayDaQua('2027-01-09', '2027-01-10'), true); assert.equal(LC.ngayDaQua('2027-01-10', '2027-01-10'), false); assert.equal(LC.ngayDaQua('', '2027-01-10'), false); });
});

describe('Tài khoản — số điện thoại, mã nghề, lỗi máy chủ (luật: quản trị mới vào được)', () => {
  it('số 10 chữ số bắt đầu 0 → được; có dấu cách, chấm → lọc còn số', () => { assert.equal(TK.kiemSoMoi({}, '0909123456'), null); assert.equal(TK.kiemSoMoi({}, '0909 123.456'), null); });
  it('9 số, 11 số, không bắt đầu 0, lẫn chữ còn 9 số → chặn', () => ['090912345', '09091234567', '1909123456', '09a9123456'].forEach(v => assert.match(TK.kiemSoMoi({}, v), /10 chữ số/, v)));
  it('ô rỗng khi người chưa có số → "Số không đổi" (không gửi máy chủ)', () => assert.equal(TK.kiemSoMoi({}, ''), 'Số không đổi'));
  it('số giống số cũ → "Số không đổi"', () => assert.equal(TK.kiemSoMoi({ so_dien_thoai: '0909123456' }, '0909-123-456'), 'Số không đổi'));
  it('mã nghề từ tên có dấu: "Điều dưỡng" → dieu_duong; trùng thì thêm _2, _3', () => {
    assert.equal(TK.taoMaNghe('Điều dưỡng', []), 'dieu_duong'); assert.equal(TK.taoMaNghe('Điều dưỡng', ['dieu_duong', 'dieu_duong_2']), 'dieu_duong_3');
  });
  it('mã nghề từ tên bắt đầu bằng số / toàn ký tự lạ / rỗng → vẫn ra mã hợp lệ bắt đầu bằng chữ', () => {
    ['3D', '!!!', '', null].forEach(t => assert.match(TK.taoMaNghe(t, []), /^[a-z][a-z0-9_]*$/, String(t)));
  });
  it('tên rất dài → mã tối đa 36 ký tự (không kể đuôi trùng)', () => assert.ok(TK.taoMaNghe('Kỹ thuật viên '.repeat(10), []).length <= 36));
  it('lỗi máy chủ tiếng Anh → câu tiếng Việt; câu tiếng Việt giữ nguyên; rỗng → câu chung', () => {
    assert.equal(TK.loiVN('new row violates row-level security policy'), 'Chức năng dành cho quản trị');
    assert.equal(TK.loiVN('duplicate key value violates unique constraint "nguoi_dung_ma_nv_key"'), 'Mã nhân viên này đã có');
    assert.equal(TK.loiVN('Phải chọn khoa'), 'Phải chọn khoa'); assert.equal(TK.loiVN(null), 'Không làm được, thử lại');
  });
  it('chỉ Quản trị vào màn Tài khoản; trưởng khoa, nhân viên thì không', () => { assert.equal(TK.vaoDuoc(VAI.quanTri), true); assert.equal(TK.vaoDuoc(VAI.truongKhoa), false); });
});

describe('Soạn văn bản — form, ngày, số La Mã', () => {
  const mau = { o_nhap: [{ ma: 'so_tien', nhan: 'Số tiền', bat_buoc: true }] };
  it('đủ thông tin → không lỗi', () => assert.equal(VB.kiemForm(mau, 'Mua vật tư', { so_tien: '1000' }, [1]), ''));
  it('chưa chọn loại / Về việc rỗng / Về việc 301 ký tự / thiếu ô bắt buộc / không căn cứ → báo đúng câu', () => {
    assert.equal(VB.kiemForm(null, 'x', {}, [1]), 'Chọn loại văn bản'); assert.equal(VB.kiemForm(mau, '  ', {}, [1]), 'Ghi nội dung Về việc');
    assert.match(VB.kiemForm(mau, 'a'.repeat(301), {}, [1]), /quá dài/); assert.equal(VB.kiemForm(mau, 'x', { so_tien: ' ' }, [1]), 'Điền mục "Số tiền"');
    assert.equal(VB.kiemForm(mau, 'x', { so_tien: '1' }, []), 'Chọn ít nhất một căn cứ pháp lý');
  });
  it('Về việc đúng 300 ký tự → được', () => assert.equal(VB.kiemForm(mau, 'a'.repeat(300), { so_tien: '1' }, [1]), ''));
  it('viết ngày theo thể thức: tháng 1, 2 có số 0 ("tháng 01"), từ tháng 3 không', () => {
    assert.equal(VB.vietNgay('2027-01-05'), ' ngày 05 tháng 01 năm 2027'); assert.equal(VB.vietNgay('2027-12-25'), ' ngày 25 tháng 12 năm 2027');
  });
  it('ngày sai dạng / rỗng → chuỗi rỗng', () => ['', null, '05/01/2027', '2027-1-5'].forEach(v => assert.equal(VB.vietNgay(v), '')));
  it('số La Mã 1 → I, 12 → XII; ngoài 1–12 → số thường', () => { assert.equal(VB.soLaMa(1), 'I'); assert.equal(VB.soLaMa(12), 'XII'); assert.equal(VB.soLaMa(13), '13'); assert.equal(VB.soLaMa(0), '0'); });
});

describe('Kế hoạch – sử dụng — số tiền, tệp, kiểm ghi', () => {
  it('chia nghìn: 1234567 → 1.234.567; rỗng/0 → rỗng', () => { assert.equal(KH.chiaNghin(1234567), '1.234.567'); assert.equal(KH.chiaNghin(''), ''); assert.equal(KH.chiaNghin(0), ''); });
  it('lọc số: "1.200.000 đ" → 1200000; "00012" → 12; chữ → rỗng', () => { assert.equal(KH.chiSo('1.200.000 đ'), '1200000'); assert.equal(KH.chiSo('00012'), '12'); assert.equal(KH.chiSo('abc'), ''); });
  it('kiểu tệp theo đuôi; đuôi lạ mà kiểu trình duyệt hợp lệ → theo kiểu; cả hai lạ → rỗng', () => {
    assert.equal(KH.kieuTep('a.PDF'), 'application/pdf'); assert.equal(KH.kieuTep('anh', 'image/png'), 'image/png'); assert.equal(KH.kieuTep('a.exe', 'application/x-msdownload'), '');
  });
  it('kiểm ghi: tệp đang tải / tải lỗi / chưa có số tiền / chưa chọn hạng mục / rỗng → báo đúng câu', () => {
    assert.match(KH.kiemGhi([{ up: 'dang' }], 1, 0), /Đợi hồ sơ tải lên/); assert.match(KH.kiemGhi([{ up: 'loi' }], 1, 0), /chưa tải lên được/);
    assert.match(KH.kiemGhi([{ so: 0 }], 1, 0), /chưa có số tiền/); assert.match(KH.kiemGhi([{ so: 5 }], null, 0), /chưa chọn hạng mục/);
    assert.equal(KH.kiemGhi([], null, 0), 'Thả hồ sơ hoặc nhập số tiền'); assert.equal(KH.kiemGhi([], null, 100), 'Chọn khoản chi cho số nhập tay');
    assert.equal(KH.kiemGhi([{ so: 5, muc: 'a' }], null, 0), '');
  });
  it('số tiền âm hoặc chữ (NaN) trên hồ sơ → coi như chưa có số tiền', () => { assert.match(KH.kiemGhi([{ so: -5 }], 1, 0), /chưa có số tiền/); assert.match(KH.kiemGhi([{ so: NaN }], 1, 0), /chưa có số tiền/); });
});

describe('Tra cứu, Quản trị, Lịch công ty — trình bày', () => {
  it('bỏ dấu: "Đái tháo  đường" → "dai thao duong"; null → rỗng', () => { assert.equal(TC.khongDau('Đái tháo  đường'), 'dai thao duong'); assert.equal(TC.khongDau(null), ''); });
  it('tiền null → rỗng; 0 → "0 đ"', () => { assert.equal(TC.tien(null), ''); assert.equal(TC.tien(0), '0 đ'); });
  it('dung lượng: 0/null → rỗng; 1.500 byte → "2 KB"; 2.500.000.000 → "2.5 GB"', () => { assert.equal(QT.doiByte(0), ''); assert.equal(QT.doiByte(1500), '2 KB'); assert.equal(QT.doiByte(2.5e9), '2.5 GB'); });
  it('dashboard quản trị chỉ mở trên máy tính (rộng đủ), chỉ người có quyền quan_tri (luật 30/12)', () => {
    assert.equal(QT.laMayTinh(QT.RONG_MAY_TINH), true); assert.equal(QT.laMayTinh(QT.RONG_MAY_TINH - 1), false);
    assert.equal(QT.vaoDuoc(VAI.quanTri), true); assert.equal(QT.vaoDuoc(VAI.bgd), false); assert.equal(QT.vaoDuoc(null), false);
  });
  it('nhãn tuần lịch công ty: "Từ 04/01 đến 10/01/2027"; tuần null → rỗng', () => {
    assert.equal(LCT.nhanTuan({ tu_ngay: '2027-01-04', den_ngay: '2027-01-10' }), 'Từ 04/01 đến 10/01/2027'); assert.equal(LCT.nhanTuan(null), '');
  });
});

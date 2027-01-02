// QA — phần dùng chung: ngày (src/chung/ngay.js), quyền người đăng nhập (src/chung/phien.js).
// Đạt: mọi assert đúng. Không đạt: một assert sai, hoặc hàm ném lỗi ở ca không được ném.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { src, VAI } from './mau.mjs';

const N = await src('chung/ngay.js'), P = await src('chung/phien.js');

describe('Ngày — happy path', () => {
  it('cộng ngày qua cuối tháng, cuối năm: 2026-12-31 + 1 = 2027-01-01', () => assert.equal(N.add('2026-12-31', 1), '2027-01-01'));
  it('trừ ngày: 2027-03-01 − 1 = 2027-02-28 (năm thường)', () => assert.equal(N.add('2027-03-01', -1), '2027-02-28'));
  it('thứ hai đầu tuần của 03/01/2027 (chủ nhật) là 28/12/2026', () => assert.equal(N.monday('2027-01-03'), '2026-12-28'));
  it('thứ của 01/01/2027 là Sáu', () => assert.equal(N.thu('2027-01-01'), 'Sáu'));
  it('danh sách ngày 30/12 → 02/01 đủ 4 ngày, đúng thứ tự', () => assert.deepEqual(N.days('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']));
});

describe('Ngày — biên, rỗng', () => {
  it('năm nhuận 2028: 28/02 + 1 = 29/02', () => assert.equal(N.add('2028-02-28', 1), '2028-02-29'));
  it('từ ngày = đến ngày: đúng 1 ngày', () => assert.deepEqual(N.days('2027-01-05', '2027-01-05'), ['2027-01-05']));
  it('đến ngày trước từ ngày: danh sách rỗng, không lặp', () => assert.deepEqual(N.days('2027-01-05', '2027-01-04'), []));
  it('dm() ghi ngày/tháng có số 0 đầu: 05/01', () => assert.equal(N.dm('2027-01-05'), '05/01'));
});

describe('Quyền người đăng nhập — happy path', () => {
  it('trưởng khoa có quan_ly_khoa: là lãnh đạo', () => assert.equal(P.laLanhDao(VAI.truongKhoa), true));
  it('giám đốc có toan_vien: là lãnh đạo', () => assert.equal(P.laLanhDao(VAI.bgd), true));
  it('nhân viên thường: không phải lãnh đạo, không có quyền quan_tri', () => { assert.equal(P.laLanhDao(VAI.nhanVien), false); assert.equal(P.coQuyen('quan_tri', VAI.nhanVien), false); });
});

describe('Quyền — null, rỗng, dữ liệu hỏng (luật 3.0.0: quyền một nguồn, không suy từ cột cũ)', () => {
  it('người null/undefined: không có quyền, không ném lỗi', () => { assert.equal(P.coQuyen('quan_tri', null), false); assert.equal(P.coQuyen('quan_tri', undefined), false); });
  it('quyen không phải mảng (chuỗi "quan_tri"): không có quyền', () => assert.equal(P.coQuyen('quan_tri', { quyen: 'quan_tri' }), false));
  it('quyen là object {quan_tri:true}: không có quyền', () => assert.equal(P.coQuyen('quan_tri', { quyen: { quan_tri: true } }), false));
  it('cột cũ la_quan_tri=true, vai_tro=admin: không còn cho quyền', () => assert.equal(P.coQuyen('quan_tri', { la_quan_tri: true, vai_tro: 'admin', quyen: [] }), false));
  it('mã quyền viết hoa/khác chữ không khớp: QUAN_TRI ≠ quan_tri', () => assert.equal(P.coQuyen('quan_tri', { quyen: ['QUAN_TRI'] }), false));
  it('chưa đăng nhập (chưa datToi, không có window): toi() trả {} và không có quyền', () => { P.datToi(null); assert.deepEqual(P.toi(), {}); assert.equal(P.coQuyen('toan_vien'), false); });
});

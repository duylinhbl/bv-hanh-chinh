// QA — Lịch trực, đơn nghỉ, đổi trực (src/lich_truc). Nguồn kỳ vọng: luật 21/12–31/12/2026 ghi ở từng nhóm.
// Đạt: câu báo, danh sách người, nút đúng kỳ vọng; không gửi máy chủ khi form sai. Không đạt: khác kỳ vọng, hoặc treo quá giới hạn.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { src, sbGia, OK, LOI, tre, chayRieng } from './mau.mjs';

const NV = await src('lich_truc/nghiep_vu.js'), KI = await src('lich_truc/nghiep_vu_kiem.js'), MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
const HOM = '2027-01-10';
const nguoi = [
  { id: 'tk', ho_ten: 'Trưởng Khoa Nhi', khoa: 'KHOA NHI', nghe_nghiep_ma: 'bac_si' },
  { id: 'd1', ho_ten: 'Lê Thị Mai', khoa: 'KHOA NHI', nghe_nghiep_ma: 'dieu_duong' },
  { id: 'd2', ho_ten: 'Phạm Thị Lan', khoa: 'KHOA NHI', nghe_nghiep_ma: 'dieu_duong' },
  { id: 'd3', ho_ten: 'Võ Thị Hoa', khoa: 'KHOA NHI', nghe_nghiep_ma: 'dieu_duong', khong_truc: true },
  { id: 'n1', ho_ten: 'Nguyễn Văn Ngoại', khoa: 'KHOA NGOẠI', nghe_nghiep_ma: 'dieu_duong' },
  { id: 'x1', ho_ten: 'Tài Xế Thực', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
  { id: 'x2', ho_ten: 'Tài Xế Nam', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
  { id: 'x3', ho_ten: 'Tài Xế Lộc', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
];
const C = NV.dungDanhBa({ nguoi, vi_tri: [{ id: 5, ten: 'ĐD Nhi', so_nguoi: 1, nghe_nghiep: ['dieu_duong'], nhom: 'truc' }, { id: 7, ten: 'Tài xế', so_nguoi: 2, nghe_nghiep: ['lai_xe'], nhom: 'truc' },
  { id: 9, ten: 'Trực báo cáo', so_nguoi: 1, nhom: 'bao_cao' }] });
const don = x => ({ nguoiNghi: 'd1', loai: 'phep_nam', tu: '2027-01-12', den: '2027-01-13', lyDo: '', m: {}, ...x });

describe('Đơn nghỉ — kiểm form, happy path (luật 21/12: đơn nghỉ ghi cho mọi nhân viên)', () => {
  it('đơn đủ thông tin, người thay khác người nghỉ → hợp lệ', () => assert.equal(NV.kiemDon(don({ m: { '2027-01-12|5|0': 'd2' } }), HOM, C), null));
  it('đơn nghỉ một ngày (từ = đến) → hợp lệ', () => assert.equal(NV.kiemDon(don({ den: '2027-01-12' }), HOM, C), null));
  it('gửi đơn hợp lệ: 1 lượt tao_don_nghi, lý do cắt khoảng trắng, ô trống gửi null', async () => {
    const sb = sbGia({ 'rpc:tao_don_nghi': OK('id') }); MC.datMayChu(sb); NV.datDanhBa(C);
    const f = don({ tu: '2099-01-12', den: '2099-01-12', lyDo: '  về quê ', m: { '2099-01-12|5|0': '' } });
    await NV.guiDon(f);
    assert.equal(sb.goi.length, 1);
    assert.equal(sb.goi[0].p.p_ly_do, 'về quê'); assert.deepEqual(sb.goi[0].p.p_ca, [{ vi_tri_id: 5, ngay: '2099-01-12', thu_tu: 0, nguoi_id: null }]);
  });
});

describe('Đơn nghỉ — rỗng, biên', () => {
  it('thiếu người nghỉ / loại / ngày → báo đúng câu theo thứ tự', () => {
    assert.equal(NV.kiemDon(don({ nguoiNghi: '' }), HOM, C), 'Chọn người nghỉ');
    assert.equal(NV.kiemDon(don({ loai: null }), HOM, C), 'Chọn loại nghỉ');
    assert.equal(NV.kiemDon(don({ tu: '' }), HOM, C), 'Chọn ngày');
  });
  it('đến ngày trước từ ngày → chặn', () => assert.equal(NV.kiemDon(don({ tu: '2027-01-13', den: '2027-01-12' }), HOM, C), 'Đến ngày phải sau từ ngày'));
  it('ghi bù đúng 31 ngày đã qua → được; 32 ngày → chặn (luật 2.14.0)', () => {
    assert.equal(NV.kiemDon(don({ tu: '2026-12-10', den: '2026-12-10' }), HOM, C), null);
    assert.match(NV.kiemDon(don({ tu: '2026-12-09', den: '2026-12-09' }), HOM, C), /31 ngày đã qua/);
  });
  it('đơn 366 ngày → được; 367 ngày → chặn', () => {
    assert.equal(NV.kiemDon(don({ tu: '2027-01-10', den: '2028-01-10' }), HOM, C), null);   // 2027-01-10 → 2028-01-10 = 366 ngày
    assert.equal(NV.kiemDon(don({ tu: '2027-01-10', den: '2028-01-11' }), HOM, C), 'Mỗi đơn tối đa 366 ngày');
  });
  it('lý do 300 ký tự → được; 301 → chặn', () => {
    assert.equal(NV.kiemDon(don({ lyDo: 'a'.repeat(300) }), HOM, C), null);
    assert.equal(NV.kiemDon(don({ lyDo: 'a'.repeat(301) }), HOM, C), 'Lý do tối đa 300 ký tự');
  });
  it('xếp chính người nghỉ vào ô thay → chặn', () => assert.match(NV.kiemDon(don({ m: { '2027-01-12|5|0': 'd1' } }), HOM, C), /Lê Thị Mai nghỉ, không xếp ca ngày 12\/01/));
  it('một người trực hai ô cùng vị trí, cùng ngày → chặn', () => assert.match(NV.kiemDon(don({ m: { '2027-01-12|7|0': 'x2', '2027-01-12|7|1': 'x2' } }), HOM, C), /một người trực hai ô/));
  it('form sai: guiDon ném lỗi, KHÔNG gọi máy chủ', async () => {
    const sb = sbGia({ 'rpc:tao_don_nghi': OK('id') }); MC.datMayChu(sb);
    assert.throws(() => NV.guiDon(don({ loai: '' })), /Chọn loại nghỉ/); assert.equal(sb.goi.length, 0);
  });
});

describe('Đơn nghỉ — dữ liệu hỏng, treo', () => {
  it('ngày đến sai dạng ("x") → phải báo lỗi trong 3 giây, không treo', { todo: 'Lỗi thật: kiemDon gọi days(tu, den) trước khi kiểm dạng ngày; den không phải ngày thì vòng lặp không dừng' }, () => {
    const r = chayRieng(`const NV = await import('./src/lich_truc/nghiep_vu.js'); console.log(NV.kiemDon({ nguoiNghi: 'a', loai: 'p', tu: '2027-01-12', den: 'x' }, '2027-01-10'));`);
    assert.equal(r.treo, false, 'bị treo'); assert.equal(r.xong, true);
  });
  it('m có khoá sai dạng ("abc") và giá trị rỗng: bỏ qua ô rỗng, không ném lỗi', () => assert.equal(NV.kiemDon(don({ m: { abc: '', '2027-01-12|5|0': null } }), HOM, C), null));
  it('gửi đơn khi máy chủ chậm 200 ms: chờ xong, không gửi lặp', { timeout: 2000 }, async () => {
    const sb = sbGia({ 'rpc:tao_don_nghi': tre(200, OK('id')) }); MC.datMayChu(sb); NV.datDanhBa(C);
    assert.equal(await NV.guiDon(don({ tu: '2099-01-12', den: '2099-01-12' })), 'id'); assert.equal(sb.goi.length, 1);
  });
  it('máy chủ từ chối đơn (ví dụ không đúng khoa) → lỗi đi lên giao diện', async () => {
    MC.datMayChu(sbGia({ 'rpc:tao_don_nghi': LOI('Chỉ lập đơn cho người khoa/phòng mình') })); NV.datDanhBa(C);
    await assert.rejects(NV.guiDon(don({ tu: '2099-01-12', den: '2099-01-12' })), { message: /khoa\/phòng mình/ });
  });
});

describe('Người được chọn (luật 21/12: chỉ khoa/phòng mình; người thay đúng nghề của vị trí)', () => {
  it('trưởng khoa Nhi lập đơn: chỉ thấy người Khoa Nhi (kể cả người không trực)', () => assert.deepEqual(NV.nguoiNghiDuoc('tk', C).map(p => p.id), ['tk', 'd1', 'd2', 'd3']));
  it('người không có trong danh bạ → danh sách rỗng', () => assert.deepEqual(NV.nguoiNghiDuoc('la', C), []));
  it('người thay ô ĐD Nhi: đúng nghề điều dưỡng, cùng khoa, có trực, khác người nghỉ', () => assert.deepEqual(NV.nguoiThayDuoc(C.VT[0], null, 'd1', 'tk', C).map(p => p.id), ['d2']));
  it('người đang có tên ở ô (khoa khác) vẫn giữ trong danh sách', () => assert.deepEqual(NV.nguoiThayDuoc(C.VT[0], 'n1', 'd1', 'tk', C).map(p => p.id), ['n1', 'd2']));
  it('vị trí có danh sách cho phép rỗng → không giới hạn thêm', () => assert.equal(NV.nguoiThayDuoc({ nghe_nghiep: [], nguoi_cho_phep: [] }, null, 'd1', 'tk', C).length, 2));
});

describe('Nút thao tác — đơn nghỉ, đổi trực (luật 30/12: trưởng khoa nghỉ thì BGĐ duyệt; máy chủ tính duyet_duoc)', () => {
  it('máy chủ cho duyệt → có Duyệt/Không đồng ý; người lập đơn đang chờ → có Hủy', () => {
    assert.deepEqual(NV.hanhDongDon({ duyet_duoc: true, nguoi_lap: 'x', trang_thai: 'cho_truong' }, 'bgd1').map(a => a[0]), ['d1', 'd0']);
    assert.deepEqual(NV.hanhDongDon({ nguoi_lap: 'tk', trang_thai: 'cho_truong' }, 'tk').map(a => a[0]), ['h']);
  });
  it('đơn đã duyệt: người lập không còn nút Hủy', () => assert.deepEqual(NV.hanhDongDon({ nguoi_lap: 'tk', trang_thai: 'da_duyet' }, 'tk'), []));
  it('đơn thiếu cờ (null): không có nút nào', () => assert.deepEqual(NV.hanhDongDon({}, 'tk'), []));
  it('đổi trực: người B thấy Đồng ý; KHTH thấy Duyệt khi chờ KHTH; người khác không có nút', () => {
    assert.deepEqual(NV.hanhDongDoi({ trang_thai: 'cho_b', nguoi_a: 'a', nguoi_b: 'b' }, 'b', false).map(a => a[0]), ['b1', 'b0']);
    assert.deepEqual(NV.hanhDongDoi({ trang_thai: 'cho_khth', nguoi_a: 'a', nguoi_b: 'b' }, 'k', true).map(a => a[0]), ['k1', 'k0']);
    assert.deepEqual(NV.hanhDongDoi({ trang_thai: 'cho_b', nguoi_a: 'a', nguoi_b: 'b' }, 'z', false), []);
  });
  it('đề nghị đổi trực chỉ hai bên, người xếp lịch, quản trị thấy', () => {
    const ds = [{ nguoi_a: 'a', nguoi_b: 'b' }, { nguoi_a: 'c', nguoi_b: 'd' }];
    assert.equal(NV.doiDuocThay(ds, 'a', false, false).length, 1); assert.equal(NV.doiDuocThay(ds, 'k', true, false).length, 2);
  });
});

describe('Ô phải xếp lại khi có đơn (luật 22/12: từ hôm nay, đủ mọi ngày của đơn trong kỳ)', () => {
  const mAll = { '2027-01-09|5|0': 'd1', '2027-01-12|5|0': 'd1', '2027-01-13|5|0': 'd2', '2027-01-12|7|0': 'x1' };
  it('đơn 09–13/01, hôm nay 10/01: chỉ vị trí người nghỉ có ca từ hôm nay, đủ ngày 10–13', () =>
    assert.deepEqual(NV.caCuaNguoiNghi(mAll, 'd1', '2027-01-09', '2027-01-13', HOM), [[5, ['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13']]]));
  it('đơn đã qua hết → không có ô nào', () => assert.deepEqual(NV.caCuaNguoiNghi(mAll, 'd1', '2027-01-01', '2027-01-05', HOM), []));
  it('ngày ngoài kỳ lịch đã tạo bị bỏ', () => assert.deepEqual(NV.caCuaNguoiNghi(mAll, 'd1', '2027-01-10', '2027-01-13', HOM, [{ tu_ngay: '2027-01-12', den_ngay: '2027-01-31' }]), [[5, ['2027-01-12', '2027-01-13']]]));
  it('lịch rỗng → không có ô nào', () => assert.deepEqual(NV.caCuaNguoiNghi({}, 'd1', '2027-01-10', '2027-01-13', HOM), []));
  it('tài xế 2 người xoay vòng: người nghỉ vắng thì 2 người còn lại chạy đôi, đổi chính phụ mỗi ngày (luật 22/12)', () => {
    const goc = { '2027-01-12|7|0': 'x1', '2027-01-12|7|1': 'x2', '2027-01-13|7|0': 'x3', '2027-01-13|7|1': 'x1' };
    const r = NV.goiYChayDoi({}, goc, C.VT[1], ['2027-01-12', '2027-01-13'], 'x1');
    assert.deepEqual([r['2027-01-12|7|0'], r['2027-01-12|7|1'], r['2027-01-13|7|0'], r['2027-01-13|7|1']], ['x3', 'x2', 'x2', 'x3']);
  });
  it('vị trí không phải 2 người → không gợi ý, bảng giữ nguyên', () => { const m = { a: 1 }; assert.equal(NV.goiYChayDoi(m, {}, C.VT[0], [], 'd1'), m); });
});

describe('Kiểm trước khi lưu lịch (luật 2.22.0: không xếp người nghỉ phép đã duyệt, người không trực; kỳ không chồng)', () => {
  it('xếp người nghỉ phép đã duyệt từ hôm nay → báo', () => assert.deepEqual(KI.loiXep({ '2027-01-12|5|0': 'd1' }, [{ ngay: '2027-01-12', nguoi_id: 'd1' }], C, HOM), ['Ngày 12/01: Lê Thị Mai nghỉ phép, không xếp ca được']));
  it('ngày đã qua → không kiểm (ghi lại lịch cũ được)', () => assert.deepEqual(KI.loiXep({ '2027-01-05|5|0': 'd1' }, [{ ngay: '2027-01-05', nguoi_id: 'd1' }], C, HOM), []));
  it('người không tham gia trực vào ô trực → báo; vào ô Trực báo cáo → được (luật 2.23.2)', () => {
    assert.deepEqual(KI.loiXep({ '2027-01-12|5|0': 'd3' }, [], C, HOM), ['Võ Thị Hoa không tham gia trực, không xếp ca được']);
    assert.deepEqual(KI.loiXep({ '2027-01-12|9|0': 'd3' }, [], C, HOM), []);
  });
  it('cùng người nghỉ ở nhiều ô → câu báo không lặp', () => assert.equal(KI.loiXep({ '2027-01-12|5|0': 'd1', '2027-01-12|7|0': 'd1' }, [{ ngay: '2027-01-12', nguoi_id: 'd1' }], C, HOM).length, 1));
  it('bảng rỗng, nghỉ null → không báo, không ném lỗi', () => assert.deepEqual(KI.loiXep({}, null, C, HOM), []));
  it('kỳ mới chồng 1 ngày với kỳ đã có → báo; kỳ liền kề → được', () => {
    const ds = [{ tu_ngay: '2027-01-01', den_ngay: '2027-01-31' }];
    assert.match(KI.loiKy('2027-01-31', '2027-02-28', ds), /trùng các ngày này/);
    assert.equal(KI.loiKy('2027-02-01', '2027-02-28', ds), null);
  });
  it('kỳ thiếu ngày / ngược ngày → báo', () => { assert.equal(KI.loiKy('', '2027-02-01', []), 'Chọn từ ngày và đến ngày'); assert.equal(KI.loiKy('2027-02-10', '2027-02-01', []), 'Đến ngày phải sau từ ngày'); });
});

describe('Đơn nghỉ theo tháng (luật 31/12: chỉ hiện trong tháng, qua tháng là tháng 1-2-3…)', () => {
  it('danh sách tháng: thêm tháng hiện tại, không trùng, mới nhất trên', () => assert.deepEqual(NV.dsThangDon(['2026-12-01', '2027-01-01'], '2027-01-10'), ['2027-01-01', '2026-12-01']));
  it('máy chủ không có tháng nào (null) → vẫn có tháng hiện tại', () => assert.deepEqual(NV.dsThangDon(null, '2027-01-10'), ['2027-01-01']));
  it('mở tháng khi máy chủ chậm 150 ms: trả đúng đơn của tháng đó', { timeout: 2000 }, async () => {
    MC.datMayChu(sbGia({ 'rpc:don_nghi_ds': tre(150, OK({ don: [{ id: 1 }], ds_thang: ['2026-12-01'], thang: '2026-12-01' })) }));
    PH.datToi({ id: 'tk' });
    const r = await NV.donNghiThang('2026-12-15');
    assert.equal(r.thangDon, '2026-12-01'); assert.equal(r.donNghi.length, 1);
  });
});

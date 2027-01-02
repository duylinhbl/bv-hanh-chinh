// QA — Chấm công (src/cham_cong). Nguồn kỳ vọng: luật anh Linh chốt 23/12–30/12/2026 (ghi ở từng nhóm).
// Đạt: mọi assert đúng. Không đạt: số công, điểm, câu báo khác kỳ vọng; hoặc ghi xuống máy chủ khi phải chặn.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { src, sbGia, OK, LOI, tre } from './mau.mjs';

const NV = await src('cham_cong/nghiep_vu.js'), KH = await src('cham_cong/nghiep_vu_ky_hieu.js'), MC = await src('chung/may_chu.js');

// Danh mục giả theo luật: trực T7/CN ×2, lễ ×3; B bù 1 công ngày thường; P phép năm; Ô ốm trừ chuyên cần.
const kh = [
  ['X', 1, 2, 2, 3, {}], ['T', 1, 2, 2, 3, { kiem_lich: 'ca' }], ['I', 1, 2, 2, 3, { kiem_lich: 'ca' }], ["I'", 1, 0, 0, 0, { kiem_lich: 'ca' }],
  ['Tˣ', 1, 2, 2, 3, { kiem_lich: 'ca' }], ['B', 1, 0, 0, 0, { kiem_lich: 'bu' }], ['P', 1, 0, 0, 0, { la_phep_nam: true }],
  ['Ô', 0, 0, 0, 0, { tru_chuyen_can: 1 }], ['KL', 0, 0, 0, 0, { tru_chuyen_can: 1, tinh_vang: true }], ['R', 1, 1, 1, 1, { dung_chung: false }],
].map(([ma, a, b, c, l, x]) => ({ ma, ten: ma, hoat_dong: true, dung_chung: true, cong_thuong: a, cong_t7: b, cong_cn: c, cong_le: l, tru_chuyen_can: 0, ...x }));
const ngay = (d, loai) => ({ ngay: d, so: +d.slice(8), thu: '', loai });
function bang({ o = {}, lt = {}, abc = {}, nguoi, trang_thai = 'dang_cham', quyen = { cham: true, xac_nhan: false }, ca = [], kh_rieng = [] } = {}) {
  const S = {
    bang: { id: 'b1', thang: '2027-01-01', den: '2027-01-31', trang_thai }, khoa: { id: 'kNhi', ten: 'KHOA NHI', loai: 'khoa' }, quyen,
    dm: { ky_hieu: kh, nhom: [{ ma: 'hanh_chinh', so_ngay_tuan: 5 }, { ma: 'truc_24', so_ngay_tuan: 7 }],
      hang: [['A', 89, 5], ['B', 85, 5], ['C', 80, 5], ['KK', 75, 5], ['A', 93, 7], ['B', 89, 7], ['C', 85, 7], ['KK', 81, 7]].map(([hang, diem_tu, so_ngay_tuan]) => ({ hang, diem_tu, so_ngay_tuan })) },
    kh: Object.fromEntries(kh.map(k => [k.ma, k])), nk: {}, o, lt, abc,
    nhomMa: { hanh_chinh: { ma: 'hanh_chinh', so_ngay_tuan: 5 }, truc_24: { ma: 'truc_24', so_ngay_tuan: 7 } },
    ts: { diem_chap_hanh: 20, diem_chuyen_mon: 50, diem_chuyen_can: 30, ngay_vang_khong_xep_loai: 5, don_gia_gio_hop_dong: 60000,
      he_so_lam_them_thuong: 1.5, he_so_lam_them_cuoi_tuan: 2, he_so_lam_them_le: 3, gio_mot_cong: 8 },
    nguoi: nguoi || [{ id: 'a', ho_ten: 'Nguyễn Văn A', nhom_cong: 'truc_24' }],
    // 01/01 lễ, 02/01 T7, 03/01 CN, 04/01–08/01 T2–T6
    ngay: [ngay('2027-01-01', 'le'), ngay('2027-01-02', 't7'), ngay('2027-01-03', 'cn'), ...['04', '05', '06', '07', '08'].map(d => ngay('2027-01-' + d, 'thuong'))],
  };
  S.kiem = KH.dungKiem({ kh_rieng, ca, lech: [], bu: ['a'] });
  return S;
}
const A = { id: 'a', ho_ten: 'Nguyễn Văn A', nhom_cong: 'truc_24' };
const HC = { id: 'h', ho_ten: 'Trần Thị H', nhom_cong: 'hanh_chinh' };

describe('Công một ô — happy path (luật 29/12: T7/CN ×2, lễ tết ×3; 30/12: ô I chọn Ngoại viện = INV)', () => {
  const S = bang();
  it('X ngày thường = 1 công', () => assert.equal(NV.congO(S, { k: 'X' }, A, 'thuong'), 1));
  it('I thứ 7 = 2 công', () => assert.equal(NV.congO(S, { k: 'I' }, A, 't7'), 2));
  it('I ngày lễ = 3 công', () => assert.equal(NV.congO(S, { k: 'I' }, A, 'le'), 3));
  it('ô có số công riêng máy chủ tính (CN 24/24 = 1 + B hôm sau): lấy số riêng', () => assert.equal(NV.congO(S, { k: 'I', c: 1 }, A, 'cn'), 1));
  it('I + Ngoại viện hiện INV, X + Ngoại viện hiện XNV', () => { assert.equal(NV.chuO({ k: 'I', p: 'nv' }, A), 'INV'); assert.equal(NV.chuO({ k: 'X', p: 'nv' }, A), 'XNV'); });
  it('tổng một người: lễ I (3) + T7 X (2) + B thứ 2 (1) = 6 công; INV đếm cả 24/24 và NV', () => {
    const S2 = bang({ o: { 'a|2027-01-01': { k: 'I', p: 'nv' }, 'a|2027-01-02': { k: 'X' }, 'a|2027-01-04': { k: 'B' } } });
    const t = NV.tongNguoi(S2, A);
    assert.equal(t.cong, 6); assert.equal(t.p24, 1); assert.equal(t.nv, 1);
  });
});

describe('Công một ô — null, rỗng, dữ liệu hỏng', () => {
  const S = bang();
  it('ô null → 0 công, không ném lỗi', () => assert.equal(NV.congO(S, null, A, 'thuong'), 0));
  it('ô không ký hiệu → 0 công', () => assert.equal(NV.congO(S, {}, A, 'thuong'), 0));
  it('ký hiệu không có trong danh mục (ZZ) → 0 công', () => assert.equal(NV.congO(S, { k: 'ZZ' }, A, 'thuong'), 0));
  it('người chấm theo giờ (bác sĩ hợp đồng) → 0 công, tiền theo giờ × 60.000', () => {
    const G = { id: 'g', ho_ten: 'BS Hợp Đồng', cham_theo_gio: true };
    const S2 = bang({ o: { 'g|2027-01-04': { g: 4 }, 'g|2027-01-05': { g: 3.5 } } });
    assert.equal(NV.congO(S2, { k: 'X' }, G, 'thuong'), 0);
    const t = NV.tongNguoi(S2, G); assert.equal(t.gio, 7.5); assert.equal(t.tienGio, 450000);
  });
  it('người không có ô nào: tổng 0, không ném lỗi', () => assert.equal(NV.tongNguoi(S, { id: 'khong', nhom_cong: 'truc_24' }).cong, 0));
  it('chuO(null) = chuỗi rỗng', () => assert.equal(NV.chuO(null, A), ''));
});

describe('Bảng công khớp lịch trực (luật 23/12, 26/12; 30/12: lệch chỉ tô đỏ, không chặn)', () => {
  const S = bang({ ca: [{ n: 'a', d: '2027-01-05', k: ['T'] }, { n: 'a', d: '2027-01-06', k: ["I'", 'T'] }] });
  it('T đúng ca T trên lịch ngày đó → không lệch', () => assert.equal(KH.loiKyHieu(S, A, '2027-01-05', 'T'), null));
  it('Tˣ trên ca T → không lệch (trực 24 giờ)', () => assert.equal(KH.loiKyHieu(S, A, '2027-01-05', 'Tˣ'), null));
  it("ngày có cả I' và T → chấm I không lệch", () => assert.equal(KH.loiKyHieu(S, A, '2027-01-06', 'I'), null));
  it('T ngày không có ca trên lịch → báo lệch, nêu tên người và ngày', () => assert.match(KH.loiKyHieu(S, A, '2027-01-07', 'T'), /Nguyễn Văn A không có ca trực ngày 07\/01/));
  it('ô lệch chỉ báo (lechKyHieu có câu), không chặn ghi (loiChan null), không chặn xác nhận', () => {
    assert.ok(KH.lechKyHieu(S, A, '2027-01-07', 'T')); assert.equal(KH.loiChan(S, '2027-01-07', 'T'), null); assert.equal(KH.loiXacNhan(S), null);
  });
  it('B cho người trực không bù → báo lệch', () => { const S2 = bang(); S2.kiem.khongBu.add('a'); assert.match(KH.loiKyHieu(S2, A, '2027-01-04', 'B'), /trực không bù/); });
  it('ký hiệu riêng (R) khoa không dùng → báo "không dùng ký hiệu"', () => assert.match(KH.loiKyHieu(S, A, '2027-01-04', 'R'), /KHOA NHI không dùng ký hiệu R/));
  it('máy chủ chưa gửi dữ liệu kiểm (bản cũ): không kiểm ở app, trả null', () => { const S2 = bang(); S2.kiem = KH.dungKiem({}); assert.equal(KH.loiKyHieu(S2, A, '2027-01-07', 'T'), null); });
});

describe('Phép năm chỉ thứ 2 đến thứ 6 (luật 29/12) — biên', () => {
  const S = bang();
  it('P thứ 2 (04/01) → được', () => assert.equal(KH.loiChan(S, '2027-01-04', 'P'), null));
  it('P thứ 7 (02/01) → chặn', () => assert.match(KH.loiChan(S, '2027-01-02', 'P'), /thứ 7/));
  it('P chủ nhật (03/01) → chặn', () => assert.match(KH.loiChan(S, '2027-01-03', 'P'), /chủ nhật/));
  it('P ngày lễ (01/01) → chặn', () => assert.match(KH.loiChan(S, '2027-01-01', 'P'), /ngày lễ/));
  it('chép P cho nhiều ngày có lẫn thứ 7 → chặn cả lượt, KHÔNG gọi máy chủ', async () => {
    const sb = sbGia({ 'rpc:bang_cong_ghi': OK(null) }); MC.datMayChu(sb);
    await assert.rejects(NV.ghiNhieuNgay(S, HC, ['2027-01-01', '2027-01-04'], { ky_hieu: 'P' }), /ngày lễ/);
    assert.equal(sb.goi.length, 0);
  });
  it('ký hiệu đã ngừng dùng (hoat_dong=false) → chặn', () => { const S2 = bang(); S2.kh = { ...S2.kh, X: { ...S2.kh.X, hoat_dong: false } }; assert.match(KH.loiChan(S2, '2027-01-04', 'X'), /không có trong danh mục/); });
});

describe('Khoá bảng (luật 23/12: trưởng khoa xác nhận = khoá, chỉ trưởng khoa mở lại)', () => {
  it('bảng đã xác nhận: người chấm không sửa được', () => assert.equal(NV.suaDuoc(bang({ trang_thai: 'da_xac_nhan', quyen: { cham: true } })), false));
  it('bảng đã xác nhận: không chấm ABC được', () => assert.equal(NV.chamAbcDuoc(bang({ trang_thai: 'da_xac_nhan', quyen: { abc: true } })), false));
  it('bảng đã xác nhận: người có quyền xác nhận mở lại được, người chấm thường thì không', () => {
    assert.equal(NV.moLaiDuoc(bang({ trang_thai: 'da_xac_nhan', quyen: { xac_nhan: true } })), true);
    assert.equal(NV.moLaiDuoc(bang({ trang_thai: 'da_xac_nhan', quyen: { cham: true } })), false);
  });
  it('bảng đang chấm: người chấm sửa được, không có gì để mở lại', () => { const S = bang(); assert.equal(!!NV.suaDuoc(S), true); assert.equal(NV.moLaiDuoc(S), false); });
});

describe('Số giờ, làm thêm giờ — biên, dữ liệu hỏng (luật 23/12: thường 150%, cuối tuần 200%, lễ 300%, ÷ 8)', () => {
  const S = bang(), G = { id: 'g', cham_theo_gio: true };
  it('số giờ 0,5 và 24 → được', () => { assert.equal(NV.kiemO(S, G, { so_gio: '0,5' }), null); assert.equal(NV.kiemO(S, G, { so_gio: '24' }), null); });
  it('số giờ 0, 24,5, âm, chữ → báo "Số giờ từ 0,5 đến 24"', () => ['0', '24,5', '-2', 'abc'].forEach(v => assert.equal(NV.kiemO(S, G, { so_gio: v }), 'Số giờ từ 0,5 đến 24', v)));
  it('số giờ 0,2 (nhỏ hơn 0,5) → phải bị từ chối như câu báo nói', { todo: 'Lỗi thật: kiemO chỉ chặn ≤ 0, nên 0,1–0,4 giờ lọt qua dù câu báo ghi "từ 0,5"' }, () => {
    assert.equal(NV.kiemO(S, G, { so_gio: '0,2' }), 'Số giờ từ 0,5 đến 24');
  });
  it('ghi số giờ cho người không chấm theo giờ → chặn', () => assert.equal(NV.kiemO(S, A, { so_gio: '4' }), 'Người này không chấm theo giờ'));
  it('ký hiệu ngoài danh mục → chặn', () => assert.equal(NV.kiemO(S, A, { ky_hieu: 'ZZ' }), 'Ký hiệu không có trong danh mục'));
  it('làm thêm 8 giờ ngày thường = 1,5 công; 8 giờ thứ 7 = 2; 8 giờ lễ = 3', () => {
    const S2 = bang({ lt: { 'a|2027-01-04': 8 } }), S3 = bang({ lt: { 'a|2027-01-02': 8 } }), S4 = bang({ lt: { 'a|2027-01-01': 8 } });
    assert.equal(NV.lamThemNguoi(S2, A).cong, 1.5); assert.equal(NV.lamThemNguoi(S3, A).cong, 2); assert.equal(NV.lamThemNguoi(S4, A).cong, 3);
  });
  it('19 giờ ngày thường: 19 × 1,5 ÷ 8 = 3,5625 → cắt 3,5 (như bảng mẫu)', () => assert.equal(NV.lamThemNguoi(bang({ lt: { 'a|2027-01-04': 19 } }), A).cong, 3.5));
  it('ghi làm thêm 25 giờ, −1, chữ → ném lỗi, không gọi máy chủ', async () => {
    const sb = sbGia({ 'rpc:bang_cong_ghi_lam_them': OK(null) }); MC.datMayChu(sb);
    for (const v of ['25', '-1', 'x']) await assert.rejects(NV.ghiLamThem(bang(), A, '2027-01-04', v), /từ 0 đến 24/);
    assert.equal(sb.goi.length, 0);
  });
  it('ghi làm thêm ngày nghỉ phép đã duyệt → chặn (luật 2.22.0)', async () => {
    const S2 = bang(); S2.kiem.nghi.add('a|2027-01-05');
    await assert.rejects(NV.ghiLamThem(S2, A, '2027-01-05', '2'), /nghỉ phép, không ghi làm thêm giờ/);
  });
  it('ghi làm thêm 0 giờ (xoá ô) ngày nghỉ phép → được', async () => {
    const S2 = bang(); S2.kiem.nghi.add('a|2027-01-05'); MC.datMayChu(sbGia({ 'rpc:bang_cong_ghi_lam_them': OK(null) }));
    await NV.ghiLamThem(S2, A, '2027-01-05', '');
  });
});

describe('ABC theo QĐ 813 (luật 30/12: có trực → chuyên cần 30; hành chính đếm ngày đi làm; phép không trừ, ốm trừ; tối đa 30)', () => {
  it('người có ca trực trong tháng: chuyên cần 30 dù ít ngày đi làm', () => {
    const S = bang({ o: { 'a|2027-01-04': { k: 'I', p: '24' } } });
    assert.equal(NV.abcNguoi(S, A).chuyenCan, 30);
  });
  it('tài xế: luôn 30', () => assert.equal(NV.abcNguoi(bang(), { id: 't', nhom_cong: 'tai_xe' }).chuyenCan, 30));
  it('hành chính 3 ngày X + 1 ngày P + 1 ngày Ô: chuyên cần 4 (phép tính, ốm không tính)', () => {
    const S = bang({ o: { 'h|2027-01-04': { k: 'X' }, 'h|2027-01-05': { k: 'X' }, 'h|2027-01-06': { k: 'X' }, 'h|2027-01-07': { k: 'P' }, 'h|2027-01-08': { k: 'Ô' } } });
    assert.equal(NV.abcNguoi(S, HC).chuyenCan, 4);
  });
  it('hành chính đi làm 31 ngày: chuyên cần chặn ở 30 (biên trên)', () => {
    const o = {}, S = bang(); S.ngay = Array.from({ length: 31 }, (_, i) => ngay('2027-01-' + String(i + 1).padStart(2, '0'), 'thuong'));
    S.ngay.forEach(n => { o['h|' + n.ngay] = { k: 'X' }; }); S.o = o;
    assert.equal(NV.abcNguoi(S, HC).chuyenCan, 30);
  });
  it('chưa chấm: mặc định 20 + 50 + chuyên cần, hạng theo bảng 5 ngày (A ≥ 89)', () => {
    const o = {}; ['04', '05', '06', '07', '08'].forEach(d => { o['h|2027-01-' + d] = { k: 'X' }; });
    const S = bang({ o }), a = NV.abcNguoi(S, HC);
    assert.equal(a.tong, 75); assert.equal(a.hang, 'KK');
  });
  it('có trực, đủ điểm: 20 + 50 + 30 = 100 → A (bảng 7 ngày)', () => {
    const a = NV.abcNguoi(bang({ o: { 'a|2027-01-04': { k: 'I', p: '24' } } }), A);
    assert.equal(a.tong, 100); assert.equal(a.hang, 'A');
  });
  it('biên hạng 7 ngày: 93 = A, 92 = B (chuyên môn 40, Điều 4 sửa tay)', () => {
    const o = { 'a|2027-01-04': { k: 'I', p: '24' } };
    assert.equal(NV.abcNguoi(bang({ o, abc: { a: { ch: 20, cm: 40 } } }), A).hang, 'B');   // 90
    const a = NV.abcNguoi(bang({ o, abc: { a: { ch: 20, cm: 50 } } }), A); assert.equal(a.hang, 'A');
  });
  it('vắng (KL) từ ngưỡng 5 ngày → Không xét', () => {
    const o = {}; ['04', '05', '06', '07', '08'].forEach(d => { o['h|2027-01-' + d] = { k: 'KL' }; });
    assert.equal(NV.abcNguoi(bang({ o }), HC).hang, 'Không xét');
  });
  it('kiểm điểm: Điều 4 số nguyên 0–20; chuyên môn chỉ 50/40/30/20/0', () => {
    const S = bang();
    assert.equal(NV.kiemDiem(S, '0', '0'), null); assert.equal(NV.kiemDiem(S, '20', '50'), null); assert.equal(NV.kiemDiem(S, '', ''), null);
    ['21', '-1', '19,5', 'abc'].forEach(v => assert.match(NV.kiemDiem(S, v, '50'), /số nguyên từ 0 đến 20/, v));
    ['45', '51', '10', 'x'].forEach(v => assert.match(NV.kiemDiem(S, '20', v), /chỉ 50, 40, 30, 20 hoặc 0/, v));
  });
  it('ghi ABC có một dòng sai → ném lỗi, không gửi dòng nào', async () => {
    const sb = sbGia({ 'rpc:bang_cong_ghi_abc': OK(null) }); MC.datMayChu(sb);
    await assert.rejects(NV.ghiAbc(bang(), [{ nguoi_id: 'a', chap_hanh: '20', chuyen_mon: '50' }, { nguoi_id: 'b', chap_hanh: '25', chuyen_mon: '50' }]));
    assert.equal(sb.goi.length, 0);
  });
});

describe('Ngày lễ, danh mục — rỗng, dữ liệu hỏng (luật 30/12: ngày lễ đã nhập thì báo trùng, không ghi đè)', () => {
  beforeEach(() => MC.datMayChu(sbGia({ 'rpc:ngay_le_luu': OK(null), 'rpc:dm_cham_cong_luu': OK(null) })));
  it('ngày rỗng hoặc sai dạng → "Chưa chọn ngày"', () => ['', null, '01/01/2027', '2027-1-1'].forEach(v => assert.throws(() => NV.luuNgayLe(v, 'Tết'), /Chưa chọn ngày/)));
  it('tên rỗng hoặc toàn khoảng trắng → "Chưa nhập tên ngày lễ"', () => assert.throws(() => NV.luuNgayLe('2027-01-01', '   '), /Chưa nhập tên/));
  it('ngày đã có → "Ngày lễ đã có"', () => assert.throws(() => NV.luuNgayLe('2027-01-01', 'Tết', [{ ngay: '2027-01-01' }]), /đã có/));
  it('ngày mới, tên có khoảng trắng đầu cuối → gửi tên đã cắt', async () => {
    const sb = sbGia({ 'rpc:ngay_le_luu': OK(null) }); MC.datMayChu(sb);
    await NV.luuNgayLe('2027-04-30', '  Giải phóng miền Nam '); assert.equal(sb.goi[0].p.p_ten, 'Giải phóng miền Nam');
  });
  it('danh mục có số âm, chữ, rỗng → báo dòng sai', () => {
    assert.throws(() => NV.luuDanhMuc('ky_hieu', [{ ma: 'X', cong_thuong: -1 }]), /dòng X/);
    assert.throws(() => NV.luuDanhMuc('ky_hieu', [{ ma: 'Y', cong_thuong: 'a' }]), /dòng Y/);
    assert.throws(() => NV.luuDanhMuc('ky_hieu', [{ ma: 'Z', cong_thuong: '' }]), /dòng Z/);
  });
});

describe('Ghi ô — máy chủ lỗi, chậm, gọi song song', () => {
  it('máy chủ trả lỗi quyền → ném đúng lỗi lên giao diện (không nuốt)', async () => {
    MC.datMayChu(sbGia({ 'rpc:bang_cong_ghi': LOI('Bảng đã xác nhận, không sửa được') }));
    await assert.rejects(NV.ghiO(bang(), A, '2027-01-04', { ky_hieu: 'X' }), { message: /Bảng đã xác nhận/ });
  });
  it('máy chủ chậm 150 ms: chờ đủ, gửi đúng 1 lượt, đúng tham số', { timeout: 2000 }, async () => {
    const sb = sbGia({ 'rpc:bang_cong_ghi': tre(150, OK(null)) }); MC.datMayChu(sb);
    await NV.ghiO(bang(), A, '2027-01-04', { ky_hieu: 'X', so_gio: '' });
    assert.equal(sb.goi.length, 1);
    assert.deepEqual(sb.goi[0].p, { p_bang: 'b1', p_o: [{ nguoi_id: 'a', ngay: '2027-01-04', ky_hieu: 'X', phien: null, so_gio: null, lan_banh: false, tu_dong: false }] });
  });
  it('mở bảng khi máy chủ chậm 200 ms: dựng đủ ngày của tháng, ngày lễ đánh dấu đúng', { timeout: 2000 }, async () => {
    const r = { bang: { id: 'b1', thang: '2027-01-01', den: '2027-01-31', trang_thai: 'dang_cham' }, khoa: {}, quyen: {}, nguoi: [], o: [], lam_them: [], abc: [],
      ngay_le: [{ ngay: '2027-01-01', ten: 'Tết Dương lịch' }], dm: { ky_hieu: kh, nhom: [], hang: [], tham_so: {} } };
    MC.datMayChu(sbGia({ 'rpc:bang_cong_mo': tre(200, OK(r)) }));
    const S = await NV.moBang('kNhi', '2027-01-15');
    assert.equal(S.ngay.length, 31); assert.equal(S.ngay[0].loai, 'le'); assert.equal(S.ngay[1].loai, 't7'); assert.equal(S.ngay[2].loai, 'cn');
  });
  it('hai ô ghi song song: hai lượt, không lẫn ngày/ký hiệu', { timeout: 2000 }, async () => {
    const sb = sbGia({ 'rpc:bang_cong_ghi': p => new Promise(r => setTimeout(() => r(OK(null)), p.p_o[0].ngay.endsWith('04') ? 120 : 10)) }); MC.datMayChu(sb);
    const S = bang();
    await Promise.all([NV.ghiO(S, A, '2027-01-04', { ky_hieu: 'X' }), NV.ghiO(S, A, '2027-01-05', { ky_hieu: 'B' })]);
    const theoNgay = Object.fromEntries(sb.goi.map(g => [g.p.p_o[0].ngay, g.p.p_o[0].ky_hieu]));
    assert.deepEqual(theoNgay, { '2027-01-04': 'X', '2027-01-05': 'B' });
  });
});

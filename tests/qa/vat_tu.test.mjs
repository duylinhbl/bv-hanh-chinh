// QA — Vật tư (src/vat_tu). Nguồn kỳ vọng: luật 06/12, 24/12/2026, 01/01/2027 ghi ở từng nhóm.
// Đạt: số tiền, định mức, quyền, lượt ghi máy chủ đúng kỳ vọng. Không đạt: khác kỳ vọng, gửi thừa/thiếu lượt, mất món trên màn, treo.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { src, sbGia, OK, LOI, cho, chayRieng, VAI } from './mau.mjs';

const NV = await src('vat_tu/nghiep_vu.js'), MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
const KY = { id: 'ky1', thang: '2027-01-01', trang_thai: 'mo' };
const moMan = (don = null, gia = { A1: 5000, B1: 12000 }, rpc = {}) => {
  const sb = sbGia({ 'rpc:vat_tu_mo': OK({ khoa_id: 'kNhi', ky: KY, don, dong: [], gia, han_muc: { VPP: 300000 } }), ...rpc });
  MC.datMayChu(sb); PH.datToi(VAI.truongKhoa); return sb;
};

describe('Số, tiền, định mức — happy path', () => {
  it('số lượng "1,5" → 1.5; đơn giá "12.500" và "12 500" → 12500', () => { assert.equal(NV.soLuong('1,5'), 1.5); assert.equal(NV.donGia('12.500'), 12500); assert.equal(NV.donGia('12 500'), 12500); });
  it('tổng nhóm VPP = Σ số lượng × đơn giá của nhóm đó', () => assert.equal(NV.tongNhom([{ nhom: 'VPP', so_luong: 2, don_gia: 5000 }, { nhom: 'BM', so_luong: 9, don_gia: 1 }, { nhom: 'VPP', so_luong: 1, don_gia: 3000 }], 'VPP'), 13000));
  it('chi 300.000 trên định mức 300.000 → không vượt; 300.001 → vượt 1 đồng', () => {
    assert.equal(NV.oDinhMuc(300000, 300000).vuot, false);
    const o = NV.oDinhMuc(300001, 300000); assert.equal(o.vuot, true); assert.equal(o.du, 1);
  });
  it('số thành chữ theo phiếu giấy: 41.000 → "Bốn mươi mốt nghìn đồng chẵn"; 1.005.000 → "... không trăm lẻ năm nghìn ..."', () => {
    assert.equal(NV.docSo(41000), 'Bốn mươi mốt nghìn đồng chẵn');
    assert.equal(NV.docSo(1005000), 'Một triệu không trăm lẻ năm nghìn đồng chẵn');
    assert.equal(NV.docSo(115000), 'Một trăm mười lăm nghìn đồng chẵn');
  });
});

describe('Định mức, số — biên, rỗng, dữ liệu hỏng (định mức 0 ở màn phòng = không được đăng ký nhóm đó)', () => {
  it('định mức chưa đặt (null) → chưa đặt, không vượt', () => { const o = NV.oDinhMuc(50000, null); assert.equal(o.chuaDat, true); assert.equal(o.vuot, false); });
  it('định mức 0, chi 1 đồng → vượt', () => assert.equal(NV.oDinhMuc(1, 0).vuot, true));
  it('màn khoa: định mức 0 hoặc thiếu dòng = chưa đặt (null)', () => { assert.equal(NV.dinhMuc({ VPP: 0 }, 'VPP'), null); assert.equal(NV.dinhMuc({}, 'BM'), null); });
  it('chi rỗng/null → 0', () => assert.equal(NV.oDinhMuc(null, 100).chi, 0));
  it('đơn giá chữ "abc" → NaN, lưu giá báo "Đơn giá không hợp lệ", không gọi máy chủ', async () => {
    const sb = sbGia({}); MC.datMayChu(sb);
    await assert.rejects(NV.luuGia('ky1', { ma: 'A1' }, 'abc'), /Đơn giá không hợp lệ/); assert.equal(sb.goi.length, 0);
  });
  it('đơn giá âm → chặn', async () => { MC.datMayChu(sbGia({})); await assert.rejects(NV.luuGia('ky1', { ma: 'A1' }, '-5'), /Đơn giá không hợp lệ/); });
  it('đơn giá 0 → được (món chưa có giá)', async () => { MC.datMayChu(sbGia({ 'rpc:vpp_dat_gia': OK(null), 'from:vpp_bao_gia': OK(null) })); const d = { ma: 'A1' }; assert.equal(await NV.luuGia('ky1', d, '0'), 0); });
  it('số thành chữ: 0, rỗng, chữ → "Không đồng"; số âm có chữ "Âm"', () => {
    assert.equal(NV.docSo(0), 'Không đồng'); assert.equal(NV.docSo(''), 'Không đồng'); assert.equal(NV.docSo('abc'), 'Không đồng');
    assert.match(NV.docSo(-5000), /^Âm năm nghìn/);
  });
  it('số thành chữ 1.000 tỷ → có chữ "nghìn tỷ"', { todo: 'Lỗi nhỏ: đơn vị lặp theo DON[i % 4] nên nhóm thứ 5 mất chữ "nghìn tỷ" (1.000.000.000.000 đọc thành "Một đồng chẵn")' }, () => {
    assert.match(NV.docSo(1e12), /nghìn tỷ/);
  });
  it('số thành chữ của Infinity → phải xong trong 3 giây, không treo', { todo: 'Lỗi nhỏ: docSo(Infinity) lặp vô tận (x % 1000 = NaN, x / 1000 vẫn là Infinity)' }, () => {
    const r = chayRieng(`const NV = await import('./src/vat_tu/nghiep_vu.js'); console.log(NV.docSo(Infinity));`);
    assert.equal(r.treo, false);
  });
  it('tên hàng có đơn vị trong ngoặc ở cuối: bỏ đơn vị; ký tự đặc biệt trong đơn vị không làm hỏng', () => {
    assert.equal(NV.boDvt('Giấy A4 (ram)', 'ram'), 'Giấy A4'); assert.equal(NV.boDvt('Băng keo (c.)', 'c.'), 'Băng keo'); assert.equal(NV.boDvt(null, null), null);
  });
});

describe('Quyền, kỳ (luật 24/12: NV thường không thấy giá; 01/01: khoá tháng trước không dính tháng sau)', () => {
  it('nhân viên thường không nộp đơn được; trưởng khoa có lap_don_vat_tu, TCHC có quan_ly_vat_tu thì được', () => {
    assert.equal(NV.duocNopDon(VAI.nhanVien), false); assert.equal(NV.duocNopDon(VAI.truongKhoa), true); assert.equal(NV.duocNopDon(VAI.tchc), true);
  });
  it('kỳ đã khoá: không sửa đơn, kể cả đơn đang nhập dở', () => assert.equal(NV.suaDuoc({ trang_thai: 'khoa' }, { trang_thai: 'nhap' }), false));
  it('kỳ mở: đơn nhập/trả lại sửa được; đơn đã gửi/đã duyệt thì không', () => {
    assert.equal(NV.suaDuoc(KY, { trang_thai: 'nhap' }), true); assert.equal(NV.suaDuoc(KY, { trang_thai: 'tra_lai' }), true);
    assert.equal(NV.suaDuoc(KY, { trang_thai: 'da_gui' }), false); assert.equal(NV.suaDuoc(KY, { trang_thai: 'da_duyet' }), false);
  });
  it('kỳ null / đơn null → không sửa được, không ném lỗi', () => { assert.equal(NV.suaDuoc(null, { trang_thai: 'nhap' }), false); assert.equal(NV.suaDuoc(KY, null), false); });
  it('máy chủ không trả giá (người không có quyền xem giá): đơn giá hiện 0', async () => {
    moMan({ id: 'd1', trang_thai: 'nhap' }, {}, { 'from:vpp_dang_ky_ct': OK(null) }); await NV.napDon();
    await NV.themMon('A1', { ten: 'Giấy', nhom: 'VPP' });
    assert.equal(NV.don().dong.find(x => x.ma === 'A1').don_gia, 0);
  });
  it('trả đơn về khoa không ghi lý do → chặn; trạng thái lạ → chặn', async () => {
    MC.datMayChu(sbGia({})); PH.datToi(VAI.tchc);
    await assert.rejects(NV.chotDon('d1', 'tra_lai', '  '), /Ghi lý do trả lại/);
    await assert.rejects(NV.chotDon('d1', 'xoa_het', ''), /Trạng thái không hợp lệ/);
  });
  it('đổi kỳ sang trạng thái lạ → chặn', async () => { await assert.rejects(NV.doiKy(KY, 'huy'), /Trạng thái kỳ không hợp lệ/); });
  it('gửi đơn rỗng → "Chưa chọn món nào"', async () => { moMan({ id: 'd1', trang_thai: 'nhap' }); await NV.napDon(); await assert.rejects(NV.guiDon(), /Chưa chọn món nào/); });
});

describe('Đồng thời, quá giờ — ghi số lượng, thêm món', () => {
  it('bấm + 5 lần liền: chỉ 1 lượt ghi sau 400 ms, ghi số cuối', async (t) => {
    const sb = moMan({ id: 'd1', trang_thai: 'nhap' }, undefined, { 'from:vpp_dang_ky_ct': OK(null) });
    await NV.napDon(); await NV.themMon('A1', { nhom: 'VPP' });
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const truoc = sb.goi.length;
    for (const v of [2, 3, 4, 5, 6]) NV.doiSL('A1', v);
    t.mock.timers.tick(399); assert.equal(sb.goi.length, truoc, 'chưa tới 400 ms đã ghi');
    t.mock.timers.tick(1); t.mock.timers.reset(); await cho(0);
    const ghi = sb.goi.slice(truoc); assert.equal(ghi.length, 1);
    assert.deepEqual(ghi[0].chuoi[0], ['update', { so_luong: 6 }]);
  });
  it('số lượng 0, âm, rỗng, chữ → "Số lượng phải lớn hơn 0"', async () => {
    moMan({ id: 'd1', trang_thai: 'nhap' }, undefined, { 'from:vpp_dang_ky_ct': OK(null) }); await NV.napDon(); await NV.themMon('A1', {});
    ['0', '-1', '', 'abc'].forEach(v => assert.throws(() => NV.doiSL('A1', v), /lớn hơn 0/, v));
  });
  it('ghi số lượng hỏng: số trên màn trả về số cũ và báo lỗi', async () => {
    let bao = ''; NV.datNghe({ bao: m => { bao = m; }, veLai: () => {} });
    MC.datMayChu(sbGia({ 'rpc:vat_tu_mo': OK({ khoa_id: 'kNhi', ky: KY, don: { id: 'd1', trang_thai: 'nhap' }, dong: [{ ma: 'A1', so_luong: 2 }], gia: {}, han_muc: {} }),
      'from:vpp_dang_ky_ct': LOI('mất mạng') }));
    await NV.napDon(); NV.doiSL('A1', 7); await NV.ghiNot();
    assert.equal(NV.don().dong[0].so_luong, 2); assert.match(bao, /Không lưu được số lượng: mất mạng/);
  });
  it('gửi đơn khi còn số chờ ghi: ghi số trước, gửi sau', async () => {
    const sb = moMan({ id: 'd1', trang_thai: 'nhap' }, undefined, { 'from:vpp_dang_ky_ct': OK(null), 'from:vpp_dang_ky': OK(null), 'rpc:vpp_gui_don': OK(null) });
    await NV.napDon(); await NV.themMon('A1', {}); NV.doiSL('A1', 3);
    const truoc = sb.goi.length; await NV.guiDon().catch(() => {});
    const sau = sb.goi.slice(truoc).map(g => g.ten + ':' + (g.chuoi ? g.chuoi.map(c => c[0]).join(',') : ''));
    assert.ok(sau[0].startsWith('vpp_dang_ky_ct:update'), 'lượt đầu phải là ghi số lượng: ' + sau.join(' | '));
  });
  it('thêm món thất bại (máy chủ lỗi): gỡ món khỏi màn, ném lỗi', async () => {
    moMan({ id: 'd1', trang_thai: 'nhap' }, undefined, { 'from:vpp_dang_ky_ct': LOI('permission denied') });
    await NV.napDon(); await assert.rejects(NV.themMon('A1', {}), { message: /permission denied/ });
    assert.equal(NV.don().dong.length, 0);
  });
  it('kỳ mới chưa có đơn, bấm thêm 2 món liền: tạo đơn 1 lần, giữ đủ 2 món',
    { todo: 'Lỗi thật: bacDon không giữ lời hứa tạo đơn, hai lượt thêm song song đều tạo đơn; máy chủ có unique (ky_id, khoa_phong_id) nên lượt thứ hai báo lỗi trùng và món thứ hai bị gỡ khỏi màn' }, async () => {
      let tao = 0;
      moMan(null, undefined, {
        'from:vpp_dang_ky': () => { tao++; return cho(50).then(() => tao === 1 ? OK({ id: 'dMoi', trang_thai: 'nhap' })
          : LOI('duplicate key value violates unique constraint "vpp_dang_ky_ky_id_khoa_phong_id_key"', '23505')); },
        'from:vpp_dang_ky_ct': OK(null) });
      await NV.napDon();
      const kq = await Promise.allSettled([NV.themMon('A1', {}), NV.themMon('B1', {})]);
      assert.equal(tao, 1, 'tạo đơn ' + tao + ' lần');
      assert.deepEqual(kq.map(k => k.status), ['fulfilled', 'fulfilled']);
      assert.deepEqual(NV.don().dong.map(x => x.ma).sort(), ['A1', 'B1']);
    });
  it('vừa thêm món (máy chủ chậm 100 ms) đã sửa số lượng: ghi số chờ thêm món xong rồi mới ghi, không mất số', { timeout: 2000 }, async () => {
    const lenh = []; moMan({ id: 'd1', trang_thai: 'nhap' }, undefined, { 'from:vpp_dang_ky_ct': c => cho(c[0][0] === 'insert' ? 100 : 0).then(() => { lenh.push(c[0][0]); return OK(null); }) });
    await NV.napDon(); const p = NV.themMon('A1', {}); NV.doiSL('A1', 4); await NV.ghiNot(); await p;
    assert.deepEqual(lenh, ['insert', 'update']); assert.equal(NV.don().dong[0].so_luong, 4);
  });
  it('bấm thêm cùng một món 2 lần: lần 2 trả false, chỉ 1 dòng', async () => {
    moMan({ id: 'd1', trang_thai: 'nhap' }, undefined, { 'from:vpp_dang_ky_ct': () => cho(30).then(() => OK(null)) }); await NV.napDon();
    const [a, b] = await Promise.all([NV.themMon('A1', {}), NV.themMon('A1', {})]);
    assert.deepEqual([a, b], [true, false]); assert.equal(NV.don().dong.length, 1);
  });
});

describe('Tổng hợp kỳ cho phòng TCHC — rỗng, dữ liệu hỏng', () => {
  it('tình hình rỗng → 0 đơn chờ, 0 tiền, không vượt', () => assert.deepEqual(NV.tomTatKy([]), { cho: 0, duyet: 0, chua: 0, tong: 0, vuot: {}, coVuot: false }));
  it('thành tiền dạng chuỗi số ("12000") → cộng đúng', () => assert.equal(NV.tomTatKy([{ trang_thai: 'da_gui', thanh_tien: '12000' }, { trang_thai: 'da_duyet', thanh_tien: 3000 }]).tong, 15000));
  it('khoa vượt định mức VPP 5.000 → tóm tắt VPP 1 khoa, 5.000 đồng', () => assert.deepEqual(NV.tomTatKy([{ chi_vpp: 105000, hm_vpp: 100000 }]).vuot, { VPP: { so: 1, tien: 5000 } }));
  it('tổng hợp máy chủ trả null → danh sách rỗng, tổng 0', async () => { MC.datMayChu(sbGia({ 'rpc:vpp_tong_hop': OK(null) })); const r = await NV.tongHop('ky1'); assert.equal(r.tong, 0); assert.deepEqual(r.nhom, []); });
});

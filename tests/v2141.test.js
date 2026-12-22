// 2.14.1: màn Nghỉ phép hiện đủ mọi ngày của đơn; vị trí 2 người (tài xế) gợi ý 2 người còn lại chạy đôi, đổi chính phụ mỗi ngày.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const NV = await import(path.join(root, 'src', 'lich_truc/nghiep_vu.js'));
  const nguoi = [{ id: 'thuc', ho_ten: 'Võ Thành Thực', khoa: 'PHÒNG TCHC' }, { id: 'nam', ho_ten: 'Trần Nhật Nam', khoa: 'PHÒNG TCHC' },
    { id: 'loc', ho_ten: 'Nguyễn Văn Lộc', khoa: 'PHÒNG TCHC' }, { id: 'kn', ho_ten: 'Kim Ngọc', khoa: 'PHÒNG TCHC' }, { id: 'bs', ho_ten: 'Phạm Bình', khoa: 'KHOA NỘI' }];
  const vi_tri = [{ id: 11, ma: 'tai_xe', ten: 'Tài xế', nhom: 'truc', so_nguoi: 2, nhan_o: ['Trực chính', 'Trực phụ'] },
    { id: 6, ma: 'noi', ten: 'Nội', nhom: 'truc', so_nguoi: 1 }];
  NV.datDanhBa(NV.dungDanhBa({ nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [] }));
  const KY = [{ tu_ngay: '2026-12-21', den_ngay: '2027-01-03' }], HOM = '2026-12-22';
  // Lịch tài xế thật trên máy chủ: 23 Lộc/Thực, 24 Thực/Nam, 25 Nam/Lộc, 26 Lộc/Thực.
  const mAll = { '2026-12-23|11|0': 'loc', '2026-12-23|11|1': 'thuc', '2026-12-24|11|0': 'thuc', '2026-12-24|11|1': 'nam',
    '2026-12-25|11|0': 'nam', '2026-12-25|11|1': 'loc', '2026-12-26|11|0': 'loc', '2026-12-26|11|1': 'thuc', '2026-12-23|6|0': 'bs' };
  const cap = m => ['23', '24', '25', '26'].filter(d => `2026-12-${d}|11|0` in m).map(d => `${d} ${NV.tenNgan(m[`2026-12-${d}|11|0`])}/${NV.tenNgan(m[`2026-12-${d}|11|1`])}`).join(', ');

  console.log('Hiện đủ ngày');
  const ca = NV.caCuaNguoiNghi(mAll, 'thuc', '2026-12-23', '2026-12-25', HOM, KY);
  kiem(JSON.stringify(ca) === JSON.stringify([[11, ['2026-12-23', '2026-12-24', '2026-12-25']]]), 'Thực nghỉ 23–25: hiện cả ngày 25 (Thực không trực); không có ngày 26');
  kiem(NV.caCuaNguoiNghi(mAll, 'thuc', '2026-12-23', '2027-01-10', HOM, KY)[0][1].slice(-1)[0] === '2027-01-03', 'ngày ngoài kỳ lịch đã tạo: không hiện');
  kiem(NV.caCuaNguoiNghi(mAll, 'thuc', '2026-12-10', '2026-12-21', HOM, KY).length === 0, 'đơn toàn ngày đã qua: không xếp lại ca');
  kiem(NV.caCuaNguoiNghi(mAll, 'kn', '2026-12-23', '2026-12-25', HOM, KY).length === 0, 'người không có ca: không hiện bảng ca');

  console.log('Gợi ý tài xế chạy đôi');
  const b = NV.bangDon(mAll, ca, 'thuc'), m = NV.goiYDon(b.m, b.goc, ca, 'thuc');
  kiem(cap(m) === '23 Lộc/Nam, 24 Nam/Lộc, 25 Lộc/Nam', 'đúng lịch anh Linh: 23 Lộc/Nam, 24 Nam/Lộc, 25 Lộc/Nam');
  kiem(cap(b.m) === '23 Lộc/Trống, 24 Trống/Nam, 25 Nam/Lộc' || (b.m['2026-12-23|11|1'] === null && b.m['2026-12-25|11|0'] === 'nam'), 'bảng gốc không bị sửa (gợi ý trả bảng mới)');
  kiem(NV.kiemDon({ nguoiNghi: 'thuc', loai: 'phep_nam', tu: '2026-12-23', den: '2026-12-25', m }, HOM) === null, 'gợi ý hợp lệ, gửi được ngay');
  const ca2 = NV.caCuaNguoiNghi(mAll, 'thuc', '2026-12-24', '2026-12-25', HOM, KY), b2 = NV.bangDon(mAll, ca2, 'thuc');
  kiem(cap(NV.goiYDon(b2.m, b2.goc, ca2, 'thuc')) === '24 Lộc/Nam, 25 Nam/Lộc', 'nghỉ 24–25: Nam giữ trực phụ, Lộc vào trực chính, rồi đổi');
  const ca3 = NV.caCuaNguoiNghi(mAll, 'thuc', '2026-12-25', '2026-12-26', HOM, KY), b3 = NV.bangDon(mAll, ca3, 'thuc');
  kiem(cap(NV.goiYDon(b3.m, b3.goc, ca3, 'thuc')) === '25 Nam/Lộc, 26 Lộc/Nam', 'ngày trước ngày đầu có ca giữ nguyên; từ ngày có ca mới xếp đôi');
  const lech = { ...mAll, '2026-12-24|11|1': 'kn' }, b4 = NV.bangDon(lech, ca, 'thuc');
  kiem(NV.goiYDon(b4.m, b4.goc, ca, 'thuc') === b4.m, 'còn hơn 2 người trong các ngày đó: không gợi ý');
  const caN = NV.caCuaNguoiNghi(mAll, 'bs', '2026-12-23', '2026-12-23', HOM, KY), bN = NV.bangDon(mAll, caN, 'bs');
  kiem(NV.goiYDon(bN.m, bN.goc, caN, 'bs') === bN.m && bN.m['2026-12-23|6|0'] === null, 'vị trí 1 người: không gợi ý, ô để trống chọn người thay');

  console.log('Giao diện, SQL, phiên bản');
  const gd = doc('src/lich_truc/giao_dien.js'), sql = doc('supabase/sql/2.14.1_don_nghi_du_ngay.sql');
  kiem(/NV\.caCuaNguoiNghi\(mAll, nguoiNghi, tu, den, homNay\(\), s\.ky\)/.test(gd) && /NV\.goiYDon\(b\.m, b\.goc, ca, nguoiNghi\)/.test(gd), 'màn Nghỉ phép dùng kỳ lịch và gợi ý chạy đôi');
  kiem(/a5632a34bf33987dfe0931a139e54d86/.test(sql) && /-- HOÀN TÁC/.test(sql) && /sao_luu_ham_2141/.test(sql), 'SQL đối chiếu md5 tao_don_nghi 2.14.0, có sao lưu và HOÀN TÁC');
  kiem(/generate_series\(greatest\(p_tu, v_hom\), p_den/.test(sql) && /lich_truc_ky k where g::date between/.test(sql), 'máy chủ đòi xếp đủ mọi ngày của đơn trong kỳ lịch');
  { const [a, b, c] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && (b > 14 || (b === 14 && c >= 1))), 'phiên bản từ 2.14.1'); }
  ket('v2141 hiện đủ ngày, gợi ý chạy đôi');
})();

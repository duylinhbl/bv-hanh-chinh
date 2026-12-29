// 2.23.3: bản in lịch trực theo mẫu lịch Tết: nghỉ phép theo khoảng ngày, trực báo cáo dưới "* CBVC LÀM NGÀY:".
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const NV = await src('lich_truc/nghiep_vu.js');
  const nguoi = [{ id: 'hoang', ho_ten: 'Võ Minh Hoàng', nghe_nghiep_ma: 'bac_si', khoa: 'KHOA KHÁM BỆNH' }, { id: 'thuc', ho_ten: 'Nguyễn Văn Thực', nghe_nghiep_ma: 'lai_xe', khoa: 'PHÒNG TCHC' },
    { id: 'huy', ho_ten: 'Lưu Văn Huy', nghe_nghiep_ma: 'y_si', khoa: 'PHÒNG KHTH' }];
  NV.datDanhBa(NV.dungDanhBa({ nguoi, vi_tri: [], cam: [], duoc_xep: true, nhom: [] }));
  console.log('Khoảng ngày');
  kiem(NV.khoangNgay('2026-02-09', '2026-02-22') === '09 - 22/02/2026' && NV.khoangNgay('2026-01-28', '2026-02-05') === '28/01 - 05/02/2026'
    && NV.khoangNgay('2026-12-30', '2027-01-02') === '30/12/2026 - 02/01/2027' && NV.khoangNgay('2026-02-05', '2026-02-05') === '05/02/2026', 'cùng tháng, khác tháng, khác năm, một ngày');
  console.log('Nghỉ phép theo khoảng');
  const d = (a, b) => NV.days(a, b);
  const ds = [...d('2026-02-09', '2026-02-22').map(n => ({ ngay: n, nguoi_id: 'hoang' })), { ngay: '2026-02-16', nguoi_id: 'thuc' }, { ngay: '2026-02-17', nguoi_id: 'thuc' },
    { ngay: '2026-02-20', nguoi_id: 'thuc' }, { ngay: '2026-02-16', nguoi_id: 'thuc' }];
  const k = NV.nghiTheoKhoang(ds), dong = k.map(x => NV.dongNghi(x));
  kiem(dong.join(' | ') === 'BS Hoàng nghỉ phép từ 09 - 22/02/2026 | TX Thực nghỉ phép từ 16 - 17/02/2026 | TX Thực nghỉ phép ngày 20/02/2026', 'mỗi khoảng liền nhau một dòng, ngày lẻ ghi "ngày", bỏ ngày trùng');
  kiem(NV.nghiTheoKhoang([]).length === 0, 'không ai nghỉ: không có dòng');
  console.log('Bản in');
  const gd = doc('src/lich_truc/giao_dien.js');
  kiem(!/\* GHI CHÚ:/.test(gd) && /dong\(`\$\{vbc\.ten\} \(Từ \$\{NV\.khoangNgay\(x\.tu, x\.den\)\}\): \$\{x\.ids\.map\(id => NV\.tenNghi\(id\)\)/.test(gd), 'bỏ bảng Ghi chú riêng; trực báo cáo "(Từ 13 - 23/02/2026): BS …, YS …" như mẫu');
  kiem(/bcr = NV\.nghiTheoKhoang\(NV\.nghiDaNap\(\)\)\.map\(x => dong\(NV\.dongNghi\(x\)\)\)\.join\(''\)\s*\+ \(vbc/.test(gd), 'nghỉ phép trước, trực báo cáo sau, như mẫu');
  ket();
})();

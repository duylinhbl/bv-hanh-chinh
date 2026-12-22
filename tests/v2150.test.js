// 2.15.0: lịch trực ghi chú người trực nghỉ phép (đơn đã duyệt), đặt trên phần CBVC làm ngày.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const NV = await import(path.join(root, 'src', 'lich_truc/nghiep_vu.js'));
  const nguoi = [{ id: 'thuc', ho_ten: 'Võ Thành Thực', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
    { id: 'lua', ho_ten: 'Nguyễn Thị Lụa', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'dieu_duong' },
    { id: 'an', ho_ten: 'Trần Văn An', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'bac_si' },
    { id: 'cu', ho_ten: 'Lê Văn Cũ', khoa: 'KHOA NGOẠI', chuc_vu: 'Bác sỹ' },
    { id: 'vp', ho_ten: 'Phạm Thị Vân', khoa: 'PHÒNG TCKT', nghe_nghiep_ma: 'ke_toan' }];
  NV.datDanhBa(NV.dungDanhBa({ nguoi, vi_tri: [], cam: [], duoc_xep: true, nhom: [] }));

  console.log('Ghi chú theo ngày');
  const g = NV.ghiChuNghi([{ ngay: '2026-12-23', nguoi_id: 'thuc' }, { ngay: '2026-12-23', nguoi_id: 'lua' }, { ngay: '2026-12-23', nguoi_id: 'an' },
    { ngay: '2026-12-24', nguoi_id: 'thuc' }, { ngay: '2026-12-24', nguoi_id: 'thuc' }, { ngay: '2026-12-25', nguoi_id: 'cu' }, { ngay: '2026-12-26', nguoi_id: 'vp' }]);
  kiem(g['2026-12-23'] === 'BS An, ĐD Lụa, TX Thực nghỉ phép', 'ghi tên kèm chức danh, bác sĩ trước, rồi điều dưỡng, tài xế: ' + g['2026-12-23']);
  kiem(g['2026-12-24'] === 'TX Thực nghỉ phép', 'một người, không lặp tên');
  kiem(g['2026-12-25'] === 'BS Cũ nghỉ phép', 'chưa có nghề: đoán bác sĩ theo chức vụ như cũ');
  kiem(g['2026-12-26'] === 'Vân nghỉ phép', 'nghề không có chữ viết tắt: chỉ ghi tên');
  kiem(!('2026-12-27' in g) && Object.keys(NV.ghiChuNghi([])).length === 0, 'ngày không ai nghỉ: không có ghi chú');

  console.log('Máy chủ lỗi thì lịch vẫn mở');
  kiem(JSON.stringify(await NV.nghiTrongKy({ tu_ngay: '2026-12-21', den_ngay: '2026-12-27' })) === '{}', 'không gọi được máy chủ: trả rỗng, không ném lỗi');

  console.log('Giao diện, SQL, phiên bản');
  const gd = doc('src/lich_truc/giao_dien.js'), dl = doc('src/lich_truc/du_lieu.js'), sql = doc('supabase/sql/2.15.0_nghi_phep_tren_lich.sql');
  kiem(/oNgay\(n, v => v\.nhom !== 'cbvc'\)\}\$\{gcSoan\(n\)\}\$\{oNgay\(n, v => v\.nhom === 'cbvc'\)/.test(gd), 'màn Sửa: ghi chú đặt trên Hấp sấy, Viện phí');
  kiem(/\* GHI CHÚ:[\s\S]*\* CBVC LÀM NGÀY:/.test(gd) && /gcr \?/.test(gd), 'bản in: phần Ghi chú trên phần CBVC làm ngày, không có thì không in');
  kiem((gd.match(/NV\.nghiTrongKy\(ky\)/g) || []).length === 2 && /inLich\(ky, m, gc\)/.test(gd), 'màn Xem và màn Sửa đều lấy ghi chú, truyền sang bản in');
  kiem(/rpc\('nghi_phep_tren_lich'/.test(dl) && !/rpc\(/.test(doc('src/lich_truc/nghiep_vu.js')), 'chỉ lớp dữ liệu gọi máy chủ');
  kiem(/d\.trang_thai = 'da_duyet'/.test(sql) && /not n\.khong_truc/.test(sql) && /v\.nhom = 'truc'/.test(sql) && /-- HOÀN TÁC/.test(sql), 'SQL: chỉ đơn đã duyệt, chỉ người có trực, có HOÀN TÁC');
  kiem(!/ly_do|loai_nghi_ma\b.*returns/.test(sql.split('-- ===== Phần 2')[0].split('-- ===== Phần 1')[1]), 'hàm không trả lý do nghỉ');
  { const [a, b] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.\d+'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && b >= 15), 'phiên bản từ 2.15.0'); }
  ket('v2150 ghi chú nghỉ phép trên lịch trực');
})();

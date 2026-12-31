// 2.13.0: Trực chính, Trực phụ; phát thông báo: không tick "Toàn bộ nhân viên" thì chỉ lãnh đạo khoa/phòng.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = f => import(path.join(root, 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const PH = await src('chung/phien.js');
  const NV = await src('lich_truc/nghiep_vu.js'), TB = await src('thong_bao/nghiep_vu.js');
  PH.datToi({ id: 'thao', ho_ten: 'Lê Thanh Thảo', khoa_phong_id: 'tchc', quyen: ['quan_tri'] });

  // Tài xế xoay 3 người như lịch thật: 23/12 Thực/Nam, 24/12 Nam/Lộc, 25/12 Lộc/Thực.
  const nguoi = [
    { id: 'thuc', ho_ten: 'Võ Thành Thực', khoa: 'PHÒNG TCHC' }, { id: 'nam', ho_ten: 'Trần Nhật Nam', khoa: 'PHÒNG TCHC' },
    { id: 'loc', ho_ten: 'Nguyễn Văn Lộc', khoa: 'PHÒNG TCHC' }, { id: 'kn', ho_ten: 'Nguyễn Thị Kim Ngọc', khoa: 'PHÒNG TCHC' },
    { id: 'bs', ho_ten: 'Phạm Bình', chuc_vu: 'Bác sĩ', khoa: 'KHOA NỘI' }, { id: 'nghi', ho_ten: 'Đỗ Nghỉ', khoa: 'PHÒNG TCHC', khong_truc: true }];
  const vi_tri = [{ id: 2, ma: 'truc_vien', ten: 'TRỰC VIỆN', nhom: 'truc', so_nguoi: 2, goi_y_khoa: ['KHOA NỘI'] },
    { id: 11, ma: 'tai_xe', ten: 'Tài xế', nhom: 'truc', so_nguoi: 2, goi_y_khoa: ['PHÒNG TCHC'], nhan_o: ['Trực chính', 'Trực phụ'] }];
  const C = NV.dungDanhBa({ nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [] });
  NV.datDanhBa(C);

  console.log('Trực chính, Trực phụ');
  kiem(NV.tenO(11, 0) === 'Trực chính' && NV.tenO('11', '1') === 'Trực phụ' && NV.tenO(2, 0) === '', 'Tài xế có tên ô, Trực viện không');
  kiem(NV.moTaCa(11, 0) === 'Tài xế · Trực chính' && NV.moTaCa(2, 1) === 'TRỰC VIỆN', 'ca sắp tới, đổi trực ghi tên ô');
  kiem(NV.nguoiTrongO(11, 1, 'nam') === 'Trực phụ Nam' && NV.nguoiTrongO(2, 0, 'bs') === 'BS Bình', 'xem lịch: "Trực phụ Nam"; ô không tên chỉ ghi người');

  // Phần nghỉ phép 2.13.0 đã thay bằng đơn nghỉ 2.14.0: xem tests/v2140.test.js.

  console.log('Phát thông báo: ô Toàn bộ nhân viên');
  const QTV = { pv: 'toan_vien', phat: true, tuPhat: true };
  let p = TB.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: true }, QTV);
  kiem(!('p_toan_bo' in p), 'không tick: không gửi tham số (máy chủ chỉ gửi lãnh đạo; máy chủ cũ vẫn phát được)');
  p = TB.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: false, khoa: ['k1'], toanBo: true }, QTV);
  kiem(p.p_toan_bo === true && p.p_khoa.join() === 'k1', 'tick: gửi p_toan_bo, giữ khoa đã chọn');

  console.log('Giao diện, SQL, phiên bản');
  const gd = doc('src/lich_truc/giao_dien.js'), gtb = doc('src/thong_bao/giao_dien.js'), sql = doc('supabase/sql/2.13.0_nghi_phep_truc.sql');
  kiem(/nhanO\(v\.id, i\)/.test(gd), 'ô chọn người khi soạn lịch có nhãn Trực chính, Trực phụ');
  kiem(/id="tbnv"[^>]*> Toàn bộ nhân viên</.test(gtb) && /toanBo: !!\(\$\('#tbnv'\) && \$\('#tbnv'\)\.checked\)/.test(gtb), 'form phát tin có ô Toàn bộ nhân viên');
  kiem(/eec810ed62d202fd380b3a4ffa61ce38/.test(sql) && /8ac0ab9d2af7fd9d2dccbee27c6fe98d/.test(sql) && /5b5ef6c80048ed8ce16c48480ef733fc/.test(sql), 'SQL đối chiếu md5 hàm đang chạy trước khi sửa');
  kiem(/-- HOÀN TÁC/.test(sql) && /sao_luu_ham_2130/.test(sql) && /drop table public\.nghi_phep_truc/.test(sql), 'SQL có sao lưu và HOÀN TÁC');
  kiem(/revoke all on public\.nghi_phep_truc from public, anon, authenticated/.test(sql) && /grant select on public\.nghi_phep_truc to authenticated/.test(sql), 'bảng nghỉ phép chỉ đọc qua RLS, ghi qua hàm');
  kiem(/v_me in \(v_t\.nguoi_xep, v_t\.nguoi_duyet\)/.test(sql), 'người lập, người duyệt không tự xác nhận thay phòng KHTH');
  kiem(/la_nhan_tb_khoa\(n\.id\)/.test(sql.split('nguoi_nhan_thong_bao')[1] || ''), 'không tick: người nhận là lãnh đạo khoa/phòng (cùng nhóm Lịch công tác)');
  { const [a, b] = require('./lib.js').banHienTai(); kiem(a > 2 || (a === 2 && b >= 13), 'phiên bản từ 2.13'); }
  ket('v2130 nghỉ phép, điều chỉnh ca trực');
})();

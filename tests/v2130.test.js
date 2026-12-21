// 2.13.0: nghỉ phép, điều chỉnh ca trực (khoa xếp → trưởng bộ phận duyệt → phòng KHTH xác nhận);
// Trực chính, Trực phụ; phát thông báo: không tick "Toàn bộ nhân viên" thì chỉ lãnh đạo khoa/phòng.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = f => import(path.join(root, 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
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

  console.log('Bảng nghỉ phép');
  const mAll = { '2026-12-23|11|0': 'thuc', '2026-12-23|11|1': 'nam', '2026-12-24|11|0': 'nam', '2026-12-24|11|1': 'loc',
    '2026-12-25|11|0': 'loc', '2026-12-25|11|1': 'thuc', '2026-12-23|2|0': 'bs' };
  const vt = C.VT.find(v => v.id === 11), ds = NV.days('2026-12-23', '2026-12-25');
  const b = NV.bangNghiPhep(mAll, vt, ds, 'thuc');
  kiem(b.m['2026-12-23|11|0'] === null && b.m['2026-12-25|11|1'] === null && b.m['2026-12-24|11|0'] === 'nam', 'ô của người nghỉ để trống, ô khác giữ lịch hiện tại');
  kiem(Object.keys(b.m).length === 6 && !('2026-12-23|2|0' in b.m) && b.goc['2026-12-23|11|0'] === 'thuc', 'chỉ đúng vị trí đã chọn; giữ bản gốc để so');
  kiem(NV.viTriNghiPhep([{ vi_tri_id: 11, khoa_phong_id: 'tchc' }]).map(v => v.id).join() === '11', 'chỉ hiện vị trí máy chủ cho điều chỉnh');
  kiem(NV.nguoiNghiDuoc(vt).slice(0, 4).every(p => p.khoa === 'PHÒNG TCHC') && !NV.nguoiNghiDuoc(vt).some(p => p.id === 'nghi'), 'người của khoa phụ trách lên trước, bỏ người không trực');

  console.log('Kiểm form');
  const HOM = '2026-12-21', f = { vt, nguoiNghi: 'thuc', tu: '2026-12-23', den: '2026-12-25', lyDo: 'Nghỉ phép', goc: b.goc, m: { ...b.m } };
  kiem(/Thực nghỉ, không xếp ca ngày 23\/12/.test(NV.kiemNghiPhep({ ...f, m: { ...b.goc } }, HOM)), 'người nghỉ còn trong lịch: chặn, ghi rõ ngày');
  // Đúng lịch anh Linh: 23 TC Lộc TP Nam; 24 TC Nam TP Lộc; 25 TC Lộc TP Nam
  Object.assign(f.m, { '2026-12-23|11|0': 'loc', '2026-12-23|11|1': 'nam', '2026-12-24|11|0': 'nam', '2026-12-24|11|1': 'loc', '2026-12-25|11|0': 'loc', '2026-12-25|11|1': 'nam' });
  kiem(NV.kiemNghiPhep(f, HOM) === null, 'lịch Thực nghỉ 23–25/12 của anh Linh: hợp lệ');
  kiem(/hai ô/.test(NV.kiemNghiPhep({ ...f, m: { ...f.m, '2026-12-24|11|1': 'nam' } }, HOM)), 'một người hai ô cùng ngày: chặn');
  kiem(/chưa thay đổi/.test(NV.kiemNghiPhep({ ...f, nguoiNghi: 'kn', m: { ...b.goc } }, HOM)) === false
    && /không có ca/.test(NV.kiemNghiPhep({ ...f, nguoiNghi: 'kn', m: { ...b.goc } }, HOM)), 'người không có ca trong các ngày đó: chặn');
  kiem(/ngày đã qua/.test(NV.kiemNghiPhep({ ...f, tu: '2026-12-20' }, HOM)), 'ngày đã qua: chặn');
  kiem(/tối đa 31 ngày/.test(NV.kiemNghiPhep({ ...f, den: '2027-01-30' }, HOM)) && /sau từ ngày/.test(NV.kiemNghiPhep({ ...f, den: '2026-12-22' }, HOM)), 'quá 31 ngày, đến ngày trước từ ngày: chặn');
  kiem(/lý do/.test(NV.kiemNghiPhep({ ...f, lyDo: '  ' }, HOM)) && /người nghỉ/.test(NV.kiemNghiPhep({ ...f, nguoiNghi: '' }, HOM)), 'thiếu lý do, người nghỉ: chặn');
  const ca = NV.thanhCaNghiPhep(f.m, vt);
  kiem(ca.length === 6 && ca.every(r => r.nguoi_id !== 'thuc') && JSON.stringify(ca[0]) === JSON.stringify({ ngay: '2026-12-23', thu_tu: 0, nguoi_id: 'loc' }), 'ca gửi máy chủ: đủ 6 ô, đúng dạng');
  kiem(NV.canhBaoNghiPhep(mAll, f.m, ds).length === 0, 'tài xế không vướng quy tắc trực bác sĩ');
  const vtV = C.VT.find(v => v.id === 2);
  kiem(NV.canhBaoNghiPhep({ '2026-12-23|2|0': 'bs' }, { '2026-12-23|2|0': 'bs', '2026-12-23|2|1': 'bs' }, ['2026-12-23']).length === 1 && vtV, 'cảnh báo quy tắc mới phát sinh (không chặn)');

  console.log('Nút theo bước');
  const x = { id: 'np1', nguoi_xep: 'thao', trang_thai: 'cho_truong', duyet_duoc: false, xac_nhan_duoc: false };
  kiem(NV.hanhDongNghiPhep(x, 'thao').map(a => a[0]).join() === 'h', 'người lập: chỉ Hủy');
  kiem(NV.hanhDongNghiPhep({ ...x, duyet_duoc: true }, 'linh').map(a => a[0]).join() === 'd1,d0', 'trưởng bộ phận: Duyệt, Không đồng ý');
  kiem(NV.hanhDongNghiPhep({ ...x, trang_thai: 'cho_khth', xac_nhan_duoc: true }, 'huy').map(a => a[1]).join() === 'Xác nhận đổi lịch,Không đồng ý', 'phòng KHTH: Xác nhận đổi lịch, Không đồng ý');
  kiem(NV.hanhDongNghiPhep({ ...x, trang_thai: 'da_doi' }, 'thao').length === 0, 'đã đổi: không còn nút');
  kiem(NV.dongCaNghiPhep({ vi_tri_id: 11, ca_moi: ca }).join(' | ') === '23/12: Trực chính Lộc, Trực phụ Nam | 24/12: Trực chính Nam, Trực phụ Lộc | 25/12: Trực chính Lộc, Trực phụ Nam', 'thẻ đề nghị ghi từng ngày, có tên ô');

  console.log('Gọi máy chủ');
  let sb = sbGia({ 'rpc:tao_nghi_phep_truc': { data: 'np1', error: null }, 'rpc:duyet_nghi_phep_truc': { data: null, error: null },
    'rpc:khth_xac_nhan_nghi_phep': { data: null, error: null }, 'rpc:huy_nghi_phep_truc': { data: null, error: null },
    'from:lich_truc': { data: [{ ngay: '2099-01-02', vi_tri_id: 11, thu_tu: 0, nguoi_id: 'thuc' }], error: null } });
  MC.datMayChu(sb);
  const xa = { ...f, tu: '2099-01-02', den: '2099-01-02', goc: { '2099-01-02|11|0': 'thuc', '2099-01-02|11|1': 'nam' }, m: { '2099-01-02|11|0': 'loc', '2099-01-02|11|1': 'nam' } };
  await NV.guiNghiPhep(xa);
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'tao_nghi_phep_truc'
    && JSON.stringify(sb.goi[0].p) === JSON.stringify({ p_vi_tri: 11, p_nguoi_nghi: 'thuc', p_tu: '2099-01-02', p_den: '2099-01-02', p_ly_do: 'Nghỉ phép',
      p_ca: [{ ngay: '2099-01-02', thu_tu: 0, nguoi_id: 'loc' }, { ngay: '2099-01-02', thu_tu: 1, nguoi_id: 'nam' }] }), 'lập: 1 lượt, đủ tham số');
  let loi = ''; try { await NV.guiNghiPhep({ ...xa, m: { ...xa.goc } }); } catch (e) { loi = e.message; }
  kiem(/nghỉ, không xếp ca/.test(loi) && sb.goi.length === 1, 'form sai thì không gọi máy chủ');
  await NV.xuLyNghiPhep('d1', 'np1'); await NV.xuLyNghiPhep('x0', 'np1', 'Lịch đã đổi'); await NV.xuLyNghiPhep('h', 'np1');
  const g = sb.goi.slice(1).map(c => c.ten + ':' + JSON.stringify(c.p)).join(' ');
  kiem(g === 'duyet_nghi_phep_truc:{"p_id":"np1","p_dong_y":true} khth_xac_nhan_nghi_phep:{"p_id":"np1","p_dong_y":false,"p_y_kien":"Lịch đã đổi"} huy_nghi_phep_truc:{"p_id":"np1"}', 'duyệt, KHTH không đồng ý kèm lý do, hủy: đúng hàm');
  const bang = await NV.moCaNghiPhep('2099-01-02', '2099-01-02');
  kiem(bang['2099-01-02|11|0'] === 'thuc', 'tải lịch toàn viện các ngày nghỉ (1 lượt)');

  console.log('Mở màn: máy chủ cũ chưa có nghỉ phép');
  sb = sbGia({ 'rpc:lich_truc_mo': { data: { nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [], mine: [], ky: [], doi: [] }, error: null } });
  MC.datMayChu(sb);
  let s = await NV.moManHinh();
  kiem(Array.isArray(s.dieuChinh) && !s.dieuChinh.length && !s.nghiPhep.length, 'không có khóa mới: không hiện nút, không lỗi');
  sb = sbGia({ 'rpc:lich_truc_mo': { data: { nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [], mine: [], ky: [], doi: [],
    dieu_chinh: [{ vi_tri_id: 11, khoa_phong_id: 'tchc' }], nghi_phep: [x] }, error: null } });
  MC.datMayChu(sb);
  s = await NV.moManHinh();
  kiem(s.dieuChinh.length === 1 && s.nghiPhep[0].id === 'np1' && sb.goi.length === 1, 'máy chủ mới: 1 lượt có vị trí điều chỉnh và đề nghị');

  console.log('Phát thông báo: ô Toàn bộ nhân viên');
  const QTV = { pv: 'toan_vien', phat: true, tuPhat: true };
  let p = TB.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: true }, QTV);
  kiem(!('p_toan_bo' in p), 'không tick: không gửi tham số (máy chủ chỉ gửi lãnh đạo; máy chủ cũ vẫn phát được)');
  p = TB.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: false, khoa: ['k1'], toanBo: true }, QTV);
  kiem(p.p_toan_bo === true && p.p_khoa.join() === 'k1', 'tick: gửi p_toan_bo, giữ khoa đã chọn');

  console.log('Giao diện, SQL, phiên bản');
  const gd = doc('src/lich_truc/giao_dien.js'), gtb = doc('src/thong_bao/giao_dien.js'), sql = doc('supabase/sql/2.13.0_nghi_phep_truc.sql');
  kiem(/id="nghiphep"[^>]*>.*Nghỉ phép<\/button>/.test(gd) && /s\.dieuChinh\.length \?/.test(gd), 'nút Nghỉ phép trên màn Trực, chỉ hiện cho người được điều chỉnh');
  kiem(/data-np=/.test(gd) && /ganNghiPhep\(\)/.test(gd) && /nhanO\(v\.id, i\)/.test(gd), 'thẻ đề nghị có nút theo bước; ô chọn người có nhãn Trực chính, Trực phụ');
  kiem(/id="tbnv"[^>]*> Toàn bộ nhân viên</.test(gtb) && /toanBo: \$\('#tbnv'\)\.checked/.test(gtb), 'form phát tin có ô Toàn bộ nhân viên');
  kiem(/eec810ed62d202fd380b3a4ffa61ce38/.test(sql) && /8ac0ab9d2af7fd9d2dccbee27c6fe98d/.test(sql) && /5b5ef6c80048ed8ce16c48480ef733fc/.test(sql), 'SQL đối chiếu md5 hàm đang chạy trước khi sửa');
  kiem(/-- HOÀN TÁC/.test(sql) && /sao_luu_ham_2130/.test(sql) && /drop table public\.nghi_phep_truc/.test(sql), 'SQL có sao lưu và HOÀN TÁC');
  kiem(/revoke all on public\.nghi_phep_truc from public, anon, authenticated/.test(sql) && /grant select on public\.nghi_phep_truc to authenticated/.test(sql), 'bảng nghỉ phép chỉ đọc qua RLS, ghi qua hàm');
  kiem(/v_me in \(v_t\.nguoi_xep, v_t\.nguoi_duyet\)/.test(sql), 'người lập, người duyệt không tự xác nhận thay phòng KHTH');
  kiem(/la_nhan_tb_khoa\(n\.id\)/.test(sql.split('nguoi_nhan_thong_bao')[1] || ''), 'không tick: người nhận là lãnh đạo khoa/phòng (cùng nhóm Lịch công tác)');
  kiem(/const VS='2\.13\.\d+'/.test(doc('sw.js')), 'phiên bản 2.13');
  ket('v2130 nghỉ phép, điều chỉnh ca trực');
})();

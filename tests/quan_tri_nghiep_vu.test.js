// 3.0.0: lớp nghiệp vụ Bảng điều khiển quản trị, kiểm bằng node (không trình duyệt).
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('quan_tri/nghiep_vu.js');
  const gio = h => new Date(Date.parse('2026-12-30T08:00:00Z') - h * 3600e3).toISOString();
  const R = {
    luc: '2026-12-30T08:00:00Z', so_bang: 89,
    ds: {
      nguoi: [
        { id: 'a', ho_ten: 'Bùi Lê Duy Linh', auth_id: 'x', hoat_dong: true, chuc_danh_ma: 'truong_phong', khoa_phong_id: 'tchc', quyen: ['quan_tri', 'toan_vien', 'quan_ly_khoa', 'xep_lich_truc'] },
        { id: 'b', ho_ten: 'Lê Thanh Thảo', auth_id: 'y', hoat_dong: true, chuc_danh_ma: 'nhan_vien', khoa_phong_id: 'tchc', quyen: ['quan_tri', 'quan_ly_vat_tu'] },
        { id: 'c', ho_ten: 'Trần Văn Khoa', auth_id: null, hoat_dong: true, chuc_danh_ma: 'truong_khoa', khoa_phong_id: 'noi', quyen: [] },
        { id: 'd', ho_ten: 'Nguyễn Văn Nghỉ', auth_id: 'z', hoat_dong: false, chuc_danh_ma: 'nhan_vien', khoa_phong_id: 'noi', quyen: [] },
        { id: 'e', ho_ten: 'Hà Thị Lập', auth_id: 'w', hoat_dong: true, chuc_danh_ma: 'nhan_vien', khoa_phong_id: 'noi', quyen: ['lap_don_vat_tu'] }],
      quyen: [{ ma: 'quan_tri', ten: 'Quản trị hệ thống', nhom: 'Hệ thống' }, { ma: 'toan_vien', ten: 'Điều hành toàn viện', nhom: 'Điều hành, thông báo' },
        { ma: 'quan_ly_khoa', ten: 'Điều hành khoa/phòng', nhom: 'Điều hành, thông báo', theo_khoa: true },
        { ma: 'xep_lich_truc', ten: 'Xếp lịch trực', nhom: 'Lịch trực, nghỉ' }, { ma: 'quan_ly_vat_tu', ten: 'Quản lý vật tư', nhom: 'Vật tư, tài chính' },
        { ma: 'lap_don_vat_tu', ten: 'Lập đơn vật tư của khoa', nhom: 'Vật tư, tài chính', theo_khoa: true }],
      chuc_danh: [{ ma: 'truong_phong', ten: 'Trưởng phòng', quyen: ['quan_ly_khoa'] }, { ma: 'truong_khoa', ten: 'Trưởng khoa', quyen: ['quan_ly_khoa', 'lap_don_vat_tu'] },
        { ma: 'nhan_vien', ten: 'Nhân viên', quyen: [] }],
      khoa: [{ id: 'tchc', ten: 'PHÒNG TCHC' }, { id: 'noi', ten: 'KHOA NỘI' }] },
    cap: [
      { id: 1, nguoi: 'a', ma: 'quan_tri', cap: true, cap_luc: gio(500) },
      { id: 2, nguoi: 'a', ma: 'toan_vien', cap: true, cap_luc: gio(400) },
      { id: 3, nguoi: 'a', ma: 'xep_lich_truc', cap: true, cap_luc: gio(2), ghi_chu: '3.0.0: cấp bù', nguoi_cap: 'Hệ thống' },
      { id: 4, nguoi: 'b', ma: 'quan_ly_vat_tu', cap: true, cap_luc: gio(2) },
      { id: 5, nguoi: 'b', ma: 'quan_tri', cap: true, cap_luc: gio(600) },
      { id: 6, nguoi: 'e', ma: 'lap_don_vat_tu', cap: true, khoa: 'noi', cap_luc: gio(100) },
      { id: 7, nguoi: 'c', ma: 'quan_ly_khoa', cap: false, cap_luc: gio(50) },
      { id: 8, nguoi: 'a', ma: 'lap_don_vat_tu', cap: true, cap_luc: gio(300), het_luc: gio(10), nguoi_het: 'Lê Thanh Thảo' }],
    push: ['a'],
    loi: [{ id: 1, luc: gio(1), so_lan: 3, xong: false }, { id: 2, luc: gio(30), so_lan: 1, xong: false }],
    sao_luu: [{ luc: gio(40), ok: true, byte: 2.5e9 }],
    kiem_thu: [{ luc: gio(9), ten: 'A1', dat: true }, { luc: gio(9), ten: 'E2', dat: false }],
  };
  const sb = sbGia({ 'rpc:quan_tri_mo': { data: R, error: null } }); MC.datMayChu(sb);
  const d = await NV.nap();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'quan_tri_mo', 'mở bảng điều khiển: 1 lượt quan_tri_mo');

  console.log('Ai vào được, màn hình nào');
  kiem(NV.vaoDuoc({ quyen: ['quan_tri'] }) && !NV.vaoDuoc({ quyen: ['toan_vien', 'quan_ly_vat_tu'] }) && !NV.vaoDuoc(null), 'chỉ người có quyền Quản trị hệ thống');
  kiem(NV.laMayTinh(1280) && NV.laMayTinh(900) && !NV.laMayTinh(899) && !NV.laMayTinh(390), 'chỉ máy tính (từ 900px), điện thoại không dùng');

  console.log('Tổng quan');
  const t = NV.tongQuan(d);
  kiem(t.hoatDong === 4 && t.chuaTK === 1 && t.coTK === 3, 'đếm người đang làm, chưa có tài khoản (không tính người đã nghỉ)');
  kiem(t.chuaPush === 2, 'chưa bật thông báo: chỉ tính người đã có tài khoản');
  kiem(t.loi24 === 3 && t.loiChuaXuLy === 1, 'lỗi app 24 giờ: cộng số lần, không tính lỗi cũ hơn 24 giờ');
  kiem(!t.saoLuuOn, 'sao lưu quá 36 giờ thì báo');
  kiem(t.kiemThu.tong === 2 && t.kiemThu.dat === 1 && t.kiemThu.loi.join() === 'E2', 'kiểm thử đêm: số đạt và mục chưa đạt');
  kiem(t.quanTri.join() === 'Bùi Lê Duy Linh,Lê Thanh Thảo', 'người quản trị: đúng anh Linh, Thảo');

  console.log('Nguồn quyền');
  const n = id => d.nguoi.find(x => x.id === id);
  kiem(NV.nguonQuyen(d, n('a'), 'quan_ly_khoa').loai === 'mac_dinh', 'quyền theo chức danh: Mặc định');
  kiem(NV.nguonQuyen(d, n('a'), 'xep_lich_truc').loai === 'cap', 'quyền cấp riêng: Cấp thêm');
  const ne = NV.nguonQuyen(d, n('e'), 'lap_don_vat_tu');
  kiem(ne.loai === 'cap' && ne.khoa.join() === 'KHOA NỘI', 'cấp thêm có giới hạn khoa: ghi tên khoa');
  kiem(NV.nguonQuyen(d, n('c'), 'quan_ly_khoa').loai === 'thu', 'quyền mặc định đã thu lại: Thu lại');
  kiem(NV.nguonQuyen(d, n('a'), 'lap_don_vat_tu').loai === '', 'quyền đã kết thúc không tính');
  const qc = NV.quyenCuaNguoi(d, n('c'));
  kiem(qc.length === 1 && qc[0].ds[0].nguon === 'thu', 'chi tiết người: hiện cả quyền đã thu lại để quản trị thấy');
  kiem(NV.quyenCuaNguoi(d, n('a')).map(g => g.ten).join('|') === 'Hệ thống|Điều hành, thông báo|Lịch trực, nghỉ', 'quyền của người chia theo nhóm, đúng thứ tự danh mục');

  console.log('Lọc người');
  kiem(NV.locNguoi(d, {}).length === 4, 'mặc định ẩn người đã nghỉ');
  kiem(NV.locNguoi(d, { nghi: true }).map(x => x.id).pop() === 'd', 'cả người đã nghỉ: xếp cuối');
  kiem(NV.locNguoi(d, { tim: 'thao' }).map(x => x.id).join() === 'b', 'tìm không dấu');
  kiem(NV.locNguoi(d, { khoa: 'noi' }).length === 2 && NV.locNguoi(d, { chucDanh: 'truong_phong' }).length === 1, 'lọc theo khoa, chức danh');
  kiem(NV.locNguoi(d, { quyen: 'quan_tri' }).length === 2 && NV.locNguoi(d, { chuaTK: true }).map(x => x.id).join() === 'c'
    && NV.locNguoi(d, { chuaPush: true }).map(x => x.id).sort().join() === 'b,e', 'lọc theo quyền, chưa có tài khoản, chưa bật thông báo');

  console.log('Lịch sử, bảng quyền');
  const ls = NV.lichSu(d, 'a');
  kiem(ls[0].viec === 'Cấp Xếp lịch trực' && ls[0].ghi === '3.0.0: cấp bù' && ls.some(x => x.viec === 'Kết thúc Lập đơn vật tư của khoa' && x.boi === 'Lê Thanh Thảo'),
    'lịch sử: mới nhất trước, có ghi chú, có cả lúc kết thúc');
  const bq = NV.bangQuyen(d), vt = bq.find(g => g.ten === 'Vật tư, tài chính');
  kiem(bq.length === 4 && vt.ds.find(q => q.ma === 'lap_don_vat_tu').macDinh.join() === 'Trưởng khoa' && vt.ds.find(q => q.ma === 'lap_don_vat_tu').soNguoi === 1,
    'bảng quyền: theo nhóm, chức danh mặc định, số người đang có');
  kiem(NV.nguoiCo(d, 'quan_tri').map(x => x.n.ho_ten + ':' + x.nguon.loai).join() === 'Bùi Lê Duy Linh:cap,Lê Thanh Thảo:cap', 'bấm quyền: ai đang có, nguồn');
  kiem(NV.doiByte(2.5e9) === '2.5 GB' && NV.doiByte(3e6) === '3 MB', 'dung lượng sao lưu dễ đọc');

  console.log('Lỗi máy chủ');
  MC.datMayChu(sbGia({ 'rpc:quan_tri_mo': { data: null, error: { message: 'Chức năng dành cho quản trị' } } }));
  let loi = ''; try { await NV.nap(); } catch (e) { loi = e.message; }
  kiem(/quản trị/.test(loi), 'người không có quyền: máy chủ từ chối, màn báo lỗi');
  ket('quan_tri_nghiep_vu');
})();

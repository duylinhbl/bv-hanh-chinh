// 2.10.0: phân hệ và vai Xét nghiệm tại nhà trên nền phân quyền 2.6.0; cửa chỉ đọc giao_tiep.nhan_su_xn cho app XN.
// Kiểm lớp nghiệp vụ màn Người dùng bằng node (máy chủ giả) và kiểm tĩnh tệp SQL, giao diện.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('tai_khoan/nghiep_vu.js');
  PH.datToi({ id: 'qt', quyen: ['quan_tri'] });
  const QUYEN = [
    { ma: 'quan_tri', ten: 'Quản trị hệ thống', theo_khoa: false, thu_tu: 1, phan_he_ma: 'qlhc' },
    { ma: 'quan_ly_khoa', ten: 'Điều hành khoa/phòng', theo_khoa: true, thu_tu: 3, phan_he_ma: 'qlhc' },
    { ma: 'xn_to_truong', ten: 'Tổ trưởng', theo_khoa: false, thu_tu: 101, phan_he_ma: 'xn' },
    { ma: 'xn_lay_mau', ten: 'Lấy mẫu', theo_khoa: false, thu_tu: 103, phan_he_ma: 'xn' }];
  const PHAN_HE = [{ ma: 'qlhc', ten: 'Quản lý hành chính', thu_tu: 1 }, { ma: 'xn', ten: 'Xét nghiệm tại nhà', thu_tu: 2 }];
  const DS = [
    { id: 'a', ho_ten: 'Lấy Mẫu A', hoat_dong: true, auth_id: 'x', quyen: ['xn_lay_mau'],
      lich_su_vai: [{ ma: 'xn_to_truong', cap_luc: '2026-12-01T03:00:00Z', ket_thuc_luc: '2026-12-19T03:00:00Z' }] },
    { id: 'b', ho_ten: 'Quản Trị B', hoat_dong: true, auth_id: 'y', quyen: ['quan_tri'] },
    { id: 'c', ho_ten: 'Đã Nghỉ C', hoat_dong: false, auth_id: 'z', quyen: ['xn_lay_mau'] },
    { id: 'd', ho_ten: 'Chưa TK D', hoat_dong: true, auth_id: null, quyen: [] }];

  console.log('Nạp danh sách: 1 lượt, có danh mục phân hệ');
  let sb = sbGia({ 'rpc:nguoi_dung_ds': { data: { nguoi: DS, chuc_danh: [], quyen: QUYEN, phan_he: PHAN_HE, khoa: [] }, error: null } });
  MC.datMayChu(sb);
  let S = await NV.napNguoi();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'nguoi_dung_ds', 'mở màn vẫn 1 lượt nguoi_dung_ds, không thêm lượt hỏi');
  kiem(S.phanHe.length === 2 && S.quyen.length === 4, 'nhận danh mục phân hệ và quyền kèm phân hệ');

  console.log('Nhóm quyền theo phân hệ');
  const nh = NV.nhomQuyen();
  kiem(nh.length === 2 && nh[0].ma === 'qlhc' && nh[0].laGoc && nh[1].ma === 'xn' && nh[1].ten === 'Xét nghiệm tại nhà', 'QLHC trước, Xét nghiệm tại nhà sau');
  kiem(nh[1].quyen.map(q => q.ma).join() === 'xn_to_truong,xn_lay_mau', 'nhóm XN đủ vai, đúng thứ tự');
  kiem(NV.quyenChucDanh().every(q => q.phan_he_ma === 'qlhc') && NV.quyenChucDanh().length === 2, 'màn Chức danh chỉ có quyền QLHC');
  kiem(NV.nhomQuyen(QUYEN, [{ ma: 'qlhc', ten: 'Quản lý hành chính' }]).length === 1, 'phân hệ đang tắt (không có trong danh mục) thì không hiện nhóm');
  kiem(NV.phanHeNgoai().map(p => p.ma).join() === 'xn', 'bộ lọc chỉ có phân hệ khác QLHC');

  console.log('Ai đang làm XN');
  kiem(NV.laLamPhanHe(DS[0], 'xn') && !NV.laLamPhanHe(DS[1], 'xn') && !NV.laLamPhanHe(DS[2], 'xn'), 'có vai XN và còn làm: đang làm XN; đã nghỉ thì không');
  kiem(NV.demLamPhanHe(DS, 'xn') === 1, 'đếm người đang làm XN');
  kiem(NV.locNguoi(DS, { phanHe: 'xn' }).map(n => n.id).join() === 'a' && NV.locNguoi(DS, {}).length === 4, 'lọc "Đang làm Xét nghiệm tại nhà"');
  kiem(NV.nhanQuyen(DS[0]).some(([t]) => t === 'Xét nghiệm tại nhà') && !NV.nhanQuyen(DS[1]).some(([t]) => t === 'Xét nghiệm tại nhà'), 'nhãn trong danh sách: một nhãn Xét nghiệm tại nhà');

  console.log('Lịch sử vai, nhắc tài khoản');
  const ls = NV.lichSuVai(DS[0], 'xn');
  kiem(ls.length === 1 && ls[0] === 'Tổ trưởng: 01/12/2026 – 19/12/2026', 'vai đã thôi ghi ngày cấp, ngày thôi theo giờ Việt Nam');
  kiem(NV.lichSuVai(DS[1], 'xn').length === 0, 'chưa từng có vai: không có dòng lịch sử');
  kiem(/chưa đăng nhập được phần mềm Xét nghiệm tại nhà/.test(NV.nhacChuaTK(DS[3], ['xn_lay_mau'])) && NV.nhacChuaTK(DS[3], ['quan_tri']) === ''
    && NV.nhacChuaTK(DS[0], ['xn_lay_mau']) === '', 'tick vai XN cho người chưa có tài khoản thì nhắc');

  console.log('Gói dữ liệu lưu');
  const g = NV.thanLuu({ ho_ten: 'A', chuc_danh_ma: 'nhan_vien', quyen: ['xn_lay_mau', 'xn_to_truong', 'la_ma'] });
  kiem(g.quyen.map(q => q.ma).join() === 'xn_lay_mau,xn_to_truong', 'vai XN đi chung p_quyen như quyền QLHC, mã lạ bị bỏ');

  console.log('Máy chủ cũ chưa có phân hệ');
  sb = sbGia({ 'rpc:nguoi_dung_ds': { data: { nguoi: DS.slice(1, 2), chuc_danh: [], quyen: QUYEN.slice(0, 2).map(({ phan_he_ma, ...q }) => q), khoa: [] }, error: null } });
  MC.datMayChu(sb);
  S = await NV.napNguoi();
  kiem(S.phanHe.length === 0 && NV.nhomQuyen().length === 1 && NV.nhomQuyen()[0].ma === 'qlhc' && NV.quyenChucDanh().length === 2, 'coi mọi quyền là QLHC, màn như 2.9.0');
  kiem(NV.phanHeNgoai().length === 0, 'không hiện bộ lọc phân hệ');

  console.log('Tệp SQL 2.10.0');
  const sql = doc('supabase/sql/2.10.0_phan_he_quyen.sql'), than = sql.split('-- HOÀN TÁC (quay lại')[0];
  kiem(/create table public\.dm_phan_he/.test(sql) && /add column phan_he_ma text not null default 'qlhc'/.test(sql), 'có danh mục phân hệ, mỗi quyền thuộc một phân hệ');
  kiem(!/alter table public\.nguoi_dung add/.test(than), 'không thêm cột nào vào bảng nguoi_dung');
  kiem(/xn_to_truong[\s\S]*xn_tu_van[\s\S]*xn_lay_mau[\s\S]*xn_ke_toan/.test(than), 'đủ 4 vai XN');
  kiem(/tr_cdq_chi_qlhc/.test(than) && /q\.phan_he_ma = 'qlhc'/.test(than), 'vai XN không gán theo chức danh (trigger và luu_chuc_danh)');
  kiem(!/delete from nguoi_dung_quyen where nguoi_dung_id = p_id/.test(than) && /set ket_thuc_luc = now\(\), nguoi_ket_thuc = v_toi/.test(than), 'luu_nguoi_dung đóng dòng, không xoá rồi ghi lại');
  kiem((than.match(/ket_thuc_luc is null/g) || []).length >= 4, 'co_quyen_cua, nd_ho_so chỉ tính dòng đang hiệu lực');
  kiem(/create schema giao_tiep/.test(than) && /create view giao_tiep\.nhan_su_xn/.test(than) && /create role xn_dong_bo/.test(than), 'có schema giao_tiep, view nhan_su_xn, tài khoản xn_dong_bo');
  const view = than.slice(than.indexOf('create function giao_tiep.tinh_nhan_su_xn'), than.indexOf('create view giao_tiep.nhan_su_xn'));
  kiem(!/encrypted_password|email|auth\.users/.test(view), 'view không có email, mã băm mật khẩu');
  kiem(!/password '/.test(than.replace(/^\s*--.*$/gm, '')), 'không có mật khẩu nào trong tệp SQL');
  kiem(/revoke all on schema giao_tiep from public, anon, authenticated/.test(than), 'anon, authenticated không vào được schema giao_tiep');
  kiem(/A27[\s\S]*A28[\s\S]*A29[\s\S]*A30[\s\S]*A31[\s\S]*A32[\s\S]*A33/.test(than), 'kiem_thu thêm A27–A33');
  kiem(/HOÀN TÁC/.test(sql) && /set constraints all immediate/.test(sql.split('-- HOÀN TÁC (quay lại')[1] || ''), 'có mục hoàn tác chạy được');

  console.log('Giao diện');
  const gd = doc('src/tai_khoan/giao_dien.js');
  kiem(/NV\.nhomQuyen\(\)/.test(gd) && /NV\.quyenChucDanh\(\)/.test(gd) && /id="ndph"/.test(gd), 'màn Người dùng chia nhóm theo phân hệ, có lọc phân hệ; màn Chức danh chỉ quyền QLHC');
  kiem(!/\.rpc\(|\.from\(/.test(gd), 'giao diện không gọi máy chủ');
  kiem(!/Từ ngày|Đến ngày/.test(gd), 'không có ô Từ ngày, Đến ngày (anh chốt 19/12: phân vai là đủ)');
  ket('v2100');
})();

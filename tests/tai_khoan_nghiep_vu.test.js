// v218: kiểm lớp nghiệp vụ + dữ liệu màn Tài khoản, Người dùng & phân quyền, Danh mục loại việc bằng node.
// Đếm đúng số lượt hỏi máy chủ của từng thao tác và luật quyền vẽ nút.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('tai_khoan/nghiep_vu.js');
  const QT = { id: 'u1', quyen: ['quan_tri'] }, NVN = { id: 'u2', quyen: [] };
  PH.datToi(QT);
  const may = (tl, fn) => { const sb = sbGia(tl); sb.functions = { invoke: async (ten, o) => { sb.goi.push({ loai: 'fn', ten, p: o.body }); return fn(o.body); } }; MC.datMayChu(sb); return sb; };
  const THIEU = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.x' } };
  const sai = async f => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };

  console.log('Quyền vẽ nút màn Tài khoản');
  const q = v => NV.quyenTK(v);
  kiem(!q(NVN).quanTri && !q(NVN).quanLyVatTu && !q(NVN).loaiViec && !q(NVN).toanVien, 'nhân viên thường: không nút quản lý nào');
  kiem(q({ quyen: ['toan_vien', 'quan_ly_vat_tu', 'xem_tai_chinh'] }).quanLyVatTu && q({ quyen: ['toan_vien', 'quan_ly_vat_tu', 'xem_tai_chinh'] }).loaiViec && q({ quyen: ['toan_vien', 'quan_ly_vat_tu', 'xem_tai_chinh'] }).toanVien && !q({ quyen: ['toan_vien', 'quan_ly_vat_tu', 'xem_tai_chinh'] }).quanTri, 'TCHC: vật tư, loại việc, xem ai chưa bật thông báo; không phân quyền');
  kiem(!q({ quyen: ['toan_vien', 'xem_tai_chinh', 'gan_icd'] }).quanLyVatTu && q({ quyen: ['toan_vien', 'xem_tai_chinh', 'gan_icd'] }).loaiViec && q({ quyen: ['toan_vien', 'xem_tai_chinh', 'gan_icd'] }).toanVien, 'BGĐ: loại việc + ai chưa bật, không quản lý vật tư');
  kiem(!q({ quyen: ['nhap_tai_chinh'] }).quanLyVatTu && !q({ quyen: ['nhap_tai_chinh'] }).loaiViec, '3.0.0: nhập tài chính không tự quản lý vật tư (cấp riêng quyền Quản lý vật tư)');
  kiem(q(QT).quanTri && !q(QT).quanLyVatTu && q(QT).loaiViec, '3.0.0: quản trị: Người dùng & phân quyền, danh mục; quyền nghiệp vụ cấp riêng');
  kiem(NV.vaoDuoc(QT) && !NV.vaoDuoc(NVN) && !NV.vaoDuoc({ quyen: ['toan_vien', 'quan_ly_vat_tu', 'xem_tai_chinh'] }), 'chỉ quản trị vào được màn Người dùng');

  console.log('Mở màn Tài khoản');
  const NGAY = Date.parse('2026-12-12T04:00:00Z');
  const SK = { sao_luu: { luc: '2026-12-11T20:00:00Z', so_bang: 58, so_dong: 9000, so_tep: 12, ok: true },
    kiem_thu: [{ dot: 'd2', luc: '2026-12-11T19:00:00Z', ten: 'A1', dat: true }, { dot: 'd2', luc: '2026-12-11T19:00:00Z', ten: 'C5', dat: false }, { dot: 'd1', luc: '2026-12-10T19:00:00Z', ten: 'A1', dat: false }],
    bao_cao: { tu: '2026-12-01', luc: '2026-12-08T01:00:00Z', ok: true, so_viec: 31 } };
  let sb = may({ 'rpc:tai_khoan_mo': { data: { xem_tc: true, suc_khoe: SK }, error: null } });
  let r = await NV.moTaiKhoan(QT);
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'tai_khoan_mo', 'quản trị: 1 lượt tai_khoan_mo (trước: tối đa 5)');
  kiem(r.xemTC && r.chuaBat === null && r.sucKhoe.length === 3, 'quản trị không thuộc TCHC/BGĐ: không có thẻ "ai chưa bật" (máy chủ không cho xem), có sức khỏe');
  const sk = NV.sucKhoe({ saoLuu: SK.sao_luu, kiemThu: SK.kiem_thu, baoCao: SK.bao_cao }, NGAY);
  kiem(sk[0].dat && /58 bảng/.test(sk[0].chiTiet), 'sao lưu trong 36 giờ: đạt');
  kiem(!NV.sucKhoe({ saoLuu: SK.sao_luu, kiemThu: [] }, NGAY + 40 * 3600e3)[0].dat, 'sao lưu cũ hơn 36 giờ: báo động');
  kiem(!sk[1].dat && sk[1].chiTiet === '1/2 đạt' && sk[1].hong.join() === 'C5', 'kiểm thử đêm chỉ tính đợt mới nhất, kể tên bài hỏng');
  kiem(sk[2].dat && sk[2].chiTiet === 'tuần 01/12 · 31 việc', 'báo cáo tuần: ghi tuần và số việc');
  kiem(NV.sucKhoe({ kiemThu: [] }).every(m => !m.dat) && NV.sucKhoe({ kiemThu: [] })[0].chiTiet === 'chưa có lần nào', 'chưa có dữ liệu: không đạt, báo "chưa có"');
  sb = may({ 'rpc:tai_khoan_mo': { data: { xem_tc: false, chua_bat_push: [{ ho_ten: 'A', khoa: 'K', da_dang_nhap: true }, { ho_ten: 'B', da_dang_nhap: false }, { ho_ten: 'C', da_dang_nhap: false }] }, error: null } });
  r = await NV.moTaiKhoan({ quyen: ['toan_vien', 'quan_ly_vat_tu', 'xem_tai_chinh'] });
  kiem(r.chuaBat.daDN.length === 1 && r.chuaBat.chuaDN === 2 && r.sucKhoe === null, 'TCHC: chia người đã đăng nhập / chưa đăng nhập, không có sức khỏe');
  sb = may({ 'rpc:tai_khoan_mo': THIEU, 'rpc:xem_tai_chinh': { data: true, error: null }, 'from:sao_luu_log': { data: [SK.sao_luu], error: null },
    'from:kiem_thu_log': { data: SK.kiem_thu, error: null }, 'from:bc_tuan_log': { data: [SK.bao_cao], error: null } });
  r = await NV.moTaiKhoan(QT);
  kiem(r.xemTC && r.sucKhoe[0].luc === SK.sao_luu.luc && !sb.goi.some(g => g.ten === 'ds_chua_bat_push'), 'máy chủ chưa có hàm gộp: lùi về hỏi lẻ song song, không hỏi phần không có quyền');
  sb = may({ 'rpc:tai_khoan_mo': THIEU, 'rpc:xem_tai_chinh': { data: false, error: null } });
  r = await NV.moTaiKhoan(NVN);
  kiem(sb.goi.length === 2 && !r.xemTC && r.chuaBat === null && r.sucKhoe === null, 'nhân viên, máy chủ cũ: chỉ hỏi quyền tài chính');
  may({ 'rpc:tai_khoan_mo': { data: null, error: { message: 'mất kết nối' } } });
  kiem(await sai(() => NV.moTaiKhoan(NVN)) === 'mất kết nối', 'lỗi thật thì báo, không lùi bừa');

  console.log('Quyền theo bảng quyền (2.6.0)');
  kiem(q({ quyen: ['quan_tri'] }).quanTri && !q({ quyen: ['quan_tri'] }).quanLyVatTu && !q({ quyen: ['quan_tri'] }).soanVanBan && !q({ quyen: ['quan_tri'] }).toanVien, '3.0.0: quản trị không tự có vật tư, soạn văn bản, điều hành toàn viện');
  kiem(!q({ vai_tro: 'tchc', la_quan_tri: true, quyen: [] }).quanTri, 'đã có danh sách quyền thì bỏ qua cột cũ hoàn toàn');
  kiem(q({ quyen: ['toan_vien'] }).loaiViec && !q({ quyen: ['toan_vien'] }).quanLyVatTu, 'điều hành toàn viện: loại việc, không quản lý vật tư');
  kiem(NV.vaoDuoc({ quyen: ['quan_tri'] }) && !NV.vaoDuoc({ quyen: ['toan_vien', 'quan_ly_khoa'] }), 'chỉ quyền Quản trị vào màn Người dùng');

  console.log('Người dùng & phân quyền');
  const DS = [{ id: 'a', ho_ten: 'Nguyễn Văn Ấn', so_dien_thoai: '0909111222', chuc_danh_ma: 'nhan_vien', hoat_dong: true, auth_id: 'x', khoa_phong_id: 'k1', quyen: ['quan_tri'] },
    { id: 'b', ho_ten: 'Trần Thị Bình', so_dien_thoai: '0912000111', chuc_danh_ma: 'truong_phong', hoat_dong: true, auth_id: null, khoa_phong_id: 'k2', quyen: ['quan_ly_khoa', 'nhap_tai_chinh'],
      quyen_them: [{ ma: 'quan_ly_khoa', khoa_phong_id: 'k1' }] },
    { id: 'c', ho_ten: 'Lê Cũ', so_dien_thoai: '', chuc_danh_ma: 'nhan_vien', hoat_dong: false, auth_id: 'y', khoa_phong_id: 'k1', khong_truc: true, quyen: ['quan_tri'] }];
  const KHOA = [{ id: 'k1', ten: 'KHOA NỘI' }, { id: 'k2', ten: 'PHÒNG TCHC' }];
  const CD = [{ ma: 'truong_phong', ten: 'Trưởng phòng', duoc_nhan_tb_khoa: true, quyen: ['quan_ly_khoa'] },
    { ma: 'dieu_duong_truong_khoa', ten: 'Điều dưỡng trưởng khoa', duoc_nhan_tb_khoa: true, quyen: ['quan_ly_khoa', 'lap_don_vat_tu'] },
    { ma: 'nhan_vien', ten: 'Nhân viên', duoc_nhan_tb_khoa: false, quyen: [] }];
  const DQ = ['quan_tri', 'toan_vien', 'quan_ly_khoa', 'xep_lich_truc', 'quan_ly_vat_tu', 'ky_phieu_vat_tu', 'lap_don_vat_tu', 'nhap_tai_chinh', 'xem_tai_chinh', 'gan_icd']
    .map(ma => ({ ma, ten: ma, theo_khoa: ['quan_ly_khoa', 'lap_don_vat_tu'].includes(ma) }));
  const DSRPC = { data: { nguoi: DS, khoa: KHOA, chuc_danh: CD, quyen: DQ }, error: null };
  sb = may({ 'rpc:nguoi_dung_ds': DSRPC });
  await NV.napNguoi();
  kiem(sb.goi.length === 1 && NV.nguoi().ds.length === 3 && NV.tenKhoa('k2') === 'PHÒNG TCHC' && NV.nguoi().chucDanh.length === 3 && NV.nguoi().quyen.length === 10, 'mở màn: 1 lượt nguoi_dung_ds, có danh mục chức danh và quyền');
  kiem(NV.tenChucDanh('truong_phong') === 'Trưởng phòng' && NV.tenChucDanh('khong_co') === 'Nhân viên' && NV.macDinh('dieu_duong_truong_khoa').join() === 'quan_ly_khoa,lap_don_vat_tu', 'tên chức danh, quyền mặc định');
  may({ 'rpc:nguoi_dung_ds': { data: null, error: { message: 'mất kết nối' } } });
  kiem(await sai(() => NV.napNguoi()) === 'mất kết nối', 'lỗi máy chủ thì báo, không lùi về đọc cột quyền cũ');
  MC.datMayChu(sbGia({ 'rpc:nguoi_dung_ds': DSRPC })); await NV.napNguoi();
  kiem(NV.locNguoi(DS, { loc: 'van an' }).map(n => n.id).join() === 'a', 'tìm tên không dấu');
  kiem(NV.locNguoi(DS, { loc: '0912' }).map(n => n.id).join() === 'b', 'tìm theo số điện thoại');
  kiem(NV.locNguoi(DS, { locKhoa: 'k1' }).length === 2 && NV.locNguoi(DS, { chuaTK: true }).map(n => n.id).join() === 'b', 'lọc theo khoa; lọc người chưa có tài khoản (bỏ người đã khoá)');
  kiem(NV.demQuanTri(DS) === 1 && NV.demChuaTK(DS) === 1, 'đếm quản trị đang hoạt động (theo bảng quyền) và người chưa có tài khoản');
  kiem(NV.nhanQuyen(DS[1]).map(x => x.join(':')).join('|') === 'Điều hành khoa/phòng:|Nhập tài chính:|Chưa có tài khoản:amb' && NV.nhanQuyen(DS[2]).map(x => x[0]).join() === 'Quản trị,Không trực,Đã khoá', 'nhãn quyền theo bảng quyền, đúng thứ tự, đúng kiểu');
  kiem(NV.demTheoChucDanh(DS, 'nhan_vien') === 1, 'đếm người đang giữ chức danh (bỏ người đã khoá)');

  console.log('Đổi chức danh trong form');
  kiem(NV.doiChucDanh(['quan_ly_khoa', 'nhap_tai_chinh'], ['quan_ly_khoa'], []).join() === 'nhap_tai_chinh', 'trưởng phòng xuống nhân viên: bỏ quyền của chức danh cũ, giữ quyền cấp riêng');
  kiem(NV.doiChucDanh(['nhap_tai_chinh'], [], ['quan_ly_khoa', 'lap_don_vat_tu']).sort().join() === 'lap_don_vat_tu,nhap_tai_chinh,quan_ly_khoa', 'nhân viên lên ĐD trưởng khoa: thêm quyền mặc định mới');
  kiem(NV.doiChucDanh(['quan_ly_khoa'], ['quan_ly_khoa'], ['quan_ly_khoa', 'lap_don_vat_tu']).sort().join() === 'lap_don_vat_tu,quan_ly_khoa', 'quyền có ở cả hai chức danh: giữ');
  kiem(NV.nguonQuyen('quan_ly_khoa', 'truong_phong', true) === 'theo chức danh' && NV.nguonQuyen('nhap_tai_chinh', 'truong_phong', true) === 'cấp riêng'
    && NV.nguonQuyen('quan_ly_khoa', 'truong_phong', false) === 'đã thu lại so với chức danh' && NV.nguonQuyen('gan_icd', 'nhan_vien', false) === '', 'ghi rõ quyền theo chức danh, cấp riêng hay đã thu lại');
  kiem(NV.khoaThem(DS[1], 'quan_ly_khoa') === 'k1' && NV.khoaThem(DS[1], 'lap_don_vat_tu') === '', 'khoa/phòng cấp thêm cho quyền theo khoa');

  console.log('Lưu hồ sơ, chức danh, quyền');
  kiem(await sai(() => NV.luuNguoi('a', { ho_ten: ' A ', chuc_danh_ma: 'nhan_vien' })) === 'Họ tên quá ngắn', 'họ tên dưới 2 chữ: chặn ngay, không hỏi máy chủ');
  kiem(await sai(() => NV.luuNguoi('a', { ho_ten: 'Nguyễn Văn Ấn' })) === 'Chọn chức danh', 'thiếu chức danh: chặn ngay');
  const than = NV.thanLuu({ ho_ten: 'X Y', khoa_phong_id: '', chuc_vu: ' ', chuc_danh_ma: 'truong_phong', khong_truc: 1,
    quyen: ['quan_ly_khoa', 'nhap_tai_chinh', 'nhap_tai_chinh', 'vai_tro_la'], khoa_them: { quan_ly_khoa: 'k1' } });
  kiem(than.khoa_phong_id === null && than.chuc_vu === null && than.khong_truc === true && than.quyen.length === 2
    && than.quyen[0].ma === 'quan_ly_khoa' && than.quyen[0].khoa_them === 'k1' && than.quyen[1].khoa_them === null, 'gói gửi máy chủ: trống thành null, bỏ trùng, bỏ mã quyền lạ, kèm khoa cấp thêm');
  sb = may({ 'rpc:luu_nguoi_dung': p => ({ data: { ...DS[1], ho_ten: p.p_ho_ten, chuc_danh_ma: p.p_chuc_danh, quyen: p.p_quyen.map(x => x.ma) }, error: null }) });
  NV.nguoi().ds = DS.map(x => ({ ...x }));
  const dong = await NV.luuNguoi('b', { ho_ten: '  Trần   Thị Bình Mới ', chuc_danh_ma: 'dieu_duong_truong_khoa', khoa_phong_id: 'k2', chuc_vu: '', quyen: ['quan_ly_khoa', 'lap_don_vat_tu'] });
  const p0 = sb.goi[0].p;
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'luu_nguoi_dung', 'lưu: 1 lượt hàm luu_nguoi_dung (kiểm quản trị, ghi bảng quyền, nhật ký trong 1 giao dịch)');
  kiem(p0.p_id === 'b' && p0.p_ho_ten === 'Trần Thị Bình Mới' && p0.p_chuc_danh === 'dieu_duong_truong_khoa' && p0.p_khoa === 'k2' && p0.p_chuc_vu === null && p0.p_khong_truc === false && p0.p_quyen.length === 2, 'chuẩn hoá họ tên, gửi đủ chức danh, quyền');
  kiem(!('p_so_dien_thoai' in p0) && !Object.keys(p0).some(k => /vai_tro|la_quan_tri|nhap_tc|duoc_/.test(k)), 'không ghi số điện thoại, không ghi cột quyền cũ');
  kiem(NV.timNguoi('b').ho_ten === 'Trần Thị Bình Mới' && dong.quyen.includes('lap_don_vat_tu'), 'vá dòng tại chỗ, không hỏi lại');
  may({ 'rpc:luu_nguoi_dung': { data: null, error: { message: 'Phải còn ít nhất 1 quản trị đang hoạt động' } } });
  kiem(await sai(() => NV.luuNguoi('a', { ho_ten: 'Nguyễn Văn Ấn', chuc_danh_ma: 'nhan_vien' })) === 'Phải còn ít nhất một quản trị. Chỉ định quản trị khác trước.', 'chạm chốt quản trị cuối cùng: báo tiếng Việt dễ hiểu');
  sb = may({ 'rpc:luu_chuc_danh': p => ({ data: { nguoi: DS, khoa: KHOA, chuc_danh: CD.map(c => c.ma === p.p_ma ? { ...c, quyen: p.p_quyen, duoc_nhan_tb_khoa: p.p_nhan_tb } : c), quyen: DQ }, error: null }) });
  await NV.luuChucDanh('truong_phong', 1, ['quan_ly_khoa', 'xem_tai_chinh', 'xem_tai_chinh']);
  kiem(sb.goi.length === 1 && sb.goi[0].p.p_nhan_tb === true && sb.goi[0].p.p_quyen.join() === 'quan_ly_khoa,xem_tai_chinh' && NV.macDinh('truong_phong').includes('xem_tai_chinh'), 'lưu quyền mặc định chức danh: 1 lượt, nhận lại cả danh sách');
  may({ 'rpc:luu_chuc_danh': { data: null, error: { message: 'new row violates row-level security policy' } } });
  kiem(await sai(() => NV.luuChucDanh('x', false, [])) === 'Chức năng dành cho quản trị', 'không phải quản trị: báo rõ');
  kiem(NV.loiVN('duplicate key value violates unique constraint "nd_sdt"') === 'Số điện thoại này đã có tài khoản', 'lỗi trùng khoá tiếng Anh: đổi thành câu tiếng Việt');
  kiem(NV.loiVN('new row violates row-level security policy') === 'Chức năng dành cho quản trị', 'lỗi RLS: báo chỉ quản trị');

  console.log('Tài khoản đăng nhập (qua máy chủ quản trị)');
  kiem(NV.kiemSoMoi(DS[0], '0909 111 222') === 'Số không đổi' && NV.kiemSoMoi(DS[0], '0909') === 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' && NV.kiemSoMoi(DS[0], '0988777666') === null, 'đổi số: chặn số trùng, sai độ dài');
  sb = may({ 'rpc:nguoi_dung_ds': DSRPC }, b => ({ data: { ok: true, mat_khau: 'K7mP' }, error: null }));
  r = await NV.quanTri('tao_tk', { nguoi_id: 'b' });
  kiem(r.ok && r.data.mat_khau === 'K7mP' && sb.goi.map(g => g.ten).join() === 'quan-tri-nd,nguoi_dung_ds', 'tạo tài khoản: 1 lượt máy chủ + 1 lượt nạp lại (trước: 1 + 2)');
  kiem(sb.goi[0].p.action === 'tao_tk' && sb.goi[0].p.nguoi_id === 'b', 'gửi đúng việc và người');
  sb = may({}, () => ({ data: { ok: true, mat_khau: 'X' }, error: null }));
  await NV.quanTri('mat_khau', { nguoi_id: 'a' }, { napLai: false });
  kiem(sb.goi.length === 1, 'đặt lại mật khẩu: không cần nạp lại danh sách');
  sb = may({}, () => ({ data: null, error: { message: 'non-2xx', context: { json: async () => ({ loi: 'Số này đã có tài khoản: Nguyễn Văn Ấn' }) } } }));
  kiem(await sai(() => NV.quanTri('doi_sdt', { nguoi_id: 'b', so_dien_thoai: '0909111222' })) === 'Số này đã có tài khoản: Nguyễn Văn Ấn', 'hiện đúng lý do máy chủ trả, không còn "non-2xx"');
  sb = may({}, () => ({ data: { ma: 'trung_ten', loi: 'Đã có hồ sơ Trần Thị Bình', id: 'b' }, error: null }));
  r = await NV.quanTri('them', { ho_ten: 'Trần Thị Bình' });
  kiem(r.trungTen && r.id === 'b' && sb.goi.length === 1, 'trùng tên hồ sơ chưa có tài khoản: trả về để hỏi lại, không tạo');
  sb = may({}, () => ({ data: { ma: 'trung_ten', loi: 'x', id: 'b' }, error: null }));
  kiem(/x/.test(await sai(() => NV.quanTri('them', { ho_ten: 'Trần Thị Bình', van_tao: true }, { napLai: false }))), 'đã xác nhận vẫn tạo mà máy chủ vẫn báo trùng: báo lỗi, không lặp vô hạn');

  console.log('Danh mục loại việc');
  const b = NV.docBuoc('Lấy mẫu | Mở thư mục | ai\n\n  Soạn bản nháp  \nĐối chiếu | so với căn cứ | doi_chieu\nBước lạ | x | bay\n | chỉ gợi ý');
  kiem(b.length === 4 && b[0].nut === 'ai' && b[1].goi_y === '' && b[1].nut === null && b[2].nut === 'doi_chieu' && b[3].nut === null, 'đọc ô các bước: bỏ dòng trống, nút lạ thành không có, dòng không tên bị bỏ');
  kiem(NV.buocThanhChu(b) === 'Lấy mẫu | Mở thư mục | ai\nSoạn bản nháp\nĐối chiếu | so với căn cứ | doi_chieu\nBước lạ | x' && NV.buocThanhChu(null) === '', 'ghi lại ô các bước gọn, không thừa dấu |');
  kiem(await sai(() => NV.luuLoaiViec(null, { ten: ' ' })) === 'Nhập tên loại việc', 'thiếu tên: chặn ngay');
  sb = may({ 'from:loai_viec': ch => ({ data: { id: 9, ...(ch.find(c => c[0] === 'insert') || [])[1] }, error: null }) });
  const lv = await NV.luuLoaiViec('', { ten: 'Báo cáo ATBX', nhom: '', thu_muc_goc: ' ', buoc: 'Khảo sát', hoat_dong: true });
  const ins = sb.goi[0].chuoi.find(c => c[0] === 'insert')[1];
  kiem(lv.id === 9 && ins.nhom === 'Khác' && ins.thu_muc_goc === null && ins.thu_tu === 200 && ins.buoc[0].ten === 'Khảo sát' && sb.goi.length === 1, 'thêm loại việc: 1 lượt, nhóm trống thành "Khác", xếp cuối');
  sb = may({ 'from:loai_viec': { data: { id: 3 }, error: null } });
  await NV.luuLoaiViec(3, { ten: 'X', hoat_dong: false });
  kiem(sb.goi[0].chuoi.some(c => c[0] === 'update' && c[1].hoat_dong === false) && sb.goi[0].chuoi.some(c => c[0] === 'eq' && c[2] === 3), 'sửa loại việc: cập nhật đúng dòng, tắt "đang dùng"');
  may({ 'from:loai_viec': { data: null, error: { message: 'row-level security' } } });
  kiem(/^Không lưu được: row-level security/.test(await sai(() => NV.luuLoaiViec(3, { ten: 'X' }))), 'không có quyền: báo "Không lưu được"');
  ket('tai_khoan_nghiep_vu');
})();

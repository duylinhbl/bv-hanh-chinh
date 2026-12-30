// v216: kiểm lớp nghiệp vụ + dữ liệu màn Thông báo bằng node — không trình duyệt, máy chủ giả.
// Đếm đúng số lượt hỏi máy chủ của từng thao tác (mục tiêu gộp lượt) và luật quyền phát/duyệt.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('thong_bao/nghiep_vu.js');
  const TOI = { id: 'toi', khoa_phong_id: 'k1', quyen: [] };
  PH.datToi(TOI);
  const may = tl => { const sb = sbGia(tl); MC.datMayChu(sb); return sb; };
  const THIEU = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.x' } };
  const sai = async f => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };

  console.log('Quyền phát tin');
  kiem(NV.quyenPhat({ quyen: [] }).pv === 'khong' && !NV.quyenPhat({ quyen: [] }).phat, 'nhân viên thường: không phát');
  kiem(NV.quyenPhat({ quyen: ['phat_tb_toan_vien'] }).pv === 'toan_vien' && !NV.quyenPhat({ quyen: ['phat_tb_toan_vien'] }).tuPhat && NV.quyenPhat({ khoa_phat: true, quyen: [] }).pv === 'khong', '2.23.0: quyền phát toàn viện riêng: soạn toàn viện nhưng phải trình duyệt; cờ khoa không còn cho phát');
  kiem(NV.quyenPhat({ khoa_phong_id: 'k1', quyen: ['quan_ly_khoa'] }).pv === 'khoa' && NV.quyenPhat({ khoa_phong_id: 'k1', quyen: ['quan_ly_khoa'] }).tuPhat, 'trưởng khoa: tự phát, chỉ trong khoa');
  kiem(NV.quyenPhat({ quyen: ['quan_ly_khoa'] }).pv === 'khong', 'trưởng khoa chưa gắn khoa: không phát');
  kiem(NV.quyenPhat({ quyen: ['toan_vien'] }).pv === 'toan_vien' && NV.quyenPhat({ quyen: ['toan_vien'] }).tuPhat && NV.quyenPhat({ quyen: ['duyet_thong_bao'] }).tuPhat, 'điều hành toàn viện: tự phát toàn viện; người duyệt thông báo tự phát được');
  kiem(NV.quyenPhat({ quyen: ['quan_tri'] }).pv === 'khong' && !NV.quyenPhat({ quyen: ['quan_tri'] }).tuPhat, '3.0.0: quản trị không tự phát thông báo (quyền nghiệp vụ cấp riêng)');

  console.log('Trình bày');
  kiem(NV.catTu('một hai ba bốn', 8) === 'một hai…' && NV.catTu('ngắn', 10) === 'ngắn', 'cắt theo từ, không đứt ngang chữ');
  kiem(NV.tieuGon('Lịch mới: 12/12 08:00 Họp giao ban toàn viện mở rộng có mời…', 'x\nHọp giao ban toàn viện mở rộng có mời đại diện các khoa') === 'Lịch mới 12/12: Họp giao ban toàn viện mở rộng có mời đại diện các khoa', 'tiêu đề lịch bị cụt thì lấy đầy đủ từ thân');
  kiem(NV.tieuGon('Thông báo nghỉ lễ') === 'Thông báo nghỉ lễ', 'tiêu đề thường giữ nguyên');
  // 2.1.0: ảnh anh gửi 12/12, tiêu đề máy chủ dạng "Lịch mới 11/12: …" hiện thành "11/12: : …" và cụt "bảo hiểm y"
  kiem(NV.tieuGon('Lịch mới 11/12: Họp Tổ quyết toán bảo hiểm y…', '11/12/2026 · 14:30\nHọp Tổ quyết toán bảo hiểm y tế\nĐịa điểm: Phòng giao ban') === 'Lịch mới 11/12: Họp Tổ quyết toán bảo hiểm y tế', '2.1.0: tiêu đề lịch dạng mới không còn ": :", lấy đủ câu từ thân, không cụt giữa chữ');
  kiem(!/: :/.test(NV.tieuGon('Thay đổi lịch 15/12: Khám bổ sung khám sức khỏe định kỳ, phát hiện Bệnh nghề nghiệp…', '15/12/2026 · 07:00\nKhám bổ sung khám sức khỏe định kỳ, phát hiện Bệnh nghề nghiệp Cán bộ, Công nhân phòng Quản lý chất lượng')) && /…$/.test(NV.tieuGon('Thay đổi lịch 15/12: Khám bổ sung khám sức khỏe định kỳ, phát hiện Bệnh nghề nghiệp…', '15/12/2026 · 07:00\nKhám bổ sung khám sức khỏe định kỳ, phát hiện Bệnh nghề nghiệp Cán bộ, Công nhân phòng Quản lý chất lượng')), '2.1.0: tin Thay đổi lịch không còn ": :", câu dài cắt theo từ có dấu …');
  kiem(NV.tieuGon('HỦY lịch 20/12: Giao ban…', 'x\nNội dung khác hẳn') === 'HỦY lịch 20/12: Giao ban…', '2.1.0: tiêu đề cụt mà thân không khớp thì vẫn giữ dấu …');
  const nd = NV.tachNoiDung('12/12 08:00\nHọp giao ban\nĐịa điểm: Hội trường\nThành phần: A, B, C');
  kiem(nd.than === 'Họp giao ban' && nd.muc[0][0] === 'Thời gian' && nd.muc[1][1] === 'Hội trường' && nd.muc[2][1].join() === 'A,B,C', 'tách thời gian, địa điểm, thành phần (thành danh sách tên)');
  kiem(NV.tachNoiDung('').than === '' && !NV.tachNoiDung('').muc.length, 'nội dung trống không lỗi');

  console.log('Danh sách');
  const ds = [{ id: 1, trang_thai: 'da_phat', la_nguoi_nhan: true, da_doc_luc: null }, { id: 2, trang_thai: 'cho_duyet' }, { id: 3, trang_thai: null, la_nguoi_nhan: true, da_doc_luc: 'x' }, { id: 4, trang_thai: 'tra_lai' }];
  const c = NV.chiaDS(ds);
  kiem(c.cho.map(t => t.id).join() === '2,4' && c.daPhat.map(t => t.id).join() === '1,3', 'tin chờ duyệt / bị trả lại tách riêng lên đầu; tin cũ không có trạng thái coi như đã phát');
  kiem(NV.chuaDoc(ds[0]) && !NV.chuaDoc(ds[2]) && !NV.chuaDoc({ la_nguoi_nhan: false }), 'chỉ tin mình nhận mà chưa đọc mới đánh dấu Chưa đọc');
  let sb = may({ 'rpc:thong_bao_ds': { data: { tb: ds, chua_doc: 1 }, error: null } });
  let r = await NV.moDanhSach();
  kiem(sb.goi.length === 1 && r.tb.length === 4 && r.chuaDoc === 1, 'mở danh sách: 1 lượt thong_bao_ds, kèm luôn số chưa đọc (trước: 2–3 lượt)');
  sb = may({ 'rpc:thong_bao_ds': THIEU, 'from:thong_bao': { data: [{ id: 1 }, { id: 2 }], error: null }, 'from:thong_bao_nguoi_nhan': { data: [{ thong_bao_id: 1, da_doc_luc: null }], error: null } });
  r = await NV.moDanhSach();
  kiem(r.tb[0].la_nguoi_nhan && !r.tb[0].da_doc_luc && !r.tb[1].la_nguoi_nhan && r.chuaDoc === 1, 'máy chủ chưa có hàm: lùi về 2 lượt cũ, kết quả cùng dạng');
  may({ 'rpc:thong_bao_ds': { data: null, error: { code: '42501', message: 'permission denied' } } });
  kiem(/permission/.test(await sai(() => NV.moDanhSach())), 'lỗi thật (không phải thiếu hàm) thì báo, không lùi lặng lẽ');

  console.log('Chi tiết');
  const tin = { id: 't1', nguoi_phat: 'sep', trang_thai: 'da_phat' };
  sb = may({ 'rpc:thong_bao_mo': p => ({ data: p.p_id === 't1' ? { tb: tin, la_nguoi_nhan: true, da_doc_luc: null, tinh_hinh: [{ ho_ten: 'A' }], duyet_duoc: false } : null, error: null }) });
  let ct = await NV.moChiTiet('t1');
  kiem(sb.goi.length === 1 && ct.laNguoiNhan && ct.daDocLuc === null && ct.tinhHinh.length === 1, 'chi tiết: 1 lượt thong_bao_mo (trước: 3–4 lượt)');
  kiem(await NV.moChiTiet('khong') === null, 'tin đã xoá / không được xem: trả null để báo, không văng lỗi');
  sb = may({ 'rpc:thong_bao_mo': THIEU, 'from:thong_bao': { data: { ...tin, trang_thai: 'cho_duyet' }, error: null }, 'from:thong_bao_nguoi_nhan': { data: null, error: null },
    'rpc:tinh_hinh_doc': { data: [], error: null }, 'rpc:duyet_duoc_tin_cua': { data: true, error: null } });
  ct = await NV.moChiTiet('t1');
  kiem(ct.duyetDuoc && !ct.laNguoiNhan, 'lùi về cách cũ khi chưa có hàm: vẫn biết có duyệt được không');
  kiem(NV.vaiDuyet({ tb: { trang_thai: 'cho_duyet', nguoi_phat: 'nv' }, duyetDuoc: true }) === 'duyet', 'người duyệt thấy nút duyệt tin của người khác');
  kiem(NV.vaiDuyet({ tb: { trang_thai: 'cho_duyet', nguoi_phat: 'toi' }, duyetDuoc: true }) === 'cho', 'không tự duyệt tin của chính mình');
  kiem(NV.vaiDuyet({ tb: { trang_thai: 'tra_lai', nguoi_phat: 'toi' }, duyetDuoc: false }) === 'sua', 'tin của tôi bị trả lại: được sửa và gửi lại');
  kiem(NV.vaiDuyet({ tb: { trang_thai: 'da_phat', nguoi_phat: 'toi' }, duyetDuoc: true }) === null, 'tin đã phát: không còn khung duyệt');
  kiem(NV.xoaDuoc({ nguoi_phat: 'toi' }) && !NV.xoaDuoc({ nguoi_phat: 'sep' }) && NV.xoaDuoc({ nguoi_phat: 'sep' }, { id: 'x', quyen: ['quan_tri'] }), 'chỉ người phát hoặc quản trị thấy nút xoá');

  console.log('Đọc, duyệt, xoá');
  sb = may({ 'rpc:doc_thong_bao': { data: { da_doc_luc: '2026-12-12T03:00:00Z', chua_doc: 4 }, error: null } });
  r = await NV.docTin('t1');
  kiem(sb.goi.length === 1 && r.chuaDoc === 4 && r.daDocLuc, 'Đã đọc: 1 lượt, trả luôn số tin còn chưa đọc (trước: 2 lượt)');
  sb = may({ 'rpc:doc_thong_bao': THIEU, 'from:thong_bao_nguoi_nhan': ch => ch[0][0] === 'update' ? { data: null, error: null } : { data: null, error: null, count: 2 } });
  r = await NV.docTin('t1');
  kiem(sb.goi.length === 3 && r.chuaDoc === 2 && sb.goi[1].chuoi.some(x => x[0] === 'eq' && x[1] === 'nguoi_id' && x[2] === 'toi'), 'lùi: ghi giờ đọc đúng dòng của tôi rồi đếm lại');
  sb = may({ 'rpc:duyet_thong_bao': { data: null, error: null } });
  kiem(/ý kiến/i.test(await sai(() => NV.duyet('t1', false, '  '))) && sb.goi.length === 0, 'trả lại mà không ghi ý kiến: chặn, không gọi máy chủ');
  await NV.duyet('t1', true, '');
  kiem(sb.goi[0].p.p_dong_y === true && sb.goi[0].p.p_id === 't1', 'duyệt: gửi đúng tham số');
  may({ 'from:thong_bao': { data: [], error: null } });
  kiem(/chỉ người tạo được xóa/.test(await sai(() => NV.xoa('t1'))), 'xoá tin người khác (RLS chặn, 0 dòng): báo rõ');
  may({ 'from:thong_bao': { data: [{ id: 't1' }], error: null } });
  kiem(await sai(() => NV.xoa('t1')) === '', 'xoá tin của mình: được');

  console.log('Form soạn');
  NV.quenForm();
  sb = may({ 'rpc:thong_bao_form': p => ({ data: { khoa: [{ id: 'k1', ten: 'KHOA A' }], pham_vi: p.p_id ? ['k1'] : [] }, error: null }) });
  let f = await NV.moForm(null, 1000);
  await NV.moForm(null, 1000 + 5 * 60e3);
  kiem(sb.goi.length === 1 && f.khoa.length === 1, 'form mới: 1 lượt, mở lại trong 10 phút không hỏi nữa');
  await NV.moForm(null, 1000 + 11 * 60e3);
  kiem(sb.goi.length === 2, 'quá 10 phút: hỏi lại danh sách khoa');
  f = await NV.moForm('t9', 1000 + 12 * 60e3);
  kiem(sb.goi.length === 3 && f.phamVi.join() === 'k1', 'sửa tin: luôn hỏi phạm vi cũ của tin đó (1 lượt cùng danh sách khoa)');
  NV.quenForm();
  sb = may({ 'rpc:thong_bao_form': THIEU, 'rpc:ds_khoa': { data: [{ id: 'k1', ten: 'A' }], error: null }, 'from:thong_bao_pham_vi': { data: [{ khoa_phong_id: 'k2' }], error: null } });
  f = await NV.moForm('t9');
  kiem(f.khoa.length === 1 && f.phamVi.join() === 'k2', 'lùi: ds_khoa + phạm vi cũ');

  const QTV = { pv: 'toan_vien', phat: true, tuPhat: true }, QK = { pv: 'khoa', phat: true, tuPhat: true }, QX = { pv: 'khong', phat: false };
  let p = NV.thamSoPhat({ tieuDe: ' Nghỉ lễ ', noiDung: 'Nội dung', toanVien: true, khoa: ['k9'], khan: true }, QTV);
  kiem(p.p_tieu_de === 'Nghỉ lễ' && p.p_toan_vien && !p.p_khoa.length && p.p_nhac_gio === NV.NHAC_KHAN && p.p_sua_id === null, 'phát toàn viện: bỏ danh sách khoa, tin khẩn nhắc sau 2 giờ');
  p = NV.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: true, khoa: ['k9'] }, QK, { id: 'tk', khoa_phong_id: 'k1' });
  kiem(!p.p_toan_vien && p.p_khoa.join() === 'k1' && p.p_nhac_gio === NV.NHAC_THUONG, 'trưởng khoa: luôn chỉ trong khoa mình, dù form gửi toàn viện');
  kiem(/tiêu đề/.test(await sai(() => NV.thamSoPhat({ tieuDe: ' ', noiDung: 'B', toanVien: true }, QTV))), 'thiếu tiêu đề: chặn');
  kiem(/nội dung/i.test(await sai(() => NV.thamSoPhat({ tieuDe: 'A', noiDung: '', toanVien: true }, QTV))), 'thiếu nội dung: chặn');
  kiem(/khoa\/phòng/.test(await sai(() => NV.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: false, khoa: [] }, QTV))), 'chọn khoa mà chưa tick khoa nào: chặn');
  kiem(/chưa có quyền phát/.test(await sai(() => NV.thamSoPhat({ tieuDe: 'A', noiDung: 'B', toanVien: true }, QX))), 'không có quyền phát: chặn ngay ở app');
  PH.datToi({ id: 'tk', khoa_phong_id: 'k1', quyen: ['quan_ly_khoa'] });
  sb = may({ 'rpc:phat_thong_bao': { data: 'id', error: null } });
  await NV.phat({ tieuDe: 'A', noiDung: 'B', toanVien: true, suaId: 't3' });
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'phat_thong_bao' && sb.goi[0].p.p_khoa.join() === 'k1' && sb.goi[0].p.p_sua_id === 't3', 'phát: 1 lượt phat_thong_bao, quyền lấy theo người đang đăng nhập');

  kiem(NV.tuGhiDaDoc({ laNguoiNhan: true, daDocLuc: null }) && !NV.tuGhiDaDoc({ laNguoiNhan: true, daDocLuc: '2026-12-12T08:00:00Z' }) && !NV.tuGhiDaDoc({ laNguoiNhan: false }) && !NV.tuGhiDaDoc(null), 'v226: người nhận mở tin là tự ghi đã đọc, chỉ lần đầu, người không nhận thì không ghi');
  ket('thong_bao_nghiep_vu');
})();

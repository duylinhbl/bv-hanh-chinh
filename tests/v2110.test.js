// 2.11.0: danh mục nghề nghiệp cho người dùng (bác sĩ, điều dưỡng, kỹ thuật viên xét nghiệm...), tách khỏi chức danh.
// Kiểm nghiệp vụ màn Người dùng, lịch trực, lịch công tác bằng node (máy chủ giả) và kiểm tĩnh tệp SQL, giao diện.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('tai_khoan/nghiep_vu.js');
  const LT = await src('lich_truc/nghiep_vu.js'), CT = await src('lich_ct/nghiep_vu.js');
  PH.datToi({ id: 'qt', quyen: ['quan_tri'] });
  const NGHE = [
    { ma: 'bac_si', ten: 'Bác sĩ', hoat_dong: true, thu_tu: 10 },
    { ma: 'dieu_duong', ten: 'Điều dưỡng', hoat_dong: true, thu_tu: 30 },
    { ma: 'ktv_xet_nghiem', ten: 'Kỹ thuật viên xét nghiệm', hoat_dong: true, thu_tu: 50 },
    { ma: 'ho_ly', ten: 'Hộ lý', hoat_dong: false, thu_tu: 140 }];
  const DS = [
    { id: 'a', ho_ten: 'Bác Sĩ A', hoat_dong: true, auth_id: 'x', quyen: [], nghe_nghiep_ma: 'bac_si', chuc_danh_ma: 'nhan_vien' },
    { id: 'b', ho_ten: 'Chưa Nghề B', hoat_dong: true, auth_id: 'y', quyen: [], nghe_nghiep_ma: null, chuc_danh_ma: 'nhan_vien' },
    { id: 'c', ho_ten: 'Đã Nghỉ C', hoat_dong: false, auth_id: 'z', quyen: [], nghe_nghiep_ma: null },
    { id: 'd', ho_ten: 'Hộ Lý D', hoat_dong: true, auth_id: 'w', quyen: [], nghe_nghiep_ma: 'ho_ly' }];

  console.log('Nạp danh sách: 1 lượt, có danh mục nghề nghiệp');
  let sb = sbGia({ 'rpc:nguoi_dung_ds': { data: { nguoi: DS, chuc_danh: [], quyen: [], phan_he: [], khoa: [], nghe_nghiep: NGHE }, error: null } });
  MC.datMayChu(sb);
  let S = await NV.napNguoi();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'nguoi_dung_ds', 'mở màn vẫn 1 lượt nguoi_dung_ds, không thêm lượt hỏi');
  kiem(S.ngheNghiep.length === 4 && NV.coNgheNghiep() && NV.tenNghe('bac_si') === 'Bác sĩ' && NV.tenNghe(null) === '', 'nhận danh mục nghề nghiệp, tra tên theo mã');

  console.log('Ô chọn nghề, lọc người chưa có nghề');
  kiem(NV.ngheChon('').map(d => d.ma).join() === 'bac_si,dieu_duong,ktv_xet_nghiem', 'ô chọn chỉ có nghề đang dùng');
  kiem(NV.ngheChon('ho_ly').some(d => d.ma === 'ho_ly'), 'người đang mang nghề đã ẩn vẫn thấy nghề của mình, lưu lại không mất');
  kiem(NV.demChuaNghe(DS) === 1 && NV.laChuaNghe(DS[1]) && !NV.laChuaNghe(DS[2]), 'đếm người còn làm mà chưa có nghề (bỏ tài khoản đã khoá)');
  kiem(NV.locNguoi(DS, { chuaNghe: true }).map(n => n.id).join() === 'b' && NV.locNguoi(DS, {}).length === 4, 'lọc "Chỉ người chưa có nghề nghiệp"');
  kiem(NV.demTheoNghe(DS, 'bac_si') === 1 && NV.demTheoNghe(DS, 'dieu_duong') === 0, 'đếm người theo từng nghề');

  console.log('Gói dữ liệu lưu');
  kiem(NV.thanLuu({ ho_ten: 'A B', chuc_danh_ma: 'nhan_vien' }).nghe_nghiep_ma === null, 'form không có ô nghề (máy chủ cũ): null, máy chủ giữ nguyên nghề');
  kiem(NV.thanLuu({ ho_ten: 'A B', chuc_danh_ma: 'nhan_vien', nghe_nghiep_ma: '' }).nghe_nghiep_ma === '', 'chọn "Chưa chọn": chuỗi rỗng, máy chủ bỏ trống nghề');
  kiem(NV.thanLuu({ ho_ten: 'A B', chuc_danh_ma: 'nhan_vien', nghe_nghiep_ma: 'bac_si' }).nghe_nghiep_ma === 'bac_si', 'chọn nghề: gửi mã');

  console.log('Lưu người kèm nghề');
  sb = sbGia({ 'rpc:luu_nguoi_dung': p => ({ data: { ...DS[1], nghe_nghiep_ma: p.p_nghe_nghiep || null }, error: null }) });
  MC.datMayChu(sb);
  let dong = await NV.luuNguoi('b', { ho_ten: 'Chưa Nghề B', chuc_danh_ma: 'nhan_vien', nghe_nghiep_ma: 'dieu_duong', quyen: [] });
  kiem(sb.goi.length === 1 && sb.goi[0].p.p_nghe_nghiep === 'dieu_duong' && dong.nghe_nghiep_ma === 'dieu_duong', 'lưu: 1 lượt luu_nguoi_dung, gửi p_nghe_nghiep');
  kiem(NV.timNguoi('b').nghe_nghiep_ma === 'dieu_duong' && NV.demChuaNghe(NV.nguoi().ds) === 0, 'vá dòng tại chỗ, bộ đếm chưa có nghề giảm ngay');
  sb = sbGia({ 'rpc:luu_nguoi_dung': p => ({ data: DS[0], error: null }) });
  MC.datMayChu(sb);
  await NV.luuNguoi('a', { ho_ten: 'Bác Sĩ A', chuc_danh_ma: 'nhan_vien', quyen: [] });
  kiem(sb.goi.length === 1 && !('p_nghe_nghiep' in sb.goi[0].p), 'form không có ô nghề: không gửi p_nghe_nghiep (máy chủ giữ nguyên)');
  sb = sbGia({ 'rpc:luu_nguoi_dung': p => 'p_nghe_nghiep' in p
    ? { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.luu_nguoi_dung' } } : { data: DS[0], error: null } });
  MC.datMayChu(sb);
  dong = await NV.luuNguoi('a', { ho_ten: 'Bác Sĩ A', chuc_danh_ma: 'nhan_vien', nghe_nghiep_ma: 'bac_si', quyen: [] });
  kiem(sb.goi.length === 2 && !('p_nghe_nghiep' in sb.goi[1].p) && dong.id === 'a', 'máy chủ chưa lên 2.11.0: lưu lại không kèm nghề, không báo lỗi');

  console.log('Danh mục nghề nghiệp');
  kiem(NV.taoMaNghe('Kỹ thuật viên phục hồi chức năng') === 'ky_thuat_vien_phuc_hoi_chuc_nang', 'mã nghề mới lấy từ tên, không dấu');
  kiem(NV.taoMaNghe('Bác sĩ', ['bac_si']) === 'bac_si_2' && NV.taoMaNghe('123') === 'nghe_123', 'mã trùng thì thêm số; mã phải bắt đầu bằng chữ');
  const sai = async fn => { try { await fn(); return 'không lỗi'; } catch (e) { return e.message; } };
  sb = sbGia({}); MC.datMayChu(sb);
  kiem(await sai(() => NV.luuNghe({ ten: ' A ' })) === 'Nhập tên nghề nghiệp' && sb.goi.length === 0, 'tên dưới 2 chữ: chặn ngay, không hỏi máy chủ');
  kiem(/Đã có nghề nghiệp/.test(await sai(() => NV.luuNghe({ ten: 'bac si' }))) && sb.goi.length === 0, 'tên trùng nghề đã có (không kể dấu, hoa thường): chặn ngay');
  const MOI = [...NGHE, { ma: 'ky_thuat_vien_phuc_hoi_chuc_nang', ten: 'Kỹ thuật viên phục hồi chức năng', hoat_dong: true, thu_tu: 150 }];
  sb = sbGia({ 'rpc:luu_nghe_nghiep': { data: MOI, error: null } }); MC.datMayChu(sb);
  let r = await NV.luuNghe({ ten: 'Kỹ thuật viên  phục hồi chức năng', mo_ta: ' ' });
  kiem(sb.goi.length === 1 && sb.goi[0].p.p_ma === 'ky_thuat_vien_phuc_hoi_chuc_nang' && sb.goi[0].p.p_ten === 'Kỹ thuật viên phục hồi chức năng'
    && sb.goi[0].p.p_mo_ta === null && sb.goi[0].p.p_hoat_dong === true, 'thêm nghề: 1 lượt luu_nghe_nghiep, mã tự tạo, tên gọn khoảng trắng');
  kiem(r.ma === 'ky_thuat_vien_phuc_hoi_chuc_nang' && NV.nguoi().ngheNghiep.length === 5, 'nhận lại cả danh mục mới');
  sb = sbGia({ 'rpc:luu_nghe_nghiep': p => ({ data: MOI.map(d => d.ma === p.p_ma ? { ...d, ten: p.p_ten, hoat_dong: p.p_hoat_dong } : d), error: null }) }); MC.datMayChu(sb);
  await NV.luuNghe({ ma: 'dieu_duong', ten: 'Điều dưỡng viên', hoat_dong: false });
  kiem(sb.goi[0].p.p_ma === 'dieu_duong' && NV.tenNghe('dieu_duong') === 'Điều dưỡng viên' && !NV.ngheChon('').some(d => d.ma === 'dieu_duong'), 'sửa tên, ẩn nghề: giữ mã cũ, nghề ẩn ra khỏi ô chọn');
  sb = sbGia({ 'rpc:luu_nghe_nghiep': { data: null, error: { message: 'Chức năng dành cho quản trị' } } }); MC.datMayChu(sb);
  kiem(await sai(() => NV.luuNghe({ ten: 'Nghề mới' })) === 'Chức năng dành cho quản trị', 'không phải quản trị: báo rõ');

  console.log('Máy chủ cũ chưa có danh mục nghề nghiệp');
  sb = sbGia({ 'rpc:nguoi_dung_ds': { data: { nguoi: DS.slice(0, 1), chuc_danh: [], quyen: [], khoa: [] }, error: null } }); MC.datMayChu(sb);
  S = await NV.napNguoi();
  kiem(!NV.coNgheNghiep() && S.ngheNghiep.length === 0, 'màn như 2.10.0: không có ô nghề, bộ lọc, nút danh mục');

  console.log('Lịch trực: nhận ra bác sĩ');
  kiem(LT.laBS({ nghe_nghiep_ma: 'bac_si', chuc_vu: 'Phụ trách khoa' }), 'nghề Bác sĩ: là bác sĩ dù chức vụ không ghi BS');
  kiem(!LT.laBS({ nghe_nghiep_ma: 'hanh_chinh', chuc_vu: 'Nhân viên KHTH', chuyen_mon: 'Bác sĩ YHCT' }), 'đã chọn nghề khác: không xếp vào ô bác sĩ dù văn bằng là bác sĩ');
  kiem(LT.laBS({ chuc_vu: 'BS' }) && LT.laBS({ chuc_vu: 'Phó giám đốc', chuyen_mon: 'Bác sĩ' }) && !LT.laBS({ chuc_vu: 'Điều dưỡng' }), 'chưa có nghề: đoán theo chữ như cũ');

  console.log('Lịch công tác: dán "BS ..." chọn đúng người');
  const khoa = CT.biDanhKhoa([{ id: 'kb', ten: 'KHOA KHÁM BỆNH' }]);
  const PL = [{ id: 'q1', ho_ten: 'Nguyễn Văn Quốc', chuc_vu: 'Phụ trách khoa', nghe_nghiep_ma: 'bac_si' },
    { id: 'q2', ho_ten: 'Lê Quốc', chuc_vu: 'Bác sĩ', nghe_nghiep_ma: 'duoc_si' }, { id: 'q3', ho_ten: 'Trần Quốc', chuc_vu: 'Điều dưỡng' }];
  kiem(CT.timNguoi('BS Quốc', PL, khoa).ids.join() === 'q1', 'tiền tố BS: theo nghề nghiệp, không theo chữ chức vụ');
  kiem(CT.timNguoi('ĐD Quốc', PL, khoa).ids.join() === 'q3', 'người chưa có nghề: dò chữ chức vụ như cũ');
  kiem(CT.timNguoi('KTV Quốc', PL, khoa).ids.length === 3, 'không ai khớp tiền tố: để người dùng chọn');
  kiem(CT.khopNghe({ nghe_nghiep_ma: 'ktv_hinh_anh' }, 'ktv') && !CT.khopNghe({ nghe_nghiep_ma: 'ktv_hinh_anh' }, 'bs'), 'KTV khớp mọi loại kỹ thuật viên');

  console.log('Tệp SQL 2.11.0');
  const sql = doc('supabase/sql/2.11.0_nghe_nghiep.sql'), than = sql.split('-- HOÀN TÁC (quay lại')[0], hoan = sql.split('-- HOÀN TÁC (quay lại')[1] || '';
  kiem(/create table public\.dm_nghe_nghiep/.test(than) && /add column nghe_nghiep_ma text references public\.dm_nghe_nghiep\(ma\)/.test(than), 'danh mục nghề nghiệp riêng, người dùng trỏ danh mục');
  kiem(!/(alter table|update|insert into|delete from) public\.(dm_chuc_danh|chuc_danh_quyen)/.test(than), 'không đụng danh mục chức danh, quyền mặc định');
  const maNghe = ['bac_si', 'y_si', 'dieu_duong', 'ho_sinh', 'ktv_xet_nghiem', 'ktv_hinh_anh', 'ktv_khac', 'duoc_si', 'ke_toan', 'hanh_chinh',
    'cong_nghe_thong_tin', 'ky_thuat_bao_tri', 'lai_xe', 'ho_ly', 've_sinh', 'khac'];
  kiem(maNghe.every(m => new RegExp("\\('" + m + "',").test(than)), 'đủ 16 nghề ban đầu');
  kiem(/Phần 0: đối chiếu/.test(than) && /replace\(p\.prosrc, E'\\r', ''\)/.test(than), 'Phần 0 so hàm trên máy chủ với bản 2.10.0, không vấp \\r\\n');
  kiem(/do \$m\$[\s\S]*Đoán nghề sai/.test(than) && /'Điều dưỡng', 'Y sỹ ĐK', null/.test(than), 'đoán nghề có bảng mẫu, chỗ hai ô nói khác nhau thì để trống');
  kiem(/p_nghe_nghiep text default null/.test(than) && /case when p_nghe_nghiep is null then nghe_nghiep_ma else v_nghe end/.test(than), 'luu_nguoi_dung: app bản cũ không gửi nghề thì giữ nguyên');
  kiem(/create function public\.luu_nghe_nghiep/.test(than) && /co_quyen\('quan_tri'\)/.test(than.slice(than.indexOf('create function public.luu_nghe_nghiep'))), 'luu_nghe_nghiep chỉ quản trị');
  const view = than.slice(than.indexOf('create function giao_tiep.tinh_nhan_su_xn'), than.indexOf('create view giao_tiep.nhan_su_xn'));
  kiem(/dang_lam boolean, vai text\[\], con_lam_xn boolean, nghe_nghiep_ma text, ten_nghe_nghiep text\)/.test(view), 'view XN: 8 cột cũ giữ nguyên thứ tự, 2 cột nghề nghiệp ở cuối');
  kiem(!/where exists/.test(view) && !/encrypted_password|email|auth\.users/.test(view), 'view XN trả mọi người dùng, không có email, mật khẩu');
  kiem(/grant select on giao_tiep\.nhan_su_xn to xn_dong_bo/.test(than) && /grant execute on function giao_tiep\.tinh_nhan_su_xn\(\) to xn_dong_bo/.test(than), 'cấp lại quyền đọc view cho xn_dong_bo');
  kiem(/ds_nguoi_truc\(\)\s*returns table\([^)]*nghe_nghiep_ma text\)/.test(than), 'ds_nguoi_truc có nghe_nghiep_ma cho lịch trực, lịch công tác');
  kiem(/A34[\s\S]*A35[\s\S]*A36[\s\S]*A37[\s\S]*A38/.test(than) && /A\(2\[7-9\]\|3\[0-8\]\)/.test(than), 'kiem_thu thêm A34–A38, chạy lại cả A27–A38 khi cài');
  kiem(/luu_nguoi_dung\(uuid,text,uuid,text,text,boolean,jsonb,text\)', 'execute'/.test(than) && /đúng 10 cột/.test(than), 'sửa A31, A32 theo view 10 cột và hàm 8 tham số');
  const moi = than.slice(than.indexOf('create function public.luu_nghe_nghiep'), than.indexOf('-- Hồ sơ 1 người'));
  kiem(!/\.vai_tro|vai_tro\s*(=|in|::)|la_quan_tri|duoc_xep_lich|nhap_tc/.test(moi), 'hàm mới không đọc cột quyền cũ (bài kiểm A-quét hàm)');
  kiem(/drop column nghe_nghiep_ma/.test(hoan) && /drop table public\.dm_nghe_nghiep/.test(hoan) && /sao_luu_ham_2110/.test(hoan), 'có mục hoàn tác');

  console.log('Giao diện');
  const gd = doc('src/tai_khoan/giao_dien.js');
  kiem(/chonNghe\('ndnn'/.test(gd) && /NV\.ngheChon\(/.test(gd) && /id="ndcnn"/.test(gd) && /Danh mục nghề nghiệp/.test(gd), 'màn Người dùng: ô chọn nghề, lọc chưa có nghề, nút danh mục');
  kiem(/NV\.coNgheNghiep\(\)/.test(gd), 'máy chủ cũ thì ẩn phần nghề nghiệp');
  kiem(!/\.rpc\(|\.from\(/.test(gd), 'giao diện không gọi máy chủ');
  ket('v2110');
})();

// 3.0.0: quyền một nguồn (co_quyen), Quản trị chỉ quản trị hệ thống, dọn 63 bảng, khoá khách.
// Tệp SQL đã chạy thử trên bản sao CSDL máy chủ (30/12/2026): năng lực mọi người giữ nguyên trừ gán ICD, hoàn tác trả đúng.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
(async () => {
  const q = doc('supabase/sql/3.0.0_quyen_mot_nguon.sql'), d = doc('supabase/sql/3.0.0_don_bang.sql'), k = doc('supabase/sql/3.0.0_khoa_khach.sql');
  console.log('SQL quyền một nguồn');
  kiem(/Phần 0: đối chiếu/.test(q) && /HOÀN TÁC/.test(q) && /create table public\.sao_luu_300/.test(q), 'có đối chiếu, sao lưu, hoàn tác');
  kiem(/select coalesce\(co_quyen\('xep_lich_truc'\), false\)/.test(q) && /select coalesce\(co_quyen\('soan_van_ban'\), false\)/.test(q)
    && /select coalesce\(co_quyen\('gan_icd'\), false\)/.test(q), 'xếp lịch, soạn văn bản, gán ICD: chỉ theo quyền, không còn "hoặc quản trị", không so tên khoa');
  kiem(/drop function public\.la_tchc\(\);/.test(q) && /co_quyen\(''quan_ly_vat_tu''\)/.test(q) && /if n <> 31 then/.test(q), 'bỏ la_tchc: 17 hàm + 31 quy tắc vật tư hỏi thẳng quyền Quản lý vật tư');
  kiem(/drop column vai_tro, drop column la_quan_tri, drop column duoc_xep_lich, drop column nhap_tc, drop column duoc_nop_don/.test(q)
    && /alter table public\.khoa_phong drop column duoc_phat_thong_bao/.test(q), 'xoá 5 cột quyền cũ trên nguoi_dung và cờ phát thông báo của khoa');
  kiem(/'duyet_thong_bao', 'Duyệt thông báo'/.test(q) && /3\.0\.0: cấp bù/.test(q) && /Năng lực đổi ngoài ý muốn/.test(q), 'quyền Duyệt thông báo; cấp bù; tự kiểm năng lực trước/sau');
  kiem(/n\.ho_ten = 'Võ Minh Hoàng' or \(k\.ten = 'KHOA DƯỢC' and exists \(select 1 from dm_chuc_danh c where c\.ma = n\.chuc_danh_ma and c\.la_truong_bo_phan\)\)/.test(q) && /delete from public\.chuc_danh_quyen where quyen_ma = 'gan_icd'/.test(q), 'gán ICD: chỉ bs Hoàng và trưởng khoa Dược (anh Linh chốt 30/12)');
  console.log('SQL dọn bảng, khoá khách');
  const ds = d.split('Phần 0')[0], bo = (ds.match(/'sao_luu_[a-z0-9_]+'/g) || []).length;
  kiem(bo === 57 && /'viec_loai_cu_v222'/.test(ds) && /'loai_cong_viec'/.test(ds) && /'vpp_cap_phat'/.test(ds), '57 bảng sao_luu_* + viec_loai_cu_v222 + 5 bảng không dùng');
  kiem(!/'(sao_luu_log|sao_luu_300|icd10|dc_ho_so|file_chat|loai_viec)'/.test(d.split('Phần 0')[0]), 'giữ sao_luu_log, ICD cũ, 2 chức năng AI, loai_viec');
  kiem(/not in \('ghi_loi'\)/.test(k) && /grant execute on function %s to authenticated/.test(k), 'khách chỉ còn gọi ghi_loi; người đăng nhập giữ nguyên quyền gọi');
  const sh = doc('tools/xuat_bang_bo.sh');
  kiem((sh.match(/sao_luu_[a-z0-9_]+/g) || []).length === 57 && /pg_dump/.test(sh), 'tools/xuat_bang_bo.sh xuất đúng 63 bảng trước khi xoá');
  console.log('App và chức năng nền');
  const PH = await src('chung/phien.js');
  kiem(!PH.coQuyen('quan_tri', { la_quan_tri: true }) && PH.coQuyen('quan_tri', { quyen: ['quan_tri'] }), 'app chỉ đọc danh sách quyền máy chủ tính');
  const TN = await src('thong_bao/nghiep_vu.js'), KN = await src('khung/nghiep_vu.js'), VT = await src('vat_tu/nghiep_vu.js');
  kiem(TN.quyenPhat({ quyen: ['quan_tri'] }).pv === 'khong' && !KN.thaySoanVB({ quyen: ['quan_tri'] }) && !VT.duocNopDon({ quyen: ['quan_tri'] }), 'quản trị không tự phát thông báo, soạn văn bản, lập đơn vật tư');
  const fn = ['bao-cao-tuan', 'sao-luu-drive', 'thuoc-dong-bo', 'quan-tri-nd'].map(f => doc(`supabase/functions/${f}/index.ts`)).join('\n');
  kiem(!/la_quan_tri|vai_tro:/.test(fn) && /from '\.\.\/_shared\/quyen\.ts'/.test(fn), '4 chức năng nền không đọc, ghi cột cũ; hỏi quyền qua co_quyen_cua, ds_co_quyen');
  ket('v300');
})();

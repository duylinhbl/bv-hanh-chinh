// 1.0.0 (gom): đơn nghỉ ở màn Trực chỉ hiện đúng phạm vi (anh Linh 31/12 "của khoa nào khoa đó thấy… với Hiền thấy").
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const s = fs.readFileSync(path.join(__dirname, '..', 'supabase/sql/1.0.0_don_nghi_pham_vi.sql'), 'utf8');
const ham = s.slice(s.indexOf('create or replace function public.xem_don_nghi'), s.indexOf('$f$;'));
console.log('Máy chủ: phạm vi xem đơn nghỉ');
kiem(/sao_luu_100_dn/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /Phần 4: đạt/.test(s), 'sao lưu, tự kiểm, HOÀN TÁC');
kiem(!/quan_tri|duoc_xep/.test(ham), 'Quản trị thôi xem mọi đơn');
kiem(/d\.khoa_phong_id = h\.khoa_phong_id and \(la_truong_bo_phan\(h\.id, d\.khoa_phong_id\) or co_quyen\('dieu_chinh_truc', d\.khoa_phong_id\)\)/.test(ham), 'khoa/phòng nào thấy đơn khoa/phòng đó');
kiem(/ds_duyet_don_nghi\(d\.khoa_phong_id, d\.nguoi_nghi\)/.test(ham), 'người duyệt (BGĐ với đơn trưởng khoa phòng) thấy đơn');
kiem(/co_quyen\('xem_don_nghi_toan_vien'\)/.test(ham) && /'Xem đơn nghỉ toàn viện'/.test(s) && /4f89a978-87f3-490b-9f42-0c858e2e3626/.test(s), 'quyền riêng xem toàn viện, cấp chị Thu Hiền');
kiem(/set local role authenticated/.test(s) && /anh Linh thấy sai phạm vi/.test(s) && /BGĐ thấy sai phạm vi/.test(s) && /nhân viên thấy sai phạm vi/.test(s), 'tự kiểm bằng vai anh Linh, chị Hiền, BGĐ, trưởng khoa, nhân viên');

// Theo tháng (anh Linh 31/12 "chỉ hiện trong tháng thôi, qua tháng là thành tháng 1-2-3-4-5").
const t = fs.readFileSync(path.join(__dirname, '..', 'supabase/sql/1.0.0_don_nghi_theo_thang.sql'), 'utf8');
console.log('Máy chủ: đơn nghỉ theo tháng');
kiem(/sao_luu_100_dnt/.test(t) && /-- ===== HOÀN TÁC/.test(t) && /theo tháng Phần 4: đạt/.test(t) && /khác bản 2\.22\.2 đã rà/.test(t), 'đối chiếu, sao lưu, tự kiểm, HOÀN TÁC');
kiem(/x\.tu_ngay <= b\.den and x\.den_ngay >= b\.tu\) or x\.duyet_duoc or x\.xac_nhan_duoc/.test(t), 'đơn có ngày nghỉ trong tháng, cộng đơn đang chờ chính mình');
kiem(/create function public\.don_nghi_ds\(p_thang date\) returns jsonb language sql stable set search_path/.test(t)
  && /grant execute on function public\.don_nghi_ds\(date\) to authenticated/.test(t), 'hàm chạy quyền người gọi (RLS lọc đơn), chỉ người đăng nhập gọi');
kiem(/'don_nghi', don_nghi_ds\(p_tu\)->'don'/.test(t), 'màn Trực mở ra lấy đơn tháng hiện tại');

(async () => {
  console.log('App: chọn tháng');
  const NV = await import(path.join(__dirname, '..', 'src/lich_truc/nghiep_vu.js'));
  const MC = await import(path.join(__dirname, '..', 'src/chung/may_chu.js'));
  kiem(NV.tenThang('2027-01-01') === 'Tháng 1/2027' && NV.dauThang('2026-12-31') === '2026-12-01', 'tên tháng, đầu tháng');
  const ds = NV.dsThangDon(['2026-11-01', '2026-12-01', '2026-10-01'], '2027-01-05');
  kiem(ds.join() === '2027-01-01,2026-12-01,2026-11-01,2026-10-01', 'qua tháng: tháng mới đứng đầu, tháng cũ chọn lại được');
  const sb = sbGia({ 'rpc:don_nghi_ds': { data: { thang: '2026-11-01', don: [{ id: 'd9' }], ds_thang: ['2026-11-01'] }, error: null } });
  MC.datMayChu(sb);
  const r = await NV.donNghiThang('2026-11-01');
  const g = sb.goi.find(x => x.ten === 'don_nghi_ds');
  kiem(g && g.p.p_thang === '2026-11-01' && r.donNghi[0].id === 'd9' && r.thangDon === '2026-11-01' && r.coDonNghi, 'chọn tháng: 1 lượt don_nghi_ds');
  const G = fs.readFileSync(path.join(__dirname, '..', 'src/lich_truc/giao_dien.js'), 'utf8');
  kiem(/id="dnthang"/.test(G) && />Không có đơn\.</.test(G) && /veDon\(e\.target\.value\)/.test(G), 'màn: ô chọn tháng, tháng không có đơn ghi "Không có đơn."');
  ket('v100_don_nghi');
})();

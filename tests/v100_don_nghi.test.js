// 1.0.0 (gom): đơn nghỉ ở màn Trực chỉ hiện đúng phạm vi (anh Linh 31/12 "của khoa nào khoa đó thấy… với Hiền thấy").
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const s = fs.readFileSync(path.join(__dirname, '..', 'supabase/sql/1.0.0_don_nghi_pham_vi.sql'), 'utf8');
const ham = s.slice(s.indexOf('create or replace function public.xem_don_nghi'), s.indexOf('$f$;'));
console.log('Máy chủ: phạm vi xem đơn nghỉ');
kiem(/sao_luu_100_dn/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /Phần 4: đạt/.test(s), 'sao lưu, tự kiểm, HOÀN TÁC');
kiem(!/quan_tri|duoc_xep/.test(ham), 'Quản trị thôi xem mọi đơn');
kiem(/d\.khoa_phong_id = h\.khoa_phong_id and \(la_truong_bo_phan\(h\.id, d\.khoa_phong_id\) or co_quyen\('dieu_chinh_truc', d\.khoa_phong_id\)\)/.test(ham), 'khoa/phòng nào thấy đơn khoa/phòng đó');
kiem(/ds_duyet_don_nghi\(d\.khoa_phong_id, d\.nguoi_nghi\)/.test(ham), 'người duyệt (BGĐ với đơn trưởng khoa phòng) thấy đơn');
kiem(/co_quyen\('xem_don_nghi_toan_vien'\)/.test(ham) && /'Xem đơn nghỉ toàn viện'/.test(s) && /4f89a978-87f3-490b-9f42-0c858e2e3626/.test(s), 'quyền riêng xem toàn viện, cấp chị Thu Hiền');
kiem(/set local role authenticated/.test(s) && /anh Linh thấy sai phạm vi/.test(s) && /BGĐ thấy sai phạm vi/.test(s) && /nhân viên thấy sai phạm vi/.test(s), 'tự kiểm bằng vai anh Linh, chị Hiền, BGĐ, trưởng khoa, nhân viên');
ket('v100_don_nghi');

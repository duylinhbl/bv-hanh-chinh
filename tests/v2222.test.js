// 2.22.2: màn Trực mất nút Nghỉ phép / đơn nghỉ vì lich_truc_mo gọi hàm bị khóa; màn lùi mà không ghi lỗi (anh Linh "Vá luôn").
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
(async () => {
  console.log('Máy chủ: lich_truc_mo không gọi hàm bị khóa');
  const s = doc('supabase/sql/2.22.2_don_nghi_man_truc.sql');
  kiem(/Phần 0: đối chiếu/.test(s) && /sao_luu_ham_2222/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /2\.22\.2 Phần 4: đạt/.test(s), 'đối chiếu, sao lưu, tự kiểm, HOÀN TÁC');
  kiem(/create function public\.toi_duyet_don_nghi\(p_khoa uuid, p_nghi uuid\)\s*returns boolean language sql stable security definer/.test(s)
    && /grant execute on function public\.toi_duyet_don_nghi\(uuid, uuid\) to authenticated/.test(s) && !/grant execute on function public\.ds_duyet_don_nghi/.test(s),
    'hàm mới chỉ trả đúng/sai cho chính người đăng nhập; ds_duyet_don_nghi vẫn khóa');
  kiem(/còn chỗ đụng hàm bị khóa/.test(s) && /set local role authenticated/.test(s) && /nhân viên duyệt được đơn của trưởng khoa/.test(s), 'tự kiểm: rà lại toàn bộ, thử bằng vai trưởng khoa và nhân viên');
  kiem(/pg_policies/.test(doc('tools/ra_quyen.sql')) && /pg_attrdef/.test(doc('tools/ra_quyen.sql')), 'công cụ rà: hàm, chốt, quy tắc RLS, mặc định, ràng buộc, view');

  console.log('App: màn lùi thì ghi nhật ký lỗi');
  const MC = await src('chung/may_chu.js'), DL = await src('lich_truc/du_lieu.js'), CT = await src('lich_ct/du_lieu.js');
  const ok = { data: [], error: null };
  let sb = sbGia({ 'rpc:lich_truc_mo': { data: null, error: { message: 'permission denied for function ds_duyet_don_nghi' } }, 'rpc:ghi_loi': ok,
    'rpc:ds_nguoi_truc': ok, 'rpc:duoc_xep': { data: true, error: null }, 'from:vi_tri_truc': ok, 'from:cam_truc_chung': ok, 'from:nhom_truc': ok,
    'from:lich_truc': ok, 'from:lich_truc_ky': ok, 'from:doi_truc': ok });
  MC.datMayChu(sb);
  const m = await DL.moManHinh('2026-12-28', 'u1');
  const gl = sb.goi.find(g => g.ten === 'ghi_loi');
  kiem(m && Array.isArray(m.nguoi) && m.lap_nghi === false, 'lich_truc_mo lỗi: màn vẫn mở theo cách cũ');
  kiem(gl && gl.p.p_man_hinh === 'lich_truc_mo' && /permission denied/.test(gl.p.p_thong_diep) && /^lùi lich_truc_mo: /.test(gl.p.p_chu_ky), 'lich_truc_mo lỗi: ghi loi_app kèm câu lỗi');
  sb = sbGia({ 'rpc:lich_truc_mo': { data: { nguoi: [], don_nghi: [] }, error: null } }); MC.datMayChu(sb);
  await DL.moManHinh('2026-12-28', 'u1');
  kiem(!sb.goi.some(g => g.ten === 'ghi_loi'), 'lich_truc_mo chạy được: không ghi lỗi');
  sb = sbGia({ 'rpc:lich_ct_form': { data: null, error: { message: 'x' } }, 'rpc:ghi_loi': ok, 'rpc:ds_khoa': ok, 'rpc:ds_nguoi_truc': ok, 'rpc:ds_lanh_dao': ok }); MC.datMayChu(sb);
  await CT.duLieuForm();
  kiem(sb.goi.some(g => g.ten === 'ghi_loi' && g.p.p_man_hinh === 'lich_ct_form'), 'lich_ct_form lỗi: ghi loi_app');
  ket('v2222');
})();

// 2.23.0: quyền lịch công tác chỉ anh Linh và Thảo; phát thông báo theo quyền riêng, Kim Chi chỉ gửi điều dưỡng trưởng.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  console.log('Máy chủ');
  const s = doc('supabase/sql/2.23.0_quyen_lich_thong_bao.sql');
  kiem(/Phần 0: đối chiếu/.test(s) && /sao_luu_ham_2230/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /2\.23\.0 Phần 4: đạt/.test(s), 'đối chiếu, sao lưu, tự kiểm, HOÀN TÁC');
  kiem(/'them_lich_ct', 'Lịch công tác'/.test(s) && /if not duoc_them_lich_ct\(\) then raise exception 'Không có quyền ghi lịch công tác'/.test(s)
    && /'quyen', duoc_them_lich_ct\(\),/.test(s) && /create policy lct_xoa on public\.lich_cong_tac for delete to authenticated using \(\(select duoc_them_lich_ct\(\)\)\)/.test(s),
    'lịch công tác: quyền riêng, chặn ở hàm lưu, hàm mở, hàm xóa và quy tắc xóa thẳng');
  kiem(/when co_quyen\('phat_tb_toan_vien'\) then 'toan_vien'/.test(s) && /when co_quyen\('phat_tb_dd_truong'\) then 'dd_truong'/.test(s)
    && /n\.chuc_danh_ma = 'dieu_duong_truong_khoa'/.test(s) && /t\.chi_dd_truong\)/.test(s), 'phát thông báo: quyền riêng thay cờ khoa; tin điều dưỡng trưởng giữ đúng người nhận cả lúc duyệt');
  kiem(/người đã gỡ vẫn phát được/.test(s) && /set local role authenticated/.test(s) && /nhân viên vẫn thêm được lịch/.test(s), 'tự kiểm bằng vai người đăng nhập, rà 13 người gỡ quyền');

  console.log('App');
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
  const CT = await src('lich_ct/nghiep_vu.js'), TB = await src('thong_bao/nghiep_vu.js');
  kiem(CT.duocSuaXoa({ nguoi_tao: 'x' }, { quyen: true }) && !CT.duocSuaXoa({ nguoi_tao: 'u1' }, { id: 'u1' }), 'lịch: có quyền thì sửa được lịch người khác; người tạo không có quyền thì không');
  const sb = sbGia({ 'rpc:lich_ct_mo': { data: { quyen: false, ev: [], tp: [], tk: [] }, error: null } }); MC.datMayChu(sb);
  PH.datToi({ id: 'q', quyen: ['quan_tri'] });
  localStorage.setItem('bv_danhba_v1', JSON.stringify([{ id: 'q', ho_ten: 'Quản trị' }]));
  const t = await CT.moThang(2026, 11);
  kiem(t.quyen === false, 'lịch: quản trị không tự có nút Thêm lịch');
  kiem(!/laQT/.test(doc('src/lich_ct/giao_dien.js')) && /rpc\('duoc_them_lich_ct'\)/.test(doc('src/lich_ct/du_lieu.js')), 'lịch: đường lùi hỏi đúng quyền lịch công tác');
  const p = q => TB.quyenPhat({ id: 'z', khoa_phong_id: 'k', quyen: q });
  kiem(p(['phat_tb_toan_vien']).pv === 'toan_vien' && p(['phat_tb_dd_truong']).pv === 'dd_truong' && p([]).pv === 'khong', 'thông báo: phạm vi theo quyền riêng');
  const tsDD = TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true, toanBo: true }, p(['phat_tb_dd_truong']));
  const tsTV = TB.thamSoPhat({ tieuDe: 'a', noiDung: 'b', toanVien: true, toanBo: true }, p(['phat_tb_toan_vien']));
  kiem(!('p_toan_bo' in tsDD) && tsTV.p_toan_bo === true, 'thông báo: điều dưỡng trưởng không gửi "Toàn bộ nhân viên"');
  const g = doc('src/thong_bao/giao_dien.js');
  kiem(/chiDD \? 'Điều dưỡng trưởng các khoa' : 'Toàn viện'/.test(g) && /\$\{chiDD \? '' : `<label[^`]*id="tbnv"/.test(g), 'thông báo: màn soạn của điều dưỡng trưởng bỏ ô Toàn bộ nhân viên');
  kiem(!/khoa_phat/.test(doc('src/thong_bao/nghiep_vu.js') + doc('src/khung/giao_dien.js')), 'không còn đọc cờ phát tin của khoa');
  // L1 (loi_app 26/12): rời màn khi chưa tải xong thì không vẽ vào chỗ không còn.
  const lt = doc('src/lich_truc/giao_dien.js'), lc = doc('src/lich_ct/giao_dien.js');
  kiem(/export const veLoi = e => \{ const k = khung\(\); if \(k\) k\.innerHTML = baoLoi\(e\); \}/.test(doc('src/chung/khung.js'))
    && !/khung\(\)\.innerHTML = baoLoi/.test(lt + lc) && (lt.match(/if \(!khung\(\)\) return;/g) || []).length >= 4 && (lc.match(/if \(!khung\(\)\) return;/g) || []).length >= 2,
    'L1: Lịch trực, Lịch công tác không vẽ khi người dùng đã rời màn');
  ket('v2230');
})();

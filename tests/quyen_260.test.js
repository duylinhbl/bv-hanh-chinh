// 2.6.0: app hỏi quyền qua một chỗ (chung/phien.js coQuyen), theo danh sách quyền máy chủ tính sẵn (me.quyen),
// không còn đọc vai trò, cờ quyền cũ. Chức danh (ai là lãnh đạo) tách khỏi quyền (ai được làm gì).
const { kiem, ket } = require('./lib.js'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), src = f => import(path.join(R, 'src', f));
const boChu = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '').replace(/\/\/ .*$/gm, '');
(async () => {
  const PH = await src('chung/phien.js');
  console.log('coQuyen');
  kiem(PH.coQuyen('quan_tri', { quyen: ['quan_tri'] }) && !PH.coQuyen('toan_vien', { quyen: ['quan_tri'] }), 'đọc đúng danh sách quyền');
  kiem(!PH.coQuyen('quan_tri', { la_quan_tri: true, vai_tro: 'tchc', quyen: [] }), 'có danh sách quyền thì không đọc cột cũ (cột cũ chỉ còn là bản sao)');
  kiem(PH.coQuyen('quan_tri', { la_quan_tri: true }) && PH.coQuyen('toan_vien', { vai_tro: 'bgd' }) && PH.coQuyen('quan_ly_khoa', { vai_tro: 'truong_khoa' })
    && PH.coQuyen('lap_don_vat_tu', { duoc_nop_don: true }) && !PH.coQuyen('xep_lich_truc', { vai_tro: 'tchc' }), 'dữ liệu khởi động cũ còn trên máy (chưa có quyen): suy tạm từ cột cũ, không mất nút');
  kiem(!PH.coQuyen('quan_tri', null) && !PH.coQuyen('khong_co', { quyen: [] }), 'không có người hoặc mã lạ: không có quyền');
  kiem(PH.laLanhDao({ quyen: ['quan_ly_khoa'] }) && PH.laLanhDao({ quyen: ['toan_vien'] }) && !PH.laLanhDao({ quyen: ['quan_tri', 'xep_lich_truc'] }), 'lãnh đạo = điều hành toàn viện hoặc khoa/phòng; quản trị không tự là lãnh đạo');

  console.log('Các màn dùng coQuyen');
  const KN = await src('khung/nghiep_vu.js'), VN = await src('viec/nghiep_vu.js'), TN = await src('thong_bao/nghiep_vu.js'), VT = await src('vat_tu/nghiep_vu.js');
  kiem(['quan_tri', 'quan_ly_vat_tu', 'nhap_tai_chinh', 'lap_don_vat_tu'].every(q => KN.thayVatTu({ quyen: [q] })) && !KN.thayVatTu({ quyen: ['toan_vien', 'xem_tai_chinh'] }), 'menu Vật tư: quản trị, quản lý vật tư, nhập tài chính, lập đơn; BGĐ không thấy');
  kiem(VT.duocNopDon({ quyen: ['lap_don_vat_tu'] }) && !VT.duocNopDon({ quyen: ['quan_ly_khoa'] }), 'lập đơn vật tư theo quyền, không theo chức danh');
  const DSN = [{ id: 'a' }, { id: 'b' }];
  kiem(VN.nguoiNhanDuoc(DSN, { id: 'a', quyen: ['quan_ly_khoa'] }).length === 2 && VN.nguoiNhanDuoc(DSN, { id: 'a', quyen: ['quan_tri'] }).map(x => x.id).join() === 'a', 'giao việc cho người khác: chỉ lãnh đạo; còn lại tự giao');
  const v = { id: 'v', nguoi_giao: 'x', nguoi_nhan: 'y', trang_thai: 'dang_lam' };
  kiem(VN.quyen(v, { id: 'z', quyen: ['quan_tri'] }).xoa && !VN.quyen(v, { id: 'z', quyen: ['toan_vien'] }).xoa && VN.quyen(v, { id: 'z', quyen: ['toan_vien'] }).laGiao, 'việc: quản trị xoá được, điều hành toàn viện xem như người giao');
  const p = me => TN.quyenPhat(me);
  kiem(p({ quyen: ['toan_vien'] }).pv === 'toan_vien' && p({ quyen: ['quan_ly_khoa'], khoa_phong_id: 'k' }).pv === 'khoa' && p({ quyen: ['quan_ly_khoa'] }).pv === 'khong'
    && p({ quyen: ['phat_tb_toan_vien'] }).pv === 'toan_vien' && p({ quyen: [], khoa_phat: true }).pv === 'khong' && p({ quyen: ['phat_tb_dd_truong'] }).pv === 'dd_truong' && !p({ quyen: [] }).phat && p({ quyen: ['quan_ly_khoa'] }).tuPhat, 'phát thông báo: toàn viện, trong khoa, quyền riêng (không theo cờ khoa), điều dưỡng trưởng, tự phát');
  kiem(TN.xoaDuoc({ nguoi_phat: 'x' }, { id: 'z', quyen: ['quan_tri'] }) && !TN.xoaDuoc({ nguoi_phat: 'x' }, { id: 'z', quyen: ['toan_vien'] }), 'xoá tin người khác: chỉ quản trị');

  console.log('Không còn đọc cột quyền cũ');
  const tep = [];
  const duyet = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); e.isDirectory() ? duyet(f) : /\.js$/.test(f) && tep.push(f); });
  duyet(path.join(R, 'src'));
  const CU = /\b(vai_tro|la_quan_tri|duoc_xep_lich|duoc_nop_don)\b|\bnhap_tc\b/;
  const lo = tep.filter(f => !/chung[\\/]phien\.js$/.test(f)).filter(f => {
    let t = boChu(fs.readFileSync(f, 'utf8'));
    if (/ke_hoach[\\/]du_lieu\.js$/.test(f)) t = t.replace('r.data.nhap_tc', '');   // khoá trả về của hàm ke_hoach_mo (máy chủ tính theo quyền)
    return CU.test(t);
  }).map(f => path.relative(R, f));
  kiem(lo.length === 0, 'src/ không đọc vai trò, cờ quyền cũ ngoài phien.js (' + lo.join(', ') + ')');
  const gd = fs.readFileSync(path.join(R, 'src/tai_khoan/giao_dien.js'), 'utf8');
  kiem(/Chức danh/.test(gd) && /Quyền sử dụng/.test(gd) && /data-q=/.test(gd) && /Chức danh và quyền mặc định/.test(gd) && !/Vai trò/.test(gd), 'màn Người dùng: chọn chức danh, tick quyền, sửa quyền mặc định của chức danh; không còn ô Vai trò');
  kiem(/class="oq"><input type="checkbox" data-q/.test(gd), 'ô tick quyền dùng kiểu ô ≥44px sẵn có');
  const ct = fs.readFileSync(path.join(R, 'src/lich_ct/giao_dien.js'), 'utf8') + fs.readFileSync(path.join(R, 'src/lich_ct/nghiep_vu.js'), 'utf8');
  kiem(/lãnh đạo khoa\/phòng/.test(ct) && !/trưởng khoa và điều dưỡng trưởng/.test(ct), 'Lịch công tác: ghi người nhận là lãnh đạo khoa/phòng theo chức danh');
  ket('quyen_260');
})();

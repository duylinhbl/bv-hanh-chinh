// 2.9.0: giao việc theo khoa/phòng (không chọn người chủ trì) và soạn văn bản từ công việc cho lãnh đạo khoa/phòng.
// Kiểm lớp nghiệp vụ bằng node (máy chủ giả) và kiểm tĩnh tệp SQL, giao diện.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('viec/nghiep_vu.js');
  const kho = [];
  const may = tl => { const sb = sbGia(tl); sb.storage = { from: b => new Proxy({}, { get: (_, m) => (...a) => { kho.push([b, m, ...a]); return Promise.resolve(tl['kho:' + m] || { data: null, error: null }); } }) }; MC.datMayChu(sb); return sb; };
  MC.datHangDoi({ them: async () => {}, day: async () => {}, tatCa: async () => [] });
  const SEP = { id: 'sep', ho_ten: 'Giám đốc', quyen: ['toan_vien', 'soan_van_ban'] };
  const TK = { id: 'tk', ho_ten: 'Trưởng khoa Nội', khoa_phong_id: 'noi', quyen: ['quan_ly_khoa', 'soan_vb_viec'] };
  const NVIEN = { id: 'nv', ho_ten: 'Nhân viên', khoa_phong_id: 'noi', quyen: ['soan_van_ban'] };

  console.log('Việc giao cho khoa/phòng');
  const vk = { id: 'v1', nguoi_giao: 'sep', nguoi_nhan: null, khoa_nhan: 'noi', khoa_nhan_ten: 'Khoa Nội', trang_thai: 'moi', han: null };
  kiem(NV.laViecKhoa(vk) && !NV.laViecKhoa({ nguoi_nhan: 'a', khoa_nhan: null }), 'nhận ra việc giao cho khoa/phòng');
  kiem(NV.tenNoiNhan(vk, () => 'x') === 'Khoa Nội' && NV.nhanNoiNhan(vk) === 'Khoa/phòng nhận: ' && NV.tenNoiNhan({ nguoi_nhan: 'a' }, id => 'Tên ' + id) === 'Tên a' && NV.nhanNoiNhan({ nguoi_nhan: 'a' }) === 'Chủ trì: ', 'danh sách, chi tiết ghi tên khoa/phòng thay cho người chủ trì');
  let q = NV.quyen({ ...vk, la_nhan: true }, TK, []);
  kiem(q.laNhan && q.nhanViec && q.capNhat && q.soanVB && !q.xoa && !q.xacNhan, 'lãnh đạo khoa nhận việc: mở là nhận, cập nhật tiến độ, soạn văn bản');
  kiem(q.opts.map(o => o[0]).join() === 'dang_lam,cho_xac_nhan', 'lãnh đạo khoa báo hoàn thành được, không tự xác nhận');
  q = NV.quyen({ ...vk, la_nhan: false }, NVIEN, []);
  kiem(!q.laNhan && !q.capNhat && !q.soanVB, 'người trong khoa không phải lãnh đạo: không làm thay được');
  q = NV.quyen({ ...vk, la_nhan: true }, SEP, []);
  kiem(q.laNguoiGiao && !q.soanVB && !q.suaPH && q.xoa, 'người giao: không có nút soạn văn bản; việc khoa/phòng không thêm người phối hợp');
  kiem(!NV.quyen({ ...vk, la_nhan: true, trang_thai: 'da_dong' }, TK, []).soanVB, 'việc đã đóng thì không soạn thêm văn bản');
  kiem(!NV.quyen({ id: 'v2', nguoi_giao: 'sep', nguoi_nhan: 'nv', trang_thai: 'moi' }, NVIEN, []).soanVB, 'nhân viên có quyền soạn văn bản riêng vẫn không có nút soạn trong việc');
  kiem(NV.quyen({ id: 'v3', nguoi_giao: 'sep', nguoi_nhan: 'tk', trang_thai: 'dang_lam' }, TK, []).soanVB, 'việc giao đích danh cho trưởng khoa: vẫn soạn được văn bản');

  console.log('Form giao việc');
  const KS = [{ id: 'noi', ten: 'Khoa Nội' }, { id: 'ngoai', ten: 'Khoa Ngoại' }, { id: 'kt', ten: 'Phòng Kế toán' }];
  const LD = [{ khoa_id: 'noi', id: 'tk', ho_ten: 'An' }, { khoa_id: 'noi', id: 'dd', ho_ten: 'Bình' }, { khoa_id: 'ngoai', id: 'tn', ho_ten: 'Cường' }];
  kiem(NV.tomTatNhanKhoa(LD, KS, []) === 'Chưa chọn khoa/phòng', 'chưa tick khoa/phòng');
  kiem(NV.tomTatNhanKhoa(LD, KS, ['noi', 'ngoai']) === 'Nhận việc: An, Bình, Cường.', 'tóm tắt người nhận theo chức danh');
  kiem(NV.tomTatNhanKhoa(LD, KS, ['noi', 'kt']) === 'Nhận việc: An, Bình. Chưa có lãnh đạo nhận việc: Phòng Kế toán.', 'nêu khoa/phòng chưa có lãnh đạo nhận việc');
  const kh = []; NV.datKhoa(kh, 'noi', true); NV.datKhoa(kh, 'noi', true); NV.datKhoa(kh, 'kt', true); NV.datKhoa(kh, 'noi', false);
  kiem(kh.join() === 'kt', 'tick, bỏ tick khoa/phòng không lặp');
  const F = { tt: 'Rà soát hồ sơ bệnh án', ms: null, nn: 'sep', han: '2026-12-20T17:00', ut: 1, lcv: '', ph: ['x'] };
  kiem(NV.kiemForm({ ...F, kh: [] }) === 'Chọn khoa/phòng nhận việc' && !NV.kiemForm({ ...F, nn: '', kh: ['noi'] }), 'giao theo khoa/phòng: bắt tick ít nhất một nơi, không đòi người chủ trì');
  kiem(NV.kiemForm({ ...F, nn: '' }) === 'Chọn người chủ trì', 'giao cho một người vẫn bắt chọn người chủ trì');
  PH.datToi(SEP);
  let sb = may({ 'rpc:viec_form': { data: { nguoi: [{ id: 'sep', ho_ten: 'Giám đốc' }], loai: [], khoa: KS, lanh_dao: LD }, error: null } });
  let f0 = await NV.moForm(Date.now() + 864e5);
  kiem(f0.giaoKhoa && f0.khoa.length === 3 && f0.lanhDao.length === 3, 'người điều hành toàn viện: form mở sẵn kiểu giao theo khoa/phòng');
  PH.datToi(TK);
  f0 = await NV.moForm(Date.now() + 2 * 864e5);
  kiem(!f0.giaoKhoa, 'trưởng khoa giao việc: vẫn chọn người như cũ');
  PH.datToi(SEP);

  console.log('Gửi giao việc theo khoa/phòng');
  let n = 0; const uid = () => 'u' + (++n);
  sb = may({ 'rpc:giao_viec': p => ({ data: { id: p.p_id, ids: [p.p_id, 'u9'], so_nguoi: 3, so_may: 2, khoa_trong: [] }, error: null }) });
  let bao = await NV.giao({ ...F, kh: ['noi', 'ngoai'] }, null, [], uid, null, x => x);
  const p = sb.goi[0].p;
  kiem(sb.goi.length === 1 && p.p_nguoi_nhan === null && p.p_phoi_hop.length === 0 && p.p_khoa.join() === 'noi,ngoai', '1 lượt giao_viec: không chủ trì, không phối hợp, kèm danh sách khoa/phòng');
  kiem(bao === 'Đã giao việc cho 2 khoa/phòng.', 'báo số khoa/phòng đã giao');
  sb = may({ 'rpc:giao_viec': p => ({ data: { id: p.p_id, ids: [p.p_id], so_nguoi: 0, so_may: 0, khoa_trong: ['Phòng Kế toán'] }, error: null }) });
  bao = await NV.giao({ ...F, kh: ['kt'] }, null, [], uid, null, x => x);
  kiem(/Chưa có lãnh đạo nhận việc ở: Phòng Kế toán\./.test(bao) && !/chưa bật nhận thông báo/.test(bao), 'khoa/phòng không có lãnh đạo nhận việc thì báo rõ');
  sb = may({ 'rpc:giao_viec': p => ({ data: { id: p.p_id, ids: [p.p_id, 'w2'], so_nguoi: 2, so_may: 0, khoa_trong: [] }, error: null }), 'kho:upload': { data: null, error: { message: 'hỏng' } }, 'from:viec': { data: null, error: null } });
  bao = await NV.giao({ ...F, kh: ['noi', 'ngoai'] }, { name: 'KH.docx' }, [], uid, 'm', () => 'docx');
  const go = sb.goi.find(x => x.ten === 'viec' && JSON.stringify(x.chuoi).includes('"in"'));
  kiem(/chưa bật nhận thông báo/.test(bao) && /Tệp đính kèm chưa tải lên được/.test(bao) && go && JSON.stringify(go.chuoi).includes('w2'), 'tải tệp hỏng: gỡ tệp khỏi mọi việc vừa giao; nhắc chưa bật thông báo');

  console.log('Máy chủ 2.9.0');
  const s = doc('supabase/sql/2.9.0_giao_viec_theo_khoa.sql');
  kiem(/md5\(/.test(s) && /sao_luu_ham_290/.test(s), 'kiểm định nghĩa cũ trước khi thay, lưu bản cũ để hoàn tác');
  kiem(/check \(num_nonnulls\(nguoi_nhan, khoa_nhan\) = 1\)/.test(s), 'mỗi việc có đúng một nơi nhận: một người hoặc một khoa/phòng');
  kiem(/HOÀN TÁC/.test(s) && /-- drop function public\.giao_viec/.test(s) && /-- alter table public\.viec drop column khoa_nhan/.test(s), 'có khối hoàn tác về 2.7.5');
  kiem(/insert into public\.dm_quyen[\s\S]{0,200}'soan_vb_viec'/.test(s) && ['truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong', 'dieu_duong_truong_khoa', 'dieu_duong_truong_bv'].every(c => s.includes(`'${c}'`)), 'quyền soạn văn bản từ việc gán theo chức danh (trưởng, phụ trách, điều dưỡng trưởng)');
  kiem(/la_toan_vien\(\)/.test(s) && /khoa_trong/.test(s), 'chỉ người điều hành toàn viện giao theo khoa/phòng; trả khoa/phòng chưa có lãnh đạo');
  kiem(/create policy van_ban_nhap_them[\s\S]{0,200}duoc_soan_nhap\(viec_id\)/.test(s) && /create policy van_ban_nhap_sua[\s\S]{0,300}duoc_soan_nhap\(viec_id\)/.test(s), 'văn bản gắn việc: chỉ người nhận việc có quyền mới tạo, không gắn sang việc khác');
  kiem(/A24/.test(s) && /A25/.test(s) && /A26/.test(s) && /kiem_thu\(\) where t_ten ~/.test(s), 'kiểm thử máy chủ A24 đến A26 chạy ngay khi cài');
  kiem(/revoke all on function public\.giao_viec\(uuid,[^;]*\) from public, anon/.test(s) && /revoke all on function public\.nguoi_nhan_viec/.test(s), 'hàm mới không mở cho khách chưa đăng nhập');

  console.log('Giao diện');
  const g = doc('src/viec/giao_dien.js'), vg = doc('src/van_ban/giao_dien.js'), vd = doc('src/van_ban/du_lieu.js');
  kiem(/id="kall"[^>]*> Tất cả khoa\/phòng/.test(g) && /data-k="\$\{k\.id\}"/.test(g) && /class="ds-tick"/.test(g), 'ô tick khoa/phòng giống Thành phần tham dự ở Lịch công tác');
  kiem(/\$\('#nnbox'\)\.hidden = cheDo === 'khoa'/.test(g) && /\$\('#phbox'\)\.hidden = cheDo === 'khoa'/.test(g), 'giao theo khoa/phòng: ẩn ô người chủ trì và người phối hợp');
  kiem(/q\.soanVB \? '<button class="sec full" id="soanvb"/.test(g) && /soanChoViec\(\{ id: v\.id, tieu_de: v\.tieu_de \}/.test(g), 'chi tiết việc có nút Soạn văn bản cho người có quyền');
  kiem(/viec_id: o\.viecId \|\| null/.test(vd) && /\.or\(`nguoi_id\.eq\.\$\{toiId\},viec_id\.is\.null`\)/.test(vd), 'văn bản lưu kèm việc; màn Soạn văn bản riêng không hiện văn bản người khác soạn từ việc');
  kiem(/veViec: nhap \? nhap\.ve_viec : \(viec \? viec\.tieu_de/.test(vg), 'soạn từ việc: mục Về việc điền sẵn tên công việc');
  ket('v290');
})().catch(e => { console.error(e); process.exit(1); });

// v221: kiểm lớp nghiệp vụ + dữ liệu của KHUNG app (app.js) bằng node: mở app 1 lượt, lùi về cách cũ,
// đăng nhập, đổi mật khẩu, hàng đợi gửi cập nhật (thử 3 lần rồi cất riêng), xoá mục, lọc nhật ký lỗi, lỗi AI.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  try { Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true, writable: true }); } catch (_) {}
  const _w = console.warn; console.warn = () => {};
  const MC = await src('chung/may_chu.js'), NV = await src('khung/nghiep_vu.js'), PH = await src('chung/phien.js');
  const may = (tl, them = {}) => { const sb = sbGia(tl); Object.assign(sb, them); MC.datMayChu(sb); return sb; };
  PH.datToi({ id: 'u1' });

  console.log('Mở app');
  let sb = may({ 'rpc:khoi_dong': { data: { me: { id: 'u1' }, viec: [], ph: [], dem: 2 }, error: null } });
  let r = await NV.taiKhoiDong('a1');
  kiem(sb.goi.length === 1 && r.k.dem === 2 && !r.loiMang, 'mở app 1 lượt khoi_dong (hồ sơ + việc + số tin)');
  sb = may({ 'rpc:khoi_dong': { data: null, error: { message: 'x' } }, 'from:nguoi_dung': { data: { id: 'u1' }, error: null } });
  r = await NV.taiKhoiDong('a1');
  const ch = sb.goi[1].chuoi;
  kiem(sb.goi.map(g => g.ten).join() === 'khoi_dong,nguoi_dung' && r.k.me.id === 'u1' && ch.some(c => c[0] === 'eq' && c[1] === 'auth_id' && c[2] === 'a1') && /khoa_phong\(duoc_phat_thong_bao\)/.test(ch[0][1]), 'khoi_dong lỗi thì hỏi hồ sơ kiểu cũ (kèm cờ phát tin của khoa)');
  sb = may({ 'rpc:khoi_dong': { data: null, error: { message: 'x' } }, 'from:nguoi_dung': { data: null, error: { message: 'Failed to fetch' } } });
  r = await NV.taiKhoiDong('a1');
  kiem(r.loiMang && r.k === null, 'mất mạng khi hỏi hồ sơ: báo loiMang (giao diện giữ bản lưu, không đá ra)');
  sb = may({ 'from:thong_bao_nguoi_nhan': { data: null, count: 4, error: null } });
  kiem(await NV.demChuaDoc() === 4 && sb.goi[0].chuoi.some(c => c[0] === 'eq' && c[2] === 'u1'), 'đếm tin chưa đọc của đúng người đang đăng nhập');

  console.log('Đăng nhập, mật khẩu');
  kiem(NV.emailTu('0909 000-111') === '0909000111@bv.local', 'số điện thoại → tài khoản (bỏ ký tự thừa)');
  let gui = null;
  may({}, { auth: { signInWithPassword: async o => { gui = o; return { error: o.password === 'dung' ? null : { message: 'Invalid' } }; } } });
  kiem(await NV.dangNhap('0909000111', 'sai') === 'Sai số điện thoại hoặc mật khẩu' && gui.email === '0909000111@bv.local', 'sai mật khẩu báo tiếng Việt');
  kiem(await NV.dangNhap('0909000111', 'dung') === '', 'đúng thì vào');
  kiem(NV.kiemMatKhau('1234567', '1234567') === 'Ít nhất 8 ký tự' && NV.kiemMatKhau('12345678', '12345679') === 'Hai mật khẩu chưa khớp' && NV.kiemMatKhau('12345678', '12345678') === '', 'luật mật khẩu mới: ≥ 8 ký tự, nhập lại khớp');
  let buoc = [];
  sb = may({ 'rpc:doi_mat_khau_xong': () => { buoc.push('rpc'); return { data: null, error: null }; } }, { auth: { updateUser: async () => { buoc.push('auth'); return { error: null }; } } });
  kiem(await NV.doiMatKhau('12345678') === '' && buoc.join() === 'auth,rpc', 'đổi mật khẩu rồi mới bỏ cờ "phải đổi" trên máy chủ');
  buoc = [];
  may({ 'rpc:doi_mat_khau_xong': () => { buoc.push('rpc'); return { data: null, error: null }; } }, { auth: { updateUser: async () => ({ error: { message: 'Password should be different' } }) } });
  kiem(await NV.doiMatKhau('12345678') === 'Password should be different' && buoc.length === 0, 'đổi mật khẩu lỗi thì không bỏ cờ');

  console.log('Hàng đợi gửi cập nhật');
  const up = [];
  sb = may({ 'from:cap_nhat_hien_trang': { data: null, error: null }, 'from:viec': { data: null, error: null } }, { storage: { from: kho => ({ upload: async (d, f, o) => { up.push([kho, d, o.contentType]); return { error: null }; } }) } });
  await NV.qAdd({ ma_khach: 'm1', viec_id: 7, ghi_chu: 'xong', trang_thai: 'da_dong', anh: 'A', tep: 'T', tep_ten: 'bao cao.PDF', buoc: 2, gio_bam: 't' });
  let loi = await NV.day();
  const ins = sb.goi.find(g => g.ten === 'cap_nhat_hien_trang').chuoi[0][1], upd = sb.goi.find(g => g.ten === 'viec').chuoi[0][1];
  kiem(loi === '' && (await NV.qAll()).length === 0, 'gửi xong thì bỏ khỏi hàng đợi');
  kiem(up.map(u => u[1] + ' ' + u[2]).join('|') === '7/m1.jpg image/jpeg|7/m1-f.pdf application/pdf' && ins.anh_path === '7/m1.jpg' && ins.nguoi_id === 'u1' && ins.buoc === 2, 'ảnh + tệp lên kho trước, dòng cập nhật ghi đúng đường dẫn và người gửi');
  kiem(upd.trang_thai === 'da_dong' && !!upd.dong_luc, 'báo hoàn thành thì đóng việc kèm giờ đóng');
  may({ 'from:cap_nhat_hien_trang': { data: null, error: { code: '23505', message: 'duplicate' } } });
  await NV.qAdd({ ma_khach: 'm2', viec_id: 7, ghi_chu: 'a' });
  kiem(await NV.day() === '' && (await NV.qAll()).length === 0, 'trùng mã khách = đã gửi rồi, coi như xong');
  may({ 'from:cap_nhat_hien_trang': { data: null, error: { message: 'RLS chặn' } } });
  await NV.qAdd({ ma_khach: 'm3', viec_id: 7, ghi_chu: 'b' });
  await NV.day(); await NV.day();
  let h = await NV.tinhHang();
  kiem(h.cho.length === 1 && h.cho[0].so_loi === 2 && h.hong.length === 0, 'lỗi thì giữ lại, đếm số lần thử');
  loi = await NV.day(); h = await NV.tinhHang();
  kiem(loi === 'RLS chặn' && h.hong.length === 1 && h.cho.length === 0 && h.hong[0].loi === 'RLS chặn', 'hỏng 3 lần thì cất riêng (không chặn mục sau), giữ lý do');
  await NV.qDel(h.hong[0].ma_khach);
  globalThis.navigator.onLine = false;
  await NV.qAdd({ ma_khach: 'm4', viec_id: 7 });
  kiem(await NV.day() === null && (await NV.qAll()).length === 1, 'mất mạng thì không gửi, giữ nguyên hàng đợi');
  globalThis.navigator.onLine = true; await NV.qDel('m4');

  console.log('Xoá mục, tệp');
  const xoa = [];
  may({ 'from:viec': { data: [{ id: 5 }], error: null } }, { storage: { from: () => ({ list: async () => ({ data: [{ name: 'a.jpg' }] }), remove: async ds => { xoa.push(...ds); return {}; } }) } });
  kiem(await NV.xoaMuc('viec', 5) === '' && xoa.join() === '5/a.jpg', 'xoá việc thì dọn luôn tệp của việc');
  may({ 'from:thong_bao': { data: [], error: null } });
  kiem(await NV.xoaMuc('thong_bao', 9) === 'Không xóa được: chỉ người tạo được xóa', 'không phải của mình (RLS xoá 0 dòng) thì báo rõ');
  kiem(NV.kiemTep({ name: 'a.exe', size: 1 }) && NV.kiemTep({ name: 'a.pdf', size: 26 * 1024 * 1024 }) === 'File quá 25 MB' && NV.kiemTep({ name: 'a.xlsx', size: 9 }) === null, 'luật tệp: chỉ Word/Excel/PDF, tối đa 25 MB');

  console.log('Nhật ký lỗi');
  sb = may({ 'rpc:ghi_loi': { data: null, error: null } });
  NV.ghiLoi({ m: 'js: x', ct: 'zaloJSV2 abc' }); NV.ghiLoi({ m: 'js: Script error.', ct: ':0' });
  kiem(sb.goi.length === 0, 'bỏ lỗi do Zalo tự chèn và "Script error." rỗng');
  NV.ghiLoi({ m: 'promise: hỏng', ct: 'at f (https://x/app.min.js:1:200)', ver: '221', man: 'toi' }); NV.ghiLoi({ m: 'promise: hỏng', ct: 'at f (https://x/app.min.js:1:200)' });
  kiem(sb.goi.length === 1 && sb.goi[0].p.p_chu_ky === 'hỏng @app.min.js:1:200' && sb.goi[0].p.p_ver === '221', 'ghi 1 lần mỗi lỗi, chữ ký có tệp:dòng:cột');

  console.log('Trợ lý AI, soạn văn bản');
  const loiHam = (st, j) => ({ functions: { invoke: async () => ({ data: null, error: { message: 'non-2xx', context: { status: st, json: async () => { if (!j) throw 0; return j; } } } }) } });
  may({}, loiHam(546));
  kiem(/Quá thời gian soạn thảo/.test((await NV.goiVB({})).loi), 'soạn văn bản quá giờ: báo bấm lại');
  may({}, loiHam(400, { loi: 'Thiếu mẫu' }));
  kiem((await NV.goiVB({})).loi === 'Thiếu mẫu' && (await NV.goiAI({})).loi === 'Thiếu mẫu', 'máy chủ có câu báo thì hiện đúng câu đó');
  may({}, loiHam(400, { loi: 'Dữ liệu sai' }));
  kiem(/Apps Script chưa có bản mới/.test((await NV.dcGoi({})).loi), 'đối chiếu: Apps Script cũ thì nói rõ cách sửa');
  may({}, { functions: { invoke: async () => ({ data: { tra_loi: 'ok' }, error: null }) } });
  kiem((await NV.goiAI({})).tra_loi === 'ok', 'AI trả lời bình thường');
  console.warn = _w;
  ket('khung_nghiep_vu');
})();

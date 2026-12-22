// 2.14.0: đơn nghỉ cho mọi nhân viên (sườn cho bảng công); có ca trực thì xếp người thay.
// Chỉ thấy người khoa/phòng mình; người thay đúng nghề của vị trí.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = f => import(path.join(root, 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
  const NV = await src('lich_truc/nghiep_vu.js');
  PH.datToi({ id: 'thao', ho_ten: 'Lê Thanh Thảo', khoa_phong_id: 'tchc', quyen: ['quan_tri'] });

  const nguoi = [
    { id: 'thao', ho_ten: 'Lê Thanh Thảo', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'hanh_chinh' },
    { id: 'thuc', ho_ten: 'Võ Thành Thực', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
    { id: 'nam', ho_ten: 'Trần Nhật Nam', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
    { id: 'loc', ho_ten: 'Nguyễn Văn Lộc', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
    { id: 'kn', ho_ten: 'Nguyễn Thị Kim Ngọc', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'hanh_chinh' },
    { id: 'cu', ho_ten: 'Đỗ Văn Cũ', khoa: 'PHÒNG TCHC' },                       // chưa có nghề
    { id: 'nghi', ho_ten: 'Đỗ Nghỉ', khoa: 'PHÒNG TCHC', khong_truc: true, nghe_nghiep_ma: 'lai_xe' },
    { id: 'bs', ho_ten: 'Phạm Bình', chuc_vu: 'Bác sĩ', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'bac_si' },
    { id: 'dd', ho_ten: 'Lý Điều', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'dieu_duong' },
    { id: 'tx2', ho_ten: 'Tài Xế Khoa Khác', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'lai_xe' }];
  const vi_tri = [{ id: 2, ma: 'truc_vien', ten: 'TRỰC VIỆN', nhom: 'truc', so_nguoi: 2, goi_y_khoa: ['KHOA NỘI'], nghe_nghiep: ['bac_si'] },
    { id: 6, ma: 'noi', ten: 'Nội', nhom: 'truc', so_nguoi: 1, goi_y_khoa: ['KHOA NỘI'], nghe_nghiep: ['dieu_duong', 'y_si'] },
    { id: 11, ma: 'tai_xe', ten: 'Tài xế', nhom: 'truc', so_nguoi: 2, goi_y_khoa: ['PHÒNG TCHC'], nhan_o: ['Trực chính', 'Trực phụ'], nghe_nghiep: ['lai_xe'] },
    { id: 21, ma: 'giat_do', ten: 'Giặt đồ', nhom: 'cbvc', so_nguoi: 1, goi_y_khoa: [] }];
  const C = NV.dungDanhBa({ nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [] });
  NV.datDanhBa(C);
  const vtTX = NV.viTri(11);

  console.log('Ai được chọn');
  kiem(NV.nguoiNghiDuoc('thao').map(p => p.id).join() === 'thao,thuc,nam,loc,kn,cu,nghi', 'người nghỉ: cả phòng TCHC (kể cả người không trực), không có người khoa khác');
  kiem(NV.nguoiNghiDuoc('bs').every(p => p.khoa === 'KHOA NỘI'), 'người khoa Nội lập: chỉ thấy khoa Nội');
  kiem(NV.nguoiThayDuoc(vtTX, null, 'thuc', 'thao').map(p => p.id).join() === 'nam,loc', 'Tài xế: chỉ người nghề lái xe cùng phòng, bỏ người nghỉ, người không trực, khoa khác');
  kiem(NV.nguoiThayDuoc(vtTX, 'cu', 'thuc', 'thao').map(p => p.id).join() === 'cu,nam,loc', 'người đang có tên ở ô vẫn hiện dù chưa có nghề');
  kiem(NV.nguoiThayDuoc(NV.viTri(2), null, 'x', 'bs').map(p => p.id).join() === 'bs' && NV.nguoiThayDuoc(NV.viTri(6), null, 'x', 'bs').map(p => p.id).join() === 'dd', 'Trực viện: bác sĩ; Nội: điều dưỡng (khoa người lập)');
  kiem(NV.nguoiThayDuoc(NV.viTri(21), null, 'thuc', 'thao').map(p => p.id).join() === 'thao,nam,loc,kn,cu', 'vị trí không ghi nghề: cả khoa người lập, trừ người không trực');

  console.log('Ca phải xếp lại');
  const HOM = '2026-12-21';
  const mAll = { '2026-12-23|11|0': 'thuc', '2026-12-23|11|1': 'nam', '2026-12-24|11|0': 'nam', '2026-12-24|11|1': 'loc',
    '2026-12-25|11|0': 'loc', '2026-12-25|11|1': 'thuc', '2026-12-26|11|0': 'thuc', '2026-12-23|2|0': 'bs', '2026-12-20|11|0': 'thuc' };
  const KY = [{ tu_ngay: '2026-12-23', den_ngay: '2027-01-05' }];
  const ca = NV.caCuaNguoiNghi(mAll, 'thuc', '2026-12-19', '2026-12-25', HOM, KY);
  kiem(JSON.stringify(ca) === JSON.stringify([[11, ['2026-12-23', '2026-12-24', '2026-12-25']]]), '2.14.1: đủ mọi ngày của đơn từ hôm nay, trong kỳ lịch (ngày đã qua, ngày sau đơn: không)');
  kiem(NV.caCuaNguoiNghi(mAll, 'kn', '2026-12-23', '2026-12-25', HOM).length === 0, 'người không có ca: không phải xếp gì');
  const b = NV.bangDon(mAll, ca, 'thuc');
  kiem(Object.keys(b.m).length === 6 && b.m['2026-12-23|11|0'] === null && b.m['2026-12-23|11|1'] === 'nam' && b.goc['2026-12-25|11|1'] === 'thuc', 'dựng đủ ô mọi ngày; ô người nghỉ để trống');

  console.log('Kiểm form');
  const f = { nguoiNghi: 'thuc', loai: 'phep_nam', tu: '2026-12-23', den: '2026-12-25', lyDo: '', goc: b.goc, m: { ...b.m } };
  Object.assign(f.m, { '2026-12-23|11|0': 'loc', '2026-12-25|11|1': 'nam' });
  kiem(NV.kiemDon(f, HOM) === null, 'lịch Thực nghỉ 23–25/12 (Lộc, Nam thay): hợp lệ, lý do không bắt buộc');
  kiem(/nghỉ, không xếp ca ngày 25\/12/.test(NV.kiemDon({ ...f, m: { ...f.m, '2026-12-25|11|1': 'thuc' } }, HOM)), 'người nghỉ còn trong ô: chặn');
  kiem(/hai ô/.test(NV.kiemDon({ ...f, m: { ...f.m, '2026-12-23|11|1': 'loc' } }, HOM)), 'một người hai ô cùng ngày: chặn');
  kiem(/loại nghỉ/.test(NV.kiemDon({ ...f, loai: '' }, HOM)) && /người nghỉ/.test(NV.kiemDon({ ...f, nguoiNghi: '' }, HOM)), 'thiếu loại nghỉ, người nghỉ: chặn');
  kiem(/31 ngày đã qua/.test(NV.kiemDon({ ...f, tu: '2026-11-19' }, HOM)) && NV.kiemDon({ ...f, tu: '2026-11-25', m: {} }, HOM) === null, 'ghi bù tối đa 31 ngày đã qua');
  kiem(/366 ngày/.test(NV.kiemDon({ ...f, den: '2027-12-31', m: {} }, HOM)) && /sau từ ngày/.test(NV.kiemDon({ ...f, den: '2026-12-22' }, HOM)), 'quá 366 ngày, đến ngày trước từ ngày: chặn');
  const caGui = NV.thanhCaDon(f.m);
  kiem(caGui.length === 6 && JSON.stringify(caGui[0]) === JSON.stringify({ vi_tri_id: 11, ngay: '2026-12-23', thu_tu: 0, nguoi_id: 'loc' }), 'ca gửi máy chủ: đủ mọi ô, có vị trí');
  kiem(JSON.stringify(NV.thanhCaDon({ '2026-12-23|6|0': null })) === JSON.stringify([{ vi_tri_id: 6, ngay: '2026-12-23', thu_tu: 0, nguoi_id: null }]), 'ô để trống gửi null');
  kiem(NV.canhBaoDon(mAll, f.m).length === 0, 'tài xế không vướng quy tắc trực bác sĩ');

  console.log('Nút theo bước, thẻ đơn');
  const x = { id: 'd1', nguoi_lap: 'thao', nguoi_nghi: 'thuc', loai_nghi_ma: 'phep_nam', tu_ngay: '2026-12-23', den_ngay: '2026-12-25', trang_thai: 'cho_truong',
    duyet_duoc: false, xac_nhan_duoc: false, ca: [{ vi_tri_id: 11, ca_moi: caGui.filter(r => r.nguoi_id) }] };
  kiem(NV.hanhDongDon(x, 'thao').map(a => a[0]).join() === 'h', 'người lập: chỉ Hủy');
  kiem(NV.hanhDongDon({ ...x, duyet_duoc: true }, 'linh').map(a => a[0]).join() === 'd1,d0', 'trưởng bộ phận: Duyệt, Không đồng ý');
  kiem(NV.hanhDongDon({ ...x, trang_thai: 'cho_khth', xac_nhan_duoc: true }, 'huy').map(a => a[1]).join() === 'Xác nhận đổi lịch,Không đồng ý', 'phòng KHTH: Xác nhận đổi lịch, Không đồng ý');
  kiem(NV.hanhDongDon({ ...x, trang_thai: 'da_duyet' }, 'thao').length === 0, 'đã duyệt: không còn nút');
  kiem(NV.dongCaDon(x).join(' | ') === 'Tài xế 23/12: Trực chính Lộc, Trực phụ Nam | Tài xế 24/12: Trực chính Nam, Trực phụ Lộc | Tài xế 25/12: Trực chính Lộc, Trực phụ Nam', 'thẻ đơn ghi ca từng ngày, có tên ô');

  console.log('Gọi máy chủ');
  let sb = sbGia({ 'rpc:tao_don_nghi': { data: 'd1', error: null }, 'rpc:duyet_don_nghi': { data: null, error: null },
    'rpc:khth_xac_nhan_don_nghi': { data: null, error: null }, 'rpc:huy_don_nghi': { data: null, error: null },
    'from:lich_truc': { data: [{ ngay: '2099-01-02', vi_tri_id: 11, thu_tu: 0, nguoi_id: 'thuc' }], error: null } });
  MC.datMayChu(sb);
  const xa = { ...f, tu: '2099-01-02', den: '2099-01-02', lyDo: ' Về quê ', m: { '2099-01-02|11|0': 'loc', '2099-01-02|11|1': 'nam' } };
  await NV.guiDon(xa);
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'tao_don_nghi'
    && JSON.stringify(sb.goi[0].p) === JSON.stringify({ p_nguoi_nghi: 'thuc', p_loai: 'phep_nam', p_tu: '2099-01-02', p_den: '2099-01-02', p_ly_do: 'Về quê',
      p_ca: [{ vi_tri_id: 11, ngay: '2099-01-02', thu_tu: 0, nguoi_id: 'loc' }, { vi_tri_id: 11, ngay: '2099-01-02', thu_tu: 1, nguoi_id: 'nam' }] }), 'lập: 1 lượt, đủ tham số');
  await NV.guiDon({ ...xa, nguoiNghi: 'kn', lyDo: '', m: {} });
  kiem(sb.goi[1].p.p_ly_do === null && sb.goi[1].p.p_ca.length === 0, 'đơn không có ca: gửi danh sách ca rỗng, lý do trống gửi null');
  let loi = ''; try { await NV.guiDon({ ...xa, m: { '2099-01-02|11|0': 'thuc' } }); } catch (e) { loi = e.message; }
  kiem(/nghỉ, không xếp ca/.test(loi) && sb.goi.length === 2, 'form sai thì không gọi máy chủ');
  await NV.xuLyDon('d1', 'd1'); await NV.xuLyDon('x0', 'd1', 'Lịch đã đổi'); await NV.xuLyDon('h', 'd1');
  const g = sb.goi.slice(2).map(c => c.ten + ':' + JSON.stringify(c.p)).join(' ');
  kiem(g === 'duyet_don_nghi:{"p_id":"d1","p_dong_y":true} khth_xac_nhan_don_nghi:{"p_id":"d1","p_dong_y":false,"p_y_kien":"Lịch đã đổi"} huy_don_nghi:{"p_id":"d1"}', 'duyệt, KHTH không đồng ý kèm lý do, hủy: đúng hàm');
  const bang = await NV.moCaDon('2099-01-02', '2099-01-02');
  kiem(bang['2099-01-02|11|0'] === 'thuc' && sb.goi.length === 6, 'tải lịch các ngày nghỉ (1 lượt)');
  const rong = await NV.moCaDon('2020-01-01', '2020-01-02');
  kiem(JSON.stringify(rong) === '{}' && sb.goi.length === 6, 'đơn toàn ngày đã qua: không hỏi lịch');

  console.log('Mở màn');
  sb = sbGia({ 'rpc:lich_truc_mo': { data: { nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [], mine: [], ky: [], doi: [] }, error: null } });
  MC.datMayChu(sb);
  let s = await NV.moManHinh();
  kiem(s.lapNghi === false && !s.donNghi.length && !s.loaiNghi.length, 'máy chủ chưa có đơn nghỉ: không hiện nút, không lỗi');
  sb = sbGia({ 'rpc:lich_truc_mo': { data: { nguoi, vi_tri, cam: [], duoc_xep: true, nhom: [], mine: [], ky: [], doi: [],
    lap_nghi: true, loai_nghi: [{ ma: 'phep_nam', ten: 'Nghỉ phép năm' }, { ma: 'om', ten: 'Nghỉ ốm' }], don_nghi: [x] }, error: null } });
  MC.datMayChu(sb);
  s = await NV.moManHinh();
  kiem(s.lapNghi && s.loaiNghi.length === 2 && s.donNghi[0].id === 'd1' && sb.goi.length === 1, 'máy chủ mới: 1 lượt có quyền lập, loại nghỉ, các đơn');
  kiem(NV.moTaDon(x) === 'Võ Thành Thực · Nghỉ phép năm 23/12 – 25/12' && NV.tenLoai('om') === 'Nghỉ ốm', 'tiêu đề thẻ: người, loại nghỉ, ngày');

  console.log('Giao diện, SQL, phiên bản');
  const gd = doc('src/lich_truc/giao_dien.js'), sql = doc('supabase/sql/2.14.0_don_nghi.sql');
  kiem(/id="nghiphep"[^>]*>.*Nghỉ phép<\/button>/.test(gd) && /s\.lapNghi \?/.test(gd), 'nút Nghỉ phép trên màn Trực, chỉ hiện cho người lập được');
  kiem(/id="nplo"/.test(gd) && /id="npng"/.test(gd) && !/id="npvt"/.test(gd), 'form: người nghỉ, loại nghỉ; không chọn vị trí trước');
  kiem(/data-np=/.test(gd) && /ganDonNghi\(\)/.test(gd) && /nhanO\(vtId, i\)/.test(gd), 'thẻ đơn có nút theo bước; ô chọn người thay có nhãn');
  kiem(!/Không có vị trí|hướng dẫn|Lưu ý/.test(gd.split('// ---------- Đơn nghỉ (2.14.0)')[1].split('// ---------- Kỳ lịch')[0]), 'không có dòng hướng dẫn trên màn');
  kiem(/a1f17d93fe23b3750ca1fd80c1846e10/.test(sql) && /-- HOÀN TÁC/.test(sql) && /sao_luu_ham_2140/.test(sql), 'SQL đối chiếu md5, có sao lưu và HOÀN TÁC');
  kiem(/v_khoa is distinct from v_khoa_toi/.test(sql) && /Chỉ lập đơn nghỉ cho người trong khoa\/phòng mình/.test(sql), 'máy chủ chặn lập đơn cho người khoa khác (cả quản trị)');
  kiem(/revoke all on public\.don_nghi, public\.don_nghi_ca from public, anon, authenticated/.test(sql) && /grant select on public\.don_nghi, public\.don_nghi_ca to authenticated/.test(sql), 'đơn nghỉ chỉ đọc qua RLS, ghi qua hàm');
  kiem(/alter table public\.nghi_phep_truc rename to sao_luu_nghi_phep_truc_2140/.test(sql) && /insert into public\.don_nghi\(id,/.test(sql), 'đề nghị 2.13.0 chuyển sang đơn nghỉ, giữ id');
  { const [a, b] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.\d+'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && b >= 14), 'phiên bản từ 2.14'); }
  ket('v2140 đơn nghỉ');
})();

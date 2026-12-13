// v215: kiểm lớp nghiệp vụ + dữ liệu màn Việc bằng node — không trình duyệt, máy chủ giả, hàng đợi giả.
// Đếm đúng số lượt hỏi máy chủ của từng thao tác (mục tiêu gộp lượt) và luật nghiệp vụ.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('viec/nghiep_vu.js');
  const TOI = { id: 'toi', ho_ten: 'Bùi Lê Duy Linh', vai_tro: 'truong_khoa' };
  PH.datToi(TOI);
  const kho = [];   // lệnh gửi lên kho tệp
  const may = tl => { const sb = sbGia(tl); sb.storage = { from: b => new Proxy({}, { get: (_, m) => (...a) => { kho.push([b, m, ...a]); return Promise.resolve(tl['kho:' + m] || { data: null, error: null }); } }) }; MC.datMayChu(sb); return sb; };
  const HQ = [];   // hàng đợi giả: day() gửi được hết trừ khi đặt HQ.ket = true
  MC.datHangDoi({ them: async o => { HQ.push(o); }, day: async () => { if (!HQ.ket) HQ.length = 0; }, tatCa: async () => HQ.slice() });
  const NOW = Date.parse('2026-12-11T09:00:00+07:00'), iso = h => new Date(NOW + h * 3600e3).toISOString();

  console.log('Danh sách');
  const ds = [{ id: 'a', han: iso(-2), trang_thai: 'dang_lam' }, { id: 'b', han: iso(30), trang_thai: 'moi' }, { id: 'c', han: null, trang_thai: 'moi' },
    { id: 'd', han: iso(24 * 10), trang_thai: 'moi' }, { id: 'e', han: iso(1), trang_thai: 'da_dong' }];
  const mo = ds.filter(v => !['da_dong', 'huy'].includes(v.trang_thai));
  const g = NV.locGan(mo, 3, NOW);
  kiem(g.sap.map(v => v.id).join() === 'a,b,c' && g.xa === 1, 'gần hạn 3 ngày: xếp hạn gần trước, việc chưa có hạn vẫn hiện, phần xa đếm riêng');
  const d = NV.dem(mo, NOW);
  kiem(d.qua === 1 && d.mo === 4, 'đếm quá hạn / đang mở (việc đã đóng không tính)');
  kiem(!NV.qua(ds[4], NOW) && NV.qua(ds[0], NOW), 'việc đã đóng thì không bao giờ quá hạn');
  const nhieu = Array.from({ length: 9 }, (_, i) => ({ id: 'x' + i, han: iso(i), trang_thai: 'moi' }));
  kiem(NV.locGan(nhieu, 3, NOW).sap.length === NV.TOI_DA_THE && NV.locGan(nhieu, 3, NOW).xa === 3, 'cắt ở 6 thẻ, còn lại sang bảng năm');
  const ph = NV.chuanPH([{ id: 'p1', nguoi_nhan: 'khac', trang_thai: 'moi', han: iso(5) }, { id: 'p2', nguoi_nhan: 'khac', trang_thai: 'huy' }, { id: 'p3', nguoi_nhan: 'toi', trang_thai: 'moi' }, null], 'toi');
  kiem(ph.length === 1 && ph[0].ph === true, 'việc phối hợp: bỏ việc huỷ, bỏ việc mình chủ trì, gắn cờ phối hợp');
  kiem(NV.gopPH([{ id: 'p1', han: iso(1) }], ph).length === 1, 'gộp phối hợp không lặp việc đã có');
  kiem(NV.locTuGiao([{ id: 1, tu_giao: true, nguoi_giao: 'nv' }, { id: 2, tu_giao: true, nguoi_giao: 'toi' }, { id: 3 }], 'toi').map(v => v.id).join() === '2,3', 'màn Tôi giao không hiện việc nhân viên tự giao cho mình');
  const b = NV.bangNam([{ han: '2025-05-01T00:00:00Z', trang_thai: 'da_dong' }, { han: '2026-05-01T00:00:00Z', trang_thai: 'moi' }, { han: null, tao_luc: '2026-01-02T00:00:00Z', trang_thai: 'da_dong' }], null, 2026);
  kiem(b.nams.join() === '2026,2025' && b.ds.length === 2 && b.mo === 1, 'bảng năm: năm theo hạn (chưa có hạn thì ngày tạo), đếm việc còn mở');
  kiem(NV.bangNam([], null, 2026).nams.join() === '2026', 'năm nay luôn có trong ô chọn');
  kiem(NV.ngayHomNay(new Date(2026, 11, 14, 8)) === 'Thứ Hai, 14/12/2026' && NV.ngayHomNay(new Date(2026, 11, 13, 20)) === 'Chủ nhật, 13/12/2026', 'đầu màn Việc ghi thứ, ngày (không lời chào)');

  console.log('Quy trình theo bước');
  const vb = { id: 'vb', trang_thai: 'dang_lam', cac_buoc: [{ ten: 'Khảo sát', xong: true }, { ten: 'Lập dự toán', xong: false }, { ten: 'Trình ký', xong: false }] };
  let loi = ''; try { NV.ghiBuoc(vb, true, '  ', 'toi'); } catch (e) { loi = e.message; }
  kiem(/ghi lý do/.test(loi), 'bỏ qua bước mà không ghi lý do thì chặn');
  const r1 = NV.ghiBuoc(vb, false, ' xong dự toán ', 'toi', 'T');
  kiem(r1.i === 1 && r1.M[1].xong && r1.M[1].boi === 'toi' && r1.M[1].ghi === 'xong dự toán' && !r1.xongHet && r1.trangThai === null, 'xong bước giữa: ghi người, giờ, ghi chú; chưa báo hoàn thành');
  kiem(r1.ghiChu === 'Hoàn thành bước 2. Lập dự toán: xong dự toán' && vb.cac_buoc[1].xong === false, 'dòng nhật ký đúng mẫu; không sửa thẳng dữ liệu gốc');
  const r2 = NV.ghiBuoc({ ...vb, cac_buoc: r1.M }, true, 'GĐ đi vắng', 'toi');
  kiem(r2.xongHet && r2.trangThai === 'cho_xac_nhan' && r2.M[2].bo_qua === true && /^Bỏ qua bước 3/.test(r2.ghiChu), 'bước cuối (kể cả bỏ qua có lý do) → báo hoàn thành, chờ xác nhận');
  kiem(NV.buocTuLoai({ buoc: [{ ten: 'A', nut: 'ai' }] })[0].nut === 'ai' && NV.buocTuLoai({ buoc: [] }) === null && NV.buocTuLoai(null) === null, 'loại việc không có bước thì việc không chạy theo bước');

  console.log('Quyền trên một việc');
  const v0 = { id: 'v', nguoi_giao: 'sep', nguoi_nhan: 'toi', trang_thai: 'dang_lam' };
  let q = NV.quyen(v0, TOI, []);
  kiem(q.capNhat && q.opts.map(o => o[0]).join() === 'dang_lam,cho_xac_nhan' && q.doiHan && q.soanAI && !q.xoa && !q.xacNhan && !q.suaPH, 'người nhận (việc chưa có hạn): cập nhật, báo hoàn thành, đặt hạn; không xoá, không xác nhận');
  // v224 — chỗ hổng 1: người nhận KHÔNG dời hạn đã đặt (máy chủ cũng chặn)
  kiem(!NV.quyen({ ...v0, han: '2026-12-20T01:00:00Z' }, TOI, []).doiHan, 'người nhận: việc đã có hạn thì KHÔNG dời hạn');
  kiem(NV.quyen({ ...v0, nguoi_giao: 'toi', nguoi_nhan: 'nv', han: '2026-12-20T01:00:00Z' }, TOI, []).doiHan, 'người giao dời hạn được');
  kiem(NV.quyen({ ...v0, nguoi_giao: 'sep', nguoi_nhan: 'toi', trang_thai: 'moi' }, TOI, []).nhanViec, 'việc mới giao cho mình: mở ra là tự ghi đã nhận');
  kiem(!NV.quyen({ ...v0, nguoi_giao: 'sep', nguoi_nhan: 'toi', trang_thai: 'dang_lam' }, TOI, []).nhanViec, 'đã nhận rồi: không ghi lại');
  kiem(!NV.quyen({ ...v0, nguoi_giao: 'toi', nguoi_nhan: 'toi', trang_thai: 'moi' }, TOI, []).nhanViec, 'tự giao: không cần ghi nhận');
  kiem(!NV.quyen({ ...v0, nguoi_giao: 'toi', nguoi_nhan: 'nv', trang_thai: 'moi' }, TOI, []).nhanViec, 'người giao mở việc: không tính là đã nhận');
  q = NV.quyen({ ...v0, nguoi_giao: 'toi', nguoi_nhan: 'nv', trang_thai: 'cho_xac_nhan' }, TOI, []);
  kiem(q.xacNhan && q.xoa && q.suaPH && q.opts.map(o => o[0]).join() === 'da_dong', 'người giao: xác nhận đóng, xoá, sửa phối hợp');
  q = NV.quyen({ ...v0, nguoi_nhan: 'khac' }, TOI, ['toi']);
  kiem(q.laPH && q.capNhat && q.opts.length === 0 && !q.doiHan && !q.xoa, 'người phối hợp: gửi ghi chú/ảnh/file, không đổi trạng thái, không đổi hạn');
  q = NV.quyen({ ...v0, nguoi_nhan: 'khac', trang_thai: 'da_dong' }, TOI, ['toi']);
  kiem(!q.capNhat && !q.ghiThemBuoc, 'việc đã đóng: người phối hợp không gửi thêm');
  q = NV.quyen({ ...v0, nguoi_nhan: 'khac' }, { id: 'qt', la_quan_tri: true, vai_tro: 'nhan_vien' }, []);
  kiem(q.xoa && !q.capNhat, 'quản trị xoá được nhưng không cập nhật thay người khác');
  q = NV.quyen({ ...vb, nguoi_nhan: 'toi', nguoi_giao: 'sep' }, TOI, []);
  kiem(!q.capNhat && q.ghiThemBuoc && q.duocLam, 'việc theo bước: ghi bước thay cho ô cập nhật trạng thái');

  console.log('Form giao việc');
  kiem(NV.kiemForm({ tt: '', nn: 'x', han: 'h' }) === 'Nhập tên công việc' && NV.kiemForm({ tt: 'a', nn: '', han: 'h' }) === 'Chọn người chủ trì'
    && /Chọn hạn/.test(NV.kiemForm({ tt: 'a', nn: 'x', han: '' })) && /Tối đa 5/.test(NV.kiemForm({ tt: 'a', nn: 'x', han: 'h', ph: [1, 2, 3, 4, 5, 6] })) && NV.kiemForm({ tt: 'a', nn: 'x', han: 'h', ph: [] }) === null, 'kiểm form đủ 4 lỗi');
  kiem(NV.hanSau(0, new Date(2026, 11, 11, 9)) === '2026-12-11T17:00' && NV.hanSau(0, new Date(2026, 11, 11, 18)) === '2026-12-12T17:00' && NV.hanSau(1, new Date(2026, 11, 31, 9)) === '2027-01-01T17:00', 'hạn nhanh: 17h, quá 17h thì sang ngày sau, qua năm đúng');
  kiem(NV.oNgayGio(null, new Date(2026, 11, 11, 9, 5).getTime()) === '2026-12-12T09:05', 'đổi hạn việc chưa có hạn: gợi ý giờ này ngày mai');
  const nguoi = [{ id: 'toi', ho_ten: 'Bùi Lê Duy Linh', khoa_phong: { ten: 'PHÒNG TỔ CHỨC HÀNH CHÍNH' } }, { id: 'thao', ho_ten: 'Nguyễn Thị Thảo', khoa_phong: { ten: 'KHOA NỘI' } }, { id: 'duc', ho_ten: 'Lê Đức', khoa_phong: null }];
  kiem(NV.locNguoi(nguoi, 'thao').map(u => u.id).join() === 'thao' && NV.locNguoi(nguoi, 'noi').length === 1 && NV.locNguoi(nguoi, 'duc').length === 1, 'lọc người nhận không dấu, theo tên hoặc khoa');
  kiem(NV.khoaNgan(nguoi[0]) === 'TỔ CHỨC HÀNH CHÍNH' && NV.khoaNgan(nguoi[2]) === '', 'tên khoa gọn');
  kiem(NV.nguoiNhanDuoc(nguoi, { id: 'thao', vai_tro: 'nhan_vien' }).map(u => u.id).join() === 'thao', 'nhân viên chỉ tự giao cho mình');
  kiem(NV.ungVienPH(nguoi, TOI, 'thao', []).map(u => u.id).join() === 'duc', 'người phối hợp: không phải mình, không phải người chủ trì');
  // 2.1.1: chọn phối hợp theo khoa/phòng
  const ks = NV.dsKhoaPH(nguoi, ['toi']);
  kiem(ks.map(k => k.ten + ':' + k.so).join() === '(Chưa xếp khoa/phòng):1,KHOA NỘI:1', '2.1.1: danh sách khoa/phòng để chọn phối hợp, bỏ người đã loại, có số người, người chưa xếp khoa vẫn chọn được');
  kiem(NV.nguoiTrongKhoa(nguoi, 'KHOA NỘI', []).map(u => u.id).join() === 'thao' && NV.nguoiTrongKhoa(nguoi, 'KHOA NỘI', ['thao']).length === 0 && NV.nguoiTrongKhoa(nguoi, NV.KHONG_KHOA, []).map(u => u.id).join() === 'duc', '2.1.1: chọn khoa/phòng thì chỉ hiện người trong đó, trừ người đã có');
  kiem(!NV.duPH([1, 2, 3, 4]) && NV.duPH([1, 2, 3, 4, 5]), '2.1.1: 4 người phối hợp vẫn thêm được, 5 là đủ');

  console.log('Lượt hỏi máy chủ');
  let sb = may({ 'rpc:viec_ds': p => ({ data: { viec: p.p_pv === 'toi' ? [{ id: 'v1', nguoi_nhan: 'toi', trang_thai: 'moi', han: iso(2) }] : [{ id: 'g1', tu_giao: true, nguoi_giao: 'nv' }, { id: 'g2', nguoi_giao: 'toi' }], ph: p.p_pv === 'toi' ? [{ id: 'p1', nguoi_nhan: 'sep', trang_thai: 'moi', han: iso(1) }] : [] }, error: null }) });
  let s = await NV.moDanhSach('toi');
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'viec_ds' && s.ca.map(v => v.id).join() === 'p1,v1' && s.ca[0].ph, 'Việc của tôi: 1 lượt (trước 2), có cả việc phối hợp, xếp theo hạn');
  s = await NV.moDanhSach('giao');
  kiem(sb.goi.length === 2 && s.ca.map(v => v.id).join() === 'g2', 'Việc tôi giao: 1 lượt, bỏ việc nhân viên tự giao');
  s = await NV.moDanhSach('toi', { viec: [{ id: 'z', trang_thai: 'moi' }], ph: [] });
  kiem(sb.goi.length === 2 && s.ca.length === 1, 'có dữ liệu sẵn (bản lưu / khởi động) thì không hỏi mạng');
  const thieu = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.viec_ds' } };
  sb = may({ 'rpc:viec_ds': thieu, 'from:viec': { data: [{ id: 'v1', trang_thai: 'moi' }], error: null }, 'from:viec_phoi_hop': { data: [{ viec: { id: 'p9', nguoi_nhan: 'sep', trang_thai: 'moi' } }], error: null } });
  s = await NV.moDanhSach('toi');
  kiem(s.ca.length === 2 && sb.goi.filter(x => x.loai === 'from').length === 2, 'máy chủ chưa có hàm mới: lùi về cách hỏi cũ, vẫn đủ việc');
  sb = may({ 'rpc:viec_ds': { data: null, error: { code: '42501', message: 'permission denied' } } });
  loi = ''; try { await NV.moDanhSach('toi'); } catch (e) { loi = e.message; }
  kiem(loi === 'permission denied' && sb.goi.length === 1, 'lỗi thật (không phải thiếu hàm) thì báo, không lùi lặng lẽ');

  sb = may({ 'rpc:viec_mo': p => ({ data: p.p_id === 'v1' ? { viec: { id: 'v1', nguoi_giao: 'sep', nguoi_nhan: 'toi', trang_thai: 'moi' }, cn: [{ id: 1 }], ph: ['x'] } : { viec: null, cn: [], ph: [] }, error: null }) });
  const ct = await NV.moChiTiet('v1');
  kiem(sb.goi.length === 1 && ct.v.id === 'v1' && ct.cn.length === 1 && ct.PHs.join() === 'x' && ct.q.laNhan, 'chi tiết việc: 1 lượt (trước 3), kèm quyền');
  kiem(await NV.moChiTiet('mat') === null, 'việc đã xoá / không còn quyền xem → null (giao diện báo, không nổ)');

  sb = may({ 'rpc:viec_form': { data: { nguoi, loai: [{ id: 3, nhom: 'Sửa chữa', ten: 'Sửa điện', buoc: [{ ten: 'Khảo sát' }], can_cu: 'QĐ 1' }] }, error: null } });
  NV.quenForm();
  let f = await NV.moForm(NOW);
  kiem(sb.goi.length === 1 && f.nguoi.length === 3 && f.loai.length === 1, 'form giao việc: 1 lượt (trước 2)');
  f = await NV.moForm(NOW + 5 * 60e3);
  kiem(sb.goi.length === 1, 'mở lại form trong 10 phút: không hỏi lại');
  await NV.moForm(NOW + 11 * 60e3);
  kiem(sb.goi.length === 2, 'quá 10 phút thì hỏi lại (người mới, loại việc mới)');
  PH.datToi({ id: 'thao', vai_tro: 'nhan_vien' });
  kiem((await NV.moForm(NOW + 11 * 60e3)).nguoi.map(u => u.id).join() === 'thao', 'nhân viên: form chỉ có chính mình');
  PH.datToi(TOI);
  kiem(JSON.stringify(NV.nhomLoai([{ nhom: 'A', id: 1 }, { nhom: 'B', id: 2 }, { nhom: 'A', id: 3 }])) === '{"A":[{"nhom":"A","id":1},{"nhom":"A","id":3}],"B":[{"nhom":"B","id":2}]}', 'loại việc gom theo nhóm');

  console.log('Giao việc');
  let n = 0; const uid = () => 'u' + (++n);
  sb = may({ 'rpc:giao_viec': p => ({ data: { id: p.p_id, so_may: p.p_nguoi_nhan === 'thao' ? 0 : 2 }, error: null }) });
  const LV = [{ id: 3, nhom: 'Sửa chữa', ten: 'Sửa điện', buoc: [{ ten: 'Khảo sát', goi_y: 'Đi xem', nut: null }], can_cu: 'QĐ 1' }];
  const F = { tt: 'Sửa đèn hành lang', ms: null, nn: 'thao', han: '2026-12-12T17:00', ut: 2, lcv: '3', ph: ['duc'] };
  let bao = await NV.giao(F, null, LV, uid, null, x => x.split('.').pop());
  const p = sb.goi[0].p;
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'giao_viec' && kho.length === 0, 'giao việc + phối hợp: 1 lượt trong 1 giao dịch (trước 3 lượt nối đuôi, hỏng giữa chừng là mất phối hợp)');
  kiem(p.p_id === 'u1' && p.p_tieu_de === 'Sửa đèn hành lang' && p.p_uu_tien === 2 && p.p_loai_viec_id === 3 && p.p_thu_muc_dc === 'QĐ 1' && p.p_cac_buoc[0].ten === 'Khảo sát' && p.p_cac_buoc[0].xong === false && p.p_phoi_hop.join() === 'duc' && p.p_file_path === null && p.p_han === new Date('2026-12-12T17:00').toISOString(), 'gửi đủ tham số: loại việc → căn cứ + các bước, hạn ra giờ chuẩn');
  kiem(bao === 'Đã giao việc cho 2 người. Người chủ trì chưa bật nhận thông báo trên thiết bị.', 'báo số người và nhắc khi người nhận chưa bật thông báo');
  bao = await NV.giao({ ...F, nn: 'toi', ph: [], lcv: '' }, null, LV, uid, null, x => x);
  kiem(bao === 'Đã giao việc.' && sb.goi[1].p.p_cac_buoc === null && sb.goi[1].p.p_loai_viec_id === null, 'tự giao cho mình: không nhắc thông báo; chưa xếp loại thì không có bước');
  const tep = { name: 'Du toan.xlsx' };
  bao = await NV.giao({ ...F, nn: 'duc', ph: [] }, tep, LV, uid, 'mime-x', x => x.split('.').pop());
  const pt = sb.goi[2].p;
  kiem(/^u\d+\/giao-u\d+\.xlsx$/.test(pt.p_file_path) && pt.p_file_ten === 'Du toan.xlsx' && kho.length === 1 && kho[0][1] === 'upload' && kho[0][2] === pt.p_file_path && kho[0][4].contentType === 'mime-x' && bao === 'Đã giao việc.', 'có tệp: tải lên đúng thư mục việc sau khi tạo việc');
  sb = may({ 'rpc:giao_viec': p => ({ data: { id: p.p_id, so_may: 1 }, error: null }), 'kho:upload': { data: null, error: { message: 'quá tải' } }, 'from:viec': { data: null, error: null } });
  bao = await NV.giao({ ...F, nn: 'duc', ph: [] }, tep, LV, uid, 'x', x => 'xlsx');
  kiem(/Tệp đính kèm chưa tải lên được/.test(bao) && sb.goi.some(x => x.ten === 'viec' && JSON.stringify(x.chuoi).includes('"file_path":null')), 'tải tệp hỏng: việc vẫn giao, gỡ tệp khỏi việc và báo gửi lại');
  sb = may({});
  loi = ''; try { await NV.giao({ ...F, tt: '' }, null, LV, uid); } catch (e) { loi = e.message; }
  kiem(loi === 'Nhập tên công việc' && sb.goi.length === 0, 'form sai: chặn trước khi hỏi máy chủ');
  sb = may({ 'rpc:giao_viec': { data: null, error: { message: 'Tối đa 5 người phối hợp' } } });
  loi = ''; try { await NV.giao(F, null, LV, uid); } catch (e) { loi = e.message; }
  kiem(loi === 'Tối đa 5 người phối hợp', 'máy chủ từ chối thì báo đúng lý do');

  console.log('Cập nhật hiện trạng (qua hàng đợi)');
  let gps = 0; const tb = { uid, layViTri: async () => { gps++; return { vi_do: 10.9, kinh_do: 106.5 }; }, nen: async () => 'BLOB' };
  bao = await NV.capNhat('v1', { trangThai: 'dang_lam', ghiChu: 'đang làm', f: null }, tb);
  kiem(gps === 0 && bao === 'Đã gửi cập nhật', 'cập nhật thường: KHÔNG lấy GPS (anh Linh 11/12)');
  bao = await NV.capNhat('v1', { trangThai: 'cho_xac_nhan', ghiChu: null, f: { name: 'a.jpg', type: 'image/jpeg' } }, tb);
  kiem(gps === 1 && bao === 'Đã báo hoàn thành (có vị trí)', 'báo hoàn thành: lấy GPS một lần');
  HQ.ket = true;
  bao = await NV.capNhat('v1', { trangThai: null, ghiChu: 'x', f: { name: 'b.pdf', type: 'application/pdf' } }, tb);
  kiem(bao === 'Đã lưu, tự gửi khi có kết nối' && HQ[0].tep && HQ[0].tep_ten === 'b.pdf' && HQ[0].anh === null, 'mất mạng: giữ trong hàng đợi; tệp PDF đi đường tệp, không nén như ảnh');
  kiem(await NV.chotViec('v2', 'da_dong', 'ok', uid) === false, 'xác nhận đóng mà còn kẹt hàng đợi → báo chưa gửi được');
  HQ.ket = false; HQ.length = 0;
  kiem(await NV.chotViec('v2', 'da_dong', 'ok', uid) === true, 'gửi được → đóng việc');
  // v226: người nhận mở việc là tự ghi đã nhận; mở lại nhiều lần trong phiên không ghi trùng, không lấy GPS
  HQ.length = 0; gps = 0;
  const nh1 = await NV.nhanViec('v9', tb), nh2 = await NV.nhanViec('v9', tb);
  kiem(nh1 === 'Đã gửi cập nhật' && nh2 === null && gps === 0, 'mở việc mới: tự ghi đã nhận 1 lần, mở lại không ghi trùng, không lấy GPS');

  loi = ''; try { await NV.capNhat('v1', { trangThai: null, ghiChu: null, f: null }, tb); } catch (e) { loi = e.message; }
  kiem(loi === 'Chưa nhập nội dung cập nhật', 'không có gì để gửi thì chặn');

  console.log('Ghi bước, hạn, phối hợp, xoá');
  sb = may({ 'from:viec': { data: null, error: null } });
  gps = 0;
  bao = await NV.lamBuoc({ ...vb, cac_buoc: r1.M }, false, '', null, tb);
  kiem(bao === 'Đã hoàn thành các bước và báo hoàn thành' && gps === 1 && sb.goi.length === 1, 'xong bước cuối: lưu bước 1 lượt rồi báo hoàn thành có GPS');
  gps = 0; bao = await NV.lamBuoc(vb, false, '', null, tb);
  kiem(bao === 'Đã ghi bước 2' && gps === 0, 'bước giữa: không GPS');
  loi = ''; try { await NV.doiHan('v1', ''); } catch (e) { loi = e.message; }
  kiem(loi === 'Chọn hạn', 'đổi hạn trống thì chặn');
  loi = ''; try { await NV.themPH('v1', 'x', [1, 2, 3, 4, 5]); } catch (e) { loi = e.message; }
  kiem(/đã đủ 5 người phối hợp \(tối đa 5\)/.test(loi), 'đủ 5 người phối hợp thì không thêm, báo rõ lý do');
  loi = ''; try { await NV.themPH('v1', 'x', ['x']); } catch (e) { loi = e.message; }
  kiem(loi === 'Người này đã phối hợp', '2.1.1: thêm trùng người đã phối hợp thì chặn');
  // 2.1.1: danh sách người cho ô thêm phối hợp ở chi tiết lấy từ viec_form (lưu chung 10 phút với form giao việc), không lấy danh bạ trên máy
  NV.quenForm(); sb = may({ 'rpc:viec_form': { data: { nguoi: [{ id: 'a', ho_ten: 'A', khoa_phong: { ten: 'KHOA NỘI' } }], loai: [] }, error: null } });
  const c1 = await NV.moChonPH(1000), c2 = await NV.moChonPH(2000);
  kiem(c1.length === 1 && c2 === c1 && sb.goi.filter(x => x.ten === 'viec_form').length === 1, '2.1.1: mở ô thêm phối hợp hỏi máy chủ 1 lượt viec_form, mở lại trong 10 phút không hỏi lại');
  sb = may({ 'from:viec': { data: [], error: null } });
  loi = ''; try { await NV.xoa('v1'); } catch (e) { loi = e.message; }
  kiem(/chỉ người giao việc được xóa/.test(loi), 'xoá việc người khác tạo: máy chủ chặn, báo rõ');
  kho.length = 0;
  sb = may({ 'from:viec': { data: [{ id: 'v1' }], error: null }, 'kho:list': { data: [{ name: 'a.jpg' }], error: null } });
  await NV.xoa('v1');
  kiem(kho.some(k => k[1] === 'remove' && k[2][0] === 'v1/a.jpg'), 'xoá được thì dọn tệp của việc');
  kiem(NV.baoCaoWord({ file_path: 'v/x.docx', file_ten: 'x.docx' }, [{ file_path: 'v/y.docx', file_ten: 'Bao cao.docx' }]).file_path === 'v/y.docx' && NV.baoCaoWord({}, []) === null, 'đối chiếu: lấy báo cáo Word mới nhất');
  // 2.2.1: hạn ở chi tiết việc có năm và báo quá hạn / còn bao lâu
  { const han = new Date(2026, 11, 11, 10, 0).toISOString(), bay = new Date(2026, 11, 13, 9, 0).getTime();
    const h = NV.moTaHan({ han, trang_thai: 'dang_lam' }, bay);
    kiem(h.chu === '10:00 · 11/12/2026' && h.muc === 'qua' && h.con === 'Quá hạn 1 ngày', '2.2.1: hạn có đủ năm, quá hạn ghi rõ số ngày');
    const g = NV.moTaHan({ han, trang_thai: 'moi' }, new Date(2026, 11, 11, 7, 30).getTime());
    kiem(g.muc === 'gan' && g.con === 'Còn 2 giờ', '2.2.1: còn dưới 1 ngày thì báo gần hạn theo giờ');
    const x = NV.moTaHan({ han, trang_thai: 'moi' }, new Date(2026, 11, 1, 10, 0).getTime());
    kiem(x.muc === '' && x.con === 'Còn 10 ngày', '2.2.1: còn xa hạn thì không tô màu');
    kiem(NV.moTaHan({ han, trang_thai: 'da_dong' }, bay).con === '' && NV.moTaHan({ han: null }) === null, '2.2.1: việc đã đóng không báo quá hạn; không có hạn thì không vẽ'); }
  console.log('2.3.0: tìm, lọc việc và đề nghị gia hạn');
  { const T = { u1: 'Nguyễn Thị Thảo', u2: 'Trần Văn Quốc' }, ten = id => T[id] || '';
    const L = [{ id: 'a', tieu_de: 'Sửa máy lạnh phòng mổ', nguoi_nhan: 'u1', nguoi_giao: 'toi', trang_thai: 'dang_lam', han: iso(-5) },
      { id: 'b', tieu_de: 'Lập dự toán VPP', mo_ta: 'quý I', nguoi_nhan: 'u2', nguoi_giao: 'toi', trang_thai: 'cho_xac_nhan', han: iso(30) },
      { id: 'c', tieu_de: 'Báo cáo tháng', nguoi_nhan: 'u2', nguoi_giao: 'toi', trang_thai: 'da_dong', han: iso(-50) },
      { id: 'd', tieu_de: 'Kiểm kê', nguoi_nhan: 'u1', nguoi_giao: 'toi', trang_thai: 'moi', han: iso(48) }];
    const id = x => x.map(v => v.id).join();
    kiem(id(NV.locViec(L, { tu: 'may lanh' }, ten, NOW)) === 'a', 'tìm không dấu theo tên việc');
    kiem(id(NV.locViec(L, { tu: 'quoc' }, ten, NOW)) === 'b,c' && id(NV.locViec(L, { tu: 'quy i' }, ten, NOW)) === 'b', 'tìm theo tên người chủ trì và nội dung');
    kiem(id(NV.locViec(L, { tu: 'thao kiem' }, ten, NOW)) === 'd', 'nhiều từ: việc phải khớp đủ các từ');
    kiem(id(NV.locViec(L, { tt: 'qua_han' }, ten, NOW)) === 'a' && id(NV.locViec(L, { tt: 'chua_xong' }, ten, NOW)) === 'a,b,d'
      && id(NV.locViec(L, { tt: 'cho_xac_nhan' }, ten, NOW)) === 'b' && id(NV.locViec(L, { tt: 'da_dong' }, ten, NOW)) === 'c', 'lọc theo tình trạng: quá hạn, chưa hoàn thành, chờ xác nhận, đã hoàn thành');
    kiem(id(NV.locViec(L, {}, ten, NOW)) === 'a,b,c,d' && id(NV.locViec(L, { tu: '  ' }, ten, NOW)) === 'a,b,c,d', 'không nhập gì thì giữ nguyên danh sách');
    const G = NV.ganGiaHan(L, ['d']);
    kiem(G[3].ghCho === true && !G[0].ghCho && L[3].ghCho === undefined, 'gắn cờ đề nghị gia hạn, không sửa danh sách gốc');
    kiem(id(NV.locViec(G, { tt: 'gia_han' }, ten, NOW)) === 'd', 'lọc việc có đề nghị gia hạn chờ duyệt');
    kiem(NV.LOC_TT.length === 6 && NV.LOC_TT.every(([, t]) => !/[Tt]ôi|bạn/.test(t)), 'các mục lọc dùng văn phong hành chính');

    const v = { id: 'v', nguoi_giao: 'sep', nguoi_nhan: 'toi', trang_thai: 'dang_lam', han: iso(2) };
    const q1 = NV.quyen(v, TOI, [], []);
    kiem(q1.xinGiaHan && !q1.duyetGiaHan && !q1.rutGiaHan, 'chủ trì được đề nghị gia hạn');
    const gh = [{ id: 'g1', trang_thai: 'cho_duyet', nguoi_xin: 'toi' }];
    const q2 = NV.quyen(v, TOI, [], gh);
    kiem(!q2.xinGiaHan && q2.rutGiaHan && q2.ghCho.id === 'g1', 'đang có đề nghị chờ duyệt: không gửi thêm, được rút');
    const q3 = NV.quyen(v, { id: 'sep', vai_tro: 'tchc' }, [], gh);
    kiem(q3.duyetGiaHan && !q3.xinGiaHan && !q3.rutGiaHan, 'người giao được duyệt đề nghị');
    kiem(!NV.quyen({ ...v, han: null }, TOI).xinGiaHan && !NV.quyen({ ...v, trang_thai: 'cho_xac_nhan' }, TOI).xinGiaHan
      && !NV.quyen({ ...v, nguoi_giao: 'toi' }, TOI).xinGiaHan, 'không đề nghị khi chưa có hạn, đã báo hoàn thành hoặc tự giao');
    kiem(!NV.quyen({ ...v, trang_thai: 'da_dong' }, { id: 'sep' }, [], gh).duyetGiaHan, 'việc đã đóng thì không duyệt');

    kiem(NV.kiemGiaHan(v, '', 'x', NOW) === 'Chọn hạn đề nghị', 'chưa chọn hạn thì chặn');
    kiem(NV.kiemGiaHan(v, iso(1), 'x', NOW) === 'Hạn đề nghị phải sau hạn hiện tại' && NV.kiemGiaHan(v, iso(-1), 'x', NOW) === 'Hạn đề nghị phải sau hạn hiện tại', 'hạn đề nghị phải sau hạn cũ và sau hiện tại');
    kiem(NV.kiemGiaHan(v, iso(30), '  ', NOW) === 'Nhập lý do gia hạn' && NV.kiemGiaHan(v, iso(30), 'Chờ vật tư', NOW) === null, 'phải có lý do');

    sb = may({ 'rpc:viec_xin_gia_han': { data: 'g9', error: null }, 'rpc:viec_duyet_gia_han': { data: null, error: null }, 'rpc:viec_huy_gia_han': { data: null, error: null } });
    const han = new Date(Date.now() + 864e5 * 5).toISOString();
    await NV.xinGiaHan({ ...v, han: new Date(Date.now() + 864e5).toISOString() }, han, '  Chờ vật tư  ');
    const g0 = sb.goi.find(x => x.ten === 'viec_xin_gia_han');
    kiem(g0 && g0.p.p_viec_id === 'v' && g0.p.p_ly_do === 'Chờ vật tư' && g0.p.p_han_de_nghi === han, 'gửi đề nghị: 1 lượt viec_xin_gia_han, lý do đã cắt khoảng trắng');
    let e1 = ''; try { await NV.duyetGiaHan('g9', false, ' '); } catch (e) { e1 = e.message; }
    kiem(e1 === 'Nhập lý do không đồng ý' && !sb.goi.some(x => x.ten === 'viec_duyet_gia_han'), 'không đồng ý thì phải ghi lý do, chưa gọi máy chủ');
    await NV.duyetGiaHan('g9', true);
    const g1 = sb.goi.find(x => x.ten === 'viec_duyet_gia_han');
    kiem(g1 && g1.p.p_id === 'g9' && g1.p.p_dong_y === true && g1.p.p_y_kien === null, 'đồng ý gia hạn: 1 lượt viec_duyet_gia_han');
    await NV.huyGiaHan('g9');
    kiem(sb.goi.some(x => x.ten === 'viec_huy_gia_han' && x.p.p_id === 'g9'), 'rút đề nghị: 1 lượt viec_huy_gia_han');
    kiem(NV.TEN_GH.cho_duyet === 'Chờ duyệt' && NV.TEN_GH.tu_choi === 'Không đồng ý', 'tên tình trạng đề nghị'); }
  ket('viec_nghiep_vu');
})().catch(e => { console.error(e); process.exit(1); });

// v217: kiểm lớp nghiệp vụ + dữ liệu màn Vật tư bằng node — không trình duyệt, máy chủ giả.
// Đếm đúng số lượt hỏi máy chủ của từng thao tác và chạy thật các luật: ai nộp đơn, khi nào sửa,
// định mức, ghi số lượng gom lượt, duyệt / khoá kỳ, bảng giá, đọc số thành chữ.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
const ngu = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('vat_tu/nghiep_vu.js');
  const TOI = { id: 'toi', khoa_phong_id: 'k1', quyen: ['lap_don_vat_tu'] };
  PH.datToi(TOI);
  const may = tl => { const sb = sbGia(tl); MC.datMayChu(sb); return sb; };
  const THIEU = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.x' } };
  const OK = { data: null, error: null };
  const sai = async f => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  const lenh = (g, m) => (g.chuoi || []).find(c => c[0] === m);

  console.log('Quyền và trạng thái kỳ');
  kiem(NV.duocNopDon({ quyen: ['lap_don_vat_tu'] }) && NV.duocNopDon({ quyen: ['quan_ly_vat_tu'] }) && !NV.duocNopDon({ quyen: ['quan_tri'] }) && !NV.duocNopDon({ quyen: ['quan_ly_khoa'] }) && !NV.duocNopDon({ quyen: ['toan_vien', 'xem_tai_chinh', 'gan_icd'] }),
    'nộp đơn: người quản lý vật tư hoặc có quyền lập đơn; quản trị, trưởng khoa, BGĐ không mặc nhiên (v209, 3.0.0)');
  kiem(NV.kyMo({ trang_thai: 'mo' }) && !NV.kyMo({ trang_thai: 'khoa' }) && !NV.kyMo(null), 'kỳ mở / đã chốt');
  kiem(NV.suaDuoc({ trang_thai: 'mo' }, { trang_thai: 'nhap' }) && NV.suaDuoc({ trang_thai: 'mo' }, { trang_thai: 'tra_lai' })
    && !NV.suaDuoc({ trang_thai: 'mo' }, { trang_thai: 'da_gui' }) && !NV.suaDuoc({ trang_thai: 'khoa' }, { trang_thai: 'nhap' }),
    'chỉ sửa đơn đang nhập / bị trả lại, và kỳ còn mở — kỳ chốt thì đơn nhập dở cũng khoá');

  console.log('Định mức');
  kiem(NV.dinhMuc({ VPP: 0 }, 'VPP') === null && NV.dinhMuc({}, 'BM') === null && NV.dinhMuc({ DCHC: 5 }, 'DCHC') === 5, 'màn khoa: định mức 0 / chưa có = chưa đặt, không tô đỏ oan');
  let o = NV.oDinhMuc(1000, 0);
  kiem(o.vuot && o.du === 1000, 'màn phòng: định mức 0 nghĩa là không được đăng ký, chi một đồng cũng vượt');
  o = NV.oDinhMuc(0, null);
  kiem(o.trong && o.chuaDat && !o.vuot, 'chưa đặt định mức và chưa chi: ô trống');
  kiem(!NV.oDinhMuc(500, null).vuot && NV.oDinhMuc(600, 500).du === 100, 'chưa đặt thì không vượt; có định mức thì tính phần dư');
  const hang = [{ trang_thai: 'da_gui', thanh_tien: 10, chi_vpp: 600, hm_vpp: 500 }, { trang_thai: 'da_duyet', thanh_tien: 5, chi_bm: 1, hm_bm: 0 }, { trang_thai: 'nhap' }, { trang_thai: 'chua_lap' }];
  const tt = NV.tomTatKy(hang);
  kiem(tt.cho === 1 && tt.duyet === 1 && tt.chua === 2 && tt.tong === 15, 'tổng kết kỳ: chờ duyệt / đã duyệt / chưa gửi / tạm tính');
  kiem(tt.coVuot && tt.vuot.VPP.so === 1 && tt.vuot.VPP.tien === 100 && tt.vuot.BM.tien === 1 && !tt.vuot.DCHC, 'vượt tách theo TỪNG nhóm, không cộng ba nhóm');
  kiem(NV.vuotCuaKhoa(hang[0]).map(x => x.nhom + x.du).join() === 'VPP100' && !NV.vuotCuaKhoa(undefined).length, 'chi tiết đơn liệt kê nhóm vượt của khoa đó');

  console.log('Mở màn khoa');
  const KY = { id: 'ky1', thang: '2026-12-01', trang_thai: 'mo' };
  const MO = { ky: KY, don: { id: 'd1', trang_thai: 'nhap' }, dong: [{ ma: 'B', so_luong: '2', ten: 'Bút', nhom: 'VPP', dvt: 'cây' }, { ma: 'A', so_luong: 1, so_luong_khoa: 3, ten: 'Ám', nhom: 'BM', dvt: 'tờ' }],
    gia: { B: '5000.00' }, to_khoa: { to_so: 3, ten: 'TCHC' }, han_muc: { VPP: '100000' } };
  let sb = may({ 'rpc:vat_tu_mo': { data: MO, error: null } });
  let S = await NV.napDon();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'vat_tu_mo', 'mở màn: 1 lượt vat_tu_mo (trước: 3 đợt nối đuôi, 6 câu)');
  kiem(S.dong[0].ma === 'A' && S.dong[1].don_gia === 5000 && S.dong[1].so_luong === 2 && S.dong[0].don_gia === 0, 'dòng đơn xếp theo nhóm rồi tên, gắn giá kỳ, đổi chuỗi số thành số');
  kiem(S.hanMuc.VPP === 100000 && S.toKhoa.to_so === 3 && NV.suaDuocDon(), 'định mức, tổ, quyền sửa đơn có đủ');
  kiem(NV.tongNhomDon('VPP') === 10000 && NV.tongCaDon() === 10000, 'cộng tiền từng nhóm và cả đơn');
  sb = may({ 'rpc:vat_tu_mo': THIEU, 'from:vpp_ky': { data: [{ ...KY, trang_thai: 'khoa', thang: '2027-01-01', id: 'k27' }, KY], error: null },
    'from:vpp_dang_ky': { data: { id: 'd1', trang_thai: 'nhap' }, error: null }, 'from:vpp_bao_gia': { data: [{ ma: 'B', don_gia: 5000 }], error: null },
    'from:vpp_khoa': { data: { to_so: 3, khoi: 'VP', khoa_phong: { ten: 'TCHC' } }, error: null }, 'from:vpp_han_muc': { data: [{ nhom: 'VPP', so_tien_thang: 1 }], error: null },
    'from:vpp_dang_ky_ct': { data: [{ ma: 'B', so_luong: 2, vpp_danh_muc: { ten: 'Bút', nhom: 'VPP', dvt: 'cây' } }], error: null } });
  S = await NV.napDon();
  kiem(S.ky.id === 'ky1' && S.dong[0].ten === 'Bút' && S.dong[0].don_gia === 5000 && S.toKhoa.ten === 'TCHC', 'máy chủ chưa có hàm: lùi về cách hỏi cũ, ưu tiên kỳ ĐANG MỞ dù có kỳ mới hơn đã khoá');
  may({ 'rpc:vat_tu_mo': { data: null, error: { code: '42501', message: 'permission denied' } } });
  kiem(/permission/.test(await sai(() => NV.napDon())), 'lỗi thật (không phải thiếu hàm) thì báo, không lùi lặng lẽ');

  console.log('Thêm / sửa / bỏ món');
  const ghi = [];
  sb = may({ 'rpc:vat_tu_mo': { data: { ...MO, don: null, dong: [] }, error: null },
    'from:vpp_dang_ky': c => { ghi.push(['tao', lenh({ chuoi: c }, 'insert')[1]]); return { data: { id: 'moi', trang_thai: 'nhap' }, error: null }; },
    'from:vpp_dang_ky_ct': c => { const i = lenh({ chuoi: c }, 'insert'), u = lenh({ chuoi: c }, 'update'), d = lenh({ chuoi: c }, 'delete');
      ghi.push(i ? ['them', i[1].ma] : u ? ['sua', u[1].so_luong] : d ? ['bo'] : ['?']); return OK; } });
  await NV.napDon();
  const p = NV.themMon('B', { ten: 'Bút', nhom: 'VPP', dvt: 'cây' });
  kiem(NV.don().dong.length === 1 && NV.don().dong[0].don_gia === 5000, 'thêm món hiện ngay trên màn, giá lấy từ bảng giá đã nạp (không hỏi lại máy chủ)');
  kiem(NV.doiSL('B', 3) === true, 'đổi số ngay khi câu thêm món còn đang chạy');
  await p;
  kiem(ghi[0][0] === 'tao' && ghi[0][1].khoa_phong_id === 'k1' && ghi[1][0] === 'them' && NV.don().don.id === 'moi', 'chưa có đơn thì tạo đơn cho khoa mình rồi mới thêm dòng');
  NV.doiSL('B', '4'); NV.doiSL('B', '5,5');
  kiem(NV.conChoGhi() && ghi.length === 2, 'bấm liên tiếp: chưa ghi gì, chỉ đổi trên màn');
  await ngu(450);
  kiem(ghi.length === 3 && ghi[2][0] === 'sua' && ghi[2][1] === 5.5 && !NV.conChoGhi(), 'sau 400ms ghi MỘT lượt với số cuối cùng (5,5)');
  kiem(/lớn hơn 0/.test(await sai(() => NV.doiSL('B', 0))), 'số lượng 0 bị chặn ở lớp nghiệp vụ');
  kiem(NV.doiSL('B', 5.5) === false, 'số không đổi thì không ghi');
  let baoLoi = '', veLai = '';
  NV.datNghe({ bao: m => { baoLoi = m; }, veLai: m => { veLai = m; } });
  MC.datMayChu(sbGia({ 'from:vpp_dang_ky_ct': { data: null, error: { message: 'mạng rớt' } } }));
  NV.doiSL('B', 9);
  await NV.ghiNot();
  kiem(NV.don().dong[0].so_luong === 5.5 && /mạng rớt/.test(baoLoi) && veLai === 'B', 'ghi hỏng thì trả số về như cũ, báo và vẽ lại — màn hình không nói dối');
  kiem(/mạng rớt/.test(await sai(() => NV.boMon('B'))) && NV.don().dong.length === 1, 'bỏ món hỏng thì trả món về');
  kiem(/mạng rớt/.test(await sai(() => NV.themMon('C', { ten: 'Cờ', nhom: 'BM', dvt: 'cái' }))) && !NV.don().dong.some(x => x.ma === 'C'), 'thêm món hỏng thì gỡ món ra');
  kiem(await NV.themMon('B') === false, 'món đã có thì không thêm lần nữa');

  console.log('Gửi đơn');
  const gui = [];
  sb = may({ 'from:vpp_dang_ky_ct': c => { gui.push('sl'); return OK; }, 'from:vpp_dang_ky': c => { gui.push(lenh({ chuoi: c }, 'update')[1]); return OK; } });
  NV.doiSL('B', 7);
  await NV.guiDon();
  kiem(gui[0] === 'sl' && gui[1].trang_thai === 'da_gui' && gui[1].nguoi_gui === 'toi' && gui[1].ly_do_tra === null, 'gửi đơn: ghi nốt số đang chờ trước, rồi mới đổi sang đã gửi');
  sb = may({ 'rpc:vat_tu_mo': { data: { ...MO, dong: [] }, error: null } });
  await NV.napDon();
  kiem(/Chưa chọn món/.test(await sai(() => NV.guiDon())), 'đơn trống không gửi được');
  sb = may({ 'from:vpp_danh_muc': c => ({ data: [{ ma: 'x', c }], error: null }) });
  kiem(await NV.timHang('', '') === null && sb.goi.length === 0, 'ô tìm trống, chưa chọn nhóm: không hỏi máy chủ');
  const kq = await NV.timHang('Bút Bi ', 'VPP');
  kiem(kq[0].c.some(c => c[0] === 'ilike' && c[2] === '%but bi%') && kq[0].c.some(c => c[0] === 'eq' && c[1] === 'nhom') && kq[0].c.some(c => c[0] === 'limit' && c[1] === 60), 'tìm theo tên không dấu + nhóm, tối đa 60 món, chỉ món đang dùng');

  console.log('Phòng TCHC: kỳ và duyệt đơn');
  sb = may({ 'rpc:vat_tu_qt': p => ({ data: { la_tchc: true, ky_ds: [KY], ky: KY, tinh_hinh: hang }, error: null }) });
  let q = await NV.moQT('ky1');
  kiem(sb.goi.length === 1 && sb.goi[0].p.p_ky === 'ky1' && q.laTCHC && q.tomTat.cho === 1, 'mở quản lý kỳ: 1 lượt vat_tu_qt (trước: 3 đợt — quyền, kỳ, tình hình)');
  sb = may({ 'rpc:vat_tu_qt': THIEU, 'rpc:co_quyen': { data: true, error: null }, 'from:vpp_ky': { data: [KY], error: null }, 'rpc:vpp_tinh_hinh': { data: hang, error: null } });
  q = await NV.moQT();
  kiem(q.laTCHC && q.ky.id === 'ky1' && q.tinhHinh.length === 4, 'máy chủ chưa có hàm: lùi về 3 câu cũ, cùng kết quả');
  const DON = { don: { id: 'd1', trang_thai: 'da_gui', ky_id: 'ky1' }, dong: [{ ma: 'B', so_luong: 2, don_gia: '5000', ten: 'Bút', nhom: 'VPP', dvt: 'cây' }] };
  sb = may({ 'rpc:vat_tu_don': p => ({ data: p.p_id === 'd1' ? DON : null, error: null }) });
  let dk = await NV.moDonKhoa('d1', KY, true);
  kiem(sb.goi.length === 1 && dk.tong === 10000 && dk.suaSLDuoc, 'mở đơn một khoa: 1 lượt vat_tu_don (trước: 3 câu nối đuôi), TCHC sửa được số khi khoa đã gửi');
  kiem(!(await NV.moDonKhoa('d1', KY, false)).suaSLDuoc && !(await NV.moDonKhoa('d1', { trang_thai: 'khoa' }, true)).suaSLDuoc, 'không phải TCHC, hoặc kỳ đã khoá: không sửa số');
  kiem(await NV.moDonKhoa('khong', KY, true) === null, 'đơn không còn: trả null để báo, không văng lỗi');
  sb = may({ 'rpc:vpp_sua_sl': OK, 'rpc:vpp_tinh_hinh': { data: hang, error: null } });
  kiem((await NV.suaSLPhong('d1', 'B', '1,5', 'ky1')).length === 4 && sb.goi[0].p.p_sl === 1.5 && sb.goi.length === 2, 'phòng sửa số qua hàm vpp_sua_sl rồi nạp lại tình hình (2 lượt)');
  sb = may({});
  kiem(/lớn hơn 0/.test(await sai(() => NV.suaSLPhong('d1', 'B', 'abc', 'ky1'))) && sb.goi.length === 0, 'số sai bị chặn trước khi hỏi máy chủ');
  const chot = [];
  sb = may({ 'from:vpp_dang_ky': c => { chot.push(lenh({ chuoi: c }, 'update')[1]); return OK; } });
  kiem(/lý do/.test(await sai(() => NV.chotDon('d1', 'tra_lai', '  '))) && !chot.length, 'trả lại bắt buộc ghi lý do');
  kiem(await NV.chotDon('d1', 'tra_lai', ' thiếu ') === 'Đã trả lại khoa' && chot[0].ly_do_tra === 'thiếu' && chot[0].nguoi_duyet === 'toi', 'trả lại ghi lý do, người duyệt');
  await NV.chotDon('d1', 'da_duyet', 'x');
  kiem(chot[1].trang_thai === 'da_duyet' && chot[1].ly_do_tra === null, 'duyệt thì xoá lý do trả lại cũ');
  kiem(/không hợp lệ/.test(await sai(() => NV.chotDon('d1', 'xoa'))), 'trạng thái lạ bị chặn');
  const doi = [];
  sb = may({ 'from:vpp_ky': c => { doi.push(lenh({ chuoi: c }, 'update')[1]); return OK; } });
  const k2 = { ...KY };
  kiem(await NV.doiKy(k2, 'khoa') === 'Đã khoá kỳ' && doi[0].nguoi_khoa === 'toi' && doi[0].khoa_luc && k2.trang_thai === 'khoa', 'khoá kỳ ghi người khoá, giờ khoá');
  await NV.doiKy(k2, 'mo');
  kiem(!('nguoi_khoa' in doi[1]) && k2.trang_thai === 'mo', 'mở lại kỳ chỉ đổi trạng thái');
  sb = may({ 'rpc:vpp_tong_hop': { data: [{ nhom: 'BM', ma: 'a', thanh_tien: '2' }, { nhom: 'VPP', ma: 'b', thanh_tien: '3' }, { nhom: 'VPP', ma: 'c', thanh_tien: '4' }], error: null } });
  const th = await NV.tongHop('ky1');
  kiem(th.nhom.map(g => g.nhom + g.tong).join() === 'VPP7,BM2' && th.tong === 9, 'bảng tổng hợp tách ba nhóm (ba nhà cung cấp), cộng từng nhóm và cả ba');
  kiem(NV.bangDan([{ nhom: 'VPP', ma: 'b', ten: 'Bút', dvt: 'cây', so_luong: 1, don_gia: 2, thanh_tien: 2 }]) === 'VPP\tb\tBút\tcây\t1\t2\t2', 'sao chép bảng: cột cách tab, dán thẳng vào Excel');
  sb = may({ 'rpc:vpp_phieu_cap_phat': { data: [{ khoa_phong_id: 'k1', khoa_ten: 'A', to_so: 1, nhom: 'VPP', thanh_tien: 2 }, { khoa_phong_id: 'k1', nhom: 'VPP', thanh_tien: 3 }, { khoa_phong_id: 'k1', nhom: 'BM', thanh_tien: 1 }], error: null } });
  const pcp = await NV.phieuCapPhat('ky1');
  kiem(pcp.length === 2 && pcp[0].tong === 5 && pcp[0].ds.length === 2, 'phiếu cấp phát: mỗi khoa một tờ cho mỗi nhóm, tự cộng tiền');

  console.log('Danh mục và giá');
  sb = may({ 'rpc:vat_tu_gia': p => ({ data: { ky_ds: [KY], ky: KY, dvt: ['cái'], bang_gia: [{ ma: 'b', p }] }, error: null }) });
  const g = await NV.moGia('ky1', true);
  kiem(sb.goi.length === 1 && g.bangGia[0].p.p_ca === true && g.dvt[0] === 'cái', 'mở bảng giá: 1 lượt vat_tu_gia kèm ĐVT, có tuỳ chọn hiện món ngừng dùng (trước: 3 đợt)');
  sb = may({ 'rpc:vat_tu_gia': THIEU, 'from:vpp_ky': { data: [KY], error: null }, 'from:vpp_dvt': { data: [{ dvt: 'cái' }], error: null }, 'rpc:vpp_bang_gia': { data: [{ ma: 'b' }], error: null } });
  kiem((await NV.moGia()).bangGia.length === 1, 'bảng giá: máy chủ chưa có hàm thì lùi về cách cũ');
  const ds = [{ ma: 'GI04', ten: 'Giấy Ấn', nhom: 'VPP', nguon: 'sua', don_gia: 1 }, { ma: 'BA01', ten: 'Bao', nhom: 'BM', nguon: 'ke_thua', don_gia: 0 }];
  kiem(NV.locGia(ds, { q: 'giay an' }).length === 1 && NV.locGia(ds, { q: 'ba01' }).length === 1 && NV.locGia(ds, { chiDoi: true }).length === 1 && NV.locGia(ds, { nhom: 'BM' })[0].ma === 'BA01', 'lọc bảng giá theo tên không dấu, mã, nhóm, món đã đổi giá');
  kiem(NV.demGia(ds).doi === 1 && NV.demGia(ds).trong === 1, 'đếm món đã sửa giá / chưa có giá');
  kiem(NV.chenhGia({ don_gia: 12, gia_truoc: 10 }) === 2 && NV.chenhGia({ don_gia: 10, gia_truoc: 10 }) === null && NV.chenhGia({ don_gia: 5, gia_truoc: null }) === null, 'chênh lệch so kỳ trước');
  sb = may({ 'rpc:vpp_dat_gia': OK });
  const dg = { ma: 'b', don_gia: 1, nguon: 'ke_thua' };
  kiem(await NV.luuGia('ky1', dg, '12.500') === 12500 && sb.goi[0].p.p_gia === 12500 && dg.nguon === 'sua', 'gõ "12.500" lưu 12500 qua vpp_dat_gia, đánh dấu đã sửa');
  kiem(/không hợp lệ/.test(await sai(() => NV.luuGia('ky1', dg, '-1'))), 'giá âm bị chặn');
  sb = may({ 'rpc:vpp_them_mon': p => ({ data: 'MOI01', error: null }) });
  kiem(/Chưa có tên/.test(await sai(() => NV.themMonDM({ ten: '  ' }))) && sb.goi.length === 0, 'thêm món: tên trống bị chặn trước khi hỏi máy chủ');
  kiem(await NV.themMonDM({ ten: ' Bút ', nhom: 'VPP', dvt: 'cây', gia: '' }, false) === 'MOI01' && sb.goi[0].p.p_ten === 'Bút' && sb.goi[0].p.p_gia === 0, 'mã do máy chủ sinh, tên được cắt khoảng trắng');
  kiem(NV.laTrungTen({ message: 'Có món trùng tên' }) && !NV.laTrungTen({ message: 'x' }), 'nhận ra lỗi trùng tên để hỏi "Vẫn thêm"');

  console.log('Đọc số thành chữ (phiếu cấp phát)');
  for (const [n, mong] of [
    [1941000, 'Một triệu chín trăm bốn mươi mốt nghìn đồng chẵn'], [311500, 'Ba trăm mười một nghìn năm trăm đồng chẵn'],
    [496500, 'Bốn trăm chín mươi sáu nghìn năm trăm đồng chẵn'], [2256000, 'Hai triệu hai trăm năm mươi sáu nghìn đồng chẵn'],
    [11437000, 'Mười một triệu bốn trăm ba mươi bảy nghìn đồng chẵn'], [8120726, 'Tám triệu một trăm hai mươi nghìn bảy trăm hai mươi sáu đồng chẵn'],
    [158000, 'Một trăm năm mươi tám nghìn đồng chẵn'], [0, 'Không đồng'], [1000, 'Một nghìn đồng chẵn'], [101, 'Một trăm lẻ một đồng chẵn'],
    [15, 'Mười lăm đồng chẵn'], [21, 'Hai mươi mốt đồng chẵn'], [24, 'Hai mươi tư đồng chẵn'], [1005, 'Một nghìn không trăm lẻ năm đồng chẵn'],
    [1000005, 'Một triệu không trăm lẻ năm đồng chẵn'], [2000000000, 'Hai tỷ đồng chẵn'], [848, 'Tám trăm bốn mươi tám đồng chẵn']])
    kiem(NV.docSo(n) === mong, n.toLocaleString('vi-VN') + ' → ' + mong);
  kiem(NV.boDvt('Giấy A4 (ram)', 'ram') === 'Giấy A4' && NV.boDvt('Bút', 'cây') === 'Bút', 'bỏ ĐVT lặp trong ngoặc ở cuối tên');
  kiem(NV.soLuong('1,5') === 1.5 && NV.donGia('12 500') === 12500, 'đọc số gõ kiểu Việt (dấu phẩy, dấu chấm nghìn)');

  // v224e — chỗ hổng 7: khoa xác nhận đã nhận hàng
  kiem(NV.nhanHangDuoc({ trang_thai: 'da_duyet' }, TOI), 'đơn đã duyệt: người lên vật tư thấy nút Đã nhận hàng');
  kiem(!NV.nhanHangDuoc({ trang_thai: 'da_duyet', nhan_hang_luc: '2026-12-21T01:00:00Z' }, TOI), 'đã nhận rồi: ẩn nút');
  kiem(!NV.nhanHangDuoc({ trang_thai: 'da_gui' }, TOI) && !NV.nhanHangDuoc(null, TOI), 'chưa duyệt / chưa có đơn: không có nút');
  kiem(!NV.nhanHangDuoc({ trang_thai: 'da_duyet' }, { quyen: ['quan_ly_khoa'] }), 'người không lên vật tư: không có nút');
  ket('vat_tu_nghiep_vu');
})().catch(e => { console.error(e); process.exit(1); });

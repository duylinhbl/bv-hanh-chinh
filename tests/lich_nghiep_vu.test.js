// v214: kiểm lớp nghiệp vụ 2 màn Lịch bằng node — không trình duyệt, máy chủ giả.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
  const NV = await src('lich_truc/nghiep_vu.js'), CT = await src('lich_ct/nghiep_vu.js');

  console.log('Lịch trực — luật xếp trực');
  const nguoi = [
    { id: 'loc', ho_ten: 'Nguyễn Đắc Lộc', chuc_vu: 'Phó giám đốc', chuyen_mon: 'Bác sĩ', khoa: 'BAN GIÁM ĐỐC' },
    { id: 'chau', ho_ten: 'Tô Văn Châu', chuc_vu: 'BS', khoa: 'KHOA NGOẠI' },
    { id: 'an1', ho_ten: 'Lê Văn An', chuc_vu: 'Bác sĩ', khoa: 'KHOA NỘI' },
    { id: 'an2', ho_ten: 'Trần Thị An', chuc_vu: 'Điều dưỡng', khoa: 'KHOA NỘI' },
    { id: 'binh', ho_ten: 'Phạm Bình', chuc_vu: 'Bác sĩ', khoa: 'KHOA NỘI' },
    { id: 'kb1', ho_ten: 'Võ Khám', chuc_vu: 'BS', khoa: 'KHOA KHÁM BỆNH' },
    { id: 'kb2', ho_ten: 'Võ Bệnh', chuc_vu: 'BS', khoa: 'KHOA KHÁM BỆNH' },
    { id: 'nghi', ho_ten: 'Đỗ Nghỉ', chuc_vu: 'BS', khoa: 'KHOA NỘI', khong_truc: true },
  ];
  const C = NV.dungDanhBa({ nguoi, vi_tri: [{ id: 1, ten: 'Lãnh đạo', nhom: 'truc', so_nguoi: 1 }, { id: 2, ten: 'Trực viện', ma: 'truc_vien', nhom: 'truc', so_nguoi: 2 }, { id: 4, ten: 'Siêu âm', nhom: 'truc', so_nguoi: 1, goi_y_khoa: ['KHOA NGOẠI'] }, { id: 9, ten: 'CBVC', nhom: 'cbvc', so_nguoi: 1 }],
    cam: [{ a: 'an1', b: 'kb1' }], duoc_xep: true, nhom: [] });
  NV.datDanhBa(C);
  kiem(C.NAME.an1 === 'Văn An' && C.NAME.an2 === 'Thị An' && C.NAME.binh === 'Bình', 'trùng tên riêng thì gọi 2 chữ cuối, không trùng thì 1 chữ');
  kiem(NV.tenNgan('binh') === 'BS Bình' && NV.tenNgan('an2') === 'Thị An' && NV.tenNgan('xx') === '?', 'bác sĩ có tiền tố BS');
  const N = '2026-12-14';
  kiem(NV.canhBao({ [`${N}|2|0`]: 'an1', [`${N}|2|1`]: 'an1' }, N).includes('Trực viện: trùng một người'), 'trực viện trùng 1 người → cảnh báo');
  kiem(NV.canhBao({ [`${N}|2|0`]: 'an1', [`${N}|2|1`]: 'kb1' }, N).some(x => /không trực chung/.test(x)), 'cặp cấm trực chung → cảnh báo');
  kiem(NV.canhBao({ [`${N}|2|0`]: 'an1', [`${N}|2|1`]: 'binh' }, N).some(x => /cùng KHOA NỘI/.test(x)), '2 bác sĩ cùng khoa → cảnh báo');
  kiem(!NV.canhBao({ [`${N}|2|0`]: 'kb1', [`${N}|2|1`]: 'kb2' }, N).some(x => /cùng/.test(x)), 'Khoa Khám bệnh được 2 bác sĩ');
  kiem(NV.canhBao({ [`${N}|1|0`]: 'loc', [`${N}|2|0`]: 'binh' }, N).some(x => /trực lãnh đạo thì cũng là bác sĩ trực viện/.test(x)), 'BS lãnh đạo không đứng trực viện → cảnh báo');
  kiem(NV.canhBao({ [`${N}|2|0`]: 'chau', [`${N}|2|1`]: 'binh' }, N).includes('Châu trực viện thì trực luôn Siêu âm'), 'Châu trực viện mà không trực siêu âm → cảnh báo');
  kiem(NV.canhBao({ [`${N}|4|0`]: 'nghi' }, N).some(x => /không tham gia trực/.test(x)), 'xếp người không trực → cảnh báo');
  kiem(NV.canhBao({ [`${N}|2|0`]: 'an1', [`${N}|2|1`]: 'kb2', [`${N}|1|0`]: 'loc' }, '2026-12-15').length === 0, 'ngày khác không bị cảnh báo lây');
  const td = NV.tuDong({ [`${N}|1|0`]: 'chau' }, `${N}|1|0`);
  kiem(JSON.stringify(td) === JSON.stringify([[`${N}|2|0`, 'chau'], [`${N}|4|0`, 'chau']]), 'chọn Châu trực lãnh đạo → tự điền trực viện cột 1 và Siêu âm');
  kiem(NV.tuDong({ [`${N}|1|0`]: 'binh' }, `${N}|1|0`).length === 0, 'người khác trực lãnh đạo → không tự điền');
  const vtVien = C.VT.find(v => v.id === 2), vtSA = C.VT.find(v => v.id === 4);
  kiem(NV.ungVien(vtVien, null, false).every(p => NV.laBS(p)) && !NV.ungVien(vtVien, null, false).some(p => p.id === 'an2'), 'ô trực viện chỉ gợi ý bác sĩ');
  kiem(NV.ungVien(vtSA, null, false).map(p => p.id).join() === 'chau', 'ô có gợi ý khoa chỉ hiện người khoa đó');
  kiem(NV.ungVien(vtSA, 'an2', false)[0].id === 'an2', 'người đang xếp ngoài gợi ý vẫn hiện để không mất');
  kiem(NV.ungVien(vtSA, null, true).length === 7, '"Hiện toàn bộ" bỏ lọc (trừ người không trực)');
  const chep = NV.chepLich({ '2026-11-23|2|0': 'an1', '2026-11-24|2|0': 'nghi', '2026-12-06|2|0': 'binh' }, '2026-11-23', '2026-12-07', '2026-12-19');
  kiem(chep['2026-12-07|2|0'] === 'an1' && !Object.values(chep).includes('nghi') && !('2026-12-20|2|0' in chep), 'chép kỳ trước: dời đúng ngày, bỏ người thôi trực, bỏ ngày vượt kỳ');
  kiem(NV.nguoiThayDoi({ a: 'x', [`${N}|2|0`]: 'an1' }, { [`${N}|2|0`]: 'binh' }).sort().join() === 'an1,binh,x', 'tìm đúng người bị đổi ca');
  kiem(NV.thanhHang({ [`${N}|2|1`]: 'an1', [`${N}|4|0`]: null })[0].thu_tu === 1 && NV.thanhHang({ [`${N}|4|0`]: null }).length === 0, 'ô trống không ghi lên máy chủ');

  console.log('Lịch trực — đổi trực');
  const x = { id: 'd1', nguoi_a: 'an1', nguoi_b: 'binh', trang_thai: 'cho_b' };
  kiem(NV.hanhDongDoi(x, 'binh', false).map(a => a[0]).join() === 'b1,b0', 'người được đề nghị: Đồng ý / Không đồng ý');
  kiem(NV.hanhDongDoi(x, 'an1', false).map(a => a[0]).join() === 'h', 'người gửi: chỉ Hủy');
  kiem(NV.hanhDongDoi(x, 'khth', true).length === 0, '2.5.0: KHTH chưa duyệt được khi người kia chưa đồng ý');
  kiem(NV.hanhDongDoi({ ...x, trang_thai: 'cho_khth' }, 'khth', true).map(a => a[0]).join() === 'k1,k0', '2.5.0: người kia đồng ý xong là tới thẳng phòng KHTH duyệt');
  kiem(NV.hanhDongDoi({ ...x, trang_thai: 'cho_khth' }, 'tk', false).length === 0, '2.5.0: trưởng khoa / BGĐ không có nút duyệt (chỉ nhận thông báo)');
  kiem(NV.hanhDongDoi({ ...x, trang_thai: 'cho_khth' }, 'an1', false).map(a => a[0]).join() === 'h', 'người gửi hủy được khi đang chờ KHTH');
  kiem(NV.hanhDongDoi({ ...x, trang_thai: 'da_doi' }, 'an1', true).length === 0, 'đã đổi xong thì không còn nút');
  kiem(!('cho_duyet' in NV.TRANG_THAI_DOI) && NV.TRANG_THAI_DOI.cho_khth[0] === 'Chờ phòng KHTH duyệt', '2.5.0: bỏ bước chờ trưởng khoa/BGĐ duyệt');
  kiem(/phòng KHTH duyệt/.test(NV.QUY_TRINH_DOI) && /Ban Giám đốc nhận thông báo/.test(NV.QUY_TRINH_DOI), 'form đổi trực ghi rõ quy trình');
  kiem(NV.doiDuocThay([x, { id: 'd2', nguoi_a: 'q', nguoi_b: 'r' }], 'binh', false, false).length === 1, 'nhân viên chỉ thấy đề nghị có mình');
  kiem(NV.doiDuocThay([x, { id: 'd2', nguoi_a: 'q', nguoi_b: 'r' }], 'khth', true, false).length === 2, 'phòng KHTH thấy mọi đề nghị');
  kiem(NV.nguoiDoiDuoc('noi', 'an1').every(p => p.id !== 'an1' && !p.khong_truc && /NỘI/.test(p.khoa)), 'lọc người đổi trực theo khoa, gõ không dấu, bỏ chính mình và người không trực');

  console.log('Lịch trực — thao tác qua lớp dữ liệu');
  PH.datToi({ id: 'an1', la_quan_tri: false });
  const goc = { nguoi, vi_tri: C.VT, cam: [], duoc_xep: false, nhom: [], mine: [{ ngay: '2026-12-30', vi_tri_id: 2, thu_tu: 0 }], ky: [{ id: 'k1', tu_ngay: '2026-12-07', den_ngay: '2026-12-20', trang_thai: 'cong_bo' }], doi: [x] };
  let sb = sbGia({ 'rpc:lich_truc_mo': { data: goc } }); MC.datMayChu(sb);
  let s = await NV.moManHinh();
  kiem(sb.goi.length === 1 && s.ky.length === 1 && s.caCuaToi.length === 1 && s.doi.length === 1, 'mở màn: đúng 1 lượt hỏi (lich_truc_mo)');
  sb = sbGia({ 'rpc:lich_truc_mo': { data: null, error: { message: 'x' } }, 'rpc:ds_nguoi_truc': { data: nguoi }, 'from:vi_tri_truc': { data: C.VT }, 'from:cam_truc_chung': { data: [] }, 'rpc:duoc_xep': { data: true }, 'from:nhom_truc': { data: [] }, 'from:lich_truc': { data: [] }, 'from:lich_truc_ky': { data: [] }, 'from:doi_truc': { data: [] } });
  MC.datMayChu(sb); s = await NV.moManHinh();
  kiem(s.duocXep === true && sb.goi.some(g => g.ten === 'ds_nguoi_truc'), 'hàm gộp lỗi → lùi về cách hỏi lẻ, màn vẫn mở');
  const ky = { id: 'k1', tu_ngay: N, den_ngay: '2026-12-20', trang_thai: 'cong_bo' };
  sb = sbGia({ 'rpc:luu_lich_truc': p => ({ data: p.p_hang.length }), 'rpc:bao_dieu_chinh_truc': { data: null, error: null }, 'from:nhat_ky_hoc': { data: null, error: null } }); MC.datMayChu(sb);
  const bao = await NV.luuKy(ky, { [`${N}|2|0`]: 'an1' }, { [`${N}|2|0`]: 'binh', [`${N}|2|1`]: 'kb1' });
  const lu = sb.goi.find(g => g.ten === 'luu_lich_truc');
  kiem(lu && lu.p.p_tu === N && lu.p.p_hang.length === 2 && sb.goi.filter(g => g.ten === 'lich_truc').length === 0, 'lưu kỳ: 1 hàm luu_lich_truc (1 giao dịch), không xóa/chèn lẻ');
  kiem(bao === 3 && !sb.goi.some(g => g.ten === 'bao_dieu_chinh_truc'), 'lịch đã công bố: đếm đúng 3 người bị đổi ca, việc báo do máy chủ làm trong luu_lich_truc (v224b), app không gọi báo riêng');
  sb = sbGia({ 'rpc:luu_lich_truc': { data: 0 }, 'from:nhat_ky_hoc': { data: null } }); MC.datMayChu(sb);
  kiem(await NV.luuKy({ ...ky, trang_thai: 'nhap' }, {}, { [`${N}|2|0`]: 'an1' }) === 0 && !sb.goi.some(g => g.ten === 'bao_dieu_chinh_truc'), 'lịch nháp: lưu không báo ai');
  sb = sbGia({ 'rpc:luu_lich_truc': { data: null, error: { message: 'Bạn không có quyền xếp lịch trực' } } }); MC.datMayChu(sb);
  let loi = ''; try { await NV.luuKy(ky, {}, {}); } catch (e) { loi = e.message; }
  kiem(/không có quyền/.test(loi), 'máy chủ từ chối → lỗi ném lên giao diện, không nuốt');
  loi = ''; try { await NV.xoaKy(ky); } catch (e) { loi = e.message; }
  kiem(/quản trị/.test(loi), 'người không phải quản trị không xóa được kỳ (chặn trước khi hỏi máy chủ)');
  PH.datToi({ id: 'qt', la_quan_tri: true }); sb = sbGia({ 'rpc:xoa_ky_truc': { data: null, error: null } }); MC.datMayChu(sb);
  await NV.xoaKy(ky);
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'xoa_ky_truc', 'xóa kỳ: 1 hàm xoa_ky_truc (xóa ca + kỳ cùng giao dịch)');
  sb = sbGia({ 'rpc:tra_loi_doi_b': { data: null, error: null }, 'rpc:huy_doi_truc': { data: null, error: null } }); MC.datMayChu(sb);
  await NV.xuLyDoi('b0', 'd1', 'bận'); await NV.xuLyDoi('h', 'd1');
  kiem(sb.goi[0].p.p_dong_y === false && sb.goi[0].p.p_y_kien === 'bận' && sb.goi[1].ten === 'huy_doi_truc', 'từ chối gửi kèm lý do; hủy gọi đúng hàm');
  sb = sbGia({ 'rpc:khth_duyet_doi': { data: null, error: null } }); MC.datMayChu(sb);
  await NV.xuLyDoi('k1', 'd1');
  let loiD = ''; try { await NV.xuLyDoi('d1', 'd1'); } catch (e) { loiD = e.message; }
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'khth_duyet_doi' && sb.goi[0].p.p_dong_y === true && /không hợp lệ/.test(loiD), '2.5.0: KHTH duyệt gọi khth_duyet_doi; bước duyệt cũ của trưởng khoa không còn');
  sb = sbGia({ 'rpc:tao_doi_truc': { data: 'x', error: null } }); MC.datMayChu(sb);
  await NV.guiDoi(`${N}|2|0`, 'binh', NV.CA_TRUC_THAY, 'việc nhà');
  const td2 = sb.goi[0].p;
  kiem(td2.p_vt_a === 2 && td2.p_tt_a === 0 && td2.p_ngay_b === null && td2.p_ly_do === 'việc nhà', 'gửi đổi trực chọn "trực thay": không trả ca');
  sb = sbGia({ 'rpc:tao_doi_truc': { data: 'x', error: null } }); MC.datMayChu(sb);
  let loiC = ''; try { await NV.guiDoi(`${N}|2|0`, 'binh', '', ''); } catch (e) { loiC = e.message; }
  kiem(loiC === 'Chọn ca nhận lại' && sb.goi.length === 0, '2.18.1: chưa chọn ca nhận lại thì không gửi (không mặc định trực thay)');
  await NV.guiDoi(`${N}|2|0`, 'binh', '2026-12-25|2|1', '');
  const td3 = sb.goi[0].p;
  kiem(td3.p_ngay_b === '2026-12-25' && td3.p_vt_b === 2 && td3.p_tt_b === 1, '2.18.1: đổi chéo một đề nghị, gửi kèm ca của người kia');

  console.log('Lịch công tác — tách chữ dán nhanh');
  const r = CT.phanTich('Họp giao ban 8h-9h30 ngày 12/11 tại phòng họp A. Thành phần: BS Quốc, DS Thành, KHTH', '2026-11-01');
  kiem(r.ngay === '2026-11-12' && r.gio_bd === '08:00' && r.gio_kt === '09:30' && r.dia_diem === 'phòng họp A' && r.noi_dung === 'Họp giao ban' && r.tp.join('|') === 'BS Quốc|DS Thành|KHTH', 'tách đủ ngày, giờ, địa điểm, nội dung, thành phần');
  kiem(CT.phanTich('Khám sức khỏe ngày mai 14h', '2026-12-11').ngay === '2026-12-12', '"ngày mai" → đúng ngày');
  kiem(CT.phanTich('Họp thứ 2', '2026-12-11').ngay === '2026-12-14', '"thứ 2" → thứ Hai sắp tới');
  const PL = [{ id: 'q1', ho_ten: 'Nguyễn Văn Quốc', chuc_vu: 'Bác sĩ' }, { id: 'q2', ho_ten: 'Lê Quốc', chuc_vu: 'Dược sĩ' }];
  const khoa = CT.biDanhKhoa([{ id: 'kb', ten: 'KHOA KHÁM BỆNH' }, { id: 'bgd', ten: 'BAN GIÁM ĐỐC' }]);
  kiem(CT.timNguoi('BS Quốc', PL, khoa).ids.join() === 'q1', 'tiền tố BS chọn đúng bác sĩ khi trùng tên');
  kiem(CT.timNguoi('Quốc', PL, khoa).ids.length === 2, 'trùng tên không tiền tố → để người dùng chọn');
  kiem(CT.timNguoi('kb', PL, khoa).khoa.join() === 'kb' && CT.timNguoi('toàn viện', PL, khoa).khoa.length === 2, 'khớp khoa theo bí danh; "toàn viện" = mọi khoa');
  const ap = CT.apDanNhanh('Họp 8h ngày 12/12. TP: BS Quốc, Quốc, Ai Đó, BGĐ', { id: null, tp: [], khoa: [] }, new Set(), new Set(), PL, khoa, '2026-12-11');
  kiem(ap.sel.has('q1') && ap.amb.length === 1 && ap.thieu.join() === 'Ai Đó' && ap.kh.has('bgd') && ap.e.ngay === '2026-12-12', 'áp dán nhanh: khớp, cần chọn, không thấy, khoa đều đúng');
  kiem(JSON.stringify(CT.gioParse('8h-17h30')) === '{"bd":"08:00","kt":"17:30"}' && CT.gioTxt({ gio_kt: '10:00:00' }) === 'đến 10:00' && CT.gioTxt({}) === 'Cả ngày', 'đọc/ghi giờ');
  const kt = CT.khungThang(2026, 11);
  kiem(kt.tu === '2026-11-30' && kt.den === '2027-01-03', 'lưới tháng 12/2026: từ thứ Hai 30/11 đến CN 03/01');

  console.log('Lịch công tác — thao tác qua lớp dữ liệu');
  PH.datToi({ id: 'u1', la_quan_tri: false });
  localStorage.setItem('bv_danhba_v1', JSON.stringify([{ id: 'u1', ho_ten: 'Bùi Lê Duy Linh' }]));
  sb = sbGia({ 'rpc:lich_ct_mo': { data: { quyen: true, ev: [{ id: 'e1', ngay: '2026-12-11', nguoi_tao: 'u1' }, { id: 'e2', ngay: '2026-12-11', huy: true }], tp: [{ lich_id: 'e1', nguoi_id: 'u1' }], tk: [{ lich_id: 'e1', khoa_id: 'kb' }] } } }); MC.datMayChu(sb);
  const t = await CT.moThang(2026, 11);
  kiem(sb.goi.length === 1 && t.quyen && t.emap.e1.tp[0] === 'u1' && t.emap.e1.khoa[0] === 'kb' && t.co['2026-12-11'] === 1, 'mở tháng: 1 lượt hỏi; danh bạ lấy trên máy; lịch hủy không tính chấm');
  kiem(CT.tenNguoi('u1') === 'Bùi Lê Duy Linh' && CT.duocSuaXoa(t.emap.e1, { id: 'u1' }) && !CT.duocSuaXoa(t.emap.e1, { id: 'u2' }) && CT.duocSuaXoa(t.emap.e1, { id: 'u2', laQT: true }), 'chỉ người tạo hoặc quản trị được sửa/xóa');
  sb = sbGia({ 'rpc:lich_ct_form': { data: { khoa: [{ id: 'kb', ten: 'KHOA KHÁM BỆNH' }], nguoi: PL, lanh_dao: [{ khoa_id: 'kb', ho_ten: 'BS A' }] } } }); MC.datMayChu(sb);
  const F1 = await CT.moForm(), F2 = await CT.moForm();
  kiem(sb.goi.length === 1 && F1.PL.length === 2 && F2.khoa[0].al.includes('kb') && CT.lanhDaoKhoa(F1.LD, 'kb') === 'BS A', 'mở form: 1 lượt lich_ct_form, mở lại trong 10 phút không hỏi nữa');
  sb = sbGia({ 'rpc:luu_lich_cong_tac': { data: 'e9', error: null } }); MC.datMayChu(sb);
  await CT.luu({ ngay: '2026-12-12', gio: '8h-9h', noi_dung: 'Họp', dia_diem: 'P1', toan_vien: true }, null, new Set(['u1']), new Set(['kb']), false);
  const lp = sb.goi[0].p;
  kiem(lp.p_id === null && lp.p_gio_bd === '08:00' && lp.p_gio_kt === '09:00' && lp.p_nguoi[0] === 'u1' && lp.p_khoa[0] === 'kb' && lp.p_toan_vien && !lp.p_huy, 'lưu lịch: đúng tham số cho luu_lich_cong_tac');
  loi = ''; try { CT.luu({ ngay: '', gio: '' }, null, new Set(), new Set(), false); } catch (e) { loi = e.message; }
  kiem(loi === 'Chọn ngày', 'thiếu ngày → báo, không gửi');
  // 2.5.1: khoa/phòng chọn bằng ô tick
  const ks1 = [{ id: 'kb', ten: 'KHOA KHÁM BỆNH' }, { id: 'kn', ten: 'KHOA NỘI' }, { id: 'kd', ten: 'KHOA DƯỢC' }], LD1 = [{ khoa_id: 'kn', ho_ten: 'BS Lộc' }, { khoa_id: 'kn', ho_ten: 'ĐD Phượng' }, { khoa_id: 'kb', ho_ten: 'BS A' }];
  const k0 = new Set(['kb']), k1 = CT.datKhoa(k0, 'kn', true), k2 = CT.datKhoa(k1, 'kb', false), k3 = CT.datKhoa(k1, 'kn', true);
  kiem(k0.size === 1 && k1.size === 2 && [...k2].join() === 'kn' && k3.size === 2, 'tick/bỏ tick khoa: trả tập mới, không trùng, không sửa tập cũ');
  kiem(CT.nguoiNhanKhoa(LD1, ks1, new Set()) === 'Chưa chọn khoa/phòng', 'chưa tick khoa: ghi rõ chưa chọn');
  kiem(CT.nguoiNhanKhoa(LD1, ks1, new Set(['kn', 'kb'])) === 'Nhận thông báo: BS A, BS Lộc, ĐD Phượng', 'tick khoa: liệt kê trưởng khoa, điều dưỡng trưởng theo thứ tự danh sách khoa');
  kiem(/chưa có lãnh đạo nhận thông báo/.test(CT.nguoiNhanKhoa(LD1, ks1, new Set(['kd']))), 'khoa chưa có lãnh đạo: ghi rõ, không để trống');
  sb = sbGia({ 'from:lich_cong_tac': { data: [], error: null } }); MC.datMayChu(sb);
  loi = ''; try { await CT.xoa('e1'); } catch (e) { loi = e.message; }
  kiem(/chỉ người tạo được xóa/.test(loi), 'xóa lịch người khác: máy chủ chặn, báo rõ');
  console.log('Nhóm tua trực — khoa tự sửa (2.4.0)');
  // Vị trí 5 thuộc KHOA HSCC, vị trí 9 thuộc KHOA SẢN; vị trí 2 không gắn khoa nào.
  const Cn = NV.dungDanhBa({
    nguoi: [
      { id: 'huong', ho_ten: 'Nguyễn Thu Hương', chuc_vu: 'ĐD trưởng khoa CC', khoa: 'KHOA HSCC' },
      { id: 'tien', ho_ten: 'Phạm Thủy Tiên', chuc_vu: 'Điều dưỡng', khoa: 'KHOA HSCC' },
      { id: 'nghi', ho_ten: 'Lê Thị Nghỉ', chuc_vu: 'Điều dưỡng', khoa: 'KHOA HSCC', khong_truc: true },
      { id: 'yen', ho_ten: 'Ngô Thị Hải Yến', chuc_vu: 'NHS', khoa: 'KHOA SẢN' },
      { id: 'nv', ho_ten: 'Trần Nhân Viên', chuc_vu: 'Điều dưỡng', khoa: 'KHOA HSCC' }],
    vi_tri: [
      { id: 2, ten: 'Trực viện', nhom: 'truc', so_nguoi: 2 },
      { id: 5, ten: 'ĐD Cấp cứu', nhom: 'truc', so_nguoi: 3, goi_y_khoa: ['KHOA HSCC'] },
      { id: 9, ten: 'Sản', nhom: 'truc', so_nguoi: 2, goi_y_khoa: ['KHOA SẢN'] },
      { id: 21, ten: 'Giặt đồ', nhom: 'cbvc', so_nguoi: 1 }],
    cam: [], duoc_xep: false, nhom: [], mine: [], ky: [], doi: [],
  });
  NV.datDanhBa(Cn);

  PH.datToi({ id: 'huong', vai_tro: 'truong_khoa' });
  let vt = NV.viTriSuaDuoc(Cn).map(v => v.id);
  kiem(vt.length === 1 && vt[0] === 5, 'ĐD trưởng HSCC chỉ sửa được nhóm của vị trí thuộc khoa mình');
  kiem(NV.suaNhomDuoc(Cn), 'có vị trí sửa được thì hiện nút Nhóm tua trực');

  PH.datToi({ id: 'yen', vai_tro: 'truong_khoa' });
  kiem(NV.viTriSuaDuoc(Cn).map(v => v.id).join() === '9', 'phụ trách khoa Sản chỉ sửa được nhóm khoa Sản');

  PH.datToi({ id: 'nv', vai_tro: 'nhan_vien' });
  kiem(NV.viTriSuaDuoc(Cn).length === 0 && !NV.suaNhomDuoc(Cn), 'nhân viên thường không sửa nhóm, không thấy nút');

  const Cx = NV.dungDanhBa({ ...Cn.goc || {}, nguoi: [], vi_tri: Cn.VT, cam: [], duoc_xep: true, nhom: [] });
  NV.datDanhBa(Cx); PH.datToi({ id: 'khth', vai_tro: 'nhan_vien', duoc_xep_lich: true });
  kiem(NV.viTriSuaDuoc(Cx).map(v => v.id).join() === '2,5,9',
    'KHTH sửa được nhóm mọi vị trí trực, trừ vị trí CBVC làm ngày');

  NV.datDanhBa(Cn); PH.datToi({ id: 'huong', vai_tro: 'truong_khoa' });
  const vt5 = Cn.VT.find(v => v.id === 5);
  kiem(NV.ungVienNhom(vt5).map(p => p.id).indexOf('yen') > 0, 'người cùng khoa xếp trước, khoa khác vẫn chọn được khi thiếu');
  kiem(!NV.ungVienNhom(vt5).some(p => p.id === 'nghi'), 'người đang để "không xếp trực" không vào danh sách tua');

  kiem(NV.kiemNhom('', ['tien'], vt5) === 'Nhóm phải có tên', 'nhóm không tên: chặn');
  kiem(/ít nhất một người/.test(NV.kiemNhom('N1', [], vt5)), 'nhóm rỗng: chặn');
  kiem(/hai lần/.test(NV.kiemNhom('N1', ['tien', 'tien'], vt5)), 'một người hai lần: chặn');
  kiem(/chỉ xếp 3 người/.test(NV.kiemNhom('N1', ['a', 'b', 'c', 'd'], vt5)), 'quá số người một ca: chặn');
  kiem(NV.kiemNhom('N1', ['tien', 'huong'], vt5) === null, 'nhóm hợp lệ: cho qua');

  ket('lich_nghiep_vu');
})().catch(e => { console.log('✗ lỗi chạy:', e); process.exit(1); });

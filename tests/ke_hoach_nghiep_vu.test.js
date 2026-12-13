// v219: kiểm lớp nghiệp vụ + dữ liệu màn Kế hoạch – sử dụng bằng node: số lượt hỏi máy chủ, lọc khoản chi,
// gom phiếu, mã phiếu chống cộng đôi, hoàn tác, mục A.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('ke_hoach/nghiep_vu.js');
  const DONG = [
    { id: 1, thu_tu: 1, stt: 'B', hang_muc: 'TỔNG THU', cap: 0, kh_nam: 9e9 },
    { id: 2, thu_tu: 2, stt: 'A', hang_muc: 'KHÁM', cap: 1 },
    { id: 3, thu_tu: 3, stt: '1', hang_muc: 'Lần khám', cap: 2, dvt: 'Lần', thang: [10, 20], thang_dv: [1, null], kh_nam: 1000 },
    { id: 4, thu_tu: 4, stt: 'II', hang_muc: 'CHI THƯỜNG XUYÊN', cap: 1, kh_nam: 5e9 },
    { id: 5, thu_tu: 5, stt: '5', hang_muc: 'Điện thoại', cap: 2, kh_nam: 1e8 },
    { id: 6, thu_tu: 6, stt: '5.1', hang_muc: 'Điện thoại bàn', cap: 3, kh_nam: 6e7, thang: [1e6, 2e6, 0], cap_nhat: '2026-11-12T01:00:00Z' },
    { id: 7, thu_tu: 7, stt: '6', hang_muc: 'Văn phòng phẩm', cap: 2, kh_nam: 2e7, thang: [3e6], ghi_chu: 'dự kiến' },
    { id: 8, thu_tu: 8, stt: 'D', hang_muc: 'THU-CHI', cap: 0 }];
  const may = (tl, fn) => { const sb = sbGia(tl); sb.functions = { invoke: async (ten, o) => { sb.goi.push({ loai: 'fn', ten, p: o.body }); return fn(ten, o.body); } };
    sb.storage = { from: kho => ({ upload: async (d, f, o) => { sb.goi.push({ loai: 'up', kho, d, o }); return { error: null }; } }) }; MC.datMayChu(sb); return sb; };
  const THIEU = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.ke_hoach_mo' } };

  console.log('Mở màn');
  let sb = may({ 'rpc:ke_hoach_mo': { data: { nhap_tc: true, dong: DONG }, error: null } });
  await NV.mo();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'ke_hoach_mo' && NV.S.nhapTC && NV.S.dong.length === 8, 'mở màn 1 lượt ke_hoach_mo (dòng + quyền nhập)');
  sb = may({ 'rpc:ke_hoach_mo': THIEU, 'from:kh_dong': { data: DONG, error: null }, 'rpc:nhap_tai_chinh': { data: false, error: null } });
  await NV.mo();
  kiem(sb.goi.map(g => g.ten).join() === 'ke_hoach_mo,kh_dong,nhap_tai_chinh' && !NV.S.nhapTC && NV.S.dong.length === 8, 'máy chủ chưa có hàm gộp thì lùi về 2 câu cũ');
  sb = may({ 'rpc:ke_hoach_mo': { data: null, error: { message: 'permission denied' } } });
  let loi = ''; try { await NV.mo(); } catch (e) { loi = e.message; }
  kiem(loi === 'permission denied' && sb.goi.length === 1, 'lỗi khác thì báo lên, không lùi bừa');

  console.log('Lọc, tính');
  NV.S.dong = DONG;
  const ds = NV.dsNhap();
  kiem(ds.map(r => r.id).join() === '6,7', 'khoản nhập chi: chỉ khoản lá giữa nhóm II và mục D (bỏ dòng cha 5, bỏ số đếm)');
  kiem(NV.dsMucA().map(r => r.id).join() === '3', 'mục A: chỉ dòng đơn vị Lần/Lượt');
  kiem(NV.cha(DONG[5]) === 'Điện thoại' && NV.cha(DONG[6]) === 'CHI THƯỜNG XUYÊN', 'tên nhóm cha: dòng cấp 2 cùng số đầu, không có thì nhóm cấp 1');
  kiem(NV.locNhap(ds, 'dien thoai').length === 1 && NV.locNhap(ds, '').length === 2, 'tìm khoản chi không cần gõ dấu');
  kiem(NV.chiTheoThang().slice(0, 2).join() === '1000000,2000000', 'biểu đồ: bỏ số đếm và khoản dự kiến');
  kiem(NV.daDung(DONG[5]) === 3e6 && NV.ty(3e6, 6e7) === 5, 'đã dùng = tổng các tháng khi chưa có số năm');
  kiem(NV.tongNam(DONG[2]) === 31, 'mục A cả năm = BHYT + dịch vụ');
  kiem(NV.capNhatLuc() === '2026-11-12T01:00:00Z', 'giờ cập nhật = dòng mới nhất');
  kiem(NV.kieuTep('a.DOCX', '') === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && NV.kieuTep('x.bin', 'image/png') === 'image/png' && NV.kieuTep('x.exe', '') === '', 'suy kiểu tệp từ đuôi tên, từ chối kiểu lạ');
  kiem(/^[\w-]{8,}\/phi_u s_ 1\.pdf$/.test(NV.duongDanTep('phiếu số 1.pdf')) && NV.duongDanTep('../x/a').split('/').length === 2, 'đường dẫn trên kho có mã ngẫu nhiên + tên tệp sạch (bỏ dấu, bỏ /)');
  kiem(NV.chiaNghin('1800000') === '1.800.000' && NV.chiSo('0012.000đ') === '12000', 'chia dấu hàng nghìn, đọc lại số');

  console.log('Gom và ghi phiếu');
  kiem(NV.kiemGhi([], null, 0) === 'Thả hồ sơ hoặc nhập số tiền', 'chưa có gì thì không gửi');
  kiem(NV.kiemGhi([], null, 5) === 'Chọn khoản chi cho số nhập tay', 'số nhập tay phải có khoản');
  kiem(/chưa có số tiền/.test(NV.kiemGhi([{ up: 'ok', ia: 'ok', so: 0, muc: 6 }], 6, 0)), 'hồ sơ chưa có số tiền thì chặn');
  kiem(/Đợi hồ sơ/.test(NV.kiemGhi([{ up: 'dang' }], 6, 0)), 'đang tải hồ sơ thì chặn');
  const F = [{ name: 'a.pdf', so: 100, tam: 't1', muc: 6, thang: 2, up: 'ok', ia: 'ok' }, { name: 'b.pdf', so: 50, tam: 't2', muc: null, thang: null, up: 'ok', ia: 'khong' }];
  const G = NV.gomPhieu(F, 7, 3, 25, 'phiếu 9');
  kiem(G.length === 2 && G[0].k === '6|2' && G[0].tong === 100 && G[1].k === '7|3' && G[1].tong === 75 && G[1].items[1].ghi_chu === 'phiếu 9', 'gom theo (khoản, tháng): hồ sơ tự xếp + số nhập tay vào khoản đang chọn');
  let lan = 0;
  sb = may({}, (ten, b) => { lan++; if (lan === 2) return { data: null, error: { message: 'Failed to fetch' } }; return { data: { ok: true, rq: b.rq, links: ['x'] }, error: null }; });
  const rqs = new Map();
  let kq = await NV.ghiPhieu(G, rqs);
  kiem(kq.xong.length === 1 && /bấm lại: hệ thống không ghi trùng/.test(kq.loi) && kq.vua.rqs.length === 1, 'mất mạng giữa chừng: báo đã ghi 1/2, dặn bấm lại');
  const rq2 = rqs.get('7|3');
  kq = await NV.ghiPhieu(G, rqs);
  const p = sb.goi.filter(g => g.loai === 'fn').map(g => g.p);
  kiem(p[1].rq === rq2 && p[3].rq === rq2 && p[0].rq === p[2].rq, 'bấm lại dùng đúng mã phiếu cũ → máy chủ không cộng đôi');
  sb = may({}, () => ({ data: { loi: 'Mã phiếu đã dùng cho khoản khác' }, error: null }));
  kq = await NV.ghiPhieu([G[0]], rqs);
  kiem(/Mã phiếu/.test(kq.loi) && !rqs.has('6|2') && !/bấm lại/.test(kq.loi), 'máy chủ chê mã phiếu thì bỏ mã đó, lần sau tạo mã mới');
  kiem(NV.tomTatPhieu([G[1]]) === '• 6 Văn phòng phẩm · T3: 50 + 25 = 75 đ', 'tóm tắt để người dùng xác nhận trước khi ghi');

  console.log('Hoàn tác, mục A, hồ sơ');
  sb = may({}, (t, b) => b.rq === 'r2' ? { data: { loi: 'Phiếu đã quá hạn hoàn tác' }, error: null } : { data: { ok: true }, error: null });
  kiem(await NV.hoanTac({ rqs: ['r1', 'r2', 'r3'] }) === 'Phiếu đã quá hạn hoàn tác' && sb.goi.length === 2, 'hoàn tác dừng ở phiếu đầu tiên bị từ chối');
  sb = may({ 'from:kh_dong': { data: DONG, error: null } }, (t, b) => b.id === 3 ? { data: { ok: true }, error: null } : { data: null, error: { message: 'x' } });
  const la = await NV.luuMucA([{ r: DONG[2], bhyt: '12', dv: '' }], 4);
  const f0 = sb.goi.find(g => g.loai === 'fn');
  kiem(la.length === 0 && f0.p.action === 'dat' && f0.p.bhyt === 12 && f0.p.dv === null && f0.p.thang === 4 && sb.goi.filter(g => g.ten === 'kh_dong').length === 1, 'mục A: đặt đè (ô trống gửi null), xong đọc lại 1 lượt');
  sb = may({}, (t, b) => b.action === 'doc' ? { data: { tam: 'tm', best: 1800000, cands: [1800000, 180000], khop: true }, error: null } : null);
  const hs = await NV.guiHoSo({ tep: { size: 1 }, ten: 'phieu.png', mime: 'image/png', b64_doc: 'AA', mime_doc: 'image/png' });
  const up = sb.goi.find(g => g.loai === 'up'), dc = sb.goi.find(g => g.loai === 'fn');
  kiem(up.kho === 'ho-so-chi' && up.o.contentType === 'image/png' && dc.p.duong_dan === up.d && hs.cands.join() === '1800000,180000' && hs.khop, 'hồ sơ: lên kho trước, máy chủ đọc theo đường dẫn, gợi ý không trùng');
  sb = may({}, () => ({ data: { id: 99, so: 5 }, error: null }));
  const pl = await NV.phanLoai(ds, { text_doc: 'x' });
  kiem(pl.id === null && pl.so === 5, 'AI trả mã khoản không có trong danh sách thì bỏ, chỉ giữ số tiền');
  ket('ke_hoach_nghiep_vu');
})();

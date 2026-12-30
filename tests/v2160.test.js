// 2.16.0: phân hệ Chấm công. Kiểm lớp nghiệp vụ bằng node (số công so với bảng mẫu tháng 10/2026), lớp dữ liệu
// (đúng 1 lượt hỏi mỗi thao tác), tệp Excel dựng ra đọc lại được, và kiểm tĩnh tệp SQL.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));

const KH = [['X', 'lam', 1, 1, 1, 1, 0, false, 0, false], ['T', 'truc', 1, 2, 1, 3, 0, false, 0, false], ['I', 'truc', 1, 2, 1, 3, 0, false, 0, false],
  ['TC', 'truc', 1, 2, 2, 3, 0, false, 0, false], ['TP', 'truc', 0, 1, 1, 1, 1, false, 0, false], ['B', 'bu', 1, 0, 0, 0, 0, false, 0, false],
  ['B1/2', 'bu', 1, 0, 0, 0, 0, false, 0, false], ['P', 'nghi', 0, 0, 0, 0, 0, true, 0, false], ['Ô', 'nghi', 0, 0, 0, 0, 0, false, 1, true],
  ['KL', 'nghi', 0, 0, 0, 0, 0, false, 1, true]]
  .map(([ma, loai, a, b, c, d, lb, pn, tru, vang], i) => ({ ma, ten: ma, loai, cong_thuong: a, cong_t7: b, cong_cn: c, cong_le: d, cong_lan_banh: lb, la_phep_nam: pn, tru_chuyen_can: tru, tinh_vang: vang, thu_tu: i, hoat_dong: true }));
const DM = { ky_hieu: KH, nhom: [{ ma: 'truc_24', ten: 'Trực 24/24', so_ngay_tuan: 7 }, { ma: 'truc_12', ten: 'Trực 12/24', so_ngay_tuan: 7 }, { ma: 'hanh_chinh', ten: 'Hành chính', so_ngay_tuan: 5 }, { ma: 'tai_xe', ten: 'Tài xế', so_ngay_tuan: 7 }],
  nhom_ky_hieu: [{ nhom_cong_ma: 'truc_12', ky_hieu_ma: 'B', cong_thuong: 0, cong_t7: 0, cong_cn: 0, cong_le: 0 }],
  hang: [[7, 'A', 93], [7, 'B', 89], [7, 'C', 85], [7, 'KK', 81], [5, 'A', 89], [5, 'B', 85], [5, 'C', 80], [5, 'KK', 75]].map(([s, h, d]) => ({ so_ngay_tuan: s, hang: h, diem_tu: d })),
  tham_so: { gio_mot_cong: 8, he_so_lam_them_thuong: 1.5, he_so_lam_them_cuoi_tuan: 2, he_so_lam_them_le: 3, don_gia_gio_hop_dong: 60000, diem_chap_hanh: 20, diem_chuyen_mon: 50, diem_chuyen_can: 30, ngay_vang_khong_xep_loai: 14 },
  tham_so_ds: [] };
const ngay = i => '2026-10-' + String(i).padStart(2, '0');
const dong = (id, chuoi, phien) => chuoi.split(',').map((k, i) => k ? { n: id, d: ngay(i + 1), k, p: ['T', 'I', 'TC', 'TP'].includes(k) ? phien : null } : null).filter(Boolean);
// Bảng mẫu khoa Nội, Ngoại tháng 10/2026 (đọc từ file của khoa): Lộc 25 công 8 phiên; Diệu Anh 25 công 10 phiên (B2 = B).
const LOC = 'X,T,,,X,X,T,B,X,,T,B,X,T,B,X,,,T,B,X,X,T,,,X,T,B,X,X,T', ANH = 'T,B,,,T,B,X,X,T,,,X,T,B,X,T,,,T,B,X,T,B,,T,B,T,B,X,B,T';
const BANG = () => ({ bang: { id: 'b1', thang: '2026-10-01', den: '2026-10-31', trang_thai: 'dang_cham' }, khoa: { id: 'k1', ten: 'KHOA NỘI', loai: 'khoa' }, quyen: { cham: true, xac_nhan: false, toan_vien: false, ngay_le: false },
  nguoi: [{ id: 'loc', ho_ten: 'Nguyễn Đắc Lộc', nhom_cong: 'truc_24', trong_khoa: true }, { id: 'anh', ho_ten: 'Dư Ngọc Diệu Anh', nhom_cong: 'truc_24', trong_khoa: true },
    { id: 'cc', ho_ten: 'ĐD Cấp cứu', nhom_cong: 'truc_12', trong_khoa: true }, { id: 'tx', ho_ten: 'Tài xế', nhom_cong: 'tai_xe', trong_khoa: true },
    { id: 'hd', ho_ten: 'BS hợp đồng', nhom_cong: 'hanh_chinh', cham_theo_gio: true, trong_khoa: true }, { id: 'om', ho_ten: 'Nghỉ ốm', nhom_cong: 'hanh_chinh', trong_khoa: true }],
  o: [...dong('loc', LOC, '24'), ...dong('anh', ANH, '24'),
    { n: 'cc', d: ngay(1), k: 'T', p: '12' }, { n: 'cc', d: ngay(2), k: 'B' }, { n: 'cc', d: ngay(3), k: 'T', p: '12' },
    { n: 'tx', d: ngay(3), k: 'TC', p: '24' }, { n: 'tx', d: ngay(4), k: 'TC', p: '24' }, { n: 'tx', d: ngay(5), k: 'TP', p: 'nv' }, { n: 'tx', d: ngay(6), k: 'TP', p: 'nv', l: true },
    { n: 'loc', d: ngay(31), k: 'X', p: 'nv' },
    { n: 'hd', d: ngay(1), k: 'X', g: 7.5 }, { n: 'hd', d: ngay(2), k: 'X', g: 7.5 }, { n: 'hd', d: ngay(5), g: 4 },
    ...Array.from({ length: 14 }, (_, i) => ({ n: 'om', d: ngay(i + 1), k: 'Ô' })), { n: 'om', d: ngay(20), k: 'P' }],
  lam_them: [8, 12, 15, 20, 28].map(i => ({ n: 'loc', d: ngay(i), g: 3.5 })).concat([{ n: 'anh', d: ngay(3), g: 8 }, { n: 'anh', d: ngay(5), g: 8 }]),
  abc: [{ n: 'loc', ch: 20, cm: 50 }, { n: 'anh', ch: 18, cm: 40 }, { n: 'om', ch: 20, cm: 50 }], ngay_le: [], dm: DM });

(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('cham_cong/nghiep_vu.js');
  console.log('Số công theo bảng mẫu');
  // Lộc: bỏ ô XNV ngày 31 khi so mẫu (ngày 31 là T trong mẫu)
  const r0 = BANG(); r0.o = r0.o.filter(x => !(x.n === 'loc' && x.d === ngay(31) && x.k === 'X'));
  const S0 = NV.dungBang(r0), nd = id => S0.nguoi.find(n => n.id === id);
  const tl = NV.tongNguoi(S0, nd('loc')), ta = NV.tongNguoi(S0, nd('anh'));
  kiem(tl.cong === 25 && tl.p24 === 8, 'khoa Nội T10, anh Lộc: 25 công, 8 phiên 24/24 như bảng mẫu (T7 = 2, CN = 1 + bù thứ Hai hưởng công)');
  kiem(ta.cong === 25 && ta.p24 === 10, 'khoa Ngoại T10, chị Diệu Anh: 25 công, 10 phiên như bảng mẫu');
  const S = NV.dungBang(BANG()), n = id => S.nguoi.find(x => x.id === id);
  const tc = NV.tongNguoi(S, n('cc'));
  kiem(tc.cong === 3 && tc.p12 === 2, 'ĐD Cấp cứu 12/24: trực thứ Năm 1 + bù thứ Sáu 0 + trực thứ Bảy 2 = 3 công, 2 phiên 12/24');
  const tx = NV.tongNguoi(S, n('tx'));
  kiem(tx.cong === 2 + 2 + 0 + 1 && tx.p24 === 2 && tx.nv === 2 && tx.lanBanh === 1, 'tài xế: trực chính T7 2, CN 2; trực phụ ngày thường không lăn bánh 0, có lăn bánh 1');
  const ttl = NV.tongNguoi(S, n('loc'));
  kiem(ttl.nv === 1 && NV.chuO(S.o['loc|' + ngay(31)], n('loc')) === 'XNV', 'X kèm trực ngoại viện hiện XNV, đếm vào cột NV');
  kiem(NV.chuO({ k: 'B', p: 'nv' }) === 'BT' && NV.chuO({ k: 'X', p: '24' }) === 'XT' && NV.chuO({ k: 'T', p: '24' }) === 'T' && NV.chuO({ p: 'nv' }) === 'NV', 'ô ghép: BT, XT, T, trực ngoại viện ngày nghỉ');
  const th = NV.tongNguoi(S, n('hd'));
  kiem(th.gio === 19 && th.cong === 0 && th.tienGio === 19 * 60000 && NV.chuO(S.o['hd|' + ngay(1)], n('hd')) === '7,5', 'bác sĩ hợp đồng chấm theo giờ: 19 giờ × 60.000, không tính công, ô hiện số giờ');
  console.log('Làm thêm giờ');
  const l1 = NV.lamThemNguoi(S, n('loc')), l2 = NV.lamThemNguoi(S, n('anh'));
  kiem(l1.gio === 17.5 && l1.cong === 3.2, '17,5 giờ ngày thường × 150% ÷ 8 = 3,2 công (như bảng mẫu khoa Nội)');
  kiem(l2.gio === 16 && l2.cong === 2 + 1.5, '8 giờ thứ Bảy × 200% + 8 giờ thứ Hai × 150% = 3,5 công');
  const S2 = NV.dungBang(Object.assign(BANG(), { ngay_le: [{ ngay: ngay(5), ten: 'Lễ thử' }] }));
  kiem(NV.lamThemNguoi(S2, S2.nguoi.find(x => x.id === 'anh')).cong === 2 + 3, 'ngày lễ làm thêm × 300%');
  kiem(S2.ngay[4].loai === 'le' && S2.ngay[2].loai === 't7' && S2.ngay[3].loai === 'cn' && S2.ngay[0].loai === 'thuong', 'loại ngày: thường, T7, CN tự tính; lễ theo danh mục');
  kiem(NV.tongNguoi(S2, S2.nguoi.find(x => x.id === 'tx')).cong === 2 + 2 + 1 + 1, 'trực phụ tài xế ngày lễ: 1 công, lăn bánh +1 (ngày 6 vẫn ngày thường)');
  console.log('Xét ABC');
  // 3.0.1: có ca trực (hoặc tài xế) chuyên cần 30; hành chính = số ngày đi làm, ngày phép tính như đi làm, ngày ốm không tính; tổng tối đa 100.
  const a1 = NV.abcNguoi(S, n('loc'));
  kiem(a1.chuyenCan === 30 && a1.tong === 100 && a1.hang === 'A', 'người có ca trực: chuyên cần 30, 20 + 50 + 30, hạng A');
  const a2 = NV.abcNguoi(S, n('anh')), c2 = NV.tongNguoi(S, n('anh')).cong;
  kiem(a2.tong === 58 + 30 && a2.hang === (a2.tong >= 93 ? 'A' : a2.tong >= 89 ? 'B' : a2.tong >= 85 ? 'C' : a2.tong >= 81 ? 'KK' : 'Không xét'), 'khoa có trực: hạng theo ngưỡng 6–7 ngày (A 93, B 89, C 85, KK 81)');
  const a3 = NV.abcNguoi(S, n('om'));
  kiem(a3.chuyenCan === 1 && a3.hang === 'Không xét', 'hành chính nghỉ ốm 14 ngày, 1 ngày phép: chuyên cần 1 (ngày phép), không xét');
  kiem(NV.abcNguoi(S, n('tx')).chuyenCan === 30, 'tài xế: chuyên cần 30');
  const Sx = NV.dungBang(Object.assign(BANG(), { o: [{ n: 'tx', d: ngay(9), k: 'Ô' }, { n: 'tx', d: ngay(10), k: 'P' }, { n: 'tx', d: ngay(11), k: 'KL' },
    ...Array.from({ length: 31 }, (_, i) => ({ n: 'om', d: ngay(i + 1), k: 'X' }))], abc: [] }));
  kiem(NV.abcNguoi(Sx, Sx.nguoi.find(x => x.id === 'om')).chuyenCan === 30, 'hành chính đi làm 31 ngày: chuyên cần tối đa 30');
  kiem(NV.abcNguoi(Sx, Sx.nguoi.find(x => x.id === 'tx')).chuyenCan === 30, 'tài xế có ngày ốm, không lương: vẫn 30');
  const Sh = NV.dungBang(Object.assign(BANG(), { o: [...Array.from({ length: 20 }, (_, i) => ({ n: 'om', d: ngay(i + 1), k: 'X' })),
    { n: 'om', d: ngay(21), k: 'P' }, { n: 'om', d: ngay(22), k: 'P' }, { n: 'om', d: ngay(23), k: 'Ô' }], abc: [] }));
  kiem(NV.abcNguoi(Sh, Sh.nguoi.find(x => x.id === 'om')).chuyenCan === 22, 'hành chính 20 ngày làm + 2 ngày phép + 1 ngày ốm: chuyên cần 22');
  kiem(NV.abcNguoi(S, n('tx')).tong === 100 && NV.abcNguoi(S, n('tx')).chapHanh === 20 && NV.abcNguoi(S, n('tx')).chuyenMon === 50, 'chưa chấm điểm: để sẵn 20 và 50 (từ 2.17.0), chuyên cần vẫn tính');
  kiem(NV.kiemDiem(S, 25, 10) && NV.kiemDiem(S, 10, 60) && NV.kiemDiem(S, '19,5', '50') && !NV.kiemDiem(S, '19', '50') && !NV.kiemDiem(S, '0', '0'),
    'điểm Điều 4 số nguyên 0–20 (3.0.1), chuyên môn 50/40/30/20/0');
  console.log('Quyền sửa');
  kiem(NV.suaDuoc(S) && !NV.chamAbcDuoc(S), 'người chấm: sửa ô, không chấm ABC');
  const S3 = NV.dungBang(Object.assign(BANG(), { bang: { id: 'b1', thang: '2026-10-01', den: '2026-10-31', trang_thai: 'da_xac_nhan' }, quyen: { cham: true, xac_nhan: true } }));
  kiem(!NV.suaDuoc(S3) && !NV.chamAbcDuoc(S3), 'bảng đã xác nhận: khóa');
  console.log('Lớp dữ liệu: mỗi thao tác 1 lượt hỏi');
  const sb = sbGia({ 'rpc:bang_cong_mo': { data: BANG(), error: null }, 'rpc:bang_cong_ghi': { data: null, error: null }, 'rpc:bang_cong_ds': { data: { khoa: [] }, error: null },
    'rpc:bang_cong_ghi_lam_them': { data: null, error: null }, 'rpc:bang_cong_ghi_abc': { data: null, error: null } });
  MC.datMayChu(sb);
  const S4 = await NV.moBang('k1', '2026-10-15');
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'bang_cong_mo' && sb.goi[0].p.p_thang === '2026-10-01', 'mở bảng: 1 lượt bang_cong_mo, tháng tính từ ngày 1');
  await NV.ghiNhieuNgay(S4, S4.nguoi[0], [ngay(8), ngay(9)], { ky_hieu: 'P' });
  kiem(sb.goi.length === 2 && sb.goi[1].p.p_o.length === 2 && sb.goi[1].p.p_o[0].ky_hieu === 'P', 'ghi nhiều ngày: 1 lượt bang_cong_ghi');
  const loi = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
  kiem(/chấm theo giờ/.test(await loi(() => NV.ghiO(S4, S4.nguoi[0], ngay(8), { ky_hieu: 'X', so_gio: '5' }))) && sb.goi.length === 2, 'nhập giờ cho người không chấm theo giờ: báo lỗi, không gọi máy chủ');
  kiem(/Ký hiệu/.test(await loi(() => NV.ghiO(S4, S4.nguoi[0], ngay(8), { ky_hieu: 'Z' }))), 'ký hiệu ngoài danh mục: báo lỗi');
  await NV.ghiLamThem(S4, S4.nguoi[0], ngay(8), '3,5');
  kiem(sb.goi[2].ten === 'bang_cong_ghi_lam_them' && sb.goi[2].p.p_o[0].so_gio === 3.5, 'làm thêm: đọc 3,5 giờ');
  kiem(/Điều 4/.test(await loi(() => NV.ghiAbc(S4, [{ nguoi_id: 'loc', chap_hanh: 30 }]))) && sb.goi.length === 3, 'ABC sai điểm: không gọi máy chủ');
  console.log('Xuất Excel');
  const xl = NV.xuatExcel([S]), ch = String.fromCharCode(...xl.slice(0, 4));
  kiem(ch === 'PK\u0003\u0004' && xl[xl.length - 22] === 0x50 && xl[xl.length - 21] === 0x4b, 'tệp .xlsx đúng khung zip');
  const txt = new TextDecoder().decode(xl);
  kiem(/BẢNG CHẤM CÔNG/.test(txt) && /BẢNG CHẤM CÔNG LÀM THÊM GIỜ/.test(txt) && /<sheet name="KHOA NỘI"/.test(txt) && /TRƯỞNG KHOA/.test(txt) && /LẬP BẢNG/.test(txt), 'có trang chấm công, trang làm thêm giờ, chỗ ký trưởng khoa, lập bảng');
  const t = NV.trangChamCong(S), h1 = t.rows[4].map(c => c && c.v), h2 = t.rows[5].map(c => c && c.v);
  kiem(h1[0] === 'TT' && h1[1] === 'HỌ TÊN' && h1[2] === 1 && h1.includes('SỐ CÔNG') && h1.includes('C. TRỰC') && h1.includes('P') && h1.includes('XÉT ABC') && h2.includes('24/24') && h2.includes('12/24') && h2.includes('NV'), 'tiêu đề theo mẫu bảng chấm công: TT, Họ tên, ngày, Số công, Trực 24/24, 12/24, NV, P, Xét ABC');
  // CRC từng tệp trong zip khớp nội dung (đọc lại được bằng Excel)
  const dv = new DataView(xl.buffer); let p = 0, dung = 0, so = 0;
  const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
  while (dv.getUint32(p, true) === 0x04034b50) { const c = dv.getUint32(p + 14, true), n2 = dv.getUint32(p + 18, true), l = dv.getUint16(p + 26, true); so++; if (crc(xl.slice(p + 30 + l, p + 30 + l + n2)) === c) dung++; p += 30 + l + n2; }
  kiem(so === 7 && dung === so, 'zip 7 tệp (2 trang), CRC đúng cả 7');
  console.log('Tháng');
  kiem(NV.thangTruoc('2026-01-15') === '2025-12-01' && NV.thangSau('2026-12-03') === '2027-01-01' && NV.tenThang('2026-10-01') === '10/2026', 'lùi, tiến tháng qua năm');

  console.log('Máy chủ (tệp SQL)');
  const sql = doc('supabase/sql/2.16.0_cham_cong.sql');
  kiem(['T', 'I', 'X', 'B', 'B1/2', 'H', 'P', 'Ô', 'TS', 'PT', 'BX', 'TC', 'TP', 'KL', 'R', 'L'].every(k => sql.includes(`('${k}',`)), 'đủ ký hiệu chuẩn + KL, R, L trong danh mục');
  kiem(/\('T',\s+'Trực',\s+'truc', 1, 2, 1, 3/.test(sql) && /\('TC',\s+'Trực chính \(tài xế\)',\s+'truc', 1, 2, 2, 3/.test(sql) && /\('TP',\s+'Trực phụ \(tài xế\)',\s+'truc', 0, 1, 1, 1, 1/.test(sql), 'công trực: thường 1, T7 2, CN 1, lễ 3; tài xế trực chính CN 2; trực phụ lăn bánh +1');
  kiem(/\('truc_12', 'B', 0, 0, 0, 0\)/.test(sql), 'trực 12/24 (ĐD Cấp cứu, hộ sinh Sản): ngày bù không hưởng công');
  kiem(/\('sieu_am', 0, null, 'nv'/.test(sql) && /\('kt_ngoai', null, null, 'nv'/.test(sql), 'siêu âm (bác sĩ) và KT Ngoại bó bột: trực ngoại viện');
  kiem(/\('phep_nam', 'P'\), \('om', 'Ô'\), \('viec_rieng', 'R'\), \('khong_luong', 'KL'\)/.test(sql) && /d\.trang_thai = 'da_duyet'/.test(sql), 'lấy ký hiệu nghỉ từ đơn nghỉ đã duyệt');
  kiem(/delete from bang_cong_o where bang_cong_id = p_bang and nguon = 'tu_dong'/.test(sql) && /v_b\.trang_thai <> 'dang_cham' then return/.test(sql), 'tính lại chỉ ô tự động, không đụng ô sửa tay, bảng đã xác nhận không tính');
  kiem(/when g\.lam and coalesce\(h\.co_bu, false\) then 'B'/.test(sql) && /g\.ngay - 1/.test(sql), 'ngày làm việc sau ca trực có bù: B');
  kiem(!/alter table public\.nguoi_dung/.test(sql), 'không thêm cột vào nguoi_dung (phân hệ riêng)');
  kiem((sql.match(/enable row level security/g) || []).length === 1 && /revoke all on public\.%I from public, anon, authenticated/.test(sql), 'mọi bảng bật RLS, khóa đọc ghi trực tiếp');
  kiem(/'cham_cong', 'Chấm công', '[^']+', true\)/.test(sql) && /'dieu_duong_truong_khoa', 'truong_phong', 'phu_trach_phong'\]\) c/.test(sql), 'quyền Chấm công theo khoa, mặc định điều dưỡng trưởng khoa');
  kiem(/when 'PHÒNG TCKT' then 'cham_cong_toan_vien' when 'PHÒNG TCHC' then 'ngay_le_cong'/.test(sql), 'TCKT xem toàn viện, TCHC nhập ngày lễ');
  kiem(/if p_vai = 'xac_nhan' and not/.test(sql) && /Bảng công đã xác nhận, muốn sửa thì mở lại/.test(sql), 'chỉ trưởng khoa xác nhận, chấm ABC; bảng xác nhận thì khóa');
  kiem(/-- HOÀN TÁC/.test(sql) && /drop table public\.bang_cong_abc/.test(sql) && /Phần 5: chạy thử đạt/.test(sql), 'có chạy thử tự lùi và HOÀN TÁC');
  kiem(!/khan|, true\);\s*$/m.test(sql.split('bang_cong_xac_nhan')[1].split('end $f$')[0]), 'thông báo xác nhận bảng công gửi thường, không Khẩn');
  const b = doc('supabase/sql/2.16.0b_index_dm_ca_cong.sql');
  kiem(/create index dm_ca_cong_ky_hieu_ma_idx on public\.dm_ca_cong\(ky_hieu_ma\)/.test(sql) && /create index if not exists dm_ca_cong_ky_hieu_ma_idx/.test(b) && /HOÀN TÁC/.test(b), 'khóa ngoại dm_ca_cong.ky_hieu_ma có index (kiem_thu A7), 2.16.0b chạy lại không lỗi');
  console.log('Màn hình');
  const g = doc('src/cham_cong/giao_dien.js'), tk = doc('src/tai_khoan/giao_dien.js'), kg = doc('src/khung/giao_dien.js');
  kiem(/'Chấm công'/.test(tk) && /veTab\('cc'\)/.test(tk) && /cc:\(\)=>mo\(\['chamcong\.js'\]/.test(kg) && /tab==='cc'&&!thayChamCong\(me\)/.test(kg), 'mở từ Chức năng, chặn người không có quyền');
  kiem(!/hướng dẫn|Bấm vào|Chạm vào|Mẹo/i.test(g), 'không có dòng hướng dẫn trên màn');
  kiem(/'chamcong\.min\.js'/.test(doc('sw.js')), 'service worker giữ chamcong.min.js');
  { const [a, b] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.\d+'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && b >= 16), 'phiên bản từ 2.16.0'); }
  ket('v2160 phân hệ Chấm công');
})().catch(e => { console.error(e); process.exit(1); });

// 2.17.0: tách đội hộ lý thuê ngoài khỏi phòng TCHC; quyền Chấm điểm ABC riêng, ABC chỉ của khoa/phòng mình,
// trang Xét ABC trong tệp Excel để trình ký; chỉ trưởng khoa/phòng mở lại bảng đã xác nhận.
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
  const NV = await src('cham_cong/nghiep_vu.js');
  const mo = (quyen, tt = 'dang_cham') => NV.dungBang(Object.assign(BANG(), { quyen, bang: { id: 'b1', thang: '2026-10-01', den: '2026-10-31', trang_thai: tt },
    abc: [{ n: 'loc', ch: 20, cm: 50 }] }));
  console.log('Quyền trên bảng công');
  const thao = mo({ cham: true, xac_nhan: false, abc: true, xem_abc: true, toan_vien: false, ngay_le: true });
  kiem(NV.suaDuoc(thao) && NV.chamAbcDuoc(thao) && NV.xemAbc(thao), 'người được giao (chị Thảo, phòng TCHC): chấm công, chấm ABC');
  kiem(!NV.moLaiDuoc(mo(thao.quyen, 'da_xac_nhan')) && !NV.chamAbcDuoc(mo(thao.quyen, 'da_xac_nhan')), 'bảng đã xác nhận: khóa, người được giao không mở lại');
  const tv = mo({ cham: false, xac_nhan: false, abc: false, xem_abc: false, toan_vien: true, ngay_le: true }, 'da_xac_nhan');
  kiem(!NV.xemAbc(tv) && !NV.chamAbcDuoc(tv) && !NV.moLaiDuoc(tv) && !NV.suaDuoc(tv), 'chấm công toàn viện ở khoa khác: chỉ xem bảng công, không thấy ABC, không mở lại');
  const tk = mo({ cham: true, xac_nhan: true, abc: true, xem_abc: true, toan_vien: false }, 'da_xac_nhan');
  kiem(NV.moLaiDuoc(tk) && !NV.moLaiDuoc(mo(tk.quyen)), 'trưởng khoa/phòng: mở lại bảng đã xác nhận');
  kiem(NV.chamAbcDuoc(mo({ cham: false, xac_nhan: true })) && !NV.chamAbcDuoc(mo({ cham: true, xac_nhan: false })) && NV.xemAbc(mo({ cham: true })),
    'máy chủ cũ chưa gửi quyền ABC: như 2.16.0 (trưởng khoa chấm ABC)');
  console.log('Tệp Excel');
  const txt = x => new TextDecoder().decode(x);
  const t1 = txt(NV.xuatExcel([thao])), t2 = txt(NV.xuatExcel([mo({ cham: false, xac_nhan: false, abc: false, xem_abc: false, toan_vien: true })]));
  kiem(/<sheet name="ABC KHOA NỘI"/.test(t1) && /BẢNG CHẤM ĐIỂM THI ĐUA VÀ XẾP HẠNG A, B, C, K THÁNG/.test(t1), 'người của khoa/phòng: có trang Xét ABC để trình ký');
  kiem(!/<sheet name="ABC /.test(t2) && !/BẢNG CHẤM ĐIỂM THI ĐUA/.test(t2), 'xuất toàn viện: không có trang ABC khoa khác');
  // Theo mẫu "Bảng chấm điểm thi đua và xếp hạng A, B, C, K" (QĐ 440): nhóm 6–7 ngày / 5 ngày, Điều 4, 6, 5 (5 mức), Điều 12, 13, tổng, hạng, ký tên.
  const a = NV.trangAbc(thao), cot = a.rows.flat().filter(Boolean).map(c => String(c.v)), loc = a.rows.find(r => r[1] && r[1].v === 'Nguyễn Đắc Lộc');
  kiem(['TT', 'HỌ VÀ TÊN', 'Mã số nhân viên', 'Tổng số điểm', 'XẾP HẠNG', 'Cá nhân ký tên'].every(x => cot.includes(x))
    && cot.some(x => /^Điều 4/.test(x)) && cot.some(x => /^Điều 6/.test(x)) && cot.some(x => /^Điều 5/.test(x)) && cot.some(x => /^Điều 12/.test(x)) && cot.some(x => /^Điều 13/.test(x)),
    'trang ABC đủ cột như mẫu: mã số, Điều 4, 6, 5, 12, 13, tổng, hạng, ký tên');
  kiem(cot.some(x => /^I\/$/.test(x)) && cot.some(x => /6-7 ngày/.test(x)) && cot.some(x => /A từ 93 điểm trở lên/.test(x)), 'nhóm 6–7 ngày/tuần với ngưỡng hạng của nhóm');
  const aL = NV.abcNguoi(thao, thao.nguoi.find(x => x.id === 'loc'));
  kiem(loc && loc[3].v === aL.chapHanh && loc[4].v === aL.chuyenCan && loc[5].v === 50 && loc[15].v === aL.tong && loc.slice(16, 21).some(c => c && c.v === aL.hang),
    'điểm trong trang ABC khớp màn Xét ABC (chuyên môn 50 đánh vào cột 100%)');
  kiem(cot.includes('GIÁM ĐỐC') && cot.includes('NGƯỜI LẬP BẢNG') && cot.includes('KHOA NỘI'), 'trang ABC có chỗ ký giám đốc, khoa/phòng, người lập bảng');
  const mac = NV.abcNguoi(thao, thao.nguoi.find(x => x.id === 'anh'));
  kiem(mac.chapHanh === 20 && mac.chuyenMon === 50, 'chưa chấm: thực hiện nhiệm vụ để sẵn 20, hoàn thành nhiệm vụ để sẵn 50');
  console.log('Màn hình');
  const g = doc('src/cham_cong/giao_dien.js');
  kiem(/k !== 'abc' \|\| NV\.xemAbc\(S\)/.test(g) && /NV\.moLaiDuoc\(S\)/.test(g) && !/q\.xac_nhan \|\| q\.toan_vien/.test(g), 'thẻ Xét ABC chỉ hiện khi được xem; nút Mở lại chỉ trưởng khoa/phòng');
  console.log('Máy chủ: tách hộ lý');
  const hl = doc('supabase/sql/2.17.0_ho_ly_thue_ngoai.sql');
  kiem(/alter table public\.khoa_phong add column thue_ngoai boolean not null default false/.test(hl) && !/alter table public\.nguoi_dung/.test(hl), 'thuộc tính của đơn vị, không thêm cột vào nguoi_dung');
  kiem(['Bùi Thị Diễm Hương', 'Huỳnh Thị Thu Sương', 'Lâm Phước Hậu', 'Nguyễn Ngọc Thảo Trang', 'Nguyễn Thị Ngọc Lan'].every(t => hl.includes(`'${t}'`)) && /if v_n <> 5 then raise exception/.test(hl), 'chuyển đúng 5 người, sai số người thì dừng');
  kiem(/select id, ten from khoa_phong where not thue_ngoai order by ten/.test(hl) && /from \(select kp\.id, kp\.ten from khoa_phong kp\) k\)/.test(hl), 'giao việc, phát tin không thấy đơn vị; màn Người dùng vẫn thấy');
  kiem(/Không giao việc cho đơn vị thuê ngoài/.test(hl) && /not coalesce\(k\.thue_ngoai, false\)/.test(hl), 'không có trong danh sách người nhận việc, máy chủ chặn giao việc');
  kiem(/and not exists \(select 1 from khoa_phong k where k\.id = n\.khoa_phong_id and k\.thue_ngoai\)/.test(hl), 'không nhận tin phát');
  kiem(/and not k\.thue_ngoai and \(v_tv/.test(hl) && /Đơn vị thuê ngoài không chấm công trên app/.test(hl), 'không có trong chấm công');
  kiem(!/lich_truc_mo|ds_nguoi_truc\(\)/.test(hl.split('-- ===== Phần 3')[1].split('-- ===== Phần 4')[0]), 'không đụng lịch trực');
  kiem(/sao_luu_ho_ly_2170/.test(hl) && /sao_luu_cong_2170/.test(hl) && /-- HOÀN TÁC/.test(hl) && /Phần 4: chạy thử đạt/.test(hl), 'sao lưu khoa cũ, dòng bảng công; chạy thử tự lùi; HOÀN TÁC');
  console.log('Máy chủ: quyền ABC');
  const q = doc('supabase/sql/2.17.0_quyen_abc.sql');
  kiem(/select 'cham_abc', 'Chấm điểm ABC', '[^']+', true, q\.thu_tu/.test(q), 'quyền Chấm điểm ABC theo khoa/phòng');
  kiem(/'70781c60-f819-4300-be36-78afc7b53af8', '4f89a978-87f3-490b-9f42-0c858e2e3626'/.test(q) && /n\.khoa_phong_id, '2\.17\.0: anh Duy Linh giao chấm điểm ABC/.test(q), 'cấp chị Thảo, chị Thu Hiền, mỗi người khoa/phòng của mình');
  kiem(/kiem_sua_bang_cong\(p_bang, 'abc'\)/.test(q) && /'xem_abc'/.test(q) && /then '\[\]'::jsonb else coalesce/.test(q), 'chấm ABC theo quyền mới; không được xem thì máy chủ không gửi điểm');
  kiem(/if not \(v_q->>'xac_nhan'\)::boolean then raise exception 'Chỉ trưởng khoa\/phòng mở lại bảng công'/.test(q), 'mở lại: chỉ trưởng khoa/phòng');
  kiem(!/xac_nhan_cong', true/.test(q) && /-- HOÀN TÁC/.test(q) && /Phần 4: chạy thử đạt/.test(q), 'không cấp quyền xác nhận; chạy thử tự lùi; HOÀN TÁC');
  console.log('Máy chủ: ký hiệu 1/2, mẫu ABC');
  const m = doc('supabase/sql/2.17.0_abc_mau.sql');
  kiem(/values \('1\/2', 'Nửa công', 'lam', 0\.5, 0\.5, 0\.5, 0\.5,/.test(m), 'ký hiệu 1/2: nửa công mọi loại ngày');
  kiem(/'ma_nv', n\.ma_nv\)/.test(m) && /not in \(50, 40, 30, 20, 0\)/.test(m), 'bảng công gửi mã số nhân viên; điểm chuyên môn chỉ 5 mức');
  kiem(/Chưa chạy 2\.17\.0_quyen_abc\.sql/.test(m) && /-- HOÀN TÁC/.test(m) && /sao_luu_ham_2170c/.test(m), 'đối chiếu trước khi chạy, sao lưu hàm, HOÀN TÁC');
  kiem(NV.kiemDiem(thao, 20, 40) === null && NV.kiemDiem(thao, 20, 45) !== null && NV.kiemDiem(thao, 21, 50) !== null, 'nghiệp vụ: chuyên môn chỉ 50, 40, 30, 20, 0; chấp hành tối đa 20');
  kiem(/data-abc="\$\{id\}\|cm"/.test(g) && /NV\.MUC_CM\.map/.test(g) && !/Trừ chuyên cần/.test(g), 'màn Xét ABC: chuyên môn chọn 5 mức; danh mục ký hiệu bỏ cột trừ chuyên cần');
  console.log('Máy chủ: Ban Giám đốc chấm công ở phòng khác');
  const b = doc('supabase/sql/2.17.0_khoa_cham_cong.sql');
  kiem(/add column khoa_cham_cong_id uuid references public\.khoa_phong\(id\)/.test(b) && /create function public\.khoa_cham_cong\(p_nguoi uuid\)/.test(b), 'cột khoa chấm công, hàm khoa_cham_cong');
  kiem(/\('Bùi Minh Quốc', 'PHÒNG KHTH'\), \('Trần Bích Nữ', 'PHÒNG TCKT'\)/.test(b), 'sếp Quốc ở bảng KHTH, sếp Nữ ở bảng TCKT');
  kiem(['tinh_bang_cong(uuid)', 'bang_cong_mo(uuid,date)', 'bang_cong_ghi(uuid,jsonb)', 'bang_cong_ghi_lam_them(uuid,jsonb)', 'bang_cong_ghi_abc(uuid,jsonb)', 'bang_cong_ds(date)']
    .every(f => b.includes("'public." + f + "'")), 'tính, mở, ghi ô, ghi làm thêm, ghi ABC, danh sách bảng đều theo khoa chấm công');
  kiem(/lịch trực T12 có ca của Bùi Minh Quốc mà bảng KHTH không có ô/.test(b) && /-- HOÀN TÁC/.test(b), 'tự kiểm ca trực lãnh đạo lên công ở bảng KHTH; HOÀN TÁC');
  kiem(/public\.khoa_cham_cong(_ngay)?\(n\.id/.test(doc('tools/doi_chieu_cong_lich.sql')), 'đối chiếu công với lịch theo khoa chấm công (3.0.0: theo quá trình công tác ngày đó)');
  { const [x, y] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.\d+'/) || []).slice(1).map(Number); kiem(x > 2 || (x === 2 && y >= 17), 'phiên bản từ 2.17.0'); }
  ket('v2170 tách hộ lý, quyền ABC');
})().catch(e => { console.error(e); process.exit(1); });

// 2.23.1: chuyên cần 30 cho người có ca trực; nghỉ phép chỉ thứ 2 đến thứ 6; vật tư theo khoa ghi trên quyền; kiểm tĩnh tệp SQL.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
const KH = [['X', 1, 1, 1, 1, false], ['T', 1, 2, 2, 3, false], ['B', 1, 0, 0, 0, false], ['P', 0, 0, 0, 0, true]]
  .map(([ma, a, b, c, d, pn], i) => ({ ma, ten: ma, loai: 'lam', cong_thuong: a, cong_t7: b, cong_cn: c, cong_le: d, cong_lan_banh: 0, la_phep_nam: pn, tru_chuyen_can: 0, tinh_vang: false, thu_tu: i, hoat_dong: true, dung_chung: true }));
const DM = { ky_hieu: KH, nhom: [{ ma: 'truc_12', ten: 'Trực 12/24', so_ngay_tuan: 7 }, { ma: 'hanh_chinh', ten: 'Hành chính', so_ngay_tuan: 5 }], nhom_ky_hieu: [],
  hang: [[7, 'A', 93], [5, 'A', 89]].map(([s, h, d]) => ({ so_ngay_tuan: s, hang: h, diem_tu: d })),
  tham_so: { gio_mot_cong: 8, he_so_lam_them_thuong: 1.5, he_so_lam_them_cuoi_tuan: 2, he_so_lam_them_le: 3, don_gia_gio_hop_dong: 60000, diem_chap_hanh: 20, diem_chuyen_mon: 50, diem_chuyen_can: 30, ngay_vang_khong_xep_loai: 14 }, tham_so_ds: [] };
const ngay = i => '2026-12-' + String(i).padStart(2, '0');
const BANG = () => ({ bang: { id: 'b1', thang: '2026-12-01', den: '2026-12-31', trang_thai: 'dang_cham' }, khoa: { id: 'k1', ten: 'KHOA HSCC', loai: 'khoa' },
  quyen: { cham: true }, nguoi: [{ id: 'dd', ho_ten: 'ĐD trực', nhom_cong: 'truc_12', trong_khoa: true }, { id: 'hc', ho_ten: 'Hành chính', nhom_cong: 'hanh_chinh', trong_khoa: true }],
  o: [1, 4, 7, 10, 13, 16, 19, 22, 25, 28].map(i => ({ n: 'dd', d: ngay(i), k: 'T', p: '12' })).concat([2, 3, 8, 9].map(i => ({ n: 'hc', d: ngay(i), k: 'X' }))),
  lam_them: [], abc: [], ngay_le: [], dm: DM, kh_rieng: [], ca: [], bu: [], khong_bu: [], lech: [], nghi: [] });

(async () => {
  const NV = await src('cham_cong/nghiep_vu.js'), KHV = await src('cham_cong/nghiep_vu_ky_hieu.js');
  const S = NV.dungBang(BANG()), n = id => S.nguoi.find(x => x.id === id);
  console.log('Chuyên cần');
  const a = NV.abcNguoi(S, n('dd')), t = NV.tongNguoi(S, n('dd'));
  kiem(t.cong < 30 && a.chuyenCan === 30, `người có ca trực: chuyên cần 30 dù số công ${t.cong}`);
  kiem(NV.abcNguoi(S, n('hc')).chuyenCan === 4, 'người không trực: chuyên cần vẫn bằng số công tháng (4)');
  console.log('Nghỉ phép chỉ thứ 2 đến thứ 6');
  kiem(KHV.loiKyHieu(S, n('hc'), ngay(5), 'P') === 'Ngày 05/12 là thứ 7, không chấm được P', 'chặn P thứ 7, cùng câu máy chủ');
  kiem(KHV.loiKyHieu(S, n('hc'), ngay(6), 'P') === 'Ngày 06/12 là chủ nhật, không chấm được P', 'chặn P chủ nhật');
  kiem(KHV.loiKyHieu(S, n('hc'), ngay(7), 'P') === null, 'thứ 2 chấm P được');
  kiem(KHV.loiKyHieu(S, n('hc'), ngay(6), 'X') === null, 'chủ nhật vẫn chấm ký hiệu khác được');
  const SL = NV.dungBang(Object.assign(BANG(), { ngay_le: [{ ngay: ngay(24), ten: 'Lễ thử' }] }));
  kiem(KHV.loiKyHieu(SL, SL.nguoi[1], ngay(24), 'P') === 'Ngày 24/12 là ngày lễ, không chấm được P', 'chặn P ngày lễ');
  kiem(!KHV.kyHieuDuoc(S, n('hc'), ngay(6)).some(k => k.ma === 'P') && KHV.kyHieuDuoc(S, n('hc'), ngay(7)).some(k => k.ma === 'P'), 'nút chọn ký hiệu: chủ nhật không có P, thứ 2 có');
  console.log('Tˣ trực 24 giờ');
  const KX = { ma: 'Tˣ', ten: 'Trực 24 giờ', loai: 'truc', cong_thuong: 2, cong_t7: 4, cong_cn: 4, cong_le: 6, cong_lan_banh: 0, la_phep_nam: false, tru_chuyen_can: 0, tinh_vang: false, thu_tu: 9, hoat_dong: true, dung_chung: true, kiem_lich: 'ca' };
  const rx = BANG(); rx.dm = { ...DM, ky_hieu: [...KH, KX] }; rx.ca = [{ n: 'dd', d: ngay(4), k: ['T'] }, { n: 'dd', d: ngay(5), k: ['T'] }];
  const SX = NV.dungBang(rx), dd = SX.nguoi[0];
  kiem(KHV.loiKyHieu(SX, dd, ngay(4), 'Tˣ') === null && /không có ca trực ngày 03\/12/.test(KHV.loiKyHieu(SX, dd, ngay(3), 'Tˣ') || ''), 'Tˣ chỉ chấm được ngày có ca T trên lịch');
  kiem(NV.congO(SX, { k: 'Tˣ' }, dd, 'thuong') === 2 && NV.congO(SX, { k: 'Tˣ' }, dd, 't7') === 4 && NV.congO(SX, { k: 'Tˣ' }, dd, 'le') === 6 && NV.chuO({ k: 'Tˣ', p: '12' }, dd) === 'Tˣ', 'Tˣ: ngày thường 2, thứ 7 4, lễ 6; ô hiện Tˣ');
  console.log('Vật tư theo khoa ghi trên quyền');
  const dl = doc('src/vat_tu/du_lieu.js'), nv = doc('src/vat_tu/nghiep_vu.js');
  kiem(/khoaId: d\.khoa_id \|\| khoaId/.test(dl) && /DL\.taoDon\(S\.ky\.id, S\.khoaId \|\| toi\(\)\.khoa_phong_id\)/.test(nv), 'tạo đơn cho khoa máy chủ trả về (khoa lập vật tư), không lấy khoa người đăng nhập');
  console.log('Tệp SQL');
  const q = doc('supabase/sql/2.23.1_cham_cong_vat_tu_phep.sql');
  kiem(/and g\.lam\$s\$\);/.test(q), 'bảng công tự tính: phép chỉ ngày làm việc');
  kiem(/Ngày %s là %s, không chấm được %s/.test(q), 'ky_hieu_loi chặn P thứ 7, chủ nhật, lễ');
  kiem(/create function public\.khoa_vat_tu\(\)/.test(q) && /alter policy %I on public\.%I/.test(q) && /replace\(r\.qual, 'khoa_toi\(\)', 'khoa_vat_tu\(\)'\)/.test(q), 'quy tắc đơn vật tư theo khoa lập vật tư');
  kiem(/'Trần Thị Quỳnh Anh', 'cham_cong', 'KHOA DƯỢC'\), \('Trần Thị Quỳnh Anh', 'lap_don_vat_tu', 'KHOA DƯỢC'\)/.test(q) && /'Lưu Văn Huy', 'cham_cong'/.test(q) && /'Nguyễn Kim Ngọc Diệp', 'cham_cong'/.test(q), 'quyền chấm công Huy, Diệp, Quỳnh Anh; vật tư Dược cho Quỳnh Anh');
  kiem(/xem_abc_toan_vien/.test(q) && /'Đinh Thị Thu Hiền'/.test(q), 'Thu Hiền xem ABC các khoa');
  kiem(/set cong_cn = 2 where ma in \('T', 'I'\)/.test(q), 'trực T, I chủ nhật 2 công như thứ 7');
  kiem(/set cong_t7 = 2, cong_cn = 2, cong_le = 3 where ma = 'X'/.test(q) && /'Tˣ', 'Trực 24 giờ \(khoa trực 12\/24\)', 'truc', 2, 4, 4, 6/.test(q), 'X cuối tuần 2, lễ 3; Tˣ 2, 4, 4, 6');
  kiem(/v12\.nguoi_id is not null/.test(q) && /v12\.nguoi_id is not null/.test(doc('tools/doi_chieu_cong_lich.sql')), 'vòng 12/24 điền cả cuối tuần, đối chiếu cùng luật');
  kiem(/sao_luu_lt_2231/.test(q) && /<> 7 then raise exception/.test(q) && /'Lê Thị Giàu Thông'/.test(q), 'lịch trực đổi đúng 7 ca có sao lưu; đổi khoa Thông, Kim Hằng');
  kiem(/v_n > 16/.test(q) && /sao_luu_o_2231/.test(q), 'xóa ô P thứ 7, chủ nhật có sao lưu, chặn khi nhiều hơn 16 ô đã rà');
  kiem(/===== HOÀN TÁC/.test(q) && /drop function public\.khoa_vat_tu\(\)/.test(q) && /sao_luu_dm_2231/.test(q), 'có HOÀN TÁC');
  kiem(/Phần 5: đạt/.test(q) && /set local role authenticated/.test(q), 'tự kiểm bằng vai người đăng nhập');
  ket('v2231');
})();

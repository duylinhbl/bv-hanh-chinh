// 2.22.0: kiểm nhập liệu ở máy chủ cho 9 chỗ còn hở (rà toàn app 26/12, anh Linh "Làm cả 9").
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  console.log('Máy chủ: chốt chặn');
  const s = doc('supabase/sql/2.22.0_kiem_nhap_lieu.sql');
  kiem(/Phần 0: đối chiếu/.test(s) && /sao_luu_ham_2220/.test(s) && /sao_luu_cs_2220/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /2\.22\.0 Phần 4: đạt/.test(s), 'đối chiếu, sao lưu hàm và chính sách, tự kiểm, HOÀN TÁC');
  kiem(/ghi thông báo bằng quyền người gọi/.test(s) && /drop policy tb_them on public\.thong_bao/.test(s) && /drop policy tbnn_them on public\.thong_bao_nguoi_nhan/.test(s), '2. thông báo chỉ qua hàm phát; dừng nếu còn hàm ghi bằng quyền người gọi');
  for (const [tg, bang] of [['vpp_dk_kiem', 'vpp_dang_ky'], ['lich_truc_kiem_nguoi', 'lich_truc'], ['lich_truc_ky_chong', 'lich_truc_ky'], ['lich_cong_tac_gio', 'lich_cong_tac'], ['viec_han', 'viec'], ['lam_them_nghi', 'bang_cong_lam_them']])
    kiem(new RegExp(`create trigger ${tg} before insert or update on public\\.${bang}`).test(s) && new RegExp(`drop trigger ${tg} on public\\.${bang}`).test(s), `chốt ${tg} trên ${bang}, có hoàn tác`);
  kiem((s.match(/if nguoi_goi\(\) is null/g) || []).length === 6, 'hàm hệ thống, lịch chạy đêm, đồng bộ không bị chặn');
  kiem(/'Chỉ phòng Tổ chức Hành chính duyệt hoặc trả lại đơn'/.test(s) && /'Không đổi được kỳ hoặc khoa\/phòng của đơn'/.test(s), '1. vật tư: khoa không tự duyệt, không đổi kỳ');
  kiem(/\+ 366 then null/.test(s) && /ngày \+700/.test(s) && /nghỉ phép, không xếp ca được/.test(s) && /đã nghỉ việc, không xếp ca được/.test(s) && /không tham gia trực, không xếp ca được/.test(s), '3. lịch trực: 3 trường hợp');
  kiem(/if p_han is null then raise exception 'Chọn hạn hoàn thành'/.test(s) && /'Hạn hoàn thành đã qua'/.test(s) && /'Hạn mới đã qua\. Chọn hạn khác'/.test(s), '6. giao việc: bắt hạn, chặn hạn đã qua');
  kiem(/'nghi', coalesce/.test(s) && /không ghi làm thêm giờ/.test(s), '7. làm thêm giờ: chặn ngày nghỉ, bảng công gửi kèm ngày nghỉ');
  kiem(/create unique index nguoi_dung_ma_nv_uq/.test(s) && /Đang có mã nhân viên trùng/.test(s), '9. mã nhân viên không trùng');
  kiem(!/9-11 chữ số/.test(doc('supabase/functions/quan-tri-nd/index.ts')) && /SDT_DUNG = \/\^0\\d\{9\}\$\//.test(doc('supabase/functions/quan-tri-nd/index.ts')), '8. hàm quản trị người dùng: số điện thoại cùng luật cột');

  const s1 = doc('supabase/sql/2.22.1_chot_chay_quyen_chu.sql');
  kiem(['tg_vpp_dk_kiem', 'tg_lich_truc_kiem_nguoi', 'tg_lich_truc_ky_chong', 'tg_lich_cong_tac_gio', 'tg_viec_han', 'tg_lam_them_nghi'].every(f => new RegExp(`alter function public\\.${f}\\(\\) security definer`).test(s1))
       && /set local role authenticated/.test(s1) && /-- ===== HOÀN TÁC/.test(s1), '2.22.1: 6 chốt chạy quyền chủ, tự kiểm bằng vai người đăng nhập');
  console.log('App: cùng luật, cùng câu báo');
  const NVK = await import(path.join(R, 'src/lich_truc/nghiep_vu_kiem.js'));
  const c = { PM: { a: { ho_ten: 'Nguyễn Văn A' }, k: { ho_ten: 'Lê Thị K', khong_truc: true }, b: { ho_ten: 'Trần B' } } };
  const m = { '2026-12-27|6|0': 'a', '2026-12-28|6|0': 'k', '2026-12-29|6|0': 'b', '2026-12-25|6|0': 'k', '2026-12-30|7|0': 'a' };
  const nghi = [{ ngay: '2026-12-27', nguoi_id: 'a' }, { ngay: '2026-12-30', nguoi_id: 'a' }];
  const l = NVK.loiXep(m, nghi, c, '2026-12-26');
  kiem(l.includes('Ngày 27/12: Nguyễn Văn A nghỉ phép, không xếp ca được') && l.includes('Lê Thị K không tham gia trực, không xếp ca được') && l.length === 3, '3. lịch trực: nghỉ phép, không trực bị chặn; ngày đã qua không kiểm (' + l.join(' | ') + ')');
  kiem(NVK.loiNghiNgay(m, nghi, c, '2026-12-28', '2026-12-26').length === 0 && NVK.loiNghiNgay(m, nghi, c, '2026-12-27', '2026-12-26').length === 1, 'chọn người nghỉ phép: báo ngay ngày đó');
  const ky = [{ tu_ngay: '2026-12-15', den_ngay: '2026-12-28' }];
  kiem(NVK.loiKy('2026-12-29', '2027-01-11', ky) === null && NVK.loiKy('2026-12-20', '2027-01-02', ky) === 'Đã có kỳ lịch 15/12/2026 – 28/12/2026 trùng các ngày này'
       && NVK.loiKy('2027-01-11', '2027-01-01', ky) === 'Đến ngày phải sau từ ngày' && NVK.loiKy('', '2027-01-01', ky) === 'Chọn từ ngày và đến ngày', '4. kỳ lịch: chồng ngày, ngày ngược');

  const CT = await import(path.join(R, 'src/lich_ct/nghiep_vu.js'));
  kiem(CT.kiemLich({ ngay: '2026-12-28', gio: '10h - 9h', noi_dung: 'Họp' }) === 'Giờ kết thúc phải sau giờ bắt đầu' && CT.kiemLich({ ngay: '2026-12-28', gio: '8h - 10h', noi_dung: 'Họp' }) === null
       && CT.kiemLich({ ngay: '2026-12-28', gio: '8h', noi_dung: ' ' }) === 'Nhập nội dung' && CT.ngayDaQua('2026-12-25', '2026-12-26') && !CT.ngayDaQua('2026-12-26', '2026-12-26'), '5. lịch công tác: giờ sai chặn, ngày đã qua hỏi lại');

  const VI = await import(path.join(R, 'src/viec/nghiep_vu.js'));
  const bay = new Date('2026-12-26T10:00').getTime(), F = { tt: 'Việc', nn: 'a', han: '2026-12-26T09:00' };
  kiem(VI.kiemForm(F, bay) === 'Hạn hoàn thành đã qua' && VI.kiemForm({ ...F, han: '2026-12-26T16:30' }, bay) === null && VI.kiemForm({ ...F, han: '' }, bay) === 'Chọn hạn hoàn thành', '6. giao việc: hạn đã qua chặn');
  kiem(VI.hanDaQua('2026-12-26T09:55', bay) === false && VI.hanDaQua('2026-12-26T09:40', bay) === true, 'dời hạn: cho chậm 10 phút như máy chủ');

  const KH = await import(path.join(R, 'src/cham_cong/nghiep_vu_ky_hieu.js'));
  const S = { kiem: KH.dungKiem({ kh_rieng: [], ca: [{ n: 'a', d: '2026-12-12', k: ['T'] }], nghi: [{ n: 'a', d: '2026-12-15' }] }) };
  const a = { id: 'a', ho_ten: 'Nguyễn Văn A' };
  kiem(KH.loiLamThem(S, a, '2026-12-15', 2) === 'Ngày 15/12 Nguyễn Văn A nghỉ phép, không ghi làm thêm giờ' && KH.loiLamThem(S, a, '2026-12-15', 0) === null && KH.loiLamThem(S, a, '2026-12-16', 2) === null, '7. làm thêm giờ: ngày nghỉ chặn, xóa vẫn được');
  kiem(KH.coCaTruc(S, a, '2026-12-12') && !KH.coCaTruc(S, a, '2026-12-13'), 'ngày có ca trực: màn hình hỏi lại');
  kiem(KH.dungKiem({}).nghi instanceof Set, 'máy chủ chưa có 2.22.0: không kiểm ngày nghỉ ở app');
  kiem(/KH\.coCaTruc\(S, n, ngay\)/.test(doc('src/cham_cong/giao_dien.js')) && /Vẫn ghi làm thêm giờ ngày này\?/.test(doc('src/cham_cong/giao_dien.js')), 'màn làm thêm giờ hỏi lại ngày có ca');

  const TK = await import(path.join(R, 'src/tai_khoan/nghiep_vu.js'));
  kiem(TK.kiemSoMoi({ so_dien_thoai: '' }, '091234567') === 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' && TK.kiemSoMoi({ so_dien_thoai: '' }, '0912345678') === null && TK.kiemSoMoi({ so_dien_thoai: '' }, '9912345678') !== null, '8. số điện thoại: câu báo khớp máy chủ');
  kiem(TK.loiVN('duplicate key value violates unique constraint "nguoi_dung_ma_nv_uq"') === 'Mã nhân viên này đã có' && TK.loiVN('duplicate key value violates unique constraint "nguoi_dung_so_dien_thoai_key"') === 'Số điện thoại này đã có tài khoản', '9. trùng mã nhân viên: câu báo riêng');

  const g = doc('src/lich_truc/giao_dien.js');
  kiem(/NVK\.loiXep\(m, NV\.nghiDaNap\(\), C, homNay\(\)\)/.test(g) && /Còn \$\{chan\.length\} ca không xếp được/.test(g) && /NVK\.loiKy\(tu, den, ds\)/.test(g), 'màn lịch trực: chặn trước khi lưu, kiểm kỳ mới');
  kiem(/NV\.kiemLich\(v\)/.test(doc('src/lich_ct/giao_dien.js')) && /Vẫn lưu lịch cho ngày này\?/.test(doc('src/lich_ct/giao_dien.js')), 'màn lịch công tác: kiểm giờ, hỏi lại ngày đã qua');
  ket();
})();

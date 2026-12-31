// 3.0.0 phần chấm công, đơn nghỉ, đổi nhân sự. Anh Linh chốt 29–30/12/2026:
// luật công (CN 24/24 = 1 công + B; lễ hôm sau đi làm 2 + B, hôm sau nghỉ 3; 12/24 B không công; tài xế trực T7, CN, lễ B không công;
// 1/2B tạm 1; siêu âm T7, CN 1 công, lễ chỉ phụ cấp; Sản lễ ca 12 giờ 2, ca 24 giờ 3; I, I', INV), mở full ký hiệu,
// bản in PDF, quá trình công tác, đơn nghỉ trưởng/phụ trách khoa phòng lên BGĐ, đổi nhân sự hẹn giờ 01/01 và 04/01.
// SQL đã chạy thử trên CSDL thử (bản giả lập): tính công từng trường hợp, đối chiếu lịch 0 lệch, hoàn tác trả đúng.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  console.log('SQL chấm công');
  const c = doc('supabase/sql/3.0.0_cham_cong.sql');
  kiem(/Phần 0: đối chiếu/.test(c) && /create table public\.sao_luu_cc_300/.test(c) && /===== HOÀN TÁC/.test(c) && /3\.0\.0 chấm công: đạt/.test(c), 'đối chiếu, sao lưu, tự kiểm, hoàn tác');
  kiem(/create table public\.qua_trinh_cong_tac/.test(c) && /create trigger dong_bo_qua_trinh after insert or update of khoa_phong_id, hoat_dong on public\.nguoi_dung/.test(c)
    && /qlhc\.ngay_hieu_luc/.test(c), 'quá trình công tác tự ghi khi đổi khoa, nghỉ việc; ngày hiệu lực theo tác vụ hẹn giờ');
  kiem(/join v_ngay g on g\.ngay between t\.tu and t\.den/.test(c) && /thuoc_bang_cong\(n\.id, p_khoa, v_thang\)/.test(c), 'bảng công lấy người và ngày theo quá trình công tác');
  kiem(/values \('I''', 'Trực lãnh đạo', 'truc', 1, 0, 0, 0/.test(c) && /set ky_hieu_ma = 'I''', phien = null, co_bu = false where vi_tri_id = 1/.test(c), "I' chỉ trực lãnh đạo: ngày thường 1 công, T7, CN, lễ 0, không bù");
  kiem(/bool_or\(ky_hieu_ma = 'I'''\) and bool_or\(ky_hieu_ma = 'T'\) then 'I'/.test(c), "cùng ngày I' và T thì I");
  kiem(/bool_or\(phien = 'nv'\) and bool_or\(phien = '24' and ky_hieu_ma in \('T', 'I'\)\) then 'nv'/.test(c), 'ca 24 giờ kèm ngoại viện: ô I/T phiên nv (INV)');
  kiem(/o\.bu_hom_sau and \(o\.thu = 7 or o\.le\)/.test(c) && /- 1, 0\)/.test(c), 'CN, lễ có ngày bù hưởng công: chuyển 1 công sang ngày bù');
  kiem(/ô khoa chấm tay \(vd I chọn Ngoại viện của bs Châu\) trực chủ nhật, lễ/.test(c) && /ô B khoa chấm tay của tài xế sau ngày T7, CN, lễ: không công/.test(c)
    && /Có ô nhập tay mang số công riêng/.test(c) && /cong_rieng = null where nguon = 'tay'/.test(doc('supabase/sql/3.0.0_hoan_tac.sql')), 'ô chấm tay cũng theo luật chủ nhật, lễ, B tài xế; hoàn tác trả lại');
  kiem(/bu_ngay_nghi_khong_cong = true where ma = 'tai_xe'/.test(c) && /not coalesce\(o\.lam_truoc, true\) then 0/.test(c), 'tài xế trực T7, CN, lễ: B không công');
  kiem(/set cong_rieng_t7 = 1, cong_rieng_cn = 1 where vi_tri_id = 4 and thu_tu = 0/.test(c) && /set cong_rieng_le = 2 where vi_tri_id = 9/.test(c)
    && /set cong_le = 3 where ma = 'Tˣ'/.test(c), 'siêu âm T7, CN 1 công; Sản lễ ca 12 giờ 2 công; Tˣ ngày lễ 3 công');
  kiem(/set cong_thuong = 1 where ky_hieu_ma = 'B1\/2'/.test(c), '1/2B tạm tính 1 công (danh mục, đổi được)');
  kiem(/v_loi := ky_hieu_chan\(v_d, v_kh\)/.test(c) && /không chặn xác nhận/.test(c) && /create table public\.bang_cong_o_nhat_ky/.test(c), 'mở ký hiệu: chỉ chặn phép ngày nghỉ; xác nhận không chặn ô lệch; nhật ký sửa ô');
  kiem(/function public\.bang_cong_lech_ds\(p_thang date\)/.test(c) && /co_quyen\('cham_cong_toan_vien'\)/.test(c), 'ô lệch toàn viện: quyền chấm công toàn viện');
  const dc = doc('tools/doi_chieu_cong_lich.sql');
  kiem(/khoa_cham_cong_ngay\(n\.id, m\.ngay\)/.test(dc) && /x_cuoi_tuan/.test(dc) && /then 'I'/.test(dc), 'công cụ đối chiếu theo cùng luật mới');

  console.log('SQL đơn nghỉ, đổi nhân sự');
  const d = doc('supabase/sql/3.0.0_don_nghi_bgd.sql'), n = doc('supabase/sql/3.0.0_doi_nhan_su.sql');
  kiem(/la_ban_giam_doc/.test(d) && /sao_luu_nghi_300/.test(d) && /Chưa chạy 3\.0\.0_quyen_mot_nguon\.sql/.test(d), 'đơn nghỉ trưởng/phụ trách khoa phòng lên BGĐ, chạy sau tệp quyền');
  kiem(/create table public\.nhan_su_hen/.test(n) && /cron\.schedule\('doi-nhan-su-hen', '\*\/5 \* \* \* \*'/.test(n) && /\(h\.hieu_luc \+ time '00:05'\) at time zone 'Asia\/Ho_Chi_Minh'/.test(n), 'hẹn giờ 00:05 giờ Việt Nam, pg_cron 5 phút một lần');
  kiem((n.match(/\(date '2027-01-0[14]'/g) || []).length === 8 && /'\{xep_lich_truc,phat_tb_toan_vien\}'/.test(n) && /\{"ma": "gan_icd"\}/.test(n) && /'\{soan_van_ban\}'/.test(n),
    '8 việc: Hoàng KHTH, Thành Dược (gán ICD, vật tư), Nam, Bách nghỉ, Kim Ngọc, Hoài Phương, Quỳnh Anh 01/01 và 04/01');
  kiem(!/vai_tro|la_quan_tri|duoc_xep_lich|nhap_tc|duoc_nop_don/.test(n.replace(/^--.*$/gm, '')), 'quyền chỉ qua nguoi_dung_quyen, không đụng cột cũ');
  kiem(!/Quỳnh Anh[^\n]*gan_icd/.test(n), 'không cấp gán ICD cho Quỳnh Anh');

  console.log('App: luật hiện, đếm công');
  const NV = await import(path.join(R, 'src/cham_cong/nghiep_vu.js')), KH = await import(path.join(R, 'src/cham_cong/nghiep_vu_ky_hieu.js'));
  const kh = [['I', 1, 2, 2, 3], ["I'", 1, 0, 0, 0], ['T', 1, 2, 2, 3], ['X', 1, 2, 2, 3], ['B', 1, 0, 0, 0], ['P', 0, 0, 0, 0]]
    .map(([ma, a, b, cc, l]) => ({ ma, ten: ma, hoat_dong: true, dung_chung: true, cong_thuong: a, cong_t7: b, cong_cn: cc, cong_le: l, la_phep_nam: ma === 'P', kiem_lich: ['I', 'T', "I'"].includes(ma) ? 'ca' : null }));
  const S = { bang: { thang: '2026-12-01', den: '2026-12-31', trang_thai: 'dang_cham' }, khoa: { id: 'k', ten: 'KHOA NHI', loai: 'khoa' }, quyen: { cham: true },
    dm: { ky_hieu: kh, hang: [], nhom: [] }, kh: Object.fromEntries(kh.map(k => [k.ma, k])), nk: {}, nhomMa: {}, ts: { diem_chap_hanh: 20, diem_chuyen_mon: 50, diem_chuyen_can: 30, don_gia_gio_hop_dong: 0, ngay_vang_khong_xep_loai: 99 },
    abc: {}, lt: {}, nguoi: [{ id: 'c', ho_ten: 'Tô Văn Châu', nhom_cong: 'truc_24' }],
    ngay: [{ ngay: '2026-12-09', so: 9, thu: 'T4', loai: 'thuong' }, { ngay: '2026-12-10', so: 10, thu: 'T5', loai: 'thuong' }, { ngay: '2026-12-27', so: 27, thu: 'CN', loai: 'cn' }, { ngay: '2026-12-28', so: 28, thu: 'T2', loai: 'thuong' }],
    o: { 'c|2026-12-09': { k: 'I', p: 'nv' }, 'c|2026-12-10': { k: 'B' }, 'c|2026-12-27': { k: 'I', p: '24', c: 1 }, 'c|2026-12-28': { k: 'B' } } };
  S.kiem = KH.dungKiem({ kh_rieng: [], ca: [{ n: 'c', d: '2026-12-09', k: ["I'", 'T'] }], lech: [] });
  const t = NV.tongNguoi(S, S.nguoi[0]);
  kiem(NV.chuO(S.o['c|2026-12-09'], S.nguoi[0]) === 'INV' && t.p24 === 2 && t.nv === 1, 'ô I chọn Ngoại viện hiện INV, đếm cả 24/24 và NV');
  kiem(NV.chuO({ k: "I'", p: 'nv' }, {}) === "I'NV", "ô I' kèm ngoại viện hiện I'NV");
  kiem(t.cong === 4, 'công: INV 1 + B 1 + CN 1 + B 1 = 4 (bs Châu: mỗi ngày 1 công)');
  kiem(KH.loiKyHieu(S, S.nguoi[0], '2026-12-09', 'I') === null, "lịch có I' và T cùng ngày: ô I khớp lịch");
  kiem(KH.loiChan(S, '2026-12-27', 'P') !== null && KH.loiChan(S, '2026-12-28', 'P') === null && KH.kyHieuDuoc(S, S.nguoi[0], '2026-12-09').length === kh.length, 'chỉ chặn phép ngày nghỉ; ô chọn được mọi ký hiệu');
  const D = NV.duLieuIn(S, 'Người Lập');
  kiem(D.dong[0].o[0] === 'INV' && D.dong[0].cong === '4' && D.dong[0].k24 === '2 I' && D.nguoiLap === 'Người Lập' && D.laKhoa, 'bản in: ô, số công, phiên 24/24 kèm ký hiệu, người lập');
  const g = doc('src/cham_cong/giao_dien.js');
  kiem(D.benhVien === 'BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG' && !/CÔNG TY TNHH/.test(g + doc('src/cham_cong/nghiep_vu.js')) && /\$\{esc\(D\.benhVien\)\}<br>\$\{esc\(D\.khoa\)\}/.test(g),
    '3.0.1 tiêu đề bảng công cấp bệnh viện: dòng đầu tên bệnh viện, dòng dưới khoa/phòng (bản in, Excel)');
  // 3.0.1: bản in làm thêm giờ, ABC dựng từ đúng trang Excel; nút In theo thẻ đang mở.
  const BI = await import(path.join(R, 'src/cham_cong/giao_dien_in.js'));
  const S2 = Object.assign({}, S, { lt: { 'c|2026-12-10': 4 }, dm: Object.assign({}, S.dm, { hang: [{ hang: 'A', diem_tu: 93, so_ngay_tuan: 7 }, { hang: 'B', diem_tu: 89, so_ngay_tuan: 7 }] }),
    nhomMa: { truc_24: { so_ngay_tuan: 7 } }, quyen: { cham: true, xem_abc: true } });
  const tl = NV.trangLamThem(S2), ta = NV.trangAbc(S2), hl = BI.trangHtml(tl, 'x'), ha = BI.bangHtml(ta);
  kiem(/<div class="dv">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG<br>KHOA NHI<\/div>/.test(hl) && /<div class="dv">BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG<br>KHOA NHI<\/div>/.test(BI.trangHtml(ta, 'x')) && /BẢNG CHẤM CÔNG LÀM THÊM GIỜ/.test(hl)
    && /Tô Văn Châu/.test(hl) && /TRƯỞNG KHOA/.test(hl) && /size:A4 landscape/.test(hl), 'in làm thêm giờ: tiêu đề cấp bệnh viện, khoa, người có giờ, chữ ký');
  kiem(/BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG/.test(ha) && /813\/QĐ-CSDT ngày 04\/12\/2025/.test(ha) && !/440\/QĐ/.test(ha + doc('src/cham_cong/nghiep_vu.js'))
    && /rowspan="2"[^>]*>TT</.test(ha) && /Tô Văn Châu/.test(ha), 'in ABC: căn cứ QĐ 813, ô gộp như Excel');
  const soO = h => (h.match(/<tr>(.*?)<\/tr>/g) || []).map(r => (r.match(/<td[^>]*>/g) || []).reduce((n, td) => n + +((/colspan="(\d+)"/.exec(td) || [0, 1])[1]), 0));
  kiem(soO(BI.bangHtml({ rows: [[{ v: 'a', s: 1 }, null, { v: 'b', s: 2 }], [{ v: 'c', s: 2 }, { v: 'd', s: 2 }, { v: 'e', s: 2 }]], merges: ['A1:B1'], cols: [1, 1, 1] })).join() === '3,3',
    'ô gộp: đủ cột mỗi dòng');
  kiem(/C\.the === 'lt' \? inTrang\(NV\.trangLamThem\(C\.S\)\) : C\.the === 'abc' \? inTrang\(NV\.trangAbc\(C\.S\)\) : inBang\(C\.S\)/.test(g)
    && !/\bdocument\.|window\.|\.rpc\(/.test(doc('src/cham_cong/giao_dien_in.js')), 'nút In theo thẻ; bản in chỉ dựng chữ, không đụng màn hình, máy chủ');
  // 3.0.2: ngày lễ đã nhập thì báo trùng (màn và máy chủ); danh sách có người nhập, lúc nhập.
  let trung = ''; try { NV.luuNgayLe('2027-01-01', 'Tết Dương lịch', [{ ngay: '2027-01-01', ten: 'Tết' }]); } catch (e) { trung = e.message; }
  const nl = doc('supabase/sql/3.0.2_ngay_le_trung.sql');
  kiem(trung === 'Ngày lễ đã có' && /raise exception 'Ngày lễ đã có'/.test(nl) && /'nguoi', n\.ho_ten, 'luc', l\.tao_luc/.test(nl) && /NV\.luuNgayLe\(ng, t, le\.ds\)/.test(g) && /x\.nguoi/.test(g),
    'ngày lễ nhập trùng: báo "Ngày lễ đã có", không ghi đè; danh sách ghi người nhập');
  const ot = doc('supabase/sql/3.1.1_them_o_truc.sql');
  kiem(/set so_nguoi = so_nguoi \+ 1 where ma in \('dd_cap_cuu', 'phat_thuoc'\)/.test(ot) && /new\.ngay < date '2027-01-01'/.test(ot) && /'Ô này áp dụng từ 01\/01\/2027'/.test(ot)
    && /drop trigger lich_truc_o_moi_311/.test(ot), '3.1.1: ĐD Cấp cứu, Phát thuốc thêm 1 ô, ô mới nhận ca từ 01/01/2027, có hoàn tác');
  kiem(!/Bệnh viện Đa khoa/.test(doc('src/khung/giao_dien.js') + doc('supabase/functions/soan-mau/index.ts')) && /Bệnh viện đa khoa Cao su Dầu Tiếng/.test(doc('src/khung/giao_dien.js')), '3.0.1 viết "Bệnh viện đa khoa"');
  kiem(/In \/ lưu PDF/.test(g) && /size:A4 landscape/.test(g) && /BẢNG CHẤM CÔNG/.test(g) && /TRƯỞNG KHOA/.test(g) && /NGƯỜI LẬP BẢNG/.test(g), 'bản in PDF theo mẫu giấy: tiêu đề, cột ngày, chữ ký');
  kiem(/Nhật ký sửa/.test(g) && /Ô lệch toàn viện/.test(g) && /Ô lệch lịch trực \(/.test(g), 'nút nhật ký sửa ô, danh sách ô lệch của khoa và toàn viện');
  kiem(!/mayChu|\.rpc\(/.test(doc('src/cham_cong/nghiep_vu.js')) && !/\bdocument\.|\.innerHTML/.test(doc('src/cham_cong/nghiep_vu.js')), 'nghiệp vụ không gọi máy chủ, không đụng màn hình');
  ket('v300 chấm công');
})().catch(e => { console.error(e); process.exit(1); });

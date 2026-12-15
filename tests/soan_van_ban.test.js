// 2.7.0: kiểm lớp nghiệp vụ màn Soạn văn bản bằng node — thứ bậc hiệu lực, thể thức dòng căn cứ
// theo Nghị định 30/2020, dựng thân văn bản từ khung mục, số lượt hỏi máy chủ.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('van_ban/nghiep_vu.js');

  const CC = [
    { id: 1, loai: 'Thông tư', so_hieu: '32/2023/TT-BYT', ngay: '2023-12-31', co_quan: 'Bộ Y tế',
      trich_yeu: 'Quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh', trang_thai: 'Còn hiệu lực', da_tra: true },
    { id: 2, loai: 'Luật', so_hieu: '15/2023/QH15', ngay: '2023-01-09', co_quan: 'Quốc hội',
      trich_yeu: 'Luật Khám bệnh, chữa bệnh', trang_thai: 'Còn hiệu lực', da_tra: true },
    { id: 3, loai: 'Nghị định', so_hieu: '30/2020/NĐ-CP', ngay: '2020-03-05', co_quan: 'Chính phủ',
      trich_yeu: 'Về công tác văn thư', trang_thai: 'Còn hiệu lực', da_tra: true },
    { id: 4, loai: 'Quyết định', so_hieu: '10/QĐ-BV', ngay: '2026-02-01', co_quan: 'Bệnh viện Đa khoa Cao su Dầu Tiếng',
      trich_yeu: 'Bảng giá dịch vụ khám bệnh, chữa bệnh của bệnh viện', trang_thai: 'Còn hiệu lực', da_tra: false },
    { id: 5, loai: 'Luật', so_hieu: '25/2008/QH12', ngay: '2008-11-14', co_quan: 'Quốc hội',
      trich_yeu: 'Luật Bảo hiểm y tế', trang_thai: 'Hết hiệu lực', thay_the_boi: '51/2024/QH15', da_tra: true },
    { id: 6, loai: 'Quy chuẩn', so_hieu: 'QCVN 01:2021/BYT', ngay: '2021-06-30', co_quan: 'Bộ Y tế',
      trich_yeu: 'Quy chuẩn kỹ thuật quốc gia về nước sạch', trang_thai: 'Cần kiểm tra', da_tra: false },
  ];

  console.log('Thứ bậc hiệu lực');
  const sap = NV.sapTheoThuBac(CC).map(c => c.id);
  kiem(sap.indexOf(5) < sap.indexOf(2), 'cùng là Luật thì văn bản cũ đứng trước');
  kiem(sap.indexOf(2) < sap.indexOf(3) && sap.indexOf(3) < sap.indexOf(1), 'Luật trước Nghị định, Nghị định trước Thông tư');
  kiem(sap.indexOf(4) === sap.length - 1, 'văn bản của bệnh viện xếp sau văn bản trung ương');
  kiem(NV.laVbNoiBo(CC[3]) && !NV.laVbNoiBo(CC[1]), 'nhận ra văn bản nội bộ theo cơ quan ban hành');

  const DANG = [
    { id: 11, loai: 'Điều lệ Đảng', so_hieu: '', co_quan: 'Đại hội đại biểu toàn quốc', trich_yeu: 'Điều lệ Đảng Cộng sản Việt Nam', trang_thai: 'Còn hiệu lực', da_tra: true },
    { id: 12, loai: 'Chỉ thị', so_hieu: '05-CT/TW', ngay: '2016-05-15', co_quan: 'Bộ Chính trị', trich_yeu: 'Về đẩy mạnh học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh', trang_thai: 'Còn hiệu lực', da_tra: true },
    { id: 13, loai: 'Hướng dẫn', so_hieu: '12-HD/BTCTW', ngay: '2022-01-06', co_quan: 'Ban Tổ chức Trung ương', trich_yeu: 'Về nghiệp vụ công tác đảng viên', trang_thai: 'Còn hiệu lực', da_tra: true },
  ];
  const sapD = NV.sapTheoThuBac([...CC, ...DANG]).map(c => c.id);
  kiem(sapD[0] === 11, 'Điều lệ Đảng đứng đầu thứ bậc');
  kiem(sapD.indexOf(12) < sapD.indexOf(13), 'Chỉ thị của Bộ Chính trị đứng trước Hướng dẫn của Ban Tổ chức Trung ương');
  kiem(NV.vietDongCanCu(DANG[0]) === 'Căn cứ Điều lệ Đảng Cộng sản Việt Nam', 'Điều lệ Đảng không có số hiệu thì viết thẳng tên');
  kiem(NV.vietDongCanCu(DANG[1]) === 'Căn cứ Chỉ thị số 05-CT/TW ngày 15 tháng 5 năm 2016 của Bộ Chính trị về đẩy mạnh học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh',
    'Chỉ thị của Đảng: số hiệu có dấu gạch nối vẫn viết đúng thể thức');
  kiem(!NV.laVbNoiBo(DANG[1]), 'văn bản của Đảng cấp trên không bị xếp xuống nhóm nội bộ');

  console.log('Ngày tháng theo Nghị định 30/2020');
  kiem(NV.vietNgay('2023-01-09') === ' ngày 09 tháng 01 năm 2023', 'ngày dưới 10 và tháng 1 đều thêm số 0');
  kiem(NV.vietNgay('2020-03-05') === ' ngày 05 tháng 3 năm 2020', 'tháng từ 3 trở đi không thêm số 0');
  kiem(NV.vietNgay('2023-12-31') === ' ngày 31 tháng 12 năm 2023', 'ngày và tháng hai chữ số giữ nguyên');
  kiem(NV.vietNgay('') === '' && NV.vietNgay(null) === '', 'chưa có ngày thì không in ra chữ "ngày"');

  console.log('Thể thức dòng căn cứ');
  kiem(NV.vietDongCanCu(CC[1]) === 'Căn cứ Luật Khám bệnh, chữa bệnh số 15/2023/QH15 ngày 09 tháng 01 năm 2023',
    'Luật: không ghi "của Quốc hội", giữ nguyên tên luật');
  kiem(NV.vietDongCanCu(CC[0]) === 'Căn cứ Thông tư số 32/2023/TT-BYT ngày 31 tháng 12 năm 2023 của Bộ trưởng Bộ Y tế quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh',
    'Thông tư: thêm "Bộ trưởng" và hạ chữ đầu trích yếu');
  kiem(NV.vietDongCanCu(CC[2]) === 'Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05 tháng 3 năm 2020 của Chính phủ về công tác văn thư',
    'Nghị định: ghi cơ quan ban hành');
  kiem(NV.vietDongCanCu(CC[5]) === 'Căn cứ Quy chuẩn kỹ thuật quốc gia về nước sạch QCVN 01:2021/BYT',
    'Quy chuẩn: trích yếu trước, số hiệu sau, không có ngày');
  kiem(NV.vietDongCanCu({ loai: 'Quyết định', so_hieu: '', trich_yeu: 'Quyết định phân công nhiệm vụ Ban Giám đốc' }) === 'Căn cứ Quyết định phân công nhiệm vụ Ban Giám đốc',
    'chưa có số hiệu thì dùng trích yếu');
  kiem(NV.vietDongCanCu({ loai: 'Quyết định', so_hieu: '05/2026/QĐ-UBND', ngay: '2026-04-02', co_quan: 'UBND tỉnh Bình Dương', trich_yeu: 'Ban hành giá dịch vụ' })
    === 'Căn cứ Quyết định số 05/2026/QĐ-UBND ngày 02 tháng 4 năm 2026 của Ủy ban nhân dân tỉnh Bình Dương ban hành giá dịch vụ',
    'Quyết định của UBND: viết đủ "Ủy ban nhân dân"');

  console.log('Chọn căn cứ');
  const chon = NV.canCuDaChon(CC, [5, 1, 2]);
  kiem(chon.length === 2 && chon[0].id === 2, 'bỏ văn bản hết hiệu lực, còn lại sắp theo thứ bậc');
  kiem(chon.every(c => c.dong), 'mỗi căn cứ đã chọn kèm sẵn dòng sẽ in');
  kiem(NV.locCanCu(CC, 'van thu').length === 1 && NV.locCanCu(CC, 'VAN THU')[0].id === 3, 'tìm không dấu, không phân biệt hoa thường');
  kiem(NV.locCanCu(CC, '30/2020').length === 1, 'tìm được theo số hiệu');
  kiem(NV.locCanCu(CC, '').length === CC.length, 'để trống ô tìm thì hiện hết');
  const DC = [{ nhom: '01. Tổ chức bộ máy, nhân sự', so_hieu_ds: '30/2020/NĐ-CP; 15/2023/QH15; 99/KHONG-CO' }];
  kiem(NV.goiYCanCu(DC, CC, '01. Tổ chức bộ máy, nhân sự').sort().join() === '2,3', 'căn cứ gợi ý bỏ qua số hiệu không có trong danh mục');
  kiem(NV.goiYCanCu(DC, CC, 'nhóm lạ').length === 0, 'nhóm không có trong bảng đối chiếu thì không gợi ý gì');

  console.log('Dựng thân văn bản');
  const MAU_TT = { ma: 'tt_giam_doc', ten: 'Tờ trình gửi Giám đốc Bệnh viện', loai: 'to_trinh',
    o_nhap: [{ ma: 'tinh_hinh', nhan: 'Tình hình thực tế, lý do đề nghị', kieu: 'area', bat_buoc: true },
      { ma: 'de_nghi', nhan: 'Nội dung đề nghị', kieu: 'area', bat_buoc: true },
      { ma: 'kinh_phi', nhan: 'Kinh phí dự kiến', kieu: 'text' },
      { ma: 'nguon_kinh_phi', nhan: 'Nguồn kinh phí', kieu: 'text' }],
    khung_muc: [{ tieu_de: '', cau_mau: '{can_cu}' },
      { tieu_de: '', cau_mau: '{tinh_hinh}' },
      { tieu_de: '', cau_mau: 'Từ tình hình trên, {don_vi_soan} kính trình Giám đốc Bệnh viện xem xét, quyết định các nội dung sau:\n{de_nghi}' },
      { tieu_de: '', cau_mau: 'Kinh phí dự kiến: {kinh_phi}.\nNguồn kinh phí: {nguon_kinh_phi}.', bo_khi_trong: true },
      { tieu_de: '', cau_mau: 'Kính trình Giám đốc Bệnh viện xem xét, quyết định./.' }] };
  const o1 = { tinh_hinh: 'Máy X-quang hỏng từ ngày 02/12/2026.', de_nghi: 'Cho chủ trương sửa chữa.' };
  const than1 = NV.dungThan(MAU_TT, 'Sửa chữa máy X-quang', o1, NV.canCuDaChon(CC, [1, 2]), 'Phòng Tổ chức Hành chính');
  const dong1 = than1.split('\n');
  kiem(dong1[0].startsWith('Căn cứ Luật Khám bệnh') && dong1[0].endsWith(';'), 'căn cứ là dòng đầu, mỗi căn cứ một dòng riêng, kết thúc bằng dấu chấm phẩy');
  kiem(dong1[1].startsWith('Căn cứ Thông tư') && dong1[1].endsWith(','), 'căn cứ cuối cùng kết thúc bằng dấu phẩy');
  kiem(than1.includes('Phòng Tổ chức Hành chính kính trình Giám đốc'), 'tên khoa/phòng người soạn được điền vào');
  kiem(!than1.includes('Kinh phí dự kiến'), 'bỏ trống cả hai ô kinh phí thì bỏ luôn mục đó, không in "[...]"');
  kiem(than1.trim().endsWith('./.'), 'kết thúc đúng thể thức ./.');
  const than2 = NV.dungThan(MAU_TT, 'Sửa chữa máy X-quang', { ...o1, kinh_phi: '12.500.000 đồng' }, [], 'Khoa Dược');
  kiem(than2.includes('Kinh phí dự kiến: 12.500.000 đồng.') && than2.includes('Nguồn kinh phí: [...]'),
    'điền một ô trong mục thì mục vẫn in, ô còn trống để [...] cho người ký thấy');
  kiem(NV.dungThan(MAU_TT, 'Sửa chữa', {}, [], 'Khoa Dược').includes('[...]'), 'ô bắt buộc bỏ trống thì để [...] chứ không in ra mã ô');
  kiem(NV.boTenLoaiLap('Quyết định', 'Quyết định thành lập tổ kiểm kê') === 'Thành lập tổ kiểm kê', 'bỏ tên loại lặp ở đầu Về việc');
  kiem(NV.boTenLoaiLap('Tờ trình', 'Về việc sửa chữa máy') === 'Sửa chữa máy', 'bỏ chữ "Về việc" người soạn gõ thừa');

  console.log('Khung Quyết định');
  const MAU_QD = { ma: 'qd_giam_doc', ten: 'Quyết định của Giám đốc Bệnh viện', loai: 'quyet_dinh',
    o_nhap: [{ ma: 'noi_dung_qd', nhan: 'Nội dung Điều 1', kieu: 'area', bat_buoc: true }, { ma: 'hieu_luc', nhan: 'Hiệu lực', kieu: 'text' }],
    khung_muc: [{ tieu_de: '', cau_mau: '{can_cu}' },
      { tieu_de: '', cau_mau: 'Xét đề nghị của Phòng Tổ chức Hành chính,' },
      { tieu_de: '', cau_mau: 'QUYẾT ĐỊNH:' },
      { tieu_de: '', cau_mau: 'Điều 1. {noi_dung_qd}' },
      { tieu_de: '', cau_mau: 'Điều 3. Quyết định này có hiệu lực {hieu_luc}.' }] };
  const thanQD = NV.dungThan(MAU_QD, 'Thành lập tổ kiểm kê tài sản', { noi_dung_qd: 'Thành lập tổ kiểm kê.', hieu_luc: 'kể từ ngày ký' }, NV.canCuDaChon(CC, [3]), 'Phòng Tổ chức Hành chính');
  kiem(/\nQUYẾT ĐỊNH:\n/.test('\n' + thanQD + '\n'), 'dòng QUYẾT ĐỊNH: đứng riêng một dòng để khung Word canh giữa');
  kiem(thanQD.includes('Xét đề nghị của Phòng Tổ chức Hành chính,'), 'quyết định nội bộ có dòng Xét đề nghị của Phòng Tổ chức Hành chính');
  kiem(/^Điều 1\. /m.test(thanQD) && /^Điều 3\. /m.test(thanQD), 'mỗi Điều đứng đầu dòng để khung Word in đậm đúng chỗ');

  console.log('Đánh số mục tự động');
  const MAU_KH = { ma: 'kh_giam_doc', ten: 'Kế hoạch của Bệnh viện', loai: 'ke_hoach',
    o_nhap: [{ ma: 'muc_dich', nhan: 'Mục đích, yêu cầu', kieu: 'area', bat_buoc: true },
      { ma: 'noi_dung', nhan: 'Nội dung', kieu: 'area', bat_buoc: true },
      { ma: 'kinh_phi', nhan: 'Kinh phí', kieu: 'text' },
      { ma: 'phan_cong', nhan: 'Phân công', kieu: 'area' }],
    khung_muc: [{ tieu_de: '', cau_mau: '{can_cu}' },
      { tieu_de: 'MỤC ĐÍCH, YÊU CẦU', cau_mau: '{muc_dich}' },
      { tieu_de: 'NỘI DUNG', cau_mau: '{noi_dung}' },
      { tieu_de: 'KINH PHÍ', cau_mau: '{kinh_phi}', bo_khi_trong: true },
      { tieu_de: 'PHÂN CÔNG THỰC HIỆN', cau_mau: '{phan_cong}' }] };
  const oKH = { muc_dich: 'Nâng cao nhận thức.', noi_dung: 'Tập huấn hai buổi.', phan_cong: 'Phòng TCHC tổ chức.' };
  const kh1 = NV.dungThan(MAU_KH, 'Tập huấn ATVSLĐ năm 2027', oKH, NV.canCuDaChon(CC, [3]), 'Phòng Tổ chức Hành chính');
  kiem(/^I\. MỤC ĐÍCH, YÊU CẦU$/m.test(kh1) && /^II\. NỘI DUNG$/m.test(kh1), 'tiêu đề mục được đánh số La Mã theo thứ tự');
  kiem(/^III\. PHÂN CÔNG THỰC HIỆN$/m.test(kh1) && !/KINH PHÍ/.test(kh1),
    'bỏ mục Kinh phí thì mục sau dồn lên thành III, không nhảy số');
  const kh2 = NV.dungThan(MAU_KH, 'Tập huấn', { ...oKH, kinh_phi: '5.000.000 đồng' }, [], 'Phòng Tổ chức Hành chính');
  kiem(/^III\. KINH PHÍ$/m.test(kh2) && /^IV\. PHÂN CÔNG THỰC HIỆN$/m.test(kh2), 'điền Kinh phí thì mục đó là III, Phân công thành IV');
  kiem(NV.loaiTenCuaKhung(MAU_KH) === 'Kế hoạch' && NV.loaiTenCuaKhung({ loai: 'bao_cao' }) === 'Báo cáo'
    && NV.loaiTenCuaKhung({ loai: 'la_gi_do' }) === 'Văn bản', 'tên loại lấy theo khung, loại lạ thì gọi chung là Văn bản');
  kiem(NV.soLaMa(4) === 'IV' && NV.soLaMa(9) === 'IX' && NV.soLaMa(13) === '13', 'đổi số sang La Mã, quá 12 thì để số thường');

  console.log('Kiểm form và nhắc nhở');
  kiem(NV.kiemForm(null, 'x', {}, [CC[0]]) === 'Chọn loại văn bản', 'chưa chọn loại văn bản thì báo');
  kiem(NV.kiemForm(MAU_TT, '', o1, [CC[0]]) === 'Ghi nội dung Về việc', 'chưa ghi Về việc thì báo');
  kiem(/Tình hình thực tế/.test(NV.kiemForm(MAU_TT, 'x', {}, [CC[0]])), 'thiếu mục bắt buộc thì gọi đúng tên mục');
  kiem(NV.kiemForm(MAU_TT, 'x', o1, []) === 'Chọn ít nhất một căn cứ pháp lý', 'chưa chọn căn cứ nào thì báo');
  kiem(NV.kiemForm(MAU_TT, 'x', o1, [CC[0]]) === '', 'đủ thì không báo gì');
  const nhac = NV.nhacCanCu(NV.canCuDaChon(CC, [1, 6]));
  kiem(nhac.some(x => /căn cứ của bệnh viện/.test(x)), 'nhắc khi chưa có căn cứ của bệnh viện (người ký là người được phân công ký)');
  kiem(nhac.some(x => /cần kiểm tra lại/.test(x)) && nhac.some(x => /chưa tra lại/.test(x)), 'nhắc căn cứ cần kiểm tra và căn cứ chưa tra lại số hiệu');
  kiem(!NV.nhacCanCu(NV.canCuDaChon(CC, [4])).some(x => /căn cứ của bệnh viện/.test(x)), 'đã chọn căn cứ của bệnh viện thì thôi nhắc mục đó');

  console.log('Lượt hỏi máy chủ');
  const may = (tl, fn) => { const sb = sbGia(tl);
    sb.functions = { invoke: async (ten, o) => { sb.goi.push({ loai: 'fn', ten, p: o.body }); return fn(ten, o.body); } };
    MC.datMayChu(sb); return sb; };
  let sb = may({ 'rpc:van_ban_mo': { data: { duoc_soan: true, la_quan_tri: false, khoa_toi: 'Phòng Tổ chức Hành chính',
    mau: [MAU_TT], can_cu: CC, nhiem_vu: [{ id: 1, nhom: 'A', noi_dung: 'Mua sắm ...' }], doi_chieu: DC }, error: null } });
  const man = await NV.moMan();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'van_ban_mo', 'mở màn đúng 1 lượt hỏi (hàm gộp van_ban_mo)');
  kiem(man.duocSoan && man.khoaToi === 'Phòng Tổ chức Hành chính' && man.canCu.length === CC.length, 'mở màn trả quyền, tên phòng và danh mục căn cứ');
  kiem(man.canCu.every(c => c.dong) && man.canCu[0].id === 5, 'danh sách căn cứ đã kèm dòng in và sắp theo thứ bậc (Luật cũ nhất đứng đầu)');
  kiem(man.nhom.length === 1 && man.nhom[0].ds.length === 1, 'nội dung V/v gom theo nhóm nhiệm vụ');

  const THIEU = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.van_ban_mo' } };
  sb = may({ 'rpc:van_ban_mo': THIEU, 'from:mau_van_ban': { data: [MAU_TT], error: null },
    'from:dm_can_cu': { data: CC, error: null }, 'from:dm_nhiem_vu': { data: [], error: null }, 'from:dm_doi_chieu': { data: [], error: null } });
  const man2 = await NV.moMan();
  kiem(man2.canCu.length === CC.length && sb.goi.filter(g => g.loai === 'from').length === 4,
    'máy chủ chưa có hàm gộp (máy đang giữ bản cũ) thì lùi về hỏi từng bảng, không để trắng màn');

  console.log('Lưu nháp rồi dựng Word');
  PH.datToi({ id: 'nguoi-1', ho_ten: 'Bùi Lê Duy Linh' });
  sb = may({ 'from:van_ban_nhap': { data: { id: 'nhap-1' }, error: null } },
    async (ten, body) => ({ data: { ok: true, ten: 'To trinh - Sua chua may X-quang.docx', url: 'https://x/y.docx', text: '...' }, error: null }));
  const kq = await NV.dungWord(MAU_TT, 'Sửa chữa máy X-quang', o1, NV.canCuDaChon(CC, [2]), [2], null, 'Phòng Tổ chức Hành chính');
  kiem(!kq.loi && kq.nhapId === 'nhap-1' && kq.ten.endsWith('.docx'), 'dựng Word xong trả tên file và mã bản nháp');
  const goiFn = sb.goi.find(g => g.loai === 'fn');
  kiem(goiFn && goiFn.ten === 'soan-mau' && goiFn.p.action === 'ghep' && goiFn.p.nhap_id === 'nhap-1',
    'gọi soan-mau với thao tác ghep (không qua AI) kèm mã bản nháp');
  kiem(goiFn.p.than.startsWith('Căn cứ ') && goiFn.p.ve_viec === 'Sửa chữa máy X-quang',
    'gửi lên thân văn bản đã dựng sẵn và nội dung Về việc đã bỏ chữ thừa');
  kiem((await NV.dungWord(MAU_TT, '', o1, [], [], null, 'X')).loi === 'Ghi nội dung Về việc', 'thiếu dữ liệu thì không gọi máy chủ, báo ngay tại chỗ');

  ket('soan_van_ban');
})().catch(e => { console.error(e); process.exit(1); });

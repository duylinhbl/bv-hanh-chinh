// 2.15.0: lịch trực ghi chú người trực nghỉ phép (đơn đã duyệt), đặt trên phần CBVC làm ngày.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
global.localStorage = { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = String(v); } };
(async () => {
  const NV = await import(path.join(root, 'src', 'lich_truc/nghiep_vu.js'));
  const nguoi = [{ id: 'thuc', ho_ten: 'Võ Thành Thực', khoa: 'PHÒNG TCHC', nghe_nghiep_ma: 'lai_xe' },
    { id: 'lua', ho_ten: 'Nguyễn Thị Lụa', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'dieu_duong' },
    { id: 'an', ho_ten: 'Trần Văn An', khoa: 'KHOA NỘI', nghe_nghiep_ma: 'bac_si' },
    { id: 'cu', ho_ten: 'Lê Văn Cũ', khoa: 'KHOA NGOẠI', chuc_vu: 'Bác sỹ' },
    { id: 'vp', ho_ten: 'Phạm Thị Vân', khoa: 'PHÒNG TCKT', nghe_nghiep_ma: 'ke_toan' }];
  NV.datDanhBa(NV.dungDanhBa({ nguoi, vi_tri: [], cam: [], duoc_xep: true, nhom: [] }));

  console.log('Ghi chú theo ngày');
  const g = NV.ghiChuNghi([{ ngay: '2026-12-23', nguoi_id: 'thuc' }, { ngay: '2026-12-23', nguoi_id: 'lua' }, { ngay: '2026-12-23', nguoi_id: 'an' },
    { ngay: '2026-12-24', nguoi_id: 'thuc' }, { ngay: '2026-12-24', nguoi_id: 'thuc' }, { ngay: '2026-12-25', nguoi_id: 'cu' }, { ngay: '2026-12-26', nguoi_id: 'vp' }]);
  kiem(g['2026-12-23'] === 'BS An, ĐD Lụa, TX Thực nghỉ phép', 'ghi tên kèm chức danh, bác sĩ trước, rồi điều dưỡng, tài xế: ' + g['2026-12-23']);
  kiem(g['2026-12-24'] === 'TX Thực nghỉ phép', 'một người, không lặp tên');
  kiem(g['2026-12-25'] === 'BS Cũ nghỉ phép', 'chưa có nghề: đoán bác sĩ theo chức vụ như cũ');
  kiem(g['2026-12-26'] === 'Vân nghỉ phép', 'nghề không có chữ viết tắt: chỉ ghi tên');
  kiem(!('2026-12-27' in g) && Object.keys(NV.ghiChuNghi([])).length === 0, 'ngày không ai nghỉ: không có ghi chú');

  console.log('Máy chủ lỗi thì lịch vẫn mở');
  kiem(JSON.stringify(await NV.nghiTrongKy({ tu_ngay: '2026-12-21', den_ngay: '2026-12-27' })) === '{}', 'không gọi được máy chủ: trả rỗng, không ném lỗi');

  console.log('Giao diện, SQL, phiên bản');
  const gd = doc('src/lich_truc/giao_dien.js'), dl = doc('src/lich_truc/du_lieu.js'), sql = doc('supabase/sql/2.15.0_nghi_phep_tren_lich.sql');
  kiem(/oNgay\(n, v => v\.nhom !== 'cbvc'\)\}(\$\{bcNgay\(n\)\})?\$\{gcSoan\(n\)\}\$\{oNgay\(n, v => v\.nhom === 'cbvc'\)/.test(gd), 'màn Sửa: ghi chú đặt trên Hấp sấy, Viện phí');
  // 2.23.3 (anh Linh "Sửa giống mẫu"): nghỉ phép in thành dòng theo khoảng ngày dưới "* CBVC LÀM NGÀY:", bỏ bảng Ghi chú riêng.
  kiem(!/\* GHI CHÚ:/.test(gd) && /\* CBVC LÀM NGÀY:<\/b><\/p>\$\{bcr\}/.test(gd) && /NV\.nghiTheoKhoang\(NV\.nghiDaNap\(\)\)/.test(gd), 'bản in: nghỉ phép theo khoảng ngày dưới phần CBVC làm ngày (mẫu lịch Tết)');
  kiem((gd.match(/NV\.nghiTrongKy\(ky\)/g) || []).length === 2 && /inLich\(ky, m, gc\)/.test(gd), 'màn Xem và màn Sửa đều lấy ghi chú, truyền sang bản in');
  kiem(/rpc\('nghi_phep_tren_lich'/.test(dl) && !/rpc\(/.test(doc('src/lich_truc/nghiep_vu.js')), 'chỉ lớp dữ liệu gọi máy chủ');
  kiem(/d\.trang_thai = 'da_duyet'/.test(sql) && /not n\.khong_truc/.test(sql) && /v\.nhom = 'truc'/.test(sql) && /-- HOÀN TÁC/.test(sql), 'SQL: chỉ đơn đã duyệt, chỉ người có trực, có HOÀN TÁC');
  kiem(!/ly_do|loai_nghi_ma\b.*returns/.test(sql.split('-- ===== Phần 2')[0].split('-- ===== Phần 1')[1]), 'hàm không trả lý do nghỉ');
  { const [a, b] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.\d+'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && b >= 15), 'phiên bản từ 2.15.0'); }

  console.log('Soạn văn bản: tìm căn cứ, tìm loại văn bản');
  const VB = await import(path.join(root, 'src', 'van_ban/nghiep_vu.js'));
  const CC = [{ id: 1, loai: 'Nghị định', so_hieu: '96/2023/NĐ-CP', trich_yeu: 'Quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh', trang_thai: 'Còn hiệu lực' },
    { id: 2, loai: 'Luật', so_hieu: '25/2008/QH12', trich_yeu: 'Luật Bảo hiểm y tế', trang_thai: 'Hết hiệu lực' },
    { id: 3, loai: 'Quyết định', so_hieu: '10/QĐ-BVĐK', co_quan: 'Bệnh viện đa khoa Cao su Dầu Tiếng', trich_yeu: 'Quy định giá cụ thể dịch vụ KCB', trang_thai: 'Còn hiệu lực' }];
  kiem(VB.locCanCu(CC, 'nd 96').map(c => c.id).join() === '1', 'gõ "nd 96" ra Nghị định 96/2023');
  kiem(VB.locCanCu(CC, 'gia dich vu').map(c => c.id).join() === '3', 'gõ chữ trong trích yếu, không dấu');
  kiem(VB.locCanCu(CC, 'nghi dinh kham').map(c => c.id).join() === '1', 'nhiều chữ không cần đúng thứ tự, tìm cả theo loại');
  kiem(VB.canCuChonDuoc(CC, []).map(c => c.id).join() === '1,3' && VB.canCuChonDuoc(CC, [2]).length === 3, 'hết hiệu lực không hiện để chọn, trừ khi bản nháp đã chọn');
  kiem(VB.goiYCanCu([{ nhom: 'n', so_hieu_ds: '25/2008/QH12; 96/2023/NĐ-CP' }], CC, 'n').join() === '1', 'căn cứ gợi ý của nhóm bỏ văn bản hết hiệu lực');
  const MAU = [{ ma: 'tt', ten: 'Tờ trình gửi Giám đốc', mo_ta: 'Xin duyệt' }, { ma: 'qd', ten: 'Quyết định của Giám đốc', mo_ta: 'Ban hành' }, { ma: 'cv', ten: 'Công văn', mo_ta: 'Gửi Sở Y tế' }];
  kiem(VB.locMau(MAU, 'quyet dinh').map(m => m.ma).join() === 'qd' && VB.locMau(MAU, 'so y te').map(m => m.ma).join() === 'cv', 'tìm loại văn bản theo tên và mô tả, không dấu');
  kiem(VB.locMau(MAU, '').length === 3, 'ô tìm loại để trống thì hiện đủ');
  const gvb = doc('src/van_ban/giao_dien.js'), sql2 = doc('supabase/sql/2.15.0_can_cu_soan_vb.sql');
  kiem(/id="vbtimmau"/.test(gvb) && /id="vbtim"/.test(gvb) && !/S\.moCanCu \? `<input id="vbtim"/.test(gvb), 'màn Soạn: ô tìm loại văn bản và ô tìm căn cứ luôn có');
  kiem(!/Chọn loại văn bản, chọn căn cứ pháp lý|Chỗ nào bỏ trống mà văn bản/.test(gvb), 'không còn dòng hướng dẫn trên màn');
  kiem((sql2.match(/"so_hieu": /g) || []).length === 170 && (sql2.match(/"thu_tu": /g) || []).length === 43 && (sql2.match(/"so_hieu_ds": /g) || []).length === 16, 'SQL nạp đủ 170 căn cứ, 43 nhiệm vụ, 16 đối chiếu');
  kiem(/"so_hieu": "21\/2023\/TT-BYT"[\s\S]{0,600}"trang_thai": "Cần kiểm tra"/.test(sql2) && /"so_hieu": "10\/QĐ-BVĐK"/.test(sql2), 'giữ nguyên trạng thái như file (TT 21/2023 Cần kiểm tra), có QĐ 10/QĐ-BVĐK');
  kiem(/hoat_dong = false/.test(sql2) && !/delete from dm_can_cu;\n  insert/.test(sql2) && /-- HOÀN TÁC/.test(sql2) && /sao_luu_can_cu_2150/.test(sql2), 'nạp theo số hiệu, căn cứ không còn trong file thì ẩn, không xoá; có sao lưu, HOÀN TÁC');
  ket('v2150 ghi chú nghỉ phép trên lịch trực, căn cứ soạn văn bản');
})();

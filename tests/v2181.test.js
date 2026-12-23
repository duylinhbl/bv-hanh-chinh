// 2.18.1: đơn nghỉ chỉ người duyệt đúng luật (trưởng bộ phận của khoa/phòng, không có mới đến Quản trị) thấy nút Duyệt và duyệt được.
// Anh Linh 23/12: "sao chỗ k nội gửi nghỉ phép mà tui duyệt là sao? Tk duyệt mà".
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  console.log('Máy chủ: người duyệt đơn nghỉ');
  const s = doc('supabase/sql/2.18.1_duyet_don_nghi.sql');
  kiem(/'public\.lich_truc_mo\(date\)'/.test(s) && /and h\.id = any\(ds_duyet_don_nghi\(t\.khoa_phong_id, t\.nguoi_nghi\)\),/.test(s), 'nút Duyệt theo danh sách người duyệt của đơn');
  kiem(/v_me = any\(ds_duyet_don_nghi\(v_d\.khoa_phong_id, v_d\.nguoi_nghi\)\)/.test(s), 'hàm duyệt chặn người ngoài danh sách (Quản trị khi khoa có trưởng bộ phận)');
  kiem(/Phần 0: đối chiếu/.test(s) && /sao_luu_ham_2181/.test(s) && /-- HOÀN TÁC/.test(s) && /Phần 3: đạt/.test(s), 'đối chiếu trước khi chạy, sao lưu hàm, tự kiểm, HOÀN TÁC');
  const d = doc('supabase/sql/2.14.0_don_nghi.sql');
  kiem(/trưởng bộ phận khoa\/phòng người nghỉ, trừ chính người nghỉ; không có ai thì quản trị/.test(d), 'luật người duyệt giữ như 2.14.0 (thông báo dùng cùng luật)');
  console.log('Máy chủ: Ban Giám đốc trực không bù');
  const g = doc('supabase/sql/2.18.1_bgd_khong_bu.sql');
  kiem(/add column khong_bu boolean/.test(g) && /values \('lanh_dao', 'Ban Giám đốc \(trực không bù\)', 5, 50, true\)/.test(g), 'nhóm chấm công Ban Giám đốc, không nghỉ bù');
  kiem(/and not khong_bu\(t\.id\) then 'B'/.test(g) && /'Bùi Minh Quốc', 'Trần Bích Nữ'/.test(g), 'tính bảng công: không ghi B cho nhóm này; sếp Quốc, sếp Nữ');
  kiem(/0 ngày bù/.test(g) && /-- HOÀN TÁC/.test(g), 'tự kiểm không còn ngày bù; HOÀN TÁC');
  kiem((doc('tools/doi_chieu_cong_lich.sql').match(/khong_bu\(/g) || []).length === 2, 'đối chiếu công với lịch theo cùng luật');
  { const [x, y, z] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number); kiem(x > 2 || (x === 2 && (y > 18 || (y === 18 && z >= 1))), 'phiên bản từ 2.18.1'); }
  ket('v2181 người duyệt đơn nghỉ');
})().catch(e => { console.error(e); process.exit(1); });

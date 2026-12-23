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
  kiem(/\('lanh_dao', 'I', 1, 0, 0, 0\), \('lanh_dao', 'T', 1, 0, 0, 0\), \('lanh_dao', 'X', 1, 0, 0, 0\)/.test(g), 'Ban Giám đốc: trực T7, CN, lễ không cộng vào công hành chính');
  {
    const NV = await import(path.join(R, 'src/cham_cong/nghiep_vu.js'));
    const kh = ['X', 'I'].map(ma => ({ ma, cong_thuong: 1, cong_t7: ma === 'I' ? 2 : 1, cong_cn: 1, cong_le: ma === 'I' ? 3 : 1, cong_lan_banh: 0 }));
    const S = { kh: Object.fromEntries(kh.map(k => [k.ma, k])), nk: { lanh_dao: { I: { cong_thuong: 1, cong_t7: 0, cong_cn: 0, cong_le: 0 } } } };
    const q = { nhom_cong: 'lanh_dao' }, tk = { nhom_cong: 'truc_24' }, o = { k: 'I', p: '24' };
    kiem(NV.congO(S, o, q, 'thuong') === 1 && NV.congO(S, o, q, 't7') === 0 && NV.congO(S, o, tk, 't7') === 2,
      'sếp Quốc trực T7: 0 công hành chính (khoa trực vẫn 2), ngày thường 1');
  }
  kiem((doc('tools/doi_chieu_cong_lich.sql').match(/khong_bu\(/g) || []).length === 2, 'đối chiếu công với lịch theo cùng luật');
  { const [x, y, z] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number); kiem(x > 2 || (x === 2 && (y > 18 || (y === 18 && z >= 1))), 'phiên bản từ 2.18.1'); }
  ket('v2181 người duyệt đơn nghỉ');
})().catch(e => { console.error(e); process.exit(1); });

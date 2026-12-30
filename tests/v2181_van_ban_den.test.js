// 2.18.1: Văn bản đến — tải tệp, tên tệp gốc, trích yếu; chỉ đưa vào Mới văn bản dính bệnh viện (đọc Nơi nhận trong tệp).
// Kiểm tĩnh tệp SQL, chữ màn hình. Công cụ trên máy chủ kiểm ở tests/ioffice_*.test.py.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const NV = await import(path.join(R, 'src', 'van_ban_den/nghiep_vu.js'));
  console.log('Màn hình');
  kiem(NV.dsThe({ trinh: true }, { moi: 2 }).map(t => t.ten).join(',') === 'Mới,Chờ trình,Khác,Không liên quan,Sổ văn bản đến', 'người trình có thẻ Không liên quan (3.1.0: Bỏ qua gộp vào)');
  kiem(NV.TRANG_THAI.khong_lq === 'Không liên quan' && NV.TRANG_THAI.cho_loc === 'Đang lọc', 'chữ trạng thái mới');
  const gd = doc('src/van_ban_den/giao_dien.js');
  kiem(gd.includes("o('Nơi nhận'") && gd.includes('the.length > 3 ? 2'), 'chi tiết hiện Nơi nhận đọc được; 4 thẻ xếp 2 cột');
  console.log('Máy chủ (tệp SQL)');
  const sql = doc('supabase/sql/2.18.1_van_ban_den_loc.sql');
  kiem(/'cho_loc'/.test(sql) && /van_ban_den_loc\(p_nguon text, p_ds jsonb\)/.test(sql), 'văn bản mới chờ lọc, hàm van_ban_den_loc');
  kiem(/p_file_ten text default null/.test(sql) && /file_ten = coalesce\(left\(nullif\(btrim\(p_file_ten\)/.test(sql), 'ghi tên tệp gốc khi tải xong');
  kiem(/when 'khong_lq' then v\.trang_thai = 'khong_lq'/.test(sql) && /v\.trang_thai in \('moi', 'bo_qua', 'khong_lq'\)/.test(sql), 'thẻ Không liên quan, trình được, đưa lại được');
  kiem(sql.includes("(tệp|file|tập tin)\\s+đính\\s+kèm") && sql.includes('set loi = null where file_path is null'), 'sửa trích yếu đã lấy, tải lại tệp lỗi');
  kiem(/to service_role;/.test(sql) && !/van_ban_den_loc\(text, jsonb\)[^;]*to authenticated/.test(sql), 'hàm lọc chỉ cho máy chủ');
  kiem(/HOÀN TÁC \(chạy tay/.test(sql) && /sao_luu_ham_2181_vbd/.test(sql) && /enable row level security/.test(sql), 'có HOÀN TÁC, bảng sao lưu bật RLS');
  kiem(/'KT181'/.test(sql), 'chạy thử tự lùi');
  ket('v2181 Văn bản đến: tệp, lọc dính bệnh viện');
})().catch(e => { console.error(e); process.exit(1); });

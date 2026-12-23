// 2.18.3: Văn bản đến — nhận dạng chữ ảnh quét để đọc Nơi nhận; lọc lại không báo lần nữa. Kiểm tệp SQL và công cụ.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const sql = doc('supabase/sql/2.18.3_van_ban_den_nhan_dang.sql'), dt = doc('tools/ioffice/doc_tep.py'), lv = doc('tools/ioffice/lay_van_ban.py');
console.log('Máy chủ (tệp SQL)');
kiem(/if v_cu is null then v_bao := v_bao \+ 1/.test(sql) && /if v_bao > 0 then/.test(sql), 'chỉ báo văn bản lọc lần đầu; lọc lại không báo lần nữa');
kiem(sql.includes("v.loc = 'khong_doc' and v.trang_thai = 'moi' and v.so_den is null") && !/set trang_thai = 'cho_loc', loc = null/.test(sql), 'văn bản không đọc được chưa ai đụng tới lọc lại, giữ dấu đã báo');
kiem(/'KT183'/.test(sql) && /HOÀN TÁC \(chạy tay/.test(sql) && /sao_luu_ham_2183_vbd enable row level security/.test(sql) && /sao_luu_vbd_2183 enable row level security/.test(sql), 'chạy thử tự lùi, HOÀN TÁC, bảng sao lưu bật RLS');
kiem(!/van_ban_den_loc\(text, jsonb\) to authenticated/.test(sql), 'hàm lọc chỉ cho máy chủ');
console.log('Công cụ');
kiem(/"tesseract", os\.path\.join\(d, x\), "stdout", "-l", "vie"/.test(dt) && /def chu_day_du/.test(dt) && /class HetGio/.test(dt), 'nhận dạng chữ tiếng Việt trang cuối PDF ảnh quét; hết giờ thì chờ lần sau');
kiem(/doc_tep\.chu_day_du\(b, nghiep_vu\.duoi_tep\(p, b\[:8\]\), het_luc\)/.test(lv) && /except doc_tep\.HetGio/.test(lv) && /time\.time\(\) \+ 600/.test(lv), 'lọc dùng nhận dạng chữ, giới hạn 10 phút một lượt');
ket('v2183 Văn bản đến: nhận dạng chữ ảnh quét');

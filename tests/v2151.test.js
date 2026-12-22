// 2.15.1: thông báo của đơn nghỉ không đánh dấu Khẩn.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
const sql = doc('supabase/sql/2.15.1_bo_khan_don_nghi.sql'), goc = doc('supabase/sql/2.14.0_don_nghi.sql');
const phan2 = sql.split('-- ===== Phần 2')[1].split('-- ===== Phần 3')[0];
kiem((goc.match(/gui_tb_noi_bo\([\s\S]*?, true\);/g) || []).length === 6, '2.14.0 có đúng 6 thông báo đơn nghỉ đánh dấu Khẩn (bản này bỏ cả 6)');
kiem(/regexp_replace\(replace\(r\.dinh_nghia, E'\\r', ''\), ', true\\\);', '\);', 'g'\)/.test(phan2), 'bỏ tham số khẩn ở cuối mọi lời gọi thông báo của 3 hàm đơn nghỉ');
kiem(/v_n <> 2/.test(sql) && /tao_don_nghi\(uuid,text,date,date,text,jsonb\)/.test(sql) && /duyet_don_nghi\(uuid,boolean,text\)/.test(sql) && /khth_xac_nhan_don_nghi\(uuid,boolean,text\)/.test(sql), 'đối chiếu trước: mỗi hàm đúng 2 chỗ, khác thì dừng');
kiem(/update public\.thong_bao set khan = false where id in \(select id from public\.sao_luu_tb_khan_2151\)/.test(sql) && /'Lịch trực đã điều chỉnh: % nghỉ'/.test(sql), 'thông báo đơn nghỉ đã gửi bỏ Khẩn, lưu id để hoàn tác');
kiem(!/Đề nghị đổi trực|Đổi trực đã được duyệt/.test(phan2), 'thông báo đổi trực không đổi');
kiem(/-- HOÀN TÁC/.test(sql) && /sao_luu_ham_2151/.test(sql) && /set khan = true where id in \(select id from public\.sao_luu_tb_khan_2151\)/.test(sql), 'có sao lưu và HOÀN TÁC');
{ const [a, b, c] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && (b > 15 || (b === 15 && c >= 1))), 'phiên bản từ 2.15.1'); }
ket('v2151 thông báo đơn nghỉ không Khẩn');

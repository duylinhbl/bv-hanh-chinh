// v224: nút Back điện thoại (lịch sử mỗi bước một số n) + chỗ hổng 1 (người nhận không dời hạn/đổi người giao)
// + chỗ hổng 2 (khoá lịch trực đã qua / đã công bố). Kiểm trình duyệt thật ở nut_back.test.js.
const fs=require('fs'),d=__dirname+'/../';const{kiem,ket}=require('./lib');
const a=fs.readFileSync(d+'supabase/sql/v224a_viec_bao_ve_cot.sql','utf8');
const b=fs.readFileSync(d+'supabase/sql/v224b_lich_truc_khoa.sql','utf8');
const app=fs.readFileSync(d+'src/khung/giao_dien.js','utf8');
const nv=fs.readFileSync(d+'src/viec/nghiep_vu.js','utf8');
kiem(/before update on public\.viec/.test(a)&&/viec_cot_bi_chan\(old, new/.test(a),'máy chủ: trigger chặn cột trước khi sửa việc');
kiem((a.match(/assert /g)||[]).length>=8&&/HOÀN TÁC/.test(a),'v224a có ≥8 tự kiểm và đường lùi');
kiem(/doiHan: \(laNguoiGiao \|\| \(laNhan && !v\.han\)\)/.test(nv),'giao diện: chỉ người giao thấy nút dời hạn (người nhận chỉ đặt khi chưa có hạn)');
kiem(/lich_truc_ngay_qua_bi_doi/.test(b)&&/Kỳ đã công bố không xoá được/.test(b)&&/HOÀN TÁC/.test(b),'v224b: khoá ngày đã qua, không xoá kỳ đã công bố, có đường lùi');
kiem(/function ghiBuoc\(\)/.test(app)&&/function datGoc\(\)/.test(app)&&/lopTren\(\)/.test(app),'khung: lịch sử theo bước, mục gốc, Back đóng khung phủ trước');
kiem(/const sang=t=>\{if\(tab!==t\|\|manCon\.length\)doiTab\(t\)\}/.test(app),'mở từ thông báo: sang tab bằng 1 bước lịch sử rồi mới mở màn con');
kiem(!/history\.replaceState\(null/.test(app),'không xoá trạng thái lịch sử khi đọc link thông báo');
ket('v224');

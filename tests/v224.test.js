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
const c=fs.readFileSync(d+'supabase/sql/v224c_nhac_qua_han_vat_tu.sql','utf8');
kiem(/qh between 4 and 30 and qh % 3 = 0/.test(c)&&/'vqh30'/.test(c)&&/quá hạn 33 ngày: thôi/.test(c),'v224c: việc quá hạn >3 ngày nhắc tiếp mỗi 3 ngày tới ngày 30');
kiem(/nhac_qua_han_tong_hop/.test(c)&&/loai='tqh'/.test(c)&&/\.\/\?t=giao/.test(c),'v224c: người giao nhận 1 tin tổng hợp quá hạn mỗi sáng, chống trùng');
kiem(/nhac_vat_tu_chon/.test(c)&&/loai='vtkhoa'/.test(c)&&/'da_gui','da_duyet'/.test(c),'v224c: nhắc khoa chưa gửi đơn, tự khoá kỳ 1 lần khi quá hạn');
kiem((c.match(/assert /g)||[]).length>=12&&/HOÀN TÁC/.test(c),'v224c có ≥12 tự kiểm và đường lùi');
kiem(/\['lt','giao','vt'\]\.includes\(q\.get\('t'\)\)/.test(app),'mở link nhắc ?t=giao / ?t=vt đúng tab');
const dd=fs.readFileSync(d+'supabase/sql/v224d_da_nhan_viec.sql','utf8'), ee=fs.readFileSync(d+'supabase/sql/v224e_vat_tu_da_nhan_hang.sql','utf8');
kiem(/after update of trang_thai on public\.viec/.test(dd)&&/đã nhận việc/.test(dd)&&(dd.match(/assert /g)||[]).length>=6&&/HOÀN TÁC/.test(dd),'v224d: người nhận bấm đã nhận → báo người giao, có tự kiểm và đường lùi');
kiem(/vpp_da_nhan_hang/.test(ee)&&/vpp_khoa_sau_nhan/.test(ee)&&!/^\s*(revoke|grant)/m.test(ee)&&(ee.match(/assert /g)||[]).length>=6&&/HOÀN TÁC/.test(ee),'v224e: khoa xác nhận nhận hàng, đơn đứng yên sau nhận, có tự kiểm và đường lùi');
const vg=fs.readFileSync(d+'src/viec/giao_dien.js','utf8'), tg=fs.readFileSync(d+'src/thong_bao/giao_dien.js','utf8');
kiem(!/id="nhanv"/.test(vg)&&/if \(q\.nhanViec\) NV\.nhanViec\(id/.test(vg),'v226: không còn nút Đã nhận việc, người nhận mở việc là tự ghi');
kiem(/if \(NV\.tuGhiDaDoc\(ct\)\) ghiDoc\(\)/.test(tg)&&!/ic\('xong', 'Đã đọc'\)/.test(tg),'v226: không còn bấm Đã đọc, mở tin là tự ghi (lỗi mạng mới hiện nút thử lại)');

// 2.1.0: thẻ thông báo phân biệt đã đọc / chưa đọc bằng lớp riêng, không dùng viền (viền xanh cũng hiện khi vừa chạm trên điện thoại)
kiem(/tb-moi/.test(tg)&&/tb-doc/.test(tg)&&!/border-width:2px/.test(tg),'2.1.0: thẻ chưa đọc / đã đọc có lớp riêng, bỏ viền dày dễ lẫn');
const css=fs.readFileSync(require('path').join(__dirname,'..','style.css'),'utf8');
kiem(/@media \(hover:hover\)\{\.card\[data-id\]:hover/.test(css)&&/\.card\.tb-moi\{border-left:4px/.test(css),'2.1.0: viền xanh khi rê chuột chỉ trên máy có chuột, không dính lại trên điện thoại');
// 2.1.1: thêm người phối hợp ở chi tiết việc không lấy danh bạ lưu trên máy (A().DB), chọn khoa/phòng → người
kiem(!/A\(\)\.DB/.test(vg)&&/NV\.moChonPH\(\)/.test(vg)&&/function oChonPH\(/.test(vg)&&(vg.match(/oChonPH\(/g)||[]).length>=3,'2.1.1: thêm phối hợp (giao việc và chi tiết) dùng chung ô chọn khoa/phòng → người, danh sách từ máy chủ');
kiem(/Đã đủ \$\{NV\.TOI_DA_PH\} người phối hợp \(tối đa/.test(vg),'2.1.1: đủ người phối hợp thì nói rõ, không giấu ô thêm');
ket('v224');

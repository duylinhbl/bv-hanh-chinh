// v213: gom lượt hỏi ở màn Lịch trực, Lịch công tác, Vật tư, Tài khoản (tĩnh; chạy thật nằm ở v212_trinh_duyet)
const fs=require('fs'),d=__dirname+'/../';const {kiem,ket}=require('./lib.js');
const lich=fs.readFileSync(d+'lich.js','utf8'),ct=fs.readFileSync(d+'ct.js','utf8'),vpp=fs.readFileSync(d+'src/vat_tu/du_lieu.js','utf8'),app=fs.readFileSync(d+'app.js','utf8');
const sql=fs.readFileSync(d+'supabase/sql/v213_gom_lich.sql','utf8');
// v214: hai màn Lịch đã tách 3 lớp — lượt hỏi nằm ở lớp dữ liệu src/*/du_lieu.js
const ltd=fs.readFileSync(d+'src/lich_truc/du_lieu.js','utf8'),ctd=fs.readFileSync(d+'src/lich_ct/du_lieu.js','utf8');
kiem(/rpc\('lich_truc_mo', \{ p_tu: hom \}\)/.test(ltd)&&/baoLui\('lich_truc_mo'/.test(ltd)&&/Promise\.all\(\[/.test(ltd),'Lịch trực: 1 lượt lich_truc_mo, lỗi thì lùi về cách cũ (hỏi song song)');
kiem(/rpc\('lich_ct_mo', \{ p_tu: tu, p_den: den \}\)/.test(ctd)&&/rpc\('duoc_them_lich_ct'\)/.test(ctd),'Lịch công tác: 1 lượt lich_ct_mo; lỗi thì lùi, vẫn hỏi quyền lịch công tác');
kiem(/bv_danhba_v1/.test(ctd),'Lịch công tác: danh bạ lấy từ bản đã lưu trên máy');
kiem(/rpc\('vat_tu_mo'\)/.test(vpp)&&/Promise\.all\(\[\s*sb\(\)\.from\('vpp_dang_ky'\)[\s\S]*vpp_bao_gia[\s\S]*vpp_khoa[\s\S]*vpp_han_muc/.test(vpp),'Vật tư: v217 gộp 1 lượt vat_tu_mo; lùi bản thì đơn, giá, khoa, hạn mức vẫn hỏi cùng lúc');
kiem((vpp.match(/from\('vpp_bao_gia'\)/g)||[]).length>=1&&!/bg2/.test(vpp),'Vật tư: bảng giá hỏi 1 lần (bỏ nhánh hỏi lại)');
{const tk=fs.readFileSync(d+'src/tai_khoan/giao_dien.js','utf8'),tkd=fs.readFileSync(d+'src/tai_khoan/du_lieu.js','utf8');
kiem(/Promise\.all\(\[NV\.moTaiKhoan\(me\), A\(\)\.push\.trangThai\(\)\]\)/.test(tk)&&/rpc\('tai_khoan_mo'\)/.test(tkd),'Tài khoản: v218 gộp 1 lượt tai_khoan_mo, đọc trạng thái thông báo trên máy cùng lúc');}
kiem(/security invoker/i.test(sql)&&!/security definer/i.test(sql),'hàm gộp chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(/revoke all on function public\.lich_truc_mo\(date\) from public, anon/.test(sql)&&/revoke all on function public\.lich_ct_mo\(date, date\) from public, anon/.test(sql),'khách chưa đăng nhập không gọi được');
ket('v213');

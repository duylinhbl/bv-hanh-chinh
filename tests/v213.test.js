// v213: gom lượt hỏi ở màn Lịch trực, Lịch công tác, Vật tư, Tài khoản (tĩnh; chạy thật nằm ở v212_trinh_duyet)
const fs=require('fs'),d=__dirname+'/../';const {kiem,ket}=require('./lib.js');
const lich=fs.readFileSync(d+'lich.js','utf8'),ct=fs.readFileSync(d+'ct.js','utf8'),vpp=fs.readFileSync(d+'vpp.js','utf8'),app=fs.readFileSync(d+'app.js','utf8');
const sql=fs.readFileSync(d+'supabase/sql/v213_gom_lich.sql','utf8');
kiem(/rpc\('lich_truc_mo',\{p_tu:today\}\)/.test(lich)&&/else\{\s*await nap\(\)/.test(lich),'Lịch trực: 1 lượt lich_truc_mo, lỗi thì lùi về cách cũ');
kiem(/function apNap\(o\)/.test(lich)&&/apNap\(\{nguoi:a\.data/.test(lich),'nap() cũ và hàm gộp dùng chung apNap (một chỗ gán dữ liệu)');
kiem(/rpc\('lich_ct_mo',\{p_tu:start,p_den:end\}\)/.test(ct)&&/const dl=await tai\(start,end\)/.test(ct),'Lịch công tác: 1 lượt lich_ct_mo cho lịch + thành phần + khoa + quyền');
kiem(/bv_danhba_v1/.test(ct)&&/if\(!coTen\)await nap\(\)/.test(ct),'Lịch công tác: danh bạ lấy từ bản đã lưu, chưa có mới hỏi');
kiem(/tai\._q/.test(ct),'lùi về cách cũ khi đã có danh bạ lưu vẫn hỏi quyền duoc_phat');
kiem(/Promise\.all\(\[\s*sb\.from\('vpp_dang_ky'\)[\s\S]*vpp_bao_gia[\s\S]*vpp_khoa[\s\S]*vpp_han_muc/.test(vpp),'Vật tư: đơn, giá, khoa, hạn mức hỏi cùng lúc');
kiem((vpp.match(/from\('vpp_bao_gia'\)/g)||[]).length>=1&&!/bg2/.test(vpp),'Vật tư: bảng giá hỏi 1 lần (bỏ nhánh hỏi lại)');
kiem(/Promise\.all\(\[sb\.rpc\('xem_tai_chinh'\),pushTrangThai\(\)\]\)/.test(app),'Tài khoản: quyền tài chính và trạng thái thông báo hỏi cùng lúc');
kiem(/security invoker/i.test(sql)&&!/security definer/i.test(sql),'hàm gộp chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(/revoke all on function public\.lich_truc_mo\(date\) from public, anon/.test(sql)&&/revoke all on function public\.lich_ct_mo\(date, date\) from public, anon/.test(sql),'khách chưa đăng nhập không gọi được');
ket('v213');

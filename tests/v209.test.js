// v209 (11/12/2026) — anh Linh: "rất lag sau khi nhấn 1-2 việc, đọc thông báo load không nổi",
// "chỉ những ai lên vật tư mới thấy menu vật tư", và 5 lỗi trong loi_app bản v208.
// Đo trước khi sửa: máy chủ trả lời 3–5ms (EXPLAIN ANALYZE dưới quyền người dùng thật),
// nên chậm nằm ở app: số lượt đi về, GPS chờ, và các màn tải muộn đè lên nhau.
const fs=require('fs'),d=__dirname+'/../';
const app=fs.readFileSync(d+'app.js','utf8'),ct=fs.readFileSync(d+'ct.js','utf8'),vpp=fs.readFileSync(d+'src/vat_tu/nghiep_vu.js','utf8'),ctg=fs.readFileSync(d+'src/lich_ct/giao_dien.js','utf8');
const sql=fs.readFileSync(d+'supabase/sql/v209_quyen_vat_tu.sql','utf8');
const {kiem,ket}=require('./lib.js');
const than=(src,ten)=>{const i=src.indexOf(ten);if(i<0)return '';const j=src.indexOf('\nasync function ',i+10),k=src.indexOf('\nfunction ',i+10);
  const e=[j,k].filter(x=>x>0);return src.slice(i,e.length?Math.min(...e):undefined)};
// v215: màn Việc chuyển sang src/viec/ (3 lớp) — các luật dưới kiểm ở đó.
const vg=fs.readFileSync(d+'src/viec/giao_dien.js','utf8'),vn=fs.readFileSync(d+'src/viec/nghiep_vu.js','utf8'),vd=fs.readFileSync(d+'src/viec/du_lieu.js','utf8'),s15=fs.readFileSync(d+'supabase/sql/v215_viec_3_lop.sql','utf8');
const vct=than(vg,'async function veChiTiet('),gcn=than(vg,'async function guiCapNhat('),tbg=fs.readFileSync(d+'src/thong_bao/giao_dien.js','utf8'),tbd=fs.readFileSync(d+'src/thong_bao/du_lieu.js','utf8'),tb=than(tbg,'async function veChiTiet('),tbds=than(tbg,'async function ve(');

console.log('1. Chậm khi mở việc / đọc thông báo');
kiem(!/for\(const c of cn\|\|\[\]\)\{if\(c\.anh_path\)\{const r=await/.test(vct),'không còn ký link ảnh NỐI ĐUÔI từng cái (mỗi ảnh một lượt đi về)');
kiem(/createSignedUrls\(/.test(vd)&&/NV\.kyAnh\(anh\.map/.test(vct),'ảnh ký một lượt cho tất cả (createSignedUrls)');
kiem(/data-tai=/.test(vg)&&/NV\.kyTep\(a\.dataset\.tai/.test(vct)&&!/\.map\([^)]*kyTep/.test(vg),'link tệp chỉ ký khi bấm Tải (v210 thay cho ký song song)');
kiem(/timeout:cao\?5000:3000,maximumAge:30000/.test(app),'GPS chờ tối đa ~8 giây, không còn 2 × 10 giây');
kiem(/Promise\.all\(\[hoanTat \? layViTri\(\) :[^\]]*anh \? nen\(f\)/.test(vn),'lấy GPS (khi hoàn tất) và nén ảnh cùng lúc');
kiem(/A\(\)\.ban\(b\);/.test(gcn),'nút Gửi khoá và quay trong lúc gửi, người dùng không bấm lại');
kiem(/let LUOT=0/.test(app)&&/function ve\(\)\{\n  LUOT\+\+/.test(app)&&/LUOT\+\+; ?manCon\.push/.test(app),'mỗi lần đổi màn tăng LUOT');
kiem(/if \(!conMoi\(l\) \|\| !khung\(\)\) return;/.test(vct)&&/if \(!conMoi\(l\) \|\| !khung\(\)\) return;/.test(tb)&&/if \(!conMoi\(l\) \|\| !khung\(\)\) return;/.test(tbds),'màn tải muộn không đè lên màn mới (việc, thông báo, danh sách tin)');
kiem(!/postgres_changes/.test(app),'tự bấm "Đã đọc" không còn kéo người đang đọc về danh sách (v210 bỏ hẳn realtime)');
kiem(/tab==='tb'&&!manCon\.length&&window\.THONGBAO\)THONGBAO\.ve\(\)/.test(app),'tin mới chỉ vẽ lại danh sách khi đang ở danh sách');
kiem(/rpc\('thong_bao_mo'/.test(tbd)&&/Promise\.all\(\[[^]*tinh_hinh_doc/.test(than(tbd,'export async function moTB(')),'chi tiết thông báo: 1 lượt thong_bao_mo (lùi: các câu bắn cùng lúc)');
kiem(!/toast\('Đã xác nhận'\);demTB\(\);veChiTietTB\(id\)/.test(tb),'"Đã đọc" đổi tại chỗ, không tải lại cả màn');
kiem(/Promise\.race\(\[navigator\.serviceWorker\.ready/.test(app),'serviceWorker.ready có hạn chờ — màn Việc không treo "Đang tải" trên trình duyệt Zalo');
kiem(/const quayLai=\(\)=>manCon\.length\?history\.back\(\):ve\(\)/.test(app)&&!/\$\('#lui'\)\.onclick=ve;/.test(app),'nút Quay lại đi theo lịch sử, chồng màn con không lệch');

console.log('2. Lỗi trong loi_app v208');
kiem(/if \(!d\) \{ khung\(\)\.innerHTML = /.test(vct)&&/if \(!d\.viec\) return null;/.test(vn),'#30 app.js:880 — việc không tải được (null) thì báo, không nổ');
kiem(/st = \$\('#st'\), gc = \$\('#gc'\)/.test(gcn)&&gcn.indexOf("$('#st')")<gcn.search(/await /),'#29 app.js:953 — đọc ô nhập TRƯỚC mọi await');
kiem(/const ngay = \$\('#ng'\)\.value/.test(ctg)&&/chon = ngay;/.test(ctg),'#33 ct.js:152 — lưu lịch không đọc lại ô sau await');
kiem(/nut\.some\(b => b\.disabled\)\) return; nut\.forEach\(b => b\.disabled = true\)/.test(ctg),'#33 kèm — khoá nút Lưu lịch, bấm 2 lần không tạo 2 lịch / nhắn 2 lần');
kiem(/zaloJSV2\|isReCreate/.test(app),'#31 isReCreate do trình duyệt Zalo chèn — bỏ qua, không ghi lỗi');
{const kn=(fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8'));kiem(/idbHong = true/.test(kn)&&/const qMem = new Map\(\)/.test(kn),'#26 IndexedDB hỏng — chuyển sang hàng đợi tạm trong bộ nhớ (v221: src/khung/nghiep_vu.js)')}
kiem(/p\.catch\(\(\)=>\{\}\)/.test(app)&&!/let idb=moIdb\(\);/.test(app),'#26 lỗi mở kho không còn thành unhandledrejection xoá trắng màn');
kiem(/IndexedDB không phản hồi/.test(app),'#26 máy treo IndexedDB (không báo lỗi) cũng có hạn chờ 3 giây');

console.log('3. Menu Vật tư chỉ cho người lên vật tư');
kiem(/const thayVatTu=NV\.thayVatTu;/.test(app)&&/\["quan_tri", "quan_ly_vat_tu", "nhap_tai_chinh", "lap_don_vat_tu"\]\.some\(\(q\) => coQuyen\(q, m\)\)/.test(app),'một luật duy nhất: quản trị, quản lý vật tư, nhập tài chính, lập đơn vật tư (2.6.0)');
kiem(/const vt=thayVatTu\(me\)/.test(app)&&/tab==='vt'&&!thayVatTu\(me\)/.test(app),'nút thanh điều hướng và cửa #vt dùng CÙNG luật');
kiem(!/\['truong_khoa','tchc','bgd'\]\.includes\(me\.vai_tro\)/.test(app)&&!/'bgd'/.test(vpp),'BGĐ không còn mặc nhiên thấy / nộp vật tư');
kiem(/=> coQuyen\('quan_ly_vat_tu', me\) \|\| coQuyen\('lap_don_vat_tu', me\)/.test(vpp),'nộp đơn: quản lý vật tư hoặc người có quyền lập đơn (3.0.0)');
kiem(/function public\.duoc_len_vt\(\)/.test(sql)&&(sql.match(/duoc_len_vt\(\) and/g)||[]).length>=8,'máy chủ: mọi chính sách GHI đơn vật tư đòi duoc_len_vt()');
kiem(/kiem_thu_pq_p11/.test(sql)&&/P11/.test(sql),'kiểm thử đêm có P11 canh chính sách này');
kiem(/^update public\.nguoi_dung set duoc_nop_don = true where hoat_dong and ho_ten in \(/m.test(sql)&&(sql.match(/'[^']+'/g)||[]).filter(x=>/^'(Nguyễn Thu Hương|Huỳnh Ngọc Như Anh|Dư Ngọc Diệu Anh|Nguyễn Thị Long|Ngô Thị Hải Yến|Nguyễn Kim Ngọc Diệp|Trần Thanh Nam)'$/.test(x)).length===7,'bật cờ Vật tư cho đúng 7 người anh Linh chốt');
console.log('4. Giao nhiều người: chủ trì + phối hợp (v209b)');
const ph=fs.readFileSync(d+'supabase/sql/v209b_phoi_hop.sql','utf8'),fv=than(vg,'async function formViec(');
kiem(/create table if not exists public\.viec_phoi_hop/.test(ph)&&/enable row level security/.test(ph),'bảng viec_phoi_hop có RLS');
kiem(/id\s+uuid not null default gen_random_uuid\(\) unique/.test(ph),'có cột id cho nhật ký (ghi_nhat_ky dùng new.id)');
kiem(/function public\.la_phoi_hop\(p_viec uuid\)[\s\S]{0,80}security definer/.test(ph),'la_phoi_hop SECURITY DEFINER, không vòng lặp RLS');
kiem(/alter policy viec_xem[\s\S]{0,200}la_phoi_hop\(id\)/.test(ph),'người phối hợp XEM được việc');
kiem(/la_phoi_hop\(viec_id\) and trang_thai is null and buoc is null/.test(ph),'người phối hợp gửi ghi chú nhưng KHÔNG kèm trạng thái, KHÔNG ghi bước');
kiem(!/policy[^;]*on public\.viec_phoi_hop for (update|all)/i.test(ph),'không ai SỬA dòng phối hợp (chỉ thêm/bỏ)');
kiem(/Chỉ người giao việc được thêm người phối hợp/.test(ph)&&/trong_pham_vi\(new\.nguoi_id\)/.test(ph)&&/n>=5/.test(ph),'trigger chặn: chỉ người giao, đúng phạm vi, tối đa 5');
kiem(/new\.nguoi_id in \(v\.nguoi_nhan, v\.nguoi_giao\)/.test(ph),'không thêm chủ trì/người giao làm phối hợp');
kiem(/perform gui_push\(array\[new\.nguoi_id\]/.test(ph),'báo push cho người phối hợp');
kiem(/alter policy anh_them[\s\S]{0,300}la_phoi_hop\(v\.id\)/.test(ph),'người phối hợp tải ảnh/file được');
kiem(/kiem_thu_pq_p12/.test(ph)&&/P12/.test(ph),'kiểm thử đêm có P12');
kiem(/ph: PH\.slice\(\)/.test(fv)&&fv.indexOf('ph: PH.slice()')<fv.indexOf('await NV.giao('),'chụp danh sách phối hợp TRƯỚC mọi await');
kiem(/NV\.duPH\(PH\)/.test(fv)&&/\$\{nv \? '' :/.test(fv)&&/TOI_DA_PH = 5/.test(vn),'giao diện: tối đa 5, nhân viên không có ô phối hợp');
kiem(/p_phoi_hop: F\.ph/.test(vn)&&/insert into viec_phoi_hop/.test(s15),'giao việc kèm người phối hợp (v215: cùng 1 giao dịch trên máy chủ)');
kiem(/function public\.viec_mo[\s\S]*?viec_phoi_hop[\s\S]*?\$\$;/.test(s15)&&/rpc\('viec_mo'/.test(vd),'chi tiết tải danh sách phối hợp cùng lượt');
kiem(/capNhat: \(laNhan \|\| opts\.length > 0 \|\| phMo\) && !B/.test(vn)&&/ghiThemBuoc: !!B && \([^\n]*\|\| phMo\)/.test(vn),'người phối hợp thấy ô gửi cập nhật');
kiem(!/phMo[^;]*opts\.push/.test(vn),'người phối hợp không có lựa chọn đổi trạng thái');
kiem(/'ph', case when p_pv = 'toi'|viec_phoi_hop/.test(s15)&&/gopPH\(d\.viec, chuanPH\(d\.ph/.test(vn),'tab Tôi liệt kê cả việc phối hợp');
kiem(/b\.error \? \[\] :/.test(vd),'chưa có bảng phối hợp thì app vẫn chạy (trả rỗng)');

console.log('5. Quản trị tự lo người dùng (v209c)');
const nd=['giao_dien','nghiep_vu','du_lieu'].map(f=>fs.readFileSync(d+'src/tai_khoan/'+f+'.js','utf8')).join('\n'),ef=fs.readFileSync(d+'supabase/functions/quan-tri-nd/index.ts','utf8'),c9=fs.readFileSync(d+'supabase/sql/v209c_nguoi_dung.sql','utf8');
kiem(/if \(!toi\?\.hoat_dong\)/.test(ef)&&/rpc\('co_quyen_cua', \{ p_nguoi: toi\.id, p_quyen: 'quan_tri' \}\)/.test(ef)&&/laQt !== true/.test(ef),'Edge Function: chỉ quản trị đang hoạt động gọi được');
kiem(/act === 'tao_tk'/.test(ef)&&/\.is\('auth_id', null\)\.select\('id'\)/.test(ef),'tạo tài khoản cho hồ sơ có sẵn, không gắn đè tài khoản đã có');
kiem(/deleteUser\(au\.user\.id\)[\s\S]{0,120}Không gắn được tài khoản/.test(ef),'gắn hỏng thì xoá tài khoản vừa tạo, không để tài khoản mồ côi');
kiem(/ghiNhatKy\('tao_tai_khoan'/.test(ef),'ghi nhật ký ai tạo tài khoản cho ai');
kiem(/ma: 'trung_ten'/.test(ef)&&/b\.van_tao !== true/.test(ef),'thêm người trùng tên hồ sơ chưa có tài khoản thì hỏi lại, không sinh người thứ hai');
kiem(!/SERVICE_ROLE/.test(nd)&&!/service_role/i.test(nd),'khoá service role không lộ ra app');
kiem(/id="ndht"/.test(nd)&&/ho_ten: ht \}/.test(nd),'sửa được họ tên');
kiem(/id="ndtk"/.test(nd)&&/goi\('tao_tk'/.test(nd),'nút Tạo tài khoản đăng nhập cho người chưa có');
kiem(/n\.auth_id \? '<button class="sec full" id="ndmk">/.test(nd),'Đặt lại mật khẩu chỉ hiện với người đã có tài khoản');
kiem(/error\.context\.json\(\)/.test(nd),'hiện đúng lý do máy chủ trả về, không còn "non-2xx status code"');
kiem(/id="ndctk"/.test(nd),'lọc nhanh người chưa có tài khoản');
kiem(/export function thanLuu/.test(nd)&&!/so_dien_thoai/.test(nd.split('export function thanLuu')[1].split('\n}')[0]),'màn sửa không ghi thẳng số điện thoại');
kiem(/current_user in \('authenticated','anon'\)/.test(c9)&&/new\.auth_id is distinct from old\.auth_id or new\.so_dien_thoai is distinct from old\.so_dien_thoai/.test(c9),'máy chủ chặn sửa thẳng số điện thoại/auth_id từ app');
kiem(/kiem_thu_pq_p13/.test(c9)&&/tr_chan_mat_quan_tri/.test(c9),'kiểm thử đêm P13 canh cả chốt "còn ít nhất 1 quản trị"');
ket('v209');

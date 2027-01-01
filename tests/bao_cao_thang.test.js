// Kiểm thử 1.1.0: báo cáo công tác tháng gửi Công ty (supabase/functions/bao-cao-thang/lib.mjs + _shared/dong_bao_cao.mjs),
// mẫu Word mau/bao_cao_thang.docx, màn Quản trị > Báo cáo (src/bao_cao), CSDL 1.1.0_bao_cao_thang.sql.
const { kiem, ket } = require('./lib');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
const D = await import(path.join(R, 'supabase/functions/_shared/dong_bao_cao.mjs'));
const T = await import(path.join(R, 'supabase/functions/bao-cao-thang/lib.mjs'));

console.log('Động từ theo nơi diễn ra (anh Linh 04/12/2026, 01/01/2027)');
kiem(D.motDong('Hội nghị Người lao động năm 2027', 'Hội trường Bệnh viện') === 'Tổ chức hội nghị Người lao động năm 2027.', 'hội nghị tại Bệnh viện: Tổ chức');
kiem(D.motDong('Họp xét thi đua, khen thưởng', 'Phòng giao ban Bệnh viện').startsWith('Tổ chức họp'), 'họp tại phòng giao ban: Tổ chức');
kiem(D.motDong('Tập huấn Bệnh án điện tử', 'Toàn viện') === 'Thực hiện tập huấn Bệnh án điện tử.', 'tập huấn toàn viện: Thực hiện');
kiem(D.motDong('Tập huấn Online Bệnh án điện tử', 'phòng Hành chính khoa HSCC').startsWith('Tham dự'), 'tập huấn trực tuyến: Tham dự');
kiem(D.motDong('Hội nghị Ban Chấp hành Đảng bộ Công ty lần thứ 19', 'Phòng họp A-vpct').startsWith('Tham dự'), 'họp ở văn phòng Công ty: Tham dự');
kiem(D.motDong('Hội thảo khoa học chuyên đề tim mạch', 'Bệnh viện đa khoa Tỉnh').startsWith('Tham dự'), 'hội thảo ở bệnh viện khác: Tham dự');
kiem(D.motDong('Hội nghị Tổng kết Tập đoàn (trực tuyến)', 'Hình thức trực tuyến').startsWith('Tham dự'), 'hội nghị trực tuyến: Tham dự');
kiem(D.motDong('Hội nghị cán bộ công chức', '').startsWith('Tham dự'), 'không rõ nơi diễn ra: Tham dự như trước');
kiem(D.motDong('Hội nghị cán bộ công chức').startsWith('Tham dự'), 'không truyền địa điểm: như bản cũ');
kiem(D.motDong('Khám sức khỏe Công ty Cổ phần LEADING ELECTRIC', 'Khu Công nghiệp Rạch Bắp').startsWith('Thực hiện khám'), 'việc không phải sự kiện ở nơi khác: Thực hiện');
kiem(D.motDong('Tổ chức quan trắc môi trường lao động năm 2026', 'Bệnh viện đa khoa Cao su Dầu Tiếng') === 'Tổ chức quan trắc môi trường lao động năm 2026.', 'đã có động từ thì giữ nguyên');
const hoa = D.motDong('KHÁM SỨC KHỎE ĐỊNH KỲ LẦN 2 CÔNG TY CỔ PHẦN CAO SU BÀ RỊA', 'CÔNG TY CỔ PHẦN CAO SU BÀ RỊA');
kiem(hoa === 'Thực hiện khám sức khỏe định kỳ lần 2 Công ty Cổ phần Cao su Bà Rịa.', 'lịch gõ toàn chữ hoa viết lại thường (được: ' + hoa + ')');
kiem(D.boChuHoa('Khám sức khỏe Công ty LEADING') === 'Khám sức khỏe Công ty LEADING', 'chữ hoa xen kẽ (tên riêng) thì giữ nguyên');

console.log('Kỳ và ngày gửi');
const k = T.tinhKy('2027-01-04');
kiem(k.ky === '2026-12-01' && k.den === '2026-12-31' && k.kh_tu === '2027-01-01' && k.kh_den === '2027-01-31' && k.ky_truoc === '2026-11-01', 'chạy đầu tháng 01/2027: kỳ tháng 12/2026, kế hoạch tháng 01/2027');
const k2 = T.tinhKy('2027-03-02');
kiem(k2.den === '2027-02-28' && k2.kh_tu === '2027-03-01', 'tháng 2 có 28 ngày');
kiem(T.tinhKy('2027-05-10', '2026-11').ky === '2026-11-01' && T.tinhKy('2027-05-10', '2026-11').kh_tu === '2026-12-01', 'chọn tay một kỳ');
const le = new Set(['2027-01-01']);
kiem(T.ngayGui(k, le) === '2027-01-04', 'ngày 2/1/2027 là thứ 7 -> gửi thứ 2 ngày 04/01');
kiem(T.ngayGui(T.tinhKy('2027-02-10'), new Set(['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08'])) === '2027-02-02', '02/02/2027 thứ 3: gửi đúng ngày 2');
kiem(T.ngayGui(T.tinhKy('2027-06-10'), new Set(['2027-06-02'])) === '2027-06-03', 'ngày 2 là ngày lễ -> dời sang ngày sau');
kiem(!T.denNgayGui('2027-01-02', '2027-01-04') && T.denNgayGui('2027-01-04', '2027-01-04') && T.denNgayGui('2027-01-06', '2027-01-04') && !T.denNgayGui('2027-01-16', '2027-01-04'), 'chưa tới ngày thì chờ; trễ thì gửi bù tới ngày 15');

console.log('Chuyển tiếp kế hoạch chưa làm (anh Linh 04/12/2026)');
const keHoachT11 = ['- Duy trì công tác tiếp nhận cấp cứu, khám chữa bệnh.', '- Tiếp tục thực hiện thay đổi giấy phép hoạt động chuyển đổi mô hình 100 giường sang 60 giường.',
  '- Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng.', '- Thực hiện khám sức khỏe định kỳ lần 2 Công ty Cổ phần Cao su Bà Rịa.'];
const lichT12 = [{ ngay: '2026-12-01', gio_bd: '05:00', noi_dung: 'KHÁM SỨC KHỎE ĐỊNH KỲ LẦN 2 CÔNG TY CỔ PHẦN CAO SU BÀ RỊA', dia_diem: 'CÔNG TY CỔ PHẦN CAO SU BÀ RỊA' },
  { ngay: '2026-12-25', gio_bd: '14:00', noi_dung: 'Hội nghị Người lao động năm 2027', dia_diem: 'Hội trường Bệnh viện' }];
const bc = T.lapBaoCao({ lichThang: lichT12, lichSau: [], keHoachTruoc: keHoachT11, daBo: [] });
kiem(bc.cong_viec.length === 2 && bc.cong_viec[1] === '- Tổ chức hội nghị Người lao động năm 2027.', 'công tác = lịch trong tháng');
kiem(bc.chuyen_tiep.length === 2 && /100 giường sang 60 giường/.test(bc.chuyen_tiep[0]) && /DN tư nhân/.test(bc.chuyen_tiep[1]), 'mang sang 2 việc chưa làm, bỏ việc KSK Bà Rịa đã làm');
kiem(bc.ke_hoach[bc.ke_hoach.length - 1] === D.DONG_DUY_TRI && bc.ke_hoach.filter(x => x === D.DONG_DUY_TRI).length === 1, 'kế hoạch kết bằng đúng một dòng Duy trì');
const bc2 = T.lapBaoCao({ lichThang: lichT12, lichSau: [], keHoachTruoc: keHoachT11, daBo: [bc.chuyen_tiep[1]] });
kiem(bc2.chuyen_tiep.length === 1 && bc2.da_bo.length === 1, 'dòng đã bỏ không mang sang, hiện ở mục Đã bỏ');
const bc3 = T.lapBaoCao({ lichThang: [], lichSau: [{ ngay: '2027-01-15', noi_dung: 'Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng', dia_diem: '' }], keHoachTruoc: keHoachT11, daBo: [] });
kiem(bc3.cong_viec[0] === D.DONG_DUY_TRI, 'tháng không có lịch: công tác chỉ có dòng Duy trì');
kiem(bc3.ke_hoach.filter(x => /DN tư nhân/.test(x)).length === 1, 'việc đã có trong lịch tháng sau thì không lặp');
kiem(T.lapBaoCao({ lichThang: [], lichSau: [], keHoachTruoc: [], daBo: [] }).ke_hoach.length === 1, 'kỳ đầu không có kế hoạch trước: chỉ dòng Duy trì');

console.log('Thư và tệp');
kiem(T.tenFile(k) === 'Báo cáo công tác tháng 12 - BVĐK.docx' && T.tenFile(T.tinhKy('2027-02-02')) === 'Báo cáo công tác tháng 01 - BVĐK.docx', 'tên tệp như anh gửi tay, tháng 1, 2 có số 0');
kiem(T.noiDungMail(k) === 'Bệnh viện đa khoa kính gửi Ông Hồng Chí Bình Báo cáo tháng 12 và phương hướng tháng 01 của Bệnh viện\n\nTrân trọng,', 'nội dung thư như anh gửi tay');
kiem(T.TIEU_DE_MAIL === 'Bệnh viện đa khoa' && T.NGUOI_NHAN === 'binh_hc@yahoo.com, khdt@caosudautieng.com.vn' && T.NGUOI_BCC === 'duylinhbl@gmail.com', 'tiêu đề, người nhận như các tháng trước');
const gs = doc('apps-script/BaoCaoTuan.gs');
kiem(['binh_hc@yahoo.com', 'khdt@caosudautieng.com.vn', 'duylinhbl@gmail.com'].every(x => gs.includes(`'${x}'`)), 'người nhận nằm trong danh sách trắng của Apps Script');

console.log('Mẫu Word');
const py = `import zipfile,sys;print(zipfile.ZipFile(sys.argv[1]).read('word/document.xml').decode())`;
const xml = execFileSync('python3', ['-I', '-c', py, path.join(R, 'mau/bao_cao_thang.docx')]).toString();
const gt = T.giaTriMau(k, '2027-01-04');
const ra = D.dienMau(xml, gt, bc.cong_viec, bc.ke_hoach);
const chu = ra.replace(/<[^>]+>/g, '');
kiem(!/\{\{/.test(ra), 'điền hết các ô {{…}}');
kiem(chu.includes('ngày 04 tháng 01 năm 2027') && chu.includes('công việc tháng 12 năm 2026') && chu.includes('kế hoạch tháng 01 năm 2027'), 'ngày ký, tên kỳ (được: ' + (chu.match(/ngày \d+ tháng \d+ năm \d+/) || [''])[0] + ')');
kiem(chu.includes('CÔNG TÁC THÁNG 12 NĂM 2026 TỪ 01/12/2026 ĐẾN 31/12/2026') && chu.includes('KẾ HOẠCH THÁNG 01/2027'), 'tiêu đề hai mục');
kiem(chu.includes('Tổ chức hội nghị Người lao động năm 2027') && chu.includes('100 giường sang 60 giường') && chu.includes('Nơi nhận') && chu.includes('GIÁM ĐỐC'), 'có nội dung, giữ chữ ký, nơi nhận');
const ts = doc('supabase/functions/bao-cao-thang/mau.ts');
kiem(ts.includes(fs.readFileSync(path.join(R, 'mau/bao_cao_thang.docx')).toString('base64')), 'mau.ts đúng là mẫu Word hiện tại (chạy lại tools/tao_mau_thang.py --ts khi sửa mẫu)');
const core = execFileSync('python3', ['-I', '-c', `import zipfile,sys;print(zipfile.ZipFile(sys.argv[1]).read('docProps/core.xml').decode())`, path.join(R, 'mau/bao_cao_thang.docx')]).toString();
kiem(/<cp:lastModifiedBy><\/cp:lastModifiedBy>/.test(core), 'mẫu không mang tên người sửa');

console.log('Chức năng nền, CSDL, màn');
const fn = doc('supabase/functions/bao-cao-thang/index.ts');
kiem(/coQuyenAuth\(sv, u\.user\.id, 'quan_tri'\)/.test(fn) && /x-push-key/.test(fn), 'chỉ lịch chạy hoặc quản trị gọi được');
kiem(/thu \? NGUOI_BCC/.test(fn) && /bcc: thu \? '' : NGUOI_BCC/.test(fn), 'gửi thử chỉ tới anh Linh');
kiem(/da gui|đã gửi rồi/.test(fn) && /denNgayGui/.test(fn) && /bc_thang_tat/.test(fn), 'chưa tới ngày thì chờ, kỳ đã gửi thì bỏ qua, tắt được');
const sql = doc('supabase/sql/1.1.0_bao_cao_thang.sql');
kiem(/HOÀN TÁC/.test(sql) && /cron\.schedule\('bao-cao-thang', '45 1 \* \* \*'/.test(sql) && /'bao-cao-thang-thu-lai', '15 2 \* \* \*'/.test(sql), 'lịch chạy 08:45 và 09:15 giờ VN, có HOÀN TÁC');
kiem(/enable row level security/.test(sql) && /revoke all on public\.bc_thang_bo from public, anon, authenticated/.test(sql), 'bảng mới bật RLS, bc_thang_bo chỉ ghi qua hàm');
kiem(/insert into public\.bc_thang_bo\(ky, dong, nguoi_bo, bo_luc\) values \('2026-12-01', '- Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng\.'/.test(sql), 'kỳ 12/2026 bỏ sẵn dòng KSK DN tư nhân (anh Linh 01/01/2027)');
const bc12 = T.lapBaoCao({ lichThang: lichT12, lichSau: [], keHoachTruoc: keHoachT11, daBo: ['- Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng.'] });
kiem(bc12.chuyen_tiep.length === 1 && /100 giường sang 60 giường/.test(bc12.chuyen_tiep[0]), 'kỳ 12/2026 chỉ mang sang dòng đổi giấy phép');
kiem(/co_quyen\('quan_tri'\)/.test(sql.split('create function public.bc_thang_bo_dong')[1]), 'hàm bỏ dòng tự kiểm quyền quản trị');
kiem(/\['bc', 'Báo cáo'\]/.test(doc('src/quan_tri/giao_dien.js')) && /'baocao\.js'/.test(doc('src/quan_tri/giao_dien.js')), 'Quản trị có mục Báo cáo, nạp sẵn baocao.js');
kiem(/'baocao\.min\.js'/.test(doc('sw.js')) && /bao_cao:baocao/.test(doc('tools/thu_gon.sh')), 'baocao.js có trong gói đưa lên và bộ nhớ đệm');
const cau = doc('src/bao_cao/giao_dien.js').replace(/^\s*\/\/.*$/gm, '');
kiem(!/(Vui lòng|Bạn có thể|Hướng dẫn|Lưu ý|Mẹo)/i.test(cau), 'câu chữ màn không có dòng hướng dẫn');
ket('bao_cao_thang');
})();

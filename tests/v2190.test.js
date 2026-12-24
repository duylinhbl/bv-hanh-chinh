// 2.19.0: Lịch công ty (thẻ trong Văn bản đến), xem văn bản đến một chạm, thông báo vào thẳng thẻ Mới,
// siết phân quyền (hàm nhắc, năm sinh, Soạn văn bản), ẩn giá và định mức vật tư. Kiểm lớp nghiệp vụ, lớp dữ liệu, tệp SQL.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));

(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js');
  const L = await src('lich_cong_ty/nghiep_vu.js'), V = await src('van_ban_den/nghiep_vu.js'), T = await src('thong_bao/nghiep_vu.js');
  console.log('Lịch công ty: nghiệp vụ');
  const mau = L.mauTo(['Bệnh viện', 'BVĐK', 'BV', 'Bí thư các chi bộ', 'Công đoàn bộ phận', 'Các đơn vị']);
  kiem(L.laTo({ thanh_phan: 'Ban TGĐ, Bí thư các Chi bộ, Chủ tịch CĐBP' }, mau) && L.laTo({ dia_diem: 'Hội trường BVĐK' }, mau)
    && L.laTo({ noi_dung: 'Làm việc với bệnh viện đa khoa' }, mau) && L.laTo({ thanh_phan: 'Đại diện các đơn vị trực thuộc' }, mau),
    'tô nổi dòng có Bệnh viện, BVĐK, Bí thư các chi bộ, các đơn vị (không phân biệt hoa thường, dấu)');
  kiem(!L.laTo({ noi_dung: 'Họp BVTV, kiểm tra vườn cây', thanh_phan: 'Phòng QLKT' }, mau) && !L.laTo({ noi_dung: 'abc' }, null), 'chữ BV nằm trong từ khác (BVTV) không tô');
  const g = L.theoNgay([{ ngay: '2026-12-21', thu: 'Thứ hai', gio: '07:30', noi_dung: 'A' }, { ngay: '2026-12-21', thu: 'Thứ hai', gio: '13:30', noi_dung: 'B', thanh_phan: 'Bệnh viện' },
    { ngay: '2026-12-22', thu: '', ghi_chu_ngay: 'BS', gio: '08:00', noi_dung: 'C' }, { ngay: '2026-12-27', gio: '', noi_dung: 'D' }], mau);
  kiem(g.length === 3 && g[0].muc.length === 2 && g[0].muc[1].to && !g[0].muc[0].to && g[0].nhan === 'Thứ hai 21/12', 'gom mục theo ngày, giữ thứ tự, đánh dấu dòng tô');
  kiem(g[1].nhan === 'Thứ ba 22/12 (BS)' && g[2].nhan === 'Chủ nhật 27/12' && L.nhanTuan({ tu_ngay: '2026-12-21', den_ngay: '2026-12-27' }) === 'Từ 21/12 đến 27/12/2026', 'nhãn ngày (bổ sung, Chủ nhật), nhãn tuần');
  console.log('Lịch công ty: dữ liệu');
  let sb = sbGia({ 'rpc:lich_cong_ty_xem': { data: { tuan: null, muc: [], to: [] }, error: null } }); MC.datMayChu(sb);
  await L.xem('2026-12-14'); await L.xem();
  kiem(sb.goi.length === 2 && sb.goi.every(x => x.ten === 'lich_cong_ty_xem') && sb.goi[0].p.p_tu_ngay === '2026-12-14' && sb.goi[1].p.p_tu_ngay === null, '1 lượt lich_cong_ty_xem mỗi tuần; không truyền ngày thì máy chủ chọn tuần');
  console.log('Văn bản đến: thẻ, một chạm');
  PH.datToi({ id: 'a', quyen: ['trinh_van_ban', 'xem_lich_cong_ty'] });
  kiem(V.thayLich() && V.dsThe({ trinh: true }, {}, V.thayLich()).map(t => t.ma).join(',') === 'moi,bo_qua,khong_lq,so,lich', 'người có quyền xem lịch công ty thấy thẻ Lịch công ty, đứng cuối');
  PH.datToi({ id: 'b', quyen: ['trinh_van_ban'] });
  kiem(!V.thayLich() && !V.dsThe({ trinh: true }, {}, V.thayLich()).some(t => t.ma === 'lich'), 'người khác không thấy thẻ Lịch công ty');
  kiem(V.laThe('moi') && V.laThe('lich') && !V.laThe('xoa') && !V.laThe(''), 'chỉ nhận thẻ có thật khi mở từ thông báo');
  const tep = [{ id: 1, file_path: null, file_ten: 'a.pdf' }, { id: 2, file_path: 'x/2.doc', xem_path: null, file_ten: 'b.doc' }, { id: 3, file_path: 'x/3.docx', xem_path: 'x/3.pdf' }, { id: 4, file_path: 'x/4.pdf' }];
  kiem(V.tepDau(tep).id === 3 && V.tepDau([tep[0], tep[1]]) === null && V.tepDau([tep[3]]).id === 4, 'bấm dòng mở tệp đầu tiên xem được (bỏ tệp chưa tải, Word chưa đổi)');
  console.log('Thông báo vào thẳng chỗ cần đến');
  kiem(T.diDen({ di_den: '?t=vd&the=moi' }) === '?t=vd&the=moi' && T.diDen({ di_den: null }) === null, 'tin có chỗ đến thì đi thẳng, tin thường mở màn nội dung');
  kiem(['https://x.vn', 'javascript:alert(1)', '?t=vd&the=<b>', '//x.vn/?t=vd', '?t=vd&the=moi#x'].every(x => T.diDen({ di_den: x }) === null), 'chỉ nhận chỗ đến trong app, không nhận địa chỉ ngoài');
  const kh = doc('src/khung/giao_dien.js'), tb = doc('src/thong_bao/giao_dien.js'), gd = doc('src/van_ban_den/giao_dien.js');
  kiem(kh.includes("else if(q.get('t')==='vd'){VD_THE=q.get('the')||null;") && kh.includes("()=>{const t=VD_THE;VD_THE=null;window.VANBANDEN.ve(t)}") && /luot:\(\)=>LUOT,datDem,ve,diDen,/.test(kh), 'khung: ?t=vd&the=moi mở tab Văn bản đến, thẻ Mới');
  kiem(/if \(NV\.diDen\(t\) && ct\.laNguoiNhan\)/.test(tb) && /NV\.docTin\(id\)/.test(tb) && /return A\(\)\.diDen\(NV\.diDen\(t\)\)/.test(tb), 'mở tin có chỗ đến: ghi đã đọc rồi đi thẳng');
  kiem(/x\.onclick = \(\) => moNhanh\(x\.dataset\.vbd\)/.test(gd) && /id="vbdxtt">Thông tin/.test(gd) && /id="vbdxsa">Văn bản sau/.test(gd) && /viec: d\.trinh_duoc \? 'Trình' : d\.phe_duoc \? 'Phê'/.test(gd), 'bấm dòng mở thẳng tệp; khung xem có Thông tin, Trình/Phê, Văn bản sau');
  kiem(/ov\._dong = thoat/.test(gd) && /dong: \(\) => A\(\)\.veTab\('vd'\)/.test(gd), 'nút Quay lại của máy về chi tiết; Đóng về danh sách');
  kiem(/window\.LICHCONGTY\.ve\(\$\('#vbdlich'\)\); else A\(\)\.moTep\(\['lichcongty\.js'\], veMan\)/.test(gd) && doc('sw.js').includes("'lichcongty.min.js'") && doc('tools/thu_gon.sh').includes('lich_cong_ty:lichcongty'), 'Lịch công ty là màn riêng, nạp khi bấm thẻ, lưu ngoại tuyến');
  kiem(doc('src/khung/nghiep_vu.js').includes("'xem_lich_cong_ty'].some(q => coQuyen(q, m))"), 'người chỉ có quyền xem lịch công ty vẫn vào được Văn bản đến');

  console.log('Máy chủ: Lịch công ty');
  const s1 = doc('supabase/sql/2.19.0_lich_cong_ty.sql');
  kiem(/lich_cong_ty_xem\(date\) to authenticated/.test(s1) && /co_quyen\('xem_lich_cong_ty'\)/.test(s1), 'xem lịch: người đăng nhập, máy chủ kiểm quyền xem_lich_cong_ty');
  kiem(s1.includes('grant execute on function public.lich_cong_ty_can_doc(int), public.lich_cong_ty_ghi(uuid, jsonb) to service_role;') && (s1.match(/lich_cong_ty_ghi\(uuid, jsonb\)[^;]* to authenticated/g) || []).length === 0, 'ghi lịch chỉ công cụ máy chủ');
  kiem((s1.match(/enable row level security/g) || []).length >= 3 && /'Bùi Lê Duy Linh', 'Lê Thanh Thảo'/.test(s1) && /HOÀN TÁC/.test(s1) && /'KT191'/.test(s1), 'bảng bật RLS; cấp quyền đúng 2 người anh chốt; chạy thử tự lùi; có HOÀN TÁC');
  console.log('Máy chủ: siết quyền, giá vật tư');
  const s2 = doc('supabase/sql/2.19.0_siet_quyen.sql');
  kiem(/nhac_qua_han_tong_hop\(\)/.test(s2) && /nhac_vat_tu\(\)/.test(s2) && /kiem_thu_pq_p/.test(s2) && /to service_role/.test(s2), 'hàm nhắc, hàm kiểm thử quyền chỉ máy chủ gọi');
  kiem(/case when q\.xem_ns/.test(s2) && /duoc_xep\(\)/.test(s2) && /dieu_chinh_truc/.test(s2), 'năm sinh trong danh sách trực chỉ người xếp lịch, điều chỉnh trực thấy');
  kiem(['Võ Thành Thực', 'Trần Nhật Nam', 'Nguyễn Văn Lộc', 'Tô Ngọc Ẩn', 'Nguyễn Thị Kim Ngọc'].every(n => s2.includes("'" + n + "'")) && !s2.includes("'Nguyễn Văn Trung'"), 'gỡ Soạn văn bản đúng 5 người anh chốt, anh Trung giữ');
  kiem(/ho_ten = 'Bùi Minh Quốc'/.test(s2) && /and not duoc_cap;/.test(s2) && /sao_luu_ndq_2190_quoc enable row level security/.test(s2) && /sao_luu_ndq_2190_quoc', c, c\)/.test(s2), 'mở lại Soạn văn bản cho sếp Quốc, có sao lưu và hoàn tác');
  kiem(/vpp_bao_gia_xem on public\.vpp_bao_gia using \(la_tchc\(\) or xem_tai_chinh\(\) or co_quyen\('lap_don_vat_tu'\)\)/.test(s2) && /vpp_han_muc_xem on public\.vpp_han_muc using \(la_tchc\(\) or xem_tai_chinh\(\) or co_quyen\('lap_don_vat_tu', khoa_phong_id\)\)/.test(s2),
    'giá: TCHC, tài chính, người lập đơn; định mức: người lập đơn chỉ khoa mình');
  kiem(/revoke select on public\.vpp_danh_muc from authenticated, anon/.test(s2) && /column_name <> 'gia_mua'/.test(s2) && /chạy quyền người gọi\) đọc giá danh mục/.test(s2), 'cột giá danh mục khóa với người đăng nhập; có chặn hàm, khung nhìn còn đọc giá');
  kiem(/'KT190'/.test(s2) && /HOÀN TÁC/.test(s2) && /sao_luu_ndq_2190 enable row level security/.test(s2), 'chạy thử tự lùi, sao lưu bật RLS, có HOÀN TÁC');
  const vt = doc('src/vat_tu/du_lieu.js');
  kiem(!/gia_mua/.test(vt) && !/from\('vpp_danh_muc'\)\.select\('\*'\)/.test(vt), 'màn vật tư không đọc cột giá danh mục');
  console.log('Máy chủ: thông báo văn bản mới');
  const s3 = doc('supabase/sql/2.19.0_van_ban_den_mot_cham.sql');
  kiem(/add column if not exists di_den text/.test(s3) && s3.includes("'?t=vd&the=moi'") && /không thấy đúng 1 chỗ cần sửa/.test(s3) && /'KT192'/.test(s3) && /HOÀN TÁC/.test(s3), 'tin văn bản mới có chỗ đến thẻ Mới; sửa đúng chỗ, chạy thử tự lùi, có HOÀN TÁC');
  ket('v2190 Lịch công ty, xem một chạm, siết quyền');
})().catch(e => { console.error(e); process.exit(1); });

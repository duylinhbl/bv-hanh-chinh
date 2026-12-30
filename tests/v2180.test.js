// 2.18.0: Văn bản đến, trình lãnh đạo. Kiểm lớp nghiệp vụ bằng node, lớp dữ liệu (đúng hàm, đúng tham số, 1 lượt hỏi),
// gắn vào khung/tài khoản/việc, và kiểm tĩnh tệp SQL (quyền, hoàn tác, chạy thử, không lộ hàm máy chủ cho người dùng).
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));

(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('van_ban_den/nghiep_vu.js');
  console.log('Thẻ và chữ');
  const ma = q => NV.dsThe(q, {}).map(t => t.ma).join(',');
  kiem(ma({ trinh: true }) === 'moi,cho_trinh,khac,khong_lq,so' && ma({ phe: true }) === 'cho_phe,so' && ma({ xem: true }) === 'xem_biet,so' && ma({}) === 'so',
    'người trình: Mới, Chờ trình, Khác, Không liên quan (3.1.0), Sổ; lãnh đạo phê: Chờ phê, Sổ; người xem: Xem để biết, Sổ');
  kiem(NV.dsThe({ trinh: true }, { moi: 3 })[0].so === 3, 'thẻ kèm số đếm');
  kiem(NV.theMacDinh({ phe: true, trinh: true }, { cho_phe: 2 }) === 'cho_phe' && NV.theMacDinh({ trinh: true }, {}) === 'moi' && NV.theMacDinh({ xem: true }, {}) === 'xem_biet' && NV.theMacDinh({}, {}) === 'so',
    'mở màn: có văn bản chờ phê thì vào Chờ phê trước');
  kiem(NV.soTrang(0) === 1 && NV.soTrang(20) === 1 && NV.soTrang(21) === 2, '20 văn bản một trang');
  kiem(NV.kyHieu({ hinh_thuc: 'Công văn', so_ky_hieu: '12/CSDT' }) === 'Công văn 12/CSDT' && NV.soDen({ so_den: 7, nam: 2026 }) === '7/2026' && NV.ngayVN('2026-12-05') === '05/12/2026', 'số ký hiệu, số đến, ngày');
  kiem(NV.tenTep({ file_ten: 'tep-1', file_path: 'a/1.pdf' }) === 'tep-1.pdf' && NV.tenTep({ file_ten: 'QD.docx', file_path: 'a/2.docx' }) === 'QD.docx' && NV.coTheXem({ file_ten: 'a.doc', file_path: 'x/1.doc' }) === false,
    'tên tệp thiếu đuôi lấy đuôi tệp lưu; .doc đời cũ không xem trực tiếp');
  const g = NV.ganNhat({ luc: '2026-12-23T08:00:00Z', so_moi: 2, loi: null }), g2 = NV.ganNhat({ luc: 'x', loi: 'LoiIoffice: đăng nhập không được' });
  kiem(!g.loi && g.so === 2 && g2.loi && NV.ganNhat(null) === null, 'lần lấy gần nhất: thành công / lỗi / chưa có');

  console.log('Trình, phê');
  const D = { vb: { id: 'v1', han_xu_ly: null }, nguoi_phe: [{ id: 'quoc' }], nguoi_xem: [{ id: 'nu' }, { id: 'quoc' }] };
  const m = NV.macDinhTrinh(D);
  kiem(m.xuLy === 'quoc' && m.xem.join() === 'nu,quoc', 'mặc định: xử lý chính là lãnh đạo phê đầu tiên, tick sẵn người xem để biết');
  kiem(NV.kiemTrinh({ xuLy: '' }) && !NV.kiemTrinh({ xuLy: 'quoc' }) && NV.kiemTrinh({ xuLy: 'quoc', han: '2000-01-01' }), 'trình phải chọn xử lý chính, hạn không ở quá khứ');
  kiem(NV.kiemPhe({ chuTri: '' }, true) && !NV.kiemPhe({ chuTri: 'k1' }, true) && !NV.kiemPhe({}, false) && NV.kiemPhe({ chuTri: 'k1' }, false),
    'giao việc phải có khoa/phòng chủ trì; chỉ lưu thì không chọn khoa/phòng');

  console.log('Lớp dữ liệu');
  const sb = sbGia({ 'rpc:van_ban_den_ds': { data: { quyen: {}, dem: {}, ds: [], tong: 0 }, error: null },
    'rpc:van_ban_den_mo': { data: { vb: { id: 'v1' }, tep: [{ file_path: null }], khoa: [{ vai: 'chu_tri', id: 'k1' }, { vai: 'phoi_hop', id: 'k2' }], xu_ly: [] }, error: null },
    'rpc:van_ban_den_trinh': { data: { so_den: 1 }, error: null }, 'rpc:van_ban_den_phe': { data: { trang_thai: 'da_giao' }, error: null },
    'rpc:van_ban_den_bo_qua': { data: null, error: null } });
  MC.datMayChu(sb);
  await NV.ds('so', '  370 ', 2);
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'van_ban_den_ds' && sb.goi[0].p.p_tim === '370' && sb.goi[0].p.p_trang === 2, 'danh sách: 1 lượt van_ban_den_ds, từ khóa đã bỏ khoảng trắng');
  sb.goi.length = 0; const d = await NV.mo('v1');
  kiem(sb.goi.length === 1 && d.chuTri.id === 'k1' && d.phoiHop.length === 1 && d.coTepCho, 'mở chi tiết: 1 lượt van_ban_den_mo, tách chủ trì/phối hợp');
  sb.goi.length = 0; await NV.trinh('v1', { xuLy: 'quoc', xem: ['nu', 'quoc'], han: '', ghiChu: ' a ' });
  const p = sb.goi[0].p;
  kiem(sb.goi[0].ten === 'van_ban_den_trinh' && p.p_xu_ly === 'quoc' && p.p_xem.join() === 'nu' && p.p_han === null && p.p_ghi_chu === 'a', 'trình: bỏ người xử lý chính khỏi danh sách xem để biết');
  sb.goi.length = 0; await NV.phe('v1', { yKien: 'Phòng TCHC xem thực hiện', chuTri: 'k1', phoiHop: ['k1', 'k2'], han: '' }, true);
  kiem(sb.goi[0].p.p_chu_tri === 'k1' && sb.goi[0].p.p_phoi_hop.join() === 'k2', 'giao việc: phối hợp không trùng chủ trì');
  sb.goi.length = 0; await NV.phe('v1', { yKien: '' }, false);
  kiem(sb.goi[0].p.p_chu_tri === null && sb.goi[0].p.p_phoi_hop.length === 0, 'đã xem, lưu: không gửi khoa/phòng');
  sb.goi.length = 0; let loi = null; try { await NV.trinh('v1', { xuLy: '' }); } catch (e) { loi = e.message; }
  kiem(loi && sb.goi.length === 0, 'form sai thì không gọi máy chủ');
  sb.goi.length = 0; await NV.boQua('v1'); await NV.duaLai('v1');
  kiem(sb.goi[0].p.p_bo === true && sb.goi[1].p.p_bo === false, 'bỏ qua / đưa lại');

  console.log('Gắn vào app');
  const kh = doc('src/khung/giao_dien.js'), kn = doc('src/khung/nghiep_vu.js'), tk = doc('src/tai_khoan/giao_dien.js'), vg = doc('src/viec/giao_dien.js');
  kiem(/TABS=\[[^\]]*'vd'/.test(kh) && kh.includes("vd:()=>mo(['vanbanden.js']") && kh.includes("tab==='vd'&&!thayVanBanDen(me)"), 'tab vd: mở vanbanden.js, chặn người không có quyền');
  kiem(kn.includes("['trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den', 'xem_lich_cong_ty']") && tk.includes("veTab('vd')") && tk.includes("'Văn bản đến'"), 'nút Văn bản đến ở Chức năng cho người trình, phê, xem');
  kiem(vg.includes('theVbd(vbd)') && vg.includes('data-vxem') && doc('src/viec/du_lieu.js').includes("from('van-ban-den')"), 'chi tiết việc giao từ văn bản đến hiện văn bản kèm tệp');
  kiem(doc('sw.js').includes("'vanbanden.min.js'") && doc('tools/thu_gon.sh').includes('van_ban_den:vanbanden'), 'đóng gói và lưu ngoại tuyến vanbanden');
  const gd = doc('src/van_ban_den/giao_dien.js');
  kiem(!/Trả lại/.test(gd) && !/confirm\(|hop\(/.test(gd), 'không có Trả lại, không hỏi xác nhận');

  console.log('Máy chủ (tệp SQL)');
  const sql = doc('supabase/sql/2.18.0_trinh_van_ban.sql');
  kiem(/HOÀN TÁC/.test(sql) && /drop table [^;]*van_ban_den_khoa/i.test(sql) && /sao_luu_ham_2180/.test(sql), 'có khối HOÀN TÁC, khôi phục viec_mo bản cũ');
  kiem(/96afd3088c94f1934ca49bba0eac4e61/.test(sql), 'chỉ thay viec_mo khi máy chủ đúng bản 2.9.0');
  kiem(/van_ban_den\(nam, so_den\) where so_den is not null/.test(sql) && /pg_advisory_xact_lock/.test(sql), 'số đến không trùng trong năm, cấp số có khóa');
  kiem(/to service_role;/.test(sql) && !/van_ban_den_nhan\(text, jsonb\)[^;]*to authenticated/.test(sql.split('grant execute on function public.van_ban_den_dong')[0].split('grant execute on function public.quyen_van_ban_den')[1] || ''),
    'hàm nhận văn bản, ghi tệp, ghi nhật ký chỉ cho máy chủ (service_role)');
  kiem(/errcode = 'KT180'|'KT180'/.test(sql), 'chạy thử trên người thật tự lùi');
  kiem(/insert into public\.dm_quyen|insert into dm_quyen/i.test(sql) && /trinh_van_ban/.test(sql) && /phe_van_ban/.test(sql) && /xem_van_ban_den/.test(sql), 'quyền trình, phê, xem để biết');
  kiem(!/nguoi_dung add column|alter table public\.nguoi_dung/i.test(sql), 'không thêm cột vào nguoi_dung');
  ket('v2180 Văn bản đến, trình lãnh đạo');
})().catch(e => { console.error(e); process.exit(1); });

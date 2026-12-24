// 2.18.2: Văn bản đến — bấm tệp là xem ngay trong app (PDF vẽ bằng pdf.js; Word, Excel máy chủ đổi sẵn sang PDF); sửa bộ lọc Nơi nhận.
// Kiểm lớp nghiệp vụ, lớp dữ liệu (tải nội dung 1 lần, giữ lại khi mở lại), chữ màn hình, tệp SQL.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const MC = await import(path.join(R, 'src', 'chung/may_chu.js')), NV = await import(path.join(R, 'src', 'van_ban_den/nghiep_vu.js'));
  console.log('Bản xem');
  kiem(NV.banXem({ file_path: 'a/1.pdf', xem_path: 'a/1.pdf' }) === 'a/1.pdf' && NV.banXem({ file_path: 'a/2.doc', xem_path: 'a/2.xem.pdf' }) === 'a/2.xem.pdf',
    'PDF xem chính nó; Word, Excel xem bản máy chủ đổi sẵn');
  kiem(NV.banXem({ file_path: 'a/3.pdf' }) === 'a/3.pdf' && NV.banXem({ file_path: 'a/4.doc' }) === null, 'chưa có bản xem: PDF vẫn xem được, Word thì tải bản gốc');
  let lan = 0;
  const sb = { storage: { from: kho => ({ download: async p => { lan++; return { data: new Blob([new Uint8Array([37, 80, 68, 70])]), error: kho === 'van-ban-den' ? null : { message: 'sai kho' } }; } }) } };
  MC.datMayChu(sb);
  const b1 = await NV.noiDungXem('a/1.pdf'), b2 = await NV.noiDungXem('a/1.pdf');
  kiem(lan === 1 && b1.byteLength === 4 && b2.byteLength === 4 && b1 !== b2, 'mở lại tệp không tải lại; mỗi lần trả bản sao (pdf.js giữ bộ đệm)');
  console.log('Màn hình');
  const gd = doc('src/van_ban_den/giao_dien.js'), vg = doc('src/viec/giao_dien.js');
  const xp = fs.readFileSync(path.join(R, 'src/chung/xem_pdf.js'), 'utf8');   // 2.19.1: bộ vẽ PDF dùng chung
  kiem(xp.includes('pdf.js/3.11.174') && xp.includes('IntersectionObserver') && gd.includes('vePdf(b, buf') && gd.includes("'Tải bản gốc'"), 'bộ xem PDF trong app (vẽ trang khi cuộn tới), nút Tải bản gốc');
  kiem(gd.includes('window.VANBANDEN = { ve, chiTiet, veChiTiet, xemTep }') && vg.includes("window.VANBANDEN.xemTep(t)"), 'chi tiết việc dùng cùng bộ xem');
  kiem(!/data-xp=/.test(gd) && !/A\(\)\.xemTep/.test(gd), 'văn bản đến không còn mở tệp bằng iframe');
  console.log('Máy chủ (tệp SQL)');
  const sql = doc('supabase/sql/2.18.2_van_ban_den_xem.sql');
  kiem(/add column xem_path text/.test(sql) && /p_xem_path text default null/.test(sql) && /van_ban_den_tep_can_xem\(p_so int\)/.test(sql), 'cột bản xem, ghi bản xem, danh sách đổi bù');
  kiem(sql.includes("'xem_path', t.xem_path") && sql.includes("set xem_path = file_path where file_path ~* '\\.pdf$'"), 'trả bản xem ra màn; PDF đã tải dùng luôn');
  kiem(/v\.loc = 'khong_doc' and v\.trang_thai = 'moi'/.test(sql), 'văn bản lọc không đọc được mà chưa ai đụng tới thì lọc lại');
  kiem(/HOÀN TÁC \(chạy tay/.test(sql) && /'KT182'/.test(sql) && /sao_luu_ham_2182_vbd enable row level security/.test(sql), 'HOÀN TÁC, chạy thử tự lùi, bảng sao lưu bật RLS');
  kiem(!/van_ban_den_tep_(can_xem|xem)\([^)]*\)[^;]*to authenticated/.test(sql), 'hàm đổi bù chỉ cho máy chủ');
  ket('v2182 Văn bản đến: xem tệp trong app');
})().catch(e => { console.error(e); process.exit(1); });

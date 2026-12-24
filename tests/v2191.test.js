// 2.19.1: Lịch công ty hiện nguyên tệp lịch tuần (bản ban hành sau cùng), tô vàng dòng liên quan; bỏ tách bảng.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));

(async () => {
  const MC = await src('chung/may_chu.js'), L = await src('lich_cong_ty/nghiep_vu.js');
  console.log('Tô vàng');
  const mau = L.mauTo(['Bệnh viện', 'BVĐK', 'BV', 'Bí thư các chi bộ', 'Công đoàn bộ phận', 'Các đơn vị']);
  kiem(L.laDong('- Thành phần: Ban TGĐ, Bí thư các Chi bộ, Chủ tịch CĐBP', mau) && L.laDong('ĐĐ: Hội trường BVĐK', mau) && L.laDong('Làm việc với bệnh viện đa khoa', mau)
    && L.laDong('Đại diện các đơn vị trực thuộc', mau) && L.laDong('BÊ\u0323NH VIÊ\u0323N', mau), 'dòng có Bệnh viện, BVĐK, Bí thư các chi bộ, các đơn vị: tô (không phân biệt hoa thường, dấu, kiểu gõ dấu)');
  kiem(!L.laDong('Họp BVTV, kiểm tra vườn cây', mau) && !L.laDong('abc', null), 'BV nằm trong từ khác không tô; chưa có cụm từ thì không tô');
  console.log('Tệp, dữ liệu');
  kiem(L.banXem({ xem_path: 'v/1.xem.pdf', file_path: 'v/1.doc' }) === 'v/1.xem.pdf' && L.banXem({ file_path: 'v/2.pdf' }) === 'v/2.pdf' && L.banXem({ file_path: 'v/3.doc' }) === null && L.banXem(null) === null, 'hiện bản xem PDF, không có thì tệp gốc PDF');
  const tai = [];
  const sb = sbGia({ 'rpc:lich_cong_ty_xem': { data: { tuan: null, to: [] }, error: null } });
  sb.storage = { from: k => ({ download: async p => { tai.push(k + ':' + p); return { data: { arrayBuffer: async () => new ArrayBuffer(4) }, error: null }; } }) };
  MC.datMayChu(sb);
  await L.xem(); await L.noiDung('v/1.pdf'); await L.noiDung('v/1.pdf');
  kiem(sb.goi[0].ten === 'lich_cong_ty_xem' && sb.goi[0].p.p_tu_ngay === null && tai.join() === 'van-ban-den:v/1.pdf', 'một lượt xem tuần; tệp tải từ kho văn bản đến, đổi tuần qua lại không tải lại');
  kiem(L.nhanTuan({ tu_ngay: '2026-12-21', den_ngay: '2026-12-25' }) === 'Từ 21/12 đến 25/12/2026', 'nhãn tuần');
  console.log('Màn hình');
  const gd = doc('src/lich_cong_ty/giao_dien.js'), xp = doc('src/chung/xem_pdf.js'), vb = doc('src/van_ban_den/giao_dien.js');
  kiem(/vePdf\(k, buf, \{ to: chu => NV\.laDong\(chu, mau\) \}\)/.test(gd) && /‹ Tuần trước/.test(gd) && /Tuần sau ›/.test(gd) && !/lct-bang|theoNgay/.test(gd), 'thẻ hiện nguyên tệp lịch, tô vàng, Tuần trước, Tuần sau; không còn bảng tách');
  kiem(/globalCompositeOperation = 'multiply'/.test(xp) && /cụm từ vắt qua 2 dòng/.test(xp) && /getTextContent/.test(xp) && !/mayChu|\.rpc\(|\.storage/.test(xp), 'bộ vẽ PDF dùng chung: tô vàng theo dòng chữ, cụm từ vắt dòng; không gọi máy chủ');
  kiem(/import \{ vePdf, taiPdfJs \} from '\.\.\/chung\/xem_pdf\.js'/.test(vb) && !/let pdfP = null/.test(vb), 'màn Văn bản đến dùng chung bộ vẽ PDF (không còn bản riêng)');
  console.log('Máy chủ');
  const s = doc('supabase/sql/2.19.1_lich_cong_ty_tep.sql');
  kiem(/drop table public\.lich_cong_ty_muc/.test(s) && /add column tep_id bigint references public\.van_ban_den_tep\(id\)/.test(s) && /delete from public\.lich_cong_ty;/.test(s), 'bỏ bảng mục, mỗi lịch giữ tuần và tệp; đọc lại từ đầu');
  kiem(/order by ngay_ban_hanh desc nulls last, doc_luc desc limit 1/.test(s) && /'tep', \(select jsonb_build_object/.test(s), 'tuần có bản bổ sung: hiện bản ban hành sau cùng');
  kiem(/co_quyen\(''xem_lich_cong_ty''\) and exists \(select 1 from lich_cong_ty l where l\.van_ban_den_id = p_id\)/.test(s) && /khác bản 2\.18\.0\. Dừng lại/.test(s), 'người xem lịch xem được tệp văn bản lịch; sửa đúng chỗ');
  kiem(/lich_cong_ty_ghi\(uuid, jsonb\) to service_role/.test(s) && /'KT193'/.test(s) && /HOÀN TÁC/.test(s) && /sao_luu_ham_2191 enable row level security/.test(s), 'ghi lịch chỉ máy chủ; chạy thử tự lùi; sao lưu bật RLS; có HOÀN TÁC');
  ket('v2191 Lịch công ty hiện nguyên tệp');
})().catch(e => { console.error(e); process.exit(1); });

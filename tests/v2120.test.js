// 2.12.0: phân trang danh sách việc. Khối Sắp đến hạn 6 thẻ/trang (giữ tiêu chí đến hạn, xếp theo hạn).
// Bảng theo năm lấy từng trang 20 việc từ máy chủ (viec_trang);
// máy chủ cũ thì cắt trang trên máy. viec_ds/khoi_dong chỉ trả việc chưa hoàn thành.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = f => import(path.join(root, 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('viec/nghiep_vu.js');
  PH.datToi({ id: 'toi', ho_ten: 'Bùi Lê Duy Linh', vai_tro: 'truong_khoa' });

  console.log('Cắt trang');
  const ds = Array.from({ length: 47 }, (_, i) => ({ id: 'v' + (i + 1) }));
  let c = NV.catTrang(ds, 1, 20);
  kiem(NV.MOI_TRANG === 20 && c.ds.length === 20 && c.soTrang === 3 && c.tong === 47 && c.tu === 0, 'trang 1: 20 việc, 3 trang');
  c = NV.catTrang(ds, 3, 20);
  kiem(c.ds.length === 7 && c.ds[0].id === 'v41' && c.tu === 40, 'trang 3: 7 việc, STT bắt đầu từ 41');
  kiem(NV.catTrang(ds, 9, 20).trang === 3 && NV.catTrang(ds, 0, 20).trang === 1 && NV.catTrang(ds, 'x', 20).trang === 1, 'trang ngoài khoảng về trang đầu/cuối');
  c = NV.catTrang([], 2, 20);
  kiem(c.soTrang === 1 && c.trang === 1 && c.ds.length === 0, 'danh sách rỗng: 1 trang');

  console.log('Sắp đến hạn');
  const NOW = Date.parse('2026-12-21T09:00:00+07:00'), gio = h => new Date(NOW + h * 3600e3).toISOString();
  const mo = Array.from({ length: 12 }, (_, i) => ({ id: 's' + i, han: gio(i * 10 - 30), trang_thai: 'dang_lam' })).concat([{ id: 'xa', han: gio(24 * 9), trang_thai: 'moi' }, { id: 'kh', han: null, trang_thai: 'moi' }]);
  const gn = NV.locGan(mo, 7, NOW);
  kiem(gn.sap.length === 13 && gn.xa === 1, 'giữ tiêu chí đến hạn trong 7 ngày (cả quá hạn, chưa có hạn): 13 việc, 1 việc hạn xa ở bảng năm');
  kiem(gn.sap[0].id === 's0' && gn.sap[11].id === 's11' && gn.sap[12].id === 'kh', 'xếp theo hạn, quá hạn trước, chưa có hạn cuối');
  const t2 = NV.catTrang(gn.sap, 2, NV.TOI_DA_THE), t3 = NV.catTrang(gn.sap, 3, NV.TOI_DA_THE);
  kiem(NV.TOI_DA_THE === 6 && t2.soTrang === 3 && t2.ds.map(v => v.id).join() === 's6,s7,s8,s9,s10,s11' && t3.ds.map(v => v.id).join() === 'kh', 'mỗi trang 6 thẻ: trang 2 việc 7–12, trang 3 việc còn lại');
  const gdv = doc('src/viec/giao_dien.js');
  kiem((gdv.match(/veGan\(\$\('#gan'\)/g) || []).length === 2 && /NV\.catTrang\(ds, trang, NV\.TOI_DA_THE\)/.test(gdv), 'cả Việc được giao và Việc đã giao chia trang khối Sắp đến hạn, 6 thẻ/trang');

  console.log('Bảng theo năm: máy chủ có viec_trang');
  let sb = sbGia({ 'rpc:viec_trang': p => ({ data: { nam: 2026, nams: [2026, 2025], tong_nam: 47, mo: 46, tong: 47, trang: p.p_trang, so_trang: 3, co: 20,
    viec: [{ id: 'a', tieu_de: 'Việc A', gh_cho: true }, { id: 'b', tieu_de: 'Việc B', gh_cho: false }] }, error: null }) });
  MC.datMayChu(sb);
  let b = await NV.moTrangNam('giao', { nam: null, tu: '  thảo ', tt: 'chua_xong', trang: 2 }, []);
  const g = sb.goi;
  kiem(g.length === 1 && g[0].ten === 'viec_trang', '1 lượt hỏi, đúng hàm viec_trang');
  kiem(JSON.stringify(g[0].p) === JSON.stringify({ p_pv: 'giao', p_nam: null, p_tu: 'thảo', p_tt: 'chua_xong', p_trang: 2, p_co: 20 }), 'gửi đủ tham số: năm, từ khóa đã cắt khoảng trắng, tình trạng, trang, 20 việc/trang');
  kiem(b.trang === 2 && b.soTrang === 3 && b.tu === 20 && b.tongNam === 47 && b.mo === 46 && b.nams.join() === '2026,2025', 'đọc đủ số trang, tổng, năm');
  kiem(b.ds[0].ghCho === true && !('gh_cho' in b.ds[0]) && !b.ds[1].ghCho, 'cờ đề nghị gia hạn đổi sang ghCho như danh sách cũ');

  console.log('Bảng theo năm: máy chủ cũ (chưa có viec_trang)');
  sb = sbGia({ 'rpc:viec_trang': { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } } });
  MC.datMayChu(sb);
  const nam = new Date().getFullYear(), han = i => new Date(nam, 0, 1 + i, 10).toISOString();
  const ca = Array.from({ length: 25 }, (_, i) => ({ id: 'c' + i, tieu_de: 'Việc ' + i, han: han(i), trang_thai: i === 3 ? 'da_dong' : 'moi', nguoi_nhan: 'u' + (i % 2) }));
  ca.push({ id: 'cu', tieu_de: 'Năm ngoái', han: new Date(nam - 1, 5, 1).toISOString(), trang_thai: 'da_dong', nguoi_nhan: 'u0' });
  b = await NV.moTrangNam('toi', { nam: null, tu: '', tt: '', trang: 2 }, ca);
  kiem(b.trang === 2 && b.soTrang === 2 && b.ds.length === 5 && b.tu === 20 && b.tongNam === 25 && b.mo === 24, 'cắt trang trên dữ liệu đã có, đúng năm nay');
  kiem(b.nams.join() === nam + ',' + (nam - 1), 'vẫn đủ các năm');
  b = await NV.moTrangNam('toi', { nam: null, tu: 'cao su', tt: '', trang: 1 }, ca, id => id === 'u1' ? 'Cao Su' : 'Khác');
  kiem(b.tong === 12 && b.ds.length === 12 && b.soTrang === 1, 'tìm theo người thực hiện rồi mới cắt trang');
  b = await NV.moTrangNam('toi', { nam: nam - 1, tu: '', tt: '', trang: 1 }, ca);
  kiem(b.nam === nam - 1 && b.tongNam === 1, 'đổi năm');

  console.log('Lỗi mạng');
  MC.datMayChu(sbGia({ 'rpc:viec_trang': { data: null, error: { message: 'Failed to fetch' } } }));
  let loi = ''; try { await NV.moTrangNam('toi', { trang: 1 }, ca); } catch (e) { loi = e.message; }
  kiem(loi === 'Failed to fetch', 'lỗi khác (mất mạng) thì báo, không lấy dữ liệu cũ cho là đủ');

  console.log('Giao diện, phiên bản, SQL');
  const gd = doc('src/viec/giao_dien.js'), sql = doc('supabase/sql/2.12.0_phan_trang_viec.sql');
  kiem(/Trang \$\{t\.trang\}\/\$\{t\.soTrang\}/.test(gd) && />Trước</.test(gd) && />Sau</.test(gd), 'thanh trang ghi "Trang 1/3", nút Trước, Sau');
  kiem(/b\.tu \+ i \+ 1/.test(gd), 'STT đánh tiếp qua các trang');
  kiem(/so !== lan/.test(gd), 'bỏ kết quả của lượt hỏi cũ (gõ tìm nhanh, bấm trang liên tục)');
  kiem(/\.trang-ds\{/.test(doc('style.css')), 'có kiểu cho thanh trang');
  kiem(/2dd22671a67a68d7ff8270ee99be8e0f/.test(sql) && /b3dde6cd934512ed951b0c2eed5ec42f/.test(sql), 'SQL đối chiếu md5 viec_ds, khoi_dong bản 2.9.0 trước khi chạy');
  kiem(/-- HOÀN TÁC/.test(sql) && /sao_luu_ham_2120/.test(sql) && /drop function public\.viec_trang/.test(sql), 'SQL có sao lưu và HOÀN TÁC');
  kiem(/revoke all on function public\.viec_trang[^;]*from public, anon/.test(sql) && /grant execute on function public\.viec_trang[^;]*to authenticated/.test(sql), 'viec_trang chỉ cho người đã đăng nhập');
  kiem(!/security definer/i.test(sql.split('-- ===== Phần 4')[1].split('-- ===== Phần 5')[0]), 'viec_trang chạy theo quyền người gọi (RLS)');
  { const [a, b] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.\d+'/) || []).slice(1).map(Number); kiem(a > 2 || (a === 2 && b >= 12), 'phiên bản từ 2.12.0'); }
  ket('v2120 phân trang việc');
})();

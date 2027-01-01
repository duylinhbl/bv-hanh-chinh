// v214: luật 3 lớp (src/KIEN_TRUC.md). Giao diện không gọi máy chủ; nghiệp vụ không đụng màn hình;
// chỉ lớp dữ liệu gọi Supabase. Tệp lich.js / ct.js phải đúng là bản gộp từ src/.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { kiem, ket } = require('./lib.js');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const boChu = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '').replace(/'(?:\\.|[^'\\\n])*'/g, "''");
const MAN = [['lich_truc', 'lich.js'], ['lich_ct', 'ct.js'], ['viec', 'viec.js'], ['thong_bao', 'thongbao.js'], ['vat_tu', 'vpp.js'], ['tai_khoan', 'nd.js'], ['ke_hoach', 'kh.js'], ['tra_cuu', 'tracuu.js'], ['van_ban', 'vanban.js'], ['cham_cong', 'chamcong.js'], ['van_ban_den', 'vanbanden.js'], ['lich_cong_ty', 'lichcongty.js'], ['quan_tri', 'quantri.js'], ['bao_cao', 'baocao.js']];
// Thứ mỗi màn để lộ cho khung app (bộ định tuyến, link đẩy, trợ lý AI) — không gì hơn.
const LO = { quan_tri: /window\.QUANTRI = \{ ve \}/, bao_cao: /window\.BAOCAO = \{ ve \}/, lich_truc: /window\.LICH = \{ ve \}/, lich_ct: /window\.LICHCT = \{ ve \}/, viec: /window\.VIEC = \{ dsToi, dsGiao, formViec, chiTiet, veChiTiet \}/, thong_bao: /window\.THONGBAO = \{ ve, chiTiet, form \}/, vat_tu: /window\.VPP = \{ ve, qt: veQT, gia: veGia, dm: veGia, laTCHC: \(\) => qt\.laTCHC, docSo: NV\.docSo, ghiNot: NV\.ghiNot \}/, tai_khoan: /window\.ND = \{ ve: veNguoiDung, taiKhoan: veTaiKhoan, loaiViec: veLoaiViec, datQuyen,\n  sua: [^\n]*\n  them: [^\n]*\n  chucDanh: [^\n]*\n  ngheNghiep: [^\n]*\n  coNgheNghiep: \(\) => NV\.coNgheNghiep\(\) \}/, ke_hoach: /window\.KH = \{ ve \}/, tra_cuu: /window\.TRACUU = \{ ve, veIcd \};\s*window\.TRATHUOC = \{ ve: veThuoc \}/, van_ban: /window\.VANBAN = \{ ve, soanChoViec \}/, cham_cong: /window\.CHAMCONG = \{ ve \}/, van_ban_den: /window\.VANBANDEN = \{ ve, chiTiet, veChiTiet, xemTep \}/, lich_cong_ty: /window\.LICHCONGTY = \{ ve \}/ };
const goiMay = /(?<!Array)\.from\(|\.rpc\(|\.channel\(|\.storage\b|\.auth\./;
for (const [m, out] of MAN) {
  console.log('Màn ' + m);
  const g = doc(`src/${m}/giao_dien.js`), n = doc(`src/${m}/nghiep_vu.js`), d = doc(`src/${m}/du_lieu.js`);
  const imp = t => [...t.matchAll(/from '([^']+)'/g)].map(x => x[1]);
  kiem(!goiMay.test(boChu(g)) && !/mayChu|hangDoi|\.sb\b/.test(boChu(g)), 'giao diện không gọi máy chủ trực tiếp');
  kiem(imp(g).every(x => /nghiep_vu|chung\/(khung|ngay|ung_dung|xem_pdf)\.js|^\.\/giao_dien_[a-z_]+\.js$/.test(x)), 'giao diện chỉ dùng nghiệp vụ + khung + ngày + dịch vụ app (+ tệp giao diện con cùng màn) (' + imp(g).join(', ') + ')');
  // 3.0.1: giao diện tách theo việc (vd giao_dien_in.js dựng bản in); tệp con không gọi máy chủ, không dùng lớp dữ liệu.
  for (const f of fs.readdirSync(path.join(R, 'src', m)).filter(f => /^giao_dien_[a-z_]+\.js$/.test(f))) {
    const c = doc(`src/${m}/${f}`);
    kiem(!goiMay.test(boChu(c)) && !/mayChu|hangDoi|\.sb\b/.test(boChu(c)) && imp(c).every(x => /nghiep_vu|chung\/(khung|ngay)\.js/.test(x)), `${f}: chỉ là giao diện (không gọi máy chủ, không dùng lớp dữ liệu)`);
  }
  kiem(!/\bdocument\b|\bwindow\b|innerHTML|\$\(/.test(boChu(n)) && !goiMay.test(boChu(n)), 'nghiệp vụ không đụng màn hình, không gọi máy chủ');
  kiem(imp(n).every(x => /du_lieu|chung\/(ngay|phien)\.js|^\.\/nghiep_vu_[a-z_]+\.js$/.test(x)), 'nghiệp vụ chỉ dùng lớp dữ liệu + ngày + phiên (+ tệp nghiệp vụ con cùng màn)');
  // 2.21.0: nghiệp vụ tách theo việc (vd nghiep_vu_ky_hieu.js); tệp con cũng chỉ là lớp nghiệp vụ.
  for (const f of fs.readdirSync(path.join(R, 'src', m)).filter(f => /^nghiep_vu_[a-z_]+\.js$/.test(f))) {
    const c = doc(`src/${m}/${f}`);
    kiem(!/\bdocument\b|\bwindow\b|innerHTML|\$\(/.test(boChu(c)) && !goiMay.test(boChu(c)) && imp(c).every(x => /du_lieu|chung\/(ngay|phien)\.js/.test(x)), `${f}: chỉ là nghiệp vụ (không màn hình, không gọi máy chủ, chỉ dùng lớp dữ liệu)`);
  }
  kiem(!/\bdocument\b|innerHTML/.test(boChu(d)) && imp(d).every(x => /chung\/may_chu\.js/.test(x)), 'dữ liệu không đụng màn hình, không gọi ngược lên trên');
  kiem(LO[m].test(g), 'giao diện chỉ để lộ đúng các hàm khung app cần');
  const tam = path.join(require('os').tmpdir(), 'gop_' + out);
  const eb = process.env.ESBUILD || 'npx';
  const args = ['--bundle', '--format=iife', '--charset=utf8', '--legal-comments=none', path.join(R, `src/${m}/giao_dien.js`), '--outfile=' + tam, '--log-level=error'];
  try {
    execFileSync(eb, eb === 'npx' ? ['--yes', 'esbuild@0.24.0', ...args] : args, { stdio: 'pipe' });
    const bo = t => t.replace(/^\/\/ TỰ SINH.*\n/, '');
    kiem(bo(doc(out)) === bo(fs.readFileSync(tam, 'utf8')), out + ' đúng là bản gộp mới nhất từ src/ (không ai sửa tay)');
  } catch (e) { kiem(false, 'gộp lại ' + out + ' được: ' + e.message.split('\n')[0]); }
}
console.log('Máy chủ v214');
const sql = doc('supabase/sql/v214_lich_3_lop.sql');
kiem((sql.match(/language \w+( stable)? security invoker/gi) || []).length === 3 && !/security definer/i.test(sql), '3 hàm chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(['luu_lich_truc\\(date, date, jsonb\\)', 'xoa_ky_truc\\(uuid\\)', 'lich_ct_form\\(\\)'].every(f => new RegExp('revoke all on function public\\.' + f + ' from public, anon', 'i').test(sql)), 'khách chưa đăng nhập không gọi được');
kiem(/duoc_xep\(\)/.test(sql) && /ngoài kỳ/.test(sql), 'lưu lịch: kiểm quyền xếp và chặn ca ngoài kỳ ngay trên máy chủ');
console.log('Máy chủ v215 (Việc)');
const s5 = doc('supabase/sql/v215_viec_3_lop.sql');
kiem((s5.match(/language \w+( stable)? security invoker/gi) || []).length === 4 && !/security definer/i.test(s5), '4 hàm Việc chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(['viec_ds\\(text\\)', 'viec_mo\\(uuid\\)', 'viec_form\\(\\)', 'giao_viec\\(uuid,'].every(f => new RegExp('revoke all on function public\\.' + f + '.*from public, anon', 'i').test(s5)), 'khách chưa đăng nhập không gọi được hàm Việc');
kiem(/Tối đa 5 người phối hợp/.test(s5) && /insert into (public\.)?viec_phoi_hop/i.test(s5), 'giao việc: kiểm tối đa 5 phối hợp và thêm phối hợp trong cùng giao dịch');
const ud = doc('src/chung/ung_dung.js');
kiem(!goiMay.test(boChu(ud)) && !/\.sb\b/.test(boChu(ud)), 'cầu nối dịch vụ app không mở đường gọi máy chủ');
const appj = doc('app.js');
kiem(!/function (dsToi2?|dsGiao|formViec|veChiTiet|guiCapNhat|bangVB)\b/.test(appj), 'app.js không còn mã màn Việc cũ (một nguồn duy nhất ở src/viec/)');
console.log('Máy chủ v216 (Thông báo)');
const s6 = doc('supabase/sql/v216_thong_bao_3_lop.sql');
kiem((s6.match(/language \w+( stable| volatile)? security invoker/gi) || []).length === 4 && !/security definer/i.test(s6), '4 hàm Thông báo chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(/revoke all on function public\.thong_bao_ds\(\), public\.thong_bao_mo\(uuid\), public\.thong_bao_form\(uuid\), public\.doc_thong_bao\(uuid\) from public, anon/.test(s6), 'khách chưa đăng nhập không gọi được hàm Thông báo');
kiem(/nguoi_id = v_toi/.test(s6) && /raise exception/.test(s6), 'Đã đọc: chỉ ghi đúng dòng của mình, không có trong danh sách nhận thì báo lỗi');
kiem(!/function (dsTB|veChiTietTB|veFormTB|tieuGon|veNoiDungTB)\b/.test(appj) && !/PHATPV|TUPHAT/.test(appj), 'app.js không còn mã màn Thông báo cũ (một nguồn duy nhất ở src/thong_bao/)');
console.log('Máy chủ v217 (Vật tư)');
const s7 = doc('supabase/sql/v217_vat_tu_3_lop.sql');
kiem((s7.match(/language sql stable security invoker/gi) || []).length === 4 && !/security definer/i.test(s7), '4 hàm Vật tư chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(/revoke all on function public\.vat_tu_mo\(\), public\.vat_tu_qt\(uuid\), public\.vat_tu_don\(uuid\), public\.vat_tu_gia\(uuid, boolean\) from public, anon/.test(s7), 'khách chưa đăng nhập không gọi được hàm Vật tư');
kiem((s7.match(/desc nulls last, thang desc/g) || []).length === 2, 'chọn kỳ theo mã: không truyền mã thì lấy kỳ mới nhất (null không chen lên đầu)');
kiem(/^\/\/ TỰ SINH từ src\/vat_tu\//.test(doc('vpp.js')), 'vpp.js là tệp tự sinh từ src/vat_tu/ (không còn bản viết tay)');
console.log('Máy chủ v218 (Tài khoản, Người dùng)');
const s8 = doc('supabase/sql/v218_tai_khoan_3_lop.sql');
kiem((s8.match(/language \w+ stable security invoker/gi) || []).length === 2 && !/security definer/i.test(s8), '2 hàm Tài khoản chạy bằng quyền người gọi (RLS giữ nguyên)');
kiem(/revoke all on function public\.tai_khoan_mo\(\), public\.nguoi_dung_ds\(\) from public, anon/.test(s8), 'khách chưa đăng nhập không gọi được hàm Tài khoản');
kiem(/if la_toan_vien\(\) then/.test(s8) && /if v_toi\.la_quan_tri then/.test(s8), 'ai chưa bật thông báo chỉ TCHC/BGĐ, sức khỏe hệ thống chỉ quản trị');
kiem(!/function taiKhoan|function suckhoe|function dsLoaiViec|let TC=/.test(doc('app.js')), 'app.js không còn mã màn Tài khoản (đã chuyển sang src/tai_khoan/)');
console.log('Máy chủ v219 (Kế hoạch)');
const s9 = doc('supabase/sql/v219_ke_hoach_3_lop.sql');
kiem((s9.match(/language sql stable security invoker/gi) || []).length === 1 && !/security definer/i.test(s9), 'hàm Kế hoạch chạy bằng quyền người gọi (RLS khd_xem giữ nguyên)');
kiem(/revoke all on function public\.ke_hoach_mo\(\) from public, anon/.test(s9), 'khách chưa đăng nhập không gọi được ke_hoach_mo');
kiem(/^\/\/ TỰ SINH từ src\/ke_hoach\//.test(doc('kh.js')), 'kh.js là tệp tự sinh từ src/ke_hoach/ (không còn bản viết tay)');
console.log('Máy chủ v220 (Tra cứu)');
const s10 = doc('supabase/sql/v220_tra_cuu_3_lop.sql');
kiem((s10.match(/language sql stable security invoker/gi) || []).length === 4 && !/security definer/i.test(s10), '4 hàm Tra cứu chạy bằng quyền người gọi (RLS dm_thuoc/thuoc_icd giữ nguyên)');
kiem(/revoke all on function public\.tra_thuoc_mo\(\), public\.tra_thuoc_ct\(bigint\)/.test(s10) && /from public, anon/.test(s10), 'khách chưa đăng nhập không gọi được hàm Tra cứu');
kiem(!fs.existsSync(path.join(R, "thuoc.js")) && !fs.existsSync(path.join(R, "tc.js")), 'bỏ thuoc.js (gộp vào tracuu.js) và tc.js (mã chết)');
kiem(/^\/\/ TỰ SINH từ src\/tra_cuu\//.test(doc('tracuu.js')), 'tracuu.js là tệp tự sinh từ src/tra_cuu/');

// ---------- v221: khung app (app.js) tách 3 lớp ----------
console.log('Khung app (app.js)');
{
  const g = doc('src/khung/giao_dien.js'), n = doc('src/khung/nghiep_vu.js'), d = doc('src/khung/du_lieu.js');
  const imp = t => [...t.matchAll(/from '([^']+)'/g)].map(x => x[1]);
  kiem(!goiMay.test(boChu(g)) && !/mayChu|BV_MAY_CHU|createClient|\.functions\b|\bsb\b/.test(boChu(g)), 'giao diện khung không gọi máy chủ, không giữ kết nối (trước v221: 34 chỗ)');
  kiem(imp(g).length === 0 && /const NV=BVNV;/.test(g), 'giao diện khung chỉ dùng nghiệp vụ khung qua BVNV');
  const hu = doc('src/khung/hieu_ung.js');
  kiem(imp(hu).length === 0 && !goiMay.test(boChu(hu)) && !/mayChu|BV_MAY_CHU|BVNV|\.functions\b|fetch\(/.test(boChu(hu)), 'vi tương tác (hieu_ung.js) chỉ là lớp giao diện: không import, không gọi máy chủ, không đụng nghiệp vụ');
  kiem(!/\bdocument\b|\bwindow\b|innerHTML|\$\(/.test(boChu(n)) && !goiMay.test(boChu(n)) && !/\.functions\b/.test(boChu(n)), 'nghiệp vụ khung không đụng màn hình, không gọi máy chủ');
  kiem(imp(n).every(x => /du_lieu|chung\/(ngay|phien)\.js/.test(x)), 'nghiệp vụ khung chỉ dùng lớp dữ liệu + phiên');
  kiem(!/\bdocument\b|innerHTML/.test(boChu(d)) && imp(d).every(x => /chung\/may_chu\.js/.test(x)), 'dữ liệu khung không đụng màn hình, không gọi ngược lên trên');
  const tam = path.join(require('os').tmpdir(), 'gop_khung.js'), eb = process.env.ESBUILD || 'npx';
  const args = ['--bundle', '--format=iife', '--global-name=BVNV', '--charset=utf8', '--legal-comments=none', path.join(R, 'src/khung/nghiep_vu.js'), '--outfile=' + tam, '--log-level=error'];
  try {
    execFileSync(eb, eb === 'npx' ? ['--yes', 'esbuild@0.24.0', ...args] : args, { stdio: 'pipe' });
    kiem(doc('app.js').replace(/^\/\/ TỰ SINH.*\n/, '') === fs.readFileSync(tam, 'utf8') + doc('src/khung/hieu_ung.js') + g, 'app.js đúng là bản ghép mới nhất từ src/khung/ (không ai sửa tay)');
  } catch (e) { kiem(false, 'gộp lại app.js được: ' + e.message.split('\n')[0]); }
}

// ---------- v221: quét TOÀN APP — chỉ lớp dữ liệu được gọi máy chủ ----------
console.log('Toàn app');
{
  const goiMayRong = /(?<!Array)\.from\(|\.rpc\(|\.channel\(|\.storage\b|\.auth\.|\.functions\b|createClient\(/;
  const duyet = t => fs.readdirSync(path.join(R, t), { withFileTypes: true }).flatMap(e => e.isDirectory() ? duyet(t + '/' + e.name) : /\.js$/.test(e.name) ? [t + '/' + e.name] : []);
  const tep = duyet('src'), vp = tep.filter(f => !/\/du_lieu\.js$|^src\/chung\/may_chu\.js$/.test(f) && goiMayRong.test(boChu(doc(f))));
  kiem(vp.length === 0, `src/: ${tep.length} tệp, 0 chỗ ngoài lớp dữ liệu gọi thẳng máy chủ` + (vp.length ? ' — vi phạm: ' + vp.join(', ') : ''));
  const goc = fs.readdirSync(R).filter(f => /\.js$/.test(f) && !/\.min\.js$/.test(f));
  const THU_VIEN = ['supabase.js', '591.supabase.js'], CAU_HINH = ['config.js'], NEN = ['sw.js'];
  const la = goc.filter(f => ![...THU_VIEN, ...CAU_HINH, ...NEN].includes(f) && !/^\/\/ TỰ SINH từ src\//.test(doc(f)));
  kiem(la.length === 0, 'mọi tệp mã ở gốc là bản tự sinh từ src/ (trừ thư viện supabase, config.js, sw.js)' + (la.length ? ' — tệp viết tay: ' + la.join(', ') : ''));
  kiem(!goiMayRong.test(boChu(doc('sw.js'))) && !/supabase\.co\//.test(doc('sw.js')), 'service worker không gọi máy chủ dữ liệu (chỉ lưu tệp của app)');
  kiem(!goiMayRong.test(boChu(doc('config.js'))), 'config.js chỉ chứa địa chỉ + khoá công khai');
  const ten = new Set(MAN.map(m => m[1]).concat('app.js'));
  kiem(goc.filter(f => /^\/\/ TỰ SINH từ src\//.test(doc(f))).every(f => ten.has(f)), 'mỗi tệp tự sinh đều được kiểm luật 3 lớp ở trên');
}
console.log('Sửa DB v222');
{
  const tatCa = ['src', 'supabase/functions'].flatMap(t => { const d = x => fs.readdirSync(path.join(R, x), { withFileTypes: true }).flatMap(e => e.isDirectory() ? d(x + '/' + e.name) : /\.(js|ts)$/.test(e.name) ? [x + '/' + e.name] : []); return d(t); });
  const cu = tatCa.filter(f => /\bloai_cv\b|\bnap_tam\b|vpp_cap_phat[^;]*\bnguoi_nhan\b/.test(doc(f)));
  kiem(cu.length === 0, 'không mã nào còn dùng cột/bảng đã bỏ (viec.loai_cv, nap_tam, vpp_cap_phat.nguoi_nhan)' + (cu.length ? ' — ' + cu.join(', ') : ''));
  const sm = doc('supabase/functions/soan-mau/index.ts');
  kiem(/select\('tieu_de,loai_viec_id'\)/.test(sm) && /from\('loai_viec'\)\.select\('nhom'\)/.test(sm), 'soan-mau lưu Drive theo loai_viec.nhom');
  ['v222a_vpp_cap_phat_ten_nguoi_nhan', 'v222b_viec_gop_loai', 'v222c_xoa_nap_tam'].forEach(f => kiem(fs.existsSync(path.join(R, 'supabase/sql/' + f + '.sql')) && /HOÀN TÁC|rollback|hoàn tác/i.test(doc('supabase/sql/' + f + '.sql')), 'có tệp ' + f + '.sql kèm cách hoàn tác'));
  // $$ trả về NodeList: có forEach nhưng KHÔNG có map/filter/slice.
  // Lỗi thật 14/12 (2.4.0): $$('[data-tv]').map(...) làm hỏng màn Nhóm tua trực trên máy chị Thu Hương.
  const xauNodeList = /\$\$\([^)]*\)\s*\.\s*(map|filter|slice|reduce|find|some|every|sort)\b/;
  const quetJs = t => fs.readdirSync(path.join(R, t), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? quetJs(t + '/' + e.name) : /\.js$/.test(e.name) ? [t + '/' + e.name] : []);
  const viPham = quetJs('src').filter(f => xauNodeList.test(boChu(doc(f))));
  kiem(viPham.length === 0,
    'không gọi map/filter/... thẳng trên $$() — NodeList không có, phải [...$$()] trước'
    + (viPham.length ? ' — vi phạm: ' + viPham.join(', ') : ''));

}
ket('lop');

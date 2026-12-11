// v214: luật 3 lớp (src/KIEN_TRUC.md). Giao diện không gọi máy chủ; nghiệp vụ không đụng màn hình;
// chỉ lớp dữ liệu gọi Supabase. Tệp lich.js / ct.js phải đúng là bản gộp từ src/.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { kiem, ket } = require('./lib.js');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const boChu = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '').replace(/'(?:\\.|[^'\\\n])*'/g, "''");
const MAN = [['lich_truc', 'lich.js'], ['lich_ct', 'ct.js']];
const goiMay = /(?<!Array)\.from\(|\.rpc\(|\.channel\(|\.storage\b|\.auth\./;
for (const [m, out] of MAN) {
  console.log('Màn ' + m);
  const g = doc(`src/${m}/giao_dien.js`), n = doc(`src/${m}/nghiep_vu.js`), d = doc(`src/${m}/du_lieu.js`);
  const imp = t => [...t.matchAll(/from '([^']+)'/g)].map(x => x[1]);
  kiem(!goiMay.test(boChu(g)) && !/mayChu|BVAPP\.sb/.test(g), 'giao diện không gọi máy chủ trực tiếp');
  kiem(imp(g).every(x => /nghiep_vu|chung\/(khung|ngay)\.js/.test(x)), 'giao diện chỉ dùng nghiệp vụ + khung + ngày (' + imp(g).join(', ') + ')');
  kiem(!/\bdocument\b|\bwindow\b|innerHTML|\$\(/.test(boChu(n)) && !goiMay.test(boChu(n)), 'nghiệp vụ không đụng màn hình, không gọi máy chủ');
  kiem(imp(n).every(x => /du_lieu|chung\/(ngay|phien)\.js/.test(x)), 'nghiệp vụ chỉ dùng lớp dữ liệu + ngày + phiên');
  kiem(!/\bdocument\b|innerHTML/.test(boChu(d)) && imp(d).every(x => /chung\/may_chu\.js/.test(x)), 'dữ liệu không đụng màn hình, không gọi ngược lên trên');
  kiem(/window\.(LICH|LICHCT) = \{ ve \}/.test(g), 'giao diện chỉ để lộ một hàm ve() cho bộ định tuyến');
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
ket('lop');

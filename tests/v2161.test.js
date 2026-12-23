// 2.16.1: liên kết ký tệp từ Edge Function phải dùng địa chỉ công khai.
// Lỗi thật 23/12: tải hồ sơ chi lên Drive báo "Lỗi DNS: http://api-gw:8000/storage/v1/object/sign/ho-so-chi/...".
// Trên máy chủ riêng, SUPABASE_URL của functions là địa chỉ trong mạng docker, Apps Script và trình duyệt không tới được.
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');

(async () => {
  const lk = await import(path.join(R, 'supabase/functions/_shared/lien_ket.ts'));
  const TRONG = 'http://api-gw:8000', NGOAI = 'https://api-hanhchinh.benhviencaosudautieng.vn';
  const ky = TRONG + '/storage/v1/object/sign/ho-so-chi/abc/12.26.pdf?token=t.u.v';

  console.log('Đổi gốc liên kết');
  kiem(lk.doiGocCongKhai(ky, TRONG, NGOAI) === NGOAI + '/storage/v1/object/sign/ho-so-chi/abc/12.26.pdf?token=t.u.v', 'gốc trong mạng docker đổi sang địa chỉ công khai, giữ nguyên đường dẫn và token');
  kiem(lk.doiGocCongKhai(ky, TRONG + '/', NGOAI + '/') === NGOAI + '/storage/v1/object/sign/ho-so-chi/abc/12.26.pdf?token=t.u.v', 'gốc có dấu / ở cuối vẫn đổi đúng');
  kiem(lk.doiGocCongKhai(ky, TRONG, '') === ky, 'không có địa chỉ công khai (Supabase cloud): giữ nguyên');
  kiem(lk.doiGocCongKhai('https://x.supabase.co/storage/v1/object/sign/a?token=1', TRONG, NGOAI) === 'https://x.supabase.co/storage/v1/object/sign/a?token=1', 'liên kết không thuộc gốc trong: giữ nguyên');
  kiem(lk.doiGocCongKhai('http://api-gw:80001/x', TRONG, NGOAI) === 'http://api-gw:80001/x', 'không đổi nhầm gốc chỉ trùng phần đầu');

  console.log('kyTep');
  const env = { SUPABASE_URL: TRONG, SUPABASE_PUBLIC_URL: NGOAI };
  globalThis.Deno = { env: { get: k => env[k] } };
  let goi = null;
  const sv = loi => ({ storage: { from: kho => ({ createSignedUrl: async (p, g, o) => { goi = { kho, p, g, o };
    return loi ? { data: null, error: { message: loi } } : { data: { signedUrl: TRONG + '/storage/v1/object/sign/' + kho + '/' + p + '?token=k' }, error: null }; } }) } });
  let r = await lk.kyTep(sv(), 'ho-so-chi', 'abc/12.26.pdf', 3600);
  kiem(r.url === NGOAI + '/storage/v1/object/sign/ho-so-chi/abc/12.26.pdf?token=k' && r.loi === '', 'trả liên kết công khai');
  kiem(goi.kho === 'ho-so-chi' && goi.p === 'abc/12.26.pdf' && goi.g === 3600, 'ký đúng kho, đúng tệp, hạn 1 giờ');
  await lk.kyTep(sv(), 'anh', 'v/a.docx', 3600, { download: 'A.docx' });
  kiem(goi.o && goi.o.download === 'A.docx', 'giữ tên tải về');
  r = await lk.kyTep(sv('Object not found'), 'anh', 'x', 3600);
  kiem(r.url === null && r.loi === 'Object not found', 'lỗi ký báo rõ, không trả liên kết');
  delete env.SUPABASE_PUBLIC_URL;
  r = await lk.kyTep(sv(), 'anh', 'x', 3600);
  kiem(r.url === TRONG + '/storage/v1/object/sign/anh/x?token=k', 'thiếu SUPABASE_PUBLIC_URL thì giữ liên kết gốc (như cloud)');
  delete globalThis.Deno;

  console.log('Mọi Edge Function dùng chung kyTep');
  const ham = fs.readdirSync(path.join(R, 'supabase/functions'), { withFileTypes: true }).filter(e => e.isDirectory() && e.name !== '_shared')
    .flatMap(e => fs.readdirSync(path.join(R, 'supabase/functions', e.name)).filter(f => /\.ts$/.test(f)).map(f => 'supabase/functions/' + e.name + '/' + f));
  const tuKy = ham.filter(f => /createSignedUrl|signedUrl/.test(doc(f)));
  kiem(tuKy.length === 0, 'không hàm nào tự gọi createSignedUrl (phải qua _shared/lien_ket.ts)' + (tuKy.length ? ' — ' + tuKy.join(', ') : ''));
  const dung = ham.filter(f => /\bkyTep\(/.test(doc(f)));
  kiem(dung.length >= 4 && dung.every(f => /import \{ kyTep \} from '\.\.\/_shared\/lien_ket\.ts'/.test(doc(f))), 'kh-ghi, soan-mau, doi-chieu, ai-file nhập kyTep từ _shared (' + dung.length + ' tệp)');
  kiem(/kyTep\(sv,'ho-so-chi',dd,3600\)/.test(doc('supabase/functions/kh-ghi/index.ts')), 'kh-ghi đưa Apps Script liên kết công khai của hồ sơ chi');
  kiem(!/(?:localhost|127\.0\.0\.1|api-gw|kong):\d+/.test(doc('apps-script/CauNoi_BangThuChi.gs')), 'Apps Script không ghi cứng địa chỉ trong mạng');
  ket('v2161');
})();

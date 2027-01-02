// 1.0.2 — Giao diện trên máy chủ VNETWORK: đủ tệp, luật an toàn nội dung (CSP) cho phép đúng nguồn app dùng, không lộ bản đồ nguồn.
// ĐẠT: mọi tệp app tải nằm trong danh sách sw.js (dua_web.sh chép đúng danh sách này); mọi nguồn https app gọi có trong CSP;
// cấu hình Caddy có HSTS, nosniff, chặn nhúng khung, chặn .map. KHÔNG ĐẠT: thiếu một trong các điều trên.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GOC } from './mau.mjs';
const doc = f => fs.readFileSync(path.join(GOC, f), 'utf8');
const F = (doc('sw.js').match(/F=\[([^\]]*)\]/) || [])[1].match(/'[^']*'/g).map(s => s.slice(1, -1));
const caddy = doc('tools/web/01-qlhc-web.caddy');
const csp = (caddy.match(/Content-Security-Policy(?:-Report-Only)? "([^"]+)"/) || [])[1] || '';
const chiThi = ten => (csp.split(';').map(s => s.trim()).find(s => s.startsWith(ten + ' ')) || '').split(/\s+/).slice(1);

test('index.html chỉ tải tệp có trong danh sách sw.js', () => {
  const tep = [...doc('index.html').matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)].map(m => m[1]);
  assert.ok(tep.length >= 8);
  for (const t of tep) assert.ok(F.includes(t), 'thiếu trong sw.js: ' + t);
});
test('mọi màn nạp khi cần (x.js → x.min.js) có trong danh sách', () => {
  const ds = new Set();
  for (const f of fs.readdirSync(path.join(GOC, 'src'), { recursive: true }).filter(f => f.endsWith('.js')))
    for (const m of fs.readFileSync(path.join(GOC, 'src', f), 'utf8').matchAll(/["'`]([a-z]+)\.js["'`]/g)) if (m[1] !== 'sw') ds.add(m[1]);
  assert.ok(ds.size >= 10);
  for (const m of ds) if (fs.existsSync(path.join(GOC, m + '.js'))) assert.ok(F.includes(m + '.min.js'), 'thiếu ' + m + '.min.js');
});
test('tệp trong danh sách đều có thật', () => { for (const t of F) if (t !== './') assert.ok(fs.existsSync(path.join(GOC, t)), t); });
test('CSP cho phép mọi nguồn https app dùng', () => {
  assert.ok(csp.includes("default-src 'self'") && csp.includes("object-src 'none'") && csp.includes("frame-ancestors 'none'"));
  const nguon = new Set();
  const them = s => { for (const m of s.matchAll(/https:\/\/([a-z0-9.-]+)\//g)) nguon.add(m[1]); };
  for (const f of fs.readdirSync(path.join(GOC, 'src'), { recursive: true }).filter(f => f.endsWith('.js'))) them(fs.readFileSync(path.join(GOC, 'src', f), 'utf8'));
  them(doc('index.html')); them(doc('config.js'));
  nguon.delete('www.google.com');   // chỉ là liên kết mở bản đồ ở tab mới, không tải vào trang
  for (const h of nguon) assert.ok(csp.includes('https://' + h), 'CSP thiếu ' + h);
  assert.ok(chiThi('script-src').includes('https://cdnjs.cloudflare.com'), 'thư viện xem PDF/Excel/Word từ cdnjs');
  assert.ok(chiThi('connect-src').includes('wss://api-hanhchinh.benhviencaosudautieng.vn'), 'thông báo tức thời (realtime)');
  assert.ok(chiThi('frame-src').includes('https://www.openstreetmap.org'), 'bản đồ nơi cập nhật việc');
});
test('Caddy: HSTS, nosniff, chặn nhúng, chặn .map, nén, bộ nhớ đệm theo bản', () => {
  for (const s of ['Strict-Transport-Security', 'X-Content-Type-Options "nosniff"', 'X-Frame-Options "DENY"', '*.map', 'encode zstd gzip', 'immutable', 'no-cache'])
    assert.ok(caddy.includes(s), s);
  assert.match(doc("tools/web/qlhc-web.caddy"), /hanhchinh\.benhviencaosudautieng\.vn \{\s*import qlhc_web/);
});
test('app ghi vi phạm CSP vào loi_app', () => assert.match(doc('src/khung/giao_dien.js'), /securitypolicyviolation/));

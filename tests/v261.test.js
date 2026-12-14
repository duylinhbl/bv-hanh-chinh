// 2.6.1: kết quả kiểm thử đêm báo lúc 7:00 sáng (anh Linh 15/12: "3h sáng đổ chuông ầm ầm kêu tui dậy"),
// và $$ trả mảng để không lặp lại lỗi ".map is not a function" (Lưu nhóm tua trực, bản 2.4.0).
const fs = require('fs'); const d = __dirname + '/../';
let dat = 0, loi = 0;
const kiem = (ok, ten) => { ok ? (dat++, console.log('  ✓ ' + ten)) : (loi++, console.log('  ✗ ' + ten)); };

// --- $$ trả mảng ---
const khung = fs.readFileSync(d + 'src/chung/khung.js', 'utf8');
const m = khung.match(/export const \$\$ = (s => \[\.\.\.document\.querySelectorAll\(s\)\]);/);
kiem(!!m, '$$ trong src/chung/khung.js trả mảng');
if (m) {
  global.document = { querySelectorAll: () => ({ length: 2, 0: { value: 'a' }, 1: { value: '' }, [Symbol.iterator]: function* () { yield this[0]; yield this[1]; } }) };
  const $$ = eval(m[1]);
  const kq = $$('[data-tv]').map(s => s.value).filter(Boolean);
  kiem(Array.isArray($$('x')) && kq.length === 1 && kq[0] === 'a', '$$(...).map/.filter chạy được như mảng');
}
const lich = fs.readFileSync(d + 'lich.min.js', 'utf8');
kiem(lich.includes('[...document.querySelectorAll('), 'bản đóng gói lich.min.js đã dùng $$ mới');

// --- Kiểm thử đêm: báo lúc 7:00 ---
const sql = fs.readFileSync(d + 'supabase/sql/2.6.1_bao_kiem_thu_7h.sql', 'utf8');
const vaBao = (sql.match(/create or replace function public\.kiem_thu_va_bao\(\)[\s\S]*?end \$function\$;/) || [''])[0];
kiem(vaBao && !/gui_push/.test(vaBao), 'kiem_thu_va_bao (03:30) chỉ ghi nhật ký, không gửi thông báo');
kiem(/cron\.schedule\('bao-kiem-thu-sang', '0 0 \* \* \*', 'select public\.bao_kiem_thu\(\)'\)/.test(sql), 'lịch báo 00:00 UTC = 07:00 giờ Việt Nam');
const bao = (sql.match(/create or replace function public\.bao_kiem_thu\(\)[\s\S]*?end \$function\$;/) || [''])[0];
kiem(/gui_push/.test(bao) && /co_quyen_cua\(id, 'quan_tri'\)/.test(bao), 'bao_kiem_thu báo người có quyền Quản trị');
kiem(/kiem_thu_da_bao where dot = v_dot/.test(bao) && /insert into kiem_thu_da_bao/.test(bao), 'mỗi đợt kiểm thử báo tối đa 1 lần');
kiem(/is distinct from/.test(bao), 'chỉ báo khi danh sách lỗi khác đợt trước (không báo lặp cùng lỗi)');
kiem(/revoke all on function public\.bao_kiem_thu\(\) from public, anon, authenticated/.test(sql), 'hàm báo không ai bên ngoài gọi được');
kiem(/alter table public\.kiem_thu_da_bao enable row level security/.test(sql), 'bảng mới bật RLS');
kiem(/A22 Kết quả kiểm thử đêm báo lúc 7:00/.test(sql) && /HOÀN TÁC/.test(sql), 'có bài A22 trong kiem_thu và khối HOÀN TÁC');
kiem(!/[\u{1F300}-\u{1FAFF}⚠]/u.test(bao), 'câu thông báo không có biểu tượng');

console.log(`v261: ${dat} đạt, ${loi} lỗi`); process.exit(loi ? 1 : 0);

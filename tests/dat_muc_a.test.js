// Kiểm thử đặt số mục A (khám bệnh / điều trị) trên Sheet giả lập – chạy: node tests/dat_muc_a.test.js
// Mục A khác chi phí: ĐẶT ĐÈ số của tháng, không cộng dồn, và có 2 cột BHYT + Dịch vụ.
const { kiem, ket, docGs } = require('./lib');
const cells = {}, names = {}, meta = [], nk = { rows: [] };
const ev = f => { try { return Function('return ' + f.slice(1))(); } catch (e) { return NaN; } };
const cellOf = (r, c) => { const k = r + ',' + c; cells[k] = cells[k] || { f: '', v: '', note: '' }; return cells[k]; };
const sheet = {
  getLastRow: () => 50,
  getRange(r, c, nr) {
    if (typeof r === 'string') return { addDeveloperMetadata: (k, v) => meta.push({ row: +r.split(':')[0], val: v }) };
    if (nr === undefined) {
      const o = cellOf(r, c);
      return {
        getFormula: () => o.f,
        getValue: () => c === 2 ? names[r] : (o.f ? ev(o.f) : o.v),
        setFormula: x => { o.f = x; },
        setValue: x => { o.f = ''; o.v = x; },
        clearContent: () => { o.f = ''; o.v = ''; },
        getNote: () => o.note, setNote: x => { o.note = x; },
      };
    }
    const out = []; for (let i = 0; i < nr; i++) out.push(['', names[r + i] || '']);
    return { getDisplayValues: () => out };
  },
  createDeveloperMetadataFinder: () => ({ withKey: () => ({ find: () => meta.map(m => ({ getValue: () => m.val, getLocation: () => ({ getLocationType: () => 'ROW', getRow: () => ({ getRow: () => m.row }) }) })) }) }),
};
const nhatKy = {
  getLastRow() { return nk.rows.length + 1; },
  getRange(r, c, nr) { return { setNumberFormat() {}, setValues: v => v.forEach((x, i) => { nk.rows[r - 2 + i] = x; }), getValues: () => nk.rows.slice(r - 2, r - 2 + nr), setValue: x => { nk.rows[r - 2][c - 1] = x; } }; },
};
const ctx = {
  SpreadsheetApp: { openById: () => ({ getSheetByName: n => n === 'KH 2026' ? sheet : (n === 'Nhật ký app' ? nhatKy : null) }), flush() {}, DeveloperMetadataLocationType: { ROW: 'ROW' } },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  Utilities: { formatDate: () => '04/12/2026' }, ContentService: {},
  DriveApp: { getFoldersByName: () => ({ hasNext: () => true, next: () => ({ getFoldersByName: () => ({ hasNext: () => true, next: () => ({}) }) }) }), getFileById: () => ({ moveTo() {} }) },
};
const G = new Function(...Object.keys(ctx), docGs() + ';return {dat,hoan,ghi}')(...Object.values(ctx));

names[4] = 'Tổng số lần khám bệnh';
names[5] = 'Tổng số bệnh nhân điều trị bệnh';
const CB = 8 + 2 * 10, CD = CB + 1; // tháng 11: cột BHYT và cột Dịch vụ
const val = c => { const o = cellOf(4, c); return o.f ? ev(o.f) : o.v; };
const dat = o => G.dat(Object.assign({ thang: 11, ten: 'Tổng số lần khám bệnh', stt: '1', nguoi: 'Duy Linh', rq: 'A-' + Math.random().toString(36).slice(2, 10) }, o));

console.log('Đặt số lần đầu');
let r = dat({ bhyt: 4655, dv: 1181 });
kiem(r.ok && r.bhyt === 4655 && r.dv === 1181, 'ghi được cả 2 cột, trả đúng số');
kiem(val(CB) === 4655 && val(CD) === 1181, 'ô BHYT = 4655, ô Dịch vụ = 1181');
kiem(cellOf(4, CB).f === '', 'ghi thành SỐ, không phải công thức');
kiem(/04\/12\/2026 đặt trống → 4655/.test(cellOf(4, CB).note), 'ghi chú ô nêu rõ trống → 4655');

console.log('Đặt đè, không cộng dồn');
r = dat({ bhyt: 4700, dv: 1200 });
kiem(r.ok && val(CB) === 4700 && val(CD) === 1200, 'gõ lại là đè số cũ (4700), không ra 9355');
kiem(/đặt 4655 → 4700/.test(cellOf(4, CB).note), 'ghi chú giữ lại vết số cũ 4655 → 4700');

console.log('Chỉ nhập một cột');
r = dat({ bhyt: 4800, dv: null });
kiem(r.ok && val(CB) === 4800 && val(CD) === 1200, 'bỏ trống Dịch vụ thì cột đó giữ nguyên');
kiem(r.dv === null, 'trả về dv = null cho cột không đụng tới');

console.log('Chặn ghi đè công thức của kế toán');
cellOf(4, CD).f = '=1200+5';
r = dat({ bhyt: 9999, dv: 7 });
kiem(!r.ok && /công thức/.test(r.loi || ''), 'ô Dịch vụ là công thức thì từ chối');
kiem(val(CB) === 4800, 'từ chối thì KHÔNG ghi ô BHYT (kiểm cả hai trước, ghi sau)');
kiem(cellOf(4, CD).f === '=1200+5', 'công thức cũ còn nguyên');
cellOf(4, CD).f = '';

console.log('Chặn số và tháng sai');
kiem(!dat({ bhyt: -5 }).ok, 'số âm bị từ chối');
kiem(!dat({ bhyt: 12.5 }).ok, 'số lẻ bị từ chối');
kiem(!dat({ bhyt: 2e9 }).ok, 'số quá lớn bị từ chối');
kiem(!dat({ thang: 13, bhyt: 10 }).ok, 'tháng 13 bị từ chối');
kiem(!dat({}).ok, 'không nhập số nào thì từ chối');
kiem(!dat({ ten: 'Dòng không có thật', stt: 'Z', bhyt: 10 }).ok, 'không tìm thấy dòng thì báo lỗi, không ghi bừa');
kiem(val(CB) === 4800, 'sau loạt từ chối, ô vẫn là 4800');

console.log('Nhật ký và hoàn tác');
const dong = nk.rows.filter(x => x && x[11] === 'ĐẶT');
kiem(dong.length >= 4, 'mỗi lần đặt ghi một dòng nhật ký');
kiem(nk.rows.every(x => !x || x[11] !== 'OK'), 'không dòng nào mang trạng thái OK');
const cuoi = dong[dong.length - 1];
kiem(/đặt BHYT: \d+ → 4800/.test(String(cuoi[7])), 'cột "phần công thức thêm" ghi rõ số cũ → số mới');
r = G.hoan({ rq: String(cuoi[1]), nguoi: 'Duy Linh' });
kiem(!r.ok, 'hoan() không đụng được vào dòng ĐẶT (tránh phá số đếm)');
kiem(val(CB) === 4800, 'sau khi hoan() từ chối, ô vẫn nguyên 4800');

console.log('Mục A không đi nhầm sang đường cộng dồn');
names[10] = 'Điện thoại bàn';
r = G.ghi({ thang: 11, ten: 'Điện thoại bàn', stt: '5.3', nguoi: 'Thảo', rq: 'B-1', items: [{ so: 1000 }] });
kiem(r.ok && cellOf(10, CB).f === '=1000', 'đường ghi chi phí cũ vẫn cộng bằng công thức như trước');

ket('dat_muc_a');

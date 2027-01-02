// QA — phân quyền phía máy chủ (RLS, quyền gọi hàm) chạy bằng VAI ĐÃ ĐĂNG NHẬP trên CSDL thử (tests/qa/sql/).
// CSDL thử = cấu trúc thật (pg_dump --schema-only, không dữ liệu) + nền Supabase tối thiểu + dữ liệu giả (du_lieu_gia.sql).
// Chạy khi có biến QA_PSQL (lệnh psql tới CSDL thử), không có thì bỏ qua cả tệp. Mỗi ca chạy trong một giao dịch rồi ROLLBACK.
// Đạt: vai thấy/ghi được đúng như luật, bị chặn đúng chỗ. Không đạt: thấy dữ liệu khoa khác, ghi được chỗ bị cấm, hoặc bị chặn chỗ được phép.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { GOC } from './mau.mjs';

const PSQL = process.env.QA_PSQL;
const BO = PSQL ? false : 'chưa có CSDL thử (đặt QA_PSQL, xem tests/qa/README.md)';
const K = { nhi: '00000000-0000-4000-a000-000000000001', ngoai: '00000000-0000-4000-a000-000000000002', tchc: '00000000-0000-4000-a000-000000000003' };
const N = { tkNhi: '01', nvNhi: '02', tkNgoai: '03', nvNgoai: '04', gd: '05', qt: '06', vt: '07', ddt: '08', lct: '09' };
const id = s => '00000000-0000-4000-b000-0000000000' + s, auth = s => '00000000-0000-4000-c000-0000000000' + s;
const DON_NGHI = '00000000-0000-4000-e000-000000000001', TB = '00000000-0000-4000-e000-000000000002', VIEC = '00000000-0000-4000-e000-000000000003';
const KY = '00000000-0000-4000-d000-000000000001';

// Chạy sql bằng một vai: nguoi = mã người (N.x), 'anon', hoặc { sub: '…' } để thử mã đăng nhập hỏng. truoc = lệnh chạy bằng postgres trước khi đổi vai.
function chay(nguoi, sql, truoc = '') {
  const claims = nguoi === 'anon' ? { role: 'anon' } : typeof nguoi === 'object' ? { ...nguoi, role: 'authenticated' } : { sub: auth(nguoi), role: 'authenticated' };
  const vai = nguoi === 'anon' ? 'anon' : 'authenticated';
  const vao = `begin;\n${truoc}\nselect set_config('request.jwt.claims', '${JSON.stringify(claims)}', true) \\g /dev/null\nset local role ${vai};\nset local statement_timeout = '5s';\n${sql};\nrollback;\n`;
  const r = spawnSync('bash', ['-c', PSQL + ' -X -q -tA -v ON_ERROR_STOP=1'], { input: vao, encoding: 'utf8', timeout: 20000 });
  return { ok: r.status === 0, ra: (r.stdout || '').trim(), loi: (r.stderr || '').trim() };
}
const mot = (nguoi, sql, truoc) => { const r = chay(nguoi, sql, truoc); assert.ok(r.ok, r.loi); return r.ra; };
const biChan = (nguoi, sql, mau = /permission denied|row-level security|violates|không|Không|Chỉ|chưa có quyền|quyền/i) => {
  const r = chay(nguoi, sql); assert.equal(r.ok, false, 'không bị chặn, ra: ' + r.ra); assert.match(r.loi, mau); return r.loi;
};
const dem = (nguoi, bang, dk = 'true') => Number(mot(nguoi, `select count(*) from public.${bang} where ${dk}`));
// Đọc bị từ chối hẳn cũng tính là không thấy.
const demHoacChan = (nguoi, bang) => { const r = chay(nguoi, `select count(*) from public.${bang}`); return r.ok ? Number(r.ra) : 0; };

describe('Quyền của vai (co_quyen) — happy path (luật 3.0.0: quyền một nguồn, chức danh + cấp riêng − thu lại)', { skip: BO }, () => {
  it('trưởng khoa Nhi: có Điều hành khoa trong Khoa Nhi, KHÔNG có ở Khoa Ngoại (quyền theo khoa)', () =>
    assert.equal(mot(N.tkNhi, `select co_quyen('quan_ly_khoa', '${K.nhi}')::text || ',' || co_quyen('quan_ly_khoa', '${K.ngoai}')::text`), 'true,false'));
  it('nhân viên Nhi: không có quản trị, điều hành khoa, chấm công', () =>
    assert.equal(mot(N.nvNhi, `select (co_quyen('quan_tri') or co_quyen('quan_ly_khoa') or co_quyen('cham_cong'))::text`), 'false'));
  it('Quản trị chỉ quản trị hệ thống: không tự có Soạn văn bản, Điều hành toàn viện', () =>
    assert.equal(mot(N.qt, `select co_quyen('quan_tri')::text || ',' || (co_quyen('soan_van_ban') or co_quyen('toan_vien'))::text`), 'true,false'));
  it('giám đốc: điều hành toàn viện', () => assert.equal(mot(N.gd, `select la_toan_vien()::text`), 'true'));
});

describe('Quyền — biên: thu lại, hết hạn, nghỉ việc', { skip: BO }, () => {
  it('quyền chức danh bị thu lại (duoc_cap = false) → mất quyền chấm công', () =>
    assert.equal(mot(N.tkNhi, `select co_quyen('cham_cong')::text`, `insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap) values ('${id(N.tkNhi)}', 'cham_cong', false);`), 'false'));
  it('quyền cấp riêng đã kết thúc (ket_thuc_luc) → không còn quyền', () =>
    assert.equal(mot(N.vt, `select co_quyen('quan_ly_vat_tu')::text`, `update nguoi_dung_quyen set ket_thuc_luc = now() where nguoi_dung_id = '${id(N.vt)}';`), 'false'));
  it('người nghỉ việc (hoat_dong = false): không còn là người đăng nhập, không thấy ai', () =>
    assert.equal(mot(N.tkNhi, `select ((select h.id from nd_hien_tai() h) is null)::text || ',' || (select count(*) from nguoi_dung)::text`, `update nguoi_dung set hoat_dong = false where id = '${id(N.tkNhi)}';`), 'true,0'));
  it('phân hệ bị tắt: quyền thuộc phân hệ đó hết tác dụng', () =>
    assert.equal(mot(N.qt, `select co_quyen('quan_tri')::text`, `update dm_phan_he set hoat_dong = false where ma = 'qlhc';`), 'false'));
});

describe('Đọc theo phạm vi (RLS) — happy path, biên', { skip: BO }, () => {
  it('nhân viên Nhi: chỉ thấy chính mình trong danh sách người dùng', () => assert.equal(mot(N.nvNhi, `select string_agg(ho_ten, ',') from nguoi_dung`), 'Thử Nhân Viên Nhi'));
  it('trưởng khoa Nhi: thấy đủ 2 người Khoa Nhi, không thấy ai khoa khác', () => {
    assert.equal(dem(N.tkNhi, 'nguoi_dung'), 2); assert.equal(dem(N.tkNhi, 'nguoi_dung', `khoa_phong_id <> '${K.nhi}'`), 0);
  });
  it('giám đốc: thấy toàn viện (9 người)', () => assert.equal(dem(N.gd, 'nguoi_dung'), 9));
  it('đơn nghỉ: người nghỉ và trưởng khoa Nhi thấy; nhân viên, trưởng khoa Ngoại không thấy', () => {
    assert.equal(dem(N.nvNhi, 'don_nghi'), 1); assert.equal(dem(N.tkNhi, 'don_nghi'), 1);
    assert.equal(dem(N.nvNgoai, 'don_nghi'), 0); assert.equal(dem(N.tkNgoai, 'don_nghi'), 0);
  });
  it('thông báo: người nhận thấy; người không nhận khoa khác không thấy', () => { assert.equal(dem(N.nvNhi, 'thong_bao'), 1); assert.equal(dem(N.nvNgoai, 'thong_bao'), 0); });
  it('việc: người nhận thấy; nhân viên khoa khác không thấy', () => { assert.equal(dem(N.nvNhi, 'viec'), 1); assert.equal(dem(N.nvNgoai, 'viec'), 0); });
  it('giá vật tư (luật 24/12): nhân viên thường KHÔNG thấy; người lập đơn khoa, TCHC vật tư thấy', () => {
    assert.equal(dem(N.nvNhi, 'vpp_bao_gia'), 0); assert.equal(dem(N.tkNhi, 'vpp_bao_gia'), 1); assert.equal(dem(N.vt, 'vpp_bao_gia'), 1);
  });
  it('đơn vật tư khoa Nhi: khoa Nhi thấy, khoa Ngoại không thấy, TCHC vật tư thấy', () => {
    assert.equal(dem(N.tkNhi, 'vpp_dang_ky'), 1); assert.equal(dem(N.tkNgoai, 'vpp_dang_ky'), 0); assert.equal(dem(N.vt, 'vpp_dang_ky'), 1);
  });
  it('nhật ký lỗi app: chỉ quản trị đọc được', () => { assert.equal(dem(N.qt, 'loi_app'), 0); assert.equal(demHoacChan(N.nvNhi, 'loi_app'), 0); });
  it('quyền cấp riêng: nhân viên chỉ thấy quyền của chính mình, quản trị thấy hết', () => {
    assert.equal(dem(N.vt, 'nguoi_dung_quyen', `nguoi_dung_id <> '${id(N.vt)}'`), 0); assert.equal(dem(N.qt, 'nguoi_dung_quyen'), 4);
  });
});

describe('Ghi bị chặn đúng chỗ (RLS, hàm kiểm quyền)', { skip: BO }, () => {
  it('nhân viên tự sửa khoa/chức danh của mình → không đổi được (chỉ quản trị)', () => {
    const r = chay(N.nvNhi, `with u as (update nguoi_dung set chuc_danh_ma = 'truong_khoa' where id = '${id(N.nvNhi)}' returning 1) select count(*) from u`);
    assert.ok(!r.ok || r.ra === '0', 'nhân viên đổi được chức danh của mình');
  });
  it('nhân viên tự cấp quyền quản trị cho mình → bị chặn', () => biChan(N.nvNhi, `insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap) values ('${id(N.nvNhi)}', 'quan_tri', true)`));
  it('nhân viên không có quyền lập đơn vật tư: tạo đơn cho khoa mình → bị chặn', () =>
    biChan(N.nvNhi, `insert into vpp_dang_ky(ky_id, khoa_phong_id) values ('${KY}', '${K.nhi}')`));
  it('trưởng khoa Ngoại tạo đơn vật tư cho khoa Nhi → bị chặn', () =>
    biChan(N.tkNgoai, `insert into vpp_dang_ky(ky_id, khoa_phong_id) values ('${KY}', '${K.nhi}')`));
  it('nhân viên sửa giá vật tư → không đổi được', () => {
    const r = chay(N.nvNhi, `with u as (update vpp_bao_gia set don_gia = 1 returning 1) select count(*) from u`); assert.ok(!r.ok || r.ra === '0');
  });
  it('nhân viên xoá thông báo của trưởng khoa → không xoá được', () => {
    const r = chay(N.nvNhi, `with d as (delete from thong_bao where id = '${TB}' returning 1) select count(*) from d`); assert.ok(!r.ok || r.ra === '0');
  });
  it('trưởng khoa Nhi giao việc cho nhân viên Khoa Ngoại → bị chặn', () =>
    biChan(N.tkNhi, `insert into viec(tieu_de, nguoi_giao, nguoi_nhan, han) values ('x', '${id(N.tkNhi)}', '${id(N.nvNgoai)}', now() + interval '1 day')`));
  it('nhân viên phát thông báo (luật 29/12: chỉ người có quyền phát) → bị chặn', () =>
    biChan(N.nvNhi, `select phat_thong_bao('Tin', 'Nội dung', false, 24, true, '{}'::uuid[], null, null)`));
  it('nhân viên Ngoại lập đơn nghỉ cho nhân viên Nhi (luật 21/12: chỉ khoa/phòng mình) → bị chặn', () =>
    biChan(N.nvNgoai, `select tao_don_nghi('${id(N.nvNhi)}', 'phep_nam', current_date + 40, current_date + 40, null, '[]'::jsonb)`));
});

describe('Chấm công ghi ô (luật 23/12: khoa chấm khoa mình; 1.0.1: số giờ từ 0,5 đến 24)', { skip: BO }, () => {
  const BANG = '00000000-0000-4000-d000-0000000000b1';
  const TAO = `insert into bang_cong(id, khoa_phong_id, thang) values ('${BANG}', '${K.nhi}', date_trunc('month', current_date)::date);`;
  // Ghi bằng vai, rồi đọc lại bằng postgres (vai đăng nhập không đọc thẳng bảng ô, chỉ qua bang_cong_mo).
  const ghi = g => `select bang_cong_ghi('${BANG}', jsonb_build_array(jsonb_build_object('nguoi_id', '${id(N.nvNhi)}', 'ngay', current_date, 'so_gio', '${g}'))) \\g /dev/null
reset role;
select so_gio::float8::text from bang_cong_o where bang_cong_id = '${BANG}' and nguoi_id = '${id(N.nvNhi)}' and ngay = current_date and nguon = 'tay'`;
  it('trưởng khoa Nhi ghi 4 giờ cho người chấm theo giờ của khoa mình → lưu đúng 4', () => assert.equal(mot(N.tkNhi, ghi(4), TAO), '4'));
  it('0,5 giờ và 24 giờ → được (biên)', () => { assert.equal(mot(N.tkNhi, ghi(0.5), TAO), '0.5'); assert.equal(mot(N.tkNhi, ghi(24), TAO), '24'); });
  it('0,2 giờ, 24,5 giờ, 0 giờ → "Số giờ phải từ 0,5 đến 24"', () => {
    for (const g of [0.2, 24.5, 0]) { const r = chay(N.tkNhi, ghi(g), TAO); assert.equal(r.ok, false, 'ghi được ' + g); assert.match(r.loi, /Số giờ phải từ 0,5 đến 24/); }
  });
  it('số giờ là chữ → lỗi, không ghi', () => { const r = chay(N.tkNhi, ghi('abc'), TAO); assert.equal(r.ok, false); });
  it('nhân viên Nhi ghi ô → bị chặn; trưởng khoa Ngoại ghi bảng khoa Nhi → bị chặn', () => {
    for (const n of [N.nvNhi, N.tkNgoai]) { const r = chay(n, ghi(4), TAO); assert.equal(r.ok, false, 'ghi được: ' + n); }
  });
});

describe('Dữ liệu đăng nhập hỏng, khách chưa đăng nhập', { skip: BO }, () => {
  it('khách (anon): không đọc được người dùng, thông báo, việc, đơn nghỉ, giá vật tư', () =>
    ['nguoi_dung', 'thong_bao', 'viec', 'don_nghi', 'vpp_bao_gia', 'nguoi_dung_quyen'].forEach(b => assert.equal(demHoacChan('anon', b), 0, b)));
  it('khách: không gọi được hàm nghiệp vụ (bảng công, vật tư, phát tin, đơn nghỉ)', () =>
    ['select bang_cong_ds(current_date)', 'select vat_tu_mo()', `select don_nghi_ds(current_date)`].forEach(s => biChan('anon', s, /permission denied/)));
  it('mọi hàm khách gọi được đều chạy bằng quyền người gọi (trừ ghi_loi) — không có cửa đọc dữ liệu lén', () => {
    const ra = mot('anon', `select coalesce(string_agg(p.proname, ','), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute') and p.proname <> 'ghi_loi'`);
    assert.equal(ra, '');
  });
  it('mã đăng nhập không phải uuid ("abc") → lỗi, không lộ dữ liệu', () => { const r = chay({ sub: 'abc' }, 'select count(*) from nguoi_dung'); assert.ok(!r.ok || r.ra === '0', r.ra); });
  it('mã đăng nhập hợp lệ nhưng không có người dùng → không thấy gì', () => assert.equal(dem({ sub: '00000000-0000-4000-c000-999999999999' }, 'nguoi_dung'), 0));
  it('mã đăng nhập rỗng → không thấy gì', () => { const r = chay({ sub: '' }, 'select count(*) from nguoi_dung'); assert.ok(!r.ok || r.ra === '0', r.ra); });
  it('hàm chỉ máy chủ gọi (vpp_tao_ky) → người đăng nhập không gọi được', () => biChan(N.vt, `select vpp_tao_ky(current_date, null)`, /permission denied/));
});

describe('Đồng thời, quá giờ', { skip: BO }, () => {
  it('hàm mở màn chạy bằng vai trả kết quả trong 5 giây (bảng công, vật tư, lịch trực, đơn nghỉ)', () => {
    for (const s of ['select bang_cong_ds(current_date) is not null', 'select vat_tu_mo() is not null', 'select lich_truc_mo(current_date) is not null', 'select don_nghi_ds(current_date) is not null']) {
      const r = chay(N.tkNhi, s); assert.ok(r.ok, s + ': ' + r.loi);
    }
  });
  it('hai phiên cùng tạo đơn vật tư một kỳ cho một khoa: chỉ 1 đơn (unique kỳ + khoa)', { timeout: 30000 }, async () => {
    const ky = '00000000-0000-4000-d000-0000000000ff';
    spawnSync('bash', ['-c', PSQL + ` -X -q -c "insert into vpp_ky(id, thang, trang_thai) values ('${ky}', date '2099-01-01', 'mo') on conflict do nothing"`]);
    const mot1 = () => new Promise(res => {
      const p = spawn('bash', ['-c', PSQL + ' -X -q -tA']); let loi = '';
      p.stderr.on('data', d => { loi += d; });
      p.on('close', c => res({ c, loi }));
      p.stdin.end(`select set_config('request.jwt.claims', '{"sub":"${auth(N.tkNhi)}","role":"authenticated"}', false) \\g /dev/null\nset role authenticated;\nbegin;\ninsert into vpp_dang_ky(ky_id, khoa_phong_id) values ('${ky}', '${K.nhi}');\nselect pg_sleep(0.5);\ncommit;\n`);
    });
    const kq = await Promise.all([mot1(), mot1()]);
    const so = spawnSync('bash', ['-c', PSQL + ` -X -q -tA -c "select count(*) from vpp_dang_ky where ky_id = '${ky}'"`], { encoding: 'utf8' }).stdout.trim();
    spawnSync('bash', ['-c', PSQL + ` -X -q -c "delete from vpp_dang_ky where ky_id = '${ky}'; delete from vpp_ky where id = '${ky}'"`]);
    assert.equal(so, '1', 'số đơn: ' + so); assert.ok(kq.some(k => /duplicate key|unique/i.test(k.loi)), 'phiên thứ hai phải bị báo trùng');
  });
});

describe('Rà quyền toàn CSDL (tools/ra_quyen.sql — luật 28/12: chạy mỗi bản)', { skip: BO }, () => {
  it('không có chỗ chạy bằng quyền người đăng nhập mà đụng hàm người đăng nhập không được gọi (0 dòng)', () => {
    const r = spawnSync('bash', ['-c', PSQL + ' -X -q -tA -v ON_ERROR_STOP=1'], { input: fs.readFileSync(GOC + '/tools/ra_quyen.sql', 'utf8'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout.trim(), '', 'có dòng: ' + r.stdout.trim().slice(0, 500));
  });
});

// 2.7.1: người nhận không báo được "đã nhận / đã hoàn thành" (lỗi "Chỉ người giao được sửa nội dung việc", anh Linh 15/12).
// Kiểm: tệp SQL sửa trigger + kiểm thử A23 + HOÀN TÁC; app tự gửi lại các cập nhật bị đánh dấu hỏng,
// gửi lại không ghi trùng, không kéo việc lùi trạng thái; bấm dòng "gửi hỏng" thì gửi lại trước, chỉ hỏi bỏ khi vẫn lỗi.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const d = path.join(__dirname, '..') + '/';
const src = f => import(path.join(d, 'src', f));
(async () => {
  console.log('Tệp SQL 2.7.1');
  const sql = fs.readFileSync(d + 'supabase/sql/2.7.1_nguoi_nhan_cap_nhat_viec.sql', 'utf8');
  const ham = (sql.match(/create or replace function public\.viec_cot_bi_chan[\s\S]*?\n\$function\$;?/i) || [''])[0];
  kiem(ham && !/tu_giao/.test(ham), 'viec_cot_bi_chan không còn so cột tự tính tu_giao (luôn rỗng trong trigger BEFORE)');
  kiem(/moi\.han\s+is distinct from cu\.han/.test(ham) && /moi\.tieu_de\s+is distinct from cu\.tieu_de/.test(ham), 'vẫn chặn người nhận sửa tiêu đề, hạn');
  kiem(/A23 Người nhận đổi được trạng thái việc, không sửa được nội dung, hạn/.test(sql), 'kiem_thu có mục A23 bắt lại lỗi này');
  kiem(/HOÀN TÁC/.test(sql) && /sao_luu_ham_271/.test(sql) && /940627d/.test(sql), 'có HOÀN TÁC (định nghĩa cũ trong sao_luu_ham_271, app về 940627d)');
  kiem(/revoke insert, update, delete, truncate on public\.dm_can_cu, public\.dm_nhiem_vu, public\.dm_doi_chieu, public\.van_ban_nhap from anon/.test(sql), 'A2: thu quyền ghi của người chưa đăng nhập ở 4 bảng Soạn văn bản');
  kiem(/create index if not exists van_ban_nhap_mau_ma_ix on public\.van_ban_nhap\(mau_ma\)/.test(sql), 'A7: index cho khoá ngoại van_ban_nhap.mau_ma');
  kiem(/'quan_tri', co_quyen\('quan_tri'\)/.test(sql), "A20: van_ban_mo không trả khoá 'la_quan_tri' nữa");
  const vb = fs.readdirSync(d + 'src/van_ban').map(f => fs.readFileSync(d + 'src/van_ban/' + f, 'utf8')).join('\n');
  kiem(!/la_quan_tri/.test(vb), 'màn Soạn văn bản không đọc khoá la_quan_tri (đổi tên khoá an toàn)');

  try { Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true, writable: true }); } catch (_) {}
  const _w = console.warn; console.warn = () => {};
  const MC = await src('chung/may_chu.js'), NV = await src('khung/nghiep_vu.js'), PH = await src('chung/phien.js');
  PH.datToi({ id: 'u1' });
  const may = tl => { const sb = sbGia(tl); MC.datMayChu(sb); return sb; };
  const xoaHet = async () => { for (const o of await NV.qAll()) await NV.qDel(o.ma_khach); };

  console.log('Thứ tự trạng thái');
  kiem(NV.truocTT('dang_lam').join() === 'moi' && NV.truocTT('cho_xac_nhan').join() === 'moi,dang_lam' && NV.truocTT('da_dong').join() === 'moi,dang_lam,cho_xac_nhan', 'bước trước của từng trạng thái');
  kiem(NV.truocTT('moi').length === 0 && NV.truocTT('huy').length === 0, 'Mới, Huỷ: không có bước trước (không đổi khi gửi lại)');
  kiem(NV.maGoc({ ma_khach: 'hong-abc' }) === 'abc' && NV.maGoc({ ma_khach: 'abc' }) === 'abc', 'mục hỏng cũ (mã có "hong-") lấy lại mã gốc');

  console.log('Gửi lại mục hỏng');
  await xoaHet();
  let sb = may({ 'from:cap_nhat_hien_trang': { data: null, error: { code: '23505', message: 'duplicate' } }, 'from:viec': { data: null, error: null } });
  await NV.qAdd({ ma_khach: 'hong-k1', viec_id: 5, trang_thai: 'dang_lam', ghi_chu: 'Đã nhận việc', hong: true, loi: 'Chỉ người giao được sửa nội dung việc', anh: null, tep: null, gio_bam: '2026-12-15T01:00:00Z' });
  await NV.qAdd({ ma_khach: 'hong-k2', viec_id: 5, trang_thai: 'cho_xac_nhan', ghi_chu: 'Xong', hong: true, loi: 'x', anh: null, tep: null, gio_bam: '2026-12-15T02:00:00Z' });
  let loi = await NV.day();
  const ins = sb.goi.filter(g => g.ten === 'cap_nhat_hien_trang').map(g => g.chuoi[0][1]);
  const upd = sb.goi.filter(g => g.ten === 'viec').map(g => g.chuoi);
  kiem(loi === '' && (await NV.qAll()).length === 0, 'mở app: mục hỏng cũ được gửi lại, gửi được thì bỏ khỏi hàng đợi');
  kiem(ins.map(x => x.ma_khach).join() === 'k1,k2', 'gửi lại bằng mã gốc, theo đúng giờ bấm (trùng = đã gửi rồi)');
  kiem(upd.length === 2 && upd[0].some(c => c[0] === 'in' && c[1] === 'trang_thai' && c[2].join() === 'moi') && upd[1].some(c => c[0] === 'in' && c[2].join() === 'moi,dang_lam'), 'đổi trạng thái chỉ khi việc còn ở bước trước (không kéo lùi)');
  kiem(upd[1][0][1].trang_thai === 'cho_xac_nhan', 'việc chuyển sang Chờ xác nhận');

  await xoaHet();
  sb = may({ 'from:cap_nhat_hien_trang': { data: null, error: null }, 'from:viec': { data: null, error: null } });
  await NV.qAdd({ ma_khach: 'k3', viec_id: 5, trang_thai: 'dang_lam', hong: true, loi: 'x', thu_luc: Date.now(), gio_bam: 't' });
  kiem(await NV.day() === '' && sb.goi.length === 0 && (await NV.qAll()).length === 1, 'vừa thử xong (< 5 phút) thì lần tự động bỏ qua, không gửi dồn');
  await NV.day({ caHong: true });
  kiem(sb.goi.length === 2 && (await NV.qAll()).length === 0, 'bấm gửi lại thì gửi ngay');

  await xoaHet();
  may({ 'from:cap_nhat_hien_trang': { data: null, error: { message: 'mất kết nối máy chủ' } } });
  await NV.qAdd({ ma_khach: 'k4', viec_id: 5, trang_thai: 'dang_lam', hong: true, loi: 'cũ', gio_bam: 't' });
  loi = await NV.day({ caHong: true });
  let h = await NV.tinhHang();
  kiem(loi === 'mất kết nối máy chủ' && h.hong.length === 1 && h.hong[0].loi === 'mất kết nối máy chủ' && h.hong[0].thu_luc > 0, 'vẫn lỗi thì giữ lại, ghi lý do mới');

  await xoaHet();
  await NV.qAdd({ ma_khach: 'k5', viec_id: 5, ghi_chu: 'c', anh: 'ANH', tep: 'TEP', tep_ten: 'a.pdf', gio_bam: 't' });
  await NV.day(); await NV.day(); await NV.day();
  h = await NV.tinhHang();
  kiem(h.hong.length === 1 && h.hong[0].ma_khach === 'k5' && h.hong[0].anh === 'ANH' && h.hong[0].tep === 'TEP', 'mục mới bị hỏng giữ nguyên mã, ảnh và tệp để gửi lại đủ');
  await xoaHet();
  console.warn = _w;

  console.log('Giao diện');
  const gd = fs.readFileSync(d + 'src/khung/giao_dien.js', 'utf8');
  const dh = (gd.match(/async function demHang[\s\S]*?\n\}/) || [''])[0];
  kiem(/day\(\{caHong:true\}\)/.test(dh) && dh.indexOf('day({caHong:true})') < dh.indexOf('confirm('), 'bấm "gửi hỏng": gửi lại trước, chỉ hỏi bỏ khi vẫn không gửi được');
  kiem(/vẫn chưa gửi được/.test(dh) && !/đã thử 3 lần/.test(dh), 'câu hỏi bỏ nói rõ là vẫn chưa gửi được');
  kiem(/addEventListener\('online',day\)/.test(gd), 'có mạng lại thì tự gửi');
  const app = fs.readFileSync(d + 'app.min.js', 'utf8');
  kiem(/caHong/.test(app) && /vẫn chưa gửi được/.test(app), 'bản đóng gói app.min.js đã có phần gửi lại');
  ket('2.7.1');
})();

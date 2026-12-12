// v220: kiểm lớp nghiệp vụ + dữ liệu màn Tra cứu (ICD-10, Thuốc & BHYT) bằng node: số lượt hỏi máy chủ,
// lùi về câu cũ khi máy chủ chưa có hàm, từ khoá không phá chuỗi lọc, luật gắn mã.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path');
const src = f => import(path.join(__dirname, '..', 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('tra_cuu/nghiep_vu.js'), PH = await src('chung/phien.js');
  const may = tl => { const sb = sbGia(tl); MC.datMayChu(sb); return sb; };
  const THIEU = ten => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.' + ten } });
  const reset = () => Object.assign(NV.TH, { q: '', nhom: '', quyen: null, tong: null, coIcd: null, dangXem: null });

  console.log('ICD-10');
  let sb = may({ 'rpc:tra_icd': p => ({ data: { ma: [{ ma: 'I10', ten: 'Tăng huyết áp' }], huy: [] }, error: null }) });
  NV.ICD.q = 'Tăng  Huyết áp'; NV.ICD.bc = true;
  let r = await NV.traIcd();
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'tra_icd' && r.ma.length === 1, 'tra ICD 1 lượt tra_icd (trước: 2 câu)');
  kiem(sb.goi[0].p.p_kd === 'tang huyet ap' && sb.goi[0].p.p_chinh === true, 'từ khoá gửi bản không dấu, cờ "chỉ mã dùng làm bệnh chính"');
  sb = may({ 'rpc:tra_icd': THIEU('tra_icd'), 'from:icd10_2026': { data: [{ ma: 'A00' }], error: null }, 'from:icd10_huy': { data: [], error: null } });
  NV.ICD.q = 'a(1),b*%'; NV.ICD.bc = false;
  r = await NV.traIcd();
  const orH = sb.goi.find(g => g.ten === 'icd10_huy').chuoi.find(c => c[0] === 'or');
  kiem(sb.goi.map(g => g.ten).join() === 'tra_icd,icd10_2026,icd10_huy' && r.ma.length === 1, 'máy chủ chưa có hàm thì lùi về 2 câu cũ');
  kiem(orH && !/[()*%\\]|,b/.test(orH[1].replace(/^ma\.ilike\.%|%,ten\.ilike\.%|%$/g, '')), 'từ khoá có dấu phẩy/ngoặc không phá chuỗi lọc .or()');
  sb = may({ 'rpc:tra_icd': { data: null, error: { message: 'permission denied' } } });
  let loi = ''; try { await NV.traIcd(); } catch (e) { loi = e.message; }
  kiem(loi === 'permission denied' && sb.goi.length === 1, 'lỗi khác thì báo lên, không lùi bừa');
  kiem(NV.coCua({ k_chinh: true, nu: true }).map(c => c[0]).join() === 'k_chinh,nu', 'cờ quy tắc TT 06/2026 hiện đúng nhãn');

  console.log('Thuốc: mở màn');
  reset();
  sb = may({ 'rpc:tra_thuoc_mo': { data: { quyen: true, tong: 307, co_icd: true }, error: null } });
  await NV.moThuoc(); await NV.coIcd();
  kiem(sb.goi.length === 1 && NV.TH.quyen === true && NV.TH.tong === 307 && NV.TH.coIcd === true, 'mở Thuốc 1 lượt tra_thuoc_mo, biết luôn đã có ICD nên không hỏi thêm (trước: 2–3)');
  await NV.moThuoc();
  kiem(sb.goi.length === 1, 'mở lại trong phiên không hỏi máy chủ');
  reset();
  sb = may({ 'rpc:tra_thuoc_mo': THIEU('tra_thuoc_mo'), 'rpc:duoc_gan_icd': { data: false, error: null }, 'from:dm_thuoc': { data: null, count: 5, error: null }, 'from:icd10': { data: null, count: 9, error: null } });
  await NV.moThuoc(); await NV.coIcd();
  kiem(sb.goi.map(g => g.ten).join() === 'tra_thuoc_mo,duoc_gan_icd,dm_thuoc,icd10' && NV.TH.tong === 5 && NV.TH.quyen === false && NV.TH.coIcd === true, 'máy chủ cũ: lùi về câu cũ, vẫn đủ quyền/tổng/ICD');

  console.log('Thuốc: tìm, chi tiết');
  sb = may({ 'from:dm_thuoc': c => ({ data: [{ id: 1, ten: 'Amdepin' }], error: null }) });
  NV.TH.q = 'Ámdepin'; NV.TH.nhom = 'TIM MẠCH';
  r = await NV.timThuoc();
  const ch = sb.goi[0].chuoi;
  kiem(r.length === 1 && ch.some(c => c[0] === 'ilike' && c[2] === '%amdepin%') && ch.some(c => c[0] === 'eq' && c[2] === 'TIM MẠCH') && ch.some(c => c[0] === 'limit' && c[1] === 50), 'tìm thuốc: không dấu, lọc nhóm, tối đa 50');
  sb = may({ 'rpc:tra_thuoc_ct': { data: { thuoc: { id: 1, ten: 'Amdepin' }, gan: [{ id: 9, ma_icd: 'I10', ten_icd: 'Tăng huyết áp' }] }, error: null } });
  r = await NV.chiTietThuoc(1);
  kiem(sb.goi.length === 1 && r.thuoc.ten === 'Amdepin' && r.gan[0].ten_icd === 'Tăng huyết áp' && NV.TH.dangXem === 1, 'chi tiết 1 lượt tra_thuoc_ct, kèm tên bệnh (trước: 2 vòng)');
  sb = may({ 'rpc:tra_thuoc_ct': { data: null, error: null } });
  r = await NV.chiTietThuoc(-1);
  kiem(sb.goi.length === 1 && r.thuoc === null, 'thuốc không có: báo trống, không hỏi thêm');
  sb = may({ 'rpc:tra_thuoc_ct': THIEU('tra_thuoc_ct'), 'from:dm_thuoc': { data: { id: 1 }, error: null }, 'from:thuoc_icd': { data: [{ id: 9, ma_icd: 'I10' }], error: null }, 'from:icd10': { data: [{ ma: 'I10', ten: 'THA' }], error: null } });
  r = await NV.chiTietThuoc(1);
  kiem(sb.goi.map(g => g.ten).join() === 'tra_thuoc_ct,dm_thuoc,thuoc_icd,icd10' && r.gan[0].ten_icd === 'THA', 'máy chủ cũ: lùi về 3 câu cũ, vẫn có tên bệnh');

  console.log('Gắn mã ICD');
  sb = may({ 'rpc:goi_y_icd': { data: [{ ma: 'K59', ten: 'Táo bón' }], error: null } });
  kiem((await NV.goiYIcd('k')).length === 0 && sb.goi.length === 0, 'gõ dưới 2 ký tự chưa gợi ý, không hỏi máy chủ');
  r = await NV.goiYIcd('k59 táo');
  kiem(r.length === 1 && sb.goi[0].p.p_ma === 'K59 TÁO' && sb.goi[0].p.p_kd === 'k59 tao', 'gợi ý 1 lượt goi_y_icd: mã viết hoa, tên không dấu');
  PH.datToi({ id: 'u7' });
  let ghi = null;
  sb = may({ 'from:thuoc_icd': c => { ghi = c; return { data: null, error: null }; } });
  kiem(await NV.ganIcd({ id: 1 }, { ma: 'I10', ten: 'Tăng huyết áp' }, '  ') === '', 'gắn mã thành công');
  const dong = ghi.find(c => c[0] === 'insert')[1];
  kiem(dong.nguoi_gan === 'u7' && dong.chi_dinh === 'Tăng huyết áp' && dong.nguon === 'khoa Dược', 'ghi người gắn; chỉ định bỏ trống thì lấy tên bệnh');
  may({ 'from:thuoc_icd': { data: null, error: { message: 'duplicate key value violates unique constraint' } } });
  kiem(await NV.ganIcd({ id: 1 }, { ma: 'I10', ten: 'x' }, '') === 'Mã này đã gắn rồi', 'gắn trùng báo dễ hiểu');
  may({ 'from:thuoc_icd': { data: null, error: { message: 'new row violates row-level security' } } });
  kiem(/^Lỗi: new row/.test(await NV.goIcd(9)), 'không có quyền thì báo lỗi máy chủ');
  ket('tra_cuu_nghiep_vu');
})();

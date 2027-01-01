// 1.0.0 (gom): kỳ vật tư theo tháng. Anh Linh 01/01/2027: "vật tư tháng 01 sao ko mở ra vậy?", "khóa tháng trước ko dính đến tháng sau".
// Kỳ 01/2027 tạo sẵn từ 06/12 rồi khoá tay để khoa thấy kỳ 12; sang tháng khoa vẫn thấy kỳ khoá, app không tự tạo kỳ.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const src = f => import(path.join(__dirname, '..', 'src', f));
const s = fs.readFileSync(path.join(__dirname, '..', 'supabase/sql/1.0.0_vat_tu_theo_thang.sql'), 'utf8');
(async () => {
  console.log('Máy chủ: kỳ theo tháng');
  kiem(/sao_luu_100_vt/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /tự kiểm K1–K8 đạt/.test(s) && /khác bản đã rà ngày 01\/01\/2027/.test(s), 'đối chiếu, sao lưu, tự kiểm, HOÀN TÁC');
  kiem(/date_trunc\('month', now\(\) at time zone 'Asia\/Ho_Chi_Minh'\)::date/.test(s), 'tháng hiện tại theo giờ Việt Nam');
  kiem(/create function public\.vpp_tao_ky\(p_thang date, p_han date default null\)/.test(s) && /coalesce\(p_han, v_thang \+ 19\)/.test(s)
    && /revoke all on function public\.vpp_tao_ky\(date, date\) from public, anon, authenticated/.test(s), 'tạo kỳ: hạn mặc định ngày 20, chỉ máy chủ gọi');
  kiem(/if not co_quyen\('quan_ly_vat_tu'\) then raise exception 'Chỉ phòng Tổ chức Hành chính mở được kỳ'; end if;\s+return vpp_tao_ky\(p_thang, p_han\);/.test(s), 'vpp_mo_ky giữ kiểm quyền');
  kiem(/cron\.schedule\('vat-tu-mo-ky-thang', '5 17 \* \* \*', \$c\$select public\.vpp_tu_mo_ky\(\)\$c\$\)/.test(s)
    && /revoke all on function public\.vpp_tu_mo_ky\(\) from public, anon, authenticated/.test(s), 'tự mở kỳ tháng mới mỗi ngày 00:05 giờ VN, có kỳ rồi thì thôi');
  kiem(/where ks\.thang <= tn\.thang/.test(s), 'màn khoa không hiện kỳ tháng sau tạo sẵn');
  kiem((s.match(/\(id = p_ky\) desc nulls last, \(thang = thang_nay\(\)\) desc, \(thang <= thang_nay\(\)\) desc, thang desc limit 1/g) || []).length === 2,
    'màn phòng, màn giá không chọn kỳ thì mở kỳ tháng này');
  kiem(/K4 khoá tháng sau làm khoá tháng này/.test(s) && /K5 phòng mở lại kỳ tháng trước mà khoa không thấy/.test(s), 'tự kiểm khoá kỳ này không dính kỳ khác');

  console.log('App: cách hỏi cũ chọn kỳ giống máy chủ');
  const MC = await src('chung/may_chu.js'), PH = await src('chung/phien.js'), NV = await src('vat_tu/nghiep_vu.js');
  PH.datToi({ id: 'toi', khoa_phong_id: 'k1', quyen: ['lap_don_vat_tu'] });
  const THIEU = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.x' } };
  const tn = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit' }).format(new Date());
  const [y, m] = tn.split('-').map(Number);
  const th = d => { const x = new Date(Date.UTC(y, m - 1 + d, 1)); return x.toISOString().slice(0, 10); };
  const ky = (id, d, tt) => ({ id, thang: th(d), trang_thai: tt });
  const khoa = async ds => {
    MC.datMayChu(sbGia({ 'rpc:vat_tu_mo': THIEU, 'from:vpp_ky': { data: ds, error: null }, 'from:vpp_dang_ky': { data: null, error: null },
      'from:vpp_bao_gia': { data: [], error: null }, 'from:vpp_khoa': { data: null, error: null }, 'from:vpp_han_muc': { data: [], error: null } }));
    return (await NV.napDon()).ky?.id;
  };
  kiem(await khoa([ky('sau', 1, 'mo'), ky('nay', 0, 'mo'), ky('truoc', -1, 'khoa')]) === 'nay', 'kỳ tháng sau đang mở: khoa vẫn thấy kỳ tháng này');
  kiem(await khoa([ky('sau', 1, 'mo'), ky('nay', 0, 'khoa'), ky('truoc', -1, 'khoa')]) === 'nay', 'kỳ tháng này đã khoá: khoa thấy kỳ tháng này (chỉ xem), không nhảy sang tháng sau');
  kiem(await khoa([ky('sau', 1, 'khoa'), ky('nay', 0, 'mo')]) === 'nay', 'khoá kỳ tháng sau không dính kỳ tháng này');
  kiem(await khoa([ky('nay', 0, 'khoa'), ky('truoc', -1, 'mo')]) === 'truoc', 'phòng mở lại kỳ tháng trước: khoa thấy để bổ sung');
  kiem(await khoa([ky('sau', 1, 'mo')]) === undefined, 'chỉ có kỳ tháng sau: khoa chưa thấy kỳ nào');
  MC.datMayChu(sbGia({ 'rpc:vat_tu_qt': THIEU, 'rpc:co_quyen': { data: true, error: null },
    'from:vpp_ky': { data: [ky('sau', 1, 'mo'), ky('nay', 0, 'mo')], error: null }, 'rpc:vpp_tinh_hinh': { data: [], error: null } }));
  kiem((await NV.moQT()).ky.id === 'nay' && (await NV.moQT('sau')).ky.id === 'sau', 'màn phòng: không chọn thì kỳ tháng này, chọn kỳ nào ra kỳ đó');
  ket('v100_vat_tu');
})();

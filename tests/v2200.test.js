// 2.20.0: nút Văn bản đến ở đầu trang (điện thoại) và mục Văn bản ở thanh bên (máy tính), kèm số văn bản chờ; chị Thảo được Trình.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('khung/nghiep_vu.js');
  console.log('Số trên nút');
  const sb = sbGia({ 'rpc:van_ban_den_dem': { data: 43, error: null } }); MC.datMayChu(sb);
  kiem(await NV.demVanBanDen() === 43 && sb.goi.length === 1 && sb.goi[0].ten === 'van_ban_den_dem', 'một lượt van_ban_den_dem');
  kiem(NV.chuSoVbd(0) === '' && NV.chuSoVbd(7) === '7' && NV.chuSoVbd(120) === '99+', 'không có thì không hiện số; quá 99 hiện 99+');
  console.log('Khung');
  const kh = doc('src/khung/giao_dien.js'), css = doc('style.css');
  kiem(/const vbd=thayVanBanDen\(me\);/.test(kh) && /\$\{vbd\?`<button class="hd-vbd" id="hdvbd" data-t="vd" aria-label="Văn bản đến">/.test(kh) && /hv\.onclick=\(\)=>doiTab\('vd'\)/.test(kh), 'nút đầu trang chỉ người có quyền Văn bản đến, bấm là vào Văn bản đến');
  kiem(/<button data-t="vd" class="may-tinh">/.test(kh) && /const soNut=5\+\(TRA_CUU\?1:0\)\+\(vt\?1:0\);/.test(kh) && /nav button\.may-tinh\{display:none\}/.test(css) && /@media \(min-width:900px\)\{header \.hd-vbd\{display:none\}nav button\.may-tinh\{display:flex\}/.test(css),
    'máy tính: mục Văn bản ở thanh bên; điện thoại: thanh dưới giữ nguyên số nút');
  kiem(/async function demVbd\(\)\{\n  if\(!me\|\|!thayVanBanDen\(me\)\)return;/.test(kh) && /demTB\(\);demVbd\(\);/.test(kh) && /demTB\(\);demVbd\(\)\};/.test(kh) && /if \(A\(\)\.demVbd\) A\(\)\.demVbd\(\);/.test(doc('src/van_ban_den/giao_dien.js')), 'cập nhật số khi đếm tin, khi mở Văn bản đến');
  console.log('Máy chủ');
  const s = doc('supabase/sql/2.20.0_van_ban_den_nut.sql');
  kiem(/create function public\.van_ban_den_dem\(\)/.test(s) && /grant execute on function public\.van_ban_den_dem\(\) to authenticated/.test(s) && /revoke all on function public\.van_ban_den_dem\(\) from public, anon/.test(s), 'hàm đếm cho người đăng nhập, khách không gọi được');
  kiem(/vai = 'xu_ly_chinh' and x\.xong_luc is null/.test(s) && /vai = 'xem_biet' and x\.mo_luc is null/.test(s) && /when t\.trinh then \(select count\(\*\) from van_ban_den where trang_thai = 'moi'\)/.test(s), 'số = Mới (người trình) + Chờ phê + Xem để biết chưa mở');
  kiem(/ho_ten = 'Lê Thanh Thảo'/.test(s) && /'trinh_van_ban', true/.test(s) && /'KT200'/.test(s) && /HOÀN TÁC/.test(s), 'cấp Trình văn bản cho chị Thảo; chạy thử tự lùi; có HOÀN TÁC');
  ket('v2200 Văn bản đến một chạm từ đầu trang');
})().catch(e => { console.error(e); process.exit(1); });

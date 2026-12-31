// 3.1.0: Văn bản đến theo iOffice VNPT (vào sổ cấp số đến, Mới chỉ văn bản của bệnh viện, lịch tuần không vào Mới)
// và phân quyền gom về bảng điều khiển quản trị trên máy tính.
const { kiem, ket } = require('./lib.js'), sbGia = require('./sb_gia.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = f => import(path.join(R, 'src', f));
(async () => {
  const MC = await src('chung/may_chu.js'), NV = await src('van_ban_den/nghiep_vu.js'), TK = await src('tai_khoan/nghiep_vu.js');
  console.log('Văn bản đến: thẻ, vào sổ');
  const ma = q => NV.dsThe(q, {}).map(t => t.ma).join(',');
  kiem(ma({ trinh: true }) === 'moi,cho_trinh,khac,khong_lq,so' && ma({ phe: true }) === 'cho_phe,so', 'người trình: Mới, Chờ trình, Khác, Không liên quan, Sổ; Bỏ qua gộp vào Không liên quan');
  kiem(NV.TRANG_THAI.moi === 'Chưa vào sổ' && NV.TRANG_THAI.cho_trinh === 'Chờ trình' && NV.TRANG_THAI.bo_qua === 'Không liên quan' && NV.THAO_TAC.vao_so === 'Vào sổ', 'chữ trạng thái, thao tác');
  kiem(NV.LY_DO_KHAC.chung === 'Gửi chung các đơn vị' && NV.LY_DO_KHAC.khong_doc === 'Không đọc được nơi nhận', 'thẻ Khác nêu vì sao không vào Mới');
  const sb = sbGia({ 'rpc:van_ban_den_vao_so': { data: { so_den: 1, nam: 2027 }, error: null } }); MC.datMayChu(sb);
  const r = await NV.vaoSo('v1');
  kiem(sb.goi.length === 1 && sb.goi[0].ten === 'van_ban_den_vao_so' && sb.goi[0].p.p_id === 'v1' && NV.soDen(r) === '1/2027', 'Vào sổ: 1 lượt van_ban_den_vao_so, trả số đến');
  const gd = doc('src/van_ban_den/giao_dien.js');
  kiem(/vaoSo: d\.vao_so_duoc \? \(\) => NV\.vaoSo\(v\.id\) : null/.test(gd) && /id="vbdxvs">Vào sổ</.test(gd) && /id="vbdvs"/.test(gd), 'nút Vào sổ trên khung xem tệp và ở mẫu trình');
  kiem(/id="vbdbo"[^>]*>Không liên quan</.test(gd) && !/>Bỏ qua</.test(gd), 'nút Bỏ qua đổi thành Không liên quan');
  console.log('Công cụ lọc');
  const py = doc('tools/ioffice/nghiep_vu.py');
  kiem(/return "chung", d/.test(py) && py.indexOf('return "dinh", d') < py.indexOf('return "chung", d'), 'gửi chung các đơn vị: chung; tên bệnh viện ưu tiên trước');
  console.log('Máy chủ');
  const s = doc('supabase/sql/3.1.0_van_ban_den_vao_so.sql');
  kiem(/to_regprocedure\('public\.van_ban_den_dem\(\)'\) is null/.test(s) && /van_ban_den_vao_so\(uuid\)'\) is not null then raise exception/.test(s), 'đối chiếu: sau 2.20.0, chưa chạy lần nào');
  kiem(/create function public\.van_ban_den_vao_so\(p_id uuid\)/.test(s) && /co_quyen\('trinh_van_ban'\)/.test(s) && /pg_advisory_xact_lock\(hashtext\('so_den_van_ban'\), v_nam\)/.test(s)
    && /extract\(year from \(now\(\) at time zone 'Asia\/Ho_Chi_Minh'\)\)/.test(s), 'vào sổ: chỉ người trình, sổ theo năm (năm mới từ 1), có khoá chống trùng số');
  kiem(/revoke all on function public\.van_ban_den_cap_so\(uuid, uuid\) from public, anon, authenticated;/.test(s) && /grant execute on function public\.van_ban_den_vao_so\(uuid\) to authenticated/.test(s)
    && /LỌT: khách gọi được vào sổ/.test(s), 'người dùng không gọi thẳng cấp số; khách không vào sổ');
  kiem(/when 'dinh' then 'moi' when 'khong_dinh' then 'khong_lq' else 'khac'/.test(s) && /la_lich_cong_ty\(trich_yeu\) then 'lich'/.test(s) && /when 'moi' then v_moi := v_moi \+ 1; if v_cu is null then v_bao/.test(s),
    'lọc: Mới chỉ tên bệnh viện, gửi chung và không đọc được vào Khác, lịch tuần riêng; chỉ Mới mới báo');
  kiem(/pg_temp\.sua_ham/.test(s) && /không thấy đúng 1 lần/.test(s) && (s.match(/select pg_temp\.sua_ham\('/g) || []).length === 7, 'sửa đúng chỗ trong 7 hàm đang chạy, lệch bản thì dừng');
  kiem(/sao_luu_ham_310_vbd/.test(s) && /-- HOÀN TÁC \(chạy tay/.test(s) && /'KT310'/.test(s), 'sao lưu định nghĩa hàm, chạy thử tự lùi, có HOÀN TÁC');
  console.log('Phân quyền một chỗ');
  const qt = doc('src/quan_tri/giao_dien.js'), tk = doc('src/tai_khoan/giao_dien.js'), css = doc('style.css');
  kiem(/\['dm', 'Danh mục'\]/.test(qt) && /window\.ND\.datQuyen\(id, ma, co\)/.test(qt) && /window\.ND\.sua\(oSua, \(\) => napLai\(\), id\)/.test(qt) && /window\.ND\.them\(oSua/.test(qt),
    'bảng điều khiển: sửa, thêm người ngay trong ô; Cấp/Thu ở Bảng quyền; mục Danh mục');
  kiem(/class="sec full chi-dien-thoai" id="ndql"/.test(tk) && /@media \(min-width:900px\)\{\.chi-dien-thoai\{display:none!important\}\}/.test(css), 'máy tính: màn Tài khoản không còn nút Người dùng và phân quyền');
  kiem(/const H0 = \{ hop: \(\) => \$\('#ndkhung'\), xong: \(\) => veDS\(\) \};/.test(tk) && !/\$\('#ndkhung'\)\.innerHTML/.test(tk), 'khung sửa dùng chung vẽ vào ô được giao');
  const n = { ho_ten: 'A', khoa_phong_id: 'k1', chuc_vu: null, chuc_danh_ma: 'nhan_vien', khong_truc: false, quyen: ['quan_ly_khoa', 'xep_lich_truc'],
    quyen_them: [{ ma: 'quan_ly_khoa', khoa_phong_id: 'k9' }] };
  const f1 = TK.formDatQuyen(n, 'trinh_van_ban', true), f2 = TK.formDatQuyen(n, 'quan_ly_khoa', false);
  kiem(f1.quyen.join() === 'quan_ly_khoa,xep_lich_truc,trinh_van_ban' && f1.khoa_them.quan_ly_khoa === 'k9' && f1.nghe_nghiep_ma === null, 'Cấp: thêm quyền, giữ quyền và khoa cấp thêm, không đụng nghề');
  kiem(f2.quyen.join() === 'xep_lich_truc' && !('quan_ly_khoa' in f2.khoa_them), 'Thu: bỏ quyền và khoa cấp thêm của quyền đó');
  console.log('Phiên bản');
  kiem(/const VS='\d+\.\d+\.\d+'/.test(doc('sw.js')) && /## 3\.1\.0/.test(doc('docs/NHAT_KY.md')), 'phiên bản đúng dạng, có nhật ký 3.1.0');
  ket('v3100 Văn bản đến vào sổ, phân quyền một chỗ');
})().catch(e => { console.error(e); process.exit(1); });

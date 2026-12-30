// Lớp nghiệp vụ màn Tài khoản + Người dùng & phân quyền + Danh mục loại việc. Không đụng màn hình.
//
// Phân tầng quyền (2.6.0, máy chủ là chốt thật, ở đây chỉ để vẽ nút):
//   chức danh (ai là lãnh đạo, ai nhận thông báo của khoa) tách khỏi quyền (ai được làm gì trong app)
//   quyền hiệu lực = quyền mặc định của chức danh + quyền cấp riêng - quyền thu lại
//   lưu hồ sơ + chức danh + quyền → hàm luu_nguoi_dung; quyền mặc định của chức danh → luu_chuc_danh (chỉ quản trị)
//   tạo tài khoản · đặt lại mật khẩu · khoá · đổi số → Edge Function quan-tri-nd (cần service role)
//   không để mất quản trị cuối cùng → trigger chan_mat_quan_tri trong CSDL
// 2.10.0: mỗi quyền thuộc một phân hệ (qlhc, xn...). Vai của phân hệ khác QLHC cấp riêng từng người, không theo chức danh.
//   bỏ tick thì máy chủ đóng dòng (giữ lịch sử), lich_su_vai trong hồ sơ là các vai đã thôi.
// 3.0.0: quyền một nguồn. Quản trị chỉ còn quản trị hệ thống; quyền nghiệp vụ (vật tư, soạn văn bản...) cấp riêng.
// 2.11.0: nghề nghiệp (bác sĩ, điều dưỡng, kỹ thuật viên xét nghiệm...) là danh mục riêng, tách khỏi chức danh.
//   mỗi người một nghề hoặc để trống; app Xét nghiệm tại nhà đọc nghề để biết ai là bác sĩ, kỹ thuật viên.
import * as DL from './du_lieu.js';
import { toi, coQuyen } from '../chung/phien.js';

// Tên ngắn của quyền cho nhãn trong danh sách người.
export const TEN_NGAN = { quan_tri: 'Quản trị', toan_vien: 'Điều hành toàn viện', quan_ly_khoa: 'Điều hành khoa/phòng',
  xep_lich_truc: 'Xếp lịch trực', quan_ly_vat_tu: 'Quản lý vật tư', ky_phieu_vat_tu: 'Ký phiếu vật tư',
  lap_don_vat_tu: 'Lập đơn vật tư', nhap_tai_chinh: 'Nhập tài chính', xem_tai_chinh: 'Xem tài chính', gan_icd: 'Gán mã ICD',
  duyet_thong_bao: 'Duyệt thông báo' };
export const PHAN_HE_GOC = 'qlhc';
const PHAN_HE_GOC_TEN = 'Quản lý hành chính';
const SAO_LUU_HAN_MS = 36 * 3600e3;   // sao lưu cũ hơn 36 giờ là có vấn đề
const SDT = /^0\d{9}$/;   // cùng luật máy chủ (nguoi_dung_so_dien_thoai_check)

export const khongDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();

// ---------- màn Tài khoản ----------
export const quyenTK = (me = toi()) => {
  const q = m => coQuyen(m, me);
  return { quanTri: q('quan_tri'), toanVien: q('toan_vien'),
    quanLyVatTu: q('quan_ly_vat_tu'),
    loaiViec: q('toan_vien') || q('quan_tri'),
    soanVanBan: q('soan_van_ban'),
    chamCong: ['cham_cong', 'xac_nhan_cong', 'cham_cong_toan_vien', 'ngay_le_cong'].some(q),
    vanBanDen: ['trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den', 'xem_lich_cong_ty'].some(q) };
};

// Ai chưa bật thông báo: chia người đã đăng nhập (nhắc được ngay) và người chưa đăng nhập lần nào (chỉ đếm).
export const chiaChuaBat = ds => ({ daDN: ds.filter(x => x.da_dang_nhap), chuaDN: ds.filter(x => !x.da_dang_nhap).length });

// Sức khỏe hệ thống: mỗi mục một dòng { ten, dat, luc, chiTiet, hong? }.
export function sucKhoe(sk, bayGio = Date.now()) {
  const s0 = sk.saoLuu, kd = sk.kiemThu || [], b0 = sk.baoCao;
  const dot = kd.length ? kd[0].dot : null, bai = kd.filter(x => x.dot === dot), hong = bai.filter(x => !x.dat);
  return [
    { ten: 'Sao lưu', dat: !!(s0 && s0.ok && bayGio - new Date(s0.luc) < SAO_LUU_HAN_MS), luc: s0 ? s0.luc : null,
      chiTiet: s0 ? `${s0.so_bang} bảng, ${s0.so_dong} dòng, ${s0.so_tep} tệp` + (s0.ok ? '' : ' · LỖI') : 'chưa có lần nào' },
    { ten: 'Kiểm thử đêm', dat: bai.length > 0 && hong.length === 0, luc: bai.length ? bai[0].luc : null,
      chiTiet: bai.length ? `${bai.length - hong.length}/${bai.length} đạt` : 'chưa chạy', hong: hong.slice(0, 4).map(x => x.ten) },
    { ten: 'Báo cáo tuần gửi VP Công ty', dat: !!(b0 && b0.ok), luc: b0 ? b0.luc : null,
      chiTiet: b0 ? `tuần ${b0.tu.slice(8, 10)}/${b0.tu.slice(5, 7)} · ${b0.so_viec} việc` + (b0.ok ? '' : ' · LỖI') : 'chưa gửi lần nào' },
  ];
}

// 1 lượt máy chủ cho cả màn Tài khoản.
export async function moTaiKhoan(me = toi()) {
  const q = quyenTK(me), r = await DL.moTaiKhoan(q);
  return { quyen: q, xemTC: r.xemTC, chuaBat: r.chuaBat ? chiaChuaBat(r.chuaBat) : null,
    sucKhoe: q.quanTri && r.sucKhoe ? sucKhoe(r.sucKhoe) : null };
}

// ---------- Người dùng & phân quyền ----------
const S = { ds: [], khoa: [], chucDanh: [], quyen: [], phanHe: [], ngheNghiep: [] };
export const nguoi = () => S;
export const vaoDuoc = (me = toi()) => coQuyen('quan_tri', me);
const datDS = r => { S.ds = r.nguoi || []; S.khoa = r.khoa || []; S.chucDanh = r.chuc_danh || r.chucDanh || []; S.quyen = r.quyen || [];
  S.phanHe = r.phan_he || r.phanHe || []; S.ngheNghiep = r.nghe_nghiep || r.ngheNghiep || []; return S; };
export async function napNguoi() { return datDS(await DL.dsNguoi()); }
export const tenKhoa = id => (S.khoa.find(k => k.id === id) || {}).ten || '';
export const timChucDanh = ma => S.chucDanh.find(c => c.ma === ma) || null;
export const tenChucDanh = ma => (timChucDanh(ma) || {}).ten || 'Nhân viên';
export const macDinh = ma => (timChucDanh(ma) || {}).quyen || [];
export const demTheoChucDanh = (ds, ma) => ds.filter(n => n.chuc_danh_ma === ma && n.hoat_dong).length;

// Đổi chức danh trong form: bỏ tick các quyền mặc định của chức danh cũ, tick quyền mặc định của chức danh mới;
// quyền cấp riêng (không thuộc chức danh cũ) giữ nguyên. Hàm thuần, trả mảng mã quyền mới.
export function doiChucDanh(tick, cuMacDinh, moiMacDinh) {
  const s = new Set(tick || []);
  (cuMacDinh || []).forEach(q => { if (!(moiMacDinh || []).includes(q)) s.delete(q); });
  (moiMacDinh || []).forEach(q => s.add(q));
  return [...s];
}
// Khoa/phòng cấp thêm cho một quyền theo khoa (ngoài khoa của chính người đó).
export const khoaThem = (n, ma) => ((n.quyen_them || []).find(x => x.ma === ma) || {}).khoa_phong_id || '';
// Quyền ghi chú "theo chức danh" hay "cấp riêng" khi vẽ ô tick.
export const nguonQuyen = (ma, chucDanh, coTick) => macDinh(chucDanh).includes(ma)
  ? (coTick ? 'theo chức danh' : 'đã thu lại so với chức danh') : (coTick ? 'cấp riêng' : '');
export const timNguoi = id => S.ds.find(x => x.id === id) || null;

// ---------- phân hệ (2.10.0) ----------
// Phân hệ của một mã quyền; máy chủ cũ không ghi phân hệ thì là QLHC.
export const phanHeCua = (ma, dsQuyen = S.quyen) => ((dsQuyen.find(q => q.ma === ma) || {}).phan_he_ma) || PHAN_HE_GOC;
export const tenPhanHe = (ma, dsPhanHe = S.phanHe) => ((dsPhanHe.find(p => p.ma === ma) || {}).ten) || (ma === PHAN_HE_GOC ? PHAN_HE_GOC_TEN : ma);
// Chia danh mục quyền thành nhóm theo phân hệ, QLHC đầu tiên rồi theo thứ tự phân hệ. Nhóm rỗng thì bỏ.
// Quyền của phân hệ đang tắt (không có trong danh mục phân hệ) không hiện, trừ khi máy chủ cũ chưa có danh mục phân hệ.
export function nhomQuyen(dsQuyen = S.quyen, dsPhanHe = S.phanHe) {
  const thuTu = [PHAN_HE_GOC, ...dsPhanHe.map(p => p.ma).filter(m => m !== PHAN_HE_GOC)];
  return thuTu.map(ma => ({ ma, ten: tenPhanHe(ma, dsPhanHe), laGoc: ma === PHAN_HE_GOC,
    quyen: dsQuyen.filter(q => (q.phan_he_ma || PHAN_HE_GOC) === ma) })).filter(n => n.quyen.length);
}
// Màn Chức danh: chỉ quyền QLHC (vai phân hệ khác không gán theo chức danh, máy chủ cũng chặn).
export const quyenChucDanh = (dsQuyen = S.quyen) => dsQuyen.filter(q => (q.phan_he_ma || PHAN_HE_GOC) === PHAN_HE_GOC);
// Phân hệ khác QLHC đang bật: dùng cho bộ lọc "Đang làm ...".
export const phanHeNgoai = (dsPhanHe = S.phanHe) => dsPhanHe.filter(p => p.ma !== PHAN_HE_GOC);
// Người đang làm một phân hệ = tài khoản còn hoạt động và có ít nhất một quyền của phân hệ đó.
export const laLamPhanHe = (n, ma, dsQuyen = S.quyen) => !!n.hoat_dong && (n.quyen || []).some(q => phanHeCua(q, dsQuyen) === ma);
export const demLamPhanHe = (ds, ma, dsQuyen = S.quyen) => ds.filter(n => laLamPhanHe(n, ma, dsQuyen)).length;
// Tick vai phân hệ khác cho người chưa có tài khoản: nhắc, vì người đó chưa đăng nhập app kia được.
export const nhacChuaTK = (n, tick, dsQuyen = S.quyen) => !n.auth_id && (tick || []).some(q => phanHeCua(q, dsQuyen) !== PHAN_HE_GOC)
  ? 'Người này chưa có tài khoản nên chưa đăng nhập được phần mềm ' + tenPhanHe(phanHeCua((tick || []).find(q => phanHeCua(q, dsQuyen) !== PHAN_HE_GOC), dsQuyen)) + '.' : '';
// Vai đã thôi (máy chủ tự ghi lúc cấp, lúc thôi), mỗi dòng: "Lấy mẫu: 20/12/2026 – 31/12/2026".
const ngayVN = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }); };
export function lichSuVai(n, maPhanHe, dsQuyen = S.quyen) {
  return (n.lich_su_vai || []).filter(x => phanHeCua(x.ma, dsQuyen) === maPhanHe).map(x =>
    ((dsQuyen.find(q => q.ma === x.ma) || {}).ten || x.ma) + ': ' + ngayVN(x.cap_luc) + ' – ' + ngayVN(x.ket_thuc_luc));
}

export function locNguoi(ds, { loc = '', locKhoa = '', chuaTK = false, phanHe = '', chuaNghe = false } = {}) {
  const q = khongDau(loc), so = loc.replace(/\D/g, '');
  return ds.filter(n => (!locKhoa || n.khoa_phong_id === locKhoa) && (!chuaTK || (!n.auth_id && n.hoat_dong)) &&
    (!phanHe || laLamPhanHe(n, phanHe)) && (!chuaNghe || laChuaNghe(n)) &&
    (!q || khongDau(n.ho_ten).includes(q) || (!!so && (n.so_dien_thoai || '').includes(so))));
}
export const demQuanTri = ds => ds.filter(n => (n.quyen || []).includes('quan_tri') && n.hoat_dong).length;
export const demChuaTK = ds => ds.filter(n => !n.auth_id && n.hoat_dong).length;

// Nhãn quyền của một người: [chữ, kiểu] — kiểu '' | 'red' | 'amb'. Vai phân hệ khác gộp thành một nhãn tên phân hệ.
export function nhanQuyen(n) {
  const t = (n.quyen || []).filter(q => TEN_NGAN[q]).map(q => [TEN_NGAN[q], '']);
  phanHeNgoai().filter(p => laLamPhanHe({ ...n, hoat_dong: true }, p.ma)).forEach(p => t.push([p.ten, '']));
  if (n.khong_truc) t.push(['Không trực', '']);
  if (!n.hoat_dong) t.push(['Đã khoá', 'red']);
  if (!n.auth_id) t.push(['Chưa có tài khoản', 'amb']);
  return t;
}

// Gói dữ liệu gửi máy chủ (hàm thuần, kiểm thử được): quyền = [{ ma, khoa_them }], chỉ mã có trong danh mục.
// nghe_nghiep_ma: form không có ô nghề (máy chủ cũ) thì null = giữ nguyên; có ô mà chọn "Chưa chọn" thì '' = bỏ trống.
export function thanLuu(f) {
  const hop = new Set((S.quyen.length ? S.quyen.map(q => q.ma) : Object.keys(TEN_NGAN)));
  return { ho_ten: f.ho_ten, khoa_phong_id: f.khoa_phong_id || null, chuc_vu: String(f.chuc_vu || '').trim() || null,
    chuc_danh_ma: f.chuc_danh_ma, khong_truc: !!f.khong_truc,
    nghe_nghiep_ma: f.nghe_nghiep_ma === undefined || f.nghe_nghiep_ma === null ? null : String(f.nghe_nghiep_ma).trim(),
    quyen: [...new Set(f.quyen || [])].filter(m => hop.has(m)).map(m => ({ ma: m, khoa_them: (f.khoa_them || {})[m] || null })) };
}

// 3.1.0: mẫu lưu của một người khi chỉ cấp (co) hoặc thu một quyền ma: giữ nguyên hồ sơ, nghề, các quyền khác và khoa cấp thêm.
export function formDatQuyen(n, ma, co) {
  const q = (n.quyen || []).filter(x => x !== ma).concat(co ? [ma] : []);
  return { ho_ten: n.ho_ten, khoa_phong_id: n.khoa_phong_id, chuc_vu: n.chuc_vu, chuc_danh_ma: n.chuc_danh_ma, nghe_nghiep_ma: null,
    khong_truc: !!n.khong_truc, quyen: q, khoa_them: Object.fromEntries((n.quyen_them || []).filter(x => q.includes(x.ma) && x.khoa_phong_id).map(x => [x.ma, x.khoa_phong_id])) };
}

// Quyền mặc định của chức danh: lưu xong nạp lại cả danh sách (quyền hiệu lực của nhiều người đổi theo).
export async function luuChucDanh(ma, nhanTB, quyen) {
  let r;
  try { r = await DL.luuChucDanh(ma, !!nhanTB, [...new Set(quyen || [])]); } catch (e) { throw new Error(loiVN(e.message)); }
  if (r && r.nguoi) datDS(r); else await napNguoi();
  return S;
}

// Lưu hồ sơ + chức danh + quyền. Không ghi số điện thoại ở đây (số là tên đăng nhập, phải qua máy chủ). 1 lượt, vá tại chỗ.
export async function luuNguoi(id, f) {
  const ht = String(f.ho_ten || '').trim().replace(/\s+/g, ' ');
  if (ht.length < 2) throw new Error('Họ tên quá ngắn');
  if (!f.chuc_danh_ma) throw new Error('Chọn chức danh');
  const dong0 = thanLuu({ ...f, ho_ten: ht });
  let dong;
  try { dong = await DL.luuNguoi(id, dong0); } catch (e) { throw new Error(loiVN(e.message)); }
  const i = S.ds.findIndex(x => x.id === id);
  if (i >= 0 && dong) S.ds[i] = dong;
  return dong;
}

// ---------- nghề nghiệp (2.11.0) ----------
// Máy chủ chưa lên 2.11.0 thì không có danh mục: màn ẩn ô nghề nghiệp, bộ lọc, nút danh mục.
export const coNgheNghiep = () => S.ngheNghiep.length > 0;
export const timNghe = ma => S.ngheNghiep.find(d => d.ma === ma) || null;
export const tenNghe = ma => (timNghe(ma) || {}).ten || '';
// Ô chọn nghề: nghề đang dùng, cộng nghề người này đang mang dù nghề đó đã ẩn (để không mất khi lưu lại).
export const ngheChon = maDangCo => S.ngheNghiep.filter(d => d.hoat_dong !== false || d.ma === maDangCo);
// Người còn làm mà chưa có nghề: chị Thảo lọc ra để cập nhật.
export const laChuaNghe = n => !!n.hoat_dong && !n.nghe_nghiep_ma;
export const demChuaNghe = ds => ds.filter(laChuaNghe).length;
export const demTheoNghe = (ds, ma) => ds.filter(n => n.nghe_nghiep_ma === ma && n.hoat_dong).length;
// Mã cho nghề mới, lấy từ tên: "Kỹ thuật viên phục hồi chức năng" → ky_thuat_vien_phuc_hoi_chuc_nang. Trùng thì thêm _2, _3...
export function taoMaNghe(ten, dsMa = S.ngheNghiep.map(d => d.ma)) {
  let goc = khongDau(ten).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 36).replace(/_+$/, '');
  if (!/^[a-z]/.test(goc)) goc = ('nghe_' + goc).replace(/_+$/, '');
  if (goc.length < 2) goc = 'nghe';
  let ma = goc, i = 2;
  while (dsMa.includes(ma)) ma = goc + '_' + i++;
  return ma;
}
// Thêm (ma trống) hoặc sửa một nghề. Mã đã có thì không đổi (app XN dùng mã). Trả { ma, ds } với ds là danh mục mới.
export async function luuNghe(f) {
  const ten = String(f.ten || '').trim().replace(/\s+/g, ' ');
  if (ten.length < 2) throw new Error('Nhập tên nghề nghiệp');
  const ma = f.ma || taoMaNghe(ten);
  if (S.ngheNghiep.some(d => d.ma !== ma && khongDau(d.ten) === khongDau(ten))) throw new Error('Đã có nghề nghiệp tên ' + ten);
  let ds;
  try {
    ds = await DL.luuNgheNghiep({ ma, ten, mo_ta: String(f.mo_ta || '').trim() || null, hoat_dong: f.hoat_dong !== false });
  } catch (e) { throw new Error(loiVN(e.message)); }
  if (Array.isArray(ds)) S.ngheNghiep = ds;
  return { ma, ds: S.ngheNghiep };
}

// Đổi số: trả lỗi bằng chữ nếu không hợp lệ, null nếu đổi được.
export function kiemSoMoi(n, moi) {
  moi = String(moi || '').replace(/\D/g, '');
  if (moi === (n.so_dien_thoai || '')) return 'Số không đổi';
  if (!SDT.test(moi)) return 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0';
  return null;
}

// Gọi máy chủ quản trị người dùng. Kết quả: { ok, data } | { trungTen: true, loi, id }. Lỗi khác → ném Error tiếng Việt.
// Xong việc thì nạp lại danh sách (1 lượt) để vẽ đúng trạng thái tài khoản.
export async function quanTri(action, than, { napLai = true } = {}) {
  const { data, loi } = await DL.quanTriND(action, than);
  if (data && data.ma === 'trung_ten' && !than.van_tao) return { trungTen: true, loi: data.loi, id: data.id };
  if (loi || !data || !data.ok) throw new Error(loiVN(loi || 'Không làm được, thử lại'));
  if (napLai) await napNguoi();
  return { ok: true, data };
}

export const loiVN = m => {
  m = String(m || '');
  if (/quản trị đang hoạt động/i.test(m)) return 'Phải còn ít nhất một quản trị. Chỉ định quản trị khác trước.';
  if (/row-level security|permission denied/i.test(m)) return 'Chức năng dành cho quản trị';
  // Lỗi trùng khoá của CSDL (tiếng Anh, khó đọc) → câu tiếng Việt. Câu tiếng Việt máy chủ đã viết thì giữ nguyên.
  if (/duplicate key/i.test(m)) return /ma_nv/i.test(m) ? 'Mã nhân viên này đã có' : 'Số điện thoại này đã có tài khoản';
  if (/so_dien_thoai_check/i.test(m)) return 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0';
  return m || 'Không làm được, thử lại';
};

// ---------- Danh mục loại việc ----------
const NUT_BUOC = ['ai', 'doi_chieu'];
// Ô "các bước": mỗi dòng "Tên bước | gợi ý | nút". Để trống cả ô thì việc chạy kiểu cũ (không bước).
export const docBuoc = chu => String(chu || '').split('\n').map(d => d.trim()).filter(Boolean).map(d => {
  const p = d.split('|').map(y => y.trim());
  return { ten: p[0], goi_y: p[1] || '', nut: NUT_BUOC.includes(p[2]) ? p[2] : null };
}).filter(b => b.ten);
export const buocThanhChu = buoc => (Array.isArray(buoc) ? buoc : [])
  .map(b => [b.ten, b.goi_y || '', b.nut || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');

export const dsLoaiViec = () => DL.dsLoaiViec();
export async function luuLoaiViec(id, f) {
  const ten = String(f.ten || '').trim();
  if (!ten) throw new Error('Nhập tên loại việc');
  const dong = { nhom: String(f.nhom || '').trim() || 'Khác', ten, thu_muc_goc: String(f.thu_muc_goc || '').trim() || null,
    goi_y: String(f.goi_y || '').trim() || null, hoat_dong: !!f.hoat_dong, buoc: docBuoc(f.buoc) };
  try { return await DL.luuLoaiViec(id || null, dong); } catch (e) { throw new Error('Không lưu được: ' + e.message); }
}
export const xoaLoaiViec = id => DL.xoaLoaiViec(id);

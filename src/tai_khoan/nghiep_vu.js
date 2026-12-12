// Lớp nghiệp vụ màn Tài khoản + Người dùng & phân quyền + Danh mục loại việc. Không đụng màn hình.
//
// Phân tầng quyền (máy chủ là chốt thật, ở đây chỉ để vẽ nút):
//   vai trò + các cờ quyền → ghi thẳng bảng nguoi_dung (RLS nd_sua_u chỉ cho quản trị)
//   tạo tài khoản · đặt lại mật khẩu · khoá · đổi số → Edge Function quan-tri-nd (cần service role)
//   không để mất quản trị cuối cùng → trigger tr_chan_mat_quan_tri trong CSDL
import * as DL from './du_lieu.js';
import { toi } from '../chung/phien.js';

export const VAI = { nhan_vien: 'Nhân viên', truong_khoa: 'Trưởng khoa / ĐD trưởng', tchc: 'Tổ chức Hành chính', bgd: 'Ban Giám đốc' };
// Các cờ quyền bật/tắt riêng, không nằm trong vai trò: [cột, tên, giải thích].
export const CO = [
  ['la_quan_tri', 'Quản trị', 'Phân quyền, xoá được mọi mục, xem sức khỏe hệ thống'],
  ['nhap_tc', 'Nhập chi phí', 'Nhập phiếu đề nghị thanh toán, quản lý vật tư'],
  ['duoc_xep_lich', 'Xếp lịch trực', 'Lập và công bố lịch trực'],
  ['duoc_nop_don', 'Nộp đơn vật tư', 'Gửi đơn vật tư thay khoa'],
  ['khong_truc', 'Không xếp trực', 'Nghỉ phép, thai sản, hợp đồng — bỏ khỏi lịch trực'],
];
const SAO_LUU_HAN_MS = 36 * 3600e3;   // sao lưu cũ hơn 36 giờ là có vấn đề
const SDT_NGAN = 9, SDT_DAI = 11;

export const khongDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();

// ---------- màn Tài khoản ----------
const laToanVien = me => me.vai_tro === 'tchc' || me.vai_tro === 'bgd';
export const quyenTK = (me = toi()) => ({
  quanTri: !!me.la_quan_tri,
  toanVien: laToanVien(me),
  quanLyVatTu: me.vai_tro === 'tchc' || !!me.la_quan_tri || !!me.nhap_tc,
  loaiViec: laToanVien(me) || !!me.la_quan_tri,
});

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
const S = { ds: [], khoa: [] };
export const nguoi = () => S;
export const vaoDuoc = (me = toi()) => !!me.la_quan_tri;
export async function napNguoi() { const r = await DL.dsNguoi(); S.ds = r.nguoi; S.khoa = r.khoa; return S; }
export const tenKhoa = id => (S.khoa.find(k => k.id === id) || {}).ten || '';
export const timNguoi = id => S.ds.find(x => x.id === id) || null;

export function locNguoi(ds, { loc = '', locKhoa = '', chuaTK = false } = {}) {
  const q = khongDau(loc), so = loc.replace(/\D/g, '');
  return ds.filter(n => (!locKhoa || n.khoa_phong_id === locKhoa) && (!chuaTK || (!n.auth_id && n.hoat_dong)) &&
    (!q || khongDau(n.ho_ten).includes(q) || (!!so && (n.so_dien_thoai || '').includes(so))));
}
export const demQuanTri = ds => ds.filter(n => n.la_quan_tri && n.hoat_dong).length;
export const demChuaTK = ds => ds.filter(n => !n.auth_id && n.hoat_dong).length;

// Nhãn quyền của một người: [chữ, kiểu] — kiểu '' | 'red' | 'amb'.
export function nhanQuyen(n) {
  const t = CO.filter(([k]) => n[k]).map(([k, ten]) => [k === 'khong_truc' ? 'Không trực' : ten, '']);
  if (!n.hoat_dong) t.push(['Đã khoá', 'red']);
  if (!n.auth_id) t.push(['Chưa có tài khoản', 'amb']);
  return t;
}

// Lưu hồ sơ + cờ quyền. Không ghi số điện thoại ở đây (số là tên đăng nhập, phải qua máy chủ). 1 lượt, vá tại chỗ.
export async function luuNguoi(id, f) {
  const ht = String(f.ho_ten || '').trim().replace(/\s+/g, ' ');
  if (ht.length < 2) throw new Error('Họ tên quá ngắn');
  const sua = { ho_ten: ht, vai_tro: f.vai_tro, khoa_phong_id: f.khoa_phong_id || null, chuc_vu: String(f.chuc_vu || '').trim() || null };
  CO.forEach(([k]) => { sua[k] = !!f[k]; });
  let dong;
  try { dong = await DL.suaNguoi(id, sua); } catch (e) { throw new Error(loiVN(e.message)); }
  const i = S.ds.findIndex(x => x.id === id);
  if (i >= 0 && dong) S.ds[i] = dong;
  return dong;
}

// Đổi số: trả lỗi bằng chữ nếu không hợp lệ, null nếu đổi được.
export function kiemSoMoi(n, moi) {
  moi = String(moi || '').replace(/\D/g, '');
  if (moi === (n.so_dien_thoai || '')) return 'Số không đổi';
  if (moi.length < SDT_NGAN || moi.length > SDT_DAI) return 'Số điện thoại phải có 9-11 chữ số';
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
  if (/quản trị đang hoạt động/i.test(m)) return 'Phải còn ít nhất một quản trị. Hãy chỉ định người khác trước.';
  if (/row-level security|permission denied/i.test(m)) return 'Chỉ quản trị mới sửa được phần này';
  // Lỗi trùng khoá của CSDL (tiếng Anh, khó đọc) → câu tiếng Việt. Câu tiếng Việt máy chủ đã viết thì giữ nguyên.
  if (/duplicate key/i.test(m)) return 'Số điện thoại này đã có tài khoản';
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

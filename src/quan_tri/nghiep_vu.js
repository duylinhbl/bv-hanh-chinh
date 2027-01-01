// LỚP NGHIỆP VỤ — Bảng điều khiển quản trị (3.0.0). Chỉ máy tính, chỉ người có quyền Quản trị hệ thống.
// Gom số liệu tổng quan, lọc người, nguồn của từng quyền (mặc định theo chức danh / cấp thêm / thu lại), bảng quyền theo nhóm,
// lịch sử cấp/thu. Không đụng màn hình, không gọi máy chủ trực tiếp (chỉ qua du_lieu.js).
import * as DL from './du_lieu.js';
import { coQuyen } from '../chung/phien.js';

export const RONG_MAY_TINH = 900;                 // cùng mốc thanh bên máy tính của khung app
export const vaoDuoc = me => coQuyen('quan_tri', me);
export const laMayTinh = rong => rong >= RONG_MAY_TINH;

let D = null;
export const du = () => D;
export async function nap() { D = chuanHoa(await DL.mo()); return D; }

// Dữ liệu máy chủ → dạng dùng cho màn (map theo mã/id, tập người đã bật thông báo).
export function chuanHoa(r) {
  const ds = (r && r.ds) || {};
  const nguoi = ds.nguoi || [], quyen = ds.quyen || [], chucDanh = ds.chuc_danh || [], khoa = ds.khoa || [];
  return {
    luc: r && r.luc ? new Date(r.luc) : new Date(),
    nguoi, quyen, chucDanh, khoa, phanHe: ds.phan_he || [],
    q: new Map(quyen.map(x => [x.ma, x])), cd: new Map(chucDanh.map(x => [x.ma, x])), kp: new Map(khoa.map(x => [x.id, x.ten])),
    cap: (r && r.cap) || [], push: new Set((r && r.push) || []), loi: (r && r.loi) || [],
    saoLuu: (r && r.sao_luu) || [], kiemThu: (r && r.kiem_thu) || [], baoCao: (r && r.bao_cao) || null, baoCaoThang: (r && r.bao_cao_thang) || null, soBang: (r && r.so_bang) || 0,
  };
}

export const tenKhoa = (d, id) => (id && d.kp.get(id)) || '';
export const tenCD = (d, ma) => (d.cd.get(ma) || {}).ten || '';
export const tenQuyen = (d, ma) => (d.q.get(ma) || {}).ten || ma;
const dangLam = n => n.hoat_dong !== false;
const coTK = n => !!n.auth_id;

// Giờ Việt Nam ngắn gọn: 30/12 08:15.
const p2 = x => String(x).padStart(2, '0');
export const gio = s => { if (!s) return ''; const t = new Date(s); return `${p2(t.getDate())}/${p2(t.getMonth() + 1)} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
export const ngayGio = s => { if (!s) return ''; const t = new Date(s); return `${p2(t.getDate())}/${p2(t.getMonth() + 1)}/${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };

// ===== Tổng quan =====
export function tongQuan(d) {
  const hd = d.nguoi.filter(dangLam), tk = hd.filter(coTK);
  const moc24 = d.luc.getTime() - 24 * 3600e3, moc36 = d.luc.getTime() - 36 * 3600e3;
  const loi24 = d.loi.filter(l => new Date(l.luc).getTime() >= moc24);
  const sl = d.saoLuu[0] || null;
  const kt = d.kiemThu, ktLoi = kt.filter(k => !k.dat);
  return {
    hoatDong: hd.length, coTK: tk.length, chuaTK: hd.length - tk.length,
    chuaPush: tk.filter(n => !d.push.has(n.id)).length,
    quanTri: hd.filter(n => (n.quyen || []).includes('quan_tri')).map(n => n.ho_ten),
    loi24: loi24.reduce((s, l) => s + (l.so_lan || 1), 0), loiChuaXuLy: loi24.filter(l => !l.xong).length,
    saoLuu: sl, saoLuuOn: !!(sl && sl.ok && new Date(sl.luc).getTime() >= moc36),
    kiemThu: { luc: kt.length ? kt[0].luc : null, tong: kt.length, dat: kt.length - ktLoi.length, loi: ktLoi.map(k => k.ten) },
    baoCao: d.baoCao, baoCaoThang: d.baoCaoThang, soBang: d.soBang,
  };
}

// ===== Người dùng =====
// Dòng cấp/thu còn hiệu lực của một người với một quyền.
const dongHieuLuc = (d, id, ma) => d.cap.filter(r => r.nguoi === id && r.ma === ma && !r.het_luc);

// Nguồn của quyền ma ở người n: 'mac_dinh' (theo chức danh), 'cap' (cấp thêm, kèm khoa nếu giới hạn), 'thu' (đã thu lại), '' (không có).
export function nguonQuyen(d, n, ma) {
  const dong = dongHieuLuc(d, n.id, ma);
  if (dong.some(r => !r.cap && !r.khoa)) return { loai: 'thu' };
  const cap = dong.filter(r => r.cap);
  if (cap.length) return { loai: 'cap', khoa: cap.map(r => tenKhoa(d, r.khoa)).filter(Boolean) };
  if (((d.cd.get(n.chuc_danh_ma) || {}).quyen || []).includes(ma) && (n.quyen || []).includes(ma)) return { loai: 'mac_dinh' };
  return { loai: '' };
}
export const NHAN_NGUON = { mac_dinh: 'Mặc định', cap: 'Cấp thêm', thu: 'Thu lại', '': '' };

// Lọc: tìm theo tên, khoa, chức danh, có quyền, chỉ người chưa có tài khoản / chưa bật thông báo. Người nghỉ việc xếp cuối.
export function locNguoi(d, l) {
  const tim = boDau(l.tim);
  return d.nguoi.filter(n => (l.nghi || dangLam(n))
      && (!tim || boDau(n.ho_ten).includes(tim))
      && (!l.khoa || n.khoa_phong_id === l.khoa)
      && (!l.chucDanh || n.chuc_danh_ma === l.chucDanh)
      && (!l.quyen || (n.quyen || []).includes(l.quyen))
      && (!l.chuaTK || (dangLam(n) && !coTK(n)))
      && (!l.chuaPush || (dangLam(n) && coTK(n) && !d.push.has(n.id))))
    .sort((a, b) => (dangLam(b) - dangLam(a)) || tenKhoa(d, a.khoa_phong_id).localeCompare(tenKhoa(d, b.khoa_phong_id), 'vi')
      || a.ho_ten.localeCompare(b.ho_ten, 'vi'));
}
export const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
export const coThongBao = (d, n) => d.push.has(n.id);

// Quyền của một người, chia theo nhóm (thứ tự danh mục), kèm nguồn; cả quyền đã thu lại để quản trị thấy.
export function quyenCuaNguoi(d, n) {
  const nhom = new Map();
  for (const q of d.quyen) {
    const ng = nguonQuyen(d, n, q.ma), co = (n.quyen || []).includes(q.ma);
    if (!co && ng.loai !== 'thu') continue;
    const k = q.nhom || 'Khác';
    if (!nhom.has(k)) nhom.set(k, []);
    nhom.get(k).push({ ma: q.ma, ten: q.ten, nguon: ng.loai, khoa: ng.khoa || [] });
  }
  return [...nhom].map(([ten, ds]) => ({ ten, ds }));
}

// Lịch sử cấp/thu của một người, mới nhất trước: mỗi dòng một sự kiện (cấp, thu, kết thúc).
export function lichSu(d, id) {
  const r = [];
  for (const x of d.cap.filter(c => c.nguoi === id)) {
    const q = tenQuyen(d, x.ma) + (x.khoa ? ' (' + tenKhoa(d, x.khoa) + ')' : '');
    r.push({ luc: x.cap_luc, viec: (x.cap ? 'Cấp ' : 'Thu lại ') + q, boi: x.nguoi_cap || '', ghi: x.ghi_chu || '' });
    if (x.het_luc) r.push({ luc: x.het_luc, viec: (x.cap ? 'Kết thúc ' : 'Bỏ thu lại ') + q, boi: x.nguoi_het || '', ghi: '' });
  }
  return r.sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
}

// ===== Bảng quyền =====
// Theo nhóm: mỗi quyền kèm chức danh mặc định và số người đang có (người đang làm).
export function bangQuyen(d) {
  const hd = d.nguoi.filter(dangLam), nhom = new Map();
  for (const q of d.quyen) {
    const k = q.nhom || 'Khác';
    if (!nhom.has(k)) nhom.set(k, []);
    nhom.get(k).push({ ma: q.ma, ten: q.ten, theoKhoa: !!q.theo_khoa,
      macDinh: d.chucDanh.filter(c => (c.quyen || []).includes(q.ma)).map(c => c.ten),
      soNguoi: hd.filter(n => (n.quyen || []).includes(q.ma)).length });
  }
  return [...nhom].map(([ten, ds]) => ({ ten, ds }));
}

// Người đang có quyền ma, kèm nguồn; theo khoa rồi tên.
export const nguoiCo = (d, ma) => d.nguoi.filter(n => dangLam(n) && (n.quyen || []).includes(ma))
  .map(n => ({ n, nguon: nguonQuyen(d, n, ma) }))
  .sort((a, b) => tenKhoa(d, a.n.khoa_phong_id).localeCompare(tenKhoa(d, b.n.khoa_phong_id), 'vi') || a.n.ho_ten.localeCompare(b.n.ho_ten, 'vi'));

// Người đang làm chưa có quyền ma (để cấp), theo khoa rồi tên.
export const nguoiChuaCo = (d, ma) => d.nguoi.filter(n => dangLam(n) && !(n.quyen || []).includes(ma))
  .sort((a, b) => tenKhoa(d, a.khoa_phong_id).localeCompare(tenKhoa(d, b.khoa_phong_id), 'vi') || a.ho_ten.localeCompare(b.ho_ten, 'vi'));

// ===== Hệ thống =====
export const doiByte = b => !b ? '' : b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.round(b / 1e3) + ' KB';
export const loiGan = d => d.loi;

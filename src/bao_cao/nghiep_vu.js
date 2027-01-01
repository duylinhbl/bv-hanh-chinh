// LỚP NGHIỆP VỤ — Báo cáo tháng gửi Công ty (1.1.0). Chỉ người có quyền Quản trị hệ thống.
// Máy chủ (bao-cao-thang) soạn nội dung; lớp này gom dữ liệu cho màn, tách dòng chuyển tiếp để bỏ / lấy lại.
import * as DL from './du_lieu.js';
import { coQuyen } from '../chung/phien.js';

export const vaoDuoc = me => coQuyen('quan_tri', me);
const p2 = x => String(x).padStart(2, '0');
export const dmy = s => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
export const ngayGio = s => { if (!s) return ''; const t = new Date(s); return `${p2(t.getDate())}/${p2(t.getMonth() + 1)}/${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
export const thangNam = ky => (ky ? `${ky.slice(5, 7)}/${ky.slice(0, 4)}` : '');

export async function nap() {
  const [x, ls] = await Promise.all([DL.xemTruoc(), DL.lichSu()]);
  return chuanHoa(x, ls);
}
export function chuanHoa(x, ls) {
  const k = x.ky || {}, ct = new Set(x.chuyen_tiep || []);
  return {
    ky: k.ky || '', thang: thangNam(k.tu), thangKH: thangNam(k.kh_tu), tu: dmy(k.tu), den: dmy(k.den),
    ngayGui: dmy(x.ngay_gui), daGuiLuc: x.da_gui_luc || null, tenFile: x.ten_file || '',
    congViec: x.cong_viec || [], keHoach: (x.ke_hoach || []).map(d => ({ d, chuyenTiep: ct.has(d) })), daBo: x.da_bo || [],
    lichSu: (ls || []).map(r => ({ ...r, thang: thangNam(r.ky) })),
  };
}
// Dòng gửi thư lưu có dấu "- " và dấu chấm cuối; bỏ dòng thì lưu đúng chữ đó.
export const bo = (d, dong) => DL.boDong(d.ky, dong, true);
export const layLai = (d, dong) => DL.boDong(d.ky, dong, false);
export const guiThu = d => DL.guiThu(d.ky ? d.ky.slice(0, 7) : '');
export const ketQua = r => (r.ok ? (r.thu ? 'Gửi thử' : 'Đã gửi') : 'Lỗi');

// 1.1.0: phần rút lịch thành dòng báo cáo dùng chung với báo cáo tháng (../_shared/dong_bao_cao.mjs).
// Động từ đầu dòng theo nơi diễn ra: tại Bệnh viện "Tổ chức/Thực hiện", nơi khác hoặc trực tuyến "Tham dự".
import { dienMau as dienMauChung } from '../_shared/dong_bao_cao.mjs';
export { motDong, dongCongViec, dongKeHoach, DONG_DUY_TRI } from '../_shared/dong_bao_cao.mjs';

export type Lich = { ngay: string; gio_bd?: string | null; noi_dung: string; dia_diem?: string | null };

const pad = (n: number) => String(n).padStart(2, '0');
export function ngayVN(d: Date): Date { return new Date(d.getTime() + 7 * 3600e3); }
const iso = (d: Date) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
const dmy = (s: string) => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
const cong = (d: Date, n: number) => new Date(d.getTime() + n * 86400e3);

export function tinhTuan(now: Date) {
  const vn = ngayVN(now);
  const t2 = cong(new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate())), -((vn.getUTCDay() + 6) % 7));
  const t = { tb_tu: iso(t2), tb_den: iso(cong(t2, 4)), kh_tu: iso(cong(t2, 7)), kh_den: iso(cong(t2, 11)), hom_nay: iso(vn) };
  return { ...t, dmy };
}

export const tenFile = (tu: string, den: string) =>
  `BAO CAO CONG TAC TUAN ${tu.slice(8, 10)} thang ${tu.slice(5, 7)} - ${den.slice(8, 10)} tháng ${den.slice(5, 7)} nam ${den.slice(0, 4)}.docx`;

export const tieuDeMail = (dinhChinh = false) => dinhChinh ? 'Bệnh viện đa khoa (đính chính)' : 'Bệnh viện đa khoa';
export const noiDungMail = (tuTB: string, tuKH: string, dinhChinh = false) =>
  `Bệnh viện đa khoa kính gửi VPCTY báo cáo tuần ${dmy(tuTB)} và phương hướng tuần ${dmy(tuKH)}` +
  (dinhChinh ? ' (bản đính chính, thay thế bản đã gửi trước đó do có cập nhật bổ sung lịch công tác)' : '') + '\n\nTrân trọng,';

export function dienMau(xml: string, t: ReturnType<typeof tinhTuan>, congViec: string[], keHoach: string[]): string {
  const [y, m, d] = t.hom_nay.split('-');
  return dienMauChung(xml, { D: d, M: m, Y: y, TU_TB: dmy(t.tb_tu), DEN_TB: dmy(t.tb_den), TU_KH: dmy(t.kh_tu), DEN_KH: dmy(t.kh_den) }, congViec, keHoach);
}

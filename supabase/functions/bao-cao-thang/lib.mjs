// Báo cáo công tác tháng gửi Công ty (1.1.0). JS thuần để Deno nạp và node kiểm thử (tests/bao_cao_thang.test.js).
// Luật (anh Linh chốt 01/01/2027, nối luật 13/11 và 04/12/2026):
//   - Tháng báo cáo = tháng liền trước. Công tác = lịch công tác tháng đó; kế hoạch = lịch tháng sau + việc kế hoạch
//     tháng trước chưa thấy làm (chuyển tiếp) + dòng Duy trì. Dòng chuyển tiếp nào không còn làm thì bỏ ở Quản trị > Báo cáo.
//   - Gửi ngày 2 hằng tháng, 08:45. Ngày 2 là thứ 7, chủ nhật hay ngày lễ (danh mục ngày lễ) thì dời sang ngày làm việc kế tiếp.
//   - Thư: tiêu đề "Bệnh viện đa khoa", tới ông Hồng Chí Bình + Phòng KHĐT, bcc anh Linh (như anh gửi tay các tháng trước).
import { NN, DONG_DUY_TRI, dongLich } from '../_shared/dong_bao_cao.mjs';

const p2 = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
export const dmy = (s) => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
const cuoiThang = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();   // m: 1..12
export const NGAY_GUI = 2, HAN_GUI_BU = 15;                              // sau ngày 15 thì thôi tự gửi bù kỳ trước

// Ngày hôm nay theo giờ Việt Nam (YYYY-MM-DD).
export function homNayVN(now) { const v = new Date(now.getTime() + 7 * 3600e3); return iso(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate()); }

// Kỳ báo cáo khi chạy ngày homNay: tháng liền trước. kyThang 'YYYY-MM' (gửi tay một kỳ cụ thể) thì lấy đúng kỳ đó.
export function tinhKy(homNay, kyThang) {
  let y, m;
  if (kyThang) { [y, m] = kyThang.split('-').map(Number); }
  else { [y, m] = homNay.split('-').map(Number); m -= 1; if (m === 0) { m = 12; y -= 1; } }
  const kyS = m === 12 ? [y + 1, 1] : [y, m + 1], kyT = m === 1 ? [y - 1, 12] : [y, m - 1];
  return {
    ky: iso(y, m, 1), thang: m, nam: y, tu: iso(y, m, 1), den: iso(y, m, cuoiThang(y, m)),
    kh_tu: iso(kyS[0], kyS[1], 1), kh_den: iso(kyS[0], kyS[1], cuoiThang(kyS[0], kyS[1])), thang_kh: kyS[1], nam_kh: kyS[0],
    ky_truoc: iso(kyT[0], kyT[1], 1),
  };
}

// Ngày gửi của kỳ: ngày 2 của tháng kế hoạch, dời qua thứ 7, chủ nhật, ngày lễ. ngayLe: Set 'YYYY-MM-DD'.
export function ngayGui(k, ngayLe) {
  const [y, m] = k.kh_tu.split('-').map(Number);
  for (let d = NGAY_GUI; d <= cuoiThang(y, m); d++) {
    const s = iso(y, m, d), t = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (t !== 0 && t !== 6 && !ngayLe.has(s)) return s;
  }
  return iso(y, m, NGAY_GUI);
}
// Lịch chạy mỗi sáng: tới ngày gửi mới gửi; trễ (máy chủ nghỉ, lỗi) thì gửi bù tới ngày 15.
export const denNgayGui = (homNay, ngay) => homNay >= ngay && homNay <= ngay.slice(0, 8) + p2(HAN_GUI_BU);

// ===== Chuyển tiếp kế hoạch =====
// Từ không mang nghĩa khi so hai dòng (động từ đầu dòng, hư từ).
const BO_TU = new Set(('thuc hien tham du to chuc tiep tuc cho cac tai va cua nam thang ngay theo trong tren dia ban ' +
  'nhung mot so de duoc voi ve lan').split(' '));
export const tuKhoa = (s) => NN(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w.length > 1 && !BO_TU.has(w));
// Dòng kế hoạch đã làm khi có dòng công tác chứa phần lớn từ khoá của nó (>= 60%).
export const MUC_KHOP = 0.6;
export function daLam(dongKH, dsCongViec) {
  const a = [...new Set(tuKhoa(dongKH))];
  if (!a.length) return true;
  return dsCongViec.some((c) => { const b = new Set(tuKhoa(c)); return a.filter((w) => b.has(w)).length / a.length >= MUC_KHOP; });
}
const chuanDong = (s) => '- ' + String(s).replace(/^\s*-\s*/, '').trim().replace(/[.;,:]+$/, '') + '.';

// Dòng kế hoạch kỳ trước chưa làm trong kỳ này, chưa có trong lịch tháng sau, chưa bị bỏ: mang sang kế hoạch.
export function chuyenTiep(keHoachTruoc, congViec, lichSau, daBo) {
  const bo = new Set((daBo || []).map(NN)), out = [], thay = new Set(lichSau.map(NN));
  for (const x of keHoachTruoc || []) {
    const d = chuanDong(x);
    if (NN(d) === NN(DONG_DUY_TRI) || bo.has(NN(d)) || thay.has(NN(d))) continue;
    if (daLam(d, congViec) || daLam(d, lichSau)) continue;
    thay.add(NN(d)); out.push(d);
  }
  return out;
}

// Toàn bộ nội dung báo cáo từ dữ liệu đã đọc.
export function lapBaoCao({ lichThang, lichSau, keHoachTruoc, daBo }) {
  const cv = dongLich(lichThang), ls = dongLich(lichSau);
  const ct = chuyenTiep(keHoachTruoc, cv, ls, daBo);
  const boQua = (keHoachTruoc || []).map(chuanDong).filter((d) => NN(d) !== NN(DONG_DUY_TRI) && (daBo || []).map(NN).includes(NN(d)));
  return { cong_viec: cv.length ? cv : [DONG_DUY_TRI], ke_hoach: [...ls, ...ct, DONG_DUY_TRI], chuyen_tiep: ct, da_bo: boQua };
}

export const tenFile = (k) => `Báo cáo công tác tháng ${soThang(k.thang)} - BVĐK.docx`;
export const TIEU_DE_MAIL = 'Bệnh viện đa khoa';
export const noiDungMail = (k) => `Bệnh viện đa khoa kính gửi Ông Hồng Chí Bình Báo cáo tháng ${soThang(k.thang)} và phương hướng tháng ${soThang(k.thang_kh)} của Bệnh viện\n\nTrân trọng,`;
export const NGUOI_NHAN = 'binh_hc@yahoo.com, khdt@caosudautieng.com.vn';
export const NGUOI_BCC = 'duylinhbl@gmail.com';

// Tháng viết như văn bản hành chính: tháng 1, 2 thêm số 0 (tháng 01, tháng 02), các tháng khác để nguyên.
export const soThang = (m) => (m <= 2 ? p2(m) : String(m));
// Giá trị các ô {{…}} của mẫu Word (mau/bao_cao_thang.docx).
export function giaTriMau(k, ngay) {
  return { D: ngay.slice(8, 10), M: soThang(Number(ngay.slice(5, 7))), Y: ngay.slice(0, 4), THANG: soThang(k.thang), NAM: String(k.nam),
    THANG_KH: soThang(k.thang_kh), NAM_KH: String(k.nam_kh), TU: dmy(k.tu), DEN: dmy(k.den) };
}

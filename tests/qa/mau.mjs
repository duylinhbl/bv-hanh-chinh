// Dùng chung cho bộ kiểm thử QA (node:test, có sẵn trong Node 22, không cài thêm gì).
// Máy chủ giả (không mạng), người đăng nhập giả, trễ, chạy đoạn mã ở tiến trình riêng để bắt treo.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const GOC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const sbGia = require('../sb_gia.js');
export const src = f => import(path.join(GOC, 'src', f));

export const OK = data => ({ data, error: null });
export const LOI = (message, code) => ({ data: null, error: { message, code } });
export const THIEU_HAM = LOI('Could not find the function', 'PGRST202');
export const cho = ms => new Promise(r => setTimeout(r, ms));
// Kết quả trả sau ms mili giây (máy chủ chậm).
export const tre = (ms, kq) => () => cho(ms).then(() => kq);
// Lời hứa không bao giờ xong (máy chủ treo).
export const treoMai = () => new Promise(() => {});

// Chạy mã ở tiến trình node riêng, tối đa ms. Trả { xong, treo, ra }.
// Dùng cho ca "không được treo": vòng lặp vô tận chặn luồng chính nên không bắt được bằng timeout thường.
export function chayRieng(ma, ms = 3000) {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', ma], { cwd: GOC, timeout: ms, encoding: 'utf8' });
  return { xong: r.status === 0, treo: !!(r.signal === 'SIGTERM' || (r.error && r.error.code === 'ETIMEDOUT')), ra: (r.stdout || '') + (r.stderr || '') };
}

// Người giả theo vai (quyền là mã máy chủ tính sẵn, như me.quyen thật).
export const VAI = {
  nhanVien: { id: 'nv1', ho_ten: 'Nhân Viên A', khoa_phong_id: 'kNhi', quyen: [] },
  truongKhoa: { id: 'tk1', ho_ten: 'Trưởng Khoa B', khoa_phong_id: 'kNhi', quyen: ['quan_ly_khoa', 'cham_cong', 'xac_nhan_cong', 'lap_don_vat_tu'] },
  ddTruong: { id: 'kc', ho_ten: 'Kim Chi', khoa_phong_id: 'kTCHC', quyen: ['phat_tb_dd_truong'] },
  bgd: { id: 'bgd1', ho_ten: 'Giám Đốc', khoa_phong_id: 'kBGD', quyen: ['toan_vien', 'phat_tb_toan_vien'] },
  quanTri: { id: 'qt1', ho_ten: 'Quản Trị', khoa_phong_id: 'kTCHC', quyen: ['quan_tri'] },
  tchc: { id: 'tc1', ho_ten: 'Nhân Viên TCHC', khoa_phong_id: 'kTCHC', quyen: ['quan_ly_vat_tu'] },
};

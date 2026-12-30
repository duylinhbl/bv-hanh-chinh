// LỚP DỮ LIỆU — Văn bản đến, trình lãnh đạo (2.18.0). Chỉ tệp này hỏi/ghi máy chủ cho màn Văn bản đến. Lỗi thì ném ra.
import { mayChu, lay } from '../chung/may_chu.js';
const sb = () => mayChu();
const rpc = async (ham, thamSo) => lay(await sb().rpc(ham, thamSo));
const KHO = 'van-ban-den';   // tệp do công cụ trên máy chủ tải từ iOffice tập đoàn

// Danh sách theo thẻ (moi, cho_trinh, khac, khong_lq, cho_phe, xem_biet, so), 20 dòng một trang, kèm số đếm, quyền, lần lấy gần nhất.
export const ds = (the, tim, trang) => rpc('van_ban_den_ds', { p_the: the, p_tim: tim || '', p_trang: trang || 1 });
// Mở chi tiết (mở là đã xem): văn bản, tệp, các bước xử lý, khoa phòng, danh sách để trình/giao.
export const mo = id => rpc('van_ban_den_mo', { p_id: id });
export const trinh = (id, xuLy, xem, han, ghiChu) => rpc('van_ban_den_trinh', { p_id: id, p_xu_ly: xuLy, p_xem: xem, p_han: han || null, p_ghi_chu: ghiChu || null });
export const vaoSo = id => rpc('van_ban_den_vao_so', { p_id: id });
export const boQua = (id, bo) => rpc('van_ban_den_bo_qua', { p_id: id, p_bo: !!bo });
export const phe = (id, yKien, chuTri, phoiHop, han) => rpc('van_ban_den_phe', { p_id: id, p_y_kien: yKien || null, p_chu_tri: chuTri || null, p_phoi_hop: phoiHop || [], p_han: han || null });
// Link xem / tải một tệp (1 giờ). Quyền xem kiểm ở máy chủ (chính sách kho theo duoc_xem_van_ban_den).
// 2.18.2: nội dung tệp để xem trong app (bản PDF). Quyền xem kiểm ở máy chủ như link.
export const taiNoiDung = async path => { const r = await sb().storage.from(KHO).download(path); if (r.error) throw r.error; return r.data.arrayBuffer(); };
export const linkXem = path => sb().storage.from(KHO).createSignedUrl(path, 3600).then(r => (r.data && r.data.signedUrl) || null);
export const linkTai = (path, ten) => sb().storage.from(KHO).createSignedUrl(path, 3600, { download: ten || true }).then(r => (r.data && r.data.signedUrl) || null);

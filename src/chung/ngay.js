// Ngày giờ thuần (không DOM, không máy chủ): dùng chung cho mọi lớp.
export const TH = ['CN', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy'];
export const TH_NGAN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const p2 = x => String(x).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
export const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const add = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
export const dm = s => { const d = pd(s); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1); };
// 1.0.1: ngày sai dạng (không phải YYYY-MM-DD) thì trả rỗng; trước đây so chuỗi với ngày lạ làm vòng lặp không dừng.
const LA_NGAY = /^\d{4}-\d{2}-\d{2}$/;
export const laNgay = s => typeof s === 'string' && LA_NGAY.test(s);
export const days = (a, b) => { const r = []; if (!laNgay(a) || !laNgay(b)) return r; for (let d = a; d <= b; d = add(d, 1)) r.push(d); return r; };
export const monday = s => { const w = (pd(s).getDay() + 6) % 7; return add(s, -w); };
export const homNay = () => iso(new Date());
export const thu = s => TH[pd(s).getDay()];

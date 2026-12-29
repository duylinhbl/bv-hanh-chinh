// Tiện ích giao diện dùng chung (hộp thoại, thông báo nhỏ, thoát HTML). Chỉ giao_dien.js import tệp này.
// Tạm mượn từ app.js qua BVAPP; khi tách app.js sẽ chuyển hẳn về đây.
const B = () => window.BVAPP;
export const $ = s => document.querySelector(s);
// 2.6.1: trả mảng (không phải NodeList) để .map/.filter dùng được, tránh lỗi như Lưu nhóm tua trực bản 2.4.0.
export const $$ = s => [...document.querySelectorAll(s)];
export const esc = s => B().esc(s);
export const toast = m => B().toast(m);
export const hop = (tieu, dong, nut) => B().hop(tieu, dong, nut);
export const khung = () => document.querySelector('#nd');
export const baoLoi = e => '<p class="mut">Lỗi: ' + esc((e && e.message) || e) + '</p>';
// 2.23.0 (loi_app L1): người dùng đã rời màn trong lúc chờ mạng thì không còn chỗ vẽ, bỏ qua thay vì báo lỗi.
export const veLoi = e => { const k = khung(); if (k) k.innerHTML = baoLoi(e); };
/* v224: màn con = một bước lịch sử, để phím Back / vuốt lùi về đúng màn trước.
   moMan(f): vẽ màn con bằng f và ghi một bước; quayLai(): lùi một bước (như phím Back). */
export const moMan = f => { const a = B(); return a && a.moMan ? a.moMan(f) : f(); };
export const quayLai = () => { const a = B(); return a && a.quayLai ? a.quayLai() : null; };

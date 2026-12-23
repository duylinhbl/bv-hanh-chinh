# Kiến trúc 3 lớp (từ v214)

Mỗi màn hình là một thư mục trong `src/`, gồm đúng 3 tệp. Lớp trên chỉ gọi lớp ngay dưới nó.

```
giao_dien.js   vẽ màn hình, bắt thao tác            → chỉ import nghiep_vu.js + chung/khung.js + chung/ngay.js + chung/ung_dung.js
    ↓
nghiep_vu.js   luật, lọc, ghép, kiểm tra, phân quyền → chỉ import du_lieu.js + chung/phien.js + chung/ngay.js
    ↓
du_lieu.js     hỏi/ghi máy chủ (Supabase)           → chỉ import chung/may_chu.js
    ↓
Máy chủ: RLS + hàm SQL (lớp nghiệp vụ cuối cùng, quyết định quyền)
```

Quy ước:
- Chỉ `du_lieu.js` được gọi `.from(` / `.rpc(`. Mỗi hàm trả dữ liệu sạch, lỗi thì `throw`.
- `nghiep_vu.js` không đụng `document`/`window`/HTML: chạy được bằng node, kiểm thử không cần trình duyệt.
- `giao_dien.js` không biết bảng hay hàm SQL nào; đặt `window.<TÊN_MÀN>={ve,…}` để app.js mở màn.
  Dịch vụ của khung app (chuyển màn, toast, danh bạ, tệp…) lấy qua `chung/ung_dung.js` (`app()`), không có kết nối máy chủ ở đó.
- Hàng đợi ngoại tuyến vẫn ở app.js; `du_lieu.js` dùng qua `hangDoi()` của `chung/may_chu.js`.
- Hàm gộp mới mà máy chủ chưa có (PGRST202) thì `du_lieu.js` lùi về cách hỏi cũ; lỗi khác thì `throw`.
- Mỗi màn mở bằng ít lượt hỏi nhất (ưu tiên 1 hàm gộp phía máy chủ); ghi nhiều bảng thì dùng 1 hàm SQL (1 giao dịch).
- `tools/thu_gon.sh` đóng gói 3 lớp thành 1 tệp (`lich.js`, `ct.js`…) rồi thu gọn: trình duyệt chỉ tải 1 tệp/màn.
  Tệp đóng gói là TỰ SINH, sửa trong `src/`.
- `tests/lop.test.js` chặn mọi tệp vi phạm quy ước trên.

Đã tách: Lịch trực (`src/lich_truc`), Lịch công tác (`src/lich_ct`), Việc (`src/viec`, v215), Thông báo (`src/thong_bao`, v216), Vật tư (`src/vat_tu`, v217), Tài khoản + Người dùng + Loại việc (`src/tai_khoan`, v218), Kế hoạch – sử dụng (`src/ke_hoach`, v219), Tra cứu + Thuốc & BHYT (`src/tra_cuu`, v220), Soạn văn bản (`src/van_ban`, 2.7.0), Chấm công (`src/cham_cong`, 2.16.0), Văn bản đến (`src/van_ban_den`, 2.18.0; công cụ lấy văn bản ở `tools/ioffice/`, 3 lớp: ioffice_doc → nghiep_vu → qlhc_ghi), khung app: đăng nhập, mở app, hàng đợi, trợ lý AI, thông báo đẩy (`src/khung`, v221).
Toàn app đã tách xong: 0 chỗ ngoài lớp dữ liệu gọi thẳng máy chủ (tests/lop.test.js quét mọi tệp trong src/ và ở gốc).
Khung app: nghiep_vu.js + du_lieu.js đóng gói thành biến `BVNV` đặt đầu app.js; giao_dien.js (script thường) ghép nguyên văn phía sau, chỉ dùng `NV=BVNV`.
Kết nối Supabase tạo 1 lần ở `chung/may_chu.js` (ketNoi), các màn dùng chung qua `globalThis.BV_MAY_CHU`.

Vi tương tác (2.2.0): `src/khung/hieu_ung.js` là lớp giao diện dùng chung (không import, không gọi máy chủ), ghép vào app.js trước giao diện khung; tự gắn thanh trượt tab và chạy số KPI theo DOM, các màn không phải gọi.

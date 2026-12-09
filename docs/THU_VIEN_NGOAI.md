# Thư viện ngoài tự host trong kho

## supabase.js — supabase-js 2.45.4

Trước v205 app nạp thư viện này từ CDN jsdelivr. Đổi sang tự host vì hai lẽ:

1. **Thấy được lỗi.** Script khác miền thì trình duyệt giấu nội dung lỗi, bảng
   `loi_app` chỉ nhận được `"Script error."` với chi tiết `":0"` — không tra ra
   gì (4 dòng như vậy trong tháng 12/2026). Cùng miền thì lỗi hiện đủ thông điệp
   và vết mã.
2. **Bớt phụ thuộc mạng.** Mạng viện chậm hoặc CDN bị chặn là app không vào được.

### Hai tệp, đừng bỏ sót tệp nào

| Tệp | Cỡ | Vai trò |
|---|---|---|
| `supabase.js` | 110.797 byte | thư viện chính (bản UMD) |
| `591.supabase.js` | 223 byte | mẩu chặn `ws`, bản UMD nạp lười khi cần |

Bản UMD chia mã (webpack code-splitting). `supabase.js` tự suy ra đường dẫn
chunk từ `document.currentScript.src`, nên **hai tệp phải nằm cùng thư mục với
`index.html`**. Trình duyệt gần như không bao giờ nạp tới `591.supabase.js`
(nó chỉ ném lỗi "ws does not work in the browser"), nhưng vẫn giữ cho đủ.

Cả hai đã có trong danh sách cache của `sw.js`.

### Cách lấy lại hoặc nâng phiên bản

```bash
npm pack @supabase/supabase-js@2.45.4
tar -xzf supabase-supabase-js-2.45.4.tgz package/dist/umd/
cp package/dist/umd/supabase.js package/dist/umd/591.supabase.js .
```

Lấy từ npm chứ không tải từ jsdelivr: npm là nguồn gốc, jsdelivr chỉ soi lại npm.
Đã đối chiếu: bản npm 110.797 byte, đúng bằng bản CDN đang chạy.

Nâng phiên bản xong phải thử lại: mở app, xem `window.supabase.createClient`
có phải hàm không, và kiểm tra không có tệp nào 404. Nếu bản mới chia chunk khác
(tên khác `591.`) thì phải sửa cả `sw.js` và bảng trên.

supabase-js giấy phép MIT.

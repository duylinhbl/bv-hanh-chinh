# Bộ kiểm thử QA — app QLHC

Kiểm lớp nghiệp vụ (`src/*/nghiep_vu*.js`) của mọi phân hệ, không cần trình duyệt, không cần mạng, không đụng CSDL thật.
Máy chủ là máy chủ giả (`tests/sb_gia.js`): trả dữ liệu mẫu, trả lỗi, trả chậm hoặc không bao giờ trả.

## Chạy

```
node --test 'tests/qa/*.test.mjs'
```

Dùng `node:test` có sẵn trong Node 22 (CI đang dùng Node 22), không cài thêm thư viện. `tests/chay_tat_ca.sh` đã gọi bộ này.
Mỗi tệp chạy ở một tiến trình riêng, nên trạng thái màn (vật tư, hàng đợi) không lẫn giữa các tệp.

## Điều kiện đạt, không đạt

- **Đạt** (`ok`): mọi `assert` trong ca đúng với kỳ vọng ghi ở tên ca, và ca xong trong giới hạn thời gian (ca có `timeout` 2 giây; ca kiểm treo chạy ở tiến trình riêng, tối đa 3 giây).
- **Không đạt** (`not ok`): một `assert` sai (số công, điểm, câu báo, tham số gửi máy chủ, số lượt gửi khác kỳ vọng), hàm ném lỗi ở ca không được ném, hoặc quá giới hạn thời gian.
- **Lỗi đã biết** (`# TODO`): ca viết theo kỳ vọng đúng, hiện đang không đạt vì lỗi thật trong app. Không làm đỏ cả bộ. Sửa lỗi xong thì bỏ `todo` để ca thành ca thường.
- Cả bộ đạt khi `# fail 0`. Có `# fail` > 0 thì không lên bản.

Tên mỗi ca ghi điều kiện → kết quả mong đợi. Tên nhóm ghi luật anh Linh đã chốt (ngày chốt) mà nhóm đó kiểm.

## 4 nhóm ca

1. **Happy path**: dữ liệu đúng, thao tác bình thường.
2. **Biên, rỗng, null**: 0, giá trị đúng ngưỡng và vượt ngưỡng 1 đơn vị, chuỗi rỗng, toàn khoảng trắng, `null`, `undefined`, danh sách rỗng.
3. **Dữ liệu hỏng**: chữ ở ô số, ngày sai dạng, kiểu dữ liệu sai (chuỗi thay mảng), đuôi tệp lạ, liên kết lạ, máy chủ trả lỗi.
4. **Đồng thời, quá giờ**: máy chủ chậm, gọi song song, bấm liên tiếp, gửi lại khi mất mạng, vòng lặp không dừng.

| Tệp | Phân hệ | Số ca | Nhóm 1 | Nhóm 2 | Nhóm 3 | Nhóm 4 |
|---|---|---|---|---|---|---|
| chung | Ngày, quyền người đăng nhập | 18 | 7 | 7 | 4 | 0 |
| cham_cong | Chấm công, làm thêm giờ, ABC, ngày lễ | 59 | 19 | 26 | 11 | 3 |
| lich_truc | Lịch trực, đơn nghỉ, đổi trực | 41 | 14 | 16 | 7 | 4 |
| vat_tu | Vật tư | 35 | 7 | 11 | 13 | 4 |
| thong_bao_viec_vbd | Thông báo, Việc, Văn bản đến | 44 | 16 | 17 | 7 | 4 |
| khung | Đăng nhập, tệp, hàng đợi, ghi lỗi, nút theo quyền | 25 | 5 | 3 | 13 | 4 |
| phan_he_khac | Lịch công tác, Tài khoản, Soạn VB, Kế hoạch, Tra cứu, Quản trị, Lịch công ty | 32 | 7 | 11 | 14 | 0 |
| **Cộng** | | **254** | **75** | **91** | **69** | **19** |

Số theo nhóm đếm theo nội dung từng ca; một ca có thể chạm hai nhóm, được tính vào nhóm chính.

## Chưa phủ

- Phân quyền phía máy chủ (RLS, hàm SQL) chạy bằng vai đã đăng nhập: cần CSDL thử có đủ cấu trúc bảng. Repo chỉ có các tệp nâng cấp từ v209, không có cấu trúc gốc, nên chưa dựng được CSDL thử ở CI.
- Giao diện (`giao_dien.js`): đã có các bài kiểm trình duyệt cũ trong `tests/` (Playwright, chạy ở CI).

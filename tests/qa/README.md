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
- **Lỗi đã biết** (`# TODO`): ca viết theo kỳ vọng đúng, hiện đang không đạt vì lỗi thật trong app. Không làm đỏ cả bộ. Sửa lỗi xong thì bỏ `todo` để ca thành ca thường. 6 lỗi tìm ra ngày 02/01/2027 đã sửa ở nhánh ban-1.0.1.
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
| sql_vai | Phân quyền máy chủ (RLS, quyền gọi hàm, chấm công ghi ô) bằng vai đã đăng nhập | 42 | 16 | 16 | 8 | 2 |
| web | Giao diện trên VNETWORK: đủ tệp, luật nội dung (CSP), Caddy (1.0.2) | 6 | 3 | 0 | 3 | 0 |
| **Cộng** | | **302** | **94** | **107** | **80** | **21** |

Số theo nhóm đếm theo nội dung từng ca; một ca có thể chạm hai nhóm, được tính vào nhóm chính.

## Phân quyền máy chủ theo vai (sql_vai.test.mjs)

Chạy bằng vai `authenticated` với mã đăng nhập của từng người giả (trưởng khoa Nhi, nhân viên Nhi, trưởng khoa Ngoại, nhân viên Ngoại,
giám đốc, quản trị, TCHC vật tư, người phát tin ĐD trưởng, người thêm lịch công tác) và vai `anon`. Mỗi ca một giao dịch, xong ROLLBACK.
Ca cuối chạy `tools/ra_quyen.sql`: đạt khi ra 0 dòng.

CSDL thử gồm:
1. `sql/nen_supabase.sql`: vai anon/authenticated/service_role, `auth.uid()` đọc `request.jwt.claims`, hàm giả thay pg_cron, pg_net, vault.
2. Cấu trúc thật của máy chủ: `pg_dump --schema-only` (không dữ liệu), lọc phần nền Supabase bằng `sql/loc_cau_truc.py`.
3. `sql/du_lieu_gia.sql`: khoa, người, quyền, đơn, tin, việc đều là dữ liệu giả.

Dựng và chạy trên PostgreSQL 16 trống (máy chủ thật là 17.6):

```
PSQL="psql -h localhost -U postgres -d thu" tests/qa/sql/dung_csdl_thu.sh cau-truc-qlhc.sql supabase/sql/<bản sắp lên>_*.sql
QA_PSQL="psql -h localhost -U postgres -d thu" node --test tests/qa/sql_vai.test.mjs
```

`dung_csdl_thu.sh` dừng nếu CSDL đã có bảng, nên không chạy nhầm lên CSDL thật. Tệp cấu trúc không đưa lên repo (`.gitignore`).
Không có `QA_PSQL` thì tệp này bỏ qua (CI hiện chưa có tệp cấu trúc).

Danh mục quyền, chức danh trong dữ liệu giả dựng theo các tệp nâng cấp; danh mục thật khác thì kết quả có thể khác.

## Chưa phủ

- Giao diện (`giao_dien.js`): đã có các bài kiểm trình duyệt cũ trong `tests/` (Playwright, chạy ở CI).

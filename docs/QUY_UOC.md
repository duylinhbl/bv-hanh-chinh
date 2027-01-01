# Quy ước viết app (dùng cho mọi dự án của anh Duy Linh)

Mục tiêu: đọc vào là biết code nằm đâu, ai được gọi ai, tên gì nghĩa gì. Áp dụng cho app web/PWA + Supabase.
Phần riêng của app QLHC ghi ở `src/KIEN_TRUC.md`. Dự án mới: chép tệp này sang, giữ nguyên.

## 1. Ba lớp

```
giao_dien.js  → nghiep_vu.js → du_lieu.js → Supabase (RLS + hàm SQL)
  vẽ, bấm        luật, kiểm      hỏi/ghi        quyết định quyền cuối cùng
```

| Lớp | Được làm | Cấm |
|---|---|---|
| giao_dien | vẽ HTML, bắt sự kiện, gọi nghiep_vu, báo lỗi cho người dùng | gọi `.from(` `.rpc(` `fetch(`, biết tên bảng/cột |
| nghiep_vu | lọc, tính, kiểm form, phân quyền hiển thị, ghép dữ liệu, gọi du_lieu | đụng `document` `window` HTML (phải chạy được bằng node) |
| du_lieu | gọi Supabase, đổi kết quả thành dữ liệu sạch, `throw` khi lỗi | luật nghiệp vụ, HTML |

- Mỗi màn hình = 1 thư mục `src/<man>/` với đúng 3 tệp. Đồ dùng chung để ở `src/chung/`.
- Lớp trên chỉ import lớp ngay dưới (và `chung/`). Có bài kiểm (`tests/lop.test.js`) bắt vi phạm.
- Quyền thật nằm ở máy chủ (RLS, hàm SQL). Ẩn nút ở giao diện chỉ để gọn mắt, không phải để bảo mật.
- Trình duyệt tải 1 tệp/màn: công cụ đóng gói 3 lớp thành 1 tệp. Tệp đóng gói là tự sinh, không sửa tay.

## 2. Khai báo biến và đặt tên trong JS

- `const` mặc định; `let` chỉ khi phải gán lại; **không dùng `var`**.
- Không biến toàn cục mới. Màn hình chỉ lộ đúng 1 đối tượng: `window.VIEC = { dsToi, chiTiet, … }`.
- Tên bằng tiếng Việt không dấu, viết liền kiểu camelCase, bắt đầu bằng động từ cho hàm:
  - Hàm: `moDanhSach`, `luuBuoc`, `kiemForm`, `veChiTiet` (ve = vẽ). Tiền tố hay dùng: `ds` (danh sách), `mo` (mở), `luu`, `xoa`, `kiem`, `ve`, `tinh`, `loc`, `gui`.
  - Hằng số: CHỮ_HOA_GẠCH_DƯỚI (`TOI_DA_PH = 5`, `NGAY`).
  - Boolean: bắt đầu bằng `la`, `co`, `duoc`, `da`, `dang` (`laLanhDao`, `daXong`).
  - Tên màn (đối tượng lộ ra ngoài): CHỮ HOA (`VIEC`, `LICHCT`).
- Biến 1 chữ cái chỉ dùng trong vòng lặp hoặc hàm mũi tên ngắn (`x => x.id`). Còn lại phải đọc ra nghĩa.
- Viết tắt chỉ dùng loại đã có trong bảng ở mục 5. Không tự chế thêm.
- Chụp giá trị ô nhập **trước** mọi `await` (người dùng có thể chuyển màn giữa chừng).
- Vẽ lại sau `await` phải kiểm còn ở đúng màn (`conMoi(luot)`), tránh vẽ đè màn khác.
- Nút ghi: khoá nút khi đang gửi, mở lại trong `finally`.
- Chèn chữ vào HTML luôn qua `esc()`. Không ghép chuỗi người dùng nhập thẳng vào HTML.

## 3. Đặt tên trên CSDL

- Tất cả chữ thường, tiếng Việt không dấu, `snake_case`. Không dùng chữ hoa, không dấu cách.
- **Bảng:** danh từ số ít, nghĩa đầy đủ: `viec`, `nguoi_dung`, `lich_truc`.
  - Bảng con mang tên bảng cha làm tiền tố: `viec_phoi_hop`, `vpp_dang_ky_ct`.
  - Bảng nối nhiều-nhiều: `<cha>_<con>` (`lich_cong_tac_khoa`).
  - Bảng ghi nhật ký máy: hậu tố `_log` (`push_log`, `sao_luu_log`).
  - Danh mục: tiền tố `dm_` (`dm_thuoc`).
- **Khoá chính:** `id`. Dữ liệu người dùng tạo: `uuid`. Danh mục/nhật ký: `bigint` tự tăng. Mã có nghĩa sẵn (ICD, mã VPP): `ma text`.
- **Khoá ngoại:** `<bang>_id` (`viec_id`, `khoa_phong_id`). Khi một bảng trỏ tới người theo nhiều vai: `nguoi_<vai>` (`nguoi_giao`, `nguoi_nhan`, `nguoi_duyet`) và **luôn là uuid**. Không dùng tên đó cho cột chữ (cột chữ ghi tên người: `ten_nguoi_nhan`).
- **Thời điểm** (timestamptz): `<hanh_dong>_luc` (`tao_luc`, `sua_luc`, `duyet_luc`). Bảng nhật ký dùng `luc`.
- **Ngày** (date): `ngay`, hoặc cặp `tu_ngay` / `den_ngay`. Giờ trong ngày: `gio_bd` / `gio_kt`.
- **Boolean:** `la_`, `co_`, `duoc_`, `da_`, hoặc tính từ rõ nghĩa (`hoat_dong`, `khan`, `huy`). Không để null: `not null default false`.
- **Trạng thái:** cột `trang_thai`, giá trị cố định thì dùng enum hoặc `check (trang_thai in (...))`.
- **Tệp:** `file_path` (đường dẫn trong storage), `file_ten` (tên hiển thị).
- Không đặt 2 cột cùng nghĩa trong 1 bảng. Thôi dùng cột nào thì xoá (sau khi chắc không còn ai đọc).
- Mọi bảng bật RLS. Bảng mới phải có chính sách đọc/ghi trước khi app dùng.

## 4. Cách truy xuất CSDL

- Chỉ `du_lieu.js` gọi Supabase. Mỗi hàm 1 việc, tên theo mục 2, trả dữ liệu sạch, lỗi thì `throw`.
- **Một màn mở = 1 lượt hỏi** khi được: viết hàm SQL gộp `<man>_mo` / `<man>_ds` trả 1 JSON. Lượt hỏi đầu sau lúc rảnh tốn 0,5–1 giây, nên ít lượt là nhanh.
- **Ghi nhiều bảng = 1 hàm SQL** (1 giao dịch): đứt mạng giữa chừng không để dữ liệu nửa vời. Ví dụ `giao_viec`, `luu_lich_truc`.
- Hàm SQL: `security invoker` (chịu RLS như người gọi), `revoke … from public, anon`, `grant … to authenticated`. Chỉ dùng `security definer` khi thật cần, có ghi lý do, và tự kiểm quyền trong hàm.
- Đặt tên hàm SQL: `<doi_tuong>_<hanh_dong>` hoặc `<hanh_dong>_<doi_tuong>`, không dấu (`viec_mo`, `giao_viec`). Tham số tiền tố `p_`.
- `select` đúng cột cần, không `select *` ở app.
- Danh mục ít đổi (người, loại việc, khoa): giữ trên máy 10 phút, mở lại không hỏi.
- Hàm gộp mới mà máy chủ chưa có (máy cũ, lùi bản): `du_lieu.js` lùi về cách hỏi cũ; lỗi khác thì báo.
- Thao tác cần chạy cả khi mất mạng: đưa vào hàng đợi, gửi lại khi có mạng.

## 5. Từ viết tắt được dùng

| Viết tắt | Nghĩa | | Viết tắt | Nghĩa |
|---|---|---|---|---|
| ds | danh sách | | dvt | đơn vị tính |
| ct | chi tiết (hoặc công tác, tuỳ tên màn) | | ncc | nhà cung cấp |
| ph | phối hợp | | kd | không dấu (cột tìm kiếm) |
| nv | nghiệp vụ / nhân viên | | bd / kt | bắt đầu / kết thúc |
| vpp | văn phòng phẩm | | tb | thông báo |
| kh | kế hoạch | | dm | danh mục |

## 6. Kiểm thử bắt buộc

- Mỗi thay đổi đi kèm bài kiểm. `nghiep_vu.js` kiểm bằng node với máy chủ giả (đếm cả số lượt hỏi).
- Hàm SQL mới: kiểm trên CSDL thật bằng khối `DO … RAISE EXCEPTION` (chạy rồi tự lùi, không để lại dữ liệu).
- Trước khi đưa lên: mở mọi tab trên trình duyệt thật, cả máy đang giữ bản cũ.
- Sau khi đưa lên: canh bảng lỗi (`loi_app`) 10 phút, có lỗi thì lùi bản ngay.

## 7. Phiên bản và nhật ký thay đổi

Từ 13/12/2026 app đánh số dạng **chính.phụ.vá**, bắt đầu từ **2.1.0** (anh Duy Linh chốt 12/12; các bản v208–v226 trước đó tính là đời 1 và 2.0).

- **Năm 2027 đánh lại từ 1.0.0** (anh Duy Linh chốt 31/12/2026): bản gom đầu tiên năm 2027 là 1.0.0, nối tiếp 3.1.x năm 2026; nhật ký ghi rõ năm để không lẫn số cũ.
- **Vá (số cuối):** đợt chỉ sửa lỗi, không thêm gì người dùng phải học. 2.1.0 → 2.1.1.
- **Phụ (số giữa):** đợt có tính năng mới hoặc đổi cách làm việc. 2.1.3 → 2.2.0.
- **Chính (số đầu):** đổi lớn (cấu trúc dữ liệu, cách đăng nhập, bỏ chức năng). 2.4.1 → 3.0.0.
- **Gộp theo đợt:** nhiều chỗ sửa gom vào một đợt phát hành, không phải mỗi lỗi một số. Sửa gấp vì sự cố đang chạy thì mới ra đợt vá riêng.
- **Cách đổi số:** `tools/bump.sh va|phu|chinh` (hoặc `tools/bump.sh 2.1.0`). Số nằm ở 3 chỗ: `sw.js` (VS), `index.html` (?v= và B), `src/khung/giao_dien.js` (BAN); `tools/kiemtra.sh` chặn nếu lệch hoặc sai dạng.
- **Nhật ký:** mỗi đợt ghi vào `docs/NHAT_KY.md`, mới nhất ở trên: số, ngày, mục Sửa lỗi / Thêm / Thay đổi, việc đã làm trên CSDL, cách quay lại.
- **Tệp SQL của đợt** đặt tên theo số: `supabase/sql/2.1.0_<việc>.sql`, luôn có mục HOÀN TÁC.
- **Biến PL/pgSQL** có tiền tố `v_` để không trùng tên cột (bài học 2.1.0: biến `ref` trùng cột `ref` làm nhắc việc lỗi).

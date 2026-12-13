# Nhật ký thay đổi app QLHC

Quy ước số phiên bản: docs/QUY_UOC.md mục 7. Mới nhất ở trên.

## 2.2.1 (14/12/2026)

Thử app theo 3 vai (người lần đầu, điện thoại màn nhỏ 320–360px, chuyên gia sản phẩm), sửa 5 điểm yếu lớn nhất:

**Sửa lỗi / cải thiện**
1. Màn đăng nhập: thêm 1 câu nói app làm gì và dòng "Quên mật khẩu? Báo phòng Tổ chức Hành chính để được đặt lại." (trước chỉ ghi "Quản lý hành chính").
2. Thanh dưới trên điện thoại nhỏ: quản trị có 8 nút, chỉ còn biểu tượng, mỗi nút 40px. Nay "Tôi" (Tài khoản) chuyển lên đầu trang: bấm vào tên mình. Thanh dưới tối đa 7 nút, luôn có chữ, mỗi nút ≥44px. Số phiên bản ở đầu trang có nền tối để không bị dải trang trí che. Màn ≤380px: nút "+" thu còn 44px, nhãn ghi "Giao", chữ 10px để 7 nhãn không chen nhau.
3. Bảng "Việc trong năm" trên điện thoại: tên việc gãy ~10 dòng, cột trạng thái tràn mép phải. Nay mỗi việc là một dòng xếp chồng (tên việc đủ ngang, hạn và trạng thái ở dưới).
4. Chi tiết việc: hạn ghi "10:00 11-12" không có năm, không cảnh báo. Nay ghi "10:00 · 11/12/2026" kèm nhãn đỏ "Quá hạn N ngày", vàng khi còn dưới 1 ngày.
5. Vùng chạm trên điện thoại: nút hạn nhanh, ‹ › lịch, "Đổi trực", ô chọn năm, Của tôi/Tôi giao đều ≥44px; ô "+ Thêm người phối hợp" không còn bị cắt chữ.

**Kiểm thử thêm:** bài màn nhỏ 320px trong trình duyệt (nút thanh dưới, bấm tên mở Tài khoản, không màn nào tràn ngang, màn đăng nhập), moTaHan, 5 kiểm tra tĩnh. Công cụ chụp màn nhỏ `tools/kham_man_nho.js` (chạy ở CI khi commit có "[kham]").

**CSDL:** không đổi. **Quay lại:** đưa main về bản 2.2.0 (be3ccdc).

## 2.2.0 (13/12/2026)

**Thêm mới: vi tương tác** (CSS/JS thuần, `src/khung/hieu_ung.js` + mục 2.2.0 cuối `style.css`)
- Thẻ việc/tin và nút: rê chuột thì nâng 2px, bóng đậm dần (chỉ máy có chuột; điện thoại không còn dính trạng thái sau khi chạm).
- Bấm nút: lún rõ (thu nhỏ 4%); bấm thẻ: lún nhẹ; biểu tượng thanh dưới co lại khi bấm. iPhone cũng có hiệu ứng bấm.
- Chuyển tab có thanh trượt: thanh dưới (gạch sáng trượt theo tab; máy tính là gạch dọc bên trái), Của tôi / Tôi giao (nền xanh trượt sang), tab bảng Excel, tháng ở Kế hoạch.
- Số ở ô KPI (Quá hạn, Hôm nay, Đang mở; số tiền Kế hoạch) chạy tăng dần khi mở màn; số không đổi thì không chạy lại.
- Chỉ chuyển động transform/opacity để giữ 60fps; đã đo khi giả lập CPU chậm 4 lần. Máy bật "giảm chuyển động" thì số hiện ngay, thanh nhảy thẳng.

**CSDL:** không đổi. **Quay lại:** đưa main về bản 2.1.1 (10946bf).

## 2.1.1 (13/12/2026)

**Sửa lỗi**
- Việc: ở việc đã giao, ô "+ Thêm người phối hợp" có máy không hiện ai để chọn (lấy danh sách từ danh bạ lưu trên máy). Nay bấm nút thì hỏi danh sách người từ máy chủ (1 lượt, dùng lại 10 phút).
- Việc: đủ 5 người phối hợp thì app nói rõ "Đã đủ 5 người phối hợp (tối đa 5)", không lặng lẽ giấu ô thêm; thêm trùng người thì báo.

**Thay đổi**
- Chọn người phối hợp (lúc giao việc và lúc thêm vào việc đã giao) đi 2 bước: chọn khoa/phòng trước, rồi chọn người trong khoa/phòng đó. Chọn xong một người thì giữ khoa/phòng đó để chọn tiếp.

**CSDL:** không đổi. **Quay lại:** đưa main về bản 2.1.0 (3f86e69).

## 2.1.0 (13/12/2026)

**Sửa lỗi**
- Thông báo: tin lịch trùng ("Lịch mới 11/12: Họp Tổ quyết toán BHYT" hiện 2 lần) đã dọn, giữ dấu đã đọc; CSDL chặn mỗi lịch chỉ 1 tin.
- Thông báo: tiêu đề tin lịch hết ": :" và hết cắt giữa chữ (lấy đủ câu, dài thì cắt theo từ có "…").
- Thông báo: tin chưa đọc có vạch màu bên trái, chấm, tiêu đề đậm và nhãn "Chưa đọc"; tin đã đọc tiêu đề nhạt. Bỏ viền xanh dính lại sau khi chạm trên điện thoại.
- Nhắc việc: lượt nhắc lúc 8 giờ sáng lỗi (biến trùng tên cột) nên không ai được nhắc; đã sửa, thêm kiểm thử máy chủ A14.

**Thay đổi**
- Số phiên bản đổi sang dạng chính.phụ.vá (hiện "v2.1.0" trên đầu app). Gộp sửa theo đợt.
- Từ đợt này, mở tin là tính đã đọc, người nhận mở việc Mới là tính đã nhận (đã lên ở bản 226, ghi lại vào đợt này).

**CSDL:** supabase/sql/2.1.0_thong_bao_trung.sql (dọn tin trùng có sao lưu sao_luu_tb_trung_210, index thong_bao_lich_id_uq, sửa nhac_viec, kiểm thử A14).
**Quay lại:** đưa main về bản 226 (e56c89b); SQL theo mục HOÀN TÁC trong tệp.

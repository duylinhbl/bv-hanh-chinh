# Nhật ký thay đổi app QLHC

Quy ước số phiên bản: docs/QUY_UOC.md mục 7. Mới nhất ở trên.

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

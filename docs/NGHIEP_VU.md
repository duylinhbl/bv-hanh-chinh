# Sổ nghiệp vụ & bài học – App Quản lý hành chính BV Đa khoa Cao su Dầu Tiếng

> Người dùng (anh Duy Linh, trưởng phòng TCHC) nói đến đâu làm đến đó, KHÔNG tự ghi chép. File này là bộ nhớ chung: đọc trước khi sửa app, cập nhật sau mỗi yêu cầu mới. Dùng để viết hướng dẫn sử dụng và tránh lặp lại lỗi cũ.

## 1. Hệ thống
- Web app PWA (vanilla JS) trên GitHub Pages: https://hanhchinh.benhviencaosudautieng.vn/ (repo duylinhbl/bv-hanh-chinh, nhánh main).
- Backend Supabase project `fndqxqwgnvrkuzogashv` (ap-southeast-1): Postgres + RLS + Auth (email giả `<sđt>@bv.local`) + Storage (bucket `anh`) + Edge Function `gui-push` + pg_cron + pg_net.
- Mục tiêu chiến lược: app là KÊNH DUY NHẤT cho chỉ đạo và giao việc; mọi người bắt buộc dùng.
- Mỗi lần deploy phải tăng số phiên bản ở 3 chỗ: `?v=N` trong index.html, tên cache trong sw.js, nhãn `vN` ở header (app.js). Không tăng thì điện thoại giữ bản cũ.
- Màu: xanh lá logo BV (#055c2b/#00843a) + vàng đồng (#d9a521); logo lấy từ Drive (thư mục LOGO).

## 2. Vai trò
- **Quyền một nguồn (từ 3.0.0):** chức danh (`dm_chuc_danh`: ai là trưởng bộ phận, ai nhận thông báo theo khoa) tách khỏi quyền (`dm_quyen`: được làm gì, xếp theo cột `nhom`). Quyền hiệu lực = quyền mặc định của chức danh (`chuc_danh_quyen`) + cấp thêm − thu lại từng người (`nguoi_dung_quyen`, có giới hạn khoa, giữ lịch sử). Mọi hàm, quy tắc RLS, chức năng nền chỉ hỏi qua `co_quyen` / `co_quyen_cua` / `ds_co_quyen`. Không còn cột cờ quyền trên `nguoi_dung`, `khoa_phong`, không so tên khoa, tên người trong hàm.
- **Quản trị:** anh Linh, Thảo. Tài khoản, chức danh, quyền, danh mục, xem mọi mục, sửa xoá mục ghi sai, người duyệt dự phòng khi khoa không có trưởng. Không tự có quyền nghiệp vụ (xếp lịch, soạn văn bản, phát thông báo, vật tư, tài chính, ICD): cấp riêng.
- Lịch công tác (them_lich_ct): anh Linh, Thảo. Phát thông báo toàn viện: BGĐ (Điều hành toàn viện) + quyền phat_tb_toan_vien; Kim Chi chỉ gửi điều dưỡng trưởng. Duyệt thông báo: Điều hành toàn viện + quyền duyet_thong_bao (Thảo).
- Xếp lịch trực: KHTH (Lưu Văn Huy, Hà Huy Thành) + anh Linh, Thảo (cấp bù 3.0.0). Gán mã ICD: bs Võ Minh Hoàng (KHTH) và trưởng khoa Dược; đổi trưởng khoa Dược thì chuyển quyền.
- Trưởng khoa, ĐD trưởng (quyền Điều hành khoa/phòng theo chức danh) chỉ thấy và giao việc trong khoa mình; nhân viên chỉ tự giao.
- **Phân hệ (từ 2.10.0):** QLHC là nơi duy nhất giữ nhân sự và phân quyền cho mọi app của bệnh viện. Mỗi quyền thuộc một phân hệ (`dm_phan_he`: qlhc, xn). Vai Xét nghiệm tại nhà (Tổ trưởng, Tư vấn, Lấy mẫu, Kế toán đối chiếu) cấp riêng từng người ở màn Người dùng, không theo chức danh; chỉ quản trị (anh Linh, chị Thảo) tick. Bỏ tick là đóng dòng quyền, giữ lịch sử. App XN chỉ đọc view `giao_tiep.nhan_su_xn` bằng tài khoản CSDL `xn_dong_bo`, không có mật khẩu; đăng nhập XN kiểm mật khẩu qua cổng đăng nhập QLHC. Thêm app mới thì thêm phân hệ, view `giao_tiep.nhan_su_<phân hệ>` và tài khoản `<phân hệ>_dong_bo` theo đúng mẫu này, không thêm cột vào `nguoi_dung`.
- **Nghề nghiệp (từ 2.11.0):** danh mục `dm_nghe_nghiep` (bác sĩ, y sĩ, điều dưỡng, hộ sinh, kỹ thuật viên xét nghiệm, hình ảnh, khác, dược sĩ, kế toán, hành chính, CNTT, kỹ thuật bảo trì, lái xe, hộ lý, vệ sinh, khác), cột `nguoi_dung.nghe_nghiep_ma`. Nghề nghiệp là chuyên môn đang làm, tách hẳn khỏi chức danh (chức danh là vị trí quản lý và quyền mặc định). Mỗi người một nghề hoặc để trống. Quản trị thêm, sửa, ẩn nghề ở nút Danh mục nghề nghiệp; mã nghề không đổi được vì app XN dùng mã, muốn thôi thì ẩn. `chuc_vu`, `chuyen_mon` vẫn là chữ hiển thị. Lịch trực, lịch công tác: người đã có nghề thì nhận ra bác sĩ, điều dưỡng... theo danh mục; chưa có thì đoán theo chữ chức vụ, chuyên môn như trước. View `giao_tiep.nhan_su_xn` có thêm `nghe_nghiep_ma`, `ten_nghe_nghiep` và trả mọi người dùng.
- Lãnh đạo khoa: Khám bệnh (đã GỘP YTCĐ + YHCT + Khám bệnh): BS Danh phụ trách, BS Lại Kim Hoàng phó phụ trách, ĐD Như Anh ĐD trưởng (anh Lê Anh Chính không còn là lãnh đạo). HSCC: BS Quang phụ trách + ĐD Thu Hương. Sản: NHS Ngô Thị Hải Yến phụ trách. BGĐ: Quốc, Trần Bích Nữ.

## 3. Nghiệp vụ theo mô-đun
**Giao việc/hiện trạng:** người nhận cập nhật trạng thái + ảnh chụp tại chỗ + GPS chỉ lấy lúc bấm Gửi (không theo dõi liên tục). Có hàng đợi offline. Giao cho người khác mới có push; giao cho chính mình thì không (cố ý). Ô Người nhận có ô gõ tên lọc, chỉ hiện người trong phạm vi quyền.
**Thông báo:** phát cho cả viện hoặc nhóm; người nhận bấm "Đã đọc, đã hiểu"; người phát xem tình hình đọc; nhắc lại theo giờ cài.
**Lịch công tác (tháng/tuần):** Thảo nhập TRONG APP (không dùng Google Calendar làm nguồn). Có "dán nhanh" tự tách ngày/giờ/địa điểm/thành phần. Chọn khoa bằng ô gõ tên; chọn khoa chỉ nhắn trưởng khoa + ĐD trưởng + BGĐ (vai truong_khoa/bgd), KHÔNG nhắn cả khoa. Ai được tag đều nhận push. Thẻ lịch hiển thị 1 dòng "giờ · nội dung", chi tiết ẩn/hiện bên phải (máy tính chia 2 cột). Giờ nhập 1 ô (vd 8h-9h30).
**Lịch trực:** KHTH xếp, công bố; nhân viên thấy ca của mình, nhắc 17h chiều hôm trước và 6h30 sáng hôm trực; in đúng mẫu BV. Quy tắc: BS Sơn và BS Tô Văn Châu không trực chung; 2 bác sĩ cùng khoa không trực chung (trừ Khám bệnh tối đa 2); khoa Sản trực đôi (2 người/ngày); BS nghỉ phép/bệnh/hợp đồng/mang thai không trực (khong_truc); trực lãnh đạo chỉ Quốc, Tô Văn Châu, Danh, Nguyễn Đắc Lộc (3 BS lãnh đạo cũng là trực viện cột 1; Châu trực viện thì trực luôn siêu âm); trực viện/lãnh đạo/siêu âm chỉ gom bác sĩ; nhóm HSCC có nhóm trưởng (tên đầu) N1/N2/N3 và Sản N1–N3. Phân biệt trùng tên bằng năm sinh (Kim Yến 1990 = Yến (N) nhỏ; 1991/1984 như dữ liệu).
**Đổi trực (từ 2.5.0):** nhân viên bấm "Đổi trực" ở ca của mình → người được đề nghị đồng ý → phòng KHTH duyệt → hệ thống tự đổi lịch, báo hai người, và gửi thông báo (không cần duyệt) cho trưởng khoa, điều dưỡng trưởng khoa của hai người và Ban Giám đốc. Ai không đồng ý thì báo ngay. Trước 2.5.0 phải qua thêm trưởng khoa và cả hai BGĐ duyệt.
**Học từ thói quen:** mỗi lần lưu lịch trực và mỗi lần đổi trực ghi vào bảng `nhat_ky_hoc`. Sau vài tháng sẽ gợi ý lịch; chỉ áp dụng cho menu khác khi lịch trực ổn định.
**Báo cáo tuần (v43):** APP TỰ GỬI, không còn là scheduled task của Claude (trigger cũ trig_01LfHDUW… đã TẮT, đừng bật lại kẻo gửi trùng). Edge Function `bao-cao-tuan` chạy pg_cron 15:00 giờ VN thứ 5 (08:00 UTC; thử lại 15:30 nếu lỗi, tự bỏ qua nếu tuần đó đã gửi — bảng `bc_tuan_log`). Lấy `lich_cong_tac` (huy=false, rieng_tu=false) tuần thứ 2–6 này + tuần sau, rút 1 dòng/lịch bằng quy tắc (sự kiện → "Tham dự…", việc khác → "Thực hiện…", bỏ giờ/thành phần, gộp trùng), kế hoạch luôn kết thúc "- Duy trì công tác tiếp nhận cấp cứu, khám chữa bệnh.", tuần trống ghi Duy trì. Mẫu Word có ô {{...}} là file Drive "MAU BAO CAO CONG TAC TUAN.docx" (id trong apps-script/BaoCaoTuan.gs) → Apps Script (tchcbvdk) trả mẫu (`bc_mau`) và gửi thư (`bc_gui`: MailApp, bcc duylinhbl, lưu bản sao vào thư mục Drive 139jl…) tới vanphong@caosudautieng.com.vn, tiêu đề "Bệnh viện đa khoa". Thành công/lỗi đều báo push cho quản trị. Tắt: bi_mat `bc_tuan_tat`='1'; đổi người nhận: `bc_tuan_to` (phải nằm trong BC_NGUOI_NHAN_HOP_LE của Apps Script). Gọi tay (quản trị): body {dry:true} xem trước, {force:true} gửi lại. Lưu ý: lịch nhập SAU 15h thứ 5 sẽ không vào báo cáo tuần đó. Đã chạy thật 12/11 lúc 14:03 (3 việc, ok). Mã nguồn edge function nay đã có trong repo `supabase/functions/bao-cao-tuan/` (index.ts + lib.ts); BaoCaoTuan.gs nằm trong Apps Script, chưa có trong repo GitHub.

**Sửa 19/11/2026 (bản v6 của `bao-cao-tuan`) — báo cáo phải GIỮ ĐỦ nội dung lịch:** bản cũ của `motDong()` chỉ lấy DÒNG ĐẦU của ô nội dung và cắt mọi thứ sau dấu `;`, nên lịch "Nhận trang thiết bị y tế: / 1. Máy siêu âm màu xách tay 03 đầu dò / 2. Máy rửa dạ dày / 3. Máy điện tim 3 kênh" ra thành một dòng cụt "- Thực hiện nhận trang thiết bị y tế." và "Khám sức khỏe công ty Leading; PTEC" mất PTEC. Bản báo cáo tuần 16–20/11 gửi VP Công ty 15:00 ngày 19/11 là bản bị cụt này. Quy tắc mới: các dòng sau dòng đầu được gom vào sau dấu hai chấm, bỏ số thứ tự/gạch đầu dòng, viết thường (trừ viết tắt ≥2 chữ hoa như BV, TTYT, PTEC), ngăn bằng dấu phẩy, cắt ở 400 ký tự; dấu `;` chỉ cắt khi phần sau là chú thích (thành phần/địa điểm/thời gian/lưu ý/ghi chú/chủ trì — biến `BO_DONG`), còn lại đổi thành dấu phẩy. Kiểm thử: `tests/bao_cao_tuan.test.js` (15 mục). **Bài học:** ô nội dung lịch là văn bản nhiều dòng, mọi hàm rút gọn phải xem mọi dòng, không được `split('\n')[0]`.
**Đang chờ:** mẫu bảng công của TCKT (anh đang xin) → chấm công GPS (chỉ khi bấm, ngoài khu vực = không có mặt) + bảng công tháng (trưởng khoa duyệt → gửi TCKT); quy chế dùng GPS; Zalo/SMS dự phòng (chưa trả lời); tự gợi ý lịch trực; xác nhận "NHS Phương" (Sản), Bí thư chưa khớp; backup ảnh 6 tháng; xóa file mật khẩu ban đầu sau khi phát.

## 4. Lỗi đã xử lý – KHÔNG để lặp lại
1. RLS + join tên người gây lỗi "Đang tải" (nhân viên không đọc được tên người giao) → luôn dùng view `danh_ba` hoặc RPC (`ds_nguoi_truc`, `ds_khoa`, `ds_lanh_dao`), không join bảng nguoi_dung từ client.
2. Cache cũ làm máy không cập nhật → fetch network-first, `?v=N`, tăng phiên bản mỗi lần deploy.
3. Đóng/ngắt DOM khi bất đồng bộ: truy cập `$('#x').innerHTML` sau khi người dùng đã chuyển màn → lỗi "Cannot set properties of null". Luôn kiểm tra phần tử còn tồn tại sau `await`.
4. Trigger cho phép nhân viên đóng việc của người khác → đã chặn ở trigger `viec_chuyen_tt`.
5. Lịch trực: nhầm Võ Minh Hoàng/Lại Thị Kim Hoàng (người mang thai là Lại Thị Kim Hoàng); BS Hoàng "Nhân viên KHTH" vẫn là bác sĩ (nhận diện qua chuyen_mon).
6. plpgsql: biến trùng tên cột (`ngay`) gây lỗi mơ hồ → đặt tên biến `v_ngay`.
7. Push iOS cần iOS ≥16.4, mở từ icon "Thêm vào MH chính" trong Safari; trong SW không dùng `renotify` khi không có `tag`.
8. Thẻ lịch từng bị tách tiêu đề và địa điểm thành 2 khối → người dùng muốn 1 dòng duy nhất, chi tiết ẩn.
9. Công cụ Supabase `execute_sql` nhiều lệnh chỉ trả kết quả lệnh cuối; kiểm tra RLS cần giao dịch tách riêng; một lần DROP FUNCTION bị treo ở bước xác nhận → thử lại.
10. Tài khoản phải xác nhận trước khi giao việc cho người khác: kiểm tra phạm vi bằng RLS (đã có `viec_them`).

## Báo cáo kế hoạch – sử dụng chi phí (v29)
- Nguồn: Google Sheet "Bảng thu chi - bệnh viện đa khoa" (chủ sở hữu Thảo, shared with Linh). Đã nạp tab "KH 2026" → bảng `kh_dong` (104 dòng, có số đến tháng 10/2026; `thang` = BHYT/tháng, `thang_dv` = dịch vụ).
- Quyền xem: admin, BGĐ, TCHC (hàm `xem_tai_chinh()`); chỉ admin sửa. Menu: Tôi → "Kế hoạch – sử dụng chi phí".
- Số trong sheet định dạng lẫn lộn (chấm/phẩy) → hàm `vn_num()`. Một số dòng tháng lệch vị trí (ghi chú trong cột ghi_chu).
- Chưa nạp: KH 2026 2, Thanh toán, EMS, Quỹ phòng, Công ty thành viên, Hợp đồng, TT đối tác, DNTT, Chiến sỹ TĐ, Theo dõi TT tháng, DNTT cũ 2025. Chờ Linh hướng dẫn cách kết nối.
- (v30) Thêm biểu đồ: chi theo tháng, kế hoạch theo nhóm, bấm 1 dòng có số tháng để xem biểu đồ tháng của dòng đó.
- QUYẾT ĐỊNH của Linh: dữ liệu tài chính KHÔNG lưu chính trên DB; nguồn gốc vẫn là Google Sheet. Nhân viên (Thảo) nhập qua menu trong app → ghi thẳng vào Sheet. Sếp chỉ xem số liệu + chart. Bảng kh_dong chỉ là bản chép tạm để xem.
- (v31) Nhập số chi tháng: app → Edge Function `kh-ghi` → Apps Script gắn trong Sheet → ghi ô tháng (cột H + 2*(tháng-1), +1 nếu Dịch vụ) ở tab KH 2026, tìm dòng theo stt + tên hạng mục (KHÔNG đổi tên hạng mục trong Sheet, sẽ báo "không tìm thấy dòng"). Quyền nhập: admin hoặc nguoi_dung.nhap_tc=true (Thảo). Cấu hình ở bi_mat: kh_token, kh_script_url. Sau khi ghi, cập nhật bản chép kh_dong.
- (v32) SỬA NGHIỆP VỤ nhập chi: Thảo nhập từ PHIẾU ĐỀ NGHỊ THANH TOÁN từng khoản. Ô tháng trong Sheet là CÔNG THỨC cộng tay (=a+b+c) → app CỘNG THÊM "+số" vào công thức, KHÔNG BAO GIỜ ghi đè; ghi chú ô lưu ngày/số tiền/nội dung/người nhập. Chỉ nhập ở các khoản chi cụ thể (dòng nhóm/tổng do Sheet tự cộng). Nguồn BHYT/Dịch vụ chỉ áp dụng cho báo cáo khám chữa bệnh và nguồn thu, KHÔNG áp dụng cho chi (kế toán tự tách).
- BÀI HỌC: cột stt kiểu "6.1" bị Sheet hiểu là NGÀY (serial 46028) → đối chiếu dòng theo tên hạng mục + getDisplayValues; phải kiểm tra ô là công thức hay số trước khi ghi. Lần test v31 đã ghi đè công thức H41 (Tiền thuốc T1) → đã khôi phục "=827835515+59838022". Script chủ: tài khoản tchcbvdk@gmail.com.
- (v35) HỒ SƠ ĐÍNH KÈM khi nhập phiếu: Thảo kéo thả/chọn file (PDF, ảnh, Word, Excel) → Apps Script đọc OCR (Drive API v2, cần bật dịch vụ Drive API) → gợi ý số tiền (ưu tiên dòng "Tổng cộng/Tổng thanh toán") → Thảo kiểm/sửa → bấm Cộng: cộng "+số" vào ô tháng, ghi chú ô = ngày + số + TÊN FILE + link Drive; file chuyển từ "_tam" vào thư mục "Hồ sơ chi phí 2026/<nhóm>.<stt> - <tên khoản>" (vd "IV.2.4 - Bảo trì xe máy"; tự tạo nếu chưa có; chia sẻ sửa cho Linh + Thảo). Chưa bấm Cộng thì file chỉ nằm "_tam". Nhiều hồ sơ cùng tháng → cộng nối tiếp từng số. Thư mục nằm trong Drive của tài khoản chạy script (tchcbvdk).
- (v37) Mẫu hồ sơ: "Giấy đề nghị thanh toán" Mẫu 05-TT (TT 99/2025/TT-BTC) xuất từ Excel ra PDF. Có dòng "Tổng cộng" + "(Số tiền bằng chữ: …)". App đọc số ở dòng Tổng cộng và ĐỐI CHIẾU với số bằng chữ (khớp → "✓ khớp"; lệch → cảnh báo). Chưa lấy số tài khoản/ngân hàng từ phiếu (nhạy cảm, không lưu). Drive API khi thêm vào Apps Script là bản v3 (Drive.Files.create), không phải v2 → script hỗ trợ cả hai.
- (v39) HỒ SƠ THỰC TẾ = file scan nhiều trang (vd 13 trang, HP Scan) gồm: Giấy đề nghị thanh toán (Mẫu 05-TT) + Tờ trình/đề nghị mua sắm + Hóa đơn + báo giá/biên bản... Mỗi tờ có "Tổng cộng" KHÁC nhau (vd tờ trình 8.610.000 chưa trừ giảm giá; DNTT và hóa đơn 8.540.780). QUY TẮC: số tiền cộng vào ô tháng = TỔNG CỘNG TRÊN GIẤY ĐỀ NGHỊ THANH TOÁN (đối chiếu số bằng chữ ngay dưới). Không có DNTT mới dùng số bằng chữ xuất hiện nhiều nhất; cuối cùng mới dùng dòng "Tổng cộng". Bộ đọc chữ dung sai lỗi OCR (so khớp mờ 1 ký tự) và bỏ qua số điện thoại/số tài khoản. Giữ nguyên bài học: không bao giờ tin "max các số".
- (v40) CHỈ ĐỌC TRANG ĐẦU của hồ sơ PDF (trang 1 = Giấy đề nghị thanh toán): app dựng ảnh trang 1 bằng pdf.js (cdnjs 3.11.174) trên máy người dùng, gửi ảnh đó đi đọc chữ; file PDF đầy đủ vẫn được lưu vào thư mục khoản chi. Lý do: file scan 13 trang (~3,6MB) đọc OCR cả file quá chậm/dễ lỗi.
- (v41) PDF có lớp chữ (xuất từ Excel/Word): app lấy chữ trang 1 ngay trên máy (pdf.js getTextContent) → không cần OCR, tức thì. PDF scan/ảnh: gửi ảnh trang 1 cho Google OCR (≈30-60 giây). Đã thử OCR thật: Google đọc đúng 11.580.000 khớp số bằng chữ.

## v42 – Rà soát hệ thống & gia cố (12/11/2026)
**Bảo mật DB (đã vá, đã kiểm chứng):**
- View `danh_ba` chỉ còn SELECT (trước đó nhân viên thường sửa được tên/chức vụ người khác qua view). Mọi bảng: anon không ghi, authenticated không TRUNCATE.
- `tg_push_*` không ai gọi trực tiếp được; `vn_num/vn_arr` cố định search_path.
- Policy FOR ALL tách thành insert/update/delete (SELECT chỉ 1 policy); RLS dùng `(select auth.uid())`; 15 FK có index.
- Quy tắc: tạo VIEW mới phải `security_invoker` hoặc chỉ GRANT SELECT; không bao giờ để view DEFINER cập nhật được.
- Việc còn lại phải làm tay (Dashboard Supabase): bật *Leaked password protection*.

**Tài chính – độ tin cậy:**
- Apps Script v2: khóa `LockService` (2 người ghi cùng lúc không mất số), **mã phiếu `rq`** chống ghi trùng (bấm lại/mất mạng không cộng đôi), tab **"Nhật ký app"** trong Sheet ghi mọi lần cộng/hoàn tác (chỉ thêm dòng), **hoàn tác** phiếu (chỉ khi ô tháng chưa bị sửa tay sau đó; hồ sơ chuyển sang `_da_huy`, không xóa), **mã dòng cố định** (developer metadata `kh_id` gắn vào dòng Sheet → chèn/đổi tên dòng không ghi nhầm), kiểm lại số sau khi ghi, tự dọn `_tam` > 2 ngày (chạy `caiTrigger()` một lần).
- Sheet là nguồn gốc; `kh_dong` chỉ là bản sao. Hàm `kh-dong-bo` đọc lại Sheet (cron 15 phút 6h–20h + nút "Làm mới từ Sheet"), ghi `kh_bo_log`. Chỉ cập nhật dòng đã có dữ liệu tháng (không tạo số cho dòng cha/tổng).
- `kh-ghi` chỉ tự thử lại khi `bi_mat.kh_script_v2='1'` (Apps Script đã có chống ghi trùng).

**Vận hành:** bảng `loi_app` nhận lỗi JS từ app (admin xem); `sao-luu` xuất JSON 23 bảng vào bucket private `sao-luu` mỗi đêm 03:00 (giữ 30 bản; chưa gồm ảnh bucket `anh`); `tools/bump.sh` tăng phiên bản đồng bộ 3 nơi, `tools/kiemtra.sh` kiểm cú pháp + phiên bản; báo cáo tuần: lỗi thì push cho quản trị (xem mục Báo cáo tuần).

## Kiểm thử tự động (v42)
- **Trong DB** (`select * from kiem_thu()`): 23 bài – cấu trúc (RLS, quyền, search_path, FK, cron, sao lưu, đồng bộ Sheet) + phân quyền thật bằng cách đóng vai nhân viên thường / trưởng khoa / BGĐ / TCHC / người nhập TC / người xếp lịch (mọi thay đổi trong test đều hoàn lại). `kiem_thu_va_bao()` chạy 03:30 mỗi đêm, ghi `kiem_thu_log`; từ 2.6.1 `bao_kiem_thu()` báo quản trị lúc 07:00 sáng (không báo ban đêm), mỗi đợt tối đa 1 lần, chỉ khi danh sách lỗi đổi. **Sau mỗi migration phải chạy lại.**
- **Phía app** (`tests/chay_tat_ca.sh`): cú pháp + phiên bản đồng bộ, đọc số tiền hồ sơ, ghi/hoàn tác/chống trùng Sheet (Sheet giả lập), giao diện nhập chi phí (playwright). GitHub Actions tự chạy mỗi lần push (`.github/workflows/kiem-thu.yml`).
- Quy tắc: thêm tính năng/ sửa lỗi mới → thêm 1 bài kiểm thử tương ứng.
- Chính sách xem thông báo (`tb_xem`): chỉ người phát, BGĐ/TCHC và người nhận (do người phát chọn toàn viện hoặc theo khoa) thấy; kiểm thử D1/D2 bảo vệ quy tắc này.

## v43 – Thông báo đẩy đáng tin cậy (12/11/2026)
- Nguyên nhân mất thông báo: đăng ký push hết hạn bị máy chủ xóa (404/410) nhưng app vẫn báo "đang bật" nên không đăng ký lại; đa số nhân viên chưa bật; lỗi gửi không được ghi.
- App: `dongBoPush()` tự đăng ký lại khi đăng nhập/mở lại app (6 giờ/lần) và khi SW báo `pushsubscriptionchange`.
- Form giao việc: hiện "đã bật thông báo (n máy)" hoặc cảnh báo chưa bật (RPC `so_may_push`); sau khi giao cũng cảnh báo.
- Tab Tôi (TCHC/BGĐ): danh sách "Ai chưa bật thông báo" (RPC `ds_chua_bat_push`).
- Edge `gui-push` v2: thử lại 1 lần, ghi bảng `push_log` (ok / loi / het_han / khong_may); SW: thông báo việc giữ trên màn hình đến khi chạm (requireInteraction), rung.

## Đề án chuyển đổi số BVĐK (11/2026)
- Hai cuốn trong Drive nhóm 21.CNTT CHUYỂN ĐỔI SỐ: bản 2023 (Finish) và bản 2026 (file gốc "1011_"). Quy tắc: KHÔNG ghi đè, luôn tạo file mới cạnh file cũ.
- Nhân sự: 2023 còn sếp Hưng; 2026 sếp đã về hưu, chỉ còn Nữ và Linh; 2026 bỏ Bình Dương, mốc tháng 11/2026; 2023 mốc tháng 9. Bản 2026 có ghi chú "cập nhật theo thực tế".
- Đã làm: bìa cho cả 2 cuốn (xanh #1B6B3A + vàng đồng #B8892B, logo BV); bản 2026 cập nhật theo báo cáo + báo giá, thêm 4 phụ lục, chuẩn font Times New Roman 13. File mới nhất 2026: "1112_đề án cđs bvđk 2026 (chuẩn font TNR 13, có bìa, có phụ lục).docx" (id 1rm3raN-uzipMXCa8GP5fJmnRFesKs8bG); 2023 có bìa: id 11K_O9Xpo1qnyPxm08CUqY6944aCXYivS.
- Số đã kiểm khớp báo giá: phần mềm 300.141.200; hạ tầng 2.021.379.000; ATTT 280.280.000; VAT 8% 202.456.734; dự phòng 132.449.459; tổng 2.983.895.370. Báo giá hiệu lực 30 ngày từ 21/10/2026 (~20/11/2026); từ 01/01/2027 VAT 10% (+≈50,6 triệu).
- Còn tồn: Word phải Update Field để cập nhật mục lục; tên mục lục chưa đổi; bảng kế hoạch mới có hàng nhóm hẹp; bản 2023 chưa chuẩn font; Phần II.I còn số liệu Bình Dương 2023.

## Báo cáo tháng — từ 1.1.0 (01/01/2027) APP TỰ GỬI
Chức năng nền `bao-cao-thang` (xem docs/NHAT_KY.md mục 1.1.0). Lịch chạy ngoài app trig_01H5i11o5Zj2xa5m146UgdSu thôi gửi thư báo cáo công tác (kênh chính tắt kỳ 02/01/2027); thư Tổng hợp gửi KHĐT vẫn chưa vào app. Đổi người nhận: `bi_mat.bc_thang_to` (phải nằm trong BC_NGUOI_NHAN_HOP_LE của BaoCaoTuan.gs). Muốn có gì trong kế hoạch thì ghi vào Lịch công tác trước 08:45 ngày gửi; dòng chuyển tiếp không còn làm thì bỏ ở Quản trị > Báo cáo.

## Báo cáo tháng (cũ: lịch chạy ngoài app, chạy thử 13/11/2026)
- Cách anh Linh vẫn gửi mỗi tháng (ngày 1–3, tiêu đề "Bệnh viện đa khoa"), gồm 2 thư: (1) tới binh_hc@yahoo.com (ông Hồng Chí Bình) + khdt@caosudautieng.com.vn, kèm "Báo cáo công tác tháng N - BVĐK.docx", nội dung "Bệnh viện đa khoa kính gửi Ông Hồng Chí Bình Báo cáo tháng N và phương hướng tháng N+1 của Bệnh viện / Trân trọng,"; (2) chỉ tới khdt@ (Phòng QLĐT&XD dùng chung hộp thư này), kèm "1. Tổng hợp - Bao cao thuc hien ke hoach den thang N nam 2026 (QLĐT&XD).docx", nội dung "…kính gửi Báo cáo thực hiện kế hoạch đến hết tháng N của Bệnh viện".
- Scheduled task trig_01H5i11o5Zj2xa5m146UgdSu: ngày 2 hằng tháng 08:45 giờ VN. QUYẾT ĐỊNH của Linh (13/11): thư 1 (ông Bình + khdt, báo cáo công tác) tạo NHÁP tháng đầu (12/2026), từ 01/2027 tự gửi thẳng; thư 2 (Tổng hợp, riêng khdt) tạo NHÁP 2 tháng đầu (12/2026, 01/2027), từ 02/2027 tự gửi thẳng; có cảnh báo/bất thường thì luôn chỉ tạo nháp. Mỗi lần có mail báo về duylinhbl@gmail.com; lỗi thì mail "⚠ Báo cáo tháng chưa soạn được". Muốn tự gửi thẳng thì đổi bước 4 sau khi ổn vài tháng. Chạy thử đầu tiên (M=10) 13/11, kết quả xem hộp thư.
- Phát hiện từ so sánh Tổng hợp tháng 9 và 10: mỗi tháng chỉ đổi 1 bảng của Bệnh viện (các hàng Sửa chữa kiến trúc, Điện, Nước, Thuốc/VTYT/hóa chất, Khám bệnh, Điều trị, Tổng) + tiêu đề cột; số lấy từ "kế hoạch .xlsx" (Drive id 1x0fyIAkP7sa3rnyVihKfo6nrxkU7uWKB) do anh Linh tự cập nhật đầu tháng (có số kWh, m³ mà app không có). Tiêu đề cột "Thực hiện đến tháng 9/2026" bị bỏ sót, không đổi sang tháng 10.
- Khám bệnh/Điều trị trong xlsx khớp tổng trong app (58.993 / 4.030). Thuốc/VTYT lệch: xlsx 14.247.222.275 vs ô "Sử dụng" trong Sheet 14.077.009.143; ô này của dòng 6.2 mới cộng đến tháng 9 (thiếu tháng 10 = 64.861.381+125.185.450).

## v44 – Đính kèm Word/Excel khi giao việc (13/11/2026)
- Ngoài ảnh, được đính kèm .doc/.docx/.xls/.xlsx (tối đa 10 MB, kiểm cả phía app và bucket `anh`) ở 2 chỗ: (1) form Giao việc — người giao đính kèm tài liệu (cột `viec.file_path/file_ten`); (2) Cập nhật hiện trạng — người nhận gửi file (cột `cap_nhat_hien_trang.file_path/file_ten`, vẫn qua hàng đợi offline). Tên file lưu trên Storage là mã ngẫu nhiên, tên gốc ở `file_ten`; mở bằng đường dẫn ký 1 giờ.
- Policy upload `anh_them`: cả người giao lẫn người nhận việc được tải vào thư mục `<viec_id>/`. Bucket giới hạn mime Word/Excel/ảnh. Chưa nhận PDF (chưa được yêu cầu).
- Chưa có bài kiểm thử riêng cho đính kèm (nên thêm).

## Quy tắc mục "phương hướng/kế hoạch" của báo cáo tuần và tháng (13/11/2026)
- Một dòng cố định "- Duy trì công tác tiếp nhận cấp cứu, khám chữa bệnh." + các sự kiện anh Linh/Thảo đã ghi sẵn trong lịch công tác của app cho tuần/tháng sau (vd 26/11 KSK Leading, PTEC; 01/12 KSK định kỳ lần 2 Cty CP Cao su Bà Rịa). Không tự thêm việc ngoài lịch. Muốn có gì trong phương hướng thì ghi vào lịch công tác trước giờ chạy (tuần: 15h thứ 5; tháng: 08:45 ngày 2).
- Số liệu kế hoạch-sử dụng còn lệch (điều trị 4.050 vs 4.030, thuốc/VTYT) là do chưa nhập đủ; anh Linh sẽ báo khi nhập xong để rà lại.

## v45 – Xem file Excel/Word ngay trong app + bản đồ vị trí (13/11/2026)
- Nút "👁 Xem" cạnh file đính kèm (ở việc và ở từng cập nhật): Excel (.xlsx/.xls) hiện thành bảng có tab từng sheet (tối đa 1000 dòng × 40 cột), Word (.docx) hiện nội dung; .doc cũ chỉ tải. Dùng SheetJS 0.18.5 + mammoth 1.4.2 nạp từ cdnjs khi mở file (không tải trước). HTML đã lọc script/on*/javascript:.
- Vị trí: cập nhật có GPS hiện bản đồ OpenStreetMap ngay trong dòng + nút mở Google Maps + sai số; không có GPS thì hiện cảnh báo kèm LÝ DO (chưa cho phép định vị / hết thời gian chờ…). Cột mới `vi_tri_loi`, `do_chinh_xac`. GPS thử độ chính xác cao 10 giây rồi tự hạ mức 10 giây. Phần lớn cập nhật trước đây không có vị trí vì máy không cho phép định vị hoặc hết thời gian chờ 8 giây.
- Chưa làm: trợ lý AI trên file (cần khóa Anthropic API đặt trong Supabase; xem thiết kế dưới).
- Thiết kế AI trên file: Edge Function `ai-file` đọc file (Excel→CSV theo sheet, Word→chữ), nhận câu hỏi của anh Linh dạng chat, gọi Claude, lưu lịch sử vào bảng `file_chat`; trả lời có công thức/phép tính; sau đó soạn tờ trình/quyết định thành file Word lưu lại trong việc. Chỉ quản trị/TCHC dùng.

**Trợ lý AI trên file (v46):** trong trình xem file Excel/Word (👁 Xem) có khung "🤖 Hỏi AI về tệp này": tóm tắt, soát số liệu, tính toán (Gemini tự chạy mã), viết công thức Excel, soạn tờ trình/quyết định, nút ⬇ Tải Word. Động cơ: Gemini gói miễn phí (user chọn, KHÔNG giới hạn/không chặn dữ liệu vì văn bản phòng không mật). Edge Function `ai-file` (verify_jwt=false, tự kiểm quyền: người dùng phải xem được việc theo RLS và tệp thuộc việc đó; mã nguồn ở supabase/functions/ai-file/index.ts). Khóa: Edge Function Secret `GEMINI_API_KEY` (user tự dán, không gửi qua chat). bi_mat tùy chọn: ai_model (mặc định gemini-2.5-flash), ai_code='0' tắt chạy mã, ai_tat='1' tắt hẳn. Hội thoại lưu bảng `file_chat` theo (việc, tệp, người hỏi). Chỉ đọc .xlsx/.docx (đời cũ .doc/.xls chưa đọc được). Gói miễn phí: Google có thể dùng nội dung để cải thiện sản phẩm, hạn mức dùng chung cả dự án (báo "hết hạn mức" thì thử lại sau). Claude (trả phí) để dành thêm sau cho văn bản quan trọng.

## Soạn văn bản theo mẫu bệnh viện (v48)
- (v53) Luồng 1 màn hình: 👁 Xem file > nút xanh "Soạn tờ trình / quyết định từ file này" > AI tự gợi ý loại + viết sẵn ý chính (action `goi_y`) > người dùng sửa ý > Soạn > Xem / Chỉnh lại > 💾 Lưu (Drive nếu cầu nối sẵn sàng, không thì lưu trong app) > ✔ Kết thúc. Khung Word mẫu đặt ở thư mục `mau/` của repo (GitHub Pages), function lấy từ đó, Apps Script chỉ còn dùng để lưu Drive.
- (v49, cũ) Luồng: mở file Excel/Word của việc (👁 Xem) > khung AI > "📝 Soạn tờ trình / quyết định theo mẫu BV": tích chọn loại (bảng `mau_van_ban`, 6 mẫu), nhập ý, AI đọc tệp + ý rồi bấm "Tải Word" hoặc "Lưu vào Drive". Chi tiết việc chỉ còn danh sách văn bản đã soạn, loại công việc và nút Kết thúc. Giao việc có chọn "Loại công việc" (từ v222 chỉ còn `viec.loai_viec_id` → bảng `loai_viec`; cột `viec.loai_cv` đã bỏ).
- Edge Function `soan-mau` (actions soan / luu / tai): Gemini (model theo `bi_mat.ai_model`, hiện `gemini-flash-lite-latest`) viết thân văn bản, ghép vào khung Word gốc (giữ quốc hiệu, bảng, chữ ký). Kết quả lưu storage `anh/<viec>/vb-*.docx` và bảng `van_ban_viec`.
- Khung mẫu (docx + json) nằm Drive: thư mục "Văn bản soạn từ app" > "_mau" (id 1EM4CbhTyt9fazJ8GamFg0QNHwFkQm9eP). Tạo khung từ file gốc bằng `tools/gan_mau.py <thư mục nguồn> <thư mục ra>`. Muốn thêm mẫu: gắn khung, đưa 2 file `<ma>.docx` + `<ma>.json` vào `_mau`, thêm dòng vào `mau_van_ban`.
- Lưu Drive: Apps Script `apps-script/VanBan.gs` (vb_mau_lay, luu_van_ban). Thư mục đích (từ v222): "Văn bản soạn từ app" > nhóm của loại việc (`loai_viec.nhom`, chưa chọn loại thì "Khác") > tên việc.
- Nút "Kết thúc việc" (chỉ người giao): ghi cập nhật `da_dong` như "Xác nhận đóng việc".


## Cập nhật 13/11/2026 (v60)
- Nhập phiếu chi: thả/chọn file → HIỆN NGAY bản xem (PDF vẽ bằng pdf.js tối đa 8 trang, ảnh hiện trực tiếp, Word/Excel chỉ có link mở) → người dùng TỰ GÕ số tiền (không tự điền). Số đọc từ OCR chỉ là nút gợi ý bấm để dùng. File vẫn được tải lên "_tam" nền để Cộng xong chuyển vào thư mục hồ sơ.
- Nhắc việc (`nhac_viec`, pg_cron 10 phút): mọi việc chưa đóng có hạn — trước 3 ngày, 1 ngày, 1 giờ, lúc quá hạn, rồi 8h sáng mỗi ngày tới khi đóng (báo cả người giao); việc "Chờ xác nhận" nhắc người giao. Giao việc bắt buộc có hạn; việc cũ chưa có hạn có nút "Đặt hạn" ở chi tiết.
- Cập nhật hiện trạng: một ô "Ảnh hoặc file Word/Excel".
- Soạn văn bản (soan-mau v8): mẫu Quyết định theo văn bản BV (gạch ngang, "Điều N:", Xét đề nghị tại Tờ trình…), bảng đủ cột, khung xem Word hiển thị spacing/indent. Lưu Drive qua VanBan.gs: nếu tài khoản chạy script không mở được thư mục gốc thì tự tạo "Văn bản soạn từ app" và chia sẻ sửa cho duylinhbl@gmail.com.

### Cập nhật 13/11/2026 (v61) – AI tự xếp hạng mục khi thả hồ sơ
- Thả PDF/ảnh vào "Nhập phiếu đề nghị thanh toán": app đọc phiếu (text pdf.js hoặc ảnh trang đầu), kh-ghi action `phan_loai` (Gemini) chọn hạng mục + số tiền + tháng, tự điền vào thẻ hồ sơ.
- Người dùng chỉ xem PDF, đối chiếu rồi bấm Cộng; có thể đổi hạng mục/tháng/số tiền ngay trong thẻ. Nhiều hồ sơ khác hạng mục được ghi riêng từng hạng mục, hoàn tác theo từng phiếu.

## v65 – AI đối chiếu báo cáo với hồ sơ trong Drive
- Mở báo cáo Word đính kèm việc → nút "🔎 Đối chiếu với hồ sơ trong thư mục Drive". Dán link thư mục hồ sơ căn cứ (lưu vào viec.thu_muc_dc).
- Hồ sơ KHÔNG chép vào DB: Apps Script (DoiChieu.gs) đọc thẳng Drive, AI tóm tắt mỗi file ~900 ký tự lưu bảng dc_ho_so (chỉ đọc lại file mới/sửa). PDF/ảnh >10MB bị bỏ qua và báo.
- Edge function doi-chieu (who/quet/doc/doi_chieu). Kết quả: khớp / lệch / thiếu căn cứ / có thể điền / hết hạn, ưu tiên chữ đỏ và ô [ ]. AI chỉ gợi ý.
- Cần: dán DoiChieu.gs + 3 dòng route vào doPost, triển khai phiên bản mới, chia sẻ thư mục (Người xem) cho tài khoản chạy script (app hiện email).

## v66 – Danh mục loại việc + AI gợi ý loại việc
- Bảng loai_viec (nhóm, tên, thu_muc_goc, từ khóa AI): 16 loại điền sẵn theo thư mục đánh số 05–20 của kho "tong hop". TCHC/BGĐ/quản trị sửa trong Tài khoản → "Danh mục loại việc".
- Mở văn bản của việc → "🧭 Gợi ý loại việc": AI đọc văn bản, gợi ý 1–3 loại kèm lý do, người dùng chọn → gắn viec.loai_viec_id + thu_muc_dc.
- Thư mục Drive chỉ ĐỌC (Apps Script, quyền Người xem), app không ghi vào. Kết quả nhân viên lưu trong việc, tự tải về nếu cần.
- Việc tiếp theo (đợt 2): màn hình chia đôi (văn bản | Drive), AI điền báo cáo từ mẫu năm trước + hồ sơ căn cứ, xuất Word sạch.

## v67 – Trợ lý việc: một nút "✨ Làm việc này cùng AI" (thay cách làm v65–v66)
Quy trình chuẩn của nhân viên, 4 bước trên một màn hình (máy tính: chia đôi, Drive bên phải):
1. **Văn bản đề nghị**: chọn tệp kèm việc, hoặc thả/chụp văn bản khác (Word, Excel, PDF, ảnh), hoặc tự gõ yêu cầu.
2. **Loại việc**: AI đọc và gợi ý 1–3 loại, người làm chọn (bảng loai_viec, 16 loại theo thư mục 05–20 của kho "tong hop").
3. **Mẫu và hồ sơ căn cứ**: duyệt Drive của trưởng phòng (CHỈ ĐỌC, chỉ trong thư mục của danh mục loại việc). Chọn file mẫu = báo cáo kỳ trước (.docx) và thư mục căn cứ (thường là thư mục năm). App nhớ cho lần sau theo loại việc.
4. **Soạn**: AI giữ nguyên khung mẫu, chỉ thay kỳ/năm, căn cứ, số liệu theo hồ sơ; liệt kê chỗ đã thay kèm nguồn, chỗ cần kiểm, chỗ thiếu căn cứ (không bịa). Người làm gõ ý sửa cho AI sửa lại, đọc xong bấm Lưu vào việc (tùy chọn báo hoàn thành). Trưởng phòng xác nhận đóng việc như cũ.
- Kết quả lưu trong việc của app, KHÔNG ghi vào Drive của trưởng phòng.
- Hồ sơ căn cứ chỉ lưu bản tóm tắt (bảng dc_ho_so). File tên có "bỏ"/"cũ" và file >10 MB bị bỏ qua. File lỗi không còn chặn file sau.
- Nhận thêm PDF làm tệp đính kèm việc. Soạn/đối chiếu ưu tiên model mạnh (bi_mat.ai_model_manh, mặc định gemini-flash-latest), lỗi thì dùng ai_model.
- Edge function doi-chieu v3 (index.ts + docx.ts): who, goi_y_loai, duyet, quet, doc, doc_lai, ds, soan_bc, doi_chieu. Apps Script DoiChieu.gs bản 2: một dòng route `if (/^dc_/.test(b.action)) return out(dcRoute(b));`.
- Bộ "Loại công việc" cũ (6 loại) đã ẩn khỏi giao diện.

## v68 – Chặn AI thay lùi số liệu (sửa lỗi phát hiện ngày 17/11/2026)
- Lỗi: mẫu ghi biên bản kiểm xạ mới (325.02, 22/08/2026, chữ đỏ), Drive chỉ có bản 2025 (281.01, 21/08/2025); AI đề xuất thay mới bằng cũ.
- Quy tắc nghiệp vụ: chữ đỏ trong mẫu = số liệu MỚI người làm đã điền, chờ xác minh, không phải ô trống. Hồ sơ trong Drive cũ hơn số liệu trong mẫu nghĩa là Drive CHƯA CÓ hồ sơ mới: giữ nguyên mẫu, báo thiếu hồ sơ.
- Chốt chặn cứng trên máy chủ (hàm thayLui): chỗ thay nào có ngày/năm cũ hơn chữ đang có thì không áp vào file, cả đoạn đó giữ nguyên; hiện ở mục "🛑 GIỮ NGUYÊN theo mẫu". Chỗ thay đè lên chữ đỏ luôn là "cần kiểm" và giữ màu đỏ.
- Hiện danh sách file căn cứ AI chưa đọc được (quá 10 MB, tên "bỏ"/"cũ", lỗi). Đối chiếu: hồ sơ cũ hơn báo cáo thì xếp "thiếu căn cứ", không xếp "lệch".

## v69 – Ai tạo thì người đó xóa được
- Trước: chỉ quản trị mới xóa được việc / thông báo / lịch công tác.
- Nay: **người tạo tự xóa được của mình** — việc do mình giao (viec.nguoi_giao), thông báo do mình phát (thong_bao.nguoi_phat), lịch do mình tạo (lich_cong_tac.nguoi_tao). Quản trị vẫn xóa được tất cả. Không ai xóa được mục của người khác.
- Chặn ở máy chủ bằng RLS (policy viec_xoa, tb_xoa, lct_xoa), không phải chỉ ẩn nút: app gọi thẳng `.delete()`, máy chủ trả 0 dòng thì báo "không phải do bạn tạo". Hàm rpc `xoa_muc` (chỉ quản trị) không còn được dùng.
- su_kien.viec_id đổi sang ON DELETE SET NULL để xóa việc không vướng sự kiện lịch.
- Xóa việc là xóa luôn lịch sử cập nhật và tệp đính kèm; nếu việc đã có cập nhật của người khác thì hộp xác nhận cảnh báo rõ số lượng.

## v70 – Màn việc gọn lại, thêm danh sách việc theo hạn
- **Việc (của tôi)**: chỉ hiện việc quá hạn, việc tới hạn trong **3 ngày** và việc chưa có hạn. Dưới cùng ghi rõ còn bao nhiêu việc hạn xa hơn.
- **Giao**: chỉ hiện việc trong **1 tháng** tới (và việc chưa có hạn).
- Nút "📋 Danh sách việc theo hạn (cả quý, cả năm)" ở cả hai màn: liệt kê đủ 12 tháng của năm chọn, mỗi việc một dòng gồm ngày hạn, tiêu đề, người, trạng thái. Tháng không có việc ghi "chưa có việc nào" để soát xem có bỏ sót việc định kỳ trong quý/năm không. Việc chưa có hạn tách thành khối riêng ở đầu. Có nút chọn năm và tùy chọn hiện cả việc đã đóng.
- Sửa ô tích (checkbox) bị kéo giãn hết chiều ngang trên mọi màn.

## v71 – Danh sách việc cả năm hiện ngay tại màn hình (thay cách làm v70)
- Bỏ màn riêng phải bấm mới xem. Màn **Việc** và màn **Giao** chia hai cột: trái là các thẻ việc gần hạn (3 ngày / 1 tháng), phải là **bảng việc cả năm** (điện thoại thì bảng nằm dưới).
- Bảng gồm 4 cột: STT, Nội dung, Đến hạn, Tình trạng. Chỉ liệt kê việc có thật, không liệt kê tháng trống. Việc không có hạn ghi "chưa có" ở cột Đến hạn; việc quá hạn in đỏ. Bảng tính cả việc đã đóng để đếm đủ số việc trong năm; có ô chọn năm.
- Mục đích: nhân viên tự giao thêm việc thì bảng tự dài ra, nhìn một chỗ là biết cả năm đã làm bao nhiêu việc, có sót việc định kỳ nào không.

## v72 – Giao diện máy tính riêng (từ 1000px), điện thoại giữ nguyên
- Nguyên tắc: máy tính dùng hết bề ngang, việc chính bên trái, ô thao tác/tra cứu bên phải; điện thoại là giao diện riêng, không dùng chung bố cục.
- Việc / Giao: thẻ việc xếp lưới bên trái, bảng việc cả năm ghim bên phải.
- Chi tiết việc: thông tin + nút AI + cập nhật bên trái, dòng thời gian bên phải.
- Nhập phiếu chi: danh sách khoản chi bên trái (2 cột khi màn rộng, 12 tháng hiện đủ một hàng), khung thả hồ sơ + số tiền + nút Cộng ghim bên phải (không còn thanh đè ở đáy).
- Kế hoạch chi phí: 2–3 cột. Giao việc: biểu mẫu 2 cột. Tin, Tôi, Trực: thẻ xếp lưới.
- Kỹ thuật: lớp CSS `@media (min-width:1000px)` ở cuối style.css và trong kh.js; khung bọc `.luoi`, `.hai`, `.nh-wrap`, `.fgiao`, `.khl`.

## v73 – Quy trình theo bước cho từng loại việc (đợt 1, thử với báo cáo ATBX)
Cách nghĩ lấy từ ERP: mỗi LOẠI VIỆC là một quy trình có các bước cố định, việc chạy từ bước đầu đến bước cuối rồi mới đóng. Thay cho 4 trạng thái dùng chung cho mọi loại việc.
- `loai_viec.buoc` (jsonb): mẫu các bước `[{ten,goi_y,nut}]`, nút = `ai` (mở trợ lý AI) hoặc `doi_chieu` hoặc để trống. Sửa trong Tôi → Danh mục loại việc, mỗi dòng một bước: `Tên bước | gợi ý | nút`.
- `viec.cac_buoc` (jsonb): bản sao các bước của việc đó, mỗi bước thêm `xong, luc, boi, ghi, bo_qua`. Việc không có bước thì chạy y như cũ.
- `cap_nhat_hien_trang.buoc` (int): dòng thời gian biết thuộc bước nào.
- Màn chi tiết việc: thanh bước ở trên (xong = xanh, đang làm = viền đậm), khối "Bước n/N" nêu việc cần làm + nút AI của bước + ô ghi kết quả + đính kèm hồ sơ + nút "✔ Xong bước này". Bỏ qua bước phải ghi lý do. Xong bước cuối thì tự báo hoàn thành, người giao xác nhận đóng việc như cũ. Việc có bước thì bỏ ô chọn trạng thái và nút AI to kiểu cũ.
- Giao việc: ô "Loại việc" nay lấy từ danh mục 16 loại (thay bộ 6 loại cũ), chọn xong hiện trước các bước sẽ chạy; giao xong việc tự có bước và thư mục căn cứ.
- Việc cũ chưa có bước: trong chi tiết việc có khối "Chạy việc này theo quy trình?" để áp quy trình của một loại việc vào.
- Đã khai báo 6 bước cho loại "Báo cáo an toàn bức xạ hằng năm": Lấy mẫu kỳ trước → Thu thập hồ sơ căn cứ → Soạn báo cáo → Rà soát, đối chiếu → Trình ký → Nộp và lưu hồ sơ.

### v73b – Khai bước cho 13/16 loại việc (chỉ là dữ liệu, không đổi mã)
- Dùng chung bộ 6 bước kiểu báo cáo định kỳ: ATBX, ATSH, môi trường, ATVSLĐ, PCCC, KSK, tiêu chí chất lượng, báo cáo tuần/tháng/quý/năm.
- Bộ riêng: Mua sắm (Báo giá → Tờ trình → Quyết định → Hợp đồng → Nghiệm thu → Đề nghị thanh toán, đúng cách đặt tên thư mục trong Drive); Kiểm định thiết bị bức xạ (5 bước); Tuyển dụng (6 bước); Giấy phép (5 bước); Công văn/tờ trình chung (Soạn → Trình ký → Vào sổ văn thư → Phát hành → Lưu hồ sơ).
- CỐ Ý để trống (việc không có quy trình cố định, ép bước chỉ thêm phiền): Chi phí - lương - BHXH, Thi đua khen thưởng, Quy trình - quy chế - cơ cấu tổ chức. Việc vặt không chọn loại cũng chạy không bước như cũ.
- Thêm bước cho loại việc KHÔNG ảnh hưởng việc đang chạy: bước chỉ được chép vào việc lúc giao việc mới, hoặc khi người giao bấm "Áp quy trình".

## v74 – Màn Việc / Giao chỉ hiện việc sắp tới hạn
- Giao: 1 tháng → **7 ngày**, và bỏ việc đã đóng ra khỏi danh sách thẻ.
- Cả hai màn: xếp **hạn gần nhất lên trước** (trước đây màn Giao xếp theo ngày tạo nên nhìn như lộn xộn), việc chưa có hạn xuống cuối.
- Tối đa **6 thẻ** mỗi màn (TOI_DA_THE trong app.js). Phần còn lại đã có trong bảng "Việc trong năm" bên cạnh, nên không mất việc nào.

## v75 – Soạn tờ trình lấy KẾT QUẢ AI MỚI NHẤT, không lấy tệp gốc
Lỗi: ở khung "Hỏi AI về tệp này", người dùng chat nhiều lượt để tính lại số liệu, nhưng bấm "Soạn tờ trình / quyết định từ file này" thì `soan-mau` **không hề đọc hội thoại** — nó chỉ đọc việc + nội dung tệp gốc, nên văn bản ra toàn số cũ.
- App gom các câu trả lời của AI trong khung chat (dài hơn 60 ký tự) rồi truyền sang khung soạn.
- Khung soạn luôn lấy **câu trả lời cuối cùng của AI**, không hiện ô chọn nguồn (đã thử ô chọn ở v75, bỏ ở v76 vì rối — người dùng tự bảo AI đưa bản đầy đủ rồi mới bấm soạn).
- Gửi kèm `ket_qua_ai` ở cả `goi_y` và `soan` (kể cả khi bấm "Chỉnh & soạn lại").
- soan-mau (v9): dựng prompt với "SỐ LIỆU CHỐT — BẮT BUỘC DÙNG" đặt trên, còn tệp gốc hạ xuống "TỆP GỐC (chỉ để hiểu bối cảnh, số liệu ĐÃ CŨ, không đưa vào văn bản)". Giới hạn 25.000 ký tự.

## v77 – Phụ lục ra file Word riêng + nút xác nhận không còn "nhấn mà không có gì xảy ra"
Ba lỗi người dùng báo cùng lúc.

**1. Yêu cầu AI tách phụ lục nhưng file Word tải về vẫn gộp một văn bản**
- `soan-mau` (v10): thêm quy tắc PHỤ LỤC vào prompt — bảng dài quá 10 hàng hoặc người soạn yêu cầu tách thì thân văn bản chỉ ghi "(chi tiết theo Phụ lục đính kèm)", phần phụ lục đặt ở cuối, mở đầu bằng một dòng chỉ có chữ "PHỤ LỤC".
- Máy chủ cắt từ chữ "PHỤ LỤC" trở đi, dựng **một file Word riêng** (`phuLucDocx`): không quốc hiệu, không chữ ký; bảng từ 6 cột trở lên thì **tự xoay trang ngang** (A4 landscape).
- Phụ lục được ghi thành **văn bản thứ 2** của việc (bảng `van_ban_viec`), nên hiện ngay trong khung soạn và trong thẻ "Văn bản đã soạn": xem, tải, lưu Drive riêng từng file. Nút 💾 Lưu ghi "Lưu (2 văn bản)".

**2. Bấm nút xác nhận mà không thấy gì xảy ra**
Nguyên nhân: hàng chờ offline (IndexedDB) bị **một bản ghi lỗi chặn cả hàng** — vòng gửi cũ `break` ngay khi gặp lỗi, nên mọi cập nhật sau đó (kể cả xác nhận đóng việc) nằm im, chỉ còn dòng chữ "2 cập nhật chờ gửi".
- Gửi từng bản ghi độc lập, lỗi 3 lần thì **đánh dấu hỏng** và nhảy qua, không chặn bản ghi sau.
- Dòng trạng thái góc trên bên phải: "⚠ N cập nhật gửi hỏng" / "N cập nhật chờ gửi" — **bấm được** để xem lý do, gửi lại hoặc bỏ.
- 2.7.1: mục gửi hỏng không còn bị bỏ quên. Tự gửi lại khi mở app, khi có mạng lại (cách lần trước ≥ 5 phút); bấm dòng trạng thái thì gửi lại ngay, chỉ hỏi bỏ khi vẫn lỗi. Gửi lại dùng mã gốc (không ghi trùng) và chỉ đổi trạng thái việc theo chiều tiến (Mới → Đang thực hiện → Chờ xác nhận → Hoàn thành). Người nhận đổi được trạng thái, không sửa được nội dung, hạn (trigger `viec_bao_ve_cot`, kiểm thử A23; trước 2.7.1 trigger so nhầm cột tự tính `tu_giao` nên chặn cả người nhận).
- Quay lại tab (visibilitychange) là tự gửi lại hàng chờ.
- Nút xác nhận chỉ báo "Đã đóng việc" khi hàng chờ đã sạch; chưa gửi được thì bật nút lại và chỉ chỗ xem lý do.

**3. Đóng việc rồi vẫn còn trên màn hình**
Cả ba nút kết thúc việc (xác nhận đóng ở chi tiết, "Kết thúc việc" trong khung soạn, trong thẻ văn bản) giờ **về danh sách** sau khi gửi xong, không vẽ lại chi tiết. Danh sách Việc/Giao vốn đã loại `da_dong`, nên việc đóng rồi biến khỏi màn hình.

## v78 – Tờ trình: hết in đậm cả bài, có phụ lục thật, căn cứ rõ văn bản, biết việc nào có kinh phí
Phát hiện từ tờ trình "ban hành định mức tuyến đường" ngày 18/11/2026 (anh Linh tô vàng chỗ sai).

**1. Cả thân văn bản bị in đậm** — nguyên nhân: proto `thuong` trong `mau/tt_giam_doc.json` mang `pStyle="chuky"` (kiểu chữ ký, vốn in đậm), run của ta không ghi rõ đậm/không nên thừa kế kiểu đó. Sửa: mọi run thường ép `<w:b w:val="0"/><w:bCs w:val="0"/><w:i w:val="0"/>`, run đậm ép `<w:b/><w:bCs/>` (cả trong bảng và trong file phụ lục). Bài học: **ghép đoạn vào mẫu thì phải ghi rõ đậm/nghiêng ở cấp run**, đừng tin kiểu đoạn của mẫu.

**2. Thân văn bản ghi "theo Phụ lục đính kèm" nhưng không có phụ lục, bảng danh mục biến mất** — model `gemini-flash-lite` bỏ hẳn bảng. Sửa 3 lớp:
- Soạn văn bản dùng **model mạnh** `bi_mat.ai_model_manh` (= gemini-flash-latest, đã thêm vào bi_mat), maxOutputTokens 8192 → **16384**.
- Prompt: đã nhắc "Phụ lục đính kèm" thì BẮT BUỘC có phần PHỤ LỤC với bảng đủ cột đủ hàng.
- Máy chủ tự kiểm: nhắc phụ lục mà không có phần PHỤ LỤC thì **soạn lại một lần** kèm yêu cầu bổ sung bảng.

**3. Căn cứ chung chung** ("Căn cứ Điều lệ tổ chức và hoạt động của Bệnh viện đã được phê duyệt;"). Quy tắc mới: căn cứ phải có **số, ngày tháng năm, cơ quan ban hành, trích yếu**; Điều lệ BV ghi nguyên văn "Căn cứ Quyết định số 73/QĐ-HĐTV-CSDT ngày 05 tháng 5 năm 2017 của Hội đồng thành viên Công ty TNHH MTV Cao su Dầu Tiếng về việc ban hành Điều lệ tổ chức và hoạt động của Bệnh viện đa khoa Cao su Dầu Tiếng;". Chưa biết số/ngày thì để [ ].

**4. Việc nào CÓ kinh phí, việc nào KHÔNG** (anh Linh: "bồ phải hiểu cái nào có kinh phí và cái nào ko"):
- CÓ mục "Kinh phí và nguồn kinh phí" + gửi Phòng Tài chính Kế toán: mua sắm, sửa chữa, thuê dịch vụ, chi hỗ trợ, thanh toán, phê duyệt dự toán — hoặc người soạn có nêu số tiền.
- KHÔNG có mục kinh phí, cũng không gửi TCKT: ban hành/phê duyệt định mức, danh mục, quy trình, quy chế, cơ cấu tổ chức, kế hoạch công tác, báo cáo, nhân sự.
- Cấm bịa câu "chi từ nguồn kinh phí hoạt động thường xuyên". Quy tắc ghi cả trong prompt lẫn trong `mau_van_ban.mau_text` của tt_giam_doc.

**Còn tồn:** cả 9 khung mẫu trong `mau/` đều ghi địa danh **"Tp.Hồ Chí Minh"** ở dòng ngày tháng (chép từ file gốc). Bệnh viện ở Dầu Tiếng — chờ anh Linh xác nhận để sửa một lượt.

## v78b – Chữ ký: KT.GIÁM ĐỐC / PHÓ GIÁM ĐỐC (18/11/2026)
- **Địa danh "Tp.Hồ Chí Minh" là ĐÚNG**, không sửa: Dầu Tiếng nay thuộc TP. Hồ Chí Minh. Tên cơ quan vẫn là "BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG".
- Bệnh viện hiện **chưa có Giám đốc**, Phó Giám đốc ký thay. Sửa khối chữ ký của 7 khung mẫu (`mau/`): dòng "GIÁM ĐỐC" → **"KT.GIÁM ĐỐC"**, thêm dòng dưới **"PHÓ GIÁM ĐỐC"** (tt_muon_xe và tt_tong_giam_doc vốn đã đúng).
- Dòng thẩm quyền trong Quyết định ("GIÁM ĐỐC BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG" nằm trên phần Căn cứ) **giữ nguyên** — quyết định vẫn ban hành nhân danh chức danh Giám đốc, chỉ phần ký là ký thay.
- Ba mẫu có bảng chữ ký 3 cột (tt_giam_doc, tt_ho_tro_ksk, tt_phe_duyet_du_toan): cột 1 quá hẹp làm "PHÓ GIÁM ĐỐC" bị xuống dòng → nới cột thành 2450/3402/3788 twip và thu lề phải 2cm → 1,5cm (vẫn đúng NĐ30). Đã dựng thử và xem bản in của cả 3 mẫu bảng + mẫu ký bằng tab.
- Khối chữ ký 3 cột xuống dòng cho gọn: "KT.GIÁM ĐỐC / PHÓ GIÁM ĐỐC", "P. TÀI CHÍNH / KẾ TOÁN", "P. TỔ CHỨC / HÀNH CHÍNH" — mỗi ô 2 dòng. Nhờ vậy lề phải trả lại 2cm và bảng về bề ngang cũ 9356 twip (cột 2450/3402/3504).
- Cách kiểm nhanh khi sửa mẫu: dựng thử file từ mẫu → `soffice --headless --convert-to pdf` → `pdftoppm` → xem ảnh. Xem XML không phát hiện được lỗi đậm/xuống dòng vì chúng thừa kế từ kiểu đoạn.

## v78c – LỖI GỐC của "nút xác nhận không có gì xảy ra" (18/11/2026)
Sau khi v77 cho hiện lý do lỗi, app báo rõ: `new row violates row-level security policy for table "cap_nhat_hien_trang"`.
- **Nguyên nhân thật**: policy `ct_them` (INSERT) chỉ cho **người NHẬN** việc ghi cập nhật. Mọi thao tác của **người GIAO** — "Xác nhận đóng việc", "Trả lại để làm lại", "Kết thúc việc (hồ sơ đã hoàn chỉnh)" — đều ghi một dòng `cap_nhat_hien_trang` nên bị máy chủ chặn. App thì nuốt lỗi (chỉ `console.warn`) nên nhìn như bấm không ăn. Đây là lý do 3 việc nằm mãi ở "Chờ xác nhận".
- **Sửa**: `ct_them` cho phép `nguoi_id` là người nhận **hoặc** người giao của việc đó. Không nới cho ai khác.
- Thêm bài kiểm thử DB `kiem_thu_them()` (E1) và cho `kiem_thu_va_bao()` chạy luôn bộ này, để lần sau siết RLS mà quên người giao thì 03:30 đêm có cảnh báo.
- Nhân tiện vá 2 bài đang đỏ của `kiem_thu()`: thu hồi quyền ghi của `anon` ở 4 bảng mới (file_chat, loai_cong_viec, mau_van_ban, van_ban_viec) và thêm 5 index cho khóa ngoại. Hiện **23/23 + 1 bài đều đạt**.
- BÀI HỌC: thêm bảng/tính năng mới phải rà lại cả hai phía — ai ĐƯỢC GHI (policy INSERT) chứ không chỉ ai được xem; và app không bao giờ được nuốt lỗi gửi dữ liệu.

## v78d – Model mạnh quá tải thì tự tụt xuống model nhẹ (18/11/2026)
- Sau khi chuyển soạn văn bản sang model mạnh (v78), Gemini báo "đang quá tải" (503) và chặn luôn việc soạn.
- `soan-mau` v12: thử lần lượt `ai_model_manh` → `ai_model`. Model nào quá tải/hết hạn mức thì tự chuyển, chỉ báo lỗi khi cả hai đều không được. Người dùng không còn phải ngồi chờ bấm lại.
- Lưu ý: bản nhẹ dễ cắt bớt bảng dài; nếu rơi xuống bản nhẹ mà thiếu phụ lục thì cơ chế "soạn lại một lần" của v78 vẫn chạy.

## v79 – Gemini báo RECITATION + gợi ý AI đè lên lựa chọn của người dùng (18/11/2026)
**1. "Gemini không trả lời được (RECITATION)"** — Gemini chặn câu trả lời khi bản thảo bám quá sát nguyên văn tài liệu đưa vào (ở đây là kết quả chat + toàn văn tệp Excel). Không phải quá tải, bấm lại bao nhiêu lần cũng vậy.
- `soan-mau` v13 thử tối đa 4 lượt: (model mạnh, nhiệt 0.3, có TỆP GỐC) → (model mạnh, nhiệt 0.9, **bỏ TỆP GỐC**, nhắc "tự diễn đạt, không chép nguyên văn") → hai lượt tương tự với model nhẹ. Lượt nào ra kết quả thì dùng.
- Vì vậy prompt được tách thành hàm `dungNguoi(kemTep)` để lượt sau dựng lại không kèm tệp gốc.

**2. Bấm "Tờ trình" mà nhảy xuống "Quyết định"** — gợi ý loại văn bản của AI về sau mới tới và **ghi đè lựa chọn người dùng vừa bấm**.
- App: đánh dấu khi người dùng tự chọn; gợi ý AI tới sau chỉ điền khi người dùng **chưa** chọn. Nhãn đổi thành "(bạn đã chọn)".
- Thêm kiểm thử: gợi ý AI trả về chậm 600ms, người dùng bấm trước → lựa chọn của người dùng phải giữ nguyên.

## v80 – Lỗi 546: Edge Function chạy quá lâu bị cắt (18/11/2026)
Màn hình báo cụt lủn "Edge Function returned a non-2xx status code". Nhật ký Supabase: **POST soan-mau → 546** (máy chủ cắt vì chạy quá thời gian cho phép).
- Nguyên nhân: v79 cho thử tới 4 lượt, mà mỗi lượt khi Gemini báo quá tải lại còn tự thử lại trong ~90 giây → cộng dồn vượt giới hạn.
- `soan-mau` v14: đặt **hạn chót chung 115 giây** cho cả lần soạn. Hết giờ thì dừng, trả lỗi tiếng Việt rõ ràng thay vì để máy chủ cắt ngang. `goiGemini` nhận hạn chót, tự rút ngắn thời gian chờ và bỏ qua việc thử lại khi không còn đủ giờ. Gợi ý loại văn bản cũng có hạn 60 giây.
- App: khi máy chủ trả lỗi không kèm nội dung, hiện câu dễ hiểu theo mã lỗi (546/504 = soạn lâu quá bị cắt, 502/503 = máy chủ AI bận) thay vì câu tiếng Anh của thư viện.
- BÀI HỌC: mọi vòng thử lại gọi API bên ngoài trong Edge Function phải có hạn chót chung, không chỉ giới hạn từng lần.

## v81 – ĐỔI CÁCH LÀM: máy chủ tự dựng phụ lục, không bắt AI chép lại bảng (18/11/2026)
Sau v79–v80 vẫn tắc: Gemini lần thì RECITATION, lần thì quá tải. Gốc rễ là **bắt AI chép lại nguyên cái bảng dài** — vừa tốn token, vừa chậm, vừa bị chặn.

**Cách mới:**
1. Máy chủ **tự tách bảng** đã chốt trong hội thoại AI (`bangTuKQ`): lấy khối dòng có dấu `|` dài nhất, bỏ dòng kẻ markdown, bỏ `**`.
2. Gửi cho Gemini **bản mô tả ngắn** thay cho cả bảng: "BẢNG DANH MỤC đã chốt: N dòng, các cột: … — hệ thống tự đưa vào Phụ lục, KHÔNG chép bảng vào thân văn bản". Khi đã có bảng thì **không gửi kèm tệp gốc** nữa.
3. Gemini chỉ viết phần chữ (ngắn, nhanh, maxOutputTokens 6144) và trả thêm `ten_phu_luc`.
4. Máy chủ **dựng phụ lục thẳng từ bảng đã tách**: đủ dòng, đúng số, không phụ thuộc AI. Thân văn bản bị lọc sạch dòng bảng nếu AI lỡ chép.

Lợi: prompt giảm từ ~55.000 xuống ~5.000 ký tự → hết RECITATION, ít gặp quá tải, nhanh hơn nhiều, và **phụ lục chắc chắn đủ dòng**.
Không tách được bảng (chat không có bảng) thì chạy y luồng cũ.
Kiểm thử mới `tests/bang_phu_luc.test.js` (6 bài) lấy thẳng hàm `bangTuKQ` trong mã nguồn Edge Function ra chạy.

## v82 – AI bị chặn thì HỆ THỐNG TỰ DỰNG văn bản theo mẫu (18/11/2026)
Dù prompt đã rút còn ~5.000 ký tự (v81), Gemini vẫn trả RECITATION. Kết luận: lỗi **không phải do bảng dài** mà do **văn phong hành chính chuẩn** (quốc hiệu, "Căn cứ Quyết định số …", "Điều 1/2/3", câu kết) trùng với hàng triệu văn bản công khai → bộ lọc chống chép của Google chặn. Không prompt nào tránh được chắc chắn.

**Giải pháp: AI thành tùy chọn, không còn là điều kiện bắt buộc.**
- Thêm hàm `soanTheoMau()` trong soan-mau: dựng thân văn bản bằng mã, theo đúng cấu trúc mẫu BV, nội dung riêng lấy từ **Ý chính người dùng đã gõ** (tờ trình: Kính gửi → căn cứ Điều lệ QĐ 73 → "kính trình … phê duyệt nội dung sau" → các gạch đầu dòng từ Ý chính → dẫn chiếu phụ lục → "Trân trọng kính trình./."; quyết định: căn cứ → QUYẾT ĐỊNH → Điều 1/2/3).
- Thứ tự chạy: 4 lượt gọi Gemini (JSON) → 1 lượt **văn bản thuần** nhiệt độ 1,0 (đôi khi thoát được bộ lọc) → **dựng theo mẫu**. Luôn ra được văn bản.
- Khi phải dựng theo mẫu, trả `canh_bao`, app hiện "⚠ AI đang bị chặn … đọc kỹ lại câu chữ, căn cứ, số liệu trước khi trình".
- Kiểm thử: 7 bài mới cho `soanTheoMau` (đúng cấu trúc tờ trình/quyết định, căn cứ ghi rõ số ngày, không tự thêm kinh phí, quyết định không có Kính gửi).
- BÀI HỌC: với văn bản hành chính theo khuôn mẫu, phần khung nên do MÃ dựng, chỉ để AI lo phần nội dung riêng. Đừng để cả quy trình phụ thuộc một dịch vụ AI có thể từ chối bất cứ lúc nào.

## v83 – Chat có NHIỀU phụ lục thì ra ĐỦ từng file (18/11/2026)
Thực tế: hội thoại chốt tới 2 phụ lục (PHỤ LỤC 1 – tuyến thường xuyên, PHỤ LỤC 2 – tuyến công tác xa/đột xuất) nhưng app chỉ ra 1 file, vì hàm cắt bảng v81 chỉ lấy **khối bảng dài nhất**.
- Đổi `bangTuKQ` → `phuLucTuKQ`: quét hết mọi khối bảng trong hội thoại, mỗi khối kèm **tối đa 3 dòng tiêu đề ngay phía trên** ("PHỤ LỤC 2", "DANH MỤC …", "(Đính kèm Tờ trình số …)"). Dòng kẻ markdown `| --- |` không còn làm đứt bảng.
- Mỗi phụ lục thành **một file Word riêng**: "Phu luc 1 - …", "Phu luc 2 - …"; thiếu dòng "(Đính kèm …)" thì máy chủ tự thêm. Chỉ có 1 phụ lục thì giữ tên "Phu luc - …" như cũ.
- Trả về `phu_lucs` (danh sách); app đưa tất cả vào danh sách văn bản để xem/tải/lưu Drive từng file. `phu_luc` vẫn còn cho tương thích.
- Mô tả gửi Gemini nêu rõ "ĐÃ CHỐT n PHỤ LỤC: … – hệ thống tự dựng file riêng, đừng chép bảng".
- Kiểm thử: 5 bài mới (tách đủ 2 phụ lục, đúng tiêu đề từng cái, giữ dòng Đính kèm, đúng cột/số liệu) + sửa bài app thành 3 văn bản.

## v84 – Lưu Drive báo lỗi tiếng Hàn: Apps Script đang chạy mã CŨ (18/11/2026)
Ba file Word đã ra đủ (tờ trình + 2 phụ lục), nhưng bấm 💾 Lưu thì báo *"Chưa đưa được vào Drive: Exception: 입력한 ID에 해당하는 항목이 없습니다…"* (tiếng Hàn = "không có mục nào ứng với ID đã nhập" — do ngôn ngữ của tài khoản Google chạy script).
- Nguyên nhân: `loai_cong_viec.drive_folder_id` của cả 6 loại đều TRỐNG nên script dùng thư mục gốc theo ID cố định `VB_GOC`; tài khoản chạy script không mở được ID đó. Bản VanBan.gs trong repo đã có hàm `vbGoc()` tự tạo thư mục thay thế từ v60, nhưng **bản đang triển khai trên Apps Script vẫn là mã cũ** (chưa dán lại / chưa Triển khai phiên bản mới).
- `apps-script/VanBan.gs`: bọc toàn bộ `luuVanBan` trong try/catch, trả lỗi **bằng tiếng Việt** kèm gợi ý "đã dán bản mới và Triển khai phiên bản MỚI chưa?"; kiểm tra thật sự mở được `folder_id` (gọi `getName()`).
- App: hàm `dichLoi()` đổi các lỗi Drive khó hiểu (tiếng Hàn/tiếng Anh) thành câu hướng dẫn tiếng Việt.
- Thêm `apps-script/DAN_VAO_APPS_SCRIPT.md`: hướng dẫn 5 bước dán VanBan.gs + DoiChieu.gs và **Triển khai > Phiên bản MỚI** (bỏ bước này là vẫn chạy mã cũ).
- Ghi nhớ: lỗi Apps Script trả ra tiếng nước ngoài là theo ngôn ngữ tài khoản Google, không phải lỗi của app.

## v86 – Trích yếu lấy từ Ý chính, không lấy lời nhắc việc (19/11/2026)
- Cầu nối Drive đã thông sau khi dán lại Apps Script: 3 file (tờ trình + 2 phụ lục) đều có link Drive lúc 10:12 ngày 19/11.
- Lỗi còn lại: tên file và dòng "V/v" lấy nguyên **tên việc lúc giao** ("ghi lại tất cả các vị trí thường xuyên chuyển viện và ctac") — đó là lời nhắc việc, không phải trích yếu văn bản.
- Thêm hàm `trichYeu(yc, tieuDe)`: lấy mệnh đề từ động từ (phê duyệt / ban hành / chấp thuận / thành lập / hỗ trợ / đề nghị / thanh toán / mua sắm / sửa chữa…) trong **dòng đầu của Ý chính**, bỏ "Trình Ban Giám đốc…", bỏ tên bệnh viện, cắt phần phụ ("kèm theo…", "cho các…", "để…", "từ ngày…"), tối đa 110 ký tự. Không có Ý chính thì mới dùng tên việc (bỏ chữ "Về việc").
- Dùng ở 2 chỗ: bản dựng theo mẫu (`soanTheoMau`) và bản do AI soạn (khi AI trả trích yếu trùng tên việc). Prompt cũng nhắc rõ ve_viec là trích yếu.
- Kết quả: "V/v phê duyệt danh mục 33 vị trí thường xuyên chuyển viện và công tác", tên file "Tờ trình - phê duyệt danh mục 33 vị trí…".
- Kiểm thử: 3 bài mới trong `tests/bang_phu_luc.test.js` (21 bài).

## v88 – Lại lỗi 546: hạ hạn chót xuống 70 giây, ưu tiên model nhẹ (19/11/2026)
Sáng chạy được, chiều lại "Edge Function returned a non-2xx status code". Nhật ký: **POST soan-mau → 546** sau ~104 giây.
- Nguyên nhân: hạn chót 115 giây (v80) vẫn **cao hơn mức Supabase chịu**, và nó được tính từ lúc vào đoạn soạn chứ không phải từ đầu hàm — cộng thêm thời gian đọc tệp/khung mẫu là vượt.
- Sửa: mốc `T0` đặt ngay đầu hàm; **hạn chót = T0 + 70 giây** cho cả lần soạn (gợi ý loại văn bản: T0 + 50 giây). Hết giờ thì dựng theo mẫu và trả về, không để máy chủ cắt ngang.
- Mỗi lần gọi Gemini chờ tối đa 35 giây (trước 50).
- Khi máy chủ đã tự dựng phụ lục thì AI chỉ viết phần chữ ngắn → **dùng model nhẹ trước, model mạnh sau** (nhanh hơn hẳn, không còn lý do cần model mạnh vì bảng không đi qua AI nữa).
- BÀI HỌC: hạn chót của Edge Function phải tính từ đầu request và đặt dưới ngưỡng cắt của nền tảng (~100 giây) một khoảng an toàn.

## v90 – Màn Giao ẩn việc nhân viên tự giao (20/11/2026)
- Anh Linh: "nhân viên tự giao thì tui quản lý không cần phải thấy đống việc đó". Trước đây màn **Giao** lấy mọi việc trong phạm vi quyền, nên 18/22 việc trong DB là việc tự giao (`viec.tu_giao=true`, nguoi_giao = nguoi_nhan) đều hiện ra, lấn hết việc do anh giao.
- Nay cả thẻ việc 7 ngày lẫn bảng "Việc trong năm" của màn Giao **bỏ việc tự giao của người khác** (giữ việc tự giao của chính mình vì nó đã nằm ở màn Việc). Dưới danh sách có dòng "Đã ẩn N việc nhân viên tự giao cho mình · Hiện ra" để bật xem khi cần giám sát; bật/tắt bằng biến `hienTuGiao` trong app.js (`locTuGiao`, `nutTuGiao`).
- Màn **Việc** (của tôi) không đổi. Việc tự giao vẫn được nhắc hạn, vẫn vào thống kê của người làm; chỉ là không bày ra trước mắt người quản lý.

## v91 – Menu "Tra cứu" từ điển dữ liệu y tế (24/11/2026)
- Nguồn: phiên làm việc "Web bệnh viện từ dữ liệu Medsen" — phụ lục **QĐ 3600/QĐ-BYT ngày 20/11/2026**, 2.027 trường dữ liệu, 8 lĩnh vực (Bảo trợ xã hội, Phòng bệnh, Bà mẹ – Trẻ em, Tổ chức cán bộ, Thiết bị y tế, An toàn thực phẩm, Khám chữa bệnh, Dược – mỹ phẩm). Trước đây là web rời chạy offline; nay đưa thẳng vào app thành **một menu riêng** trên thanh điều hướng (nút 🔎 Tra cứu, giữa Trực và Tin).
- Bảng mới: `tu_dien_linh_vuc` (8 dòng, có đơn vị chủ trì + căn cứ), `tu_dien_dl` (từng trường: lĩnh vực, CSDL, nhóm, mã chuẩn, mã CDE, tên, định nghĩa, ngữ cảnh, tên kỹ thuật, kiểu, độ dài, định dạng, căn cứ, ghi chú, trang PDF, cột `kd` = chữ thường bỏ dấu để tìm không dấu), `tu_dien_chon` (trường bệnh viện đang dùng, kèm cột tương ứng trong HIS — mỗi người một bộ). Ai đăng nhập cũng xem được; chỉ sửa được bộ chọn của chính mình.
- `tc.js` 3 tầng: **Lĩnh vực** (thẻ kèm số trường) → **Tìm trường** (từ khóa không dấu + lọc lĩnh vực + chỉ trường có mã CDE, tối đa 80 kết quả, lọc ngay trên máy chủ chứ không tải cả bảng về điện thoại) → **Bộ của BV** (danh sách đã gắn ★, ghi cột HIS, xuất CSV mở bằng Excel). Bấm một dòng mở khung chi tiết đầy đủ, có ghi số trang phụ lục để đối chiếu bản gốc.
- Kiểm thử `tests/tra_cuu.test.js` (17 mục, playwright).
- **Lưu ý dữ liệu:** trích tự động từ PDF nên phải đối chiếu bản gốc khi dùng chính thức; một số dòng ở ranh giới lĩnh vực có thể xếp nhầm (xếp theo tiền tố mã BYT-KCB/DUOC/ATTP…).
- Bài học hạ tầng: máy ảo của mỗi phiên làm việc là tạm, hết phiên là mất. Dữ liệu đã trích phải nạp vào Supabase hoặc đưa vào repo ngay, đừng để trong thư mục làm việc.

### v92 – Nạp dữ liệu từ điển, chỉ giữ 4 lĩnh vực (24/11/2026)
- Trích lại từ PDF gốc bằng pdfplumber (`/home/claude/work/extract.py`, bản chép trong repo không có — nếu cần trích lại thì viết lại theo mô tả này): đọc bảng 11 cột từ trang 8, nối các dòng bị cắt ngang trang (198 dòng), nhận dòng tiêu đề CSDL (bắt đầu bằng CSDL / Cơ sở dữ liệu / Hệ thống / Danh mục) và dòng tiêu đề nhóm, đặt lại CSDL–nhóm mỗi khi sang lĩnh vực mới, xếp lĩnh vực theo tiền tố mã (BYT-KCB, BYT-BMTE…), bỏ mọi khoảng trắng trong mã/tên trường/kiểu/độ dài. Kết quả **2.027 trường** — đúng bằng con số lần trích trước, nên tin được.
- Anh Linh chốt **chỉ dùng 4 lĩnh vực**: Bà mẹ – Trẻ em (167), Tổ chức cán bộ (36), Thiết bị y tế (106), Khám chữa bệnh (623) = **932 trường**. Bỏ Bảo trợ xã hội, Phòng bệnh, An toàn thực phẩm, Dược mỹ phẩm (vẫn còn dòng trong `tu_dien_linh_vuc` nhưng không có dữ liệu, và app **ẩn lĩnh vực chưa nạp** — sau cần thì nạp thêm là tự hiện).
- Dữ liệu để trong repo `data/tu_dien/01..05.json` (mỗi tệp ≤200 dòng). **Cách nạp vào Supabase mà không phải dán cả megabyte SQL**: đẩy JSON lên GitHub rồi trong SQL gọi `net.http_get('https://raw.githubusercontent.com/duylinhbl/bv-hanh-chinh/<commit>/data/tu_dien/0N.json')`, chờ vài giây, rồi `insert ... select x.* from net._http_response r, lateral jsonb_to_recordset(r.content::jsonb) as x(...)`. Nhớ gọi theo **mã commit** chứ không theo nhánh main, vì raw.githubusercontent nhớ bản cũ vài phút.
- Lưu ý khi thao tác DB qua công cụ: câu lệnh **DELETE bị hỏi xác nhận**, nếu không có người trả lời thì cả câu lệnh ghép chung sẽ hết giờ và không chạy gì. Tách lệnh xóa ra riêng, đừng ghép với lệnh nạp dữ liệu.

### v93 – TẮT menu Tra cứu (24/11/2026)
- Anh Linh rà lại: từ điển dữ liệu QĐ 3600/QĐ-BYT là tài liệu mảng **y tế – CNTT** (chuẩn trường dữ liệu để liên thông HIS/LIS/EMR), không phải thứ bác sĩ, điều dưỡng tra hằng ngày. Anh sẽ làm một phần tra cứu RIÊNG cho bác sĩ và điều dưỡng (nội dung chuyên môn lâm sàng).
- Tắt bằng hằng số `TRA_CUU=false` ở đầu app.js: nút trên thanh điều hướng không hiện, ai đang đứng ở tab đó thì tự về màn Việc. **Không xóa gì**: tc.js, 3 bảng `tu_dien_*`, 932 trường dữ liệu và `data/tu_dien/*.json` vẫn còn nguyên; đổi thành `true` là hiện lại ngay.
- Bài học: hỏi rõ "ai sẽ dùng cái này" trước khi đưa một mảng dữ liệu vào app dùng chung — đúng dữ liệu nhưng sai người dùng thì vẫn là rác trên màn hình.

## v94 – Vá sao lưu, dọn rác, màn Sức khỏe hệ thống (25/11/2026)
Làm theo kết quả rà soát ngày 25/11 (xem `docs/so-do-he-thong.html`).

**1. Sao lưu không còn sót bảng.** Hàm `ds_bang_sao_luu()` liệt kê bảng thẳng từ `pg_class` (trừ `bi_mat` và `sao_luu_log`), edge `sao-luu` v6 gọi hàm này thay cho danh sách viết cứng — thêm bảng mới là tự có trong sao lưu, không phải nhớ sửa. Danh sách cũ giữ lại làm dự phòng nếu RPC lỗi. Kết quả chạy thật: **37/37 bảng, 4.349 dòng**.

**2. Sao lưu kèm nội dung tệp.** Trước chỉ lưu đường dẫn. Nay nhúng base64 toàn bộ bucket `anh` vào bản sao lưu (bỏ qua tệp > 3 MB, trần 40 MB/bản, phần bỏ qua ghi rõ trong `tep_bo_qua`). Chạy thật: **47 tệp, 3,2 MB**.

**3. Dọn tệp mồ côi.** `sao-luu` so thư mục trong bucket với danh sách việc; thư mục của việc đã xóa thì xóa luôn (lần đầu dọn được 1 tệp). Ngoài ra app xóa tệp ngay khi xóa việc (`xoaTepCuaViec` trong app.js) — hai lớp, lớp trong app là chính, lượt quét đêm nhặt nốt.

**4. Hạn lưu nhật ký.** Hàm `don_nhat_ky()`, cron `don-nhat-ky` 03:40 mỗi đêm: `nhat_ky` giữ 12 tháng; `push_log`, `kh_bo_log`, `loi_app` giữ 90 ngày; `nhac_da_gui` 120 ngày. (`kiem_thu_log` vốn đã tự xóa sau 60 ngày trong `kiem_thu_va_bao`.)

**5. Bảng `sao_luu_log` + 3 bài kiểm thử đêm.** Mỗi lần sao lưu ghi một dòng (số bảng, số dòng, số tệp, dung lượng, lỗi). `kiem_thu_sl()` thêm vào bộ kiểm thử 03:30: **S1** sao lưu có chạy trong 36 giờ qua, **S2** phủ hết bảng, **S3** kèm đủ tệp. Sót là đêm đó có push cảnh báo cho quản trị. Đây là chốt chặn để lỗi "quên thêm bảng vào sao lưu" không lặp lại.

**6. Bản sao ngoài Supabase.** Edge `sao-luu-drive` lấy bản mới nhất trong bucket đẩy sang Drive qua Apps Script (`apps-script/SaoLuu.gs`, route `sl_luu`, thư mục "Sao lưu app BV Hành chính", giữ 12 bản, chia sẻ cho duylinhbl@gmail.com). Cron `sao-luu-drive` 03:20 sáng thứ Hai (sau bản đêm 03:00). **Chỉ chạy được sau khi anh Linh dán SaoLuu.gs và Triển khai phiên bản MỚI.**

**7. Màn "Sức khỏe hệ thống"** trong tab Tôi, chỉ quản trị: sao lưu gần nhất, kết quả kiểm thử đêm (và tên bài đỏ), báo cáo tuần gửi VP Công ty gần nhất. Mở quyền xem `bc_tuan_log` cho quản trị (`bct_xem`); `sao_luu_log` có `sl_xem`.

**Còn lại của đợt rà soát:** vận động 94 người bật thông báo (đã có deck hướng dẫn để anh Linh đứng nói), và chuyển quyền sở hữu Drive văn bản khỏi tài khoản Gmail cá nhân tchcbvdkcsdt.

## v96 – Thông báo lịch: hết cắt ngang chữ, nội dung tách mục (25/11/2026)
Anh Linh gửi ảnh một thông báo thật: tiêu đề nhồi cả nội dung rồi đứt giữa chữ ("…Theo Thô"), xuống dưới lặp lại y hệt, 14 tên thành phần dồn một dòng, nút xác nhận chiếm hết bề ngang.

**Gốc lỗi:** hàm `luu_lich_cong_tac` ghép tiêu đề bằng `left(tt||ngày||giờ||nội_dung, 140)` — cắt cứng theo ký tự nên đứt ngang từ; còn `noi_dung` của thông báo đã chứa đủ ngày giờ + nội dung + địa điểm + thành phần nên nhìn như lặp hai lần.

**Sửa phía app (đã xong, v96):**
- `tieuGon(tieu_de, noi_dung)`: dựng lại tiêu đề dạng `Thay đổi lịch 23/11: <nội dung cắt theo TỪ, 64 ký tự>…`. Tiêu đề cũ bị cụt thì lấy bản đầy đủ ở dòng 2 của thân thông báo — nên **10 thông báo cũ cũng hiển thị đẹp lại mà không phải sửa dữ liệu**. Dùng ở cả danh sách lẫn chi tiết.
- `veNoiDungTB(noi_dung)`: tách thân thông báo thành các mục có nhãn (Thời gian / Địa điểm / Thành phần / Chủ trì / Ghi chú…, biến `NHAN_TB`). Dòng đầu dạng ngày tháng tự thành "Thời gian". Thành phần đổi thành **thẻ tên**, hiện 6 người đầu, còn lại thu sau nút "+N người".
- CSS mới trong style.css: `.tb-than`, `.dl`, `.chip`, `.xacnhan`. Nút "Đã đọc, đã hiểu" không còn kéo hết bề ngang trên máy tính (điện thoại vẫn full cho dễ bấm).

**Chưa xong — cần anh Linh bấm xác nhận:** sửa `luu_lich_cong_tac` để tiêu đề sinh ra đã gọn sẵn (cắt theo từ, bỏ giờ khỏi tiêu đề). Lệnh đã soạn; công cụ Supabase hỏi xác nhận vì hàm có `delete`/`insert`, chưa ai bấm. App đã che được lỗi này nên không gấp, nhưng nên làm cho sạch gốc.

## v96b – Gộp thông báo khi sửa lịch liên tiếp (25/11/2026)
Anh Linh thấy 3 thông báo gần như giống hệt nhau cho cùng một cuộc họp 23/11. Tra `thong_bao` thì rõ: chị Thảo lưu lịch đó **3 lần trong 93 giây** (11:15:55 tạo với nội dung "Căn cứ Thông báo số 588…", 11:16:51 sửa thành "Họp kiểm điểm…", 11:17:28 sửa tiếp) — mỗi lần lưu có thay đổi là `luu_lich_cong_tac` bắn một thông báo mới. Cặp lịch 26/11 cũng vậy, lưu 2 lần cách nhau 14 giây.

**Không phải lỗi trùng lặp mà là thiếu khoảng lặng.** Người nhập lịch hay lưu xong mới soi lại chính tả, thêm tên, sửa giờ; sửa 3 lần là cả viện bị nhắn 3 lần.

**Sửa:** thêm cột `thong_bao.lich_id` (+ index `tb_lich`). Trong `luu_lich_cong_tac`, trước khi phát thông báo thì tìm thông báo của chính lịch đó phát chưa quá **10 phút**:
- Có → **cập nhật** thông báo đó (tiêu đề, nội dung, `tao_luc`), bỏ người không còn trong thành phần, và đặt lại `da_doc_luc` của ai đã đọc bản cũ để họ xác nhận bản chốt.
- Không có → tạo mới như cũ.

Chuông không reo lại vì trigger `push_thong_bao` chỉ chạy trên INSERT của `thong_bao_nguoi_nhan` — chỉ người **mới** được thêm vào thành phần mới sinh dòng mới nên chỉ họ nhận chuông. Đây là lý do cách gộp này an toàn; nếu sau này ai đó đổi trigger thành INSERT+UPDATE thì phải xem lại chỗ này.

Nhân tiện sửa luôn tiêu đề sinh ra: cắt theo TỪ (`regexp_replace(left(…,64),'\s+\S*$','')`) thay vì cắt cứng 140 ký tự, và bỏ giờ khỏi tiêu đề vì thân thông báo đã có. Dạng mới: `Thay đổi lịch 23/11: Họp kiểm điểm, đánh giá, xếp loại chất lượng năm 2026 đối với…`

**SỬA LẠI NGAY SAU ĐÓ (bỏ cửa sổ 10 phút).** Anh Linh bác cách làm theo thời gian: *"thông báo thiếu người, bạn mở ra sửa, thêm người khác vào thì bạn thông báo đến người đó thôi, chứ sao thông báo lại cả nhóm người được? Nội dung thay đổi thì cũng thông báo luôn, không cần phải đẻ thêm 1 thông báo khác."*

Quy tắc đúng — **một lịch = một thông báo, vĩnh viễn**, không giới hạn thời gian. Phân biệt hai loại thay đổi:

| Sửa gì | Thông báo | Ai nhận chuông | Đã đọc |
|---|---|---|---|
| **Thêm/bớt người** (nội dung y nguyên) | vẫn một, tiêu đề và thứ tự trong danh sách **không đổi** | chỉ người **mới được thêm** | người cũ **giữ nguyên** đã đọc, không bị làm phiền |
| **Đổi nội dung** (ngày, giờ, nội dung, địa điểm, hủy) | vẫn một, tiêu đề thành "Thay đổi lịch …", nổi lên đầu | **cả nhóm**, trên chính thông báo cũ | **xóa hết** đã đọc, phải xác nhận lại bản chốt |

Cách làm: biến `doi_nd` tách riêng với thay đổi thành phần; `them` = người mới (insert dòng người-nhận → trigger tự đẩy chuông cho riêng họ), `con` = người đã có từ trước (chỉ khi `doi_nd` mới gọi thẳng `gui_push(con, …)` với url và tag của **đúng thông báo cũ**, nên điện thoại gộp chung một dòng chứ không đẻ thêm). Người bị bỏ khỏi thành phần thì xóa dòng người-nhận.

**Đã kiểm thử thật trên cơ sở dữ liệu** (tạo lịch → thêm người → đổi giờ, rồi quay lui toàn bộ bằng `raise exception` trong `do $$`): tạo ra 1 thông báo/2 người nhận; thêm người → vẫn 1 thông báo, 3 người nhận, 2 người cũ giữ nguyên đã đọc, tiêu đề và thứ tự không đổi; đổi giờ → vẫn 1 thông báo, 0 người còn đã đọc, tiêu đề thành "Thay đổi lịch 02/12: …". Không để lại dữ liệu thử.

**Đã dọn dữ liệu cũ (25/11, anh Linh đồng ý "cái mới nhất là đủ"):** xóa 4 thông báo trùng — 2 cái của lịch 23/11 (giữ bản 11:17), 1 cái của lịch 26/11 (giữ bản 15:21:20), 1 cái của lịch 16/11 (giữ bản 18/11 có đủ danh sách thiết bị). Còn 12 thông báo.

Đồng thời **gắn `lich_id` cho 7 thông báo cũ** còn lại, vì cột này mới thêm nên các bản cũ đều rỗng — không gắn thì lần sửa lịch tới vẫn đẻ ra thông báo mới. Cách gắn: khớp `lich_cong_tac.ngay` + `noi_dung` với dòng 1 và dòng 2 của `thong_bao.noi_dung`.

**Cặp 10/11 "Tập huấn Online Bệnh án điện tử":** hai bản có số người nhận khác hẳn — bản 11:00 gửi **93 người**, bản 13:30 chỉ **4 người**. Tui dừng lại hỏi thay vì xóa theo quy tắc "giữ bản mới nhất"; anh Linh trả lời **bản 93 người là gửi nhầm**, xóa bản đó, giữ bản 4 người. Còn **11 thông báo**. Bài học: trước khi dọn "bản trùng", phải so **số người nhận** chứ không chỉ so tiêu đề — số người lệch nghĩa là hai bản không tương đương, phải hỏi người dùng.

## v97 – Tra cứu tờ hướng dẫn sử dụng thuốc (25/11/2026)
Anh Linh đưa mã QR "TỜ HƯỚNG DẪN SỬ DỤNG THUỐC" của khoa Dược. Giải mã QR (OpenCV) ra `https://qr-codes.io/8ij0kR` — QR động của dịch vụ TQRCG, trỏ tới một thư mục Google Drive: **"Tờ hướng dẫn sử dụng thuốc"**, id `1ok-iLla79elP7cHpolXZLwExYbL4gNNp`, chủ sở hữu `truongxuanbachkddhydtphcm@gmail.com`, chia sẻ dạng "ai có đường liên kết". Cấu trúc: 26 thư mục chữ cái A–Z, mỗi tệp một PDF tên dạng `Tên biệt dược (Hoạt chất hàm lượng).pdf`, nặng 0,5–6,5 MB, cập nhật khoảng 9/2025.

**Quyết định của anh Linh:** bộ này do dược phát triển, anh sẽ xin đủ bộ PDF theo đúng định dạng đó về Drive của mình; app chỉ việc kết nối và làm bộ tra cứu.

**Cách làm — app giữ DANH MỤC, không chép nội dung.** Chỉ lưu tên tệp và id Drive; bác sĩ bấm xem là mở thẳng tệp gốc. Nhờ vậy khoa Dược sửa tệp nào thì app thấy ngay tệp đó, không bao giờ có hai phiên bản lệch nhau — đây là rủi ro nguy hiểm nhất của loại dữ liệu này.

- **Bảng `thuoc`**: khóa chính `drive_id`; `ten`, `hoat_chat`, `ham_luong`, `ten_tep`, `chu_cai`, `byte`, `sua_luc`, `kd` (không dấu để tìm), `bv_dung` (khoa Dược/BGĐ đánh dấu thuốc BV đang dùng), `ghi_chu`. Ai đăng nhập cũng xem; chỉ quản trị và BGĐ sửa được cờ `bv_dung`.
- **`apps-script/ThuocKho.gs`** route `thuoc_quet`: quét đệ quy thư mục kho, trả về id/tên/chữ cái/kích thước/ngày sửa của mọi PDF (trần 4.000 tệp). Cần chia sẻ thư mục kho cho tài khoản chạy script quyền Người xem.
- **Edge `thuoc-dong-bo`**: gọi Apps Script, tách tên tệp thành biệt dược + hoạt chất + hàm lượng, upsert theo `drive_id` (nên **giữ nguyên** cờ `bv_dung` khoa Dược đã đánh), và gỡ khỏi danh mục những tệp không còn trong kho. Cấu hình `bi_mat.thuoc_thu_muc` = id thư mục kho.
- **`thuoc.js`** (menu 💊 Thuốc trên thanh điều hướng): gõ tên biệt dược hoặc hoạt chất, không dấu cũng ra; lọc "chỉ thuốc bệnh viện đang dùng"; mỗi kết quả có nút mở tờ hướng dẫn. Quản trị có nút "Làm mới danh mục từ Drive".
- Menu Tra cứu trước đây (từ điển dữ liệu QĐ 3600) **gỡ khỏi thanh điều hướng** nhưng mã và dữ liệu còn nguyên — nội dung đó thuộc mảng y tế–CNTT, không phải thứ bác sĩ tra hằng ngày.
- Kiểm thử `tests/tra_thuoc.test.js` (11 mục): tách đúng thuốc phối hợp (`Augmentin (Amoxicilin/Acid clavulanic 500mg/125mg)`), thuốc đông y không ngoặc, hàm lượng nằm trong tên (`Kidmin 200ml`), số thập phân dấu phẩy, đơn vị IU/ml.
- `apps-script/ChepKho.gs`: script chép cả kho về Drive (đếm trước bằng `demKho()`, chép có nối tiếp khi quá 6 phút, không chép lại tệp đã có), tự ghi `NGUON.txt` nêu nguồn, ngày chép và cảnh báo phải đối chiếu danh mục thuốc BV đang trúng thầu.

**CÒN LẠI TRƯỚC KHI MỞ CHO BÁC SĨ:** (1) có đủ bộ PDF trong Drive của BV; (2) chia sẻ thư mục cho tài khoản chạy script; (3) đặt `bi_mat.thuoc_thu_muc`; (4) bấm Làm mới danh mục; (5) **khoa Dược đối chiếu danh mục thuốc trúng thầu và đánh dấu `bv_dung`** — cùng hoạt chất khác nhà sản xuất thì tờ hướng dẫn khác nhau về tá dược, cách trình bày liều và chống chỉ định.

## v99 – Rà giao diện theo Web Interface Guidelines của Vercel (26/11/2026)
Anh Linh yêu cầu áp [Web Interface Guidelines](https://vercel.com/design/guidelines) vào app. Đã đọc checklist rồi rà từng mục; dưới đây là những chỗ **thật sự sai** và cách sửa (mục nào app vốn đã đúng thì không nhắc).

**Lỗi nhìn thấy được**
- **Thẻ tên thành phần hỏng ở nền tối**: `.chip` dùng `var(--nen2,#eef3ee)` — biến `--nen2` không tồn tại nên rơi về màu sáng, thành chữ xanh nhạt trên nền trắng. `.dl` cũng gọi nhầm `var(--vien)` (tên đúng là `--line`) nên mất đường kẻ. Đây đúng kiểu lỗi guideline cảnh báo: màu chỉ đúng ở một chế độ. Sửa sang `--soft` / `--line`, đã dựng ảnh thử ở cả hai chế độ để xác nhận.

**Nút đang xử lý giữ nguyên nhãn** — trước đây 12 nút đổi chữ thành "Đang lưu…", "Đang ghi…", làm nút đổi kích thước và người dùng mất chỗ bám. Thêm hàm dùng chung `ban(nút, bật)` trong app.js (xuất qua `BVAPP.ban` cho các mô-đun): đặt `aria-busy`, chặn bấm tiếp, CSS tự thêm vòng xoay bên cạnh nhãn gốc. Kiểm thử có bài chặn việc đổi nhãn quay lại.

**Nút Back của điện thoại** — trước đây bấm Back trên Android là **thoát hẳn app**. Nay đổi tab có `history.pushState` kèm hash, có `popstate` để quay lại tab trước; mở app bằng link có `#tb` thì vào đúng tab đó.

**Những mục khác đã áp**
- `color-scheme: light dark` (CSS + thẻ meta) và `theme-color` riêng cho nền tối — ô nhập, thanh cuộn, thanh trạng thái theo đúng chế độ.
- `@media (prefers-reduced-motion: reduce)` tắt hiệu ứng cho người bật chế độ giảm chuyển động.
- Liên kết **"Bỏ qua, tới nội dung"** cho người đi bằng bàn phím (ẩn tới khi được focus).
- Vùng chạm 44px cho các liên kết nhỏ nằm lẫn trong chữ (`+8 người`, `Hiện ra`).
- `font-variant-numeric: tabular-nums` cho số liệu, bảng và nhãn để xếp cột thẳng hàng.
- `select` đặt rõ nền và màu chữ (Windows hay ra chữ trắng trên nền trắng).
- `overscroll-behavior: contain` cho thanh điều hướng cố định.
- Biểu mẫu đăng nhập: `label for`, `name`, `inputmode`, `enterkeyhint`, `spellcheck=false`, placeholder là ví dụ giá trị, **Enter ở ô mật khẩu là đăng nhập**, Enter ở ô số điện thoại nhảy xuống ô mật khẩu, báo lỗi có `role="alert"`.
- Nút chỉ có biểu tượng (`✕`) được gắn `aria-label`.

**Kiểm thử `tests/giao_dien_chuan.test.js` (27 mục)** canh các quy tắc này, trong đó có bài quét toàn bộ mã tìm nút đổi nhãn khi chạy. Sửa làm hỏng một quy tắc là bài đỏ ngay, không phải phát hiện bằng mắt.

**Đợt rà thứ hai (v100), chạy skill `kiem-tra-giao-dien-marketing` của bệnh viện:**
- **Thẻ bấm được không dùng được bằng bàn phím** — thẻ việc, thẻ thông báo, thẻ lịch, dòng bảng đều là `<div>` có onclick: chuột bấm được, bàn phím thì không tới. Vì màn hình do nhiều mô-đun tự vẽ lại nên không gắn thuộc tính từng chỗ được; đặt một `MutationObserver` ở app.js tự gắn `role="button"` + `tabindex="0"` cho mọi phần tử khớp `[data-id],[data-tb],[data-ex],[data-lv],.tb tbody tr` sau mỗi lần vẽ, cộng một trình nghe `keydown` ở cấp tài liệu để Enter và Space hoạt động như cú bấm chuột.
- `touch-action: manipulation` cho nút, liên kết và thẻ bấm được — bỏ độ trễ 300ms khi chạm trên điện thoại.
- `text-wrap: balance` cho tiêu đề.
- Ảnh đính kèm và ảnh hiện trường: thêm `alt`, `loading="lazy"`, `decoding="async"`; ảnh đính kèm có `aspect-ratio` để không nhảy bố cục lúc tải; logo khai báo `width`/`height`.
- Ngày và số đã dùng `Intl`/`toLocaleString` sẵn, không hard-code — đạt.

Kiểm thử nâng lên **34 mục**.

**Chưa làm:** virtualize danh sách dài (hiện chưa màn nào quá dài), preload/subset phông (app dùng phông hệ thống nên không cần), APCA cho tương phản (đang dựa mắt và bảng màu sẵn có).

## v101 – Thiết kế lại theo chuẩn thương hiệu bệnh viện (26/11/2026)
Chạy cả ba skill của bệnh viện: `thiet-ke-marketing-bvcsdt` (lấy chuẩn thương hiệu), `kiem-tra-giao-dien-marketing`, `chong-ai-slop-marketing`.

**Màu: thay toàn bộ bảng màu tự chế bằng bảng màu thương hiệu.** Trước đây app dùng xanh #007a36/#055c2b do tui tự chọn hồi v1. Nay đúng chuẩn: xanh đậm `#0B4A36` (thanh đầu, tiêu đề), xanh trung `#0B6B4B` (nút, hành động), nền sáng `#F2F7F3`, mực `#12261F`, đường kẻ `#BFD8CB`, **một màu nhấn duy nhất** là vàng hổ phách `#F2B544`. Chế độ tối dựng tương ứng từ cùng bộ màu.

**Chữ: một họ duy nhất — Be Vietnam Pro** (400/600/800, nạp từ Google Fonts có `preconnect` và `display=swap`, phông hệ thống làm dự phòng khi không có mạng). Trước đây là Segoe UI/system-ui, không phải phông thương hiệu và hiển thị tiếng Việt kém đều.

**Bỏ các dấu hiệu "thiết kế do AI làm" (theo `chong-ai-slop-marketing`):**
- Bỏ **gradient trang trí** trên thẻ quá hạn — viền trái đỏ đã mang đủ thông tin, gradient chỉ là trang trí.
- Bỏ **xanh dương và tím** khỏi trạng thái việc; cả thang chuyển về xanh–vàng–đỏ của thương hiệu, và màu trạng thái luôn đi kèm chữ (không bao giờ chỉ dùng màu).
- Bỏ **nhãn viết hoa toàn bộ** ở khối chi tiết thông báo.
- Bo góc lồng nhau: thẻ con nhỏ hơn thẻ cha (`--rad` 14, `--rad-nho` 8).

**Tương phản: thêm biến `--pri-tx`.** Chế độ tối dùng xanh nhạt `#3FA87B` làm nền nút mà chữ vẫn trắng → chỉ đạt 2,6:1, đọc rất mệt. Nay nền tối dùng chữ xanh đen `#06241A` trên nút, đạt **5,57:1**. Đo lại toàn bộ: nút 6,52 / 5,57 · chữ thường 14,65 / 15,70 · chữ mờ 4,98 / 8,18 · thanh đầu 10,26 — tất cả qua ngưỡng 4,5:1.

**Kiểm thử lên 45 mục**, trong đó **6 bài tự tính tương phản** thẳng từ biến màu trong style.css ở cả hai chế độ. Ai đổi màu làm tụt tương phản là đỏ ngay, không phải ngồi đo tay.

**Cố ý KHÔNG áp hai quy tắc của bộ skill marketing, vì đây là app vận hành chứ không phải poster:**
- *"Không chia nội dung thành các thẻ giống hệt nhau"* — danh sách việc đúng là một dãy mục ngang hàng; ép mỗi thẻ một kiểu sẽ khó đọc hơn.
- *"Không emoji làm biểu tượng"* — giữ emoji trên nhãn nút (💾 Lưu, 📄 Xem…). Nhân viên đã quen, thanh điều hướng vốn đã dùng biểu tượng SVG thật, và gỡ hàng loạt chỉ đổi chữ chứ không giúp người dùng.

---

## v102 — Tra cứu tờ hướng dẫn sử dụng thuốc: nạp dữ liệu thật (26/11/2026)

**Đã chạy được**: menu 💊 Thuốc có **267 tờ hướng dẫn**, tra theo tên biệt dược hoặc hoạt chất, gõ
không dấu cũng ra, bấm là mở thẳng tệp PDF gốc trên Drive.

### Kho lấy ở đâu
Kho PDF của khoa Dược (thư mục chia sẻ theo liên kết, xếp theo 23 thư mục chữ cái A–Z).
Id thư mục lưu ở `bi_mat.thuoc_thu_muc`. App **chỉ giữ danh mục** (tên tệp + id Drive), không chép
nội dung PDF — khoa Dược sửa tệp nào là app thấy ngay tệp đó, không bao giờ tồn tại hai phiên bản
lệch nhau. Đây là lý do thiết kế, không phải để tiết kiệm dung lượng.

> **Còn tạm**: kho đang trỏ vào thư mục gốc của khoa Dược, chưa phải bản sao của bệnh viện.
> Bản anh Linh tải về Drive phòng đang ở dạng **một tệp .zip 818 MB** (`Khoa Dược/Tờ hướng dẫn sử
> dụng thuốc.zip`) nên không dùng làm kho được: trong zip thì mỗi thuốc không có liên kết riêng để mở.
> Muốn có bản sao của bệnh viện thì dán `apps-script/ChepKho.gs` — tài khoản phòng sẽ tự chép từng
> tệp **bên phía Google** (không tải xuống, không tải lên), xong chỉ cần đổi `bi_mat.thuoc_thu_muc`.

### Tách tên thuốc — chỉ còn MỘT bản, nằm trong CSDL
Tên tệp của khoa Dược không theo một khuôn duy nhất. Thực tế có 6 kiểu:

| Kiểu | Ví dụ |
|---|---|
| Hàm lượng trong ngoặc | `Kacerin (Cetirizin dihydroclorid 10mg).pdf` |
| Hàm lượng sau ngoặc | `Telmisartan (Telmisartan) 40mg.pdf` |
| Không có ngoặc | `Kidmin 200ml.pdf` |
| Nối bằng gạch | `Misoprostol-STELLA-200mcg.pdf` |
| Hai số, phẩy thập phân | `Morihepamin 7,58%-200ml.pdf` |
| Chỉ có tên | `Combivent.pdf` |

Trước đây bộ tách nằm trong TypeScript của Edge Function. Nay chuyển hẳn vào CSDL
(`supabase/sql/thuoc.sql`: `khong_dau`, `tach_thuoc`, trigger `tr_thuoc_tu_tach`) và **xoá bản
TypeScript**. Lý do: hai bản tách khác nhau sẽ lệch, mà lệch ở đây nghĩa là bác sĩ tra ra sai thuốc.
Edge Function giờ chỉ gửi tên tệp thô, CSDL tự sinh `ten / hoat_chat / ham_luong / kd`.

Kết quả trên 267 tệp thật: 150 tệp có hoạt chất, 205 tệp có hàm lượng, 56 tệp chỉ có tên
(phần lớn là thuốc đông y và thuốc xịt — tên tệp vốn không ghi hàm lượng, không phải lỗi tách).

### Làm mới danh mục
Nút **Làm mới danh mục từ Drive** (chỉ quản trị thấy) gọi Edge Function `thuoc-dong-bo`, đi qua cầu
nối Apps Script sẵn có (`dc_con` + `dc_ds` trong `DoiChieu.gs`) nên **không cần dán thêm gì**.
Chạy thật mất 40 giây cho 23 thư mục / 267 tệp. Thêm cron `thuoc-dong-bo` 03:50 sáng thứ Hai
(`50 20 * * 0` giờ UTC) để tự cập nhật khi khoa Dược thêm tờ mới.

Hai chốt an toàn trong hàm quét:
- Một **hạn chót duy nhất 120 giây** tính từ lúc nhận yêu cầu, thấp hơn mức nền tảng cắt.
- Quét dở (có thư mục lỗi, quá hạn, hoặc vượt trần 400 tệp) thì **không gỡ** tệp khỏi danh mục —
  nếu không, một lần quét hỏng sẽ xoá oan cả danh mục.

Cột `bv_dung` do quản trị/BGĐ đánh dấu được giữ nguyên qua mỗi lần quét. **Khoa Dược phải đánh dấu
`bv_dung` trước khi bác sĩ dùng**: kho này là danh mục thuốc của một nơi khác, không phải danh mục
thuốc bệnh viện đang có.

### Ba lỗi bắt được nhân tiện
1. **`don_nhat_ky()` chết mỗi đêm** — xoá `push_log` theo cột `luc` trong khi bảng dùng `tao_luc`.
   Hàm dừng ngay dòng đó nên các bảng phía sau chưa bao giờ được dọn. Đã sửa và chạy lại.
2. **`thuoc` và `sao_luu_log` còn quyền ghi mặc định của `anon`** (bảng mới tạo hôm qua). RLS vẫn
   chặn nên chưa ai ghi được, nhưng đây là lớp phòng vệ thứ hai bị hở. Đã thu hồi.
3. Bảng tạm tôi tạo lúc nạp dữ liệu bị chính bài kiểm thử A1/A2/S2 bắt là chưa bật RLS và chưa nằm
   trong sao lưu — đã xoá. Bộ kiểm thử làm đúng việc của nó.

### Kiểm thử
- `kiem_thu_thuoc()` trong CSDL: 12 mẫu tên tệp (gồm cả 9 mẫu của bài TypeScript cũ) + kiểm
  không có tên trống + mọi thuốc đều có cột tra không dấu. Đã nối vào `kiem_thu_va_bao()` chạy đêm
  → bộ kiểm thử đêm nay **33 mục**.
- `tests/tra_thuoc.test.js` viết lại thành bài giao diện: **24 mục** (tra không dấu, tra theo hoạt
  chất, lọc thuốc BV đang dùng, liên kết Drive có `rel=noopener`, người thường không thấy nút quản
  trị, đánh dấu ghi `true` chứ không ghi `null`, danh mục rỗng báo đúng cách nạp).
- Toàn bộ: **12 bộ, 214 mục, tất cả đạt.**

---

## v103 — Tra cứu thuốc đổi hướng: thông tin thuốc BV + mã ICD-10 thanh toán (26/11/2026)

**Bỏ hướng tờ HDSD.** 267 tờ PDF của kho khoa Dược là bản scan, đọc trên điện thoại không ra gì.
Hướng mới (theo mẫu anh Linh đưa): tra một thuốc ra **thông tin cơ bản + bảng mã ICD-10 được BHYT
thanh toán**.

### Ba bảng
| Bảng | Nội dung | Nguồn |
|---|---|---|
| `dm_thuoc` | 307 thuốc BV đang dùng | Báo cáo DUC034 của khoa Dược, kỳ 28/08/2025–28/08/2026 |
| `icd10` | **12.239 mã** còn hiệu lực, kèm cờ *mãn tính* (2.430) và *không BHYT* (169) | `ICD.1_6_2021` trong Drive — 36.689 dòng gốc, gom các tên đồng nghĩa về cùng một mã để tra bằng tên nào cũng ra |
| `thuoc_icd` | Mã ICD gắn cho từng thuốc | **Người của bệnh viện gắn**, có cột người gắn / người duyệt / ngày |

### Điều KHÔNG làm
**AI không sinh cặp thuốc–ICD.** Gắn sai thì hoặc bác sĩ kê sai chỉ định, hoặc BHXH xuất toán —
cả hai đều là tiền và chuyên môn của bệnh viện. Bảng `thuoc_icd` để trống cho khoa Dược / phòng
KHTH gắn và ký. Màn chi tiết ghi rõ dòng *"Không thay thế chỉ định của bác sĩ điều trị"*.

### Chốt an toàn mới thêm
- **Khoá ngoại `thuoc_icd.ma_icd → icd10.ma`**: trước đó không có gì ngăn một mã bịa lọt vào.
  Giờ gõ sai mã là CSDL chặn, không chỉ dựa vào giao diện.
- **Trigger `tr_thuoc_icd_chuan`**: tự viết hoa, bỏ khoảng trắng trong mã trước khi kiểm tra,
  nên " k59.1 " vẫn vào đúng K59.1 thay vì báo lỗi khó hiểu.
- Đã kiểm thử (chạy rồi tự huỷ): mã bịa `ZZ99.9` bị chặn ✓, ` k59.1 ` tự chuẩn hoá ✓.

### Lỗi giao diện đã sửa
Bảng mã ICD vỡ trên điện thoại: `<tbody>` bị gắn nhầm lớp `.tb-than` (lớp này dành cho DIV danh
sách thẻ trong app.js) nên thân bảng thành flex column, header một đằng thân bảng một nẻo; cộng
thêm luật chung `.tb td:first-child{width:30px}` bóp cột mã còn một chữ mỗi dòng. Thêm lớp
`.tb-icd` cố định bề rộng cột và bỏ `.tb-than` khỏi tbody. Thêm 3 bài kiểm thử chặn lỗi tái diễn
(bộ `giao_dien_chuan` lên **48 mục**, tổng **226 mục**).

### Còn lại
1. Khoa Dược / KHTH gắn mã ICD cho từng thuốc trong app (chọn từ danh mục, không gõ tay).
2. Kho 267 tờ HDSD (bảng `thuoc`) tạm để nguyên, chưa xoá — nếu khoa Dược xác nhận không dùng thì
   gỡ bảng và cron `thuoc-dong-bo` đi.

---

## v104 — Menu Tra cứu: 4 nhánh, mỗi nhánh ghi rõ nguồn (26/11/2026)

Thuốc chỉ là một nhánh. Nút điều hướng đổi từ **Thuốc** thành **Tra cứu**, bên trong có 4 nhánh:

| Nhánh | Trạng thái | Nguồn |
|---|---|---|
| **ICD-10** | 12.239 mã — **màn tra cứu mới làm** | QĐ 4469/QĐ-BYT 28/10/2020 (bản 2021, chờ thay) |
| **Thuốc & BHYT** | 307 thuốc | Báo cáo DUC034 kỳ 28/08/2025–28/08/2026 |
| **Phác đồ điều trị** | chưa có | chờ phòng KHTH |
| **Quy trình & danh mục kỹ thuật** | chưa có | chờ phòng KHTH |

### Bảng `tra_cuu_nguon`
Mỗi danh mục một dòng: tên, **bản/căn cứ**, tệp nguồn, số mục, ngày cập nhật, ghi chú.
Màn đầu mối và màn ICD-10 đều đọc từ đây, nên **không bao giờ có chuyện hiện số liệu mà không biết
lấy ở đâu**. Danh mục chuyên môn không ghi nguồn thì không ai dám dùng — đây là lý do bảng này tồn
tại, không phải để trang trí.

Nhánh chưa có dữ liệu thì **không bấm vào được** và nói thẳng đang chờ ai, thay vì mở ra một màn
trống làm người dùng tưởng app hỏng.

### Màn tra cứu ICD-10 (mới)
Trước đây 12.239 mã chỉ dùng để *chọn* khi gắn cho thuốc, chưa tra cứu được. Nay:
- Tra bằng **mã** (`k59.1`) hoặc **tên bệnh**, gõ không dấu cũng ra.
- Tra được cả bằng **tên gọi khác** — một mã ICD trong danh mục BYT có nhiều tên đồng nghĩa
  (vd I10 còn gọi "cao huyết áp"), đã gom hết vào cột tìm.
- Nhãn **bệnh mãn tính** (2.430 mã) — liên quan trực tiếp việc cấp thuốc 2 tháng.
- Nhãn **BHYT không thanh toán** (169 mã) — cảnh báo trước khi chỉ định, tránh xuất toán.
- Lọc riêng nhóm bệnh mãn tính.

### Tệp mới
`tracuu.js` (đầu mối + màn ICD-10), đã thêm vào `index.html` và danh sách cache của service worker.
`tests/tra_cuu_menu.test.js`: **27 mục**. Tổng kiểm thử **253 mục**, tất cả đạt.

### Chờ anh Linh
1. Bản ICD-10 mới hơn bản 2021 — nạp lại bằng cùng một đường (JSON → GitHub → `net.http_get` →
   upsert theo mã), đổi luôn dòng `tra_cuu_nguon.icd10`.
2. Phác đồ điều trị của bệnh viện (phòng KHTH).
3. Quy trình + danh mục kỹ thuật của bệnh viện (phòng KHTH).

---

## v105 — Thay danh mục ICD-10 sang TT 06/2026 (26/11/2026)

**Bộ 2021 đã hết hiệu lực gần 5 tháng.** Thông tư 06/2026/TT-BYT ký 02/4/2026, **hiệu lực
01/7/2026**. Điều 6 quy định: văn bản cũ nào quy định mã khác thì áp dụng mã theo thông tư này.

### Bóc dữ liệu từ PDF 1.271 trang
Bộ Y tế chỉ phát hành phụ lục dạng PDF, không có bản Excel chính thức (đã tìm).
Bóc bằng pdfplumber, bảng 29 cột.

Lần chạy đầu **bị kernel giết ở trang ~550 vì hết bộ nhớ** — pdfplumber giữ cache mọi trang đã mở.
Sửa: ghi thẳng ra tệp theo dòng (JSONL) và mở lại PDF sau mỗi 100 trang. Chạy lại hết 1.271 trang.

Kết quả: **15.845 dòng, không trùng một mã nào, không thiếu tên, đủ 22 chương I–XXII**, chỉ
**2 dòng rác**: một dòng đánh số cột (bị lọt vì cột STT là số), và mã `U13/9` do PDF ghi dấu `/`
thay dấu `.` (chính tên bệnh ghi rõ U13.9 nên chuẩn hoá lại). → **15.844 mã** vào CSDL.

920 mã có đuôi `†` hoặc `*` **không phải lỗi** — đó là ký hiệu chuẩn của ICD-10 (dagger = bệnh
nguyên, asterisk = biểu hiện). Giữ nguyên.

### Sáu cờ quy tắc — thứ đáng giá nhất của bộ mới
Cột 24–29 của phụ lục, nay hiện thẳng trên thẻ tra cứu:

| Cờ | Số mã | Ý nghĩa |
|---|---|---|
| `k_chinh` | 2.427 | **KHÔNG được** dùng làm bệnh chính |
| `k_dung` | 2.119 | **KHÔNG dùng** — đã có mã 4–5 ký tự cụ thể hơn |
| `k_kkhich` | 221 | Không khuyến khích làm bệnh chính |
| `tu_vong` | 12 | Chỉ dùng mã hoá nguyên nhân tử vong |
| `nu` / `nam` | 933 / 144 | Chỉ hoặc chủ yếu ở nữ / nam |

Thêm bộ lọc **"Chỉ mã dùng được làm bệnh chính"** (loại cả `k_chinh` lẫn `k_dung`).

### 223 mã cũ đã huỷ — cảnh báo trong app, không làm file Excel để đấy
So bộ 2021 (12.151 mã gốc) với bộ 2026 (15.844 mã): **223 mã bị huỷ, 3.915 mã mới**.

> *Lỗi tôi đã mắc và sửa*: lần đối chiếu đầu báo 925 mã huỷ vì tôi chỉ cắt đuôi `†`/`*` ở bộ mới
> mà quên cắt ở bộ cũ. Con số đúng là 223.

Trong 223 mã huỷ có những mã **bệnh viện dùng hằng ngày**: `A90`/`A91` sốt xuất huyết Dengue,
`I84.x` trĩ (toàn bộ), `K35.0/.1/.9` viêm ruột thừa, `K58.0/.9` ruột kích thích,
`N18.0`/`N18.8` suy thận, `U06.x`/`U07.x` mã cấp cứu.

Vì vậy không xuất file Excel rồi để đấy, mà **đưa cảnh báo vào đúng lúc bác sĩ cần**: gõ mã cũ
(vd `A90`) thì app hiện thẻ đỏ *"mã này đã huỷ theo TT 06/2026, phải chọn mã khác thay thế, dùng
tiếp là bị xuất toán"* — thay vì im lặng trả "không tìm thấy" để họ tưởng gõ sai rồi gõ lại.
Bảng `icd10_huy`.

### Bảng
- `icd10_2026` — danh mục hiện hành, 19 cột theo đúng phụ lục.
- `icd10_huy` — 223 mã đã huỷ, để cảnh báo.
- `icd10` (2021) — **giữ nguyên chưa xoá**, dùng để đối chiếu. Xoá khi KHTH rà xong.
- `tra_cuu_nguon.icd10` đã trỏ sang căn cứ mới.

### Kiểm thử
`tra_cuu_menu` **27 mục** (viết lại cho bộ 2026: cờ quy tắc, cảnh báo mã huỷ, bộ lọc bệnh chính).
Tổng **253 mục**, tất cả đạt.

### Còn lại
- Bảng tạm `nap_tam` (4 dòng) chưa xoá được vì xác nhận bị huỷ — cần xoá khi tiện. Đã bật RLS và
  chặn `anon` nên không hở bảo mật.
- Phác đồ điều trị và Quy trình + danh mục kỹ thuật: vẫn chờ phòng KHTH.

---

## v106 — Cắt thông báo: từ "la quá" về đúng mức cần thiết (30/11/2026)

Anh em kêu thông báo quá nhiều. Đo trước khi sửa (`push_log`, 7 ngày) thì **không phải ai cũng bị**:

| Người | Nhiều nhất 1 ngày | 7 ngày |
|---|---|---|
| Lê Thanh Thảo | **33** | 111 |
| Bùi Lê Duy Linh | 24 | 90 |
| 50 người còn lại | ≤ 2 | ≤ 14 |

Ba nguyên nhân, sửa cả ba:

### 1. Một máy đăng ký nhiều lần → một thông báo hiện 2–3 lần trên cùng cái điện thoại
Chị Thảo có **4 đăng ký** (2 bản Safari/iOS cùng sống: một từ 12/11, một từ 29/11), anh Linh 3.
Cài lại app hoặc xoá dữ liệu trình duyệt là sinh bản ghi mới mà bản cũ vẫn nhận được.
Người chỉ có 1 máy thì không thấy ồn — khớp đúng với việc chỉ 2 người kêu.

- Thêm trigger `tr_push_mot_may`: đăng ký mới thì xoá đăng ký cũ cùng người + cùng `ua`.
- Dọn các đăng ký không dùng quá 14 ngày. Thảo 4→2, Linh 3→2, Huy 2→2 (đúng số máy thật).

### 2. Việc quá hạn nhắc MỖI SÁNG VÔ HẠN — thủ phạm chính
Một việc tồn đọng đẩy **21 lần trong 7 ngày**. Thang nhắc cũ: trước 3 ngày → trước 1 ngày →
trước 1 giờ → quá hạn → **rồi mỗi sáng mãi mãi**.

Thang mới — **tối đa 4 lần cho cả vòng đời một việc**:

| Lần | Khi nào | Báo cho ai |
|---|---|---|
| 1 | Trước hạn 1 ngày | Người nhận |
| 2–3 | Sáng ngày quá hạn thứ 1 và 2 | Người nhận |
| 4 | Sáng ngày quá hạn thứ 3, ghi rõ *"nhắc lần cuối"* | Người nhận **+ người giao** |

Sau đó **im hẳn**, việc vẫn nằm trong app. Bỏ hai bậc "trước 3 ngày" và "còn dưới 1 giờ" —
với việc hành chính thì hai mốc đó không giúp gì.

> Lý do thiết kế: nhắc hoài không làm người ta làm nhanh hơn, chỉ dạy người ta tắt thông báo —
> rồi việc gấp thật cũng không ai thấy.

6 việc đang quá hạn: 3 việc quá 4 ngày **im ngay từ hôm nay**, 3 việc còn trong hạn nhắc.

### 3. Sửa câu chữ của lịch họp cũng rung chuông cả nhóm
Một cuộc họp ngày 23/11 đẩy **30 lượt cho 14 người**. `luu_lich_cong_tac` coi mọi thay đổi
(kể cả sửa chính tả) là "đổi nội dung" rồi đẩy lại.

Tách làm hai: `doi_nd` (mọi thay đổi → cập nhật nội dung thông báo, âm thầm) và **`doi_qt`**
(đổi **ngày / giờ / địa điểm / huỷ** → mới rung chuông). Sửa chữ nghĩa không làm phiền ai nữa.

### 4. Báo động giả của chính bộ kiểm thử
- `kiem_thu_sl` lấy **dòng mới nhất** của `sao_luu_log` bất kể loại. Hôm nào bước *đẩy ra Drive*
  lỗi là cả S1/S2/S3 cùng đỏ, báo "sao lưu 0/45 bảng" trong khi sao lưu đêm vẫn chạy ngon
  (45 bảng, 34.124 dòng, 49 tệp, 18,9 MB). Nay S1–S3 chỉ xét dòng bản sao `.json`; tách **S4**
  riêng cho việc đẩy ra Drive.
- `kiem_thu_va_bao` đẩy cảnh báo **mỗi đêm cùng một lỗi** (18 lượt/7 ngày). Nay chỉ đẩy khi
  **danh sách lỗi đổi**.
- Thêm index cho 2 khoá ngoại `thuoc_icd` còn thiếu.

Kết quả: bộ kiểm thử **36 mục, còn đúng 1 lỗi thật** — S4 đẩy bản sao ra Drive, cần dán
`apps-script/SaoLuu.gs` rồi Triển khai bản mới.

### Không đụng tới
**Nhắc ca trực** (tối hôm trước + sáng hôm sau) giữ nguyên. Số liệu cho thấy người trực chỉ nhận
2 thông báo/ngày — không phải nguồn ồn, mà bỏ bớt thì rủi ro quên ca trực. Giảm thông báo không
đáng để đánh đổi chuyện đó.

---

## v107 — Luồng ghi nhận lỗi, và con lỗi nằm im 3 tuần (30/11/2026)

### Luồng cũ đứt ở đoạn cuối
App **đã** bắt lỗi (`window.onerror` + `unhandledrejection` → bảng `loi_app`) từ lâu. Vấn đề không
phải thu thập mà là **không ai nhìn**: cùng một lỗi `Cannot read properties of null (reading 'value')`
xuất hiện ở v93, v105 rồi v106 — nằm đó **ba tuần**.

Và bản ghi cũ thiếu hai thứ khiến nhìn vào cũng không sửa được: **màn hình nào** và **vừa bấm cái gì**.

### Ba chỗ sửa
1. **Ghi kèm bối cảnh.** Thêm `man_hinh`, `thao_tac` (nút/ô chạm gần nhất, bắt bằng `pointerdown`
   ở pha capture), `ua`, và lấy cả `error.stack` thay vì chỉ `filename:lineno`.
2. **Gom theo chữ ký.** `chu_ky` = thông điệp + vị trí trong mã (`app.js:296`). Hàm `ghi_loi()`
   upsert theo `(chu_ky, ver)`: lỗi lặp 500 lần vẫn một dòng, chỉ tăng `so_lan`. Nhìn bảng là biết
   còn mấy lỗi chưa xử lý thay vì lội qua hàng nghìn dòng giống nhau.
3. **Nối vào bộ kiểm thử đêm.** Mục mới **L1 "Không có lỗi app chưa xử lý (30 ngày)"**. Có lỗi mới
   → L1 đỏ → đẩy đúng **một** thông báo cho quản trị, và chỉ khi danh sách lỗi **đổi** so với đêm
   trước (cơ chế đã làm sáng nay). Lỗi cũ chưa sửa thì im, vì bắn lại mỗi đêm là dạy người ta bỏ qua
   cảnh báo. Thêm quy tắc RLS cho quản trị đọc `loi_app`.

### Con lỗi đã nằm im 3 tuần — đã sửa
Màn Giao việc đọc `$('#nn').value` **sau hai lần `await`** (ghi `viec`, rồi tải tệp lên Storage).
Tải ảnh trên mạng yếu mất vài giây; người dùng bấm sang tab khác trong lúc đó là ô biến mất →
đọc `.value` của `null`.

Sửa: **chụp toàn bộ giá trị form vào một đối tượng trước mọi `await`**, sau đó chỉ dùng bản chụp.
Cùng lúc làm an toàn chỗ ghi `$('#loi').textContent` sau `await`.

Đây là loại lỗi chỉ xảy ra với người dùng thật trên mạng thật — chạy thử trên máy nhanh không bao
giờ gặp. Chính vì vậy luồng ghi nhận lỗi mới đáng làm.

### Sơ đồ
Tách làm hai trang, vì chúng trả lời hai câu hỏi khác nhau:
- `docs/so-do-he-thong.html` — kiến trúc 5 lớp và 8 tầng chặn (bảng kiểm kê).
- `docs/luong-du-lieu.html` — **luồng xử lý dữ liệu**: 5 luồng đi từ lúc chạm màn hình tới lúc dữ
  liệu nằm yên, có nhánh rẽ và đánh dấu từng chốt chặn ngay tại mắt xích. Gồm cả Luồng 5 là luồng
  ghi nhận lỗi vừa dựng.

### v107 bổ sung — Luồng 1 vẽ lại cho đúng bản chất (anh Linh đính chính 30/11)

Sơ đồ đầu tiên vẽ sai điểm xuất phát và **thiếu hẳn vòng trả lại**. Bản chất đúng:

**Việc mở ra là phải đóng lại** — nguyên tắc duy nhất của luồng này.

1. **Ba nơi sinh ra việc**: ban lãnh đạo · trưởng khoa/phòng · tự cá nhân. Cùng ghi vào bảng
   `viec`, khác nhau ở `nguoi_giao`. Việc tự giao thì người giao cũng là người nhận nên tự đóng
   được, và không hiện trên màn quản lý của trưởng phòng.
2. **Không cần file mới làm được — có chỉ đạo là làm.** Tệp đính kèm không bắt buộc.
   Ví dụ anh Linh đưa: *"Tìm đối tác quan trắc môi trường, lấy báo giá 3 công ty, làm tờ trình đối
   chiếu giá trình ban lãnh đạo"* — chỉ đạo bằng lời, không kèm tệp nào.
3. **Vòng trả lại.** Người nhận nộp sản phẩm → `cho_xac_nhan` → người giao chấm:
   - **chưa đạt** → nút *"↩ Chưa đạt, yêu cầu làm lại"*, **bắt buộc ghi lý do**, việc quay về
     `dang_lam`, lý do thành một dòng hiện trạng mới. Lặp bao nhiêu lần cũng được, và **không ai
     xoá được dấu vết các lần trả lại** vì bảng hiện trạng chỉ cho thêm.
   - **đạt** → `da_dong`.
4. **In và trình ký nằm ngoài hệ thống.** App không theo tới đó.

Đã kiểm tra: app **đã làm đúng** cả ba điểm trên, chỉ sơ đồ vẽ thiếu. Trạng thái việc:
`moi | dang_lam | cho_xac_nhan | da_dong | huy`; trigger `viec_chuyen_tt` chặn người không phải
người giao đóng việc.

## v108 – Màn chi tiết việc gọn lại (30/11/2026)

Anh Linh khoanh đỏ màn chi tiết việc và chốt giữ đúng thẻ việc (tiêu đề, trạng thái, giao ai → ai, hạn + Đổi hạn, tệp + Xem). Gỡ hai khối:
- Băng xanh toàn chiều ngang "✨ Làm việc này cùng AI" → thu thành nút phụ "✨ Soạn văn bản cùng AI" nằm trong thẻ việc, để đường soạn tờ trình/quyết định vẫn còn như cũ.
- Cả khối "Chạy việc này theo quy trình?" + nút Áp quy trình (thẻ `#apq` và phần nạp `loai_viec`) — bỏ hẳn.

Việc đã áp quy trình từ trước vẫn hiện đủ các bước, `cac_buoc` không đụng tới; chỉ là không áp quy trình mới từ màn này nữa. Lý do anh Linh đưa ra: phải đọc cả ba khối mới biết việc đang ở đâu, mà thứ cần nhất — đang kẹt ở bước nào — thì không khối nào nói.

## v109 – Nhập mục A: khám và điều trị bệnh (04/12/2026)
- **Vì sao thiếu:** form "Nhập số chi tháng" chỉ liệt kê các dòng nằm giữa mục II và mục D, và lọc bỏ thẳng mọi dòng có đơn vị `Lần`/`Lượt`. Đúng với chốt v32 ("chỉ nhập ở các khoản chi cụ thể") nhưng khoá luôn mục A, trong khi mục A là số anh Linh cần cho báo cáo tổng hợp gửi QLĐT&XD.
- **Mục A có 2 dòng** (tab KH 2026): dòng 4 `Tổng số lần khám bệnh` (Lần, KH 82.000), dòng 5 `Tổng số bệnh nhân điều trị bệnh` (Lượt, KH 6.000). Mỗi tháng **2 cột**: BHYT = `8+2*(tháng-1)`, Dịch vụ = cột kế bên. Trong `kh_dong` là `thang` và `thang_dv`.
- **QUYẾT ĐỊNH của anh Linh (04/12):** mục A **ĐẶT ĐÈ** số của tháng, KHÔNG cộng dồn như chi phí — vì đây là số đếm chốt một lần cuối tháng, gõ sai thì gõ lại. Và **chỉ làm mục A**, chưa mở mục B (phần thu).
- Apps Script `CauNoi_BangThuChi.gs`: thêm `dat()` + route `'dat'`. Kiểm **cả hai ô trước rồi mới ghi**: ô nào đang là công thức hoặc chứa chữ thì từ chối cả lượt, không ghi ô nào (giữ nguyên bài học v31 — không bao giờ đè công thức cộng tay của kế toán). Ghi chú ô và nhật ký lưu `số cũ → số mới`; trạng thái nhật ký là `ĐẶT`, không bắt đầu bằng `OK`, nên `hoan()` bỏ qua — hoàn tác kiểu trừ công thức sẽ phá số đếm.
- Edge `kh-ghi` v12: nhánh `action:'dat'`, chỉ nhận dòng có `dvt` là Lần/Lượt (chặn ở backend, không chỉ ở giao diện), số nguyên 0..1e9; cập nhật cả `thang` và `thang_dv`.
- `kh.js`: nút "🩺 Nhập mục A — khám và điều trị" cạnh nút nhập chi. Chọn tháng (mặc định **tháng trước**, vì báo cáo làm đầu tháng sau), mỗi dòng 2 ô BHYT/Dịch vụ điền sẵn số đang có để sửa, dưới mỗi dòng hiện cộng tháng và cộng cả năm / KH năm.
- `tests/dat_muc_a.test.js` (24 bài, Sheet giả lập): đặt đè không cộng dồn, bỏ trống một cột thì cột đó giữ nguyên, chặn công thức (và không ghi ô còn lại), chặn số âm/lẻ/quá lớn/tháng 13/dòng không có thật, `hoan()` không đụng dòng ĐẶT, đường ghi chi phí cũ vẫn cộng bằng công thức.
- **CÒN PHẢI LÀM:** dán lại `apps-script/CauNoi_BangThuChi.gs` vào Apps Script của Bảng thu chi rồi Deploy bản mới. Chưa dán thì bấm Lưu sẽ rơi vào `ghi()` cũ và báo "Số tiền không hợp lệ" — an toàn, không ghi gì vào Sheet.
- Bài học quy trình: hai phiên Claude cùng đánh số v109 rồi đụng nhau khi push. Gộp xong phải `bump.sh` thêm một lần (thành v110) cho khỏi hai bản trùng số.

## v111 – Hồ sơ chi phí lên tới 25 MB: bỏ base64 ra khỏi Edge Function (04/12/2026)

Anh Linh: bộ hồ sơ **dụng cụ hành chính và văn phòng phẩm lên tới 20 MB**, app chặn ở 9 MB.

**Nâng con số thôi là sai.** Chuỗi chặn cũ: `kh.js` 9 MB → Edge `kh-ghi` 14 MB chuỗi base64 (≈10 MB tệp) → Apps Script 50 MB (không phải chỗ nghẽn). Bức tường thật nằm ở Edge Function: hồ sơ đi qua đó dưới dạng **base64, phình 1,33 lần** (20 MB → 26,7 MB), mà Supabase cho mỗi lượt gọi **2 giây CPU và 256 MB bộ nhớ**. Nâng lên 20 MB thì tệp nhỏ chạy ngon, tệp lớn rớt 546 sau cả phút chờ — đúng loại lỗi đã gặp ở v80 và v88.

**Luồng mới — bytes không bao giờ đi xuyên Edge Function:**
1. App tải tệp **thẳng lên Storage** ở dạng nhị phân (kho mới `ho-so-chi`, riêng cho hồ sơ chi phí, 25 MB/tệp, chỉ người có `nhap_tai_chinh()` đụng được — policy `hsc_them/hsc_xem/hsc_xoa`).
2. App gọi `kh-ghi` action `doc` chỉ với **đường dẫn**, không có `b64`.
3. Edge tạo **liên kết ký 1 giờ** rồi đưa Apps Script.
4. Apps Script `UrlFetchApp.fetch(url).getBlob()` → `_tam.createFile(blob)`. Quota Apps Script là 50 MB/lượt fetch nên dư sức.
5. Apps Script báo thành công thì Edge **xóa ngay bản trên kho** — không để kho phình, không cần cron dọn.

Phần đọc trang 1 để gợi ý số tiền vẫn chạy trên máy người dùng như cũ (pdf.js lấy chữ, hoặc dựng ảnh trang 1), nên `b64_doc` vẫn nhỏ.

**Đính kèm khi giao việc** (đường này vốn đã tải thẳng lên Storage, không qua Edge): nâng `TEP_MAX` và bucket `anh` từ 10 MB → **25 MB**. Chỉ đổi số là chạy.

**Bẫy đã chặn:** điện thoại Android hay trả `file.type` rỗng cho `.doc`/`.xlsx`, mà kho chặn theo mime → hàm `kieuTep()` suy kiểu từ đuôi tên tệp, không nhận ra thì từ chối ngay tại máy thay vì để kho trả lỗi khó hiểu.

**Kiểm thử:** `tests/tai_ho_so.test.js` (20 bài) — Apps Script tải tệp 20 MB từ liên kết trọn vẹn, liên kết hết hạn báo đúng mã và không tạo tệp rác, đường base64 cũ vẫn chạy, Edge chỉ xóa kho **sau** khi Apps Script báo xong, app không còn gửi `b64` trong lời gọi `doc`, không còn chữ "10 MB" sót lại. `tests/giao_dien.test.js` thêm 6 bài (tải đúng kho, tệp 26 MB bị chặn tại máy và không tốn lượt tải lên). Tổng **303 bài**.

**CÒN PHẢI LÀM:** dán lại `apps-script/CauNoi_BangThuChi.gs` và Triển khai bản MỚI — lần dán này gồm cả hàm `dat()` của v109 (nhập mục A) lẫn `docHoSo()` nhận `url_tep`. Chưa dán thì thả hồ sơ sẽ báo "Không đọc được hồ sơ".

## Cách dựng bảng 2.4.10 của báo cáo Tổng hợp (chốt 04/12/2026)

Trước đây mỗi tháng phải chờ anh Linh cập nhật tệp `kế hoạch .xlsx` rồi mới dựng được. Nay đã truy ra đủ nguồn, **không cần tệp đó nữa**.

**Nguồn từng dòng** (bảng 2.4.10 trong "1. Tổng hợp - Bao cao thuc hien ke hoach den thang N nam 2026 (QLĐT&XD).docx", là bảng thứ 15 — `tables[14]` của python-docx):

| Dòng | Khối lượng lấy ở đâu | Giá trị |
|---|---|---|
| Khám bệnh | `kh_dong` mục A dòng 1 (`thang` + `thang_dv`) | KL × **253.555** đ/lần |
| Điều trị | `kh_dong` mục A dòng 2 | KL × **1.818.186** đ/lượt |
| Điện năng | Sheet Bảng thu chi, tab **"KH 2026 2"**, dòng "Điện (178.150 kwh)", cột F..Q = tháng 1..12 | KL × **2.238** đ/kWh |
| Nước sinh hoạt | cùng tab, dòng "Nước (4761 m³)" | KL × **24.150** đ/m³ |
| Mua thuốc, VTYT, hoá chất | — | cộng `kh_dong` 6.1 + 6.2 + 6.3 — **dòng duy nhất phải ước thẳng vào tiền**, vì không có khối lượng |
| Sửa chữa kiến trúc | giữ nguyên tới khi có công trình mới | nt |

**Bốn đơn giá trên đều đã kiểm ngược bằng số của bản tháng 10 và khớp tuyệt đối** (vd 229.751 kWh × 2.238 = 514.182.738 đúng từng đồng). Đây là cách kiểm bắt buộc mỗi khi nghi ngờ: lấy bản tháng trước nhân lại, khớp mới dùng.

**QUY TẮC của anh Linh (04/12): tháng nào thiếu số thì ƯỚC BẰNG TRUNG BÌNH các tháng đã có, và tô CHỮ ĐỎ. Chỉ ước ở KHỐI LƯỢNG — điện và nước đã có công thức khối lượng × đơn giá nên tiền tự ra, không bao giờ ước tiền.** Thảo cập nhật số thực sau. Không bỏ trống, không để số tháng trước.

**Bẫy đã gặp:**
- Tab "KH 2026 2" cập nhật không đều: tháng 11/2026 nước có số (496 m³) mà điện chưa có.
- `kh_dong` 6.2 (DC-VTYT-hoá chất XN) mới có tới tháng 9, 6.3 (vắc xin) tới tháng 10 — phải đếm số tháng có dữ liệu của TỪNG dòng con, đừng lấy trung bình của dòng tổng.
- **ĐỪNG đối chiếu tiền báo cáo với tiền trong Bảng thu chi** (anh Linh đính chính 04/12). Hai thứ khác bản chất: Bảng thu chi ghi **tiền đã thanh toán**, trồi sụt theo kỳ hoá đơn; báo cáo ghi **khối lượng × đơn giá**, do sheet tự tính. Chúng không bao giờ khớp và không cần khớp. Tui đã một lần báo "lệch 496 m³ nước cần rà" — đó là so nhầm, không phải lỗi dữ liệu.
- Tiêu đề cột hay bị bỏ sót: bản tháng 10 vẫn ghi "Thực hiện đến tháng 9/2026". Đổi cùng lúc với số.

**Mục công tác và kế hoạch của báo cáo tháng**: lấy từ `lich_cong_tac`, đúng quy tắc của báo cáo tuần (không thêm việc ngoài lịch). Riêng **việc trong kế hoạch tháng trước mà chưa thấy báo cáo là xong thì chuyển tiếp sang tháng sau** (anh Linh chốt 04/12, vd giấy phép 100→60 giường và KSK DN tư nhân).

**Việc tiếp theo anh Linh muốn**: đưa hẳn việc dựng hai báo cáo tháng này vào app, thay cho scheduled task. Đã đủ nguồn để làm.

### Bổ sung 04/12: `kế hoạch .xlsx` CHÍNH LÀ bộ tính của bảng 2.4.10

Anh Linh chỉ ra cách đúng: không tính tay, mà điền vào **tab "26"** của `kế hoạch .xlsx` (Drive id `1x0fyIAkP7sa3rnyVihKfo6nrxkU7uWKB`, nằm trong thư mục lưu báo cáo `1VhAksV8C_GfX6EHC6n5tr4OG1WAQQVkZ`) rồi chép bảng sang Word. Tab "25" là sổ tính nội bộ của anh (kế hoạch doanh thu theo QĐ 130/4210), không dùng cho báo cáo Công ty.

**Chỉ có 6 ô phải điền, phần còn lại là công thức:**

| Ô | Nội dung |
|---|---|
| `F14` | tiêu đề cột "Thực hiện đến tháng N/2026" |
| `F27` | điện, kWh |
| `F28` | nước, m³ |
| `G29` | thuốc + VTYT + hoá chất, đồng (ô này là SỐ, không phải công thức) |
| `F30` | khám bệnh, lần |
| `F31` | điều trị, lượt |

Công thức tự chạy: `G27=F27*2238`, `G28=F28*24150`, `G30=F30*D9` (D9=253.555), `G31=F31*D10` (D10=1.818.186), tỷ lệ `=F/D%` và `=G/E%`, tổng thực hiện `G32=SUM(G17:G31)`.

**Hai điều dễ sai nếu tự tính:**
- `E32` (tổng kế hoạch) = `E31+E30+E29+E28+E26+E24+E21+E17` — **cố ý KHÔNG cộng dòng Điện**, trong khi `G32` lại cộng cả điện. Sheet viết vậy từ đầu; giữ nguyên, đừng "sửa cho đúng".
- `H29` = `F29/D29%` mà `F29` để trống nên tỷ lệ khối lượng dòng thuốc luôn ra **0,0**. Không phải lỗi.

Quy trình gọn cho tháng sau: lấy khối lượng (tab "KH 2026 2" của Bảng thu chi + mục A trong app + `kh_dong` 6.1/6.2/6.3) → điền 6 ô → sheet tự tính → chép sang bảng 2.4.10 trong Word. Số nào ước thì tô đỏ ở cả hai nơi.

### Hướng làm báo cáo Tổng hợp từ 2027 (anh Linh chốt 04/12/2026)

**Bỏ cách bám vào văn bản gốc của KHĐT.** Trước đây KHĐT gửi anh Linh cả cuốn Tổng hợp (~118 KB, 2.753 đoạn, có đủ phần của mọi đơn vị), anh điền bảng 2.4.10 rồi gửi lại. Anh Linh xác nhận **KHĐT không cần gì ngoài cái bảng của Bệnh viện**, và anh sẽ thống nhất với họ chuyện chỉ gửi bảng.

Cách làm mới:
1. Mỗi năm anh Linh thả **một tệp mẫu bảng** vào thư mục báo cáo của năm đó. Bảng mỗi năm mỗi khác (hạng mục, kế hoạch, đơn giá), nên mẫu đi theo năm.
2. Hằng tháng app đọc mẫu của năm hiện tại, điền số, tạo thư và gửi.
3. Không còn phải chờ KHĐT gửi văn bản gốc, không còn phải vá một tài liệu 2.753 đoạn.

**Quy ước cần giữ** (app tìm mẫu theo tên, không theo vị trí thư mục, cho khỏi gãy khi đổi cách sắp xếp): tên tệp mẫu phải chứa chữ `MAU` và **năm 4 chữ số**, ví dụ `MAU BANG TONG HOP 2027.xlsx`. App tìm trong thư mục báo cáo `1VhAksV8C_GfX6EHC6n5tr4OG1WAQQVkZ` và các thư mục con của nó.

**Mốc thời gian**: báo cáo tháng 12/2026 (gửi đầu tháng 1/2027) vẫn dùng bảng 2026 như hiện nay. Mẫu 2027 chỉ cần có trước kỳ gửi tháng 1/2027, tức đầu tháng 2/2027.

**Còn phụ thuộc**: anh Linh xác nhận lại với Phòng KHĐT là họ nhận riêng cái bảng. Chưa có cái gật đó thì vẫn gửi theo kiểu cũ.

**Hiện trạng thư mục báo cáo (04/12/2026)**: đang phẳng, mọi tệp của 2026 nằm chung một chỗ, chưa có thư mục con theo năm. Trong đó có cả tệp do scheduled task sinh ra, đuôi `(tự động)`.

---

## Nghiệp vụ đặt hàng VPP / Biểu mẫu / Dụng cụ hành chính (phân tích 06/12/2026)

Nguồn: 3 bộ hồ sơ scan tháng 11/2026 anh Linh gửi — `11.26_VPP.pdf` (56 trang), `11.26_BM.pdf` (42 trang), `11.26_DCHC.pdf` (54 trang). Đọc ngược từ chứng từ thanh toán về đầu nguồn.

### Chuỗi chứng từ thực tế

Thứ tự phát sinh (VPP và DCHC giống nhau):

1. **Giấy đề nghị cung cấp VPP/DCHC/Biểu mẫu** — mỗi khoa/phòng một tờ, ngày 01–05 hằng tháng. Cột: STT, TÊN HÀNG, **NHÓM** (VPP / DCHC / BM), ĐVT, SL, GHI CHÚ. **Không có giá.** Ký: Phòng TCHC + Trưởng khoa/phòng.
2. **Bảng báo giá** của nhà cung cấp — ngày 05–09. Có mã hàng, ĐVT, SL, đơn giá, thành tiền.
3. **Tờ trình duyệt chi** gửi Giám đốc + Phòng TCKT — ngày 07–09. Ký KT.Giám đốc (P.GĐ Bùi Minh Quốc), P.Tài chính Kế toán, P.Tổ chức Hành chính. Chia tiền theo **hai khối**: Khối văn phòng và Khối Khoa khám – Điều trị – Dược, kèm tỉ lệ %.
4. **Hợp đồng mua bán** — chỉ nhóm BM có.
5. **Hóa đơn** của NCC — ngày 12–19.
6. **Bảng/Biên bản giao nhận** toàn viện — đối chiếu từng mặt hàng với hóa đơn.
7. **Phiếu cấp phát** từng tổ — có SL, đơn giá, thành tiền, Cộng. Ký: PTCHC, Người nhận, Người cấp phát, Người lập phiếu.
8. **Giấy đề nghị thanh toán Mẫu 05-TT** — ngày 20–23, chuyển khoản. Ký: người đề nghị (Nguyễn Thị Kim Ngọc), phụ trách bộ phận (Bùi Lê Duy Linh), kế toán trưởng, người duyệt (P.GĐ).

### Số liệu tháng 11/2026

| Nhóm | Tờ trình | Ngày | Duyệt (đ) | Thanh toán (đ) | Nhà cung cấp | Hợp đồng |
|---|---|---|---|---|---|---|
| VPP | 442/TCHC | 07/11 | 11.437.000 | 11.437.000 | FABICO (CTCP Văn hoá & TM Bình Dương) | không |
| BM | 443/TCHC | 09/11 | 11.072.600 | 10.961.874 | HKD Tin học – VPP – Mực in Nguyễn Tuấn | có |
| DCHC | 447/TCHC | 09/11 | 8.137.000 | 8.120.726 | Cty TNHH Siêu thị Mini Dầu Tiếng | không |

Tổng ≈ 30,5 triệu/tháng → ≈ 366 triệu/năm. Duyệt theo **báo giá**, thanh toán theo **hóa đơn thực giao** nên hai số lệch nhau chút ít — đó là bình thường, không phải sai sót.

VPP tháng 11 phân bổ: Khối văn phòng 4.771.000 (41,72%), Khối Khoa khám – Điều trị – Dược 6.666.000 (58,28%).

### 11 tổ nhận cấp phát

Khối văn phòng: Tổ 1 Phòng KHTH · Tổ 2 Phòng TCKT · Tổ 3 Phòng TCHC.
Khối khoa: Tổ 4 Khoa Khám bệnh · Tổ 5 Khoa Chẩn đoán hình ảnh · Tổ 6 Khoa Dược · Tổ 7 Khoa Hồi sức Cấp cứu · Tổ 8 Khoa Ngoại · Tổ 9 Khoa Nội · Tổ 10 Khoa Nhi · Tổ 11 Khoa Sản.

Tỉ lệ % trên tờ trình = tổng tiền phiếu cấp phát của tổ 1–3 chia tổng toàn viện, app tính được.

### Ba nhóm khác nhau ở đâu

| | VPP | DCHC | BM |
|---|---|---|---|
| Nguồn cầu | 11 tổ đăng ký | 11 tổ đăng ký | nhu cầu toàn viện (sổ khám bệnh, bìa bệnh án, phiếu) |
| Phiếu cấp phát theo tổ | có | có | không |
| Hợp đồng mua bán | không | không | có |
| NCC tháng 11 | FABICO | Siêu thị Mini Dầu Tiếng | HKD Nguyễn Tuấn |

**Phát hiện quan trọng**: mỗi khoa chỉ nộp **một** Giấy đề nghị, trong đó cột NHÓM tách VPP với DCHC. Văn phòng lọc theo nhóm để ra ba bộ hồ sơ. Vì vậy chỉ cần một danh mục chung có trường `nhom`, không cần ba danh mục.

### KiotViet đã làm sẵn phần nào (kiểm tra trực tiếp 06/12/2026)

Tài khoản `tchc.kiotviet.vn`, anh Linh tự đăng nhập, Claude chỉ đọc.

**Danh mục: 348 món, 4 nhóm** — VPP 133, DCHC 122, BM 92, Nước uống 1 (anh Linh chốt **bỏ nhóm Nước uống**). Trường có sẵn: Mã hàng, Tên, Nhóm hàng, ĐVT, Giá bán, Giá vốn, Giá mua gần nhất, Tồn kho. Nhóm hàng trong KiotViet trùng y hệt cột NHÓM trên Giấy đề nghị giấy.

Mã hàng có hai hệ: phần lớn là mã có nghĩa `XX##_<nhóm>` (SO08_B, GI04_V, BO16_D — hậu tố B/V/D = BM/VPP/DCHC), các món mới thêm thì KiotViet tự cấp `SP000xxx`.

**Khoa/phòng đặt hàng thẳng trong KiotViet.** Mỗi khoa là một *khách hàng* (13 bản ghi cho 11 đơn vị — **KHTH và CĐHA bị trùng hai bản ghi**); đơn đăng ký hằng tháng là một *Đơn đặt hàng*. Tháng 12/2026: 26 phiếu tạm, lập ngày 03/12, của 10 đơn vị.

**Báo cáo → Đặt hàng → kiểu hiển thị "Báo cáo"** cho ra đúng bảng tổng hợp gửi đối tác: *Báo cáo đặt hàng theo hàng hóa* — Mã hàng, Tên hàng, SL đặt, Giá trị hàng đặt, có dòng tổng (kỳ 30/11–06/12: 62 mặt hàng, 5.578 SL, 25.887.200 đ). Có tuỳ chọn **Gộp hàng hóa cùng loại** và **Gộp theo nhóm hàng** (tách VPP/DCHC/BM thành ba bảng), và nút xuất/in.

**Kho hàng → Xuất dùng nội bộ** là chỗ cấp phát.

**Quy trình anh Linh mô tả**: khoa lên đơn → văn phòng chờ đủ rồi gom phiếu ra mẫu tổng hợp → gửi đối tác → đối tác trả bảng báo giá, chỉnh giá nếu cần → in một loạt, khoa lên nhận.

**QUYẾT ĐỊNH của anh Linh (06/12): BỎ KiotViet, app thay thế hoàn toàn.** Anh em sẽ vào app đặt hàng y như đang làm trên KiotViet. Nên app phải làm **đủ cả hai phần**: mọi thứ KiotViet đang làm (danh mục, khoa đặt hàng, bảng tổng hợp gửi đối tác, chỉnh giá theo báo giá, phiếu cấp phát) **cộng** phần KiotViet không có (định mức theo khoa, tờ trình duyệt chi có tỉ lệ hai khối, Giấy đề nghị thanh toán Mẫu 05-TT, ghi vào bảng cân đối `định mức VPP_DCHC_BM`).

**Phải lấy dữ liệu ra TRƯỚC khi ngừng KiotViet**: danh mục 348 món (mã, tên, nhóm, ĐVT, giá), 13 bản ghi khách hàng, và lịch sử đặt hàng. Mất quyền đăng nhập là mất hết.

**Tồn kho: KiotViet đang âm nặng** (tổng −274.821, nhiều món −300, −3.700) — nghĩa là không ai làm nhập kho, chỉ xuất. Thực tế đúng với hồ sơ tháng 11: mua đúng số khoa đăng ký, hàng về phát hết, không trữ. **Anh Linh xác nhận 06/12: "mua về phát luôn, không trữ kho".** Vậy app **KHÔNG làm mô-đun kho** — không nhập kho, không tồn, không kiểm kho. Cột tồn kho trong tệp danh mục xuất ra chỉ là di sản KiotViet, bỏ khi nạp vào app. Hệ quả: số lượng mua = số lượng khoa đăng ký (sau khi duyệt), và số lượng cấp phát = số lượng mua; lệch nhau chỉ khi đối tác giao thiếu, và chỗ lệch đó ghi ngay trên bảng giao nhận.

**Đã lấy danh mục ra khỏi KiotViet (06/12)**: `data/vpp/danh_muc_kiotviet_20261206.csv`, 348 dòng, cột `ma;ten;nhom;dvt;gia_ban;gia_von;gia_mua_gan_nhat;ton_kho;dang_dung;ngay_tao`. Nút "Xuất file" của KiotViet không mở hộp thoại nên lấy thẳng từ dataSource của bảng.

**LỖI GIÁ NẶNG phải sửa trước khi nạp**: `SP000127` *Giấy khám sức khỏe dưới 6 tuổi (tờ)* ghi **848.000 đ/tờ**, trong khi `SP000128` cùng tên ghi 848 đ/tờ — sai gấp 1.000 lần. SP000127 tồn −100, tức đã xuất 100 tờ ở giá đó (≈84,8 triệu ảo).

**10 cặp trùng tên**, 7 cặp lệch giá: Thun lớn 65.000/60.000 · Đèn pin 125.000/115.000 · Kẹp bướm 51mm 42.000/45.000 · Sổ giao ban trực 75.000/0 · Sổ biên bản hội chẩn 75.000/0 · Giấy xác nhận thương tích 550/0 · Giấy khám SK dưới 6 tuổi (ở trên). Phải gộp, giữ một mã.

**Ba chỗ dữ liệu cần dọn**:
1. **57 món chưa có giá** (BM 26, DCHC 24, VPP 6) — phần lớn là sổ của BM.
2. **ĐVT viết lộn xộn**: bịch/Bịch, cái/Cái, xấp/Xấp, cây/Cây, ram/Ram, bộ/Bộ; riêng "xấp" có ba cách viết **xấp / sấp / sắp**.
3. **64 món có giá bán khác giá mua gần nhất** — app phải lấy **giá mua** làm gốc, không lấy giá bán.

### Định mức (bảng `định mức VPP_DCHC_BM`, Drive id `1WGuXfi8yjVONPWWSMT2nQHrl87i9CQIxwN3HlWwndnE`, tab "2026" = gid 621346969)

Định mức tháng 2026, ĐVT nghìn đồng, tổng **VPP 8.000 · DCHC 6.669 · BM 5.000**:
KHTH 384/67/250 · (dòng không tên) 96/0/0 · TCHC 1.040/967/0 · TCKT 1.600/167/75 · Nội 480/1.367/275 · Ngoại 320/467/200 · Sản 400/500/200 · Nhi 320/467/200 · HSCC 880/1.000/1.300 · Khám bệnh 880/467/650 · YHCT 240/333/50 · YTCĐ 160/200/0 · Dược 640/267/0 · CĐHA 560/400/1.800.

Bảng này là nơi ba tờ trình chảy về: tháng 11 ghi đúng 11.437,0 / 8.137,0 / 11.072,6, và dòng %VP–%KB ra đúng 41,72% – 58,28% của tờ trình VPP. App ghi được vào đây là khép vòng.

**Thực hiện 11 tháng so kế hoạch năm**: VPP 106.731 / KH 96.000 (+11%); DCHC 83.224 / 80.000 (+4%); BM 139.347 / KH thật 130.000 (+7% — xem đính chính về sổ khám bệnh ở dưới). Định mức BM trong tab 2026 chỉ 5.000/tháng là vì nó **không gồm sổ khám bệnh**; phải cộng dòng kế hoạch sổ KB vào trước khi bật cảnh báo vượt định mức.

**Vì sao vượt — tính lại 06/12 từ tab 2026** (`data/vpp/dinh_muc_2026_vs_thuc_te.csv`, so định mức tháng với bình quân thực 11 tháng, nghìn đồng):

| | định mức | bình quân thực | lệch |
|---|---|---|---|
| VPP | 7.904 | 9.789 | +24% |
| DCHC | 6.669 | 7.731 | +16% |
| BM | 5.000 | 15.715 | xem đính chính dưới |

**ĐÍNH CHÍNH 06/12 — BM KHÔNG vượt 132%, chỉ vượt 7%.** Anh Linh chỉ ra: **sổ khám bệnh có kế hoạch riêng, theo dõi ở tab riêng** (`2024_sổ khám bệnh`, `2025_sổ khám bệnh`): kế hoạch **70.000 nghìn/năm**, thực chi 59.950 (2024) và 56.696 (2025); chân tab 2026 cũng ghi "Tổng số tiền mua sổ KB năm 24: 59.950 · năm 25: 75.000". Vậy kế hoạch BM thật = 60.000 (biểu mẫu) + 70.000 (sổ KB) = **130.000**, thực 11 tháng 139.347 → **+7%**, không phải +132%.

Dòng BM của TCKT (bình quân 4.836/tháng) chính là sổ khám bệnh — 1.200 cuốn × 3.900 = 4,68 triệu/tháng — và nó đã có kế hoạch riêng, nên không phải khoản chi ngoài dự toán.

**SỔ KHÁM BỆNH KHÔNG PHẢI HAO PHÍ — anh Linh chốt 06/12**: "bỏ vốn có 3k nhưng thu về là 5k nên không thể nào tính là hao phí như những cái khác được". Đây là **hàng bán lại cho bệnh nhân**, mua 3.900 bán 5.000, lãi 1.100/cuốn (≈1,3 triệu/tháng ở mức 1.200 cuốn). Vì vậy:
- Tách thành **danh mục riêng để theo dõi**, không tính vào định mức hao phí của khoa nào.
- Theo dõi đủ cặp **mua / bán**, không chỉ mua — khác hẳn mọi món còn lại.
- `vpp_danh_muc` cần cờ `ban_lai` (hàng bán lại) phân biệt với hàng tiêu hao.
- Lưu ý dữ liệu: trong KiotViet `SO08_B` đang để **giá bán 3.900 = giá vốn**, chưa ghi giá bán thật 5.000.

**Rà toàn bộ các loại sổ (06/12)** — KiotViet không ghi nhận bán hàng gì (doanh thu 0, không hoá đơn), nên phải suy từ khối lượng đã xuất: Sổ khám bệnh 45.800 · Sổ khám sức khỏe 3.580 · Sổ khám sức khoẻ định kỳ 2.487 · Sổ khám sức khỏe ô tô 100; còn lại chỉ 2–27 cuốn (sổ ghi chép của khoa, dù giá 75.000/cuốn).

Anh Linh chốt:
- **`SP000088` Sổ khám sức khỏe — BỎ khỏi danh mục.**
- **`SO11_B` Sổ khám sức khoẻ định kỳ — là hàng bán lại**, bán cho doanh nghiệp **5.000/cuốn**. Đánh cờ `ban_lai` như sổ khám bệnh.
- Các sổ còn lại là hàng tiêu hao bình thường.

**Anh Linh giải thích 06/12 — `SO11_B` là món đã ngừng**: trước đây KSK định kỳ in thành **cuốn sổ** (7.500/cuốn), nay chuyển sang dùng **tờ giấy KSK cho người đủ 18–60 tuổi**, giá mua **≈800 đ/tờ** (KiotViet ghi 848 = 800 + thuế), **bán cho khách 5.000/tờ** → lãi ≈4.150/tờ. Vậy không có chuyện lỗ; con số 7.500 chỉ là di sản của cuốn sổ cũ.
- `SO11_B` Sổ khám sức khoẻ định kỳ: **đánh dấu ngừng dùng**, giữ lại cho lịch sử, không xoá.
- Món đang dùng là **giấy KSK 18–60**, cờ `ban_lai`, giá bán 5.000.

**CẢ HỌ GIẤY KHÁM SỨC KHỎE LÀ MỘT DÒNG DOANH THU, KHÔNG PHẢI HAO PHÍ** — 16 mã, hơn 46.000 tờ đã xuất:

| Mã | Tên | Giá mua | Đã xuất |
|---|---|---|---|
| GI05_B | Giấy KSK xin việc (tờ) | **0** | 18.120 |
| GI06_B | Giấy KSK lái xe (tờ) | 848 | 6.750 |
| SP000116 | Giấy KSK (tờ) | 550 | 4.600 |
| SP000112 | Giấy KSK bố trí làm việc (tờ) | 848 | 4.300 |
| SP000122 | Giấy KSK từ 18 đến dưới 60 tuổi (tờ) | 848 | 3.700 |
| SP000088 | Sổ KSK (cuốn) | 4.560 | 3.580 — **anh Linh chốt BỎ** |
| SO11_B | Sổ KSK định kỳ (cuốn) | 7.500 | 2.487 — **ngừng dùng** |
| SP000119 | Giấy KSK nghề nghiệp (tờ) | 848 | 1.100 |
| SP000123 | Giấy KSK lái xe định kỳ (tờ) | 2.000 | 1.000 |
| SP000124 | Giấy KSK từ 6–18 tuổi (tờ) | 2.000 | 300 |
| SP000127 | Giấy KSK dưới 6 tuổi (tờ) | **848.000 (lỗi)** | 100 |
| SP000125 | Giấy KSK người cao tuổi (tờ) | 2.000 | 100 |
| SP000106 | Sổ KSK ô tô | 4.700 | 100 |
| SP000128 / SP000126 / PH04_B | (bản trùng, chưa xuất) | 848 / 2.000 / 750 | 0 |

**Anh Linh chốt 06/12**: "đa số mấy này bán rồi, nên gom giá lại thôi, sau này cần thiết tui update lại giá, còn giờ gom danh mục thôi, đừng lo các khoản đã chi hay doanh thu, mấy này kế toán nó ghi nhận doanh thu hết rồi." → **Không làm phần doanh thu/lãi lỗ trong app**, kế toán đã ghi nhận. App chỉ cần cờ `ban_lai` để tách khỏi rổ hao phí khi tính định mức.

### Danh mục đã gom (06/12) — `data/vpp/danh_muc_app.csv`

348 → **329 món còn dùng** (VPP 132 · DCHC 120 · BM 77), 19 món loại ra. Mỗi dòng có cột `ghi_chu` ghi đúng chỗ đã đụng, không sửa ngầm.

Đã làm:
- Bỏ nhóm **Nước uống** (1 món) và **`SP000088` Sổ khám sức khỏe** theo chỉ đạo; **`SO11_B`** đánh dấu ngừng dùng.
- Gộp **11 cặp trùng tên**: giữ mã có khối lượng xuất lớn hơn, mã còn lại cho `dang_dung=0` và ghi rõ gộp vào mã nào. Danh sách: Thun lớn · Giấy KSK dưới 6 tuổi · Giấy KSK người cao tuổi · Sổ đẻ · Đèn pin · Kẹp bướm 51mm · Sổ giao ban trực · Sổ biên bản hội chẩn · Phiếu nhập kho · Giấy xác nhận thương tích · Bao đựng phimXQ(42x32).
- **Sửa `SP000127` 848.000 → 848** (sai 1.000 lần).
- **Chuẩn hoá ĐVT**: gộp hoa/thường, `sấp`/`sắp`→`xấp`, `500 tờ`/`gram`→`ram`, suy ĐVT từ ngoặc cuối tên khi ô trống. Còn **25 đơn vị**.
- Đánh cờ `ban_lai` cho **12 món** họ giấy/sổ khám sức khỏe.
- `GI05_B` tạm gán giá **848** theo các tờ KSK cùng loại, ghi rõ CẦN XÁC MINH.

- **Bỏ 5 món BM nay tự in bằng máy photo** (anh Linh chốt 06/12): Phiếu Xquang Tân Biên · Phiếu sinh hóa · Sổ KSK ô tô · Xét nghiệm ma túy Tân Biên · Xét nghiệm sinh hóa Tân Biên.
- **ĐVT anh Linh bổ sung cho 8 món còn lại**: bọc có quai → kg; bìa (4 món) → cái; bút xóa kéo → cây; băng keo đóng hàng → cuộn; khay để dụng cụ → cái. **Không còn món nào thiếu ĐVT; còn 24 đơn vị.**

### Ai được thêm món vào danh mục (anh Linh chốt 06/12)

**Khoa chỉ CHỌN hàng có sẵn, không được thêm gì vào danh mục.** Không có món cần thì **báo lên phòng, Thảo nhập** — "chứ không phải họ muốn nhập gì nhập đâu". Màn đăng ký của khoa không có nút thêm món.

Cách khoa báo: **nhắn Zalo như hiện nay, app không dính vào** (anh Linh chốt 06/12, "tạm thời cách cũ"). Không làm ô nhắn trong đơn.

Màn thêm món là của TCHC (Thảo), và vẫn cần chốt chặn — vì 11 cặp trùng tên, ba kiểu viết "xấp" và lỗi 848.000 trong KiotViet đều do phía văn phòng tạo ra chứ không phải khoa:
- Gõ tên thì app dò danh mục, nghi trùng thì hiện món cũ để chọn thay vì tạo mới.
- ĐVT **chọn từ danh sách 24**, không gõ tự do.
- Bắt buộc chọn nhóm VPP / DCHC / BM.
- Mã **app tự sinh** theo quy tắc `XX##_<nhóm>` (BU17_V, BO17_D), không ai gõ tay — hết cảnh `SP000131` lẫn `8935276461243`.
- Giá để trống được, điền khi có báo giá.

Còn chờ anh Linh: **51 món chưa có giá** (BM 22 · DCHC 23 · VPP 6) — điền dần khi có báo giá, không chặn việc dựng app.

**BÀI HỌC (lần thứ hai cùng một kiểu lỗi, sau vụ "lệch 496 m³ nước")**: trước khi tuyên bố một khoản vượt kế hoạch, phải kiểm xem khoản đó có dòng kế hoạch riêng ở chỗ khác không. Sổ sách của anh Linh có nhiều tab phụ; so một con số thực chi với một con số kế hoạch cùng tab là chưa đủ.

TCHC cũng vượt cả ba nhóm vì lý do đó: VPP 1.870 / ĐM 1.040, DCHC 1.896 / ĐM 967.

**Hệ quả thiết kế quan trọng**: định mức theo khoa chỉ đúng với **hàng khoa tự dùng**. Hàng **mua chung toàn viện** (sổ khám bệnh, bìa bệnh án, bao phim, hoá chất vệ sinh dùng chung…) phải tách thành một loại riêng, không tính vào định mức khoa nào. Không tách thì cảnh báo vượt định mức sẽ nổ ở TCHC và TCKT mỗi tháng và thành vô nghĩa, còn các khoa thật sự vượt thì chìm mất.

Các khoa thật sự vượt phần tự dùng: HSCC (VPP 1.195/880, DCHC 1.180/1.000, BM 2.171/1.300), Khám bệnh (VPP 1.283/880, BM 1.166/650), Dược (VPP 795/640, DCHC 512/267), CĐHA (VPP 657/560, BM 2.171/1.800).

Định mức còn 14 đơn vị trong khi phiếu cấp phát chỉ 11 tổ (YHCT + YTCĐ đã gộp vào Khám bệnh) — chờ anh Linh chốt gộp hay giữ riêng.

### Thiết kế đề xuất (chưa làm)

Tham số anh Linh đã chốt: chu kỳ **hằng tháng**, định mức **theo số tiền** cho từng khoa, **mỗi kỳ phải lấy báo giá**.

Bảng dữ liệu:

- `vpp_danh_muc` — ma_hang, ten_hang, nhom (VPP/DCHC/BM), dvt, don_gia_gan_nhat, ncc_gan_nhat, dang_dung
- `vpp_to` — ma_to 1..11, ten, khoi (VP | KHOA)
- `vpp_han_muc` — to, nhom, so_tien_thang
- `vpp_ky` — thang, han_dang_ky, trang_thai (mở → khoá → đã duyệt → đã thanh toán)
- `vpp_dang_ky` — ky, to, ma_hang, so_luong, ghi_chu (đúng cột Giấy đề nghị)
- `vpp_bao_gia` — ky, nhom, ncc, ma_hang, don_gia, **nguon** (`ke_thua` = bê từ kỳ trước | `sua` = nhân viên gõ mới), nguoi_sua, sua_luc. Mở kỳ mới là app chép nguyên bảng giá kỳ trước sang với `nguon='ke_thua'`; ô nào nhân viên gõ đè thì chuyển sang `sua`. Nhờ cột này mới trả lời được "tháng nào món này đổi giá, ai sửa".
- `vpp_cap_phat` — ky, to, ma_hang, so_luong_cap, don_gia, thanh_tien, ten_nguoi_nhan (v222a: trước là nguoi_nhan)

Luồng trong app:

1. Khoa mở "Đăng ký tháng N", chọn từ danh mục, nhập SL. App nhân với đơn giá kỳ trước để cảnh báo vượt hạn mức. Trưởng khoa duyệt, **rồi Phòng TCHC duyệt** — anh Linh nêu rõ 06/12: "các khoa họ lên rồi sau đó phòng tổ chức duyệt rồi mới đặt". Hai cấp duyệt, TCHC là cấp cuối trước khi gom đơn.
2. Văn phòng "Khoá kỳ" → app gộp theo nhóm, xuất 3 bảng tổng hợp gửi NCC xin báo giá.
3. **Báo giá: app bày sẵn giá kỳ trước, nhân viên chỉ sửa món nào đổi giá** (anh Linh chốt 06/12 — giá rất ít khi đổi, mỗi kỳ thường chỉ 1–2 món). Món không sửa thì giữ nguyên giá cũ, không bắt gõ lại cả bảng. Món mới chưa từng mua thì ô giá để trống, bắt buộc nhập. App đánh dấu món vừa đổi giá kèm chênh lệch so với kỳ trước, và ghi lại ai sửa, sửa lúc nào. Xong → tính thành tiền, xuất **tờ trình** đã có số tiền và tỉ lệ phân bổ hai khối.
4. Hàng về → app in **phiếu cấp phát từng tổ** và **bảng giao nhận**.
5. Ký nhận xong → app xuất **Giấy đề nghị thanh toán Mẫu 05-TT** theo hóa đơn thực.

Việc app làm được mà sổ giấy không: đối chiếu SL đăng ký với SL thực cấp theo tổ; biểu đồ tiêu hao 12 tháng để đặt hạn mức năm sau; cảnh báo đơn giá kỳ này cao hơn kỳ trước; số tiền ba nhóm tự chảy vào báo cáo chi phí tháng gửi công ty mẹ.

Còn chờ anh Linh: file mẫu ba loại phiếu (Word/Excel), danh mục hàng, hạn mức từng tổ, hạn đăng ký hằng tháng, ai được đăng ký thay cho khoa.

## v116 – Đặt văn phòng phẩm: đợt 1 đã chạy (06/12/2026)

**Cơ sở dữ liệu** (`supabase/sql/vpp.sql`, 2 migration): 9 bảng `vpp_*` + RLS đầy đủ.
- `vpp_danh_muc` **329 món** (VPP 132 · DCHC 120 · BM 77), `dvt` là **khoá ngoại tới `vpp_dvt`** nên không ai gõ được đơn vị lạ; trigger sinh cột `kd` để tra không dấu.
- `vpp_khoa` 11 tổ kèm khối VP/KHOA; `vpp_han_muc` 33 dòng năm 2026, tổng **19.573.000 đ/tháng** — khớp đúng tổng bảng cân đối.
- **Hạn mức Khám bệnh = Khám bệnh + YHCT + YTCĐ** (1.280/1.000/700) vì ba khoa đã gộp làm một; giữ nguyên tổng toàn viện.
- **Kỳ đầu chạy app là 01/2027**, hạn đăng ký 05/01. Tháng 12/2026 để KiotViet chạy nốt, khỏi nhập hai nơi.
- **Không có bảng kho** — bài kiểm thử chặn luôn việc lỡ tay thêm cột tồn kho.

**RPC**: `vpp_tinh_hinh` (tình hình 11 khoa), `vpp_tong_hop` (gom theo mặt hàng, chỉ đơn đã duyệt), `vpp_phan_bo` (tỉ lệ hai khối cho tờ trình), `vpp_mo_ky` (mở kỳ + chép giá kỳ trước), `vpp_dat_gia` (sửa giá, ghi người sửa, cập nhật giá gần nhất trong danh mục), `vpp_bang_gia` (bảng giá kèm giá kỳ trước).

**Màn hình** (`vpp.js`, nút trong tab Tôi):
- **📦 Đặt văn phòng phẩm** — ai cũng vào được. Khoa tìm hàng (gõ không dấu), bấm Thêm, sửa SL ngay trên bảng. Mỗi nhóm hiện cộng tiền và hạn mức tháng, vượt thì cảnh báo nhưng **vẫn gửi được** (phòng hỏi lý do sau). **Chỉ trưởng khoa thấy nút "Gửi đơn lên phòng"**; người khác nhập xong thì báo trưởng khoa. Không có đường thêm món mới — thiếu món thì nhắn Zalo cho phòng.
- **🗂 Quản lý kỳ đặt hàng** (TCHC/quản trị) — chọn kỳ, thấy 11 khoa với trạng thái và tiền tạm tính, bấm một dòng để xem chi tiết đơn rồi Duyệt hoặc Trả lại (**bắt buộc ghi lý do**). Khoá kỳ thì ra **bảng tổng hợp tách ba nhóm**, có nút sao chép dán thẳng vào Excel. Khoá khi còn đơn chờ duyệt thì cảnh báo trước.
- **🏷 Bảng giá theo kỳ** (TCHC/quản trị) — giá bày sẵn theo kỳ trước, cột "Giá kỳ trước" và cột "Chênh" bên cạnh, lọc "chỉ hiện món đã đổi giá kỳ này".

**Kiểm thử**: `tests/vpp.test.js` **51 mục** (tổng bộ app **398 mục, tất cả đạt**) + `kiem_thu_vpp()` **6 mục** nối vào bộ chạy đêm 03:30 (V1 khoa chỉ xem đơn của mình · V2 đơn đã gửi không sửa được · V3 ĐVT là danh sách đóng · V4 danh mục có hàng · V5 mọi khoa đủ hạn mức · V6 có hàm sửa giá ghi người sửa). Đã mở trang thật trên GitHub Pages: không lỗi console, `window.VPP` đăng ký đủ 4 hàm.

**Chưa làm (đợt 2)**: tờ trình duyệt chi, phiếu cấp phát và giấy đề nghị theo mẫu BV, Giấy đề nghị thanh toán Mẫu 05-TT, ghi số vào bảng cân đối `định mức VPP_DCHC_BM`, biểu đồ tiêu hao 12 tháng.

**Lưu ý**: chạy `kiem_thu_va_bao()` tay lúc 13:4x ngày 06/12 nên quản trị có một thông báo "2 lỗi". Trong đó **S2 "sao lưu phủ hết bảng" (45/54) là đỏ giả** — bản sao lưu đêm 05/12 chạy trước khi có 9 bảng VPP; hàm `sao-luu` liệt kê bảng động nên bản 03:00 đêm nay sẽ đủ 54/54 và S2 tự xanh lại. Còn S4 (SaoLuu.gs) vẫn là lỗi thật.

### v117 – In giấy đề nghị cho khoa, tách ba tờ (06/12/2026)

Anh Linh: *"chứng từ ở khoa vẫn phải có, họ lên app chọn, xong nhấn in là ra file in như bình thường, lúc in cũng tách làm 3 nhóm cho họ in."*

Nút **🖨 In giấy đề nghị (tách 3 nhóm)** trong màn đăng ký của khoa. Bấm là ra hộp in của trình duyệt, **mỗi nhóm một tờ A4 dọc** (nhóm nào không có hàng thì không in tờ đó), in giấy hoặc Lưu thành PDF đều được.

Tờ in dựng đúng mẫu đang dùng: dòng **BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG** · **KHOA/ PHÒNG: …** · **TỔ n** · tiêu đề **GIẤY ĐỀ NGHỊ CUNG CẤP \<TÊN NHÓM\> THÁNG m / yyyy** · bảng 6 cột **STT · TÊN HÀNG · NHÓM · ĐVT · SL · GHI CHÚ** · dòng *Dầu Tiếng, ngày … tháng … năm …* · hai chỗ ký **Phòng TCHC** và **Trưởng khoa/phòng**.

**Tên người ký lấy từ CSDL, không viết cứng** (`vpp_nguoi_ky`): bên trái là trưởng phòng TCHC; bên phải là **người đã bấm gửi đơn**, chưa gửi thì để trống. Không đoán theo vai trò vì nhiều khoa có cả bác sĩ trưởng khoa lẫn điều dưỡng trưởng, mà trên hồ sơ tháng 11 phần lớn là **điều dưỡng trưởng ký**.

Kỹ thuật: dựng HTML vào `#vinra`, gắn `body.dang-in` rồi `window.print()`. CSS in nằm cuối `style.css` — `@page A4 portrait`, lề 15mm, Times New Roman 13pt, `page-break-after:always` mỗi tờ, `thead{display:table-header-group}` để bảng dài sang trang vẫn lặp dòng tiêu đề, và ẩn toàn bộ giao diện app khi in.

**Hai lỗi bắt được khi dựng thử bản in thật** (playwright → PDF → ảnh, xem bằng mắt):
1. Nền xám xanh của app in ra theo — phải ép `background:#fff` và xoá lề/padding của `html,body` khi in.
2. Bảng tràn quá lề phải — thêm `table-layout:fixed`, `box-sizing:border-box` và `overflow-wrap:anywhere` cho ô.

**Không dùng `text-transform:uppercase`**: chữ hoa viết thẳng trong chuỗi, vì bài kiểm thử `giao_dien_chuan` cấm thuộc tính đó trên toàn bộ style.css (dấu hiệu thiết kế rập khuôn). Cấm đúng — văn bản hành chính vốn đã viết hoa sẵn ở nguồn, không cần CSS ép.

Kiểm thử `tests/vpp.test.js` lên **66 mục**; toàn bộ bộ app **413 mục, tất cả đạt**.

### v118 – Logo, bỏ tên bên khoa, thêm mẫu phiếu cấp phát (06/12/2026)

Anh Linh: *"bên chỗ trưởng khoa phòng bỏ đi, chỗ đó họ sẽ có người ký thay hoặc điều dưỡng trưởng… thêm logo vào, sẵn làm luôn mẫu in còn lại, hình như là mẫu phiếu xuất kho."*

**Giấy đề nghị**: thêm **logo DRC** góc phải trên; **bỏ tên in sẵn bên "Trưởng khoa/phòng"**, để trống cho người ký thay hoặc điều dưỡng trưởng. Bên "Phòng TCHC" giữ tên lấy từ CSDL.

**Phiếu cấp phát** (mẫu phiếu xuất kho) — nút **🖨 In phiếu cấp phát (từng tổ, từng nhóm)** trên màn quản lý kỳ, hiện khi kỳ đã khoá. **Mỗi tổ mỗi nhóm một tờ** đúng như hồ sơ tháng 11 (Tổ 1 có phiếu VPP riêng, phiếu DCHC riêng, số tiền khác nhau). Tờ gồm: CÔNG TY CAO SU DẦU TIẾNG · BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG · TỔ n · **PHIẾU CẤP PHÁT** · *Đối tượng xuất: \<khoa\> — \<nhóm\>* · bảng 6 cột **STT · Tên hàng và quy cách phẩm chất · Đơn vị tính · Số lượng · Giá đơn vị · Thành tiền** · dòng **Cộng** · *- Cộng thành tiền (viết bằng chữ)* · ngày tháng · **bốn chỗ ký: PTCHC · NGƯỜI NHẬN CẤP PHÁT · NGƯỜI CẤP PHÁT · NGƯỜI LẬP PHIẾU**.

Người ký: **chỉ PTCHC in sẵn tên** (lấy từ CSDL). **Ba ô còn lại để trống** — anh Linh chốt 06/12: "ai phát thì người đó đóng dấu, ai in thì tự ký tên đóng dấu". Không in sẵn tên người đang đăng nhập. RPC `vpp_phieu_cap_phat(p_ky)` chỉ lấy đơn đã duyệt — không có kho nên số cấp phát = số duyệt.

**Hàm `docSo()` đọc số thành chữ** cho dòng tiền bằng chữ. Quy tắc: 1 sau "mươi" → **mốt**, 4 sau "mươi" → **tư**, 5 sau "mười/mươi" → **lăm**, nhóm sau có số mà trăm bằng 0 → **"không trăm lẻ"**, kết thúc bằng **"đồng chẵn"**. Kiểm chứng bằng **đúng số trên phiếu giấy tháng 11**: 1.941.000 → *Một triệu chín trăm bốn mươi mốt nghìn đồng chẵn*. **17 ca kiểm thử** chạy thẳng hàm trong `vpp.js`, không chép lại sang bài test.

> Lưu ý: 24 đọc là "hai mươi **tư**" (cách viết chuẩn của kế toán), không phải "hai mươi bốn". Nếu phòng muốn đổi thì sửa một dòng trong `baSo()`.

**Giữ nguyên các dòng kẻ chấm vô nghĩa?** Mẫu giấy gốc có "Căn cứ vào số… / Xuất kho… / Mang giấy CMT số… / Nhận xuất tại kho…" — di sản của mẫu phiếu xuất kho, trên bản scan đều để trống. Bản in của app **bỏ hẳn mấy dòng này** vì bệnh viện không có kho. Nếu kế toán cần giữ cho đúng mẫu cũ thì báo, thêm lại dễ.

Dựng thử bản in thật (playwright → PDF → ảnh) cho cả hai mẫu, xem bằng mắt rồi mới chốt. Kiểm thử `tests/vpp.test.js` lên **96 mục**; toàn bộ **443 mục, tất cả đạt**.

### v120 – Đổi tên "Vật tư", đưa ra thanh điều hướng, phân quyền, danh mục cho Thảo (06/12/2026)

Anh Linh: *"điều dưỡng trưởng khoa sẽ thấy menu này, nên sửa lại tên… để ghi vầy họ tưởng là vpp không đó, bỏ các chú thích mang tính máy móc luôn… menu này chỉ đặt trong phần tôi? có thể mang ra ngoài không? riêng danh mục tui với Thảo thấy."*

**Đổi tên**: "Đặt văn phòng phẩm" → **Vật tư**. Tiêu đề màn ghi rõ *Vật tư tháng N/YYYY*. Tên cũ làm người ta tưởng chỉ có văn phòng phẩm, trong khi gồm cả dụng cụ hành chính và biểu mẫu.

**Ra thanh điều hướng**: thêm tab **Vật tư** (biểu tượng thùng hàng) giữa Trực và Tin, thay cho nút chôn trong tab Tôi. Thanh điều hướng giờ 8 nút ở trường hợp nhiều nhất (trưởng khoa) — đã dựng thử ở bề ngang 380px, chữ vẫn đọc được, không bị cắt.

**Phân quyền**:
| Màn | Ai thấy |
|---|---|
| Vật tư (đăng ký) | trưởng khoa **gồm điều dưỡng trưởng** (`vai_tro='truong_khoa'`), TCHC, BGĐ, quản trị, người nhập TC |
| Quản lý kỳ · Bảng giá · **Danh mục** | TCHC, quản trị, **người nhập TC** |

`la_tchc()` nay **gồm cả `nhap_tc`** — Thảo là `vai_tro='nhan_vien'`, `nhap_tc=true`, trước đó không vào được. Vào thẳng bằng `#vt` mà không đủ quyền thì bị đẩy về màn Việc, không chỉ ẩn nút.

**Màn Danh mục vật tư** (`window.VPP.dm`) cho Linh và Thảo: tìm, bật/tắt món, và **thêm món** qua RPC `vpp_them_mon` — **mã do máy sinh theo đúng quy ước cũ** `XX##_<nhóm>` (Bút… VPP → `BU17_V`, Bọc rác tím → `BO17_D`, Phiếu siêu âm tim → `PH18_B`, tiền tố mới → `OC01_D`), ĐVT và nhóm **chọn từ danh sách**, không ô nào gõ mã. Trùng tên trong cùng nhóm thì chặn và hỏi lại ("Vẫn thêm"). Món mới tự có mặt trong bảng giá của mọi kỳ đang mở.

**Bỏ chú thích máy móc** trên toàn bộ màn vật tư — "Tìm và bấm món ở khung bên", "Nhập xong rồi báo trưởng khoa", "gõ không dấu cũng ra", "Bấm một dòng để xem chi tiết", "gõ rõ hơn để thu hẹp"… Bài kiểm thử quét để chúng không quay lại.

**Lỗi bắt được**: lần chèn đầu, dòng `const vt=…` rơi **vào trong template literal** nên thành chữ HTML, `${vt?…}` không có biến → `vt is not defined`, ba bài kiểm thử giao diện đỏ ngay. Đã chuyển lên cạnh `const lanh=`. Bài kiểm thử playwright bắt được là nhờ nó mở trang thật chứ không chỉ đọc mã.

`tests/vpp.test.js` lên **118 mục**; toàn bộ **465 mục, tất cả đạt**.

### v121 – Nhãn nút gọn lại, và CẢNH BÁO VƯỢT ĐỊNH MỨC cho phòng (06/12/2026)

Anh Linh: *"nút in thì 1 chữ In thôi… nút gửi thì chỉ ghi chữ Gửi… khoa lên lố hơn định mức, bồ có thông báo không?"* → *"theo tui thì cảnh báo cho Thảo luôn đi, chứ vầy cũng khó làm, vượt tăng cao quá sếp mắng đấy."*

**Nhãn nút**: "🖨 In giấy đề nghị (tách 3 nhóm)" → **In**; "Gửi đơn lên phòng" → **Gửi**; "🖨 In phiếu cấp phát (từng tổ, từng nhóm)" → **In phiếu cấp phát**.

**Lỗ hổng đã vá**: trước đó chỉ KHOA thấy mình vượt lúc nhập; PHÒNG mở ra duyệt thì không có gì báo, phải tự nhớ định mức của 11 khoa × 3 nhóm. Nay:
- `vpp_tinh_hinh()` trả thêm **`vuot`** và **`chi_tiet_vuot`**; danh sách 11 khoa có **cột Vượt** in đỏ, ghi rõ *"VPP +320.000, BM +1.100.000"*.
- Đầu màn quản lý kỳ: *"N khoa vượt định mức, tổng vượt X đ"*.
- Mở chi tiết đơn vẫn nhắc lại phần vượt ngay trên đầu.
- Bên khoa, dòng cảnh báo nói thẳng **"phòng sẽ thấy khi duyệt"** — không để ai tưởng bấm Gửi là xong.

**Trigger `vpp_bao_vuot`**: khoa bấm Gửi mà có vượt thì **đẩy thông báo ngay cho trưởng phòng TCHC, Thảo và quản trị**, tiêu đề *"📦 KHOA X đăng ký vượt định mức"*. Chỉ bắn khi đơn **chuyển sang** `da_gui` nên mỗi đơn nhiều nhất một lần; không vượt thì im. Ước 2–5 lần/tháng, gửi đúng 2–3 người — hợp với quy tắc cắt thông báo của v106.

**Hai điểm thiết kế đáng giữ:**
1. **Mỗi nhóm một định mức riêng, báo riêng** (sửa ở v122 — xem dưới).
2. **Hàng `mua_chung` không tính vào định mức khoa.** Sổ khám bệnh và các món mua hộ toàn viện đi qua TCKT/TCHC; tính vào thì hai nơi đó tháng nào cũng đỏ và cảnh báo thành vô nghĩa.

`tests/vpp.test.js` **126 mục**; toàn bộ **473 mục, tất cả đạt**.


### v122 – Vượt định mức báo RIÊNG TỪNG NHÓM (06/12/2026)

Anh Linh bác bản v121: *"sai nhé, ko gom cả 3 nhóm, tui chia định mức riêng cho mỗi nhóm, nhóm nào vượt báo nhóm đó."*

Bản v121 **so đúng** theo từng nhóm nhưng **hiện sai**: cộng phần vượt của ba nhóm thành một con số "Vượt" duy nhất. Nhìn vào chỉ biết khoa đó vượt 1,4 triệu, không biết vượt ở đâu — mà định mức thì chia riêng từng nhóm nên con số gộp đó chẳng đối chiếu được với cái gì.

Sửa:
- `vpp_tinh_hinh()` trả **`chi_vpp/hm_vpp`, `chi_dchc/hm_dchc`, `chi_bm/hm_bm`** — không còn cột vượt gộp.
- Danh sách 11 khoa: **ba cột VPP · DCHC · BM**, mỗi ô ghi *chi / định mức*, nhóm nào vượt thì **riêng ô đó đỏ** kèm `+ phần vượt`. Nhóm chưa đặt định mức ghi *"chưa đặt ĐM"* chứ không lặng lẽ coi như không vượt.
- Dòng tổng kết đầu màn tách theo nhóm: *"VPP: 2 khoa vượt 640.000 · DCHC: 1 khoa vượt 180.000"*.
- Chi tiết đơn liệt kê từng nhóm vượt.
- Thông báo đẩy cũng ghi riêng từng nhóm, **dấu chấm ngăn nghìn** đúng quy ước văn bản của phòng (v121 còn dùng dấu phẩy do `to_char` mặc định).

Bài kiểm thử có mục **"KHÔNG còn con số vượt gộp ba nhóm"** quét toàn bộ `vpp.js`, để cách làm cũ không bò lại.

`tests/vpp.test.js` **127 mục**; toàn bộ **474 mục, tất cả đạt**.

### v123 – Anh Linh test và bắt được hai lỗ hổng (06/12/2026)

Anh Linh tự thử: lập đơn cho PHÒNG TCHC kỳ 01/2027 với 10.000.000 tờ phiếu bàn giao (3,63 **tỷ**), 100 cây lau nhà (8 triệu), 100 ram giấy photo (7,5 triệu) — **không có cảnh báo nào**. Hai nguyên nhân độc lập, cả hai đều là lỗi im lặng.

**Lỗ 1 — định mức lưu theo NĂM, kỳ đầu lại là 01/2027.** Tui nạp định mức năm 2026 rồi mở kỳ tháng 01/2027. Hàm so khớp `h.nam = 2027` không có dòng nào → không có gì để so → im. Vá: chép định mức 2026 sang 2027; `vpp_mo_ky()` từ nay **tự chép định mức khi mở kỳ sang năm mới**; bài kiểm thử **V5 đổi từ "năm hiện tại" sang "năm của mọi kỳ đang chạy"** — bản cũ xanh trong khi hệ thống hỏng.

**Lỗ 2 — định mức 0 bị coi là "chưa đặt".** PHÒNG TCHC có định mức BM = 0 (phòng không đăng ký biểu mẫu). Điều kiện `hm>0 && chi>hm` bỏ qua luôn, nên khoản 3,63 tỷ — khoản lớn nhất — không báo. Quy ước đúng đã chốt:

| Giá trị | Nghĩa | Khi chi > 0 |
|---|---|---|
| `NULL` (không có dòng) | chưa đặt định mức | hiện "chưa đặt ĐM", không báo vượt |
| `0` | **không được đăng ký nhóm này** | **vượt toàn bộ** |
| `> 0` | định mức tháng | vượt phần dư |

`vpp_tinh_hinh()` bỏ `coalesce` ở các cột `hm_*` để NULL khác 0. App dùng chung một hàm `coVuotNhom()` cho mọi chỗ, không còn điều kiện rải rác.

**Hai bài kiểm thử CSDL mới**: **V7** canh trigger `vpp_bao_vuot` còn bật; **V8** canh `vpp_tinh_hinh` không coalesce định mức về 0. Cộng V5 sửa lại — ba bài này đều sẽ bắt đúng hai lỗi trên nếu chúng tái diễn.

**Đã chạy lại trigger trên chính đơn thử của anh Linh**: 4 thông báo "📦 PHÒNG TCHC vượt định mức" gửi đi, `push_log` ghi `ok`.

**Nút In và Gửi**: anh Linh — *"gửi xong hiện nút in, vậy mắc gì để nút in và gửi nằm kế nhau?"* Đúng, hai nút cạnh nhau dễ bấm nhầm mà in trước khi gửi cũng vô nghĩa. Nay **đang nhập chỉ có nút Gửi; gửi xong mới hiện nút In**.

**Bài học**: tính năng cảnh báo mà không có dữ liệu nền thì hỏng theo kiểu tệ nhất — không báo lỗi, chỉ im lặng. Mọi điều kiện kiểu "có ngưỡng thì mới so" phải tự hỏi: ngưỡng không có thì sao, ngưỡng bằng 0 thì sao.

`tests/vpp.test.js` **133 mục**; toàn bộ **480 mục, tất cả đạt**.

### v124 – Màn vật tư thoáng ra, bớt chật chội (06/12/2026)

Anh Linh: *"câu từ xem lại, ko cần ghi dài thế đâu, vượt định mức quy định là đc rồi… bồ xem lại toàn bộ các form, thiết kế sao cho dễ nhìn hơn 1 chút, tui có cảm giác nó chật chội quá."*

**Cách rà**: dựng một trang thử (playwright) nạp thẳng `vpp.js` + `style.css` thật với dữ liệu giả, gọi `VPP.ve()` và `VPP.qt()`, chụp ảnh ở 390px và 1240px rồi **nhìn bằng mắt**. Đoán thì không ra; nhìn ảnh mới thấy rõ chỗ hỏng.

**Ba lỗi bố cục nhìn ảnh mới thấy:**
1. **Bảng 6 cột tràn ra ngoài thẻ** trên điện thoại — cột Tình trạng bị cắt mất hẳn, tên khoa bẻ vụn "PHÒNG / KHTH".
2. **Tên hàng bẻ vụn** 4 dòng: "Giấy / photo / Natural / A4" vì cột tên bị ô số lượng và ba cột khác ép.
3. **Trên máy tính màn quản lý kỳ chia đôi** (`.hai`) trong khi nửa phải trống, nên bảng chỉ được 587px trên màn 1144px.

**Sửa:**
- Dưới 700px **bỏ bảng, xếp thành thẻ**. Bảng món của khoa: tên một dòng, dưới là *SL · ĐVT · thành tiền · ✕* trên một dòng. Bảng đơn từng khoa: mỗi khoa một thẻ, ba dòng VPP/DCHC/BM có nhãn.
- Bảng rộng bọc trong `.cuon{overflow-x:auto}` — cuộn trong khung chứ không tràn ra ngoài thẻ.
- Màn quản lý kỳ **bỏ chia đôi**, danh sách khoa chiếm hết bề ngang, chi tiết đơn nằm dưới.
- Bỏ đuôi `(đvt)` trong tên hàng khi đã có cột ĐVT riêng — "Giấy photo Natural A4 (ram)" hiện thành "Giấy photo Natural A4".
- Tăng padding ô bảng 8→10px, thu ô nhập số lượng 5,5em→4,2em, giãn khoảng cách giữa các nhóm.
- Câu cảnh báo rút còn **"Vượt định mức 733.500 đ"**, bỏ vế "— phòng sẽ thấy khi duyệt".

Thêm 6 bài kiểm thử canh bố cục (có ngưỡng 700px, hai kiểu thẻ, khung cuộn, màn quản lý kỳ không chia đôi, câu cảnh báo ngắn). `tests/vpp.test.js` **138 mục**; toàn bộ **485 mục, tất cả đạt**.

### v125 – Lỡ gửi nhầm thì sửa thế nào (06/12/2026)

Anh Linh hỏi: *"lỡ sai, sửa lại kiểu gì? Lỡ gửi làm sao sửa?"* — chỗ hở thật. Trước đó khoa bấm Gửi là **chịu**, muốn sửa phải gọi điện nhờ phòng trả lại, dù phòng chưa hề mở đơn ra xem.

**Đường sửa theo từng trạng thái:**

| Đơn đang ở | Khoa làm gì | Phòng làm gì |
|---|---|---|
| Đang nhập · Phòng trả lại | sửa thẳng trên màn | — |
| **Đã gửi, chờ duyệt** | **bấm "Sửa lại"** → đơn về Đang nhập, sửa rồi gửi lại | hoặc "Trả lại khoa" kèm lý do |
| Đã duyệt | nhờ phòng trả lại (màn hình nói rõ) | "Bỏ duyệt" rồi "Trả lại khoa" |
| Kỳ đã khoá | báo phòng | "Mở lại kỳ" rồi làm như trên |

**Cách làm**: RPC `vpp_thu_hoi(p_don)` — **không nới RLS**. Policy `vpp_dk_sua` vẫn chỉ cho khoa sửa ở `nhap`/`tra_lai`; hàm security definer mở đúng một đường chuyển `da_gui → nhap`, và chặn khi: không phải khoa mình · đã duyệt · kỳ đã khoá. Thu hồi thì xoá luôn `nguoi_gui`/`gui_luc` để lần gửi sau ghi đúng người ký trên giấy đề nghị.

Nút **"Sửa lại"** chỉ hiện khi đơn ở `da_gui` và người xem là trưởng khoa. Đơn đã duyệt thì thay bằng một dòng: *"Phòng đã duyệt. Cần sửa thì nhờ phòng trả lại đơn."*

Lưu ý: thu hồi rồi gửi lại thì **trigger cảnh báo vượt bắn lại một lần nữa** — đúng, vì nội dung đơn đã khác.

Kiểm thử: 5 mục ở `tests/vpp.test.js` (**143 mục**) + **V9** trong bộ chạy đêm canh `vpp_thu_hoi` còn sống và còn chặn khi đã duyệt. Toàn bộ **490 mục, tất cả đạt**.

### v126 – Màn Việc thoáng ra: thanh điều hướng, thẻ chào, bỏ chú thích (07/12/2026)

Anh Linh gửi ảnh màn Việc: *"giao diện này tù túng! bồ nên xem xét và suy nghĩ cách nào đó làm thoáng giao diện đồng thời bỏ bớt các chú thích ko cần thiết."*

**Ba chỗ ăn hết màn hình:**

1. **Thanh điều hướng 9 nút với nhãn chữ.** Mỗi nút cần ~52px cho biểu tượng, 9 nút = 468px trên màn 390px → chữ "Tra cứu" dính "Vật tư", nút + chồng lên "Tin" và "Tôi". Nay **quá 7 nút thì bỏ hẳn nhãn chữ, chỉ còn biểu tượng** (`nav.gon`): 8 nút × 48px = 384px, vừa khít. Nhãn vẫn còn trong DOM cho trình đọc màn hình. Số thông báo chưa đọc tách ra khỏi nhãn để không bị ẩn theo.

2. **Thẻ chào chiếm gần nửa màn đầu** cho ba con số 28px, nhãn "Hạn hôm nay" còn bị xuống hai dòng. Nay gộp thành **một dòng**: *"Chào buổi tối, Linh" / "1 quá hạn · 2 đang mở"*. Số nào bằng 0 thì không hiện. Cao từ ~190px xuống ~70px.

3. **Câu chú thích dài** *"Đang hiện tối đa 6 việc tới hạn sớm nhất trong 3 ngày tới. Còn 1 việc nữa, xem ở bảng bên cạnh."* — hai dòng chữ để nói một điều, lại còn sai trên điện thoại (bảng nằm **dưới**, không phải bên cạnh). Nay chỉ còn **"+1 việc nữa ở bảng dưới"**, và không có việc nào bị giấu thì không hiện gì.

Thêm: việc quá hạn **bỏ nhãn trạng thái "Mới"** — đã có nhãn đỏ "Quá hạn" thì nhãn kia chỉ là nhiễu.

Cách rà vẫn như v124: dựng trang thử nạp `app.js` + `style.css` thật, chụp ở 390px, **đo bề ngang từng nút** rồi nhìn ảnh.

Kiểm thử: 6 mục mới ở `giao_dien_chuan` (**59 mục**) + sửa `ds_viec` cho câu ngắn. Toàn bộ **497 mục, tất cả đạt**.

### v127 – Hướng thiết kế mới: xanh logo chủ đạo, danh sách thay thẻ (07/12/2026)

v126 mới nới ra, anh Linh vẫn thấy chật: *"giao diện, vẫn rất 'chật', tìm giải pháp về giao diện, tui muốn nó có 1 kiểu gì đó chuyên nghiệp hơn."*

Dựng ba hướng mẫu bằng playwright rồi đưa anh chọn:

- **A – Danh sách phẳng:** bỏ thẻ, chỉ còn đường kẻ mảnh, lời chào to, ngày căn phải.
- **B – Thẻ thở:** thẻ không viền, bo 18px, đệm rộng, nhãn trạng thái dạng viên thuốc.
- **C – Sổ công việc:** dải ba con số mảnh, hàng dày đặc có rãnh màu 3px, ngày in đậm căn phải, tiêu đề mục kèm số đếm bên phải.

Anh chọn **trộn A và C**, **giữ dải ba số nhưng nhỏ như C**, và tự gõ thêm yêu cầu về màu: *"Xanh logo vẫn chủ đạo, thiết kế theo hướng y tế nhiều hơn"* — tức bản mẫu nền gần đen (`#0e1613`) là sai hướng.

**Bốn thay đổi:**

1. **Nền tối đổi từ đen pha xanh sang xanh của logo.** `--bg` `#0C1713` → `#06241A`, `--card` → `#0B3326`, `--line` → `#154935`. Nền sáng giữ nguyên `#F2F7F3`. Cả hai vẫn đạt tương phản 4.5:1 ở sáu cặp màu chữ/nền (bộ `giao_dien_chuan` tự chấm).

2. **Một việc là một hàng, không còn là một thẻ.** Thẻ cũ có viền + bóng + lề 10px cho mỗi việc, bốn việc là bốn khối rời. Nay cả danh sách là **một khối**, các hàng ngăn nhau bằng đường kẻ, mỗi hàng chia ba phần: **rãnh màu 3px · nội dung · hạn căn phải**. Dãy nhãn trạng thái chen ngang gộp lại thành **một dòng phụ**: *"Tự giao · Quá hạn"*. Ngày in đậm chữ số đều, giờ nhỏ bên dưới.

3. **Rãnh màu chỉ nói một điều: việc này có cần mình không.** Vàng hổ phách là màu nhấn duy nhất của thương hiệu nên để dành cho **chờ xác nhận**; đang làm là xanh, mới và đã đóng là xám, quá hạn là đỏ. Trước đó "đang làm" ăn màu vàng nên nguyên danh sách vàng khè, mất hết tín hiệu.

4. **Lời chào để trần, dải ba số thành một khối mảnh.** Lời chào bỏ khung thẻ. Dải ba số quay lại (anh yêu cầu giữ) nhưng là **một khối ngăn bằng đường kẻ**, số 21px thay vì 28px, nhãn 11px. Mỗi mục có **tiêu đề riêng** (`Cần làm`, `Việc trong năm`) với số việc nằm bên phải, thay cho các câu chú thích rải rác; ô chọn năm dời lên dòng tiêu đề.

Thêm: ngày tự dựng chuỗi `dd/mm` thay vì `toLocaleDateString` — có máy trả về `05-12`.

Kiểm thử: 9 mục mới ở `giao_dien_chuan`, sửa `ds_viec` cho tên lớp mới. Toàn bộ **520 mục, tất cả đạt**.

### v128 – Giao ra khỏi thanh điều hướng (07/12/2026)

Anh Linh: *"cái giao việc cho nó ra khỏi hàng đi, thiết kế chỗ nào thuận tiện 1 chút."*

**Việc của tôi và việc tôi giao là cùng một danh sách nhìn từ hai phía**, nên không đáng chiếm hai nút ở thanh dưới. Nay là **hai mục chọn ngay đầu màn Việc: *Của tôi · Tôi giao*** — một khối, mục đang xem nổi lên, bấm một cái là đổi. Thanh điều hướng bớt một nút (còn 8 với trưởng khoa có Tra cứu).

- Màn **Tôi giao** nay cũng có **dải ba số của riêng nó** (quá hạn · hạn hôm nay · đang mở trong số việc mình giao) — trước đây chỉ màn Việc mới có, mà người quản lý cần con số này hơn.
- `#giao` vẫn là một tab thật nên liên kết cũ và nút Back của điện thoại không gãy; đang xem *Tôi giao* thì **nút Việc dưới thanh vẫn sáng**.
- Nhân viên thường không thấy hai mục chọn, và vào thẳng `#giao` thì bị đẩy về màn Việc.
- Nút **+** (Giao việc) giữ nguyên — đó là chỗ tạo việc mới, khác với chỗ xem việc đã giao.

**Lỗi của v127 bắt được nhân tiện:** đổi thẻ việc thành hàng (`.vr`) nhưng `gan()` vẫn chỉ tìm `.card[data-id]`, nên **bấm vào hàng việc không mở chi tiết**. Bài kiểm thử cũ không bắt được vì nó bấm vào dòng trong *bảng năm*, không bấm vào hàng việc. Đã sửa và thêm bài canh đúng chỗ đó.

Kiểm thử: 8 mục mới ở `giao_dien_chuan` (**68 mục**), 4 mục mới ở `ds_viec` (**20 mục**). Toàn bộ **528 mục, tất cả đạt**.

## v129 – Người dùng & phân quyền: đưa việc này về tay bệnh viện (07/12/2026)

Anh Linh hỏi: *"sau này nếu như tui ko mua nửa, bồ vẫn quản trị, phân quyền và fix lỗi được đúng ko?"*

Câu trả lời thật là **không** — tui không chạy nền, chỉ làm khi anh mở phiên. Nhưng khi rà để trả lời thì lòi ra chuyện nặng hơn: **app chưa bao giờ có màn phân quyền.** `app.js` không có một dòng nào sửa `vai_tro` hay `la_quan_tri`; từ v1 tới giờ mỗi lần phân quyền đều là gõ SQL thẳng vào CSDL. Tức là **ngay bây giờ** bệnh viện đã phụ thuộc người ngoài cho một việc hành chính bình thường, chứ không phải chuyện tương lai.

### Phân tầng — ba lớp, mỗi lớp một chỗ

| Việc | Làm ở đâu | Vì sao |
|---|---|---|
| Vai trò, các cờ quyền, khoa, chức vụ | app ghi **thẳng vào bảng** `nguoi_dung` | RLS policy `nd_sua_u` vốn đã chỉ cho quản trị ghi — không cần viết thêm gì ở máy chủ |
| Tạo tài khoản · đặt lại mật khẩu · khoá đăng nhập | Edge Function **`quan-tri-nd`** | ba việc này cần khoá service role, app không được giữ |
| Không để mất quản trị cuối cùng | **trigger trong CSDL** | chốt ở giao diện thì vòng qua được; chốt ở CSDL thì mọi đường vào đều chịu |

### Chốt chặn quan trọng nhất

`tr_chan_mat_quan_tri` (constraint trigger, hoãn tới lúc commit): sau mỗi lần sửa hoặc xoá `nguoi_dung`, nếu không còn quản trị nào `la_quan_tri and hoat_dong` thì **huỷ cả giao dịch**. Đã thử thật trên CSDL:

- bỏ cờ quản trị của người quản trị duy nhất → **bị chặn**, báo *"Phải còn ít nhất một quản trị đang hoạt động"*;
- khoá tài khoản của quản trị duy nhất → **bị chặn**;
- chỉ định người thứ hai làm quản trị rồi mới hạ người cũ → **cho phép** (thử trong giao dịch rồi quay lui, không để lại thay đổi nào).

Thêm: không khoá được tài khoản của chính mình (chặn ở Edge Function).

Nếu không có chốt này thì một cú bấm nhầm đưa hệ thống về đúng cái tình trạng màn phân quyền sinh ra để bỏ — và lần đó thì không có màn nào cứu được, phải nhờ người gõ SQL.

### Màn hình (`nd.js`, tab Tôi, chỉ quản trị)

Danh sách người dùng có tìm theo tên/số điện thoại (gõ không dấu cũng ra) và lọc theo khoa; mỗi dòng hiện vai trò, khoa và các nhãn quyền đang bật. Bấm một người thì mở khung sửa: vai trò, khoa, chức vụ, và **bốn cờ quyền riêng — mỗi cờ có một dòng giải thích nó mở ra cái gì**, vì "nhap_tc" hay "duoc_xep_lich" không tự nói lên điều đó:

| Cờ | Mở ra cái gì |
|---|---|
| `la_quan_tri` | Phân quyền, xoá được mọi mục, xem sức khỏe hệ thống |
| `nhap_tc` | Nhập phiếu đề nghị thanh toán, quản lý vật tư |
| `duoc_xep_lich` | Lập và công bố lịch trực |
| `khong_truc` | Nghỉ phép, thai sản, hợp đồng — bỏ khỏi lịch trực |

### Mật khẩu

**Màn này không có ô nhập mật khẩu.** Máy chủ sinh mật khẩu tạm bằng `crypto.getRandomValues`, bỏ các ký tự dễ nhìn nhầm (0/O, 1/l/I) để đọc qua điện thoại, hiện **đúng một lần** kèm nút sao chép, không lưu lại chỗ nào. Người nhận bắt buộc đổi ở lần đăng nhập đầu (cờ `phai_doi_mat_khau` vốn đã có sẵn). Mọi thao tác thêm người / đặt lại mật khẩu / khoá tài khoản đều vào bảng `nhat_ky`.

**Khoá tài khoản** làm hai lớp: cờ `hoat_dong=false` trong hồ sơ **và** cấm đăng nhập ở tầng Auth (`ban_duration`). Trước đây chỉ có cờ `hoat_dong` mà app **không hề kiểm lúc đăng nhập** — nghĩa là người đã nghỉ việc vẫn vào app được. Đã vá: đăng nhập mà hồ sơ đã khoá thì bị đẩy ra ngay kèm câu *"Tài khoản này đã bị khoá. Liên hệ Phòng Tổ chức Hành chính."*

> So bằng `data.hoat_dong===false` chứ không phải `!data.hoat_dong`: nếu vì lý do gì đó cột này không về trong câu truy vấn thì cả viện mất đường đăng nhập — hỏng nặng hơn nhiều. Bốn bài kiểm thử treo lúc đầu chính là vì cách viết cũ.

### Kiểm thử

`kiem_thu_pq()` đã nối vào bộ chạy 03:30 mỗi đêm: **P1** còn ít nhất một quản trị · **P2** chốt chặn còn bật · **P3** quản trị còn sửa được hồ sơ · **P4** người đang hoạt động đều có tài khoản đăng nhập.

**P4 đỏ ngay lần chạy đầu và đó là lỗi thật:** *Nguyễn Thị Kim Hằng* (Điều dưỡng, Khoa Nội, thêm ngày 06/11) có trong danh bạ, `hoat_dong=true`, nhưng **không có số điện thoại và không có tài khoản đăng nhập** — chị này chưa bao giờ vào app được. Cần anh Linh cho số điện thoại rồi vào màn mới bấm Thêm người, hoặc khoá hồ sơ nếu chị không dùng.

`tests/phan_quyen.test.js` **30 mục**. Toàn bộ **532 mục, tất cả đạt**.

### Những gì vẫn chạy khi không có ai bảo trì

Ghi lại cho rõ vì đây là gốc của câu hỏi. **Vẫn chạy:** app trên GitHub Pages; Supabase với toàn bộ cron (nhắc việc, báo cáo tuần 15h thứ Năm, sao lưu 03:00, kiểm thử đêm 03:30 có push khi lỗi, dọn nhật ký 03:40, đồng bộ thuốc); Apps Script. Tất cả trên tài khoản của bệnh viện. **Dừng:** sửa lỗi, thêm tính năng, chạy migration.

**Còn tồn, nên làm trước:** Apps Script đang nằm trên Gmail cá nhân `tchcbvdkcsdt` — cầu nối Drive, báo cáo tuần và ghi Sheet chi phí đều đi qua đó, mất tài khoản đó là mất mấy đường này. Đã ghi từ đợt rà v94, vẫn chưa chuyển.

## v130 – Áp bộ quy tắc thiết kế của bệnh viện vào app (07/12/2026)

Anh Linh: *"xem các thiết kế đã lưu trong project này, bồ xử lại giao diện tí đi, tui vẫn ko hài lòng."*

Lần này đi đọc **bộ quy tắc anh đã chốt sáng nay** (Drive: `Thiết kế ấn phẩm/00_QUY_TAC_THIET_KE.md`, cùng thư mục có `gen4_thiep_the_song_xanh.py` dựng thiệp mời và thẻ đại biểu HNNLĐ 2027 đã duyệt) thay vì tự đoán. Đọc xong thì rõ ngay vì sao ba lần sửa trước đều trượt:

> **"KHÔNG vàng + xanh rêu (giống BIDV)."**

App từ v101 tới v129 dùng đúng bộ đó: xanh rêu `#0B4A36` làm nền chủ đạo, vàng hổ phách `#F2B544` làm màu nhấn duy nhất. Tức là suốt mấy tháng app mặc đúng cái bộ màu anh đã bác. Bộ màu cũ lấy từ skill marketing, không phải từ anh — bài học: **quy tắc người dùng tự viết thắng mọi bộ mặc định, và phải đi tìm nó trước khi thiết kế.**

### Bộ quy tắc (anh Linh chốt 07/12/2026)

| | |
|---|---|
| Nền | **TRẮNG** (sếp yêu cầu) |
| Xanh | logo `#00923F`; **chữ và dải dùng bản đậm hơn** `#007A35`, `#006A2E` (từ 2.7.5 đổi theo logo mới VRG Rubber Dầu Tiếng: logo `#329140`, nút `#2A7936`, tiêu đề `#1F5B28`, tối `#58C568`) |
| Xanh lá non | `#7CC242` |
| Than | `#263238` · Xám `#D5DBD7` · kẻ xanh nhạt `#CDE5D5` |
| Cấm | vàng + xanh rêu (BIDV) · đỏ chói (viền đỏ → dùng xám) · nhịp tim/ECG · **logo trong vòng tròn** (phong thủy) |
| Phong cách | dải sóng/chéo nhiều lớp |
| Phông | **Roboto** |

### Sáu chỗ đã sửa

1. **Nền sáng về TRẮNG** `#fff` (trước là `#F2F7F3` ngả xanh). Kẻ và viền chuyển sang xám `#D5DBD7` của bộ quy tắc.
2. **Bỏ hẳn vàng hổ phách.** Băng nhắc, nhãn cảnh báo, dải số — tất cả chuyển sang xanh lá non. Bài kiểm thử quét cả tệp CSS để `#F2B544` và `#0B4A36` không bò lại.
3. **Đỏ chói → đỏ gạch trầm `#9A3324`** (v131). Bản đầu tui tô việc quá hạn bằng màu than cho chắc ăn, anh Linh xem xong cười: *"1 màu xám ko vậy bồ kakaka"* — đúng, quá hạn là tín hiệu báo động, tô xám thì mất hẳn tác dụng. Quy tắc cấm **đỏ chói**, không cấm đỏ. Nay rãnh, ngày và nhãn "Quá hạn" dùng đỏ gạch trầm (7,31:1 trên nền trắng), nền tối dùng `#E59187`. Bài kiểm thử chặn các sắc đỏ chói cũ (`#B91C1C`, `#B3261E`, `#FF9D92`) quay lại.
4. **Logo ra khỏi vòng tròn** ở cả thanh đầu trang lẫn màn đăng nhập — trước đó là `border-radius:50%`, đúng cái anh dặn không được làm. Có bài kiểm thử riêng canh hai chỗ này.
5. **Dải sóng nhiều lớp** ở chân thanh đầu trang, đúng mô-típ của thiệp và thẻ đã duyệt (xanh logo mờ dưới, xanh đậm trên). Vẽ bằng CSS mask với SVG nhúng thẳng, không thêm tệp ảnh nào.
6. **Phông Roboto** thay Be Vietnam Pro, theo quy tắc.

### Một lỗi tương phản bắt được nhân tiện

Lần áp đầu tui đặt `--pri` = `#00923F` cho nút. Bài kiểm thử tự tính ra **chữ trắng trên `#00923F` chỉ đạt 4.05:1**, dưới ngưỡng 4.5. Mà chính quy tắc của anh đã nói sẵn cách sửa: *"chữ/dải đậm hơn: #007A35, #006A2E"*. Nay `--logo` `#00923F` chỉ dùng cho hình (dải sóng, biểu tượng), còn `--pri` `#007A35` cho nút (**5,48:1**) và `--pri2` `#006A2E` cho tiêu đề trên nền trắng (**6,77:1**).

### Nền tối

Quy tắc nói nền sáng phải trắng, nhưng điện thoại bật chế độ tối thì không thể trắng. Nền tối nay dựng trên **màu than `#263238`** — cũng là màu trong bộ quy tắc — chứ không phải xanh rêu, vì xanh rêu đậm chính là thứ bị chê. Xanh lá non và xanh logo làm màu nhấn.

### Kiểm thử

`giao_dien_chuan` lên **76 mục**, trong đó 7 mục mới canh thẳng bộ quy tắc: nền trắng · đúng ba sắc xanh · không còn vàng hổ phách · không còn xanh rêu cũ · logo không trong vòng tròn (hai chỗ) · có dải sóng · phông Roboto. Bốn bài cũ ghi theo bảng màu v101 đã viết lại theo bộ mới. Toàn bộ **537 mục, tất cả đạt**.

**Ghi nhớ cho lần sau:** trước khi đụng vào bất cứ thứ gì có hình thức — app, văn bản, ấn phẩm — đọc `00_QUY_TAC_THIET_KE.md` trong thư mục `Thiết kế ấn phẩm` trên Drive của anh Linh.

## v134 – Thêm màu: hết tẻ nhạt (07/12/2026)

Anh Linh xem v131 xong: *"Thêm màu đi đại ca, nó 1 màu xám tẻ nhạt lắm trời."* Đúng — v130 lo tuân thủ quy tắc nên đi quá về phía an toàn: nền trắng, chữ đen, xanh chỉ còn lại mấy cái rãnh 3px và thanh đầu trang. Sạch nhưng nhạt.

Lần này **đưa màu vào các mốc mắt dừng lại**, vẫn trong đúng bộ ba xanh và mô-típ dải lớp của bản đã duyệt:

| Chỗ | Trước | Nay |
|---|---|---|
| Tiêu đề mục (*Cần làm*, *Việc trong năm*) | chữ đen | **chữ xanh đậm `#006A2E` + thanh xanh lá non 28×3px bên dưới** — đúng mô-típ `.rule` của thiệp mời |
| Dải ba số | ba ô trắng, chữ đen | mỗi ô một **thanh màu trên đầu** và **nền pha rất nhạt**: quá hạn đỏ gạch · hạn hôm nay xanh lá non · đang mở xanh logo |
| Hai mục chọn *Của tôi / Tôi giao* | mục đang xem nền trắng | **nền xanh đặc, chữ trắng** |
| Rãnh trạng thái | 3px, gần như cùng một màu | **4px, bốn màu phân biệt**: mới xanh lá non · đang làm xanh logo · chờ xác nhận xanh xám `#546E7A` · quá hạn đỏ gạch |
| Đầu bảng | nền trắng, chữ xám | **nền xanh nhạt, chữ xanh đậm** |
| Góc phải thanh đầu trang | trống | **cung cong ba lớp** — anh Linh đã chốt góc phải dùng cùng các lớp xanh như dải sóng, không dùng xanh ngọc |
| Màn đăng nhập | trống | **dải sóng ba lớp xanh** ở chân thẻ |

**Hai lỗi nền tối bắt được khi xem ảnh** (không nhìn thì không thấy): ô "HẠN HÔM NAY" ăn màu nền sáng `#F4FAEC` viết cứng nên thành một ô trắng toát giữa màn tối; và rãnh "chờ xác nhận" lấy màu than — mà than ở chế độ tối là màu chữ gần trắng — nên thành một vạch trắng chói. Cả hai nay là biến riêng theo từng chế độ (`--non-nhat`, `--cho`).

Kiểm thử thêm 8 mục ở `giao_dien_chuan` (**84 mục**), trong đó có mục chặn xanh ngọc quay lại. Toàn bộ **545 mục, tất cả đạt**.

## v136 – Bóng bẩy hơn, nhưng không loè (07/12/2026)

Anh Linh: *"tăng thêm độ bóng bẩy cho sang trọng hơn chút cưng."* Làm bằng chiều sâu và độ tinh của chi tiết, không thêm hiệu ứng rẻ tiền (không ánh kim, không đổ bóng chữ, không khung viền loè loẹt).

**Bảy chỗ:**

1. **Bóng nhiều lớp thay bóng một lớp.** Trước là `0 1px 2px` phẳng lì. Nay mỗi khối có hai lớp — một lớp sát để tạo mép, một lớp xa và mờ để tạo độ nổi (`--sh`, và `--sh2` sâu hơn cho hai khối chính là danh sách việc và dải ba số). Đây là thứ tạo cảm giác "có chiều sâu" mà mắt không chỉ ra được là nhờ cái gì.
2. **Thanh đầu trang chuyển sắc nhẹ** giữa ba sắc xanh của bộ quy tắc (`#00923F → #007A35 → #006A2E`, góc 160°), cộng bóng đổ xuống nội dung. Không phải gradient trang trí — nó đi theo đúng hướng của cung cong nhiều lớp ở góc phải.
3. **Viền trong nhạt hơn viền ngoài.** Thêm `--vien-trong` (`#EAEFEC` ở nền sáng): viền thẻ và viền thanh điều hướng dùng màu này, còn xám `#D5DBD7` để dành cho đường kẻ trong bảng. Viền đậm đều nhau là dấu hiệu của giao diện làm vội.
4. **Bo góc 16px** cho thẻ và các khối lớn (trước 14px), ô nhập và nút 12px. Góc lớn hơn ở khối lớn, nhỏ hơn ở phần tử nhỏ.
5. **Nút có bóng và lún khi nhấn** (`translateY(1px)`), nút **+** nổi đổi sang chuyển sắc xanh với hai lớp bóng.
6. **Chữ siết lại cho đặc:** lời chào 22px/700 với `letter-spacing:-.02em`; nhãn chữ hoa nhỏ giãn ra `.09em` cho thanh; tên việc 15,5px.
7. **Ô nhập có bóng lõm rất nhẹ** bên trong, đệm rộng hơn.

**Lỗi bắt được khi xem ảnh:** luật `button{box-shadow:...}` ăn lan sang **mọi** nút, nên 8 biểu tượng dưới thanh điều hướng mỗi cái thành một cái hộp trắng. Đã chặn riêng cho `nav button`. Bài học cũ lặp lại: sửa luật chung cho một thẻ HTML thì phải nghĩ tới mọi chỗ đang dùng thẻ đó — và phải **nhìn ảnh** mới thấy, đọc CSS không thấy.

Nhân tiện nới chỗ trống cuối trang từ 76px lên 86px vì thanh dưới cao thêm.

Toàn bộ **545 mục, tất cả đạt**.

## v137 – Khúc giữa: bỏ xám khỏi các mảng nền (07/12/2026)

Anh Linh gửi ảnh chụp máy thật: *"Banner ở trên bồ thiết kế tui ưng, nhưng khúc giữa vẫn chuối, màu xám thì đi với màu nào sẽ nổi bật? Vẫn câu nói của sếp, xanh và trắng là chủ đạo."*

**Trả lời câu hỏi của anh: xám không đi với màu nào để nổi cả.** Xám là màu lùi về sau — nhiệm vụ của nó là làm nền cho màu khác, nên càng pha xám vào mảng thì mảng càng đục. Cách làm cho khúc giữa nổi không phải ghép xám với một màu, mà là **rút xám ra khỏi mảng nền**, để xám làm đúng việc của nó: đường kẻ và chữ phụ.

**Bốn chỗ sửa, đều theo một nguyên tắc: mảng trắng, màu dồn vào thanh và con số.**

1. **Dải ba số bỏ hẳn nền pha màu.** Đây chính là chỗ "chuối": v134 pha nền đỏ nhạt / xanh non nhạt / xanh nhạt vào ba ô, ở nền sáng thì tạm được, nhưng ở nền tối nó thành **nâu, ô liu và xám** — nhìn bẩn. Nay ba ô để nguyên mặt thẻ, màu dồn hết vào **thanh 3px trên đầu** và **con số 27px cùng màu**. Mạnh hơn hẳn mà không đục.
2. **Nhãn "HẠN HÔM NAY" rút còn "HÔM NAY"** — trên máy anh nó xuống hai dòng làm ba ô cao thấp lệch nhau.
3. **Hai mục chọn bỏ khối nền xám**, chỉ còn mặt trắng và viền mảnh; mục đang xem vẫn xanh đặc. Trước đó cái khung xám bao quanh làm cả cụm chìm xuống.
4. **Khung rỗng không còn là hộp xám trống.** Thêm dấu tích xanh trong vòng tròn nhạt, bỏ bớt chiều cao — "không có việc nào tới hạn" là tin tốt, không nên trông như một khoảng trống bỏ quên.

**Nền tối: tách nền và mặt thẻ ra xa hơn** (`--bg` `#1A2225` → `#11181B`, mặt thẻ giữ `#263238`). Hai màu này trước đây quá gần nhau nên cả màn thành một vũng xám. Giờ các mảng nổi lên như tờ giấy trên mặt bàn tối — đúng tinh thần "trắng chủ đạo" trong điều kiện không dùng được màu trắng.

Kiểm thử thêm 3 mục (ba ô số không pha nền · hai mục chọn không nằm trên khối xám · khung rỗng có dấu tích). Toàn bộ **548 mục, tất cả đạt**.

## v139–v140 – Vệt đen trên banner, và banner lượn theo sóng (07/12/2026)

Anh Linh: *"Vệt đen trên banner đổi thành gì hay ho hơn đi, đừng cắt banner như vậy ko tốt đâu, lượn theo đường lượn sóng màu xanh đẹp hơn ấy."*

**Vệt đen là lỗi của tui ở v136.** Dải chuyển sắc của banner viết là `linear-gradient(160deg, var(--logo), var(--hd), var(--pri2))`. Ở nền sáng ba biến đó đều là xanh nên không sao. Ở **nền tối** thì `--hd` là `#20292D` — màu than — nên dải đi **xanh sáng → đen → xanh non**, lòi ra một vệt tối vắt ngang giữa banner. Lỗi kinh điển: dùng biến dùng chung cho một chỗ cần màu cố định theo chủ đích.

**Sửa:** tách riêng hai biến `--hd-a` và `--hd-b` chỉ dành cho banner, **cả hai đều là xanh ở cả hai chế độ** (sáng `#00A347 → #00672D`, tối `#0A7A3C → #064A25`). Thêm bài kiểm thử đọc thẳng giá trị ở cả khối nền sáng lẫn khối nền tối và bắt lỗi nếu một trong hai không phải màu xanh — kiểu lỗi này không thể lọt lại.

**Trang trí banner (v140 — chốt lại sau một vòng):** ba lớp sóng trắng rất mờ (7%, 6%, 5%) quét ngang toàn bộ banner, **cùng hướng cong** với dải sóng ở chân, **cộng thêm cung cong ba lớp ở góc trên bên phải**.

> v139 tui gỡ cung cong ở góc đi vì tưởng nó chính là cái "nhát cắt" anh Linh chê. Sai — anh nhắn lại: *"Ụa mất cái góc thần thánh rồi... hình cũ đẹp hơn ý."* Thứ anh chê là **vệt đen do dải chuyển sắc** và **chân banner cắt gần thẳng**, không phải cái góc. Đã dựng lại nguyên hình cũ ở chỗ cũ. Bài học: khi người dùng chê một vùng, hỏi hoặc tách bạch cho rõ chê **chi tiết nào** trước khi gỡ cả cụm — gỡ nhầm thứ họ thích thì mất công làm lại.

**Chân banner lượn rõ hơn:** biên độ từ 12px lên 18px (lớp chính) và 16px lên 25px (lớp xanh sáng phía sau), đường cong sâu hơn. Trước đó sóng quá mảnh nên trông như một nhát cắt gần thẳng — đúng cái anh Linh chê.

Toàn bộ **551 mục, tất cả đạt**.

## v143–v145 – Hết cắt nhau ở banner (07/12/2026)

Anh Linh: *"nó cắt nhau kìa bồ ơi, làm sao ngay góc đó nhìn kiểu giao thoa tròn trịa mượt mà, cắt nhau xấu lắm."*

**Nguyên nhân:** banner đang chồng **ba họ đường cong khác hướng** — cung cong ở góc phải, sóng quét ngang toàn bề ngang, và sóng ở chân banner. Ba họ này cắt nhau ở nhiều chỗ, mỗi giao điểm là một vệt gãy. Không phải lỗi của riêng hình nào, mà là lỗi **xếp chồng nhiều họ hình không cùng hệ**.

**Cách chữa — nguyên tắc hình học:** gộp hết về **một họ cung ĐỒNG TÂM**. Các đường tròn cùng tâm thì theo định nghĩa không bao giờ cắt nhau, nên dù chồng bao nhiêu lớp vẫn mượt. Bốn cung trắng rất mờ (11%, 8,5%, 6,5%, 5%) toả ra từ một tâm nằm ngoài khung, phía trên bên phải. Bỏ hẳn họ sóng quét ngang.

Hai lần chỉnh trước khi ưng, đều phải dựng ảnh ra nhìn mới biết:
- **Lần 1** dùng `preserveAspectRatio="none"` nên vòng tròn bị kéo giãn thành **sọc chéo** — mất hẳn chất "tròn trịa". Đổi sang `xMaxYMid slice` để vòng tròn giữ đúng là tròn.
- **Lần 2** bán kính quá nhỏ so với chiều cao banner nên thành **cái bia bắn** bó sát góc. Nới bán kính lên 40/62/86/112 trong khung 160×60, cung trải rộng ra thành những nét lượn lớn.

**Một cái bẫy suýt dính:** tui đặt `overflow:hidden` lên banner cho cung khỏi tràn. Nhưng dải sóng ở chân banner nằm **ngoài** khung banner (`bottom:-17px`), đặt `overflow:hidden` là cắt mất luôn. Nền vốn đã tự gói trong khung nên không cần. Đã thêm bài kiểm thử **cấm** `overflow:hidden` trên banner.

Toàn bộ **553 mục, tất cả đạt**.

### v145 – Chốt: giữ góc cũ, gộp sóng vào thân banner

v143 tui gộp hết về **vòng đồng tâm** và bỏ luôn mảng cung ở góc. Anh Linh bác thẳng: *"sến rện má ơi, cái góc thần thánh tui đâu?"* — vòng đồng tâm trông như cái bia bắn, và tui lại gỡ đúng thứ anh thích lần thứ hai.

**Đọc lại cho đúng:** thứ anh thích là **mảng cung ba lớp ở góc trên bên phải** (lấy từ thiệp mời và thẻ đại biểu đã duyệt). Thứ gây cắt nhau là **họ sóng quét ngang** chồng lên nó. Việc đúng phải làm từ đầu là: bỏ sóng quét ngang, giữ nguyên góc. Chỉ vậy thôi.

**Nhưng còn một vệt ngang nữa, tinh hơn:** thân banner có chuyển sắc, còn dải sóng ở chân là một lớp riêng tô **một màu phẳng** (`--hd-b`). Ở phía trái, nơi chuyển sắc còn đang sáng, chỗ giáp giữa thân và sóng lộ ra một **bậc màu** chạy ngang. Đây mới là cái "cắt nhau" cuối cùng.

**Cách chữa:** banner thành **một khối duy nhất**. Chuyển sắc và mảng cung vẫn vẽ trên thân, rồi lấy **mặt nạ** cắt chân thân thành dải sóng — thay vì đắp thêm một lớp sóng riêng bên dưới. Màu chảy liền từ thân xuống hết đường sóng, không còn chỗ nào để lộ bậc. Bóng đổ đổi từ `box-shadow` sang `drop-shadow` để bóng ôm theo đường sóng chứ không theo khung chữ nhật.

Gỡ luôn hai lớp `header::before` / `header::after`; banner giờ cao 72px (đệm dưới 22px) để chữ không lọt vào vùng sóng.

**Bài học, lặp lại lần thứ hai trong một buổi:** khi người dùng chê một vùng, phải tách bạch **chê chi tiết nào** rồi mới gỡ. Hai lần liền tui gỡ cả cụm và cả hai lần đều gỡ nhầm thứ họ thích.

Kiểm thử: thêm mục cấm vòng đồng tâm quay lại và mục bắt buộc banner là một khối (không có lớp sóng riêng). Toàn bộ **554 mục, tất cả đạt**.

### v146 – Chỗ cắt cuối cùng ở góc

Anh Linh khoanh đỏ ngay góc trên bên phải: *"có 2 sóng đang cắt nhau... ông làm 1 chút nó rối canh hẹ quá."*

**Tính ra mới thấy đúng là phải cắt:** mảng cung ở góc vẽ trong khung cao 56 đơn vị, đường cong của nó chạm cạnh phải ở **y=44, tức 79% chiều cao banner**. Mặt nạ cắt chân banner thì ở cạnh phải nằm ở **80%**. Hai con số đó gần như trùng nhau — nên hai đường gặp nhau đúng ngay mép phải, chỗ anh khoanh.

**Sửa:** thu mảng cung lại còn **56% chiều cao banner** (`right top/160px 56%`). Điểm thấp nhất của cung nay ở khoảng 44% chiều cao — cách đường sóng một khoảng rộng, không còn chỗ nào để hai đường gặp nhau. Hình dáng cung giữ nguyên, chỉ nhỏ lại và nằm gọn phía trên.

Bài học: hai đường cong chồng nhau thì phải **tính toạ độ chỗ chúng chạm biên**, đừng chỉ nhìn ảnh chụp ở cỡ nhỏ — ở cỡ đó chỗ cắt chỉ là vài pixel, nhìn không ra, mà trên màn điện thoại thật thì thấy rõ.

### v147 – Chốt hẳn: gợn sóng ngang MỌC RA TỪ góc

v146 tui thu mảng cung lại cho khỏi cắt, nhưng mất luôn gợn sóng ngang. Anh Linh nói rõ ý: *"đừng bỏ gợn sóng ngang mà sửa góc đó sao cho 2 đường sóng giao thoa nhau."*

**Giữ cả hai, không cắt nhau — làm bằng hình lồng nhau.** Bốn lớp cùng neo vào cạnh trên, mỗi lớp bắt đầu ở một điểm xa dần về bên trái rồi cong xuống chạm cạnh phải ở một độ cao khác nhau:

| Lớp | Bắt đầu | Chạm cạnh phải ở | Độ mờ |
|---|---|---|---|
| ngoài cùng | x=0, y=14 | y=34 | 5% |
| | x=0, y=8 | y=26 | 5,5% |
| | x=20, y=0 | y=18 | 7% |
| trong cùng | x=56, y=0 | y=12 | 9% |

Lớp trong **luôn nằm gọn bên trong lớp ngoài**, nên theo hình học không có hai đường nào cắt nhau. Độ mờ cộng dồn về phía góc trên bên phải — nên **góc sáng lên** (cái "góc thần thánh"), còn phía trái các đường trải ra thành **gợn sóng ngang**. Một họ hình duy nhất làm được cả hai việc.

Lớp thấp nhất chạm cạnh phải ở **61%** chiều cao, trong khi đường sóng chân banner ở cạnh phải nằm ở **80%** — cách nhau đủ rộng, không chạm.

**Ba lần thử mới ra** (v143 vòng đồng tâm → sến; v145–146 bỏ sóng ngang → mất thứ anh thích; v147 lồng nhau → được). Bài học: khi hai hoạ tiết chồng nhau mà không được cắt, đừng chỉnh từng cái — **thiết kế lại thành một họ hình lồng nhau**, vì lồng nhau là điều kiện hình học bảo đảm không cắt.

Toàn bộ **555 mục, tất cả đạt**.

### v149 – Dải lượn đặc, phân tầng rõ (theo ảnh mẫu anh Linh gửi)

Anh Linh gửi một mẫu banner: nền trắng, mấy **dải ruy-băng lượn đặc** màu xanh ngọc chồng lớp nhau. *"kiểu như này cũng khá đẹp nè má, má làm gì ớn quá ah."*

**Chỗ tui làm sai suốt mấy bản trước:** dùng các lớp **trắng mờ 5–9%** đè lên nền. Mờ quá nên vừa nhạt vừa dễ lộ vết ở chỗ hai lớp gặp nhau — đúng cái "rối canh hẹ" anh nói. Mẫu anh gửi làm ngược lại: **dải đặc, màu phân tầng rõ ràng**, mắt đọc ngay ra ba lớp, không có chỗ nào mập mờ.

**Áp vào, có hai điều phải đổi so với mẫu:**

1. **Không dùng xanh ngọc** — mẫu dùng teal, mà sếp đã bác màu này. Thay bằng ba tầng xanh lá của bệnh viện: `#009140` → `#35B861` → `#7CC242`.
2. **Dải phải nằm ở nửa DƯỚI banner.** Bản đầu tui rải dải khắp banner, kết quả chữ "Bùi Lê Duy Linh" rơi lên dải sáng `#35B861` — tương phản chỉ **2,57:1**, dưới xa ngưỡng 4,5. Nay ba dải neo từ **54% chiều cao trở xuống**: chữ luôn nằm trên phần xanh đậm phía trên, còn ruy-băng chạy ở mép dưới rồi **chảy thẳng vào đường sóng** của chân banner. Vừa đọc rõ, vừa giống mẫu hơn — trong mẫu chữ cũng nằm trên nền sạch, ruy-băng ở mép.

Ba dải vẫn lồng nhau nên không cắt nhau. Thêm bài kiểm thử: dải sáng nhất phải bắt đầu từ nửa dưới banner, và cấm xanh ngọc.

Toàn bộ **558 mục, tất cả đạt**.

## v155 – Banner dựng lại theo mẫu anh Linh gửi: nền trắng, ruy-băng xanh (07/12/2026)

Anh Linh: *"thiết kế lại kiểu giống như hình tui đưa thử tui xem sao? màu thì như cũ."* Mẫu là một banner **nền trắng** với mấy **dải ruy-băng lượn đặc** chồng lớp ở mép, chữ nằm trên nền trắng.

**Đổi hẳn cách dựng banner:**

| | Trước (v149) | Nay (v155) |
|---|---|---|
| Nền | xanh, chuyển sắc | **trắng** (mặt thẻ) |
| Chữ | trắng trên xanh | **xanh đậm `#006A2E` trên trắng**, chức vụ màu xám |
| Trang trí | lớp mờ đè lên nền xanh | **ba dải đặc** `#006A2E` · `#00923F` · `#7CC242` (50%) lượn ở mép dưới |
| Chiều cao | 76px | **96px** — ruy-băng cần chỗ thở, cũng đúng tỉ lệ của mẫu |

Giữ nguyên: chân banner cắt lượn sóng bằng mặt nạ, nên ruy-băng chảy liền vào đường sóng. Không dùng xanh ngọc của mẫu.

**Ba lần tính toạ độ mới khớp** — và lần nào cũng phải dựng ảnh ra nhìn:

1. Dải dâng cao quá, **chữ rơi lên nền xanh sáng** `#35B861` — tương phản 2,57:1, đọc không nổi.
2. Hạ dải xuống thì **khúc bên phải bị đường sóng cắt mất**: đuôi dải nằm ở 50 trong khi biên sóng ở cạnh phải chỉ tới 44,8.
3. Kéo đuôi lên thì **hở khúc giữa**, vì dải võng xuống đúng chỗ đường sóng nhô lên — hai đường đánh nhau.

Chốt lại bằng cách **tính thẳng biên của mặt nạ** (quy về khung 56 đơn vị): `x=0→51,5 · 32→47,8 · 64→48,6 · 93→49,2 · 120→44,8`. Rồi cho ba dải chạy **song song phía trên biên đó**, luôn cách khoảng 6 đơn vị, và bắt đầu từ y≥37 để không chạm vùng chữ. Hai mốc này thành hai bài kiểm thử: mọi dải phải bắt đầu dưới 37, và đuôi phải bên phải phải ở trên 43.

**Bài học:** hai hình cong chồng nhau thì đừng kéo thả bằng mắt — **tính toạ độ biên của cái này rồi mới vẽ cái kia**. Ba lần sửa trước đều là chỉnh mò.

Toàn bộ **560 mục, tất cả đạt**.

### v157 – Sóng đổ về bên phải, logo đứng trên ngọn sóng

Anh Linh: *"có thể lượn giống như hình tui gửi và logo nằm trên đường lượn ko?"*

**Hai thay đổi:**

1. **Đổi hướng sóng.** Trước đây ba dải chạy gần như song song ngang, nhìn như mấy sợi chỉ. Nay **mép trái dâng cao, đổ dần xuống bên phải** — giống thế lượn của mẫu. Đường sóng cắt chân banner cũng đổi theo cùng hướng: mép trái ở 80%, mép phải xuống 96%, nên bên phải có chỗ cho dải đổ sâu.
2. **Logo đứng trên ngọn sóng.** Dải sáng nhất dâng lên tới y=27 (khung 56) ngay bên dưới logo, còn đáy logo ở khoảng 27–28 — nên logo tựa đúng lên đường lượn. Logo tăng từ 36px lên **46px** cho ra dáng khối chính như vòng tròn ảnh trong mẫu. (Vẫn không bọc logo trong vòng tròn — quy tắc phong thủy.)

Hai mốc toạ độ thành bài kiểm thử: dải cao nhất phải ở y≥26 (không chạm vùng chữ), đuôi dải bên phải phải ≤52 (không bị đường sóng cắt).

Toàn bộ **560 mục, tất cả đạt**.

## v164 – Banner cao: cú lượn mới cong được (07/12/2026)

Anh Linh gửi ảnh chụp **màn máy tính**: *"bồ nhìn nó dô diên lắm luôn ý... bồ làm sao nó lãng nhách ah."*

**Đây là chuyện hình học, không phải gu.** Mấy bản trước tui vẽ đường cong trong khung `preserveAspectRatio="none"` — tức là **kéo giãn theo bề ngang**. Trên điện thoại (390×96, tỉ lệ 4:1) còn thấy cong; ra màn máy tính (2000×96, tỉ lệ **20:1**) thì mọi đường cong duỗi thành **gạch chéo thẳng đuột**. Ảnh mẫu anh gửi là khung 660×270, gần vuông — nên cú lượn mới có chỗ mà cong.

**Hai việc phải làm cùng lúc:**

1. **Ruy-băng giữ đúng tỉ lệ, neo bên phải.** Khung SVG khai báo `width="300" height="150"` thật và đặt `right bottom/auto 100%` — rộng bao nhiêu thì ruy-băng vẫn giữ nguyên hình, phần còn lại để trắng. Đúng cấu trúc của mẫu: nội dung bên trái, mảng hình bên phải. Thêm bài kiểm thử **cấm** `preserveAspectRatio="none"` trong hoạ tiết banner.

2. **Banner cao lên 150px** (trước 96px) để khung đủ gần vuông. **Không tốn thêm chỗ**: lời chào "Chào buổi tối, Linh" dời hẳn **vào trong banner** (`.hdr-chao`), trước đây nó nằm bên dưới và ăn ~50px. Tổng chiều cao gần như không đổi, mà cú lượn có chỗ thở.

Lời chào trong banner nên mỗi lần đổi màn phải xoá đi (`chao('')`), màn nào cần thì tự đặt lại — màn Việc ghi lời chào, màn Giao ghi "Việc tôi giao".

Nhãn phiên bản nay nằm trên dải xanh đậm nên đổi sang **chữ trắng**.

**Bài học:** trước khi vẽ hoạ tiết cong cho một dải ngang, phải xem nó sẽ bị kéo giãn ở tỉ lệ nào. Tui đã sửa banner 8 lần mà lần nào cũng chỉ nhìn ảnh ở khổ điện thoại — trong khi lỗi chỉ lộ ra ở khổ máy tính. Từ nay bộ dựng ảnh thử chụp **cả hai khổ** (390px và 1280px).

Toàn bộ **561 mục, tất cả đạt**.

## v166 – Dừng bắt chước banner quảng cáo, thanh đầu trang về đúng việc của nó (07/12/2026)

Anh Linh xem bản v164 trên cả điện thoại lẫn máy tính: *"Cái nào cũng xấu đau đớn nhỉ?"* — và anh đúng.

**Sai từ gốc, không phải sai vài con số.** Ảnh mẫu anh gửi là **banner quảng cáo**: một tấm hình đứng riêng, việc của nó là gây chú ý, nên nó được phép có cú lượn to choán hết khung. **Thanh đầu trang của app là thứ ngược lại**: nó phải im lặng để nội dung nổi lên. Suốt 10 bản tui cố nhét dáng banner quảng cáo vào thanh đầu app, kết quả là một cục xanh to, chữ "Chào buổi tối, Linh" bị ép xuống hai dòng, và cả màn mất cân.

**Chốt lại:**

| | v164 | v166 |
|---|---|---|
| Chiều cao thanh đầu | 150px | **76px** |
| Hoạ tiết | khối ruy-băng lớn bên phải | **dải xanh ba lớp cao 22px ở chân** |
| Lời chào | nhét trong thanh đầu, ngắt hai dòng | **trả về phần nội dung**, đủ bề ngang |
| Logo | 46px | 38px |

Dải xanh ở chân là đường viền chứ không phải hình trang trí, nên kéo giãn theo bề ngang **không sao** — biên thì càng dài càng phẳng là bình thường, mắt không đòi nó phải cong. Đây cũng là lý do mấy bản trước hỏng: hoạ tiết lớn thì bị duỗi mới xấu, còn đường viền thì không.

**Bài học lớn nhất của cả buổi:** trước khi bắt chước một thiết kế, phải hỏi **nó làm việc gì**. Banner quảng cáo và thanh đầu trang app trông giống nhau trên giấy nhưng nhiệm vụ trái ngược. Chép hình mà không chép đúng nhiệm vụ thì ra thứ vừa rối vừa vô duyên.

Toàn bộ **561 mục, tất cả đạt**.

## v168 – Vẽ đủ bộ: vòng tròn ôm logo + hai làn sóng đè nhau (07/12/2026)

Anh Linh hỏi thẳng: *"ông ko hiểu chỗ nào vậy?"* — câu hỏi đáng trả lời thẳng. **Ba lỗi, xếp theo mức nặng:**

1. **Bỏ sót mô-típ chính: cái vòng tròn.** Cả hai tấm mẫu anh gửi đều cùng một bộ khung — **vòng tròn (ôm ảnh/logo) + hai làn sóng đè nhau**. Tui chỉ chăm chăm vẽ sóng, không hề vẽ vòng tròn, mà vòng tròn mới là cái neo giữ bố cục. Chép một nửa bộ khung thì không bao giờ ra được dáng của mẫu.
2. **Vẽ hoạ tiết trong khung bị kéo giãn** (`preserveAspectRatio="none"`), nên ra màn rộng là duỗi thẳng.
3. **Sửa toạ độ thay vì dựng lại bố cục.** Mười bản liền chỉ xê dịch vài con số.

**Làm lại cho đủ:**

- **Vòng tròn ôm logo**: logo 52px trong khung tròn nền trắng, viền xanh 2,5px, có bóng nhẹ, nổi lên trên làn sóng.
- **Ba mảng sóng ĐẶC đè nhau**: xanh đậm ở sau, xanh logo vắt qua, xanh lá non trên cùng — đúng kiểu hai làn sóng xanh đè nhau của mẫu. Ở đây **có cắt nhau và đó là chủ ý**: ba mảng đặc, mép sạch, cái nào trên cái nào rõ ràng, nên mắt đọc ra "mấy làn sóng" chứ không phải vết gãy. (Khác hẳn mấy bản trước: lớp mờ 5% chồng nhau mới ra vết bẩn.)
- Dải sóng cao 46px, thanh đầu trang 104px.

**Quy tắc cũ bị thay:** `00_QUY_TAC_THIET_KE.md` ghi *"KHÔNG đặt logo trong vòng tròn (phong thủy)"*. Hôm nay anh Linh yêu cầu ngược lại cho thanh đầu trang, theo mẫu banner mới. Đã làm theo yêu cầu mới, **giữ quy tắc cũ cho màn đăng nhập** và cho ấn phẩm in. Bài kiểm thử ghi rõ hai chỗ khác nhau để sau này không ai sửa nhầm.

Toàn bộ **562 mục, tất cả đạt**.

## v169 – Cắt hoạ tiết xuống một đường mảnh, ghìm bề ngang màn máy tính (07/12/2026)

Anh Linh bảo tự nhận xét. Tự chê: **dải sóng vẫn là chỗ dở nhất, và dở vì bản chất.** Trên màn 1800px, ba làn sóng cao 46px không còn ra sóng — nó thành **một vạch ba màu nằm ngang**, nhìn như lá cờ. Mà nó lại là thứ **rực nhất màn hình trong khi không mang một thông tin nào**: mắt chạy tới trước, không nhận được gì, rồi phải quay xuống tìm nội dung. Đó là định nghĩa của trang trí thừa.

**Hai việc đã làm:**

1. **Dải sóng 46px → đường xanh mảnh 6px** (ba sắc xếp chồng 2px mỗi sắc, dựng bằng `linear-gradient` nên không cần SVG). Bỏ luôn mặt nạ cắt sóng. Thanh đầu **104px → 68px**, logo **52px → 42px**. Vòng tròn ôm logo giữ nguyên — đó là thứ đẹp nhất và nó *làm được việc*: nhìn một cái biết ngay app của bệnh viện nào.
2. **Màn máy tính ghìm bề ngang 1640px → 1200px.** Lỗi to nhất của màn rộng không nằm ở banner mà ở chỗ **hơn nửa dưới màn trống trơn**. Ghìm lại thì khoảng trống thành lề có chủ ý chứ không phải lỗ hổng.

**Ghi lại cho sòng phẳng:** chiều 07/12 tui đã kết luận *"banner quảng cáo và thanh đầu app có nhiệm vụ trái ngược"* rồi khi anh Linh đưa mẫu mới thì quay lại làm y như cũ thêm mấy vòng. Giữ lập trường không đủ chắc. Lần sau, khi đã có kết luận về **nhiệm vụ** của một thành phần, phải nói rõ nó mâu thuẫn với yêu cầu mới ở chỗ nào trước khi bắt tay làm.

Toàn bộ **563 mục, tất cả đạt**.

## v171 – Nút nổi khối, và một lỗi âm thầm từ v136 (07/12/2026)

Anh Linh: *"mấy cái nút có thể thiết kế cho e nó bóng bẩy, nổi bật lên ko? và banner vẫn thế?"* → banner giữ nguyên v169, chỉ làm nút.

**Ba thứ cộng lại cho nút cảm giác nổi khối** (không phải một mảng màu phẳng dán lên):
1. **Chuyển sắc dọc** giữa ba sắc xanh `#00923F → #007A35 → #006A2E` — giả ánh sáng hắt từ trên xuống.
2. **Vạch sáng mảnh ở mép trên** (`inset 0 1px 0 rgba(255,255,255,.28)`) — đây mới là thứ tạo cảm giác "bóng", mắt đọc nó thành mép vát bắt sáng.
3. **Bóng xanh ở dưới** thay vì bóng xám — bóng cùng tông với nút thì khối trông liền mạch hơn.

Nhấn thì **lún xuống** và bóng **thu vào trong** (`inset 0 2px 4px`) — đảo chiều ánh sáng, đúng cảm giác nút bị ấn. Nút **+** nổi và mục chọn đang xem dùng cùng một ngôn ngữ khối. Nút phụ giữ nền trắng, viền xanh dày 1,5px, có vạch sáng riêng.

### Lỗi âm thầm bắt được nhân tiện

Dựng ảnh thử màn phân quyền thì thấy hai nút **"Đặt lại mật khẩu"** và **"Khoá tài khoản"** — vốn là nút phụ — lại hiện thành **nút chính màu xanh đặc**. Truy ra: ở v136 tui sửa CSS bằng một phép thay chuỗi có chèn `\n`, biến bộ chọn `button.sec` thành `button` xuống dòng rồi `.sec` — tức là **bộ chọn con `button .sec`**, không khớp phần tử nào. Vậy là **từ v136 tới v169, mọi nút phụ trong app đều hiện sai thành nút chính**: hai nút nguy hiểm nhất của màn phân quyền trông y hệt nút Lưu.

Đã sửa và thêm bài kiểm thử quét chính kiểu vỡ đó.

**Bài học:** sửa CSS bằng phép thay chuỗi thì phải kiểm lại **bộ chọn**, không chỉ kiểm thuộc tính. Một ký tự xuống dòng đặt sai chỗ trong CSS không gây lỗi cú pháp — nó âm thầm đổi ý nghĩa của luật. Và lần này cũng vẫn là **nhìn ảnh mới ra**, đọc mã không thấy.

Toàn bộ **568 mục, tất cả đạt**.

## v173 — Banner: sóng cao cố định, không còn kéo bẹt

- Trước đây chân banner cắt bằng một mặt nạ phủ cả thân (`100% 100%`), nên màn càng rộng đường sóng càng bị kéo bẹt thành một vết chéo. Nay mặt nạ ghép hai lớp: một khối chữ nhật cho phần trên và **một dải sóng cao đúng 26px** (`--cao-song`) ở đáy. Độ cong của sóng không đổi theo bề rộng màn hình — điện thoại là sóng ngắn, máy tính là sóng dài, cùng một biên độ.
- Thân banner cao 96px (70px nội dung + 26px sóng).
- Màn máy tính: cột điều hướng bên trái bắt đầu ở `top:96px` thay vì `58px`. Trước đó cột trắng này khoét một mảng vuông vào góc dưới bên trái của banner.
- Vòng cung góc trên bên phải giữ nguyên 3 lớp, logo vẫn trong khung tròn viền trắng.
- Kiểm thử `giao_dien_chuan` lên 104 mục, thêm 3 mục khoá ba điểm trên.

## v174 — Sóng biển, và tách riêng thiết kế điện thoại / máy tính

- **Sóng biển thay gợn hồ.** Gợn hồ đối xứng và chỉ một tầng. Sóng biển lệch — mặt sóng dốc, lưng sóng thoải — và có nhiều lớp chồng nhau. Chân banner nay gồm: một đường cắt lệch (`--cat-song`) và **hai lớp sóng mờ** (`--lop-a` trắng 13%, `--lop-b` trắng 9%) vẽ phía trên đường cắt, mỗi lớp một dáng khác nhau nên không bị trùng vệt.
- **Hai thiết kế tách riêng.** Điện thoại: một ngọn sóng, cao 38px, banner 108px. Máy tính (từ 900px): sóng nhiều ngọn, cao 46px, banner 116px — màn rộng mà chỉ một ngọn thì nhìn như đường kẻ lười. Cột điều hướng bên trái dời xuống `top:116px`.
- Mảng cung góc trên bên phải hạ còn 50% chiều cao banner để không chạm lớp sóng.
- Kiểm thử `giao_dien_chuan` lên 107 mục; thêm mục khoá: dáng sóng lệch, hai lớp sóng, và hai thiết kế tách riêng.

## v175 — Bỏ mảng cung ở góc trên bên phải

- Anh Linh yêu cầu bỏ (07/12). Banner nay chỉ còn nền xanh chuyển sắc và các lớp sóng ở chân.
- Kiểm thử khoá luôn điều này: `--cung` không được quay lại trong `style.css`.

## v176 — Banner mỏng trở lại theo dáng v137

- Sóng 38px (v174) làm banner dày 108px, gần gấp đôi bản cũ, nên lấn vào chữ. Nay về dáng v137 anh Linh chọn: **chân gần phẳng, chỉ cong nhẹ lên ở mé phải**, sóng cao 14px (máy tính 16px), chỉ một lớp sóng mờ trắng 12%.
- Banner cao 74px (máy tính 78px), logo 36px. Cột điều hướng máy tính dời lên `top:78px`.
- Kiểm thử `giao_dien_chuan` 107 mục, khoá: chiều cao banner, cỡ logo, dáng đường cắt, chỉ một lớp sóng.

## v177 — Banner nền trắng, sóng xanh nâng logo (chốt trên AgentGrid)

- Dựng thử trên AgentGrid (`app.agentgrid.io/artifacts/gN9xVYxZrYGKhDw5hFgurg`) rồi mới mang về app.
- **Nền banner trắng** (chế độ tối: `#263238`), sóng xanh ba lớp chạy từ trái sang phải rồi dâng lên đỡ logo ở mé phải. Logo chuyển sang bên phải bằng `order` nên không phải sửa `app.js`.
- Hai điều đã học, đã khoá bằng kiểm thử:
  1. **Nước bên trái phải lặng** — cả ba lớp cùng bắt đầu ở `y=107`, chụm làm một dải phẳng. Cho ba lớp cùng nhấp nhô suốt chiều ngang thì ra ba sợi mảnh ngoe nguẩy, anh Linh gọi là "con lăn quăn".
  2. **Ba lớp chỉ tách ra ở đoạn dâng** (đỉnh dồn về `x≈1160`), tạo hình nêm: mỏng và yên ở trái, dày và cao ở phải. Đó là cái cho ra cảm giác sóng ĐANG LÊN. Sóng cao dần về bên trái thì mắt đọc ra sóng rút.
- Ảnh sóng rộng cố định 1200px, neo **mép phải**, nên đỉnh luôn nằm đúng dưới logo ở mọi bề rộng. Thêm dải xanh đậm 11px chạy hết bề ngang nằm dưới, đúng bằng bề dày đoạn nước lặng, để màn rộng hơn 1200px không hở mé trái.
- Banner 118px, logo 48px. Cột điều hướng máy tính dời xuống `top:118px`.

## v178 — Banner theo thiệp mời Hội nghị NLĐ 2027, và bỏ toàn bộ emoji làm biểu tượng

**Banner.** Dựng lại theo thiệp mời anh Linh gửi (08/12): nền trắng, **dải ruy-băng ba sắc** (xám bạc → xanh lá non → xanh logo) quét từ mép trên xuống mép phải, **dải sóng xanh ba sắc ở chân**, logo để bên **trái** không khung tròn. Banner 96px.
- Ruy-băng rộng cố định 420px neo **mép phải** — kéo giãn theo bề ngang là bẹt ngay.
- Dải chân cao cố định 24px, giãn ngang: nó là dải nền nên giãn vẫn đẹp, đồng thời làm đường ngăn giữa banner và nội dung.
- Nhãn phiên bản nằm **phía trên** ruy-băng (ruy-băng bắt đầu từ y=34) nên để chữ xám trên nền trắng; để chữ trắng là mất hút.
- Cột điều hướng máy tính dời lên `top:96px`.

**Bỏ emoji.** Trước đây app dùng 196 emoji làm biểu tượng (💾 ✏️ 🗑 ➕ …). Mỗi hệ điều hành vẽ emoji một kiểu theo bảng màu riêng — dấu ➕ ra **màu tím** trên Windows — nên không bao giờ ăn theo màu thương hiệu, và nó phá đúng quy tắc thiết kế anh Linh đã ghi: *không emoji làm biểu tượng*.
- Thay bằng **38 biểu tượng SVG một nét** đặt làm mặt nạ CSS trên nền `currentColor`, nên biểu tượng luôn mang đúng màu chữ của nút chứa nó: nút xanh thì xanh, nút nguy hiểm thì đỏ gạch, chế độ tối thì sáng theo.
- 153 chỗ trong HTML đổi thành `<i class="ic" data-i="…"></i>`; 43 chỗ nằm trong chữ thường (toast, hộp xác nhận) thì bỏ hẳn emoji đi.
- Giữ lại `✓ ✕ ─ →` vì đó là ký tự chữ đơn sắc, không phải emoji màu.
- Kiểm thử quét toàn bộ mã nguồn, không cho một emoji nào quay lại.

**Nút Xoá.** Từ nút đặc màu đỏ đổi thành nút viền: đỏ gạch chỉ nằm ở chữ và đường viền, bấm vào mới đổi sang nền đỏ. Hành động nguy hiểm không được nổi ngang hành động thường.

## v179 — Sửa mảng góc banner cho đúng thiệp mời

- v178 làm góc trên bên phải thành **ba sọc mảnh song song** — sai hẳn mẫu. Thiệp dùng **một mảng xanh đặc ôm góc** (xanh logo ở trong, viền xanh lá non ở ngoài) và **một dải bạc chéo riêng** chạy bên dưới nó.
- Mảng góc rộng cố định 300px, neo mép phải.
- Nhãn phiên bản giờ luôn nằm trong mảng xanh nên đổi lại thành chữ trắng. (Bản sọc trước đó thì ngược lại — chỗ đó là nền trắng. Ghi lại để khỏi đổi nhầm lần nữa.)

## v180 — Lật lại đường cong mảng góc

- v179 vẽ rìa mảng góc **lõm vào**, nên mảng xanh thành một lưỡi dao ép sát mép trên. Thiệp thì rìa **phình ra** phía ngoài (điểm điều khiển nằm dưới dây cung).
- Đã khoá bằng kiểm thử: hai đoạn cong `C214,60 136,33 100,0` và `C236,42 178,25 146,0` phải còn nguyên.

## v181 — Mảng góc banner: đo từ ảnh thiệp thay vì đoán

- Hai lần trước (v179 lõm quá sâu, v180 lật thành phình) đều do **ước lượng đường cong bằng mắt**. Lần này dò màu từng cột trên ảnh thiệp để lấy toạ độ thật.
- Số đo: rìa ngoài mảng xanh chạm mép trên ở **68%** bề ngang, xuống **45%** chiều cao ở **97%**; đường đi xấp xỉ `y = x^1.5` — men mép trên ở bên trái rồi **dốc dần** khi sang phải. Rìa trong (xanh đậm) chạm mép trên ở 74%, xuống 35% ở mép phải.
- Dải bạc phải nằm **gọn quanh góc**, không kéo một vệt phẳng suốt bề ngang — kéo dài ra thì banner thành kẻ sọc, không còn là mảng góc.
- Toạ độ đã khoá trong kiểm thử.

## v182 — Lịch công tác: chỉ thành phần mới xem được

**Lỗi.** Hồ Kim Ngân (PHÒNG TCKT) xem được lịch của Lê Thanh Thảo (PHÒNG TCHC). Nguyên nhân: `xem_lich_ct()` cho mọi người xem mọi lịch **trừ khi** người tạo tick ô "Lịch riêng". Cả 15 lịch đang có đều không tick, trong đó 10 lịch do chị Thảo tạo.

Đã thử đăng nhập giả làm chị Ngân để khoanh vùng: Việc = 0 dòng, VPP = 0 dòng, `nguoi_dung` = 1 dòng (chính chị). Chỉ Lịch công tác hở.

**Quy tắc mới (anh Linh chốt).** Một lịch chỉ hiện với:
- người tạo;
- người có tên trong thành phần;
- **cả khoa** nếu khoa đó được chọn vào thành phần (trước đây chọn khoa chỉ thêm trưởng khoa và BGĐ khoa đó vào danh sách nhắn tin, nhân viên thường không xem được);
- BGĐ và TCHC (vai trò toàn viện, giữ như cũ);
- hoặc lịch được tick **"Toàn viện"**.

**Thay đổi kỹ thuật.**
- Thêm cột `lich_cong_tac.toan_vien`, bảng `lich_cong_tac_khoa(lich_id, khoa_id)` + RLS.
- Viết lại `xem_lich_ct()`; cột `rieng_tu` không còn chi phối quyền xem.
- `luu_lich_cong_tac()` nhận thêm `p_toan_vien` và lưu danh sách khoa. Việc nhắn tin giữ nguyên: chỉ trưởng khoa + BGĐ của khoa được chọn mới nhận chuông.
- `ct.js`: ô tick đổi từ "Lịch riêng" thành "Toàn viện", mặc định tắt; tải lại danh sách khoa khi sửa lịch (không tải thì sửa một chữ là mất quyền xem của cả khoa).

**Hệ quả cần biết.** 4 lịch không ghi thành phần — "Tiêm vaccine toàn viện", "Tập huấn Bệnh án điện tử", 2 hội nghị Đảng ủy — nay chỉ người tạo và BGĐ/TCHC xem được. Muốn ai cũng thấy thì mở lịch đó ra tick "Toàn viện".

## v183 — Rà soát toàn bộ phân quyền trước khi cả viện dùng

Cách rà: đăng nhập giả lần lượt bằng nhân viên thường (Hồ Kim Ngân, PHÒNG TCKT) và trưởng khoa (Nguyễn Đắc Lộc, KHOA NỘI), đếm số dòng đọc được trên **36 bảng**, rồi đối chiếu với số dòng đáng lẽ được đọc. Sau đó rà chính sách ghi/sửa/xoá, 52 hàm SECURITY DEFINER và 11 Edge Function.

**Lỗi nặng — màn Đổi trực vỡ.** Chính sách xem của `doi_truc` trỏ sang `doi_truc_duyet`, chính sách của `doi_truc_duyet` lại trỏ ngược về `doi_truc`. Postgres báo *"infinite recursion detected in policy"*. `lich.js` đọc thẳng hai bảng này nên màn Đổi trực **vỡ với nhân viên thường**. Người xếp lịch và quản trị không thấy lỗi vì điều kiện `duoc_xep()` / `la_quan_tri` đứng trước nên mạch dừng sớm — đó là lý do lỗi sống sót tới giờ.
Chữa: tách phần tra bảng kia ra hai hàm SECURITY DEFINER `la_ben_doi()` và `la_nguoi_duyet_doi()`. Hàm chạy dưới quyền chủ bảng nên không kích hoạt chính sách, vòng lặp bị cắt.

**Vừa — hàm nội bộ mở cho mọi nhân viên.** 6 hàm `kiem_thu_*` và `ds_bang_sao_luu()` (trả 55 tên bảng kèm số dòng) ai đăng nhập cũng gọi được. Đã thu quyền. Lưu ý: Postgres cấp EXECUTE cho PUBLIC khi tạo hàm, nên `revoke ... from authenticated` là **chưa đủ** — phải thu cả PUBLIC rồi cấp lại cho `service_role`.

**Nhẹ — `so_may_push(p_nguoi)`** trả số máy đã bật thông báo của bất kỳ ai; nay chỉ cho chính mình hoặc người được phát thông báo.
**Nhẹ — `vpp_nguoi_ky(p_don)`** trả tên người gửi của bất kỳ đơn nào; nay giới hạn trong khoa mình hoặc người xem được tài chính.

**Đã kiểm và ĐẠT:** Việc, Vật tư, hồ sơ người dùng, thông báo đều đúng phạm vi (nhân viên thường đọc 0 việc, 0 đơn VPP, 1 hồ sơ của chính mình; trưởng khoa đọc 9 hồ sơ đúng khoa mình). Năm hàm tài chính VPP (`vpp_tong_hop`, `vpp_phan_bo`, `vpp_bang_gia`, `vpp_tinh_hinh`, `vpp_phieu_cap_phat`) đều đã có chốt `la_tchc() or xem_tai_chinh()` bên trong. Cả 11 Edge Function đều tự kiểm tra quyền (khoá `x-push-key` hoặc `getUser` + vai trò). App không ghi thẳng vào bảng nào thiếu chính sách ghi.

**Kiểm thử đêm** `kiem_thu_pq` tăng từ 4 lên 8 mục, thêm: P5 hai bảng đổi trực không trỏ vòng, P6 hàm nội bộ đã khoá, P7 lịch công tác giới hạn theo thành phần, P8 mọi bảng đều bật RLS.

**Cần anh Linh quyết — quyền phát thông báo đang theo KHOA, không theo người.** `duoc_phat()` cho phép bất kỳ ai thuộc khoa có cờ `duoc_phat_thong_bao`. Hiện 4 đơn vị bật cờ (BGĐ, KHTH, TCHC, TCKT) nghĩa là **17 nhân viên thường** phát được thông báo toàn viện và tạo lịch công tác. Không sửa vội vì chị Lê Thanh Thảo (nhân viên TCHC) đang tạo phần lớn lịch — siết theo chức vụ là chặn luôn chị. Đề xuất: thêm cờ **theo từng người** trong màn Người dùng & phân quyền, giống `nhap_tc` / `duoc_xep_lich`.

## v184 — Thông báo: nhân viên soạn, trưởng bộ phận kiểm duyệt rồi mới phát

Anh Linh chốt 08/12: giữ nguyên 4 đơn vị được phát (BGĐ, KHTH, TCHC, TCKT), nhưng **nhân viên thường chỉ soạn**; tin phải qua trưởng bộ phận duyệt. **Trưởng khoa, BGĐ, TCHC và quản trị phát thẳng.**

**Luồng.** Nhân viên bấm "Gửi trưởng bộ phận duyệt" → tin lưu ở trạng thái `cho_duyet`, **chưa có người nhận nào** nên không ai nhận được gì; app nhắn riêng cho người duyệt. Người duyệt mở tin, bấm *Duyệt và phát* (lúc này mới sinh danh sách người nhận và bắn thông báo) hoặc *Trả lại* kèm ý kiến. Tin bị trả lại quay về tác giả, sửa trên chính tin đó rồi gửi lại.

**Ai duyệt cho ai.** Trưởng khoa duyệt tin của người trong khoa mình; BGĐ/TCHC/quản trị duyệt được tất cả. Không ai tự duyệt tin của chính mình.
**Đường lui bắt buộc:** PHÒNG TCKT hiện **không có trưởng khoa nào** (6 người đều là nhân viên). Nếu không có đường lui thì tin của TCKT nằm chết không ai duyệt, nên `ds_nguoi_duyet()` tự chuyển lên BGĐ và TCHC khi khoa không có trưởng.

**Kỹ thuật.** `thong_bao` thêm `trang_thai` (`cho_duyet`/`da_phat`/`tra_lai`), `nguoi_duyet`, `duyet_luc`, `y_kien_duyet`; dữ liệu cũ mặc định `da_phat`. Hàm mới `tu_phat_duoc()`, `duyet_duoc_tin_cua()`, `ds_nguoi_duyet()`, `duyet_thong_bao()`. `phat_thong_bao()` thêm `p_sua_id` để soạn lại tin bị trả về trên chính tin đó, không đẻ tin mới. Chính sách xem của `thong_bao` mở thêm cho người duyệt đọc tin chưa phát.

**Đã chạy thử trọn vòng trên dữ liệu thật:** chị Lê Thanh Thảo (nhân viên TCHC) soạn → trạng thái `cho_duyet`, 0 người nhận, người duyệt được chỉ đúng là chị Nguyễn Thị Kim Chi (trưởng phòng TCHC); chị Hồ Kim Ngân không đọc được tin đang chờ; chị Kim Chi duyệt → `da_phat`, sinh 95 người nhận.

## v185 — Phạm vi phát thông báo theo vai trò

Anh Linh chốt 08/12: **chỉ 4 đơn vị có cờ `duoc_phat_thong_bao` (BGĐ, KHTH, TCHC, TCKT) mới phát được TOÀN VIỆN. Trưởng khoa các khoa khác chỉ phát trong KHOA MÌNH.** Nhân viên khoa không có cờ thì không phát được gì.

- Hàm mới `pham_vi_phat()` trả `toan_vien` / `khoa` / `khong`.
- `phat_thong_bao()` chặn **ở máy chủ**, không chỉ ẩn nút: trưởng khoa ép `p_toan_vien=true` thì báo lỗi; chọn khoa khác thì bị ép về đúng khoa mình.
- Màn soạn tin: trưởng khoa không còn ô chọn nơi nhận, thay bằng dòng "Trong &lt;khoa&gt; — trưởng khoa không gửi ra toàn viện".
- Lưu ý: `duoc_phat()` giữ nguyên cho **lịch công tác**, không nới cho trưởng khoa — phát thông báo và ghi lịch công tác nay là hai quyền khác nhau.

Đã thử ở máy chủ: trưởng khoa Khoa Nội ép toàn viện → bị từ chối; chọn Khoa Sản → bị ép về Khoa Nội.

## v186 — Chốt kỳ xong thì màn Vật tư trắng trơn

**Hiện tượng.** Anh Linh báo "vật tư không lên được".

**Nguyên nhân — không phải phân quyền.** Kỳ 01/2027 là kỳ duy nhất trong bảng, và chị Lê Thanh Thảo đã **chốt (khoá) lúc 08:51 ngày 07/12**. Hàm `nap()` của `vpp.js` chỉ lấy kỳ có `trang_thai='mo'`, không tìm thấy kỳ nào nên trả về sớm và màn hình in "Chưa có kỳ nào đang mở" — nhìn y như app hỏng. Khoa cũng không xem lại được đơn đã gửi.

**Sửa.** `nap()` lấy **kỳ mới nhất bất kể trạng thái**. Thêm `kyMo()`; `suaDuoc()` nay đòi kỳ phải đang mở, nên kỳ đã chốt thì không sửa được đơn kể cả đơn còn đang nhập dở. Kỳ đã chốt vẫn hiện đầy đủ ở chế độ chỉ xem, kèm dòng: "Kỳ này đã chốt lúc …, không đăng ký hay sửa được nữa. Cần bổ sung thì báo phòng Tổ chức Hành chính."

**Bài học ghi lại:** trạng thái "không có dữ liệu" và "dữ liệu bị khoá" phải nói khác nhau. Gộp làm một là người dùng tưởng hỏng.

## v187 — Chọn kỳ: ưu tiên kỳ đang mở, không phải kỳ mới nhất

v186 cho `nap()` lấy kỳ mới nhất theo tháng. Nhưng kỳ 01/2027 (đã khoá) mới hơn kỳ 12/2026, nên mở kỳ 12/2026 xong app vẫn bám vào 01/2027 và không khoa nào đăng ký được. Nay: **ưu tiên kỳ đang mở; không có kỳ mở nào thì lấy kỳ mới nhất để xem lại.**

## v188 — Đặt vật tư: gõ số lượng ngay trên dòng danh mục

**Chỗ mệt thật sự** không phải thiếu ô số lượng, mà là phải cuộn. Trên điện thoại hai khối xếp dọc "Hàng đã chọn" trên, "Chọn hàng" dưới: mỗi món là cuộn xuống tìm → bấm Thêm → món rơi lên khối trên với số lượng 1 → cuộn ngược lên sửa số → cuộn xuống tìm món kế. Đăng ký 20 món là 40 lần cuộn.

**Không làm:** gắn ô số lượng vào mọi dòng danh mục. 329 dòng, 95% ô bỏ trống, dễ gõ số xong quên bấm Thêm, và lúc gõ không thấy tổng tiền so với định mức.

**Đã làm:**
- Món **đã chọn** hiện ô số lượng ngay tại dòng danh mục: `−` `[số]` `+` và nút bỏ món. Món **chưa chọn** vẫn chỉ có nút Thêm, nên danh sách không biến thành 329 ô nhập.
- Thêm xong **con trỏ nhảy thẳng vào ô số lượng** của đúng món đó, gõ số được ngay.
- Bớt về 0 thì bỏ món khỏi đơn, không báo lỗi "số lượng phải lớn hơn 0".
- Đổi số lượng chỉ sửa đúng ô đó, **không vẽ lại cả danh mục** — vẽ lại là mất chỗ đang gõ và tốn thêm một vòng hỏi máy chủ cho mỗi lần bấm.
- **Điện thoại đảo thứ tự:** Chọn hàng lên trên, Hàng đã chọn xuống dưới.
- **Thanh tổng dính đáy** hiện tổng từng nhóm so với định mức và tổng cộng, nhóm vượt tô đỏ. Phải đặt `bottom: 94px + safe-area` vì thanh điều hướng cao 86px — lần đầu để `bottom: 4px` thì thanh tổng nằm lọt dưới thanh điều hướng, không ai thấy.

Thao tác nay còn: tìm → bấm → gõ số → tìm món kế, không cuộn lần nào.

**Sửa kèm:** cảnh báo *Vượt định mức* và *Phòng trả lại* trước đây dùng `.canhbao` nền xanh nhạt chữ xanh ô-liu — đọc ra "mọi thứ ổn", sai hẳn ý. Thêm `.canhbao.nang` màu đỏ gạch cho loại cảnh báo cần phản ứng.

## v189 — Bàn phím ảo bật lên là mọi thứ bám đáy nhảy loạn

**Nguyên nhân.** Bàn phím mở thì vùng nhìn thấy co lại, nhưng thanh điều hướng (`position:fixed`) và thanh tổng (`position:sticky`) vẫn bám đáy khung TRANG, không bám đáy vùng nhìn thấy. Nên chúng nhảy, có máy còn nằm đè lên bàn phím. Thêm nữa, bấm `+`/`−` làm con trỏ rời ô đang gõ → bàn phím đóng rồi mở lại → giật thêm một nhịp mỗi lần bấm.

**Cách xử.**
- Nhận biết bàn phím bằng `visualViewport`: đo phần bị che `innerHeight − vv.height − vv.offsetTop`, quá **120px** thì coi là bàn phím mở (ngưỡng này để không nhầm với thanh địa chỉ trình duyệt co giãn khi cuộn).
- Lúc đó gắn lớp `body.ban-phim`: **giấu thanh điều hướng**, **thả thanh tổng về dòng thường**, bỏ chừa chỗ dưới chân trang. Màn hình thành một dải cuộn thẳng, không còn gì bập bềnh. Chỉ áp cho khổ điện thoại — màn máy tính không có bàn phím ảo và thanh điều hướng ở đó là cột bên trái, giấu đi là mất đường đi.
- Nút `+`, `−`, bỏ món chặn `mousedown` nên **không cướp con trỏ** khỏi ô đang gõ; thêm `type="button"`.

Đã giả lập thu nhỏ `visualViewport` để kiểm: trước — nav `flex`, thanh tổng `sticky`; bàn phím mở — nav `none`, thanh tổng `static`; đóng lại — trả về như cũ.

## v190 — Phòng TCHC sửa thẳng số lượng của khoa

Chị Lê Thanh Thảo duyệt đơn vật tư và cần cắt bớt số lượng ngay trên màn duyệt, không phải trả lại cho khoa sửa rồi chờ gửi lại.

**Lỗi tìm thấy khi làm.** `laTCHC()` trong `vpp.js` suy quyền từ vai trò: `la_quan_tri || vai_tro==='tchc'`. Chị Thảo vai trò `nhan_vien`, chỉ có cờ `nhap_tc` — nên theo hàm này chị **không phải** TCHC, trong khi hàm `la_tchc()` bên máy chủ lại tính cờ `nhap_tc` và cho chị toàn quyền. Hai bên lệch nhau. (Hàm cũ đang là mã chết, không chỗ nào gọi, nên chưa gây hậu quả.) Nay quyền **hỏi thẳng máy chủ** qua `rpc('la_tchc')`.

**Quy tắc sửa.** Phòng chỉ sửa khi đơn ở `da_gui` hoặc `da_duyet` (lúc đó khoa đã hết quyền sửa, không giành bàn phím với nhau) **và kỳ còn mở**. Kỳ đã chốt thì số liệu đóng băng.

**Không để sửa chui.** Thêm cột `vpp_dang_ky_ct.so_luong_khoa` giữ con số khoa đăng ký ban đầu, chỉ ghi ở **lần sửa đầu tiên** để sửa lần hai không đè mất gốc. Cả hai màn đều hiện:
- Màn duyệt của phòng: "Khoa đăng ký 12 Cây".
- Màn của khoa: "Khoa đăng ký 12, phòng sửa còn 8" — khoa biết ngay, không để tới lúc nhận hàng mới ngã ngửa.
Mỗi lần sửa ghi một dòng `nhat_ky` (`vpp_sua_sl` / `vpp_bo_mon`) kèm số cũ, số mới, số gốc của khoa.

Sửa xong nạp lại `vpp_tinh_hinh` để cột chi phí và cảnh báo vượt định mức khớp số mới.

Đã thử trên dữ liệu thật: chị Thảo qua được chốt chặn quyền, chỉ vướng chốt trạng thái ("Đơn đang ở tra_lai, khoa còn sửa được nên phòng chưa sửa thay"); chị Hồ Kim Ngân bị chặn ngay ở chốt quyền.

## v191 — Gộp "Danh mục" và "Bảng giá theo kỳ"; làm rõ chỗ gửi lại đơn

**Gộp hai màn.** Danh mục vốn đã có giá, mà tách hai chỗ thì sửa giá một nơi, bật/tắt món một nơi khác. Nay còn **một màn "Danh mục và giá"**: chọn kỳ ở đầu, rồi trên cùng một bảng có tên hàng, ĐVT, **giá kỳ trước**, **giá kỳ này** (gõ sửa tại chỗ), chênh lệch, và nút ngừng dùng / dùng lại. Form thêm món nằm ngay trên bảng. Thêm bộ lọc *"Hiện cả món đã ngừng dùng"*.
- Giữ phân biệt quan trọng: `vpp_danh_muc.gia_mua` là giá đứng của món, còn `vpp_bao_gia(ky_id, ma, don_gia)` là giá **của riêng tháng đó** — đây mới là con số đi vào tờ trình. Gộp màn chứ không gộp dữ liệu.
- `vpp_bang_gia()` thêm cột `dang_dung` và tham số `p_ca` để xem cả món đã ngừng.
- Màn Tôi còn một nút thay vì hai. `VPP.dm()` giữ lại, trỏ vào màn gộp.

**Chuyện "trả lại xong không gửi lại được".** Dựng lại trên khung thử với đúng tình huống (đơn `tra_lai`, kỳ mở, người dùng TCHC) thì **nút Gửi vẫn hiện** — mã không hỏng. Nguyên nhân thật gần như chắc là máy anh Linh còn giữ bản cũ v186 trở về trước: lúc đó `nap()` bám kỳ **mới nhất theo tháng** là 01/2027 đang khoá, nên `kyMo()` sai → không có nút Gửi. v187 đã sửa (ưu tiên kỳ đang mở).

Dù vậy chỗ này vẫn im lặng khó hiểu nên đã làm rõ:
- Đơn bị trả lại thì nút ghi **"Gửi lại"** thay vì "Gửi".
- **Không phải trưởng khoa** thì trước đây chỗ đó trống trơn — sửa xong không hiểu sao không gửi được. Nay ghi rõ: *"Sửa xong rồi nhờ trưởng khoa bấm Gửi — chỉ trưởng khoa nộp đơn được."*

**Ghi nhớ về khung thử:** `vpp.js` đọc `window.BVAPP`, không phải `window.A`. Giả lập nhầm `window.A` thì `me` rỗng, `laTruongKhoa()` trả false và sinh ra "lỗi" không có thật — đã mất một lúc vì chuyện này.

## v192 — Bỏ dòng chú thích thừa ở màn đặt vật tư

v191 thêm dòng "Sửa xong rồi nhờ trưởng khoa bấm Gửi…" cho người không phải trưởng khoa. Anh Linh bỏ: không cần ghi vào màn hình, không có nút Gửi là đủ hiểu.

**Kiểm lại ai nộp đơn được (08/12).** Điều dưỡng trưởng khoa **đã nộp được sẵn** vì trong hệ thống họ đang để vai trò `truong_khoa`: chị Nguyễn Thu Hương (HSCC), chị Huỳnh Ngọc Như Anh (Khám bệnh), chị Dư Ngọc Diệu Anh (Ngoại), chị Nguyễn Thị Long (Nhi), chị Nguyễn Thị Kim Chi (TCHC). Khoa Ngoại, Nhi, Khám bệnh, HSCC có cả bác sĩ trưởng khoa lẫn điều dưỡng trưởng, cả hai đều nộp được.

**Lỗ hổng thật:** **PHÒNG TCKT** (6 người) và **BAN GIÁM ĐỐC** không có ai mang vai trò `truong_khoa`, nên **không ai nộp được đơn vật tư của hai đơn vị này**.

## v193 — Cờ "Nộp đơn vật tư" theo từng người

Nộp đơn vật tư và làm trưởng khoa là hai chuyện khác nhau. PHÒNG TCKT và BAN GIÁM ĐỐC không có ai mang vai trò `truong_khoa` nên không ai nộp được đơn; mà phong một người làm trưởng khoa chỉ để nộp đơn thì kéo theo cả đống quyền khác (duyệt đổi trực, xem hồ sơ cả khoa…).

- Thêm cờ `nguoi_dung.duoc_nop_don`, bật/tắt từng người trong màn **Người dùng & phân quyền**, cạnh *Nhập chi phí* và *Xếp lịch trực*.
- `laTruongKhoa()` đổi tên thành `duocNopDon()`: trưởng khoa (gồm điều dưỡng trưởng, vì họ đang để vai trò `truong_khoa`), TCHC, BGĐ, quản trị mặc nhiên có quyền; ngoài ra ai được bật cờ.
- Anh Linh chỉ định 08/12: **Lưu Văn Huy** (P.KHTH), **Đinh Thị Thu Hiền** (TCKT), **Lê Thanh Thảo** (P.TCHC).

Sau khi bật, **cả 12 khoa/phòng đều có người nộp được đơn** — trước đó TCKT trống hoàn toàn.

## v194 — Bàn phím trên Android: cách nhận biết cũ không ăn

Ảnh anh Linh gửi (Android, chế độ tối, bàn phím đang mở) cho thấy thanh tổng **vẫn dính đáy và đè lên dòng đầu của đơn**.

**Vì sao v189 không ăn.** Cách cũ đo `innerHeight − visualViewport.height`. Trên iOS bàn phím chỉ co vùng nhìn thấy nên hiệu số này lớn. Nhưng **Android — và PWA đã cài vào máy — thu nhỏ luôn khung trang**, `innerHeight` co theo, hiệu số ≈ 0, không bao giờ vượt ngưỡng 120px. Tui viết cách đo chỉ đúng cho một loại máy rồi tưởng xong.

**Cách mới.** Mốc chính là **con trỏ đang nằm trong ô nhập** (`focusin`/`focusout` bắt ở tầng capture để nghe được cả ô nằm sâu trong màn); `visualViewport` chỉ còn là dấu phụ. Chờ 80ms rồi mới xét, để nhảy từ ô này sang ô kia không làm thanh điều hướng chớp tắt. Đã thử cả hai kiểu máy trong khung thử.

**Thanh tổng lúc bàn phím mở: giấu hẳn.** v189 để `position:static`, nhưng nó vẫn chen vào giữa trang. Đang gõ số thì không cần thanh tổng.

**Sửa kèm — định mức 0 bị tô đỏ oan.** Ảnh cho thấy "Biểu mẫu 108.900 đ / 0 đ" màu đỏ. Định mức bằng 0 hoặc chưa có dòng nào nghĩa là **chưa đặt định mức**, không phải định mức bằng không. Nay không hiện "/ 0 đ" và không tô đỏ nữa — áp cho cả thanh tổng lẫn bảng đơn.

## v195 — Bấm một cái chờ gần một giây

Anh Linh báo "bà con la làng", bấm `+` phải chờ gần 1s. Nguyên nhân: mỗi lần bấm đều **chờ máy chủ trả lời xong rồi mới đổi số trên màn**. Trên 4G một lượt đi về là 400–700ms.

**Đổi ngay, ghi sau.**
- Bấm `+`/`−` hay gõ số: đổi ngay trên màn và tính lại tổng, rồi **gom 400ms** mới ghi xuống máy chủ một lượt. Bấm liên tiếp 5 cái chỉ tốn **một** lượt ghi thay vì năm.
- Ghi hỏng thì trả số về như cũ và báo — màn hình không được nói dối.
- Ghi nốt số đang chờ khi: bấm Gửi đơn, rời màn Vật tư, chuyển sang app khác, tắt app.

**Thêm món bớt ba lượt đi về.** Trước đây mỗi món là: tạo đơn (nếu chưa có) → chèn dòng → hỏi tên/nhóm/ĐVT → hỏi giá → tải lại cả bảng kết quả tìm. Nay tên/nhóm/ĐVT lấy từ chính dòng vừa bấm (gắn sẵn vào `<tr>`), giá lấy từ bảng giá **nạp một lần** lúc mở màn, và chỉ ô vừa bấm đổi thành ô số lượng chứ không vẽ lại cả bảng. Bỏ món cũng vậy.

**Một cái bẫy phải vá kèm:** thêm món chạy ngầm, nếu câu ghi số lượng chạy trước khi câu chèn dòng xong thì nó không khớp dòng nào, **lặng lẽ không làm gì**, và số lượng kẹt ở 1. Nay ghi số lượng phải chờ câu chèn của đúng món đó xong.

Đo trong khung thử với mạng giả lập 600ms mỗi lượt: bấm một cái **số đổi sau 45ms** (trước là >600ms); bấm thêm 4 cái liền tay → số lên đúng 15, chỉ **1 lượt ghi**.

**Lỗi của v193 vá kèm:** bật cờ *Nộp đơn vật tư* cho anh Lưu Văn Huy và chị Đinh Thị Thu Hiền nhưng quên mở cửa vào màn — điều kiện hiện tab Vật tư chưa tính cờ này nên hai người vẫn không thấy tab.

## v196 — Mở app chậm: ba thủ phạm

Anh Linh báo "ae la làng load chậm lắm". Đo rồi mới sửa, không đoán.

**1. Service worker hỏi mạng TRƯỚC cho mọi tệp — và còn `cache:'no-store'`.** Nghĩa là mỗi lần mở app tải lại trọn **333KB** mã nguồn cộng thư viện Supabase, bỏ qua cả bộ nhớ đệm của trình duyệt; kho đệm chỉ dùng khi mất mạng. Đây là thủ phạm nặng nhất.
- Nay **tệp tĩnh lấy từ đệm trước**, chỉ hỏi mạng khi đệm không có. An toàn vì mỗi bản có kho đệm riêng (`bv-v196`) và mọi tệp mang số `?v=`.
- Riêng `index.html` vẫn hỏi mạng trước — nó chỉ 1KB và mang số phiên bản, cũ là kẹt bản cũ mãi mãi.
- **Bẫy đã vấp:** kho đệm lưu `app.js` nhưng trang gọi `app.js?v=196` — khác địa chỉ nên `caches.match` **trượt hết**. Sửa bằng `{ignoreSearch:true}`. Trước khi tìm ra chỗ này, bật đệm xong đo vẫn thấy tải y như cũ.

**2. Chín tệp js chặn việc dựng trang.** Thêm `defer` cho tất cả. Font Google cũng đang chặn lần vẽ đầu — chuyển sang nạp không chặn, và bỏ nét 900 của Roboto (không chỗ nào dùng mà vẫn tải).

**3. Bốn câu hỏi máy chủ lúc khởi động xếp hàng nối đuôi:** hồ sơ của mình → danh bạ → phạm vi phát → quyền tự phát. Trên 4G là bốn lượt đi về trước khi thấy gì. Nay bắn cùng lúc — chúng không cần nhau, chỉ cần phiên đăng nhập.

**Đo trong khung thử (máy chủ tĩnh + service worker thật):**
- Lần mở đầu: 13 tệp, 206KB từ mạng.
- Lần mở sau: **0 tệp, 0KB từ mạng** — cả 12 tệp js/css lấy từ đệm. Tổng thời gian lấy tệp 188ms, trước là ~500ms và tải lại toàn bộ.

### 08/12 — Thêm người nộp đơn vật tư

Chị **Nguyễn Thị Phượng** (Khoa Nội) — anh Linh cho biết chị là **phụ trách điều dưỡng trưởng Khoa Nội** — đã bật cờ *Nộp đơn vật tư*. Khoa Nội nay có hai người nộp được: BS Nguyễn Đắc Lộc (trưởng khoa) và chị Phượng.

Chức vụ của chị trong hệ thống vẫn đang ghi là "Điều dưỡng", chưa đổi — chức vụ còn đi vào các danh sách nhân sự và báo cáo nên chờ anh Linh quyết.

## v197 — Việc: chỉ người nhận và người giao xem được

**Lỗi.** Chị Nguyễn Thị Kim Chi (trưởng phòng TCHC) xem được 6 việc chị Lê Thanh Thảo **tự giao cho mình**. Luật cũ `viec_xem` dùng `trong_pham_vi(nguoi_nhan)`, trong đó có vế "tôi là trưởng khoa và người kia cùng khoa với tôi".

**Anh Linh chốt (08/12), chọn mức chặt nhất:** việc chỉ **người nhận** và **người giao** xem được. Không ngoại lệ cho trưởng khoa, BGĐ, TCHC, kể cả quản trị. Anh Linh biết và chấp nhận là chính anh cũng không còn xem được việc người khác tự giao.

- `viec_xem` còn đúng hai vế: `nguoi_nhan = tôi` hoặc `nguoi_giao = tôi`.
- `ct_xem` (cập nhật hiện trạng) trước đây **chép lại** luật cũ nên sửa luật việc mà quên chỗ này là người ta vẫn đọc được diễn biến của một việc họ không xem được. Nay nó chỉ hỏi "việc này tôi xem được không" (`exists(select 1 from viec ...)`), tự đi theo mãi mãi.
- `van_ban_viec` vốn đã hỏi qua bảng `viec` nên tự khớp.
- **Báo cáo tuần không ảnh hưởng:** Edge Function chạy bằng `service_role`, không chịu RLS, vẫn gom đủ việc toàn viện.

**Kiểm sau khi sửa:** chị Kim Chi từ "thấy hết việc phòng TCHC" còn **1 việc của chính chị**; chị Thảo thấy 29 việc của mình; anh Linh thấy 11 việc mình giao hoặc nhận.

**Kiểm thử đêm** `kiem_thu_pq` thêm P9 (việc chỉ hai bên xem được) và P10 (cập nhật hiện trạng đi theo phạm vi của việc).
Bẫy khi viết P9: chuỗi chính sách có đoạn `nd_hien_tai(id, auth_id, …, la_quan_tri, …)` — đó là **danh sách cột** của hàm chứ không phải phép kiểm quyền, tìm chữ `la_quan_tri` trong đó là báo lỗi oan.

## v209 — Chậm khi bấm việc / đọc thông báo, quyền Vật tư, 5 lỗi loi_app (11/12/2026, CHƯA ĐƯA LÊN)

Anh Linh: *"rất là lag sau khi nhấn 1-2 việc, đọc thông báo load không nổi… chỉ những ai lên vật tư mới thấy menu vật tư, 2 PGĐ không cần thấy"*.

**Đo trước:** câu truy vấn nặng nhất (danh sách thông báo dưới RLS, quyền người dùng thật) chạy 5ms. Máy chủ không phải thủ phạm; chậm nằm ở app:
1. Mở chi tiết việc ký link **từng ảnh nối đuôi** (8 ảnh = 8 lượt đi về). Nay ảnh ký một lượt (`createSignedUrls`), tệp chạy song song.
2. Bấm Gửi cập nhật chờ GPS **tới 20 giây** (10s độ chính xác cao + 10s thường) trước khi làm gì. Nay tối đa ~8s, nhận vị trí vừa có trong 30s, nén ảnh cùng lúc.
3. **Màn tải muộn đè màn mới**: bấm việc A rồi việc B, A về sau thì đè B. Nay mỗi lần đổi màn tăng `LUOT`, màn về muộn tự bỏ.
4. **Tự bấm "Đã đọc" kéo mình về danh sách**: realtime bắt cả sự kiện UPDATE của chính mình → vẽ danh sách đè lên chi tiết đang đọc, song song với lần tải lại chi tiết. Nay chỉ tin MỚI (INSERT) mới báo; đang ở chi tiết thì chỉ toast. "Đã đọc" đổi tại chỗ. Chi tiết thông báo bắn 3 câu cùng lúc.
5. `serviceWorker.ready` không bao giờ xong trên vài trình duyệt (trong Zalo) → màn Việc treo "Đang tải". Nay chờ tối đa 2s.

**Vật tư:** một luật `thayVatTu()` = quản trị · người nhập chi phí · cờ *Nộp đơn vật tư*. Trước đây nút và cửa `#vt` dùng 2 điều kiện khác nhau (chị Kim Chi có cờ mà không thấy nút; BGĐ và mọi bác sĩ trưởng khoa đều thấy). **Lỗ hổng máy chủ:** chính sách ghi `vpp_dang_ky(_ct)` chỉ hỏi "cùng khoa" — thử trong giao dịch đã hoàn tác: nhân viên thường Khoa Nội và PGĐ đều TẠO ĐƯỢC đơn qua API. `supabase/sql/v209_quyen_vat_tu.sql` thêm `duoc_len_vt()` vào mọi chính sách ghi; thử lại: hai người đó bị chặn, chị Phượng (có cờ) vẫn ghi được. Kiểm thử đêm thêm P11. Anh Linh chốt 11/12 bật cờ cho 7 người: Nguyễn Thu Hương, Huỳnh Ngọc Như Anh, Dư Ngọc Diệu Anh, Nguyễn Thị Long, Ngô Thị Hải Yến, Nguyễn Kim Ngọc Diệp, Trần Thanh Nam (cùng 5 người đã có cờ từ trước). **Phải chạy cùng lúc với bản app**, vì app mới giấu Vật tư với trưởng khoa không có cờ.

**loi_app v208:** #30 việc không tải được (null) → báo thay vì nổ; #29/#33 đọc ô nhập trước await (và khoá nút Lưu lịch — bấm 2 lần từng tạo 2 lịch, nhắn 2 lần); #31 `isReCreate` do Zalo chèn → bỏ qua; #26 IndexedDB hỏng → hàng đợi tạm trong bộ nhớ, lỗi mở kho không còn xoá trắng màn.

**Giao nhiều người — chủ trì + phối hợp (v209b, anh Linh chọn cách 1).** `viec.nguoi_nhan` vẫn là MỘT người chủ trì: chỉ người này đổi trạng thái, ghi bước, báo hoàn thành; người giao xác nhận đóng như cũ. Bảng mới `viec_phoi_hop` (tối đa 5 người/việc). Người phối hợp: xem việc, gửi ghi chú/ảnh/file (máy chủ đòi `trang_thai` và `buoc` rỗng), không sửa việc. Chỉ người giao thêm/bớt, trong đúng phạm vi được giao việc (trigger `tg_viec_phoi_hop`), thêm là có push "Phối hợp: …". Tab Tôi và bảng năm liệt kê cả việc phối hợp (ghi "Phối hợp · chủ trì …"). Nhắc hạn và báo cáo tuần vẫn tính theo chủ trì. Thử trong giao dịch đã hoàn tác với người thật: thêm người ngoài khoa bị chặn, người thứ 6 bị chặn, phối hợp đổi trạng thái/sửa việc/tự thêm người bị chặn, người ngoài không thấy việc. Kiểm thử đêm thêm P12.

Nhân tiện vá 2 bài đỏ có sẵn của `kiem_thu()`: A2 (anon còn quyền ghi `lich_cong_tac_khoa`) và A7 (2 khoá ngoại thiếu index).

**Quản trị tự lo người dùng (v209c, anh Linh xin 11/12).** Màn *Người dùng & phân quyền* (tab Tôi, chỉ quản trị) đã có từ v208: thêm người, sửa vai trò/khoa/chức vụ/cờ, đổi số, đặt lại mật khẩu, khoá. Bổ sung: sửa **họ tên**; nút **Tạo tài khoản đăng nhập** cho hồ sơ có sẵn mà chưa có tài khoản (vd. Nguyễn Thị Kim Hằng) và lọc nhanh những người này; thêm người trùng tên một hồ sơ chưa có tài khoản thì hỏi lại thay vì sinh người thứ hai; lỗi từ máy chủ hiện đúng lý do. Máy chủ: Edge Function `quan-tri-nd` (service role, chỉ quản trị đang hoạt động gọi được) thêm việc `tao_tk`, ghi nhật ký `tao_tai_khoan`; trigger mới `tr_chan_sua_dang_nhap` cấm app sửa thẳng `so_dien_thoai`/`auth_id` (phải qua Edge Function để số đăng nhập và tài khoản luôn khớp); chốt "luôn còn ít nhất 1 quản trị" giữ nguyên. Kiểm thử đêm thêm P13. Chị Lê Thanh Thảo (quản trị từ 10/12) đã thử bằng quyền của chị trong giao dịch hoàn tác: thấy 97 người, sửa được, Edge Function nhận.

**Thứ tự đưa lên:** chạy `v209_quyen_vat_tu.sql`, `v209b_phoi_hop.sql`, `v209c_nguoi_dung.sql`, đưa lại Edge Function `quan-tri-nd`, chạy `kiem_thu()` và `kiem_thu_pq()`, rồi mới đẩy nhánh lên main.

Kiểm thử: `tests/v209.test.js` (62 mục). Bài kiểm thử giao diện chạy trình duyệt (playwright) chưa chạy được trong môi trường này.

## v210 — Tối ưu tốc độ cho cả trăm người dùng cùng lúc (11/12/2026, nhánh toi-uu/v210)
Anh Linh: "Vẫn load chậm… GPS chỉ bật khi nhân viên bấm hoàn tất… cả trăm người ngậm session… tối ưu mức cao nhất".

**Đo trước (nhật ký cổng Supabase 24 giờ):** mỗi lượt hỏi máy chủ mất 100–650 ms đi về, trong khi máy chủ tự chạy chỉ 7–31 ms (dữ liệu nhỏ: 49 việc, 40 cập nhật). Chậm do số lượt đi về và chờ, không do dữ liệu. Truy vấn nặng nhất của CSDL là realtime dò WAL (992.902 lần, ~5.000 giây từ 05/11).

| Hạng mục | Trước | Sau |
|---|---|---|
| Mở app (lượt hỏi chặn) | ~11 lượt + 1 websocket giữ suốt phiên | 4 lượt (danh bạ lấy từ máy), 0 websocket |
| Gửi cập nhật thường | chờ GPS tới ~8 giây | gửi ngay, GPS chỉ khi Báo hoàn thành / bước cuối |
| Mở một việc | 3 truy vấn → ký ảnh → ký từng tệp rồi mới vẽ | 3 truy vấn → vẽ ngay; ảnh gắn sau, tệp ký khi bấm |
| Mã JS nạp lúc mở | ~230 KB module | bớt ~111 KB (kh, tracuu, thuoc, vpp, nd tải khi mở) |
| Màn Việc / Giao | 2 truy vấn trùng cho bảng năm | 1 truy vấn dùng chung |

**Thay đổi:** bỏ kênh realtime; tin mới báo qua push → service worker nhắn trang đếm lại; quay lại app đếm tối đa 1 lần/30 giây. Quyền phát tin tính trên máy từ hồ sơ (khớp hàm pham_vi_phat/tu_phat_duoc; RLS vẫn chặn khi ghi). Đăng ký push 6 giờ/lần thay vì mỗi lần mở. Không đổi CSDL.

**Việc có thể làm tiếp (cần anh đồng ý):** bỏ thong_bao_nguoi_nhan khỏi publication realtime sau khi v210 chạy ổn; giãn cron nhac_lich_ct (đang mỗi phút).

## v211 — Mở app nhanh hơn, máy nào cũng nhận đúng bản mới (11/12/2026, nhánh toi-uu/v211)

**Vì sao:** sau v210 nhật ký máy chủ vẫn thấy máy chạy mã cũ (SW cũ trả app.js cũ cho cả địa chỉ ?v= mới, có máy phải tải lại ~4 lần); lúc mở app chờ 3 lượt hỏi nối nhau (~2,5–3 giây khi mạng lạnh); mã chưa thu gọn.

1. **Bản mới tới máy chắc chắn:** sw.js chỉ đọc bộ đệm của chính phiên bản mình, tải trang luôn hỏi mạng trước (no-cache), cài bằng cache:'reload'. index.html tự kiểm: nếu mã chạy khác bản của trang thì xoá bộ đệm, cập nhật SW, tải lại (mỗi phiên 1 lần). Có bản mới thì tải lại khi app bị ẩn; quay lại sau ≥30 phút thì hỏi bản mới.
2. **Mở app 1 lượt:** hàm `khoi_dong()` (security invoker, chịu RLS) trả hồ sơ + việc của tôi + việc phối hợp + số tin chưa đọc. App vẽ ngay từ bản lưu trên máy (chỉ khi đúng người đăng nhập), rồi cập nhật theo máy chủ. Đăng xuất / bị khoá / mất phiên đều xoá bản lưu.
3. **Phần miễn phí ở tầng mạng:** preconnect tới máy chủ, bớt lượt hỏi. Không nâng gói Supabase (tốn tiền, cần anh duyệt riêng).
4. **Thu gọn mã:** tools/thu_gon.sh (esbuild, giữ tên biến, có .map). JS lúc mở nhỏ ~15%, CSS ~22% (gzip app.js 47→39 KB).

Kiểm thử: tests/v211.test.js (tĩnh, so bản thu gọn với nguồn), tests/v211_trinh_duyet.test.js (Chromium, chạy trên CI). Sửa mã nguồn xong phải chạy tools/bump.sh (hoặc thu_gon.sh) để làm lại *.min.js.

## v212 — Sửa màn Lịch trắng của v211 (11/12/2026)

**Lỗi:** v211 vẽ app ngay từ bản lưu, trước khi các tệp `defer` (lich.min.js, ct.min.js) chạy. Ai mở app thẳng vào tab Lịch (#ct) thì `window.LICHCT` chưa có → màn trắng, loi_app #36.
**Sửa:** chỉ mở app sau DOMContentLoaded (lúc mọi tệp defer đã chạy); tab Lịch/Lịch trực tự tải mã nếu thiếu.
**Kiểm thử mới:** tests/v212_trinh_duyet.test.js — nạp đúng thứ tự thẻ script như index.html, mở thẳng vào từng tab có bản lưu, bấm qua mọi tab (2 vai trò); chạy máy chủ thật, cài v210 cho service worker giữ rồi đưa bản mới: máy nhận bản mới sau 1 lần mở lại, không tải lại vòng.
**Chậm còn lại (đo cả ngày 11/12):** lượt hỏi đầu tiên sau khi để yên ≥15 giây mất 0,5–1 giây (có lúc 1,7–3,2 giây) ở tầng cổng Supabase; các lượt liền sau 45–150 ms. CSDL tự chạy 4–45 ms. Thử "giữ ấm" bằng lượt hỏi định kỳ từ máy chủ: không làm nhanh lượt đầu của người khác → không dùng.

## v213 — Gom lượt hỏi máy chủ ở các màn còn chậm (11/12/2026)
- Lý do: mỗi lượt hỏi đầu tiên sau ~15 giây rảnh tốn 0,5–1 giây ở cổng Supabase (DB chỉ 4–45 ms). Màn nào hỏi nhiều đợt nối đuôi thì chậm cộng dồn.
- Hàm mới trên máy chủ (SECURITY INVOKER, chỉ authenticated): `lich_truc_mo(p_tu)` trả người, vị trí, cấm, được xếp, nhóm, ca của tôi, kỳ, đổi trực, chờ duyệt; `lich_ct_mo(p_tu,p_den)` trả quyền, sự kiện, thành phần, khoa.
- Lịch trực: 4 đợt → 1. Lịch công tác: 4 đợt → 1 (tên người lấy từ danh bạ lưu trên máy). Vật tư: 6 đợt nối đuôi → 3. Tài khoản: 2 lời gọi chạy song song.
- Hàm lỗi hoặc chưa có thì app tự lùi về cách hỏi cũ.
- Thông báo và chi tiết việc đã là 1 đợt song song, giữ nguyên.
- Kiểm: so khớp 96 người với cách cũ, kiem_thu 25/25, bài mở từng tab trên trình duyệt thật (cả máy đang giữ bản cũ) qua CI.
- Lùi bản: đưa main về c05f097 (v212); hai hàm mới để lại không hại.

## v214 — Hai màn Lịch tách 3 lớp (11/12/2026)
- Mã nguồn hai màn nay ở `src/lich_truc/` và `src/lich_ct/`, mỗi màn 3 tệp: `giao_dien.js` (vẽ, bắt sự kiện) → `nghiep_vu.js` (luật xếp trực, đổi trực, dán nhanh; không đụng màn hình) → `du_lieu.js` (chỗ DUY NHẤT gọi Supabase). Luật ghi ở `src/KIEN_TRUC.md`.
- `lich.js`, `ct.js` là bản GỘP tự sinh từ `src/` (tools/thu_gon.sh). Đừng sửa tay; tests/lop.test.js bắt nếu lệch.
- Máy chủ (migration v214_lich_3_lop, quyền người gọi, khách không gọi được): `luu_lich_truc` lưu cả kỳ trong 1 giao dịch (trước: xóa rồi chèn nhiều lượt, đứt mạng giữa chừng là mất lịch), chặn ca ngoài kỳ; `xoa_ky_truc` xóa ca + kỳ cùng lúc (2→1); `lich_ct_form` lấy khoa + người + lãnh đạo cho form Lịch công tác (3→1, giữ 10 phút).
- Kiểm: tests/lich_nghiep_vu.test.js (52 bài, chạy bằng node với máy chủ giả), tests/lop.test.js (chặn giao diện gọi thẳng máy chủ), trình duyệt: mở form Lịch công tác, tạo kỳ Lịch trực.

## v215 — Màn Việc tách 3 lớp (12/12/2026)
- Mã màn Việc (Cần làm, Đã giao, tạo việc, chi tiết, cập nhật, bước, phối hợp) chuyển từ app.js sang `src/viec/` (giao_dien → nghiep_vu → du_lieu), đóng gói thành `viec.js`. app.js 1.406 → ~1.120 dòng.
- Máy chủ (migration v215_viec_3_lop, quyền người gọi, khách không gọi được): `viec_ds` (danh sách + phối hợp, 1 lượt), `viec_mo` (chi tiết + cập nhật + phối hợp: 3→1), `viec_form` (người + loại việc: 2→1, giữ 10 phút), `giao_viec` (tạo việc + người phối hợp trong 1 giao dịch, tối đa 5; trước: 3 lượt nối nhau, đứt mạng giữa chừng thì việc thiếu người phối hợp).
- Hàm chưa có thì app lùi về cách hỏi cũ.
- Kiểm: tests/viec_nghiep_vu.test.js (61 bài, node), tests/lop.test.js (chặn giao diện gọi thẳng máy chủ), v212 trình duyệt: mở danh sách, form, chi tiết, quay lại (cả khi máy chủ chưa có hàm).
- Lùi bản: main về cd28df6 (v214); 4 hàm mới để lại không hại.

## v216 — Màn Thông báo tách 3 lớp (12/12/2026)
- Mã màn Thông báo (danh sách, chi tiết, Đã đọc, duyệt tin, soạn/sửa) chuyển từ app.js sang `src/thong_bao/`, đóng gói `thongbao.js`, nạp khi mở tab lần đầu. app.js ~1.120 → 984 dòng. Luật quyền phát tin nay ở `quyenPhat()` (nghiep_vu), app.js chỉ gắn cờ `me.khoa_phat`.
- Máy chủ (migration v216_thong_bao_3_lop, quyền người gọi, khách không gọi được): `thong_bao_ds` (danh sách + giờ tôi đọc + số chưa đọc: 2–3 lượt → 1), `thong_bao_mo` (tin + giờ đọc + tình hình đọc + quyền duyệt: 3–4 → 1), `thong_bao_form` (khoa + phạm vi cũ: 2 nối đuôi → 1, danh sách khoa giữ 10 phút), `doc_thong_bao` (ghi giờ đọc đúng dòng của mình + trả số chưa đọc: 2 → 1).
- Form phát tin chặn ngay ở app: thiếu tiêu đề, thiếu nội dung, chọn khoa mà chưa tick khoa nào.
- Quy ước chung cho mọi dự án: `docs/QUY_UOC.md` (3 lớp, khai báo biến, đặt tên bảng/cột, cách truy xuất CSDL).
- Kiểm: tests/thong_bao_nghiep_vu.test.js (40 bài, node), lop.test.js, v212 trình duyệt (danh sách, chi tiết, Đã đọc, form, cả khi máy chủ chưa có hàm).
- Lùi bản: main về 2cb8222 (v215); 4 hàm mới để lại không hại.

## v217 — Màn Vật tư tách 3 lớp (12/12/2026)
- vpp.js (viết tay ~1.000 dòng, trộn hỏi máy chủ và vẽ) nay là tệp tự sinh từ `src/vat_tu/` (giao_dien → nghiep_vu → du_lieu). Luật định mức, quyền nộp đơn, kỳ mở/chốt, tổng hợp, phiếu cấp phát, đọc số thành chữ nằm ở nghiep_vu, kiểm bằng node không cần trình duyệt.
- Máy chủ (migration v217_vat_tu_3_lop, quyền người gọi, khách không gọi được): `vat_tu_mo` (màn khoa: kỳ + đơn + dòng + giá + tổ + định mức: 3 đợt nối đuôi → 1), `vat_tu_qt` (quản lý kỳ: quyền TCHC + 12 kỳ + tình hình: 3 → 1), `vat_tu_don` (phòng xem đơn một khoa: 3 nối đuôi → 1), `vat_tu_gia` (bảng giá: 3 → 1). Thiếu hàm thì app lùi về cách hỏi cũ.
- Phòng sửa số lượng của khoa: 5 lượt → 3 (không mở lại cả đơn sau khi ghi).
- Kiểm: tests/vat_tu_nghiep_vu.test.js (76 bài), vpp.test.js (169), lop.test.js, v212 trình duyệt (màn khoa, quản lý kỳ, xem đơn, bảng giá, cả khi máy chủ chưa có hàm).
- Lùi bản: main về 5ff67b1 (v216); 4 hàm mới để lại không hại.

## v218 — Màn Tài khoản, Người dùng & phân quyền, Danh mục loại việc tách 3 lớp (12/12/2026)
- Mã 3 màn chuyển từ app.js (taiKhoan, suckhoe, dsLoaiViec) và nd.js viết tay sang `src/tai_khoan/`; nd.js nay là tệp tự sinh, nạp khi mở tab Tài khoản. Luật quyền vẽ nút (`quyenTK`), lọc người, nhãn quyền, kiểm họ tên/số điện thoại, đọc ô các bước loại việc nằm ở nghiep_vu.
- Máy chủ (migration v218_tai_khoan_3_lop, quyền người gọi, khách không gọi được): `tai_khoan_mo` (quyền tài chính + ai chưa bật thông báo cho TCHC/BGĐ + sức khỏe hệ thống cho quản trị: tối đa 5 lượt → 1), `nguoi_dung_ds` (người + khoa: 2 → 1).
- Lưu hồ sơ một người: 3 lượt → 1 (lấy lại dòng đã lưu, vá tại chỗ). Tạo tài khoản/khoá/đổi số: 3 → 2. Bật/tắt thông báo không còn hỏi lại máy chủ.
- Lỗi trùng khoá tiếng Anh nay báo "Số điện thoại này đã có tài khoản"; câu tiếng Việt máy chủ trả thì giữ nguyên (trước bị cắt mất phần đầu).
- Kiểm: tests/tai_khoan_nghiep_vu.test.js (46 bài), phan_quyen, v209, lop, v212 trình duyệt (tab Tài khoản, Người dùng, mở một người, loại việc).
- Lùi bản: main về 623a573 (v217); 2 hàm mới để lại không hại.

## v219 — Màn Kế hoạch – sử dụng tách 3 lớp (12/12/2026)
- kh.js (viết tay ~300 dòng, giao diện tự gọi bảng kh_dong, kho ho-so-chi và Edge Function kh-ghi/kh-dong-bo) nay là tệp tự sinh từ `src/ke_hoach/`. Luật lọc khoản chi, nhóm cha, gom phiếu theo (khoản, tháng), mã phiếu chống cộng đôi, hoàn tác, mục A nằm ở nghiep_vu.js (chạy bằng node).
- Máy chủ (migration v219_ke_hoach_3_lop, quyền người gọi, khách không gọi được): `ke_hoach_mo` = các dòng kế hoạch + quyền nhập tài chính. Mở màn 2 lượt → 1. Nhân viên thường vẫn thấy 0 dòng (RLS khd_xem).
- Sửa kèm: ô tìm khoản chi có thẻ HTML lọt vào placeholder (hiện chữ thừa) đã bỏ.
- Kiểm: tests/ke_hoach_nghiep_vu.test.js (27 bài), tai_ho_so.test.js, giao_dien.test.js (trình duyệt), lop.test.js, v212 trình duyệt (mở Kế hoạch 1 lượt, màn nhập phiếu không hỏi thêm).
- Lùi bản: main về 063292a (v218); hàm mới để lại không hại.

## v220 — Màn Tra cứu (ICD-10, Thuốc & BHYT) tách 3 lớp (12/12/2026)
- tracuu.js + thuoc.js (viết tay, giao diện tự gọi icd10_2026, icd10_huy, dm_thuoc, thuoc_icd, icd10) gộp thành 1 tệp tự sinh `tracuu.js` từ `src/tra_cuu/`. Bỏ tc.js (từ điển dữ liệu cũ, không còn gắn vào menu; bảng tu_dien_* vẫn giữ).
- Máy chủ (migration v220_tra_cuu_3_lop, quyền người gọi, khách không gọi được):
  - `tra_thuoc_mo` = quyền gắn mã + tổng số thuốc + đã nạp ICD chưa. Mở màn Thuốc 2–3 lượt → 1.
  - `tra_thuoc_ct(id)` = thuốc + mã ICD đã gắn kèm tên bệnh. Chi tiết 2 vòng → 1.
  - `tra_icd(kd, tho, chinh)` = mã hiệu lực + mã đã huỷ. Tra ICD 2 câu → 1.
  - `goi_y_icd(ma, kd)` = 12 gợi ý khi gắn mã.
- Từ khoá người dùng đi vào tham số hàm SQL, không ghép vào chuỗi lọc nữa (trước: gõ dấu phẩy/ngoặc có thể làm hỏng câu hỏi).
- Kiểm: tests/tra_cuu_nghiep_vu.test.js (19 bài), tra_thuoc.test.js, tra_cuu_menu.test.js, lop.test.js, v212 trình duyệt (mở Thuốc 1 lượt, tra ICD 1 lượt).
- Lùi bản: main về 99be220 (v219); hàm mới để lại không hại.

## v221 — Khung app (app.js) tách 3 lớp: toàn app không còn chỗ giao diện gọi thẳng máy chủ (12/12/2026)
- app.js (viết tay ~900 dòng, 34 chỗ gọi thẳng Supabase) nay là tệp tự sinh từ `src/khung/`:
  - `du_lieu.js`: mọi lượt hỏi/ghi máy chủ của khung (phiên đăng nhập, khoi_dong, hồ sơ, danh bạ, số tin chưa đọc, ghi_loi, kho tệp 'anh', cập nhật hiện trường, xoá mục, 3 Edge Function ai-file / doi-chieu / soan-mau, đăng ký thông báo đẩy).
  - `nghiep_vu.js`: luật mở app (bản lưu trên máy đúng người, lùi về hỏi hồ sơ cũ), đăng nhập, luật mật khẩu, hàng đợi gửi cập nhật khi mất mạng (IndexedDB, thử 3 lần rồi cất riêng, kho hỏng thì dùng bộ nhớ), luật tệp 25 MB, lọc nhật ký lỗi, dịch lỗi AI.
  - `giao_dien.js`: màn đăng nhập, khung, điều hướng, xem tệp, trợ lý AI… chỉ dùng `NV=BVNV`.
- Kết nối Supabase tạo 1 lần ở `src/chung/may_chu.js`; các màn dùng chung, không màn nào tự tạo.
- tests/lop.test.js quét TOÀN APP: 32 tệp trong src/ + mọi tệp ở gốc → 0 chỗ ngoài lớp dữ liệu gọi máy chủ; mọi tệp mã ở gốc là bản tự sinh (trừ thư viện supabase, config.js, sw.js — sw.js không gọi máy chủ dữ liệu).
- Kiểm: tests/khung_nghiep_vu.test.js (26 bài), lop.test.js, các bài trình duyệt nạp app.js (ds_viec, quy_trinh, soan_vb, nut_back, tro_ly, v211, v212).
- Không đổi số lượt hỏi khi mở app (vẫn 1 lượt khoi_dong). Lùi bản: main về 688c863 (v220).

## v222 — 3 sửa CSDL theo quy ước đặt tên (12/12/2026)

Anh Linh duyệt cả 3 (biết xoá là không lấy lại được, yêu cầu sao lưu trước). Mỗi sửa có tệp SQL riêng kèm cách hoàn tác.

1. `v222a`: `vpp_cap_phat.nguoi_nhan` (chữ) → `ten_nguoi_nhan`. Theo quy ước: `nguoi_*` luôn là khoá trỏ `nguoi_dung(id)`, cột chứa tên ghi tay là `ten_*`. Bảng 0 dòng.
2. `v222b`: bảng `viec` còn MỘT cột loại là `loai_viec_id`. Bỏ `loai` (luôn 'thuong', không ai đọc) và `loai_cv` (chỉ hàm soan-mau đọc).
   - Trước đó đã triển khai soan-mau bản 20: lưu Drive theo `loai_viec.nhom`, việc chưa chọn loại thì vào "Khác" như cũ.
   - Sao lưu: bảng `viec_loai_cu_v222` (49 dòng, khoá với anon/authenticated). 3 việc "hanh_chinh" chưa có loại → gán loại 15 (Công văn, biên bản, tờ trình chung).
   - Bảng `loai_cong_viec` giữ nguyên.
   - Lưu ý: bản soan-mau trong repo trước đây KHÁC bản đang chạy (bản 19); v222 lấy bản đang chạy làm gốc, chỉ sửa đoạn lưu Drive, repo nay khớp bản 20.
3. `v222c`: xoá bảng thử `nap_tam` (4 dòng p1–p4, không hàm/view/khoá ngoại/mã nào dùng). Dữ liệu chép trong tệp SQL và Thư viện dự án `sao-luu/`.

Kiểm: `kiem_thu()` 25/25 sau từng bước; `tests/lop.test.js` thêm phần "Sửa DB v222" (không mã nào còn dùng cột/bảng đã bỏ, soan-mau dùng loai_viec.nhom).

## v223 — Nhắc việc đúng giờ hạn, nhất là việc tự giao (12/12/2026)
- Người dùng báo việc tự giao "không hiện thông báo". Log thật: máy chủ có gửi, nhưng sai lúc: việc hạn trong ngày bị đẩy câu "Đến hạn ngày mai" ngay lúc tạo, tới giờ hạn thì im. 33/49 việc là việc tự giao, nhiều việc dùng như lời nhắc giờ.
- Luật mới (hàm thuần `nhac_viec_chon`, bản cập nhật tự kiểm 13 tình huống): còn ≤30 phút tới hạn (hoặc vừa quá dưới 15 phút) đẩy "⏰ Còn N phút"/"Đến hạn"; "Hạn ngày mai/hôm nay" chỉ cho việc tạo trước hạn hơn 24 giờ; quá hạn nhắc 8 giờ sáng 3 ngày đầu, ngày 3 báo thêm người giao; chờ xác nhận báo người giao 1 lần.
- Dời hạn là mốc mới, được nhắc lại (khoá chống trùng = id việc @ mốc hạn). Việc đã huỷ không còn bị nhắc.
- Bấm thông báo nhắc hạn trước đây mở `./?viec=` mà app chỉ hiểu `./?v=` nên về trang chủ; nay máy chủ gửi `./?v=`, app hiểu cả hai.
- Còn lại ngoài tầm sửa mã: 76/96 người chưa có máy nào đăng ký nhận thông báo (push_log 'khong_may'); iPhone phải thêm app vào Màn hình chính mới bật được.

## 2.3.0 – Đề nghị gia hạn, tìm lọc việc, văn phong (14/12/2026)
- Gia hạn: chỉ người chủ trì (không tự giao) đề nghị, khi việc có hạn và đang Mới/Đang thực hiện. Hạn đề nghị phải sau hạn cũ, có lý do. Mỗi việc 1 đề nghị chờ duyệt (chỉ mục duy nhất trên CSDL). Người giao duyệt: Đồng ý thì máy chủ đổi `viec.han` trong cùng giao dịch; Không đồng ý phải ghi lý do. Người đề nghị rút được khi chưa duyệt. Mọi bước đều gửi thông báo đẩy cho bên kia. Người nhận vẫn không tự dời hạn (trigger `viec_bao_ve_cot`).
- Tìm lọc: chạy trên máy với danh sách năm đã tải, không hỏi thêm máy chủ.
- Văn phong: câu chữ theo phần mềm hành chính, không xưng hô, không emoji, không gạch dài, không khẩu ngữ. `tests/cau_chu.test.js` soát tự động.

## 2.5.0 – Đổi trực do phòng KHTH duyệt (14/12/2026)

Anh Duy Linh 14/12: "Chỉ thông báo cho trưởng khoa, đ d trưởng khoa, bgđ và ông khth sẽ đồng ý đổi lịch trực".
Bối cảnh: tới 14/12 chưa có lượt đổi trực nào qua app; tài xế đổi ngoài app vì quy trình 5 bước, lịch công bố lệch thực tế.

- Quy trình: người đề nghị gửi → người được đề nghị đồng ý → phòng KHTH duyệt (người có quyền xếp lịch; quản trị duyệt thay khi cần) → lịch đổi ngay.
- Thông báo khi duyệt: hai người đổi; trưởng khoa và điều dưỡng trưởng khoa (vai trò truong_khoa, tchc) của khoa hai người; toàn bộ BGĐ.
- Bỏ bảng `doi_truc_duyet`, hàm `duyet_doi_truc`, `la_nguoi_duyet_doi`, trạng thái `cho_duyet` (bảng rỗng, không mất dữ liệu).
- `lich_truc` không còn ghi thẳng được từ app; mọi thay đổi đi qua `luu_lich_truc` / `khth_duyet_doi` / `xoa_ky_truc` (đều kiểm quyền; lịch đã công bố và đổi trực có nhật ký trong `nhat_ky_hoc`).

## 2.5.1 – Lịch công tác: chọn khoa/phòng bằng ô tick (14/12/2026)
- Yêu cầu anh Linh 14/12: người lập lịch (Thảo) tick khoa/phòng thay vì nhớ tên để gõ.
- Thành phần tham dự: Toàn viện (ở đầu) → danh sách ô tick khoa/phòng → từng người. Tick Toàn viện thì ẩn danh sách khoa/phòng; khoa đã tick trước đó vẫn được giữ và gửi kèm (lãnh đạo khoa vẫn chỉ nhận 1 thông báo cho mỗi lịch).
- Thông báo theo khoa/phòng không đổi: trưởng khoa và điều dưỡng trưởng (vai trò truong_khoa) cùng BGĐ của khoa/phòng đã tick.

## 2.6.0 – Chức danh tách khỏi quyền (14/12/2026)
- Yêu cầu anh Linh 14/12: "DB nó phải có 1 bảng phân quyền riêng", "Thảo làm nhiều thứ tui giao lắm, nhưng bạn ấy đâu phải là trưởng khoa hay trưởng phòng".
- Chức danh trả lời "người này là ai": lãnh đạo khoa/phòng (dm_chuc_danh.duoc_nhan_tb_khoa) nhận thông báo theo khoa (lịch công tác, đổi trực, nhắc việc của khoa).
- Quyền trả lời "người này được làm gì": quyền hiệu lực = quyền mặc định của chức danh + quyền cấp riêng − quyền thu lại (nguoi_dung_quyen.duoc_cap). Quyền theo khoa (Điều hành khoa/phòng, Lập đơn vật tư) áp cho khoa của người đó, cấp thêm được khoa khác.
- Máy chủ kiểm bằng co_quyen(); app hỏi qua coQuyen() ở src/chung/phien.js, đọc danh sách quyền khởi động trả về (me.quyen). Cột vai_tro và các cờ cũ giữ làm bản sao cho tương thích, không dùng để kiểm quyền.
- Phải luôn còn ít nhất 1 quản trị đang hoạt động (trigger chan_mat_quan_tri, kiểm cuối giao dịch).
## 2.7.0 – Màn Soạn văn bản, gỡ AI khỏi màn Việc (15/12/2026)
- Anh Linh có kho riêng `duylinhbl/app-van-ban-tram-y-te` (app soạn văn bản tham mưu của Trạm Y tế xã, Python/Flask, cùng 3 lớp). Chốt 15/12: đưa phần NGHIỆP VỤ sang app QLHC, bỏ hẳn phần bản quyền và phần cập nhật qua GitHub của kho đó.
- Chốt cách làm: **một màn riêng** (vào từ màn Tài khoản > Chức năng, vì thanh dưới đã kín 7 nút), và **gỡ hẳn phần AI đang nằm trong màn Việc** — "màn Việc bây giờ chỉ cần giao, nhấn hoàn thành hay không là xong". Quyền dùng trước cho TCHC, KHTH, BGĐ, quản trị. AI dùng lại bản Gemini miễn phí, **không đặt hạn mức lượt mỗi tháng**.
- Chia ba đợt: đợt 1 bảng căn cứ và màn chọn loại văn bản (chưa AI), đợt 2 AI viết nội dung kèm rào chắn, đợt 3 bảng dự toán.

**Luật viết dòng căn cứ (chuyển nguyên từ kho kia, sửa cho bệnh viện)**
- Thứ bậc hiệu lực: Luật, Bộ luật → Pháp lệnh → Nghị quyết → Nghị định → Quyết định → Thông tư → còn lại. Văn bản của bệnh viện, của Công ty, của Sở, của tỉnh xếp SAU văn bản trung ương. Cùng cấp thì văn bản cũ đứng trước.
- Thể thức từng loại: Luật và Pháp lệnh không ghi "của Quốc hội"; Thông tư thêm "Bộ trưởng" trước tên Bộ; Quyết định của UBND viết đủ "Ủy ban nhân dân"; Quy chuẩn ghi trích yếu trước, số hiệu sau, không có ngày; Văn bản hợp nhất ghi "hợp nhất ...". Chưa có số hiệu thì dùng trích yếu.
- Ngày tháng theo Nghị định 30/2020: ngày dưới 10 và tháng 1, 2 thêm số 0 phía trước ("ngày 09 tháng 01 năm 2023", "ngày 05 tháng 3 năm 2020").
- Mỗi căn cứ một dòng riêng (anh Linh chốt từ hồi soạn tờ trình giá dịch vụ), dòng cuối kết thúc bằng dấu phẩy.
- Văn bản hết hiệu lực thì không đưa vào văn bản dù có tích chọn.
- **Nhắc, không chặn**: chưa có căn cứ của bệnh viện (tờ trình phải có căn cứ của bệnh viện vì người ký là người được phân công, ủy quyền ký), có căn cứ đang cần kiểm tra, có căn cứ chưa tra lại số hiệu và ngày.

**Khung văn bản**
- Mỗi khung Word mang bộ ô nhập riêng (`mau_van_ban.o_nhap`) và khung mục riêng (`khung_muc`). Chỗ thay: `{can_cu}`, `{don_vi_soan}` (tên đủ của khoa/phòng người soạn), `{vv_thuong}`, `{vv_hoa}`, còn lại là mã ô nhập.
- Ô bỏ trống mà mục vẫn phải có thì in `[...]` để người ký thấy ngay. Mục đánh dấu `bo_khi_trong` mà mọi ô đều trống thì bỏ luôn mục.
- Quyết định nội bộ có dòng "Xét đề nghị của Phòng Tổ chức Hành chính," và điều thi hành ghi "Trưởng các Khoa, Phòng, bộ phận liên quan".
- Vẫn dùng bộ ghép sẵn có: ghép nội dung vào khung `.docx` THẬT của bệnh viện (giữ quốc hiệu, bảng, khối chữ ký). KHÔNG mang bộ dựng Word từ số không của kho kia sang — một app không nên có hai bộ sinh Word.
- Mới có khung cho Tờ trình (Giám đốc, Tổng Giám đốc) và Quyết định của Giám đốc. Loại khác cần anh Linh đưa thêm file khung `.docx`.

**Dữ liệu căn cứ**
- Anh Linh tự gom. Claude đưa file Excel mẫu 4 sheet (CanCu, NhiemVu, DoiChieu, HuongDan) theo đúng cấu trúc app đọc; anh điền rồi gửi lại để nạp bằng `nap_can_cu(jsonb)`.
- 80 căn cứ trong kho Trạm Y tế xã là cấp xã, UBND — bệnh viện gần như không dùng được dòng nào, nên KHÔNG nạp sang.

**Đã gỡ khỏi màn Việc:** khung chat hỏi AI về tệp, màn "Làm việc này cùng AI" 4 bước, "Đối chiếu báo cáo với hồ sơ", "Soạn văn bản với AI". Hai Edge Function `ai-file`, `doi-chieu` không còn ai gọi (chưa xoá). Cột `viec.mau_file_id`, `viec.mau_ten`, `viec.thu_muc_dc` và bảng `van_ban_viec` giữ nguyên dữ liệu cũ, app không đọc nữa.

**Lỗi đã sửa trong đợt này:** danh sách tab bị chép tay lần thứ hai ở hàm dựng thanh điều hướng nên mở app bằng link `#vb` không vào được tab mới; `hop()` nhận MẢNG dòng chứ không nhận chuỗi HTML (bài kiểm trình duyệt bắt được trước khi phát hành).

## 2.9.0 – Giao việc theo khoa/phòng, soạn văn bản từ công việc (18/12/2026)
- Anh Linh chốt 18/12 (Giám đốc yêu cầu): giao việc chỉ cần tick khoa/phòng, không chọn người chủ trì; trưởng khoa/phòng thấy là được; làm giống tick Thành phần tham dự của Lịch công tác.
- Một việc có đúng một nơi nhận: `nguoi_nhan` (một người) hoặc `khoa_nhan` (một khoa/phòng). Tick nhiều khoa/phòng là nhiều việc.
- Ai nhận việc của khoa/phòng: theo chức danh có `dm_chuc_danh.duoc_nhan_tb_khoa` trong khoa/phòng đó (hàm `ds_lanh_dao`, `la_nhan_tb_khoa`), cùng danh sách với Lịch công tác. Không gắn tên người cứng; đổi chức danh ở màn Người dùng là đổi người nhận.
- Chỉ người có quyền Điều hành toàn viện (`toan_vien`) giao theo khoa/phòng. Việc giao cho khoa/phòng không có người phối hợp.
- Soạn văn bản từ việc: quyền `soan_vb_viec` (tách khỏi `soan_van_ban` của màn Soạn văn bản riêng), mặc định cho trưởng khoa, phụ trách khoa, trưởng phòng, phụ trách phòng, điều dưỡng trưởng khoa, điều dưỡng trưởng bệnh viện. Chỉ người nhận của việc đó mới soạn được; văn bản gắn việc ai xem được việc thì xem, tải được.
- Chờ anh Linh chốt: người nhận việc của khoa có cần thu hẹp lại chỉ trưởng khoa và điều dưỡng trưởng (bỏ phó khoa, tổ trưởng) không.

## 2.12.0 – Phân trang danh sách việc (21/12/2026)
- Anh Linh 21/12: giao việc rồi không nhớ đã giao hay chưa, màn chỉ hiện có từng đó việc; muốn lật trang 1, 2, 3. Chốt: khối Sắp đến hạn và bảng theo năm đều chia trang, giữ xếp theo hạn (hạn gần trước, chưa có hạn xuống cuối).
- **Sắp đến hạn:** giữ tiêu chí cũ (việc chưa hoàn thành có hạn trong 3 ngày ở Việc được giao, 7 ngày ở Việc đã giao, gồm cả việc quá hạn và chưa có hạn). Không cắt bỏ ở 6 thẻ nữa: mỗi trang 6 thẻ (TOI_DA_THE), thanh "Trang 1/3" với nút Trước, Sau ngay dưới khối. Dòng đầu khối ghi tổng số việc đến hạn và số việc hạn xa còn ở bảng theo năm.
- **Bảng theo năm:** mỗi trang 20 việc (MOI_TRANG), lấy từng trang từ máy chủ (`viec_trang`), tìm và lọc tình trạng làm ở máy chủ trên cả năm rồi mới chia trang. Gõ tìm, đổi tình trạng, đổi năm thì về trang 1. STT đánh tiếp qua các trang (trang 2 bắt đầu từ 21).
- **Mức 500 việc:** trước đây `viec_ds` và `khoi_dong` trả cả việc đã hoàn thành, cắt ở 500 việc xếp theo hạn, nên đủ nhiều việc thì việc hạn xa nhất (cả việc chưa xong) không hiện. Nay hai hàm chỉ trả việc chưa hoàn thành (giới hạn 2.000 để phòng hờ); việc đã hoàn thành chỉ xem ở bảng theo năm.
- Máy chủ chưa có `viec_trang` (lùi bản SQL) thì app tự tìm, lọc, chia trang trên dữ liệu đã tải như trước. Mất mạng thì bảng theo năm báo lỗi, không lấy dữ liệu trên máy cho là đủ.

## 2.13.0 – Nghỉ phép, điều chỉnh ca trực; người nhận thông báo (21/12/2026)

Bối cảnh: tài xế Võ Thành Thực nghỉ phép 23–25/12; lịch tài xế đổi thành 23/12 Trực chính Lộc, Trực phụ Nam; 24/12 Trực chính Nam, Trực phụ Lộc; 25/12 Trực chính Lộc, Trực phụ Nam; 26/12 trở lại lịch tuần.

**Nghỉ phép (bảng `nghi_phep_truc`)**
- Ai lập: người có quyền `dieu_chinh_truc` (theo khoa) của khoa/phòng phụ trách vị trí (`vi_tri_truc.goi_y_khoa`, như nhóm tua); quản trị lập được mọi vị trí. Mặc định theo chức danh: trưởng khoa, phụ trách khoa, trưởng phòng, phụ trách phòng, điều dưỡng trưởng khoa. Người khác thì cấp riêng (chị Thảo).
- Trưởng bộ phận: người giữ chức danh có `la_truong_bo_phan` (trưởng khoa, phụ trách khoa, trưởng phòng, phụ trách phòng) của khoa/phòng đó; quản trị duyệt thay. Người lập là trưởng bộ phận, hoặc vị trí không ghi khoa phụ trách, thì chuyển thẳng phòng KHTH.
- Phòng KHTH xác nhận: người có quyền xếp lịch trực (quản trị làm thay được), trừ người lập và người duyệt.
- Lịch chỉ đổi ở bước KHTH xác nhận, đúng các ô của vị trí trong các ngày đã lập (`ca_moi`). Lúc lập máy chụp lịch các ô đó (`ca_cu`); tới lúc xác nhận mà lịch khác ảnh chụp thì không đổi.
- Mỗi vị trí, trong cùng khoảng ngày, chỉ một đề nghị đang chờ. Mỗi lần tối đa 31 ngày, không gồm ngày đã qua, các ngày phải nằm trong kỳ lịch đã tạo.
- Không ghi chữ "nghỉ phép" lên lịch xem và bản in (anh Linh chốt 21/12: bỏ).

**Tên ô của vị trí (`vi_tri_truc.nhan_o`)**: Tài xế = Trực chính, Trực phụ (thu_tu 0, 1). Ghi chữ "TC", "TP/B" trong tin cũ của anh Linh là cách gọi tắt của hai ô này.

**Người nhận thông báo**: `nguoi_nhan_thong_bao(toàn viện, khoa, toàn bộ nhân viên, trừ người)`. Không tick "Toàn bộ nhân viên": chỉ người có chức danh `duoc_nhan_tb_khoa` (lãnh đạo khoa/phòng, gồm BGĐ, trưởng/phó/phụ trách khoa, phòng, ĐD trưởng khoa, tổ trưởng). Tick: mọi người có tài khoản. Tin chờ duyệt giữ lựa chọn trên `thong_bao.toan_bo_nhan_vien`.

## 2.14.0 – Đơn nghỉ cho mọi nhân viên (21/12/2026)

Anh Linh 21/12: nghỉ không cần có ca trực, "ko có ca nghỉ vẫn ghi nhận chấm công"; "khoa nào khoa đó thấy"; "chọn tài xế thì chỉ có tx thôi, còn chọn đ d thì show chức danh đ d"; "Tui và Thảo chỉ thấy phòng mình thôi, ko chơi cả viện". Bảng công là chức năng riêng của phòng TCKT, làm sau; đơn nghỉ là sườn cho bảng công.

**Đơn nghỉ (`don_nghi`, thay `nghi_phep_truc`)**
- Một đơn: một người nghỉ, một loại nghỉ (`dm_loai_nghi`), từ ngày đến ngày (tối đa 366 ngày, ghi bù tối đa 31 ngày đã qua), lý do không bắt buộc. Một người không có hai đơn còn hiệu lực trùng ngày.
- Bảng công đọc đơn `trang_thai = 'da_duyet'` theo người, theo ngày.
- Loại nghỉ để sẵn 4 loại tạm: Nghỉ phép năm, Nghỉ ốm, Nghỉ việc riêng, Nghỉ không lương. Chỉnh theo bảng công anh Linh đưa.
- Ai lập: người có quyền `dieu_chinh_truc` (tên mới "Lập đơn nghỉ") của khoa/phòng mình, chỉ cho người cùng khoa/phòng. Quản trị cũng chỉ lập cho khoa/phòng mình.
- Trưởng bộ phận của khoa/phòng người nghỉ duyệt. Người lập là trưởng bộ phận thì bỏ bước duyệt. Không ai tự duyệt đơn của chính mình (trưởng bộ phận nghỉ thì quản trị duyệt).
- Có ca trực: các ô người nghỉ có tên từ hôm nay đến ngày cuối của đơn (mọi vị trí, `don_nghi_ca`, mỗi vị trí một dòng) phải xếp lại; trưởng bộ phận duyệt xong thì phòng KHTH xác nhận, lịch mới đổi. Ngày đã qua giữ nguyên lịch.
- Không có ca: trưởng bộ phận duyệt là xong.

**Chọn người thay**: cùng khoa/phòng người lập, tham gia trực, đúng nghề của vị trí (`vi_tri_truc.nghe_nghiep`), trong danh sách cho phép nếu vị trí có. Người đang có tên ở ô đó luôn có trong danh sách. Máy chủ không chặn theo nghề.

**Nghề của vị trí** (theo lịch thật tới 17/12 và anh Linh 21/12): Trực viện: bác sĩ. KT Ngoại: điều dưỡng (đang là anh Phạm Thanh Cảnh). Siêu âm / X-quang: bác sĩ, KTV hình ảnh. ĐD Cấp cứu: điều dưỡng. Nội: điều dưỡng, y sĩ. Nhi, Ngoại: điều dưỡng. Sản: hộ sinh. XN: KTV xét nghiệm. Tài xế: lái xe. IT: công nghệ thông tin. Trực lãnh đạo giữ danh sách cho phép. Vị trí ngoài giờ (giặt đồ, viện phí, tiêm ngừa): không lọc nghề.

**2.14.1 (22/12/2026)**: đơn có ca trực thì xếp lại đủ mọi ngày của đơn (từ hôm nay, trong kỳ lịch) cho vị trí người nghỉ có ca, kể cả ngày người nghỉ không trực; sau ngày cuối giữ nguyên lịch. Vị trí 2 người (tài xế): app điền sẵn 2 người còn lại chạy đôi, đổi chính phụ mỗi ngày (ngày đầu người nghỉ có ca: người còn lại giữ ô mình, người kia vào ô người nghỉ). Người lập sửa được.

**2.15.0 (22/12/2026)**: lịch trực ghi chú người trực nghỉ phép theo đơn đã duyệt xong, mỗi ngày một dòng "TX Thực nghỉ phép" (chức danh theo nghề). Chỉ người có trực, ngày không ai nghỉ thì không ghi. Màn Sửa và bản in đặt trên phần Hấp sấy, Viện phí; màn Xem ở cuối thẻ ngày.
Màn Soạn văn bản: danh mục căn cứ nạp từ file của anh Linh theo số hiệu (căn cứ không còn trong file thì ẩn, không xóa); ô tìm loại văn bản và ô tìm căn cứ (nhiều chữ, không dấu); văn bản hết hiệu lực không hiện để chọn, không gợi ý.

**2.15.1 (22/12/2026)**: thông báo của đơn nghỉ (mọi bước) và đổi trực (mọi bước) gửi thường, không đánh dấu Khẩn.

**2.16.0 (23/12/2026)**: phân hệ Chấm công. Điều dưỡng trưởng khoa chấm, công tự nhảy theo lịch trực và đơn nghỉ đã duyệt, cuối tháng rà soát; trưởng khoa xác nhận, chấm chấp hành, chuyên môn; app tính số công (QĐ 62), phiên 24/24, 12/24, NV, phép, làm thêm giờ (150/200/300% ÷ 8), chuyên cần và hạng ABC (QĐ 440 tạm). Phòng TCKT xem toàn viện, xuất Excel, đánh dấu bác sĩ hợp đồng chấm theo giờ (giờ × 60.000). Phòng TCHC nhập ngày lễ. Mã cũ các khoa: T2 = T, B2 = B, BT và B2T = B kèm trực, XB = X kèm B nhỏ, em quy về BX (bù nhưng làm lại); XT trực siêu âm bs Hoàng, bs Thủy = 1 công + 1 phiên NV; XT, BT của KT Ngoại bó bột = 1 phiên NV (anh Linh 23/12).

**2.17.0 (23/12/2026)**: đội hộ lý thuê ngoài (5 người, công ty Nano) tách khỏi phòng TCHC thành đơn vị HỘ LÝ THUÊ NGOÀI (`khoa_phong.thue_ngoai`): có trong danh bạ và lịch trực (Giặt đồ), không chấm công, không nhận việc, không nhận tin phát, app không lập, duyệt đơn nghỉ cho đội. Sau này nếu cần giao việc thì chỉ giao bà Trang tổ trưởng (chưa làm). Chấm điểm ABC theo quyền riêng `cham_abc` của khoa/phòng mình (trưởng khoa/phòng vẫn chấm); ABC chỉ người của khoa/phòng thấy; xuất Excel có trang Xét ABC để trình ký; trưởng khoa/phòng xác nhận là khóa, chỉ trưởng khoa/phòng mở lại. Chấm công toàn viện (phòng TCKT) chỉ xem, xuất để đối chiếu. Điểm ABC theo mẫu bảng chấm điểm thi đua của bệnh viện (QĐ 440): chuyên cần = số công tháng (tối đa 30, tài xế luôn 30), chấp hành để sẵn 20, chuyên môn 5 mức 50/40/30/20/0, tổng tối đa 100, hạng A, B, C, KK theo ngưỡng nhóm 6–7 ngày và 5 ngày. Ký hiệu 1/2 (nửa công). Người có bảng công ở khoa/phòng khác khoa mình (`cham_cong_nguoi.khoa_cham_cong_id`): bà Trần Bích Nữ ở phòng TCKT, ông Bùi Minh Quốc ở phòng KHTH (ca Trực lãnh đạo lên công ở bảng KHTH).
**2.18.0 (23/12/2026)**: Văn bản đến, trình lãnh đạo. Văn bản nội bộ trên iOffice tập đoàn tự về app (30 phút/lần, từ 01/12/2026). Người trình (anh Linh) chọn văn bản liên quan bệnh viện → Trình: lãnh đạo xử lý chính (sếp Quốc) + xem để biết (sếp Nữ), app cấp số đến theo năm khi trình. Lãnh đạo phê: ý kiến + khoa/phòng chủ trì, phối hợp, hạn → mỗi khoa/phòng một việc ở Giao việc (người giao là lãnh đạo); hoặc Đã xem, lưu. Không có Trả lại (văn bản không ổn thì lãnh đạo báo người trình bỏ qua). Mở là đã xem. Văn bản không liên quan: Bỏ qua (Đưa lại được).

**2.18.2 (23/12/2026)**: Văn bản đến: bấm tệp là xem ngay trong app (PDF; Word, Excel máy chủ đổi sẵn sang PDF), có Tải bản gốc. Lọc Nơi nhận đọc trên bản PDF, đọc cả phông TCVN3, VNI; ảnh quét chưa đọc được, vẫn vào Mới.

**2.18.3 (23/12/2026)**: Văn bản đến: tệp ảnh quét được nhận dạng chữ để đọc Nơi nhận. Văn bản lọc lại không báo lần nữa; ra không dính thì sang Không liên quan.

**2.19.0 (24/12/2026)**: Văn bản đến có thẻ Lịch công ty: lịch làm việc tuần của Công ty (văn bản lịch trên iOffice tập đoàn) tách thành bảng theo ngày (giờ, nội dung, thành phần, địa điểm), nút Tuần trước, Tuần sau; dòng có Bệnh viện, BVĐK, Bí thư các chi bộ, Công đoàn bộ phận, Các đơn vị tô nổi (danh mục `dm_lich_cong_ty_to`). Tuần có bản bổ sung thì hiện bản ban hành sau cùng. Chỉ anh Linh, chị Thảo thấy (quyền `xem_lich_cong_ty`); không tự đưa vào lịch công tác bệnh viện (chị Thảo nhập tay). Bấm một văn bản đến là mở ngay tệp để đọc, trên khung xem có Thông tin, Trình (lãnh đạo: Phê), Văn bản sau; thông báo "Có văn bản mới" mở thẳng thẻ Mới. Phân quyền (anh Linh 24/12 10:41–10:45): năm sinh trong danh sách người trực chỉ người xếp lịch, điều chỉnh trực thấy; Soạn văn bản gỡ ở 3 tài xế, chị Ẩn, chị Kim Ngọc, mở lại cho sếp Quốc; giá, định mức vật tư: nhân viên thường không thấy, người lập đơn vật tư thấy giá và định mức khoa mình, phòng TCHC và người xem tài chính thấy hết.

**2.19.1 (24/12/2026)**: Lịch công ty hiện nguyên tệp lịch tuần của Công ty (bản ban hành sau cùng thay bản trước), dòng có Bệnh viện, BVĐK, Bí thư các chi bộ, Công đoàn bộ phận, Các đơn vị tô vàng ngay trên tệp; không tách bảng. Cần đối chiếu thì xem iOffice công ty.

**2.20.0 (25/12/2026)**: nút Văn bản đến ở đầu trang (máy tính: mục Văn bản ở thanh bên), kèm số văn bản đang chờ (Mới, Chờ phê, Xem để biết chưa mở); bấm 1 lần vào danh sách. Chỉ người có quyền Văn bản đến thấy. Chị Thảo có quyền Trình văn bản như anh Linh.
**3.1.0 (30/12/2026)**: văn bản đến làm theo iOffice VNPT: Vào sổ cấp số đến (sổ theo năm, năm 2027 từ 1), thẻ Chờ trình; Mới chỉ văn bản ghi tên bệnh viện, gửi chung các đơn vị và không đọc được Nơi nhận vào thẻ Khác (không báo); lịch làm việc tuần không vào Mới, chỉ xem ở Lịch công ty; Bỏ qua gộp vào Không liên quan. Phân quyền trên máy tính gom về bảng điều khiển quản trị (sửa người, cấp/thu theo quyền, chức danh và nghề nghiệp).

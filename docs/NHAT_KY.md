# Nhật ký thay đổi app QLHC

Quy ước số phiên bản: docs/QUY_UOC.md mục 7. Mới nhất ở trên.

## 1.1.0 (01/01/2027; chưa lên)

**Báo cáo công tác tháng gửi Công ty làm trong app.** Anh Linh 01/01/2027: "đưa báo cáo tháng vào app qlhc luôn". Thay lịch chạy ngoài app (đọc bản cloud cũ, thiếu lịch sau 17/12). Anh chốt cùng ngày: kỳ 02/01 của lịch chạy cũ tắt, tháng 12 gửi từ app; tự gửi như báo cáo tuần; mẫu Word lấy bản tháng 11 anh gửi 04/12; ngày 2 rơi thứ 7, chủ nhật, lễ thì dời sang ngày làm việc kế tiếp; việc kế hoạch tháng trước chưa làm tự mang sang; lịch họp, tập huấn tại Bệnh viện vẫn vào báo cáo nhưng ghi "Tổ chức/Thực hiện", không ghi "Tham dự". Thư Tổng hợp gửi KHĐT chưa làm (anh chỉ cách lấy số liệu sau).
- **Chức năng nền `bao-cao-thang`:** lịch chạy 08:45 và 09:15 mỗi sáng; tới ngày gửi (ngày 2, dời qua thứ 7, chủ nhật, ngày lễ trong danh mục) thì soạn Word từ Lịch công tác (công tác = lịch tháng trước; kế hoạch = lịch tháng này + việc chuyển tiếp + dòng Duy trì) và gửi qua Apps Script tới ông Hồng Chí Bình và Phòng KHĐT, bcc anh Linh, lưu bản vào thư mục Báo cáo trên Drive. Kỳ đã gửi thì bỏ qua; lỗi thì thử lại 09:15 và các sáng sau tới ngày 15; thành công, lỗi đều báo đẩy cho quản trị. Tắt: `bi_mat.bc_thang_tat='1'`.
- **Chuyển tiếp:** dòng kế hoạch của lần gửi tháng trước mà trong tháng không có lịch công tác tương ứng (trùng từ 60% từ khoá) thì mang sang kế hoạch. Kỳ 11/2026 ghi sẵn theo bản anh gửi 04/12. Kỳ 12/2026 chỉ mang sang dòng đổi giấy phép 100 giường sang 60 giường; dòng KSK DN tư nhân xã Dầu Tiếng bỏ sẵn (anh Linh 01/01: "ksk từ từ đi, mùa này hết khám rồi").
- **Quản trị > Báo cáo** (máy tính, quyền Quản trị hệ thống): xem trước bản sắp gửi, bỏ / lấy lại dòng chuyển tiếp, Gửi thử (riêng duylinhbl@gmail.com), lịch sử gửi. Tổng quan có dòng báo cáo tháng gửi gần nhất.
- **Báo cáo tuần cũng đổi động từ theo nơi diễn ra:** họp, hội nghị tại Bệnh viện "Tổ chức …"; tập huấn tại Bệnh viện "Thực hiện …"; nơi khác hoặc trực tuyến "Tham dự …"; không rõ nơi thì "Tham dự" như trước. Lịch gõ toàn chữ hoa viết lại chữ thường. Phần rút lịch thành dòng dùng chung `supabase/functions/_shared/dong_bao_cao.mjs`.
- **CSDL:** `supabase/sql/1.1.0_bao_cao_thang.sql` thêm `bc_thang_log`, `bc_thang_bo`, `bc_thang_bo_dong`, lịch `bao-cao-thang`, `bao-cao-thang-thu-lai`, sửa `quan_tri_mo`. HOÀN TÁC ở cuối tệp.
- **Mẫu Word:** `mau/bao_cao_thang.docx` (ô {{…}}), tạo bằng `tools/tao_mau_thang.py`; sửa mẫu bằng Word rồi chạy `python3 -I tools/tao_mau_thang.py --ts`.
- **Lên:** `bash tools/len_110.sh` (sao lưu, chạy thử, SQL, chép chức năng nền, kiểm sau, xem trước không gửi). **Quay lại:** `bash tools/ve_110.sh` (HOÀN TÁC SQL, chép lại `bao-cao-tuan/lib.ts` cũ, bỏ `bao-cao-thang/`) + main về `00f0409` (1.0.2).
## 1.0.2 (02/01/2027; tối ưu và rà bảo mật)

**Tối ưu CSDL, tối ưu mã, giao diện chuyển về máy chủ VNETWORK.** Anh Linh 02/01/2027: "test, xong tối ưu code, tối ưu db và mã hóa code, tránh bị hack vào csdl", "về phần github chuyển về vnetwork đi", "xử xong cục này lên luôn đi". Số liệu đo trên máy chủ bằng `tools/doc_102.sh`, `tools/doc_102b.sh`, `tools/do_toc_102.sql`.
- **Luật quyền tính một lần cho cả câu hỏi** (`supabase/sql/1.0.2_rls_nhanh.sql`): 60/136 luật xem/ghi gọi `co_quyen('…')`, `duoc_xep()`, `khoa_vat_tu()`… cho từng dòng; bọc thành `( SELECT … )` để tính 1 lần. Quyền thấy của từng người không đổi (so số dòng thấy được của 9 người × mọi bảng trên CSDL thử: giống hệt). Trên máy chủ trước khi sửa (ms/lần): vật tư của nhân viên 1.111, bảng giá 2.027, lịch trực 2 tháng 790, thông báo 155. Trên CSDL thử: vật tư 212 → 1,5, nhân viên 720 → 2,6, bảng giá 171 → 0,4.
- **Tác vụ định kỳ lệch phút:** nhắc lịch công tác phút 1, 6, 11…; nhắc hạn việc phút 2, 12…; đồng bộ kế hoạch phút 7, 22… (02/01 14:30 cả 4 tác vụ cùng lỗi "job startup timeout" vì khởi động cùng lúc).
- **PostgREST kiểm sức khỏe 60 giây/lần** (trước 5 giây; mỗi lần CSDL nạp lại toàn bộ cấu trúc, khoảng 17.000 lần/ngày). Sửa ở `/srv/qlhc/docker-compose.override.yml` trên máy chủ.
- **Mã app:** các màn đóng gói thu gọn hết, đổi cả tên biến bên trong (13 màn nén gzip 135.296 → 127.894 byte); `app.js` giữ tên vì có hàm gọi chéo. Xuất Excel chấm công toàn viện hỏi 4 khoa cùng lúc (trước lần lượt từng khoa).
- **Giao diện trên VNETWORK:** `tools/dua_web.sh` chép đúng các tệp app tải (danh sách trong `sw.js`) vào `/srv/nen/caddy/app/web/<commit>`; Caddy phục vụ kèm HSTS, nosniff, chặn nhúng khung, nén, giữ tệp có `?v=` 1 năm, không đưa `.map` ra ngoài. Luật nội dung (CSP) lúc này chỉ báo, app ghi vi phạm vào `loi_app` ("csp: …"); rà vài ngày không có thì siết. Tên miền bật bằng `tools/bat_web.sh` sau khi đổi DNS ở P.A Việt Nam (bản ghi `hanhchinh`: CNAME `duylinhbl.github.io` → A `103.151.241.245`). GitHub Pages chạy song song tới khi ổn, rồi chuyển repo sang riêng tư.
- **Rà bảo mật máy chủ** (02/01, chỉ đọc): SSH chỉ khóa, không root, fail2ban, tường lửa chỉ mở 22/80/443; CSDL, Studio không ra ngoài; kho tệp đều riêng tư; tệp bí mật 600 root; không có gói bảo mật chờ cập nhật; lịch sử repo không có khóa hay mật khẩu (chỉ khóa công khai anon).
- **Lên:** `sudo bash tools/len_102.sh` (sao lưu, đo trước, chạy thử, SQL, kiểm, đo sau, PostgREST, giao diện + trang thử). **Quay lại:** `sudo bash tools/ve_102.sh` + main về `c9236e4`.

## 1.0.1 (02/01/2027; vá lỗi bộ kiểm thử QA tìm ra)

**Sửa 6 lỗi bộ kiểm thử QA tìm ra** (bộ kiểm thử 02/01/2027, `tests/qa/`):

- **Vật tư mất món khi bấm thêm 2 món liền** (đầu kỳ, khoa chưa có đơn): app tạo đơn 2 lần, lần sau dính khoá trùng kỳ + khoa, món thứ hai bị gỡ và báo "duplicate key". Sửa: hai lượt thêm dùng chung một lượt tạo đơn.
- **Đơn nghỉ treo màn khi ngày sai dạng:** kiểm dạng ngày trước; hàm chung `days()` trả rỗng với ngày sai dạng thay vì lặp mãi.
- **Chấm công theo giờ nhận 0,1–0,4 giờ** dù câu báo ghi "từ 0,5": app và máy chủ (`bang_cong_ghi`) cùng chặn dưới 0,5. Tệp `supabase/sql/1.0.1_so_gio_toi_thieu.sql` (sao lưu hàm, tự kiểm, HOÀN TÁC).
- **Số thành chữ trên phiếu cấp phát:** thêm "nghìn tỷ", "triệu tỷ"; số không hữu hạn không làm treo.
- **Tệp đính kèm tên "pdf" không có đuôi** không còn lọt qua.

**Bộ kiểm thử:** 254 ca lớp nghiệp vụ + 42 ca phân quyền máy chủ theo vai trên CSDL thử (cách dựng: `tests/qa/README.md`).
- Quay lại: chạy HOÀN TÁC cuối tệp SQL, app về commit trước đợt.

## 1.0.0 (01/01/2027; bản gom đầu tiên năm 2027)

**Đánh số lại phiên bản cho năm 2027.** Anh Linh 31/12: "tui đang muốn điều chỉnh ver về số đầu tiên cho năm 2027"; "1.0.0". Bản 1.0.0 nối tiếp 3.1.0 (app) và 3.1.1 (dữ liệu) của năm 2026; từ đây đánh tiếp theo quy ước chính.phụ.vá. Anh dặn gom phản hồi rồi lên một lần ("lên như này tốn ver quá").

**Vá bảng điều khiển quản trị** (anh Linh 31/12: "lỗi phần quản trị", màn chỉ hiện "Lỗi: Cannot set properties of null (setting 'innerHTML')"):

- **Nguyên nhân (3.1.0):** khung sửa dùng chung (sửa người, chức danh, nghề nghiệp, thêm người) nạp danh sách người rồi mới vẽ. Bấm sang mục khác hoặc rời màn trong lúc chờ thì ô vẽ không còn; lỗi đó rơi vào bộ báo lỗi chung của app, vẽ đè lên màn đang xem.
- **Sửa:** ô vẽ không còn thì khung sửa bỏ qua. Bảng điều khiển nạp sẵn khung sửa khi mở (trước đây nạp giữa chừng làm xoá màn rồi vẽ lại hai lần). Lưu, cấp, thu xong mà đã rời màn thì không vẽ lại đè màn khác.
- Không đổi máy chủ, dữ liệu.

**Đơn nghỉ ở màn Trực: khoa/phòng nào thấy đơn khoa/phòng đó.** Anh Linh 31/12: "đoạn này của khoa nào khoa đó thấy, tui thấy làm gì chời, với Hiền thấy. nhìn rối mắt lắm, 2 sếp quản lý trưởng khoa/phòng còn tui chỉ thấy phòng tui là đc rồi".
- **Mỗi người thấy:** đơn của mình và đơn mình lập; trưởng khoa/phòng và người có quyền Điều chỉnh ca trực thấy đơn khoa/phòng mình; người duyệt thấy đơn mình duyệt (BGĐ thấy đơn của trưởng, phụ trách khoa/phòng); phòng KHTH (quyền Xếp lịch trực) thấy đơn có ca như cũ.
- **Quyền mới "Xem đơn nghỉ toàn viện"** (nhóm Lịch trực, nghỉ), cấp chị Đinh Thị Thu Hiền (PHÒNG TCKT).
- **Bỏ:** Quản trị xem mọi đơn. Anh Linh, chị Thảo chỉ còn thấy đơn PHÒNG TCHC (và đơn của khoa chưa có trưởng, vì Quản trị là người duyệt dự phòng).

**Đơn nghỉ xem theo tháng.** Anh Linh 31/12: "đơn đó lưu ý là theo tháng nha cha nội, chỉ hiện trong tháng thôi, qua tháng là thành tháng 1-2-3-4-5 ...".
- Mở màn Trực chỉ hiện đơn có ngày nghỉ trong tháng hiện tại; ô chọn tháng cạnh tiêu đề Đơn nghỉ để xem lại tháng trước. Đơn nghỉ qua 2 tháng hiện ở cả 2 tháng.
- Đơn đang chờ chính mình duyệt hoặc xác nhận luôn hiện ở đầu danh sách, dù ngày nghỉ thuộc tháng khác.
- Thay cách cũ: đơn đang chờ và đơn lập trong 45 ngày, tối đa 40 đơn.

**Vật tư: mỗi tháng một kỳ, tự mở, khoá kỳ nào chỉ kỳ đó.** Anh Linh 01/01/2027 11:18: "Ụa vật tư tháng 01 sao ko mở ra vậy? Mở cho ng ta lên vật tư chứ"; 11:24: "khóa tháng trước ko dính đến tháng sau".
- **Nguyên nhân:** kỳ 01/2027 tạo sẵn từ 06/12 (kỳ đầu chạy app), 07/12 bị khoá tay để khoa thấy kỳ 12/2026, vì màn khoa lấy kỳ đang mở mới nhất. Sang tháng 01 không ai mở lại, app cũng không tự tạo kỳ mới, nên khoa chỉ thấy kỳ đã khoá. Đã mở lại bằng dữ liệu 01/01/2027 11:24, hạn 20/01 (sao lưu `/srv/qlhc/chuyen/vt_0101/truoc.dump`).
- **Màn khoa lấy kỳ theo tháng hiện tại:** kỳ tháng này đang mở; tháng này đã khoá mà phòng mở lại kỳ tháng trước thì hiện kỳ đó để bổ sung; không thì hiện kỳ tháng này ở dạng chỉ xem. Kỳ tháng sau tạo sẵn không hiện cho khoa.
- **Tự mở kỳ:** 00:05 mỗi ngày, tháng hiện tại chưa có kỳ thì tạo kỳ đang mở, hạn đăng ký ngày 20, chép giá kỳ trước (và định mức khi sang năm). Có kỳ rồi thì không làm gì, không mở lại kỳ đã khoá.
- **Màn phòng, màn giá:** mở ra là kỳ tháng hiện tại (trước: kỳ mới nhất), chọn kỳ khác như cũ.
- **CSDL:** `supabase/sql/1.0.0_vat_tu_theo_thang.sql` thêm `thang_nay()`, `vpp_tao_ky`, `vpp_tu_mo_ky`, lịch `vat-tu-mo-ky-thang`; sửa `vat_tu_mo`, `vat_tu_qt`, `vat_tu_gia`, `vpp_mo_ky` (định nghĩa cũ ở `sao_luu_100_vt`); tự kiểm K1–K8 rồi lùi. HOÀN TÁC ở cuối tệp.

**CSDL đơn nghỉ** (chạy theo thứ tự): `supabase/sql/1.0.0_don_nghi_pham_vi.sql` sửa `xem_don_nghi` (quy tắc RLS của `don_nghi`), định nghĩa cũ ở `sao_luu_100_dn`, tự kiểm bằng vai anh Linh, chị Hiền, BGĐ, trưởng khoa, nhân viên; `supabase/sql/1.0.0_don_nghi_theo_thang.sql` thêm `don_nghi_ds(p_thang)`, `lich_truc_mo` lấy đơn tháng hiện tại, định nghĩa cũ ở `sao_luu_100_dnt`. HOÀN TÁC ở cuối mỗi tệp.

**Kiểm thử:** `tests/ds_viec.test.js` không đỏ oan đầu tháng 01 (việc đã xong 20 ngày trước, việc tạo hôm qua rơi sang năm trước).

**Đưa lên:** `bash tools/len_100.sh` trên máy chủ (sao lưu CSDL, chạy thử ROLLBACK, chạy thật 3 tệp SQL theo thứ tự đơn nghỉ phạm vi → đơn nghỉ theo tháng → vật tư theo tháng, kiem_thu, ra_quyen, đối chiếu bảng công T12/T1), rồi đẩy app (main); canh loi_app 10 phút. Quay lại: `bash tools/ve_100.sh` (HOÀN TÁC 3 tệp theo thứ tự ngược) và main về 0bb787a (app 3.1.0).

## 3.1.1 (31/12/2026, chỉ dữ liệu, app giữ 3.1.0)

**Thêm 1 người ở ĐD Cấp cứu và Phát thuốc.** Anh Linh 31/12: "bv có sự thay đổi, chỗ phát thuốc và chỗ cấp cứu tăng thêm 1 người nhé"; "áp dụng 1/1 đúng nhưng phải mở chức năng trong hôm nay để set lịch".
- **Lịch trực:** ĐD Cấp cứu mỗi ca thêm 1 ô; Phát thuốc (CBVC làm ngày thứ 7, chủ nhật, lễ, Tết) thêm 1 ô. Ô mới để trống cho KHTH xếp, công như các ô cũ của vị trí. Lịch đã xếp giữ nguyên.
- **Từ 01/01/2027:** ô mới chỉ nhận ca từ 01/01/2027, ngày trước báo "Ô này áp dụng từ 01/01/2027" (3.1.1_them_o_truc.sql).

**Máy chủ:** `bash tools/len_311.sh` (sao lưu CSDL, chạy thử ROLLBACK, chạy thật, kiem_thu, ra_quyen, đối chiếu T12/T1). Không đẩy app. Quay lại: `bash tools/ve_311.sh` (dừng nếu ô mới đã có người).

## 3.1.0 (30/12/2026)

**Văn bản đến làm theo iOffice VNPT.** Anh Linh 30/12 18:50: "trình thì phải có số đến, h số đến ở đâu cũng ko thấy? rồi lịch có rồi thì văn bản đến ko cần báo lịch nửa, các văn bản đến thì cái nào của bv thôi chứ nhỉ? … sao ko làm giống nó luôn nhỉ?"; 18:58 chốt "1. ok; 2. năm mới, theo số mới từ 01 cho dễ; 3. ok cũng đc; 4. ok".
- **Vào sổ:** như văn thư VNPT, văn bản vào sổ trước thì có số đến ngay (nút Vào sổ ở khung xem tệp và ở mẫu trình), sang thẻ Chờ trình, trình sau. Trình văn bản chưa vào sổ thì vào sổ luôn. Quá trình xử lý ghi bước Vào sổ kèm số đến.
- **Số đến:** app tự cấp, sổ theo năm; năm 2027 bắt đầu lại từ 1. Văn bản đã có số năm 2026 giữ nguyên.
- **Mới chỉ văn bản của bệnh viện:** công cụ lọc tách văn bản gửi chung "các đơn vị trực thuộc" khỏi văn bản ghi tên bệnh viện ở Nơi nhận. Mới (có báo) chỉ còn văn bản ghi tên bệnh viện. Gửi chung và không đọc được Nơi nhận vào thẻ Khác, không báo, dòng ghi lý do; vẫn vào sổ, trình hoặc chuyển Không liên quan được. Văn bản đang ở Mới được xếp lại theo luật mới khi lên bản.
- **Lịch tuần không vào Mới:** văn bản lịch làm việc, lịch công tác tuần của Công ty không vào Mới, không báo; chỉ xem ở thẻ Lịch công ty.
- **Thẻ:** người trình có Mới, Chờ trình, Khác, Không liên quan, Sổ văn bản đến, Lịch công ty. Bỏ qua gộp vào Không liên quan (nút đổi tên thành Không liên quan). Số trên nút Văn bản đến đếm cả văn bản Chờ trình.

**Phân quyền một chỗ trên máy tính.** Anh Linh 30/12: "còn về phân quyền sao ko đưa qua quản trị luôn nhỉ? để 2-3 nơi vậy?"; 18:58 "máy tính hết đi cho dễ, còn phone thì tính sau".
- **Bảng điều khiển quản trị** là chỗ phân quyền trên máy tính: Người dùng (Thêm người; Sửa mở ngay trong ô bên phải: hồ sơ, chức danh, quyền, tài khoản), Bảng quyền (bấm một quyền: Cấp cho người chưa có, Thu từng người; thu quyền mặc định theo chức danh là thu riêng người đó), mục mới Danh mục (Chức danh và quyền mặc định, Nghề nghiệp). Cùng một đường lưu như trước (luu_nguoi_dung, luu_chuc_danh), không thêm hàm máy chủ.
- **Màn Tài khoản:** trên máy tính không còn nút Người dùng và phân quyền. Điện thoại giữ nguyên (tính sau).

**Máy chủ:** `sudo bash tools/len_310.sh` (dừng lịch lấy văn bản, sao lưu CSDL và công cụ iOffice cũ, chạy thử ROLLBACK, chạy thật 3.1.0_van_ban_den_vao_so.sql, cài công cụ iOffice mới, lấy 1 lượt, bật lại lịch, kiem_thu, ra_quyen, đối chiếu T12/T1); đẩy app (main). Quay lại: `sudo bash tools/ve_310.sh` + main về 5afb4c9.

## 3.0.2 (30/12/2026)

**In bảng làm thêm giờ và bảng ABC.** Anh Linh 30/12: "còn bảng làm thêm và ABC đâu cưng?"; "sao ko in đc hả?". Nút "In / lưu PDF" trước đây ở thẻ nào cũng in bảng chấm công.
- **In theo thẻ đang mở:** Chấm công in bảng chấm công như cũ; Làm thêm giờ in bảng chấm công làm thêm giờ; Xét ABC in bảng chấm điểm thi đua. Bản in dựng từ đúng trang Excel (src/cham_cong/giao_dien_in.js), khổ A4 ngang, tiêu đề cấp bệnh viện: dòng đầu BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG, dòng dưới khoa/phòng.
- **Bảng ABC (in, Excel):** căn cứ "Quyết định số 813/QĐ-CSDT ngày 04/12/2025 của Tổng Giám đốc Công ty" (thay QĐ 440). Bảng làm thêm giờ của phòng ghi TRƯỞNG PHÒNG.

**Ngày lễ không nhập trùng.** Anh Linh 30/12: "validate ngày lễ trong năm nhé, ai nhập rồi nhập lại báo trùng, cho tui với thảo coi với để biết đường mà nhập".
- **Nhập trùng:** ngày đã có trong danh mục thì báo "Ngày lễ đã có", không ghi đè tên cũ (trước đây lưu đè). Muốn đổi tên thì xóa rồi thêm lại. Chặn ở màn và máy chủ (3.0.2_ngay_le_trung.sql).
- **Danh sách ngày lễ năm:** mỗi ngày ghi thêm người nhập và lúc nhập. Người thấy danh sách vẫn như cũ: người có quyền Ngày lễ (anh Linh, Thảo, Thu Hiền) và chấm công toàn viện.

**Máy chủ:** `bash tools/len_302.sh` (sao lưu CSDL, chạy thử ROLLBACK, chạy thật, kiem_thu, ra_quyen, đối chiếu T12/T1); đẩy app (main). Quay lại: `bash tools/ve_302.sh` + main về acfedef.

## 3.0.1 (30/12/2026)

**Tiêu đề bảng công và tên bệnh viện.** Anh Linh 30/12: "Tiêu đề theo quy định nhé, bảng công theo cấp bv, nên trên tiêu đề dòng đầu là bệnh viện đa khoa cao su dầu tiếng, dưới là tên khoa phòng"; "Chữ đa khoa viết như này, ko phải Đa khoa".
- **Bảng công (bản in PDF, Excel chấm công, Excel làm thêm giờ):** bỏ dòng tên công ty; dòng đầu BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG, dòng dưới tên khoa/phòng.
- **"Bệnh viện đa khoa Cao su Dầu Tiếng":** màn đăng nhập, soạn văn bản (Kính gửi, dòng đính kèm phụ lục), lời nhắc AI đối chiếu hồ sơ và đọc tệp, Apps Script chép kho; câu mẫu soạn văn bản trong CSDL (3.0.1_ten_benh_vien.sql, chỉ bảng mau_van_ban; văn bản đã soạn và căn cứ trích văn bản cơ quan khác giữ nguyên, tệp đếm cho xem).

**Xét ABC theo QĐ 813/QĐ-CSDT.** Anh Linh 30/12: "Nghỉ phép đâu có trừ, nghỉ ốm có trừ"; "Ông nào có trực chuyên cần cho 30 hết đi, còn hành chính vẫn đếm ngày đi làm"; "Ok" với cách hiểu: hành chính đếm ngày đi làm, nghỉ phép vẫn tính đủ, nghỉ ốm trừ, tối đa 30.
- **Chuyên cần (Điều 6):** tài xế, người có ca trực trong tháng 30. Hành chính = số ngày đi làm, tối đa 30; ngày phép, lễ, việc riêng tính như ngày đi làm; ngày nghỉ ốm, thai sản, không lương không tính (danh mục ký hiệu, cột trừ chuyên cần > 0). Trước đây hành chính tính theo số công nên ngày phép bị trừ.
- **Điều 4 thực hiện nhiệm vụ:** chỉ nhận số nguyên 0–20 (trừ 01–04 điểm mỗi nhiệm vụ), chặn ở màn và máy chủ (3.0.1_abc_chuyen_can.sql). Chuyên môn giữ 5 mức 50, 40, 30, 20, 0.

**Máy chủ:** `bash tools/len_301.sh` (sao lưu CSDL + 3 chức năng nền, chạy thử ROLLBACK, chạy thật 2 tệp SQL, thay chữ trong soan-mau, doi-chieu, ai-file đang chạy, khởi động lại functions, kiem_thu, ra_quyen, đối chiếu T12/T1); đẩy app. Quay lại: `bash tools/ve_301.sh` + main về 2b970ca. Apps Script chép kho (ChepKho.gs) chỉ sửa trong mã.

## 3.0.0 (30/12/2026)

**Quyền một nguồn và dọn CSDL.** Anh Linh 30/12 sau báo cáo rà soát (ra-soat-csdl/bao-cao-ra-soat-csdl-30-12.md): "1. ok; 2. xóa 5 thằng ko dùng. icd10 và ai vẫn còn nhé; 3. ok; 4. chỉ khth và dược; 6. không, cho chạy luôn bây giờ".
- **Quyền một nguồn:** mọi nơi chỉ hỏi quyền qua co_quyen (chức danh + cấp thêm − thu lại). Bỏ quyền ngầm la_tchc() (Quản trị hoặc Quản lý vật tư hoặc Nhập tài chính) ở 17 hàm và 31 quy tắc vật tư, thay bằng quyền Quản lý vật tư.
- **Quản trị chỉ còn quản trị hệ thống:** tài khoản, chức danh, quyền, danh mục, xem mọi mục, sửa xoá mục ghi sai, người duyệt dự phòng khi khoa không có trưởng. Không còn tự xếp lịch trực, soạn văn bản, phát thông báo toàn viện, nhập tài chính, quản lý vật tư, gán ICD. Máy tự cấp bù cho người đang có: anh Linh (Xếp lịch trực, Nhập tài chính), Thảo (Xếp lịch trực, Quản lý vật tư, Duyệt thông báo). Năng lực mọi người trước và sau khớp (tự kiểm trong tệp SQL).
- **Quyền mới Duyệt thông báo:** thay chỗ "hoặc Quản trị" khi duyệt tin người khác; người có quyền này tự phát được.
- **Gán mã ICD:** chỉ bs Võ Minh Hoàng (KHTH) và trưởng khoa Dược (anh Linh 30/12: "gán ICD chỉ có KHTH là bs Hoàng, và dược là tk dược"); bỏ khỏi quyền mặc định Giám đốc, Phó Giám đốc, bỏ so tên khoa trong hàm. Đổi trưởng khoa Dược ngày 01/01/2027 thì tác vụ đổi nhân sự chuyển quyền sang người mới.
- **Xoá cột cũ:** nguoi_dung.vai_tro, la_quan_tri, duoc_xep_lich, nhap_tc, duoc_nop_don; khoa_phong.duoc_phat_thong_bao; kiểu vai_tro. App thôi suy quyền từ cột cũ. 4 chức năng nền (báo cáo tuần, sao lưu Drive, đồng bộ thuốc, tạo tài khoản) hỏi quyền qua co_quyen_cua, ds_co_quyen (supabase/functions/_shared/quyen.ts).
- **dm_quyen.nhom:** nhóm chức năng của quyền (Hệ thống; Điều hành, thông báo; Lịch trực, nghỉ; Chấm công; Văn bản; Vật tư, tài chính; Tra cứu; Xét nghiệm tại nhà) để màn quản trị xếp theo nhóm.
- **Dọn CSDL:** xoá 58 bảng sao lưu tạm của các đợt 2.3.0 đến 2.23.2 và 5 bảng không còn dùng (loai_cong_viec, tu_dien_dl, tu_dien_linh_vuc, tu_dien_chon, vpp_cap_phat). Giữ icd10 cũ, dc_ho_so, file_chat. CSDL còn 89 bảng (cả sao_luu_300 của đợt này).
- **Khoá khách:** người chưa đăng nhập không gọi được hàm chạy quyền chủ (29 hàm), chỉ còn ghi_loi.
- **Bảng điều khiển quản trị** (anh Linh 30/12: "dashboard chỉ máy tính", chỉ anh Linh và Thảo, Thảo thấy hết): mục Quản trị ở thanh bên máy tính, chỉ người có quyền Quản trị hệ thống; điện thoại không hiện, mở thẳng thì báo chỉ dùng trên máy tính. 4 mục: Tổng quan (người đang làm, chưa có tài khoản, chưa bật thông báo, lỗi phần mềm 24 giờ, kiểm thử đêm, sao lưu, số bảng, người quản trị, mục cần xem); Người dùng (lọc theo khoa, chức danh, quyền, chưa có tài khoản, chưa bật thông báo; bấm người xem quyền theo nhóm kèm nguồn Mặc định / Cấp thêm / Thu lại và lịch sử cấp, thu); Bảng quyền (quyền theo nhóm, chức danh mặc định, số người; bấm quyền xem ai đang có); Hệ thống (kiểm thử đêm, sao lưu, lỗi phần mềm 7 ngày). Chỉ xem: nút Sửa mở màn Người dùng và phân quyền đúng người, sửa vẫn một đường luu_nguoi_dung. Mô-đun src/quan_tri/ (quantri.js), hàm gộp quan_tri_mo() (3.0.0_dashboard.sql).

**Chấm công: luật công đã chốt, mở ký hiệu, bản in.** Anh Linh 30/12: "chốt luật, riêng 1/2B hiện tại chỗ này cho tính 1 đi…"; "bồ mở full ký hiệu cho các khoa đi, họ chấm vài tháng mình quan sát rồi khóa lần lần"; "Đúng cả 2" (3.0.0_cham_cong.sql).
- **Chủ nhật, lễ (trực 24/24, ngày bù hưởng công):** trực chủ nhật 1 công + B thứ 2 1 công; trực lễ mà hôm sau đi làm 2 công + B 1 công, hôm sau vẫn nghỉ 3 công (cách chị Hiền chấm). Trực 12/24 (Cấp cứu, Sản): B không công, chủ nhật 2.
- **Tài xế:** trực chính ngày thường thì B hôm sau hưởng công; trực T7, CN, lễ thì B không công.
- **Bs siêu âm:** ngày thường phụ cấp (XNV); T7, CN phụ cấp + 1 công (X); ngày lễ chỉ phụ cấp. X-quang ra bù vẫn tính công như Nhi, Nội, Ngoại.
- **Sản trực lễ:** ca 12 giờ 2 công, ca 24 giờ (Tˣ) 3 công. Tˣ ngày lễ đổi 6 → 3.
- **1/2B:** tạm tính 1 công (danh mục nhóm × ký hiệu, đổi 0,5 khi lãnh đạo duyệt).
- **I, I', INV:** ký hiệu mới I' = chỉ trực lãnh đạo (ngày thường 1 công, T7, CN, lễ không công, không bù); vị trí Trực lãnh đạo trên lịch ra I'; cùng ngày có Trực lãnh đạo và Trực viện thì ô ghi I. Ô I (hoặc T) chọn Ngoại viện, hoặc lịch có thêm ca ngoại viện cùng ngày (bs Châu), hiện INV: giữ công trực viện, đếm cả 24/24 và NV.
- **Quá trình công tác:** mỗi người thuộc khoa/phòng chấm công nào từ ngày nào đến ngày nào; đổi khoa, nghỉ việc tự ghi. Bảng công lấy người và ngày theo đó: đổi khoa ngày 01/01 thì tháng 12 giữ đủ người, tháng 1 tính từ ngày về khoa mới; người đã chuyển ghi "(đã chuyển)".
- **Mở full ký hiệu:** chấm được mọi ký hiệu; ô lệch lịch trực hoặc ký hiệu không thuộc khoa chỉ tô đỏ, không chặn lưu, không chặn xác nhận (xác nhận có nêu số ô lệch). Còn chặn: nghỉ phép ngày T7, CN, lễ. Danh sách ô lệch dưới bảng của khoa; "Ô lệch toàn viện" cho người chấm công toàn viện; "Nhật ký sửa" ghi mọi lần sửa ô (ai, lúc nào, cũ → mới).
- **In / lưu PDF:** bản in bảng chấm công theo mẫu giấy của khoa (A4 ngang: tên công ty, bệnh viện, khoa, cột ngày kèm thứ, số công, số giờ, công trực 24/24, 12/24 kèm ký hiệu, NV, P, xét ABC, chữ ký trưởng khoa/phòng và người lập bảng).

**Đơn nghỉ của trưởng, phụ trách khoa/phòng do Ban Giám đốc duyệt** (anh Linh 30/12: "Ai trong BGĐ cũng được"; 3.0.0_don_nghi_bgd.sql). Trưởng/phụ trách khác cùng khoa không tự duyệt được; BGĐ thấy đơn ở mục Trực; câu "Trưởng bộ phận" đổi "Người duyệt". Đơn của nhân viên giữ như cũ.

**Đổi nhân sự hẹn giờ** (thay bản 2.24.0 đã định; anh Linh chốt 29/12; 3.0.0_doi_nhan_su.sql). Bảng nhan_su_hen + pg_cron doi-nhan-su-hen 5 phút một lần, việc tới giờ mới làm, quá trình công tác ghi theo ngày hiệu lực kể cả khi chạy trễ.
- 01/01/2027 00:05: bs Võ Minh Hoàng phụ trách KHTH (xếp lịch trực, phát thông báo toàn viện); Hà Huy Thành trưởng khoa Dược (gán ICD, lập đơn vật tư Dược; thôi xếp lịch trực, phát thông báo toàn viện); Trần Thanh Nam, Trương Xuân Bách nghỉ việc (khoá tài khoản, thôi mọi quyền); Nguyễn Thị Kim Ngọc về khoa Ngoại; Nguyễn Thị Hoài Phương về phòng TCHC; Trần Thị Quỳnh Anh chấm công cả tháng 1 ở khoa Dược.
- 04/01/2027 00:05: Trần Thị Quỳnh Anh về nhân viên khoa Dược, thôi soạn văn bản. Lịch trực đã xếp giữ nguyên (ca bs Hoàng 06, 11, 13/01). Ngày lễ 01/01 chị Hiền nhập.

**Kịch bản:** `tools/thu_300.sh` chạy thử (2 lượt, đều ROLLBACK: chạy rồi hoàn tác so 14 mục; chạy đủ + kiem_thu + ra_quyen + đối chiếu T12, T1 + tổng công 4 khoa); `tools/len_300.sh` lên thật đúng thứ tự dưới (sao lưu, chạy thử lần chót, từng tệp một giao dịch, chức năng nền, kiểm sau); `tools/ve_300.sh` quay lại (tự nhận tệp đã chạy, khối tương ứng trong `3.0.0_hoan_tac.sql`, nạp lại 63 bảng, functions cũ). Chạy thử trên CSDL máy chủ 30/12 11:59 (commit 1d52530): hoàn tác 14/14 mục giống, 7 tệp đạt, ra_quyen 0, kiem_thu chỉ E2, đối chiếu T12 và T1 lệch 0.

**Máy chủ (thứ tự):** sao lưu toàn CSDL vào /srv/qlhc/chuyen/300/ + volumes/functions; chạy thử các tệp + kiem_thu trong một giao dịch rồi ROLLBACK; chạy thật `psql -1 -v ON_ERROR_STOP=1 -f` lần lượt 3.0.0_quyen_mot_nguon.sql (cần "Phần 7 đạt"), 3.0.0_khoa_khach.sql, rồi `docker exec -i qlhc-db-1 bash -s < tools/xuat_bang_bo.sh > /srv/qlhc/chuyen/300/bang_bo_3012.sql` (xuất SAU tệp quyền), rồi 3.0.0_don_bang.sql, rồi 3.0.0_cham_cong.sql, 3.0.0_don_nghi_bgd.sql, 3.0.0_doi_nhan_su.sql (phải xong trước 31/12 17:05 giờ GMT để kịp tác vụ 01/01 00:05), cuối cùng 3.0.0_dashboard.sql; chép 5 chức năng nền (bao-cao-tuan, sao-luu-drive, thuoc-dong-bo, quan-tri-nd, _shared/quyen.ts), khởi động lại functions; kiem_thu; tools/ra_quyen.sql = 0; đối chiếu bảng công với lịch trực; đẩy app; canh loi_app 10 phút.
Quay lại: HOÀN TÁC cuối 3.0.0_dashboard.sql và các tệp 3.0.0 khác (ngược thứ tự), rồi HOÀN TÁC cuối 3.0.0_khoa_khach.sql, rồi HOÀN TÁC cuối 3.0.0_quyen_mot_nguon.sql, rồi nạp lại bang_bo_3012.sql; chức năng nền chép lại bản sao lưu; app đưa main về 2.23.3 (a5204ed).
Thử trên bản sao CSDL máy chủ (khung + quyền xuất 30/12): 3 tệp chạy đạt, kiem_thu không thêm bài trượt, ra_quyen 0 dòng, hoàn tác trả đúng định nghĩa hàm, quyền từng người, cột cũ.

## 2.23.3 (29/12/2026)

**Bản in lịch trực theo mẫu lịch Tết** (anh Linh 29/12: "Sửa giống mẫu"). Dưới "* CBVC LÀM NGÀY:" ghi nghỉ phép mỗi người một dòng theo khoảng ngày ("- BS Hoàng nghỉ phép từ 09 - 22/02/2026"), rồi dòng trực báo cáo ("- Trực báo cáo (Từ 13 - 23/02/2026): …"), rồi bảng việc. Bỏ bảng "* GHI CHÚ:" riêng mỗi ngày một dòng. Màn Sửa, màn Xem giữ ghi chú nghỉ phép trong từng thẻ ngày như cũ.

Chỉ đổi app, máy chủ không đổi. Quay lại: đưa main về 2.23.2 (1640694).

## 2.23.2 (29/12/2026)

**CBVC làm ngày và trực báo cáo dịp lễ, Tết trên lịch trực.** Anh Linh 29/12: "này toàn bộ là của ông khth, lịch trực nhé"; "1. đúng; 2. công lễ; 3. có nhưng tính tiếng, vô 1 tiếng thì x3 lên, nó nằm ở phần chấm công thêm; 4. ko cần" (theo mẫu lịch Tết 2026).
- **CBVC làm ngày:** hiện cả ngày lễ, Tết (trước chỉ thứ 7, chủ nhật), thẻ ngày và bản in ghi tên ngày lễ theo danh mục Ngày lễ. Thêm Tưới cây, Phát thuốc, Hấp sấy (X như Giặt đồ). Chọn được người làm hành chính (không tham gia trực).
- **Người ngoài danh sách:** ô CBVC làm ngày chọn "Người ngoài danh sách…" rồi gõ họ tên (người thuê ngoài), tối đa 40 ký tự, không tính công. Lưu ở bảng lich_truc_ngoai qua luu_lich_truc, đọc qua lich_truc_phu.
- **Trực báo cáo:** vị trí mới, xếp ở thẻ Trực báo cáo theo khoảng ngày (tối đa 3 người), thẻ ngày hiện tên; bản in có dòng "Trực báo cáo (Từ … - …): …" trên bảng CBVC làm ngày. Không ra ký hiệu công; giờ trực báo cáo chấm ở Làm thêm giờ (lễ x3 như cũ).
- **Công ngày lễ:** Viện phí, Tiêm ngừa ngày lễ tính công lễ (X lễ 3), không lấy số công riêng thứ 7, chủ nhật.
- Ràng buộc nhóm vị trí trực nhận thêm bao_cao. Chép kỳ trước: không chép trực báo cáo, người ngoài danh sách; CBVC chỉ chép sang thứ 7, chủ nhật, lễ. tools/doi_chieu_cong_lich.sql bỏ trực báo cáo.

**Máy chủ:** sao lưu; chạy thử `supabase/sql/2.23.2_lam_ngay_le_tet.sql` + kiem_thu trong một giao dịch rồi ROLLBACK (cần "2.23.2 Phần 6: đạt"); chạy thật `psql -1 -v ON_ERROR_STOP=1 -f`; kiem_thu; tools/ra_quyen.sql = 0; đối chiếu bảng công với lịch trực.
Quay lại: khối HOÀN TÁC cuối tệp SQL; app đưa main về 2.23.1 (9ce0279).

## 2.23.1 (29/12/2026)

**Chấm công, vật tư, nghỉ phép theo phản hồi của các khoa.** Anh Linh 29/12 chiều: "Diệp, Quỳnh Anh, Huy chưa có chấm công và vật tư", "ai trực là điểm 30", "nghỉ phép ko có thứ 7 và chủ nhật", "7 và cn x2 lễ x3"; điều dưỡng HSCC: X thứ 7, chủ nhật không được tính công, trực thay 24 giờ tính 2 công (cuối tuần 4). Tính thử HSCC tháng 12 khớp bảng giấy khoa gửi.
- **Quyền:** Lưu Văn Huy chấm công PHÒNG KHTH; Nguyễn Kim Ngọc Diệp chấm công KHOA CĐHA; Trần Thị Quỳnh Anh chấm công và lập đơn vật tư KHOA DƯỢC (thay Bách). Quyền lập vật tư ghi khoa thì lập đơn khoa đó (khoa_vat_tu()); ai không ghi khoa như cũ. Đinh Thị Thu Hiền xem điểm ABC các khoa (Xem ABC toàn viện), không chấm, không sửa.
- **Chuyên cần:** ai có ca trực trong tháng (24 giờ, 12 giờ, ngoại viện) được 30 điểm như tài xế; người khác vẫn bằng số công.
- **Nghỉ phép:** chỉ ghi thứ 2 đến thứ 6, bỏ thứ 7, chủ nhật, ngày lễ (bảng tự tính và chấm tay đều chặn). Xóa 16 ô P chấm tay vào thứ 7, chủ nhật tháng 12 ở Khám bệnh (không có đơn nghỉ), tính lại theo lịch trực.
- **Số công:** trực T, I và làm việc X: thứ 7, chủ nhật 2, lễ tết 3 (trước T, I chủ nhật 1; X 1). Viện phí, Tiêm ngừa, nhóm Ban Giám đốc giữ số riêng. Ký hiệu mới Tˣ (trực 24 giờ ở khoa trực 12/24): ngày thường 2, thứ 7, chủ nhật 4, lễ 6; chấm tay thay ô T, chỉ ngày có ca T.
- **Khoa trực 12/24:** người có ca 12 giờ đi vòng T, B, X cả thứ 7, chủ nhật, lễ (trước chỉ điền X, B thứ 2 đến thứ 6). tools/doi_chieu_cong_lich.sql cùng luật.
- **Nhân sự:** Lê Thị Giàu Thông về KHOA HSCC, Nguyễn Thị Kim Hằng về KHOA KHÁM BỆNH; lịch trực ĐD Cấp cứu ô 2 ngày 01, 04, 07, 10, 13, 16, 19/12 sửa tên Kim Hằng sang Giàu Thông (anh "ok đổi").

**Máy chủ:** sao lưu; chạy thử `supabase/sql/2.23.1_cham_cong_vat_tu_phep.sql` + kiem_thu trong một giao dịch rồi ROLLBACK (cần "2.23.1 Phần 5: đạt"); chạy thật `psql -1 -v ON_ERROR_STOP=1 -f`; kiem_thu; tools/ra_quyen.sql = 0; đối chiếu bảng công với lịch trực.
Quay lại: khối HOÀN TÁC cuối tệp SQL; app đưa main về 2.23.0 (fbb1e9e).

## 2.23.0 (29/12/2026)

Anh Linh chốt 29/12: toàn viện chỉ anh và Thảo được thêm lịch công tác; phát thông báo chỉ còn 9 người.

- **Lịch công tác:** quyền riêng "Lịch công tác" (them_lich_ct), chỉ cấp cho anh Linh và Thảo; Quản trị không tự có. Trước đây quyền ghi lịch đi chung quyền phát thông báo, 22 người thêm được (25 lịch đang có đều do anh và Thảo tạo). Người có quyền thêm, sửa, hủy, xóa được mọi lịch. Máy chủ chặn ở hàm lưu, hàm xóa và quy tắc xóa thẳng; nút Thêm lịch, Sửa, Xóa chỉ hiện cho người có quyền.
- **Phát thông báo toàn viện:** bỏ cờ "được phát thông báo" của khoa (BGĐ, KHTH, TCHC, TCKT), thay bằng quyền riêng "Phát thông báo toàn viện" (phat_tb_toan_vien). Còn phát được: Bùi Minh Quốc, Trần Bích Nữ (Điều hành toàn viện theo chức danh), Bùi Lê Duy Linh, Lê Thanh Thảo, Lưu Văn Huy, Hà Huy Thành (phụ trách KHTH tới 31/12, bản 2.24.0 chuyển cho Võ Minh Hoàng), Trần Minh Nhật, Đinh Thị Thu Hiền. 13 người khác của 4 đơn vị bị gỡ. Ai tự phát, ai phải chờ duyệt: không đổi. Trưởng khoa vẫn gửi trong khoa mình như cũ.
- **Kim Chi:** quyền "Phát thông báo điều dưỡng trưởng" (phat_tb_dd_truong): chỉ gửi điều dưỡng trưởng các khoa (toàn viện hoặc khoa chọn), không có ô "Toàn bộ nhân viên". Tin ghi chi_dd_truong nên lúc được duyệt vẫn gửi đúng người.
- **Lỗi nhẹ L1 (loi_app 26/12):** Lịch trực, Lịch công tác không vẽ khi người dùng đã rời màn trong lúc chờ mạng.

Máy chủ: sao lưu, chạy thử trong giao dịch (kèm kiem_thu) rồi ROLLBACK, `psql -1 -v ON_ERROR_STOP=1 -f supabase/sql/2.23.0_quyen_lich_thong_bao.sql`, kiem_thu, đối chiếu bảng công với lịch trực, rồi đẩy app.
- kiem_thu (bài A39) ghi chữ ký nguoi_nhan_thong_bao 4 tham số; tệp SQL đổi theo 5 tham số (sao lưu kiem_thu, HOÀN TÁC trả lại). Lần chạy thử đầu 29/12 13:58 dừng ở đây, CSDL không đổi.

Quay lại: chạy khối HOÀN TÁC cuối tệp SQL; app đưa main về 2.22.2 (6a07ede).

## 2.22.2 (28/12/2026)

Lỗi: màn Trực không còn nút Nghỉ phép và danh sách đơn nghỉ chờ duyệt, với mọi người, từ bản 2.18.1 (23/12). Từ đó không ai lập hay duyệt được đơn nghỉ trên app (5 đơn lập 22–23/12 đều đã duyệt, 0 đơn chờ).

- **Nguyên nhân:** 2.18.1 cho lich_truc_mo gọi ds_duyet_don_nghi để biết ai duyệt được đơn. Hàm này khóa với người đăng nhập, còn lich_truc_mo chạy quyền người gọi, nên mọi lượt gọi báo "permission denied for function ds_duyet_don_nghi". Màn lùi về cách hỏi lẻ (không có đơn nghỉ) mà không ghi lỗi, nên 5 ngày không ai thấy.
- **Sửa máy chủ:** thêm toi_duyet_don_nghi (chỉ trả đúng/sai: người đăng nhập có duyệt được đơn này không); lich_truc_mo dùng hàm này. ds_duyet_don_nghi vẫn khóa, luật duyệt không đổi.
- **Sửa app:** lich_truc_mo, lich_ct_mo, lich_ct_form lỗi mà màn phải lùi thì ghi vào loi_app (chữ ký "lùi <hàm>: <câu lỗi>"), người dùng không thấy gì khác.
- **Rà toàn máy chủ:** tools/ra_quyen.sql tìm mọi hàm, chốt, quy tắc RLS, giá trị mặc định, ràng buộc, view chạy quyền người đăng nhập mà đụng (trực tiếp hoặc qua hàm khác) hàm bị khóa. Ngày 28/12 chỉ ra đúng chỗ này. Tự kiểm của 2.22.2 chạy lại phép rà, còn chỗ nào là dừng.
- **Bài học:** mọi bản có SQL đổi hàm người dùng gọi phải thử bằng vai người đăng nhập (trưởng khoa và nhân viên), và chạy tools/ra_quyen.sql trước khi lên.

Máy chủ: sao lưu, `psql -1 -v ON_ERROR_STOP=1 -f supabase/sql/2.22.2_don_nghi_man_truc.sql`, kiem_thu, đối chiếu bảng công với lịch trực, rồi đẩy app.
Quay lại: chạy khối HOÀN TÁC cuối tệp SQL; app đưa main về 2.22.1 (9c03d61).

## 2.22.1 (28/12/2026, chỉ máy chủ)

**Vá lỗi giao việc báo "permission denied for function nguoi_goi".** Anh Linh 28/12: bấm Giao việc trên điện thoại báo lỗi, nhân viên tự giao cũng không được. Do 2.22.0: 6 chốt chạy quyền người gọi, gọi hai hàm phụ đã khóa với người đăng nhập. Chỗ hỏng: giao việc, sửa việc (dời hạn, các bước, trạng thái), lập/gửi đơn vật tư, tạo kỳ lịch trực. Lưu lịch trực, lịch công tác, làm thêm giờ đi qua hàm quyền chủ nên không hỏng.
- 6 chốt chạy quyền chủ; luật, câu báo không đổi. Tự kiểm thử thật bằng vai người đăng nhập, rà mọi chốt còn gọi hàm bị khóa.
- Bài học: thử chốt chặn phải chạy bằng vai người đăng nhập (set role authenticated), không chỉ quyền chủ CSDL.

**Máy chủ**: sao lưu; chạy thử `supabase/sql/2.22.1_chot_chay_quyen_chu.sql` + kiem_thu trong một giao dịch rồi ROLLBACK; chạy thật `psql -1 -v ON_ERROR_STOP=1 -f`; kiem_thu 53/54; đối chiếu bảng công. App không đổi (vẫn 2.22.0).

**Quay lại**: HOÀN TÁC cuối tệp (6 chốt về quyền người gọi).

## 2.22.0 (26/12/2026)

**Kiểm nhập liệu toàn app: chặn ở máy chủ 9 chỗ còn hở.** Anh Linh 26/12 hỏi "chỉ validate đúng chỗ chấm công thôi hả? Rà hết xem còn chỗ nào ko?"; rà cả giao diện và máy chủ (tools/ra_soat_nhap.sql, chỉ đọc, dữ liệu hiện có chưa dòng nào sai), anh chốt "Làm cả 9". Giao diện kiểm trước cho nhanh, máy chủ là chốt cuối: gọi thẳng API cũng không vượt được. Hàm hệ thống, lịch chạy đêm, đồng bộ lịch không bị chặn.
1. Vật tư: khoa chỉ lập và gửi đơn; duyệt, trả lại chỉ phòng TCHC. Khoa không đổi được kỳ, khoa/phòng của đơn.
2. Thông báo: bỏ quyền ghi thẳng bảng thông báo và người nhận; tin chỉ đi qua nút Phát (giữ bước duyệt, trưởng khoa chỉ gửi trong khoa).
3. Lịch trực: từ hôm nay (tới 1 năm tới) không xếp ca cho người nghỉ phép đã duyệt, đã nghỉ việc, không tham gia trực. Màn Sửa kỳ báo ngay lúc chọn người nghỉ phép, bấm Lưu thì liệt kê các ca không xếp được.
4. Kỳ lịch trực: không tạo được kỳ chồng ngày với kỳ đã có.
5. Lịch công tác: giờ kết thúc phải sau giờ bắt đầu; lịch mới cho ngày đã qua thì hỏi lại.
6. Giao việc: bắt buộc hạn, hạn chưa qua; dời hạn không về ngày đã qua.
7. Làm thêm giờ: không ghi vào ngày nghỉ phép đã duyệt; ngày có ca trực thì hỏi lại.
8. Số điện thoại: câu báo khớp luật máy chủ (10 chữ số, bắt đầu bằng 0), cả hàm quản trị người dùng.
9. Mã nhân viên không trùng.

Lần đưa lên đầu (09:15 26/12) đã tự hoàn tác: kiem_thu A16 thêm ca thử ngày +700 cho người không tham gia trực, chốt lịch trực chặn. Nay chốt chỉ kiểm từ hôm nay tới 1 năm tới.

**Máy chủ** (sau 2.21.0):
1. Sao lưu CSDL. 2. Chạy thử `supabase/sql/2.22.0_kiem_nhap_lieu.sql` rồi kiem_thu trong cùng một giao dịch, ROLLBACK; cần "2.22.0 Phần 4: đạt" và kiem_thu 53/54 (chỉ E2). 3. Chạy thật `psql -1 -v ON_ERROR_STOP=1 -f`, lưu khối HOÀN TÁC. 4. kiem_thu (mốc 53/54, chỉ E2). 5. Đối chiếu bảng công tháng với lịch trực (tools/doi_chieu_cong_lich.sql). 6. Chép `supabase/functions/quan-tri-nd/` vào `/srv/qlhc/volumes/functions/` (sao lưu bản cũ), khởi động lại functions. 7. Đưa app lên main.

**Quay lại**: HOÀN TÁC tệp SQL (khôi phục 2 hàm và 2 chính sách từ bảng sao lưu, bỏ 6 chốt và index mã nhân viên), chép lại quan-tri-nd cũ, app về 2.21.0 (main 6d737eb).

## 2.21.0 (26/12/2026)

**Chấm công: chặn ký hiệu không đúng khoa/phòng, không đúng lịch trực.** Anh Linh 25/12: "khoa kb ko có chấm công TC và Tp, tương tự các khoa khác cũng thế, nên khi ng dùng chấm cho 1 cá nhân nào đó ko đúng thì phải có cảnh báo"; "Danh mục chỉ phòng tckt thôi"; "Ok, chặn hẳn". 26/12: kiểm theo người, lấy lịch trực ngày đó làm chuẩn; "Đồng ý cả 6" (6 trường hợp đổi trực); "Nhớ là phải chặt chẽ nhé".
- Ô nhập tay chỉ chọn được ký hiệu đúng luật, máy chủ chặn lại khi ghi:
  - ký hiệu đúng ca của người đó trên lịch trực ngày đó luôn được (kể cả đổi trực khác khoa, khác vị trí);
  - còn lại phải là ký hiệu chung (X, 1/2, H, P, Ô, TS, PT, R, KL, L) hoặc ký hiệu riêng của khoa/phòng;
  - T, I, TC, TP phải có đúng ca đó trên lịch ngày đó; B, B1/2, BX phải có ca có bù trong tháng (hoặc ngày cuối tháng trước), Ban Giám đốc không có B.
  - Câu báo: "Nguyễn Văn A không có ca trực ngày 12/12, không chấm được T", "KHOA KHÁM BỆNH không dùng ký hiệu TC".
- Ký hiệu riêng từng khoa/phòng theo bảng anh soát 25/12 (Nội, Nhi, Khám bệnh: T, I, B, B1/2, BX; Ngoại, Sản, HSCC, CĐHA: T, B, B1/2, BX; TCHC: TC, TP, B, B1/2; KHTH: I). Phòng TCKT sửa ở Chấm công › Danh mục › Ký hiệu riêng.
- Ô tự nhảy từ lịch trực không qua phần kiểm. Ô nhập tay không còn khớp (vd sau đổi trực) hiện đỏ; trưởng khoa/phòng không xác nhận được cho tới khi sửa.
- Bảng công đã xác nhận: không đổi lịch trực các ngày của tháng đó (KHTH duyệt đổi trực, xác nhận đơn nghỉ có ca, xếp lịch, xóa kỳ). Câu báo: "Bảng công tháng 12/2026 của KHOA NỘI đã xác nhận. Trưởng khoa/phòng mở lại trước khi đổi lịch trực."
- Phòng KHTH (người xếp lịch) sửa được ca ngày đã qua từ đầu tháng trước (đổi trực ngoài app), khi bảng công tháng đó chưa xác nhận; trước đó vẫn chỉ quản trị.
- Sửa lỗi: Danh mục › Lưu số công báo lỗi (màn hình không gửi cột trừ chuyên cần từ 2.17.0).

**CSDL** (`supabase/sql/2.21.0_kiem_ky_hieu.sql`): cột `dm_ky_hieu_cong.dung_chung`, `kiem_lich`; bảng `dm_khoa_ky_hieu`; hàm `ky_hieu_loi`, `bang_cong_lech`, `bang_cong_kiem`, `kiem_khoa_cong`, `kiem_khoa_lich_doi`; sửa `bang_cong_mo`, `bang_cong_ghi`, `bang_cong_xac_nhan`, `dm_cham_cong_luu`, `luu_lich_truc`, `khth_duyet_doi`, `khth_xac_nhan_don_nghi`, `xoa_ky_truc` (chốt md5 bản đang chạy 26/12 trước khi sửa; định nghĩa cũ ở `sao_luu_ham_2210`); HOÀN TÁC ở cuối tệp. App: module riêng `src/cham_cong/nghiep_vu_ky_hieu.js` (cùng luật, cùng câu báo với máy chủ).

**Máy chủ, theo thứ tự:**
1. Sao lưu CSDL vào /srv/qlhc/chuyen/2210/.
1b. Chạy `supabase/sql/2.21.0b_index_lich_cong_ty.sql` (index cho khóa ngoại `lich_cong_ty.tep_id` của 2.19.1; kiem_thu A7). Lần đưa lên 07:20 26/12 đã hoàn tác vì A7.
2. Chạy thử trong một giao dịch rồi ROLLBACK; đạt thì chạy thật `psql -1 -v ON_ERROR_STOP=1 -f supabase/sql/2.21.0_kiem_ky_hieu.sql`, thấy "2.21.0 Phần 4: đạt". Tệp dừng ở Phần 0 (md5 khác) thì hàm trên máy chủ đã đổi sau 26/12: dừng, so lại.
3. kiem_thu; đối chiếu `psql -X -v thang=2026-12-01 -f tools/doi_chieu_cong_lich.sql` (mục 1, 2: 0 lệch; mục 7: ô tay lệch).
4. Đưa app lên, theo dõi loi_app 15 phút.

## 2.20.0 (25/12/2026, chưa đưa lên)

**Văn bản đến vào 1 chạm từ đầu trang; chị Thảo được Trình.** Anh Linh 25/12 09:23: "cho thảo coi đc văn bản đến nhé, mà văn bản đến có thể nào làm ra ngoài đc ko? nhấn dô tên mệt thế"; 09:24 "Cho trình luôn"; 09:39 chốt nút ở đầu trang (thanh dưới đã đủ 7 nút, thêm nữa thì mất chữ).
- Điện thoại: nút Văn bản đến ở đầu trang (dưới số phiên bản), kèm số văn bản đang chờ: Mới (người trình) + Chờ phê + Xem để biết chưa mở; quá 99 hiện 99+. Bấm là vào thẳng danh sách. Thanh dưới giữ nguyên.
- Máy tính: mục Văn bản ở thanh bên trái (kèm số); nút đầu trang ẩn.
- Chỉ người có quyền Văn bản đến (trình, phê, xem) thấy nút; nhân viên khác không đổi.
- Chị Lê Thanh Thảo có quyền Trình văn bản: xem, trình như anh Linh, nhận thông báo "Có văn bản mới".

**CSDL** (`supabase/sql/2.20.0_van_ban_den_nut.sql`, sau 2.19.1): hàm `van_ban_den_dem()` (người đăng nhập); cấp `trinh_van_ban` cho chị Thảo (ghi chú "2.20.0: anh Linh 25/12"). HOÀN TÁC ở cuối tệp.

**Máy chủ, theo thứ tự**: sao lưu CSDL; chạy SQL, thấy "Cấp Trình văn bản cho Lê Thanh Thảo" và "chạy thử đạt"; đưa app (main); kiểm sw.js 2.20.0; đối chiếu bảng công T12 với lịch trực; canh loi_app 15 phút. Công cụ tools/ioffice không đổi, không cần dừng lịch.

**Quay lại**: HOÀN TÁC tệp SQL, app về 2.19.1.

## 2.19.1 (24/12/2026, máy chủ 13:05, app khoảng 13:07)

Đã lên: SQL thật 13:05:51, lịch bật lại 13:06:44, sao lưu /srv/qlhc/chuyen/2191/. Đọc tuần 21/21 lịch thật (4 tuần, 30/11 đến 25/12). Bảng công T12 0 lệch.

**Lịch công ty hiện nguyên tệp lịch tuần, tô vàng dòng liên quan; bỏ tách bảng.** Bản 2.19.0 tách bảng trên 21 lịch thật còn thiếu mục (vd 11 mục trong khi bài có 20 giờ), mỗi lịch dư 1 dòng không ngày. Anh Linh 24/12 12:00: "tui chỉ muốn nó show ra lịch tuần và đc note theo cách bồ nói, lịch có sau sẽ ghi đè lịch trước, cần đối chiếu tui vào eoffice cty"; 12:01 "Đúng, làm vậy".
- Thẻ Lịch công ty: đầu thẻ là tuần ("Từ 21/12 đến 25/12/2026"), số ký hiệu, ngày ban hành, Xem văn bản, Tuần trước, Tuần sau; dưới là chính tệp lịch (vẽ từng trang như bộ xem văn bản đến). Dòng chữ có Bệnh viện, BVĐK, Bí thư các chi bộ, Công đoàn bộ phận, Các đơn vị tô vàng ngay trên tệp (cụm từ vắt qua 2 dòng tô cả 2 dòng). Tuần có bản bổ sung: hiện bản ban hành sau cùng.
- Công cụ máy chủ chỉ đọc dòng "(Từ ngày … đến ngày …)" ở đầu tệp PDF lịch; ghi tuần và tệp để hiện. Gỡ phần tách bảng (đường kẻ, ô ngày, mục). `do_lich.py --tach`: đọc tuần từng lịch, đếm cụm từ tô vàng.
- Bộ vẽ PDF chuyển sang `src/chung/xem_pdf.js`, Văn bản đến và Lịch công ty dùng chung.

**CSDL** (`supabase/sql/2.19.1_lich_cong_ty_tep.sql`, sau 2.19.0): bỏ bảng `lich_cong_ty_muc`, cột `cach`, `so_muc`; thêm `lich_cong_ty.tep_id`; xóa lịch đã ghi ở 2.19.0 để đọc lại; `lich_cong_ty_ghi` nhận `tep_id`; `lich_cong_ty_xem` trả tệp thay cho mục; `duoc_xem_van_ban_den` thêm: người có quyền `xem_lich_cong_ty` xem được tệp văn bản lịch (sửa đúng 1 chỗ). Định nghĩa cũ ở `sao_luu_ham_2191`; HOÀN TÁC ở cuối tệp.

**Máy chủ, theo thứ tự**:
1. `sudo systemctl stop qlhc-ioffice.timer`; sao lưu CSDL.
2. Chạy `2.19.1_lich_cong_ty_tep.sql`, thấy "2.19.1 lịch công ty theo tệp: chạy thử đạt, đã hoàn tác".
3. `sudo bash tools/ioffice/cai-dat`.
4. `sudo python3 -I /srv/qlhc/ioffice/do_lich.py --tach`: mỗi lịch một dòng (đọc được tuần hay không, số cụm từ). Không in nội dung.
5. Chạy thật `lay_van_ban.py` tới khi hết lịch chờ đọc (10 lịch mỗi lượt); đếm `lich_cong_ty` theo tuần.
6. `sudo systemctl start qlhc-ioffice.timer`; gộp nhánh vào main (app 2.19.0 + 2.19.1 lên cùng lúc); kiểm sw.js 2.19.1; đối chiếu bảng công T12 với lịch trực; canh loi_app 15 phút.

**Quay lại**: tắt lịch, HOÀN TÁC 2.19.1 (các lượt sau công cụ bản 2.19.0 tách lại), công cụ tools/ioffice về 2.19.0; app về 2.18.3 (main chưa đổi).

## 2.19.0 (24/12/2026, máy chủ lên 11:43; app lên cùng 2.19.1)

Máy chủ đã lên: SQL thật 11:43:27, lịch bật lại 11:44:40, bảng công T12 0 lệch, sao lưu /srv/qlhc/chuyen/2190/. Tách lịch trên 21 lịch thật: 148 mục, còn thiếu mục, nên 2.19.1 đổi sang hiện nguyên tệp. App chưa lên.


**Lịch công ty, xem văn bản đến một chạm, siết phân quyền.** Anh Linh 24/12 06:44 ("có cách nào tách phần lịch công ty cho tui nhìn trực quan hơn"), 10:41–10:45 chốt phân quyền và cách xem văn bản đến ("nhấn 2-3 thao tác mất thì h ghê").
- Thẻ **Lịch công ty** trong Văn bản đến (màn riêng `src/lich_cong_ty/`, tệp `lichcongty.js`): lịch làm việc tuần của Công ty dạng bảng theo ngày, Tuần trước/Tuần sau, dòng có Bệnh viện, BVĐK, Bí thư các chi bộ, Công đoàn bộ phận, Các đơn vị tô nổi. Chỉ anh Linh, chị Thảo (quyền mới `xem_lich_cong_ty`). Không đụng lịch công tác bệnh viện.
- Công cụ máy chủ (`tools/ioffice/lich_cong_ty.py`, gọi từ `lay_van_ban.py`, tối đa 10 văn bản mỗi lượt): văn bản lịch tuần (trích yếu "Lịch làm việc", "Lịch công tác", "Chương trình công tác") đọc PDF theo đường kẻ bảng (`pdftotext -bbox-layout`, `pdftocairo -svg`), tách ô ngày gộp nhiều dòng, ô bổ sung (BS), lịch qua nhiều trang. `do_lich.py --tach`: thử tách từng lịch, chỉ in số đếm.
- **Văn bản đến một chạm**: bấm dòng là mở ngay tệp đầu tiên; trên khung xem có Thông tin (về chi tiết), Trình (lãnh đạo: Phê, tới mẫu trình/phê), Văn bản sau (văn bản kế tiếp trong danh sách, hết trang lấy trang sau). Nút Quay lại của máy: về chi tiết; Đóng: về danh sách. Văn bản chưa có tệp xem được thì mở chi tiết như cũ.
- **Thông báo "Có văn bản mới"** mở thẳng thẻ Mới (bấm tin trong mục Tin hoặc thông báo đẩy: ghi đã đọc rồi đi thẳng). Cột mới `thong_bao.di_den`, chỉ nhận chỗ đến trong app.
- **Phân quyền**: hàm `nhac_qua_han_tong_hop`, `nhac_vat_tu`, các hàm `kiem_thu_pq_p*` chỉ máy chủ gọi; năm sinh trong `ds_nguoi_truc` chỉ người xếp lịch, điều chỉnh trực thấy; gỡ Soạn văn bản của Võ Thành Thực, Trần Nhật Nam, Nguyễn Văn Lộc, Tô Ngọc Ẩn, Nguyễn Thị Kim Ngọc (anh Trung, 2 PGĐ giữ); mở lại Soạn văn bản cho sếp Quốc (anh Linh 24/12 11:04 "Mở lại"; dòng cũ ở `sao_luu_ndq_2190_quoc`).
- **Vật tư**: bảng giá (`vpp_bao_gia`) chỉ TCHC, người xem tài chính, người lập đơn vật tư; định mức (`vpp_han_muc`) người lập đơn chỉ thấy khoa mình; cột giá mua trong danh mục khóa với người đăng nhập (tên, nhóm, đơn vị tính vẫn xem được).

**CSDL** (chạy theo thứ tự, mỗi tệp `psql -1 -v ON_ERROR_STOP=1 -f`, sau 2.18.3):
1. `2.19.0_siet_quyen.sql`: sao lưu `sao_luu_ham_2190` (định nghĩa `ds_nguoi_truc`), `sao_luu_ndq_2190` (dòng quyền gỡ); dừng nếu còn hàm chạy quyền người gọi đọc giá danh mục. Thấy "2.19.0 siết quyền: chạy thử đạt, đã hoàn tác".
2. `2.19.0_lich_cong_ty.sql`: bảng `lich_cong_ty`, `lich_cong_ty_muc`, `dm_lich_cong_ty_to`; quyền `xem_lich_cong_ty` cấp anh Linh, chị Thảo (phải thấy 2 dòng "Cấp …"); hàm `lich_cong_ty_can_doc`, `lich_cong_ty_ghi` (service_role), `lich_cong_ty_xem`. Thấy "2.19.0 lịch công ty: chạy thử đạt, đã hoàn tác".
3. `2.19.0_van_ban_den_mot_cham.sql`: cột `thong_bao.di_den`; `van_ban_den_loc` sửa đúng 2 chỗ (định nghĩa cũ ở `sao_luu_ham_2190_vbd`). Thấy "2.19.0 văn bản đến một chạm: chạy thử đạt".
HOÀN TÁC ở cuối từng tệp (chạy ngược thứ tự 3 → 1).

**Máy chủ, theo thứ tự**:
1. `sudo systemctl stop qlhc-ioffice.timer`; sao lưu CSDL.
2. Chạy 3 tệp SQL như trên.
3. `sudo bash tools/ioffice/cai-dat`.
4. `sudo python3 -I /srv/qlhc/ioffice/do_lich.py --tach`: mỗi lịch một dòng số đếm (tuần, số mục theo ngày, mục thiếu giờ/ngày, ngoài tuần). Không in nội dung.
5. Chạy thật `lay_van_ban.py` một lượt: dòng tổng có "lịch công ty n". Đếm `lich_cong_ty`, `lich_cong_ty_muc`.
6. `sudo systemctl start qlhc-ioffice.timer`; đưa app (main); kiểm sw.js 2.19.0; đối chiếu bảng công T12 với lịch trực; canh loi_app 15 phút.

**Quay lại**: tắt lịch, HOÀN TÁC 3 tệp SQL (3 → 1), công cụ tools/ioffice và app về 2.18.3.

## 2.18.3 (23/12/2026, lên máy chủ 24/12 06:12–06:41)

Đã lên: SQL chạy thật 06:12:19, tesseract 5.3.4 (vie), 1 lượt lọc 55 văn bản, 0 thông báo mới, lịch bật lại 06:22, app khoảng 06:41. Ảnh quét nhận dạng 40/40. Văn bản: Mới 42, Không liên quan 15, Chờ phê 3, Bỏ qua 1. Bảng công T12 khớp lịch trực, 0 lệch.

**Văn bản đến: nhận dạng chữ ảnh quét để đọc Nơi nhận.** Sau 2.18.2, 40/70 tệp từ iOffice tập đoàn là ảnh quét (không có chữ), 58 văn bản lọc ra "không đọc được" nên vẫn vào Mới hết. Anh Linh 23/12 20:40 chọn "Làm nhận dạng chữ".
- PDF không có chữ: công cụ nhận dạng chữ tiếng Việt (tesseract) 2 trang cuối, nơi có mục Nơi nhận. Chữ nhận dạng hay sai dấu nên so thêm trên chữ bỏ dấu ("Noi nhan", "Benh vien").
- Chỉ tính "Nơi nhận" đứng đầu dòng (mục Nơi nhận), không tính câu như "nơi nhận hồ sơ" trong bài.
- Mỗi lượt chạy nhận dạng tối đa 10 phút (lịch chặn 15 phút); văn bản còn lại chờ lượt sau, không bị xếp nhầm là không đọc được.
- Văn bản "không đọc được" chưa ai đụng tới (chưa trình, chưa bỏ qua, chưa có số đến) lọc lại. Văn bản lọc lại không báo lần nữa (anh đã nhận thông báo trước); ra không dính thì chuyển sang thẻ Không liên quan.
- `do_loc.py` in thêm cột nhận dạng chữ.
- Văn bản có chữ mà không có mục Nơi nhận (20 PDF): vẫn vào Mới, chờ anh chốt.

**CSDL** (`supabase/sql/2.18.3_van_ban_den_nhan_dang.sql`, sau 2.18.2): `van_ban_den_loc` chỉ báo văn bản lọc lần đầu (trả thêm `bao`); dữ liệu: văn bản `khong_doc` chưa ai đụng tới về chờ lọc, giữ `loc` cũ. Định nghĩa cũ ở `sao_luu_ham_2183_vbd`, trạng thái cũ ở `sao_luu_vbd_2183`; HOÀN TÁC ở cuối tệp.

**Máy chủ, theo thứ tự**:
1. `sudo systemctl stop qlhc-ioffice.timer`; sao lưu CSDL.
2. `apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-vie`; kiểm `tesseract --list-langs` có `vie`.
3. Chạy SQL `2.18.3_van_ban_den_nhan_dang.sql`, thấy "2.18.3: chạy thử đạt, đã hoàn tác".
4. `sudo bash tools/ioffice/cai-dat`.
5. `sudo python3 -I /srv/qlhc/ioffice/do_loc.py 100`: dòng tổng (dinh / khong_dinh / khong_doc) sau nhận dạng chữ.
6. Chạy thật `lay_van_ban.py` tới khi hết văn bản chờ lọc (mỗi lượt tối đa 10 phút). Đếm văn bản theo trạng thái và loc; số thông báo iOffice mới phải là 0.
7. `sudo systemctl start qlhc-ioffice.timer`; đối chiếu bảng công T12 với lịch trực; canh loi_app 15 phút. App web không đổi màn hình, chỉ đổi số phiên bản.

**Quay lại**: tắt lịch, chạy HOÀN TÁC của tệp SQL, công cụ tools/ioffice về bản 2.18.2.

## 2.18.2 (23/12/2026, lên máy chủ 20:06–20:11)

Đã lên: SQL chạy thật 20:06:56, LibreOffice 24.2.7.2, lịch bật lại 20:08:32, app 20:11 (sw.js 2.18.2). 70/71 tệp có bản xem (9 tệp Word, Excel đổi sang PDF), 0 lỗi đổi. Bảng công T12 khớp lịch trực, 0 lệch. loi_app 20:11–20:26: 0 lỗi. Hồ sơ, sao lưu ở /srv/qlhc/chuyen/2182/. Bộ lọc: 40/70 tệp là ảnh quét (không có chữ), 20 PDF có chữ không có mục Nơi nhận, không tệp nào phông TCVN3/VNI; 58 văn bản vẫn vào Mới.

**Văn bản đến: bấm tệp là xem ngay trong app; sửa bộ lọc Nơi nhận.** Anh Linh 23/12 19:23 đồng ý: bấm vào tệp là mở xem ngay trong app, giống iOffice công ty; PDF hiện thẳng, Word, Excel đời cũ máy chủ đổi sẵn sang PDF để xem, vẫn có nút tải bản gốc. Bản 2.18.1 lên 19:21 thì 27/28 văn bản lọc ra "không đọc được" (vào Mới hết).
- Bấm tên tệp: mở bộ xem trong app, vẽ từng trang PDF (pdf.js), xem được trên Android, iPhone và máy tính; mở lại trong phiên không tải lại. Nút Tải bản gốc riêng. Chi tiết việc giao từ văn bản đến dùng cùng bộ xem.
- Máy chủ đổi Word, Excel (.doc, .docx, .xls, .xlsx) sang PDF bằng LibreOffice lúc lấy văn bản (tệp `<mã>.xem.pdf` cùng thư mục); tệp đã tải trước đổi bù 20 tệp mỗi lần chạy.
- Bộ lọc đọc Nơi nhận trên bản PDF (Word cũ đọc được, không cần antiword) và đọc cả phông cũ TCVN3 (.VnTime), VNI. Văn bản lọc "không đọc được" mà chưa ai đụng tới thì lọc lại.
- `tools/ioffice/do_loc.py` (chỉ đọc): in số đo từng tệp đã lưu (đuôi, công cụ, độ dài chữ, có thấy "Nơi nhận" kiểu Unicode/TCVN3/VNI, phông, có ảnh) để biết vì sao không đọc được. Không in nội dung.
- Văn bản là ảnh quét (không có chữ) vẫn chưa đọc được Nơi nhận, vẫn vào Mới. Muốn đọc được phải thêm nhận dạng chữ (tesseract tiếng Việt), chưa làm.

**CSDL** (`supabase/sql/2.18.2_van_ban_den_xem.sql`, sau 2.18.1): `van_ban_den_tep.xem_path`, `xem_loi`; `van_ban_den_tep_xong` thêm `p_xem_path`; `van_ban_den_tep_can_xem`, `van_ban_den_tep_xem` (service_role); `van_ban_den_mo`, `van_ban_den_cua_viec`, `van_ban_den_nhan` trả `xem_path`. Dữ liệu: PDF đã tải dùng luôn làm bản xem; văn bản `khong_doc` chưa ai đụng tới về chờ lọc. Định nghĩa cũ ở `sao_luu_ham_2182_vbd`, trạng thái cũ ở `sao_luu_vbd_2182`; HOÀN TÁC ở cuối tệp.

**Máy chủ, theo thứ tự** (lịch qlhc-ioffice.timer đang bật từ 2.18.1: tắt trước, bật lại cuối):
1. `sudo systemctl stop qlhc-ioffice.timer`.
2. Gói cần có: `apt-get install -y --no-install-recommends libreoffice-writer libreoffice-calc poppler-utils fonts-liberation fonts-dejavu-core`. Văn bản Word phông .VnTime (TCVN3) muốn xem đúng chữ thì chép bộ phông .VnTime từ máy văn thư vào `/usr/local/share/fonts/` rồi `fc-cache -f` (không có thì vẫn lọc được, nhưng bản xem sai chữ).
3. Chạy SQL `2.18.2_van_ban_den_xem.sql`, thấy "2.18.2: chạy thử đạt, đã hoàn tác".
4. `sudo bash tools/ioffice/cai-dat` (thay cả bộ công cụ: có `do_loc.py`; tai_tep, tep_xong đổi).
5. `sudo python3 -I /srv/qlhc/ioffice/do_loc.py 40`: gửi kết quả cho luồng Văn bản đến để biết tệp nào đọc được.
6. `sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py --thu`: số thử lọc 10 văn bản đầu, gửi anh Linh xem.
7. Chạy thật `sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py` (đổi bù 20 tệp mỗi lần; chạy vài lượt tới khi hết). Mở app: bấm một tệp PDF, một tệp Word xem được trong app, trên điện thoại.
8. `sudo systemctl start qlhc-ioffice.timer`; theo dõi loi_app 10 phút.

**Quay lại**: tắt lịch, chạy HOÀN TÁC của tệp SQL, công cụ tools/ioffice về bản 2.18.1, main về commit trước đợt này.

## 2.18.1 (23/12/2026, vá)

**Đơn nghỉ: chỉ người duyệt đúng luật mới thấy nút Duyệt.** Anh Linh 23/12: "sao chỗ k nội gửi nghỉ phép mà tui duyệt là sao? Tk duyệt mà". Kiểm trên máy chủ: 4 đơn khoa Nội đều gửi đúng trưởng khoa Nguyễn Đắc Lộc, bs Lộc đã duyệt 14:44; không đơn nào gửi anh Linh. Lỗi ở 2.14.0: người có quyền Quản trị thấy nút Duyệt và duyệt được mọi đơn.
- Nút Duyệt và hàm duyệt dùng chung luật người duyệt của đơn: trưởng bộ phận của khoa/phòng trừ người nghỉ; không có ai mới đến Quản trị. Thông báo đơn mới đã theo luật này từ 2.14.0.
- Quản trị vẫn xem được đơn như trước.

**Đổi trực: một đề nghị là hai ca đổi cho nhau.** Anh Linh 23/12: "a trực 24 đổi b trực 25 thì 2 bạn này đổi cho nhau chứ nhỉ? Chứ sao a bấm đổi b rồi b đồng ý xong lại phải đổi ngược lại". Máy chủ đã đổi cả hai ca trong một đề nghị từ 2.5.0, nhưng ô "Ca nhận lại" để sẵn "Không trả ca (nhờ trực thay)", nên bấm gửi luôn là thành nhờ trực thay, phải gửi thêm một đề nghị ngược lại.
- Ô "Ca nhận lại" để trống, phải chọn: một ca của người kia (đổi chéo, B đồng ý và phòng KHTH duyệt thì hai ca đổi cùng lúc) hoặc "Không đổi lại (trực thay)". Chưa chọn thì app báo "Chọn ca nhận lại".
- Bảng công tính lại theo lịch trực sau khi đổi như trước.

**Ban Giám đốc chấm đủ công hành chính, trực không bù.** Anh Linh 23/12: "Bs Q chấm đủ công hành chính trong tháng. Ngày nào trực chấm I ( trực lãnh đạo )". Nhóm chấm công mới "Ban Giám đốc (trực không bù)": ngày làm việc sau ca trực vẫn chấm X, không B. Cột tổng hai cột riêng (anh Linh: "hai cột riêng (hành chính 23, trực 8)"): Số công là công hành chính (ngày làm việc 1 công, trực T7, CN, lễ không cộng thêm), cột 24/24 hoặc NV đếm ca trực; sếp Quốc T12: 23 công, 8 ca. Bùi Minh Quốc (bảng KHTH), Trần Bích Nữ (bảng TCKT) vào nhóm này. Bảng KHTH, TCKT tháng 12 tính lại (ô tự động). Công cụ đối chiếu theo cùng luật.

**CSDL** (`supabase/sql/2.18.1_duyet_don_nghi.sql`, `2.18.1_bgd_khong_bu.sql`): `dm_nhom_cong.khong_bu`, nhóm `lanh_dao`, hàm `khong_bu`, `tinh_bang_cong` bỏ ngày bù cho nhóm này; sửa `lich_truc_mo` (cờ `duyet_duoc`) và `duyet_don_nghi`; định nghĩa cũ ở `sao_luu_ham_2181`; HOÀN TÁC ở cuối tệp.

**Văn bản đến: tải được tệp, tên tệp gốc, chỉ lấy văn bản dính bệnh viện.** Anh Linh 23/12 sau khi 2.18.0 lên: tệp chưa tải được (hiện tep-877044, đang tải), tên tệp phải đúng tên gốc Văn phòng Công ty ban hành; "chỉ lấy nào dính đến bv thôi nhe, ko lùa hết". Dò trang tập đoàn 2 lượt (chỉ đọc): tệp đầu của mỗi văn bản nằm trong `openViewFileMozilla2('…')`, không trong href; trang tập đoàn gửi tên gốc khi tải; danh sách và trang chi tiết không có trường nơi nhận. Anh chọn cách 1: đọc mục "Nơi nhận" trong tệp.
- Công cụ lấy địa chỉ tệp ở cả onclick và href; tên tệp lấy theo tên gốc khi tải (Content-Disposition); trang trả về HTML thì báo lỗi, không lưu nhầm.
- Trích yếu bỏ phần "n tệp đính kèm …" dính ở cuối.
- Văn bản mới về chờ lọc (ẩn). Tải tệp xong, công cụ đọc chữ trong tệp (PDF bằng pdftotext, .docx, .doc bằng antiword nếu có), lấy đoạn sau "Nơi nhận": có "Bệnh viện"/"BV" hoặc gửi chung "các đơn vị (trực thuộc)" → vào Mới, báo anh; không có → thẻ Không liên quan (không báo, Đưa lại Mới được, trình được). Không đọc được chữ (bản quét, thiếu công cụ, không có mục Nơi nhận) → vẫn vào Mới cho khỏi sót. "Các đơn vị trực thuộc" tạm tính là dính, chờ anh chốt.
- Chi tiết văn bản hiện dòng Nơi nhận đọc được.

**CSDL** (`supabase/sql/2.18.1_van_ban_den_loc.sql`, chạy sau `2.18.1_duyet_don_nghi.sql`): cột `van_ban_den.noi_nhan`, `loc`; trạng thái thêm `cho_loc`, `khong_lq`; hàm `van_ban_den_loc` (service_role); `van_ban_den_tep_xong` thêm `p_file_ten`; `van_ban_den_nhan` không báo nữa (báo sau khi lọc); ds, mo, trinh, bo_qua nhận `khong_lq`. Sửa dữ liệu: cắt trích yếu, văn bản chưa ai đụng tới về chờ lọc, tệp lỗi tải lại. Định nghĩa cũ ở `sao_luu_ham_2181_vbd`, trích yếu và trạng thái cũ ở `sao_luu_vbd_2181`; HOÀN TÁC ở cuối tệp.

**Máy chủ, công cụ iOffice** (làm cùng lúc với SQL; lịch đang tắt):
1. Cài gói đọc chữ nếu thiếu: `apt-get install -y poppler-utils antiword` (thiếu thì văn bản vẫn vào Mới, không lọc được).
2. Chạy SQL `2.18.1_van_ban_den_loc.sql`, thấy "2.18.1 Phần 4: chạy thử đạt, đã hoàn tác".
3. `sudo bash tools/ioffice/cai-dat` (chép công cụ mới, có `doc_tep.py`; tai_tep, tep_xong đổi nên phải thay cả bộ).
4. `sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py --thu`: in số văn bản, công cụ đọc chữ, kết quả thử lọc 10 văn bản đầu. Gửi anh Linh xem số dính / không liên quan trước khi chạy thật.
5. Chạy thật một lượt, mở app xem thẻ Mới, Không liên quan, tệp mở được, tên tệp đúng. Đạt rồi `cai-dat --bat`.

## 2.18.0 (23/12/2026; đưa lên một lượt cùng 2.17.0)

**Văn bản đến, trình lãnh đạo.** Sếp giao anh Linh tự kiểm văn bản trên iOffice của Tập đoàn Công nghiệp Cao su Việt Nam (qlvbcs.vrg.vn, không có API). Anh Linh chốt (23/12): lấy tự động, đưa hết văn bản nội bộ mới, từ 01/12/2026; anh chọn văn bản liên quan bệnh viện để trình; trình sếp Quốc xử lý chính, sếp Nữ xem để biết; sếp ghi ý kiến, chọn khoa/phòng chủ trì, phối hợp, hạn, việc đứng tên sếp; hoặc Đã xem, lưu; không có Trả lại; app tự nhắc, không gửi mail; số đến cấp khi trình, cách xử lý theo iOffice VNPT của bệnh viện.
- Máy chủ chạy công cụ lấy văn bản 30 phút/lần (6:05–21:35): đăng nhập tài khoản đơn vị, đọc danh sách văn bản nội bộ, tải tệp đính kèm vào kho riêng. Chỉ đọc, không thao tác gì trên trang tập đoàn. Mật khẩu ở tệp kín trên máy chủ (root 600), anh Linh tự nhập.
- Mục Văn bản đến (Tài khoản › Chức năng): thẻ Mới, Bỏ qua (người trình), Chờ phê (lãnh đạo xử lý chính), Xem để biết, Sổ văn bản đến; tìm theo số ký hiệu, trích yếu, số đến; 20 văn bản một trang.
- Trình: chọn lãnh đạo xử lý chính, người xem để biết, hạn, ghi chú; app cấp số đến theo năm, báo trong app cho người nhận. Bỏ qua văn bản không liên quan; Đưa lại khi cần.
- Phê: ý kiến, khoa/phòng chủ trì, phối hợp, hạn → mỗi khoa/phòng một việc ở Giao việc, người giao là lãnh đạo phê, mô tả ghi số đến, ý kiến, chủ trì, phối hợp. Hoặc Đã xem, lưu. Người trình nhận báo kết quả.
- Mở văn bản là đã xem; xem để biết mở ra là xong.
- Chi tiết việc giao từ văn bản đến hiện văn bản và tệp đính kèm, xem được quá trình xử lý.

**CSDL** (`supabase/sql/2.18.0_trinh_van_ban.sql`): bảng van_ban_den, van_ban_den_tep, van_ban_den_xu_ly, van_ban_den_khoa, van_ban_den_lay_log; kho tệp van-ban-den (riêng tư, chỉ người được xem văn bản mở được); quyền trinh_van_ban (anh Linh), phe_van_ban (sếp Quốc), xem_van_ban_den (sếp Nữ); hàm van_ban_den_ds, _mo, _trinh, _bo_qua, _phe, _cua_viec; hàm cho máy chủ van_ban_den_nhan, _tep_xong, _ghi_log (chỉ service_role); viec_mo thêm khóa vbd. Bảng có cột nguồn (nội bộ, văn bản đến của tập đoàn, nhập tay) để sau mở rộng thành sổ văn bản đến/đi đầy đủ. Chạy thử trên người thật tự lùi; HOÀN TÁC ở cuối tệp.

**Đã đưa lên:** SQL 14:34 (5 tệp, sao lưu /srv/qlhc/chuyen/2180/ lúc 14:33), app 14:37. 2.18.0b bật RLS bảng sao_luu_ham_2180 (kiem_thu A1).

Chạy thử trên máy chủ 14:27 (cùng 2.17.0) dừng ở Phần 8: phần chạy thử chọn 2 khoa/phòng đầu theo tên, trúng HỘ LÝ THUÊ NGOÀI mới tạo, `giao_viec` chặn đúng. Sửa: Phần 8 chọn khoa từ `ds_khoa()` (bỏ đơn vị thuê ngoài). CSDL không đổi.

**Máy chủ, theo thứ tự** (đưa lên cùng 2.17.0, anh Linh chốt 23/12 "Ghép rồi đưa 1 lượt"):
1. Sao lưu CSDL vào /srv/qlhc/chuyen/2180/.
2. Chạy SQL: `psql -1 -v ON_ERROR_STOP=1 -f supabase/sql/2.18.0_trinh_van_ban.sql` (sau 2.17.0). Thấy "Phần 8: chạy thử đạt, đã hoàn tác" là được. Nếu tệp dừng ở chốt viec_mo (md5 khác 96afd308…) thì viec_mo trên máy chủ đã khác bản 2.9.0: dừng, so lại trước khi sửa.
3. Cài công cụ, chưa bật lịch: `sudo bash tools/ioffice/cai-dat` (cần /srv/qlhc/ioffice/bi-mat.env, anh Linh đã tạo 23/12). Tệp tự tìm SERVICE_ROLE_KEY trong /srv/qlhc và thử gọi app; báo lỗi thì dừng.
4. Xem cấu trúc (không ghi gì): `sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py --mau`. Dòng đầu in tên các mục của trang (để dò mục Văn bản đến của tập đoàn, gửi lại luồng Văn bản đến). Cần thấy dòng đổi "được" và "tệp có mã" > 0 (nếu 0 mà ô tệp có chữ thì công cụ sẽ mở chi tiết từng văn bản một lần để lấy tệp, vẫn chạy được).
5. Thử đếm (không ghi): `sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py --thu`. Số văn bản từ 01/12/2026 phải > 0.
6. Chạy thật một lượt: `sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py`. Mở app (anh Linh) › Chức năng › Văn bản đến, thẻ Mới có văn bản, mở một văn bản xem được tệp.
7. Đạt thì mới bật lịch 30 phút: `sudo bash tools/ioffice/cai-dat --bat`. Kiểm `systemctl list-timers qlhc-ioffice.timer` và nhật ký `journalctl -u qlhc-ioffice -n 20`.
8. Theo dõi loi_app 10 phút như mọi đợt.

**Còn mở**: mục "Văn bản đến" của trang tập đoàn (chỉ kiểm, báo anh Linh) chưa làm, cần dò trang đó trước.

**Quay lại**: tắt lịch (`systemctl disable --now qlhc-ioffice.timer`), chạy khối HOÀN TÁC của tệp SQL, đưa main về commit trước đợt này (084fe0b, bản 2.16.1).

## 2.17.0 (23/12/2026; đưa lên một lượt trong 2.18.0)

**Tách đội hộ lý thuê ngoài khỏi phòng TCHC.** Anh Linh 23/12: "tui ko quản nhân viên hộ lý, tui thuê ngoài cái team đó"; chốt 5 điểm.
- Đơn vị mới HỘ LÝ THUÊ NGOÀI. Chuyển 5 người của đội (công ty Nano, có từ 2.4.0, không tài khoản) sang: Bùi Thị Diễm Hương, Huỳnh Thị Thu Sương, Lâm Phước Hậu, Nguyễn Ngọc Thảo Trang, Nguyễn Thị Ngọc Lan.
- Không chấm công trên app: đơn vị không có trong danh sách Chấm công; các dòng của đội trên bảng công phòng TCHC đang chấm bỏ đi (đã lưu lại).
- Lịch trực giữ nguyên: đội vẫn có tên ở Giặt đồ (Hấp sấy).
- Không có trong giao việc và phát tin: không có trong danh sách người nhận việc, danh sách khoa/phòng của giao việc, thông báo, lịch công tác; máy chủ chặn giao việc cho đơn vị thuê ngoài. Màn Người dùng & phân quyền vẫn thấy đơn vị để chuyển người.
- Đơn nghỉ, đổi trực: đơn vị không có trưởng bộ phận nên app không lập, không duyệt cho đội; bên thầu tự lo.

**Chấm điểm ABC theo khoa/phòng.** Anh Linh 23/12: "ABC chỉ chấm đc cho phòng mình, in file excel trình ký sếp"; "trưởng khoa phòng xác nhận là khóa luôn, cần mở ra chỉ trưởng khoa phòng mở ra đc".
- Quyền mới Chấm điểm ABC (theo khoa/phòng). Cấp chị Lê Thanh Thảo (phòng TCHC), chị Đinh Thị Thu Hiền (phòng TCKT). Trưởng khoa/phòng vẫn chấm như trước.
- Điểm ABC chỉ người chấm công, chấm ABC, xác nhận của chính khoa/phòng đó thấy. Quyền Chấm công toàn viện chỉ xem, xuất bảng công để đối chiếu: không thấy thẻ Xét ABC của khoa khác, máy chủ không gửi điểm.
- Xuất Excel thêm trang "Xét ABC" (chấp hành, chuyên môn, chuyên cần, tổng, hạng, ghi chú; chỗ ký Trưởng khoa, Lập bảng) để trình ký. Xuất toàn viện không có trang ABC của khoa khác.
- Mở lại bảng đã xác nhận: chỉ trưởng khoa/phòng (trước đây phòng TCKT cũng mở được).
- Chưa chấm thì để sẵn điểm tối đa: thực hiện nhiệm vụ 20, hoàn thành nhiệm vụ 50; người chấm sửa tay để trừ khi vi phạm (anh Linh 23/12).

**Bảng chấm điểm ABC theo mẫu của bệnh viện** ("Bảng chấm điểm thi đua và xếp hạng A, B, C, K", QĐ 440). Anh Linh 23/12: "công 1 tháng bao nhiêu thì nó hiện bấy nhiêu điểm"; "riêng tài xế ô điều 6 luôn 30đ"; "theo 440, 23 công là 23 điểm đúng nhé; mẫu abc trong folder".
- Điều 6 (chuyên cần) = số công trên bảng công của tháng, tối đa 30; tài xế luôn 30. Thôi trừ chuyên cần theo ký hiệu. Tổng tối đa 100.
- Điều 4 để sẵn 20, sửa tay; Điều 5 chọn 1 trong 5 mức 50, 40, 30, 20, 0 (hoàn thành 100%, 95–99%, 90–94%, 85–89%, dưới 85%).
- Hạng A, B, C, KK theo ngưỡng của QĐ 440 (6–7 ngày/tuần: A từ 93, B 89, C 85, KK 81; 5 ngày/tuần: A từ 89, B 85, C 80, KK 75); dưới KK hoặc vắng chế độ từ ngưỡng: Không xét.
- Trang Excel theo đúng mẫu: I/ người làm 6–7 ngày, II/ người làm 5 ngày; cột TT, họ và tên, mã số nhân viên, Điều 4, Điều 6, Điều 5 (5 cột mức), điểm trừ Điều 12, 13 (để trống, người lập ghi tay), tổng, xếp hạng (5 cột), cá nhân ký tên; dòng Tổng đếm từng hạng; chỗ ký Giám đốc, khoa/phòng, người lập bảng.

**Ký hiệu 1/2** (nửa công, mọi loại ngày). Anh Linh 23/12: "thêm 1/2 nửa nhé"; "ko cân X1 nhé; 1/2 là đủ". Viện phí ngoài giờ người chấm tự nhập ký hiệu.

**Ban Giám đốc chấm công ở phòng khác.** Anh Linh 23/12: "sếp Nữ ở phòng TCKT chấm, sếp Quốc ở KHTH chấm đó nhé". Bà Trần Bích Nữ ở bảng công phòng TCKT, ông Bùi Minh Quốc ở bảng công phòng KHTH; ca Trực lãnh đạo trên lịch tự lên công (I, phiên 24, bù ngày làm việc kế tiếp) ở bảng KHTH.

**Cấp quyền ngay trong ngày (không chờ bản này):** chị Thảo chấm công phòng TCHC (11:08), chị Thu Hiền chấm công phòng TCKT (11:30), cả hai quyền Ngày lễ (11:19). Thử chấm bằng chính tài khoản hai chị: nhập ô, làm thêm giờ đạt, phần thử đã hoàn tác.

**Đối chiếu bảng công với lịch trực**: `tools/doi_chieu_cong_lich.sql` (chỉ đọc, tự ROLLBACK). Dựng lại công mong đợi từ lịch trực, đơn nghỉ đã duyệt, ngày bù (không dùng hàm tính công của app; ca trực ngoại viện ngày làm việc ghi XNV), so từng ô với bảng công từng khoa/phòng; liệt kê ô lệch, ô sửa tay khác lịch, ô ghi trực mà lịch không có ca, ca của người không có bảng công.

**CSDL** (chạy lần lượt `supabase/sql/2.17.0_ho_ly_thue_ngoai.sql`, `2.17.0_quyen_abc.sql`, `2.17.0_abc_mau.sql`, `2.17.0_khoa_cham_cong.sql`; hoàn tác theo thứ tự ngược lại)
- Cột `khoa_phong.thue_ngoai` (thuộc tính đơn vị, không thêm cột vào `nguoi_dung`). `ds_khoa()` bỏ đơn vị thuê ngoài; `nguoi_dung_ds()` đọc thẳng `khoa_phong`; `viec_form`, `giao_viec`, `nguoi_nhan_thong_bao`, `bang_cong_ds`, `bang_cong_mo` lọc hoặc chặn đơn vị thuê ngoài.
- Quyền `cham_abc`; `quyen_bang_cong` thêm `abc`, `xem_abc`; `kiem_sua_bang_cong` thêm vai `abc`; `bang_cong_ghi_abc` theo vai `abc`; `bang_cong_mo` chỉ gửi điểm ABC khi `xem_abc`; `bang_cong_mo_lai` chỉ trưởng khoa/phòng.
- Sửa hàm bằng cách lấy định nghĩa đang chạy rồi thay đúng đoạn, Phần 0 đếm từng đoạn phải đúng 1 chỗ, sai thì dừng. Định nghĩa cũ ở `sao_luu_ham_2170`, `sao_luu_ham_2170b`; khoa cũ của 5 người ở `sao_luu_ho_ly_2170`; dòng bảng công bỏ đi ở `sao_luu_cong_2170`.
- Ký hiệu `1/2`; `bang_cong_mo` gửi `ma_nv`; `bang_cong_ghi_abc` chỉ nhận 5 mức chuyên môn.
- Cột `cham_cong_nguoi.khoa_cham_cong_id` và hàm `khoa_cham_cong(người)`: `tinh_bang_cong`, `bang_cong_mo`, `bang_cong_ghi`, `bang_cong_ghi_lam_them`, `bang_cong_ghi_abc`, `bang_cong_ds` theo khoa chấm công. Định nghĩa cũ ở `sao_luu_ham_2170c`, `sao_luu_ham_2170d`.
- Chạy thử trên CSDL thử dựng theo 2.16.1: bốn tệp đạt; HOÀN TÁC đưa định nghĩa hàm, khoa của 5 người, danh mục quyền về đúng như trước (so md5).

**Kiểm thử**: `tests/v2170.test.js` (25 mục).

**Quay lại**: HOÀN TÁC ở cuối `2.17.0_quyen_abc.sql` rồi `2.17.0_ho_ly_thue_ngoai.sql`; đưa main về 084fe0b (2.16.1).

## 2.16.1 (23/12/2026, sửa gấp)

**Sửa lỗi**
- Tải hồ sơ chi lên Drive báo "Lỗi DNS: http://api-gw:8000/…". Từ khi app chuyển sang máy chủ riêng (17/12), liên kết ký tệp do Edge Function tạo mang địa chỉ trong mạng docker, Apps Script và trình duyệt không mở được. Nay mọi liên kết ký trả ra ngoài dùng địa chỉ công khai của máy chủ (biến SUPABASE_PUBLIC_URL của functions).
- Cùng lỗi ở các chỗ tải file Word do máy chủ dựng: Soạn văn bản (tải bản soạn, bản nháp, phụ lục, văn bản đã lưu), Đối chiếu bản nháp, xuất Word của trợ lý AI. Sửa cùng đợt.

**Thay đổi**
- Thêm `supabase/functions/_shared/lien_ket.ts` (hàm `kyTep`): chỗ duy nhất tạo liên kết ký tệp. kh-ghi, soan-mau, doi-chieu, ai-file đều gọi qua đây, không tự gọi createSignedUrl (tests/v2161.test.js chặn).
- CI chạy Node 22 (Node 20 hết hỗ trợ; bài kiểm thử đọc thẳng tệp .ts của Edge Function).

**CSDL**: không đổi.

**Máy chủ**: chép `_shared/` và 4 hàm kh-ghi, soan-mau, doi-chieu, ai-file vào `/srv/qlhc/volumes/functions/`, khởi động lại dịch vụ functions. Sao lưu bản cũ trước khi chép.

**Quay lại**: chép lại 4 hàm cũ từ bản sao lưu, khởi động lại functions; đưa main về commit trước đợt này (0dbc5fa, bản 2.16.0).

## 2.16.0 (23/12/2026, SQL lên lúc 08:39, app 08:45, 2.16.0b 08:53; gộp đợt với 2.15.1)

**Phân hệ Chấm công cho các khoa phòng.** Căn cứ QĐ 62/QĐ-BVĐK 14/07/2026, thông báo ký hiệu chấm công từ 01/10/2026, QĐ 440/QĐ-CSDT (ABC, dùng tạm tới khi có QĐ 813). Anh Linh chốt 10 điểm (22/12) và trả lời 8 câu (23/12).
- Thêm mục Chấm công (Tài khoản › Chức năng): bảng tháng theo khoa/phòng, ngày 1–31 có thứ, ô T7, CN, lễ tô nền; cột Số công, Số giờ (người chấm theo giờ), 24/24, 12/24, NV, P; hàng Cộng.
- Công tự nhảy theo lịch trực và đơn nghỉ đã duyệt: ngày làm việc X; ca trực T (lãnh đạo I, tài xế TC/TP); ngày làm việc sau ca trực có bù ghi B; trực ngoại viện (siêu âm bác sĩ, KT Ngoại bó bột, IT, trực phụ tài xế) ghi XNV hoặc kèm dấu T; đơn nghỉ ghi P, Ô, R, KL.
- Điều dưỡng trưởng khoa (trưởng, phụ trách phòng ở các phòng; người được cấp quyền Chấm công) sửa từng ô, chép một ô cho nhiều ngày; ô sửa tay giữ nguyên khi lịch đổi, bấm Theo lịch trực để lấy lại.
- Số công theo QĐ 62, để ở danh mục: ca trực ngày thường 1, T7 2, CN 1, lễ 3; tài xế trực chính CN 2; trực phụ tài xế ngày thường 1 công khi lăn bánh; ngày bù hưởng công, riêng nhóm trực 12/24 (ĐD Cấp cứu, hộ sinh Sản) và tài xế bù không công. Kiểm bằng bảng mẫu tháng 10: khoa Nội anh Lộc 25 công 8 phiên, khoa Ngoại chị Diệu Anh 25 công 10 phiên, khớp.
- Bác sĩ hợp đồng: phòng TCKT đánh dấu Chấm theo giờ; ô ghi số giờ; thành tiền = số giờ × 60.000 (tham số).
- Làm thêm giờ: số công = giờ × 150% (ngày thường), 200% (cuối tuần), 300% (lễ, tết) ÷ 8, cắt 1 số lẻ như bảng mẫu.
- Xét ABC tháng: trưởng khoa chấm chấp hành (20), chuyên môn (50); app tính chuyên cần (30, trừ ngày nghỉ ốm, thai sản, không lương), xếp hạng theo ngưỡng 5 ngày hoặc 6–7 ngày/tuần; vắng từ 14 ngày không xếp loại.
- Trưởng khoa/phòng xác nhận bảng tháng: bảng khóa, phòng TCKT nhận thông báo; trưởng khoa hoặc TCKT mở lại được.
- Phòng TCKT xem mọi khoa, xuất Excel một khoa hoặc toàn viện (mỗi khoa một trang chấm công, một trang làm thêm giờ) theo mẫu chung khoa Nội; sửa nhóm chấm công, chấm theo giờ, số công, ngưỡng hạng, tham số. Phòng TCHC nhập ngày lễ. Anh Linh, chị Thảo chỉ thấy phòng mình.

**CSDL**: `supabase/sql/2.16.0_cham_cong.sql` (sao lưu trước khi chạy: /srv/qlhc/chuyen/2160/), `supabase/sql/2.16.0b_index_dm_ca_cong.sql` (index khóa ngoại dm_ca_cong.ky_hieu_ma; kiem_thu A7 báo thiếu sau khi chạy 2.16.0). 13 bảng mới (danh mục `dm_ky_hieu_cong`, `dm_nhom_cong`, `dm_nhom_cong_ky_hieu`, `dm_ca_cong`, `dm_loai_nghi_ky_hieu`, `dm_ngay_le`, `dm_hang_abc`, `dm_tham_so_cong`; dữ liệu `cham_cong_nguoi`, `bang_cong`, `bang_cong_o`, `bang_cong_lam_them`, `bang_cong_abc`), không thêm cột vào `nguoi_dung`. 4 quyền: Chấm công, Xác nhận bảng công (theo khoa), Chấm công toàn viện (cấp trưởng/phụ trách phòng TCKT), Ngày lễ (cấp trưởng/phụ trách phòng TCHC). Bảng khóa đọc ghi trực tiếp, chỉ qua hàm có kiểm quyền.
**Kiểm thử**: `tests/v2160.test.js` (số công theo bảng mẫu, làm thêm, ABC, lớp dữ liệu 1 lượt hỏi, tệp Excel đọc lại được, kiểm tĩnh SQL); Phần 5 tệp SQL chạy thử trên khoa thật tháng 2099 (bù sau CN, sau lễ, không bù sau thứ Sáu, ô sửa tay giữ, xác nhận khóa, người khoa khác không mở được) rồi tự lùi.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL (xóa dữ liệu chấm công đã nhập), rồi đưa main về bản 2.15.1.

## 2.15.1 (23/12/2026, SQL lên lúc 08:39 cùng 2.16.0)

**Thông báo đơn nghỉ và đổi trực không đánh dấu Khẩn.** Anh Linh 22/12: "ghi chữ khẩn dô chi dạ? mọi thứ khi đổi ok rồi, ko cần ghi khẩn đâu"; "chỗ duyệt nghỉ phép, đâu cần ghi khẩn đâu"; sau đó bỏ luôn ở đổi trực giữa hai người.
- 6 thông báo của đơn nghỉ (chờ duyệt, chờ KHTH xác nhận, không được duyệt, KHTH không đồng ý, lịch trực đã điều chỉnh) gửi thường, không Khẩn. Luồng duyệt, xác nhận giữ nguyên.
- 4 thông báo đổi trực (đề nghị đổi trực, chờ KHTH duyệt, KHTH không đồng ý, đổi trực đã được duyệt) gửi thường, không Khẩn.
- Thông báo đơn nghỉ, đổi trực đã gửi trước đó cũng bỏ đánh dấu Khẩn.
- App không đổi màn hình, chỉ đổi số phiên bản.

**Kiểm thử**: `tests/v2151.test.js` (kiểm tĩnh SQL). Tệp SQL chạy trên CSDL thử dựng theo 2.15.0: Phần 3 đạt (6 hàm không còn thông báo Khẩn, số lời gọi giữ nguyên, thông báo đơn nghỉ, đổi trực cũ bỏ Khẩn, thông báo khác giữ nguyên); chạy lại luồng lập đơn, trưởng bộ phận duyệt, KHTH xác nhận và luồng đổi trực (đề nghị, người kia đồng ý, KHTH duyệt) trên ca giả 2099: không thông báo nào Khẩn, lịch ra đúng; khối hoàn tác trả lại đúng như cũ.
**CSDL**: `supabase/sql/2.15.1_bo_khan_thong_bao.sql`. Định nghĩa cũ ở `sao_luu_ham_2151`, id thông báo đã sửa ở `sao_luu_tb_khan_2151`.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về 4b9be75 (2.15.0).

## 2.15.0 (22/12/2026, lên lúc 09:35)

**Lịch trực ghi chú người trực nghỉ phép.** Anh Linh 22/12: "lịch trực thêm ghi chú bs hoặc điều dưỡng hoặc tài xế nghỉ phép, thêm trên chỗ hấp sấy và viện phí"; "1. đúng; 2. chỉ hiện ai có trực thôi, bs mai ko trực khỏi lên; đơn nghỉ phép cứ ghi nghỉ phép; ghi chú chỉ có thì lên, ko có bỏ qua khỏi ghi".
- Chỉ đơn đã duyệt xong (đơn có ca: sau khi KHTH xác nhận). Đơn đang chờ, bị từ chối, đã hủy không ghi.
- Chỉ người có trực: không đánh dấu "không trực" và đã từng có ca ở vị trí nhóm trực hoặc đang trong nhóm tua.
- Mỗi ngày một dòng "BS An, ĐD Lụa, TX Thực nghỉ phép" (BS, YS, ĐD, HS, KTV, TX, CNTT theo nghề; chưa có nghề thì đoán bác sĩ theo chức vụ như cũ). Ngày không ai nghỉ thì không có dòng.
- Màn Sửa lịch: dòng Ghi chú đặt trên Hấp sấy, Viện phí. Màn Xem: cuối thẻ ngày. Bản in: phần "* GHI CHÚ:" trên phần "* CBVC LÀM NGÀY:", chỉ những ngày có người nghỉ, không có ai thì không in phần này.
- Máy chủ chưa có hàm hoặc lỗi mạng thì lịch vẫn mở, chỉ không có ghi chú.

**Màn Soạn văn bản: nạp căn cứ, ô tìm.** Anh Linh 22/12: "nạp trước đi, chỗ căn cứ cho tìm kiếm nhé, tương tự chỗ 1. cho luôn tìm kiếm đi, chứ loại văn bản nhiều lắm lựa nó lâu".
- Nạp file "Can cu phap ly BV - da dien" của anh: 170 căn cứ, 43 nội dung V/v (thêm cột Nguồn), 16 dòng đối chiếu nhóm → căn cứ gợi ý. Giữ nguyên giá trị như file (TT 21/2023/TT-BYT vẫn "Cần kiểm tra"; giá dịch vụ của bệnh viện theo QĐ 10/QĐ-BVĐK). Cả 170 dòng "Chưa xác minh" nên đều có nhắc "chưa tra lại".
- Nạp theo số hiệu (khóa): có rồi thì sửa theo file, chưa có thì thêm, không còn trong file thì ẩn (không xóa) để bản nháp cũ vẫn trỏ đúng. `nap_can_cu` của app đổi theo cách này.
- Mục 1: ô tìm loại văn bản, gõ là lọc ngay. Mục 3: ô tìm căn cứ luôn có, gõ số hiệu hoặc chữ trong trích yếu (nhiều chữ, không dấu, không cần đúng thứ tự: "nd 96") là ra; nút "Xem toàn bộ danh mục" để duyệt cả danh mục. Văn bản hết hiệu lực không hiện để chọn, không vào căn cứ gợi ý.
- Bỏ dòng hướng dẫn trên màn (dòng giới thiệu đầu màn, dòng "Chỗ nào bỏ trống…").

**Kiểm thử**: `tests/v2150.test.js` (25 mục: chức danh, thứ tự, không lặp tên, chưa có nghề, ngày trống, máy chủ lỗi, vị trí trên Hấp sấy, bản in, lớp dữ liệu, SQL). `v2140`, `v2141` kiểm số phiên bản "từ 2.14" để không hỏng khi lên bản sau. Ảnh màn Xem, Sửa và bản in thêm vào `tools/kham_man_nho.js` (máy chủ giả có kỳ 01–07/01/2099, Thực nghỉ 03–04). Tệp SQL chạy trên CSDL thử dựng theo 2.14.1: Phần 2 chạy thử (đơn đã duyệt hiện, đơn chờ KHTH không hiện, người chưa từng trực không hiện, đơn hủy không hiện, chưa đăng nhập không đọc được).
Thêm 12 mục: tìm căn cứ nhiều chữ, theo loại, hết hiệu lực, gợi ý, tìm loại văn bản, kiểm tĩnh SQL nạp. `soan_vb_man` (trình duyệt): ô tìm loại, ô tìm căn cứ có sẵn, "nd 30", xoá ô tìm; máy chủ giả thêm khung Quyết định. Tệp `2.15.0_can_cu_soan_vb.sql` chạy trên CSDL thử dựng bảng theo 2.7.0 có sẵn 2 căn cứ: căn cứ trùng số hiệu giữ id, căn cứ không còn trong file bị ẩn, đủ 170/43/16; khối hoàn tác trả lại đúng dữ liệu và hàm cũ.
**CSDL**: `supabase/sql/2.15.0_nghi_phep_tren_lich.sql` (hàm `nghi_phep_tren_lich(từ, đến)`, chỉ trả ngày và người) và `supabase/sql/2.15.0_can_cu_soan_vb.sql` (cột `dm_nhiem_vu.nguon`, hàm `_nap_can_cu`, `_nap_nhiem_vu`, sửa `nap_can_cu`, nạp dữ liệu; sao lưu `sao_luu_*_2150`). Chạy tệp nghỉ phép trước, căn cứ sau.
**Quay lại**: chạy khối HOÀN TÁC cuối `2.15.0_can_cu_soan_vb.sql`, rồi khối HOÀN TÁC cuối `2.15.0_nghi_phep_tren_lich.sql`, rồi đưa main về 45e8321 (2.14.1).

## 2.14.1 (22/12/2026, lên lúc 08:02)

**Đơn nghỉ có ca trực: hiện đủ ngày, gợi ý tài xế chạy đôi.** Anh Linh 22/12: "lịch nên hiện lên ngày 25 để đổi lịch tài xế nhé … mặc dù ngày đó Thực ko trực nhưng 2 tx vẫn thay đổi, bồ xem lại logic của 2 ông tx trực giả chày đôi thay ông Thực"; "sau ngày nghỉ thì lịch theo như lịch trực nhé, bồ lam gợi ý ok đó và phải hiện đủ ngày".
- Màn Nghỉ phép hiện đủ mọi ngày của đơn (từ hôm nay, trong kỳ lịch đã tạo) cho vị trí người nghỉ có ca, kể cả ngày người nghỉ không trực. Ngày không sửa thì lịch giữ nguyên. Sau ngày cuối của đơn không đổi gì.
- Vị trí 2 người (tài xế): app điền sẵn 2 người còn lại chạy đôi. Ngày đầu người nghỉ có ca, người còn lại giữ ô của mình, người kia vào ô người nghỉ; các ngày sau đổi chính phụ xen kẽ. Thực nghỉ 23–25/12 ra 23 Lộc/Nam, 24 Nam/Lộc, 25 Lộc/Nam. Người lập sửa được trước khi gửi. Còn hơn 2 người trong các ngày đó thì không điền sẵn.
- Máy chủ đòi gửi đủ mọi ngày đó (thiếu ngày thì báo "Chưa xếp lại ca … ngày …").

**Kiểm thử**: `tests/v2141.test.js` (15 mục: đủ ngày, ngày ngoài kỳ, đơn toàn ngày đã qua, gợi ý chạy đôi đúng lịch Thực, bắt đầu từ ngày khác, hơn 2 người, vị trí 1 người, kiểm tĩnh SQL và giao diện); sửa 4 mục `v2140` theo cách hiện đủ ngày. Sửa `ds_viec`: số việc mong có ở bảng năm tính theo năm hiện tại (cuối tháng 12, việc giả hạn 10 ngày nữa rơi sang năm sau làm bài thử hỏng, app không lỗi). Tệp SQL đã chạy trên CSDL thử dựng theo 2.14.0 (md5 khớp): Phần 3 chạy thử ca giả 2099 giống lịch tài xế (thiếu ngày cuối thì chặn, đủ ngày thì KHTH xác nhận ra đúng lịch, ngày sau đơn giữ nguyên); khối hoàn tác trả đúng md5 cũ.
**CSDL**: `supabase/sql/2.14.1_don_nghi_du_ngay.sql`, chỉ thay đoạn chọn ô phải xếp lại trong `tao_don_nghi`. Định nghĩa cũ ở `sao_luu_ham_2141`.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về fb9eb65 (2.14.0).

## 2.14.0 (21/12/2026)

**Đơn nghỉ cho mọi nhân viên.** Anh Linh 21/12: "khoa, phòng nào của khoa phòng đó thấy nhân sự … mà ông cho chọn tài xế sao nó show hết viện vậy? Nếu chọn tài xế thì chỉ có tx thôi, còn chọn đ d thì show chức danh đ d"; "ko cần thiết phải có ca, ko có ca nghỉ vẫn ghi nhận chấm công nhé, vì sắp tới tui đưa bản công dô"; "Tạm màn trực đi … h chỉ build cái sườn trước. Tui và Thảo chỉ thấy phòng mình thôi, ko chơi cả viện nhé".
- Nút Nghỉ phép ở màn Trực mở form mới: Người nghỉ (chỉ người cùng khoa/phòng với người lập), Loại nghỉ, Từ ngày, Đến ngày, Lý do (không bắt buộc). Không chọn vị trí trực trước nữa.
- Người nghỉ có ca trực trong các ngày nghỉ (từ hôm nay trở đi, mọi vị trí) thì app hiện các ca đó, ô của người nghỉ để trống. Ô chọn người thay chỉ có người cùng khoa/phòng, đúng nghề của vị trí (Tài xế chỉ hiện tài xế). Không có ca thì gửi luôn.
- Luồng: lập → trưởng bộ phận duyệt; có ca thì phòng KHTH xác nhận rồi lịch đổi; không có ca thì duyệt là xong. Người lập là trưởng bộ phận thì bỏ bước duyệt. Không ai tự duyệt đơn của chính mình.
- Ghi bù được đơn nghỉ trong 31 ngày đã qua (ngày đã qua không đổi lịch trực). Mỗi đơn tối đa 366 ngày.
- Danh mục loại nghỉ riêng, để sẵn 4 loại tạm (phép năm, ốm, việc riêng, không lương) chờ bảng công.
- Quyền "Điều chỉnh ca trực" đổi tên thành "Lập đơn nghỉ" (giữ mã, giữ người đã có quyền, gồm chị Thảo).
- Thẻ "Đơn nghỉ" ở màn Trực ghi người, loại nghỉ, ngày, ca sau điều chỉnh, người lập, trạng thái; nút theo bước như 2.13.0.

**Kiểm thử**: `tests/v2140.test.js` (người được chọn theo khoa và nghề, ca phải xếp lại, kiểm form, nút theo bước, tham số gửi máy chủ, máy chủ cũ, kiểm tĩnh SQL và giao diện); `v2130` bỏ phần nghỉ phép cũ. `kiem_thu()` viết lại A40, A41 cho đơn nghỉ, thêm A42 (mã nghề của vị trí có trong danh mục, còn loại nghỉ dùng được). Tệp SQL đã chạy trên CSDL thử: đề nghị 2.13.0 của Thực 23–25/12 đang chờ được chuyển sang đơn nghỉ rồi đi tiếp trọn luồng mới (anh Linh duyệt → KHTH xác nhận → lịch 23–25/12 đúng ý anh), RLS (khoa khác không thấy), chặn lập cho khoa khác. Phần 9 của tệp tự chạy trọn luồng (có ca, không có ca, trưởng bộ phận tự lập, trùng đơn, khoa khác) trên ca giả năm 2099 rồi hoàn tác.
**CSDL**: `supabase/sql/2.14.0_don_nghi.sql`. Bảng `don_nghi`, `don_nghi_ca`, `dm_loai_nghi`; cột `vi_tri_truc.nghe_nghiep`; hàm `tao_don_nghi`, `duyet_don_nghi`, `khth_xac_nhan_don_nghi`, `huy_don_nghi`, `xem_don_nghi`, `mo_ta_don_nghi`, `ds_duyet_don_nghi`; thay `lich_truc_mo`, `kiem_thu`. Xoá 6 hàm nghỉ phép 2.13.0; bảng `nghi_phep_truc` đổi tên `sao_luu_nghi_phep_truc_2140` sau khi chuyển dữ liệu. Định nghĩa cũ ở `sao_luu_ham_2140`.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL (đơn lập ở 2.14.0 mất; đề nghị chuyển từ 2.13.0 về lại bảng cũ), rồi đưa main về f161b6b (2.13.0).
**Triển khai 21/12**: SQL 19:10:37 (sao lưu `/srv/qlhc/chuyen/2140/`, chưa có đề nghị nào cần chuyển, kiem_thu 53/54, chỉ E2); app lên main fb9eb65, trang có 2.14.0 lúc 19:32:38; canh 15 phút không có lỗi app. 6 người đã trực chưa có nghề, chuyển chị Thảo nhập.

## 2.13.0 (21/12/2026)

**Nghỉ phép, điều chỉnh ca trực.** Anh Linh 21/12: "tài xế Thực nghỉ phép 3 ngày thứ 4-5-6 thì lịch trực thay đổi … Bồ nghĩ cách cho tui và thảo cập nhật được trên app"; "tạo 1 nút nghỉ phép"; "trưởng khoa, điều dưỡng trưởng khoa và trưởng phòng và 1 số người có quyền ví dụ như Thảo sẽ xếp lịch nhé, sau khi xếp xong trưởng bộ phận duyệt rồi mới tới ông khth xác nhận đổi lịch trực".
- Màn Trực có nút Nghỉ phép (hiện cho người có quyền Điều chỉnh ca trực, và quản trị). Chọn vị trí, người nghỉ, từ ngày, đến ngày, lý do; app hiện ca của vị trí đó trong các ngày nghỉ, ô của người nghỉ để trống để chọn người thay, các ô khác sửa được (đổi trực chính, trực phụ).
- Luồng: lập → trưởng bộ phận của khoa/phòng phụ trách vị trí duyệt → phòng KHTH xác nhận thì lịch đổi ngay, đúng các ô đã lập. Người lập là trưởng bộ phận thì bỏ bước duyệt. Người lập, người duyệt không tự xác nhận thay KHTH. Lịch đã bị sửa sau khi lập thì KHTH không xác nhận được, người lập hủy và lập lại.
- Báo từng bước: lập → trưởng bộ phận; duyệt → phòng KHTH và người lập; KHTH xác nhận → người có ca thay đổi, người lập, người duyệt (nội dung ghi từng ngày, từng ô); không đồng ý → người lập, kèm lý do.
- Quyền mới "Điều chỉnh ca trực" theo khoa: có sẵn cho trưởng khoa, phụ trách khoa, trưởng phòng, phụ trách phòng, điều dưỡng trưởng khoa; cấp riêng ở màn Người dùng. Tệp SQL cấp cho chị Lê Thanh Thảo (phòng TCHC). Trưởng bộ phận lấy theo chức danh (cột mới `dm_chuc_danh.la_truong_bo_phan`), không gắn tên người.

**Trực chính, Trực phụ.** Anh Linh: "về lịch trực, tách cho tui trực chính và trực phụ". Vị trí Tài xế đặt tên ô 1 là Trực chính, ô 2 là Trực phụ; hiện ở màn Soạn lịch, Xem lịch, Ca trực sắp tới, Đổi trực, Nghỉ phép, tiêu đề cột bản in. Vị trí khác giữ như cũ.

**Người nhận thông báo.** Anh Linh: "gửi khoa phòng thì chỉ có trưởng khoa và điều dưỡng trưởng khoa thôi … toàn viện cũng chỉ có trưởng khoa phòng. tách cho tui 1 nút là check box full nhân viên"; "không tick thì chỉ có trưởng và điều dưỡng trưởng khoa/phòng". Trước bản này tin phát tới mọi người có tài khoản của khoa đã chọn hoặc toàn viện.
- Form phát tin có ô "Toàn bộ nhân viên". Không tick: chỉ lãnh đạo khoa/phòng (chức danh nhận thông báo theo khoa, cùng nhóm với Lịch công tác) của khoa đã chọn, hoặc của mọi khoa khi chọn Toàn viện. Tick: mọi người có tài khoản trong phạm vi đó.
- Áp cho cả tin phải qua trưởng bộ phận duyệt (lưu lựa chọn trên tin, duyệt xong mới chọn người nhận).

**Kiểm thử**: `tests/v2130.test.js` (39 mục: tên ô, bảng nghỉ phép, kiểm form với đúng lịch Thực nghỉ 23–25/12, nút theo bước, tham số gửi máy chủ, máy chủ cũ, ô Toàn bộ nhân viên, kiểm tĩnh SQL và giao diện); sửa mục phiên bản của `v2120`. `kiem_thu()` thêm A39 (người nhận thông báo theo ô tick), A40 (bảng nghỉ phép chỉ ghi qua hàm), A41 (lần điều chỉnh đã xác nhận khớp lịch). Tệp SQL đã chạy trên CSDL thử dựng theo hàm đang chạy (md5 khớp): trọn luồng Thực nghỉ 23–25/12 (Thảo lập → anh Linh duyệt → KHTH xác nhận), các trường hợp chặn (không quyền, ngày qua, ngoài kỳ, người nghỉ còn ca, trùng đề nghị, tự duyệt, tự xác nhận, lịch đổi sau khi lập), xem theo RLS, người nhận thông báo 6 kiểu; khối hoàn tác trả đúng md5 cũ, chạy lại tệp đạt. Phần 9 của tệp tự chạy trọn luồng trên ca giả năm 2099 rồi hoàn tác.
**CSDL**: `supabase/sql/2.13.0_nghi_phep_truc.sql`. Bảng `nghi_phep_truc`; cột `thong_bao.toan_bo_nhan_vien`, `vi_tri_truc.nhan_o`, `dm_chuc_danh.la_truong_bo_phan`; quyền `dieu_chinh_truc`; hàm mới `nguoi_nhan_thong_bao`, `la_truong_bo_phan`, `vi_tri_dieu_chinh_duoc`, `tao_nghi_phep_truc`, `duyet_nghi_phep_truc`, `khth_xac_nhan_nghi_phep`, `huy_nghi_phep_truc`, `mo_ta_nghi_phep`, `ds_truong_bo_phan`, `ds_khth_xac_nhan`; `phat_thong_bao` thêm tham số `p_toan_bo` (mặc định false); thay `duyet_thong_bao`, `lich_truc_mo`, `kiem_thu`. Định nghĩa cũ ở `sao_luu_ham_2130`.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL (lịch đã đổi do KHTH xác nhận giữ nguyên), rồi đưa main về 0825257 (2.12.0).
**Triển khai 21/12**: lần 1 (17:03) Phần 9 dừng vì bài thử chọn nhân viên chưa có tài khoản, giao dịch tự lùi; sửa Phần 9. Lần 2 (17:40:52) đạt, sao lưu `/srv/qlhc/chuyen/2130b/`. kiem_thu báo D1, D2 hỏng: hai bài cũ đóng vai nhân viên thường xem tin mà phát không tick Toàn bộ nhân viên. Sửa ở `supabase/sql/2.13.0b_kiem_thu_d1_d2.sql` (chỉ đổi bài kiểm thử, D1, D2 phát kèm tick). App lên main 9025295.

## 2.12.0 (21/12/2026)

**Phân trang danh sách việc.** Anh Linh 21/12: "tui giao việc mà tui cũng ko nhớ là đã giao hay chưa? mà việc thì chỉ hiện trên màn hình có từng đó thôi, nên bồ thêm trang vào giúp tui, việc trang 1-2-3"; "phân trang cho tui thấy việc ở trang 2 và 3. việc xếp như h là đúng, xếp theo hạn"; "bảng theo năm giống vậy luôn".
- Khối Sắp đến hạn (Việc được giao, Việc đã giao): giữ tiêu chí đến hạn như cũ, mỗi trang 6 thẻ, nút Trước, Sau và "Trang 1/3" ngay dưới khối. Trước đây chỉ hiện 6 thẻ đầu, phần còn lại không xem được ở khối này.
- Bảng việc theo năm: mỗi trang 20 việc, lấy từng trang từ máy chủ; ô tìm và lọc tình trạng tìm trên cả năm. STT đánh tiếp qua các trang.
- Máy chủ không còn cắt danh sách việc ở 500 việc (gồm cả việc đã hoàn thành): danh sách cho thẻ và số đếm chỉ lấy việc chưa hoàn thành.

**Kiểm thử**: `tests/v2120.test.js` (26 mục: cắt trang, tiêu chí đến hạn và 6 thẻ/trang, tham số gửi máy chủ, máy chủ cũ, lỗi mạng, kiểm tĩnh SQL và giao diện); sửa 1 mục `viec_nghiep_vu` (locGan trả đủ việc), 2 mục `v210`, 1 mục `cau_chu` theo cách gọi mới. Tệp SQL đã chạy thử trên CSDL thử (lược đồ giả + `viec_ds`, `khoi_dong` bản 2.9.0): 29 mục dữ liệu (chia trang, tìm không dấu, lọc tình trạng, việc tự giao, phối hợp không lặp, việc khoa/phòng, đổi năm), chạy lại thì Phần 0 chặn, khối hoàn tác trả đúng md5 cũ.
**CSDL**: `supabase/sql/2.12.0_phan_trang_viec.sql`. Hàm mới `viec_trang(p_pv, p_nam, p_tu, p_tt, p_trang, p_co)` (security invoker, chỉ authenticated); thay `viec_ds`, `khoi_dong` (bỏ việc đã hoàn thành, giới hạn 2.000). Định nghĩa cũ ở `sao_luu_ham_2120`.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về 117786c (2.11.0).

## 2.11.0 (19/12/2026, chưa đưa lên)

**Nghề nghiệp của người dùng.** Anh Linh 19/12: "Bên xn nó ko biết ai là bs ai là ktv để phân vai vô app nó đc xem kq, vậy này chắc phải sửa lại cột đó 1 chút rồi, để thứ 2 tui nói thảo cập nhật lại cho chuẩn, bồ tạo sẵn đi nhé". Trước bản này chức vụ, chuyên môn là chữ gõ tự do (khoảng 60 kiểu ghi), lịch trực đoán bác sĩ bằng cách dò chữ "bs".
- Danh mục nghề nghiệp riêng, tách khỏi chức danh: 16 nghề ban đầu (bác sĩ, y sĩ, điều dưỡng, hộ sinh, kỹ thuật viên xét nghiệm, kỹ thuật viên hình ảnh, kỹ thuật viên khác, dược sĩ, kế toán viện phí, hành chính văn phòng, công nghệ thông tin, kỹ thuật bảo trì, lái xe, hộ lý, vệ sinh tạp vụ, khác).
- Màn Người dùng: ô chọn Nghề nghiệp ngay dưới Chức danh; danh sách ghi nghề cạnh chức danh; ô lọc "Chỉ người chưa có nghề nghiệp" để chị Thảo cập nhật; nút Danh mục nghề nghiệp để thêm nghề, sửa tên, ẩn nghề. Người mới tạo chọn nghề sau khi tạo, như quyền riêng.
- Khi cài, máy điền sẵn nghề cho người có chức vụ và chuyên môn khớp rõ (vd Điều dưỡng / Cử nhân điều dưỡng, KTV xét nghiệm / CN XN Y, trưởng khoa có chuyên môn bác sĩ). Chỗ hai ô nói khác nhau (Điều dưỡng / Y sỹ ĐK, KTV XQ / Y sỹ ĐK, Hành chánh / Dược sỹ, Nhân viên KHTH / Bác sĩ YHCT...) để trống cho quản trị chọn. Thử trên mẫu chữ đang có: khoảng 82 người được điền, khoảng 20 người để trống.
- Lịch trực (ô trực viện chỉ gợi ý bác sĩ) và dán thành phần ở Lịch công tác (tiền tố BS, ĐD, DS, NHS, YS, KTV): người đã có nghề thì theo danh mục, chưa có thì đoán theo chữ như trước.

**Cửa cho app Xét nghiệm tại nhà.** View `giao_tiep.nhan_su_xn` thêm 2 cột cuối `nghe_nghiep_ma`, `ten_nghe_nghiep`; 8 cột cũ giữ nguyên tên, kiểu, thứ tự. View nay trả mọi người dùng, không chỉ người đã từng có vai XN, để quản trị app XN thấy bác sĩ, kỹ thuật viên mà cấp vai bên đó (đề nghị của kênh XN 19/12, mục 2).

**Kiểm thử**: `tests/v2110.test.js` (48 mục: danh mục, ô chọn có nghề đã ẩn, lọc chưa có nghề, gửi nghề khi lưu, máy chủ cũ, thêm sửa ẩn nghề, lịch trực, lịch công tác, kiểm tĩnh SQL và giao diện). `kiem_thu()` trên máy chủ thêm A34 (đủ 8 nghề chuyên môn), A35 (lưu nghề: ghi, giữ khi app cũ không gửi, bỏ trống, chặn mã lạ), A36 (chỉ quản trị sửa danh mục, chặn mã sai, tên trùng), A37 (view XN đủ mọi người, nghề khớp), A38 (ds_nguoi_truc có nghề khớp); sửa A31 (view 10 cột), A32 (hàm luu_nguoi_dung 8 tham số). Tệp SQL đã chạy thử trên CSDL thử dựng theo 2.10.0, kể cả khối hoàn tác rồi chạy lại.
**CSDL**: `supabase/sql/2.11.0_nghe_nghiep.sql`. Bảng `dm_nghe_nghiep`; cột `nguoi_dung.nghe_nghiep_ma`; hàm mới `luu_nghe_nghiep`; `luu_nguoi_dung` thêm tham số `p_nghe_nghiep` (không gửi thì giữ nguyên, nên app bản cũ còn trong máy ai đó lưu vẫn không mất nghề); thay `nd_ho_so`, `nguoi_dung_ds`, `ds_nguoi_truc`, `giao_tiep.tinh_nhan_su_xn`. Định nghĩa cũ ở `sao_luu_ham_2110`.
**Quay lại**: báo kênh XN trước, chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về 86ed2c1 (2.10.0).

## 2.10.0 (19/12/2026)

Dùng số 2.10.0 thay cho số 2.8.0 đã để dành ở mục 2.9.0, vì 2.9.0 đã đưa lên trước và số phiên bản không đi lùi.

**Phân hệ và vai Xét nghiệm tại nhà.** Anh Linh 18/12: "suy nghĩ db làm sao nó logic nhất có thể thôi, sau này nó phình ra nó lộn xộn là chết chùm". Chốt 19/12: vai XN cấp cho từng người, không theo chức danh; chỉ quản trị (anh Linh, chị Thảo) tick; không có ô Từ ngày, Đến ngày ("phân vai là đủ"), máy tự ghi lúc cấp và lúc thôi. Bản thiết kế: claude.ai/artifact/RJTvbophg3CNebdL1a3BGb.
- QLHC là nơi duy nhất giữ nhân sự và phân quyền. Bảng người dùng không thêm cột nào cho app khác. Mỗi quyền thuộc một phân hệ: Quản lý hành chính, Xét nghiệm tại nhà; sau này thêm KSK, LIS theo đúng cách này.
- Màn Người dùng: ô tick quyền chia hai nhóm Quản lý hành chính và Xét nghiệm tại nhà (Tổ trưởng, Tư vấn, Lấy mẫu, Kế toán đối chiếu). Tick là có vai ngay, bỏ tick là thôi ngay. Dưới nhóm Xét nghiệm tại nhà ghi các vai người đó đã làm và thời gian. Tick vai cho người chưa có tài khoản thì màn nhắc tạo tài khoản trước.
- Danh sách người dùng có thêm bộ lọc "Đang làm Xét nghiệm tại nhà" và nhãn Xét nghiệm tại nhà ở từng người.
- Màn Chức danh chỉ có quyền Quản lý hành chính. Vai XN không gán theo chức danh, máy chủ cũng chặn.
- Lưu quyền không còn xoá rồi ghi lại: bỏ tick thì dòng quyền được đóng, ghi ai bỏ và lúc nào, nên xem lại được ai đã làm vai gì.

**Cửa cho app Xét nghiệm tại nhà.** Schema `giao_tiep` không mở ra API. App XN đọc view `giao_tiep.nhan_su_xn` bằng tài khoản CSDL `xn_dong_bo`, tài khoản này chỉ đọc được đúng view đó. View có 8 cột: `nguoi_dung_id`, `auth_id`, `ho_ten`, `so_dien_thoai`, `ten_khoa_phong`, `dang_lam`, `vai` (mảng mã vai đang có), `con_lam_xn`; mỗi dòng là một người đã từng có vai XN. Không có email đăng nhập, không có mã băm mật khẩu: app XN kiểm mật khẩu qua cổng đăng nhập của QLHC. Mật khẩu của `xn_dong_bo` đặt riêng trên máy chủ, không nằm trong kho mã.

**Kiểm thử**: `tests/v2100.test.js` (32 mục: nhóm quyền theo phân hệ, lọc người đang làm XN, lịch sử vai, nhắc tài khoản, máy chủ cũ chưa có phân hệ, kiểm tĩnh SQL và giao diện); `tests/phan_quyen.test.js` sửa một mục theo cách chia nhóm mới. `kiem_thu()` trên máy chủ thêm A27 (tick vai XN có quyền ngay, view hiện đúng), A28 (bỏ tick đóng dòng, mất vai; tick lại thêm dòng mới), A29 (lưu lại y nguyên không sinh dòng), A30 (vai XN không gán theo chức danh), A31 (view đúng 8 cột, vai khớp), A32 (`xn_dong_bo` chỉ đọc view, anon và authenticated không vào được `giao_tiep`), A33 (tắt phân hệ XN thì hết vai XN, quyền QLHC giữ nguyên). Tệp SQL đã chạy thử trọn vẹn trên CSDL thử dựng theo 2.6.0, kể cả khối hoàn tác.
**CSDL**: `supabase/sql/2.10.0_phan_he_quyen.sql`. Bảng `dm_phan_he`; cột `dm_quyen.phan_he_ma`; 4 quyền `xn_to_truong`, `xn_tu_van`, `xn_lay_mau`, `xn_ke_toan`; cột `nguoi_dung_quyen.ket_thuc_luc`, `nguoi_ket_thuc`, chỉ mục duy nhất chỉ xét dòng đang hiệu lực; trigger `tr_cdq_chi_qlhc`; thay `co_quyen_cua`, `luu_nguoi_dung`, `luu_chuc_danh`, `nd_ho_so`, `nguoi_dung_ds`. Quyền hiệu lực của mọi người được so trước và sau khi thay, lệch một ô là dừng. Định nghĩa cũ ở `sao_luu_ham_2100`, dữ liệu quyền cũ ở `sao_luu_ndq_2100`.
**Quay lại**: báo kênh XN tắt đồng bộ và đăng nhập XN trước, chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về eba8fda (2.9.0).

## 2.9.0 (18/12/2026)

Số 2.8.0 để dành cho đợt phân hệ và quyền dùng chung với app Xét nghiệm tại nhà (bản thiết kế đang chờ anh Linh duyệt).

**Giao việc theo khoa/phòng.** Anh Linh chốt 18/12: "chọn khoa giao việc, ông trưởng khoa/phòng thấy là được, không cần chọn ông nào chủ trì; làm giống phần thêm lịch".
- Người có quyền Điều hành toàn viện (Ban Giám đốc và người được cấp quyền này) mở Giao việc thấy mặc định kiểu "Khoa/phòng": ô tick Tất cả khoa/phòng và từng khoa/phòng, giống mục Thành phần tham dự ở Lịch công tác. Không có ô người chủ trì, người phối hợp. Dưới ô tick ghi tên người sẽ nhận việc và nêu khoa/phòng chưa có lãnh đạo nhận việc. Vẫn chuyển được sang "Một người" để giao đích danh như cũ.
- Người nhận việc là lãnh đạo khoa/phòng theo chức danh, cùng danh sách nhận thông báo của Lịch công tác (trưởng, phó, phụ trách, tổ trưởng, điều dưỡng trưởng khoa). Ai trong số đó mở việc trước thì tính là khoa đã nhận; ai cũng cập nhật tiến độ, báo hoàn thành được. Người giao vẫn là người xác nhận hoàn thành.
- Tick nhiều khoa/phòng thì mỗi nơi nhận một việc riêng, theo dõi và xác nhận riêng. Tệp đính kèm dùng chung, xóa một việc không xóa mất tệp của việc khác.
- Trưởng khoa giao việc cho người trong khoa vẫn chọn người như cũ.

**Soạn văn bản từ công việc.** Trong chi tiết việc, người nhận việc là trưởng khoa/phòng, phụ trách khoa/phòng hoặc điều dưỡng trưởng có thẻ Văn bản với nút Soạn văn bản, dùng cùng màn soạn của màn Soạn văn bản (chọn loại, căn cứ, nội dung, dựng file Word). Mục Về việc điền sẵn tên công việc. Văn bản lưu kèm công việc: người giao và người nhận việc thấy và tải được Word, chỉ người soạn sửa được. Quyền mới "Soạn văn bản từ công việc" (`soan_vb_viec`) gán theo 6 chức danh trên, cấp thêm hoặc thu lại từng người ở màn Người dùng. Nhân viên phòng TCHC có quyền Soạn văn bản riêng không thấy nút này trong việc.

**Sửa kèm**: hàm kiểm chuyển trạng thái và đề nghị gia hạn trên máy chủ so sánh người nhận bằng `=` nên khi người nhận để trống thì bỏ qua kiểm tra; nay so sánh an toàn với giá trị trống.

**Kiểm thử**: `tests/v290.test.js` (34 mục: quyền người nhận theo khoa, form tick, gửi 1 lượt, báo khoa/phòng thiếu lãnh đạo, tệp hỏng, kiểm tĩnh SQL và giao diện); `kiem_thu()` trên máy chủ thêm A24 (lãnh đạo khoa thấy, nhận, cập nhật việc của khoa, không tự đóng, không đổi nơi nhận), A25 (nhân viên trong khoa không thấy việc giao cho khoa khác), A26 (quyền soạn văn bản từ việc đúng 6 chức danh). Tệp SQL tự chạy các kiểm thử này khi cài, sai là dừng.
**CSDL**: `supabase/sql/2.9.0_giao_viec_theo_khoa.sql`. Cột `viec.khoa_nhan` (một việc có đúng một nơi nhận: một người hoặc một khoa/phòng), `van_ban_nhap.viec_id`; hàm mới `nguoi_nhan_viec`, `khoa_nhan_viec_toi`, `duoc_dung_dm_vb`, `duoc_soan_nhap`; thay `giao_viec` (thêm `p_khoa`), `viec_ds`, `viec_mo`, `viec_form`, `khoi_dong`, các trigger báo đẩy và nhắc việc. Định nghĩa cũ lưu ở bảng `sao_luu_ham_290`.
**Quay lại**: chạy khối HOÀN TÁC cuối tệp SQL (việc đã giao theo khoa/phòng chuyển cho lãnh đạo đầu tiên của khoa/phòng đó), rồi đưa main về dfd2d0b (2.7.5).

## 2.7.5 (18/12/2026)

**Thay đổi**
- Đổi sang logo mới VRG Rubber Dầu Tiếng. Đầu trang, màn đăng nhập, tờ in vật tư, biểu tượng trên màn hình điện thoại (cả loại bo tròn của Android), biểu tượng tab trình duyệt và thông báo đẩy đều dùng hình lá xanh trên nền trắng. Chỉ lấy hình lá, bỏ dòng chữ VRG RUBBER DAU TIENG vì ở cỡ biểu tượng đọc không ra. Cùng cách làm với app Xét nghiệm tại nhà 0.4.1 để hai app nhìn thống nhất.
- Màu chủ đạo theo logo mới: xanh logo `#329140` cho hình và vạch trang trí; nút, liên kết `#2A7936` (chữ trắng trên nút 5,4:1); tiêu đề `#1F5B28`. Chế độ tối `#58C568`. Thanh trình duyệt và biểu tượng cài đặt `#2A7936`. Dải trang trí đầu trang, sóng màn đăng nhập, bóng nút đổi theo.
- Nguồn logo: tệp "logo copy.png" (logo dọc) trong thư mục Drive "Thiết kế ấn phẩm". Sinh lại biểu tượng: `python3 tools/tao_icon.py <logo dọc .png> .`
- `tools/kham_man_nho.js` chụp thêm cỡ máy tính 1280px (màn đăng nhập, màn chính).

Bản 2.7.4 (17/12) là đợt chuyển app sang máy chủ mới của bệnh viện, anh tải lên trực tiếp nên chưa có mục riêng ở đây.

**Kiểm thử**: `tests/chay_tat_ca.sh` (giao_dien_chuan thêm: màu mới, độ tương phản chữ trắng trên nút, theme-color, không còn mã màu logo cũ kể cả trong hình vẽ nhúng); khám màn 320, 360 và 1280px trên GitHub.
**CSDL, máy chủ**: không đổi. Thông báo đẩy vẫn lấy `icon-192.png` nên tự theo logo mới. Khung Word của màn Soạn văn bản do máy chủ dựng, không có logo, không đổi.
**Quay lại**: đưa main về commit trước đợt này (208c118, bản 2.7.4). Điện thoại đã cài app có thể cần mở lại app một lần để biểu tượng đổi.

## 2.7.3 (15/12/2026)

**Mở đường cho khối Đảng và các phòng ban khác.** Anh Linh chốt sẽ dùng bộ soạn văn bản cho cả khối Đảng, đoàn thể và các phòng ban, nên danh mục loại căn cứ nay nhận thêm: Điều lệ Đảng, Hiến pháp, Chỉ thị, Kết luận, Quy định, Quy chế, Thông tri, Hướng dẫn, Đề án, Chương trình, Công văn, Thông báo. Trước đó chỉ có 13 loại, nạp một căn cứ dạng Quy định hay Hướng dẫn là bị chặn ngay lúc nạp.

Thứ bậc hiệu lực sắp lại cho đủ 25 loại: Điều lệ Đảng, Hiến pháp, Luật, Bộ luật, Pháp lệnh, Nghị quyết, Nghị định, Chỉ thị, Kết luận, Quyết định, Quy định, Quy chế, Thông tư, Thông tư liên tịch, Thông tri, Hướng dẫn, Văn bản hợp nhất, Quy chuẩn, Điều lệ, Đề án, Kế hoạch, Chương trình, Công văn, Thông báo, Văn bản khác.

Kiểm thử thêm 5 mục cho văn bản của Đảng: Điều lệ Đảng đứng đầu thứ bậc, Chỉ thị trước Hướng dẫn, số hiệu có dấu gạch nối (05-CT/TW) vẫn viết đúng thể thức, văn bản của Đảng cấp trên không bị xếp xuống nhóm nội bộ của bệnh viện.

**Chưa làm:** khung Word riêng cho văn bản Đảng. Thể thức khác hẳn — tiêu đề "ĐẢNG CỘNG SẢN VIỆT NAM" thay cho quốc hiệu, bên trái ghi đảng bộ và chi bộ, số hiệu dùng dấu gạch nối (`Số 12-BC/CB`), ký "T/M CHI BỘ — BÍ THƯ". Cần một văn bản thật của Chi bộ để dựng khung.

**Quay lại:** `git revert` đợt này, `tools/bump.sh 2.7.2`, chạy lại `tools/thu_gon.sh`, và trả ràng buộc `dm_can_cu_loai_check` về 13 giá trị cũ.

## 2.7.2 (15/12/2026)

**Thêm 4 loại văn bản** — Kế hoạch, Báo cáo, Thông báo, Giấy mời. Khung Word dựng từ khung Quyết định đang dùng của bệnh viện (giữ nguyên tiêu đề, khối chữ ký, nơi nhận), đổi tên loại, ký hiệu (`/KH-BVĐK`, `/BC-BVĐK`, `/TB-BVĐK`, `/GM-BVĐK`) và bỏ hai dòng chỉ Quyết định mới có. Ký hiệu lấy theo Phụ lục III Nghị định 30/2020.

Bố cục thân bài lấy từ văn bản THẬT của bệnh viện trong Drive, không tự nghĩ ra:
- Kế hoạch theo "Mẫu Kế hoạch" của phòng TCHC, thêm dòng căn cứ và mục Kinh phí. Kế hoạch KHÔNG có chữ "Về việc" trước trích yếu (đúng như bản thật).
- Báo cáo theo báo cáo tháng gửi Công ty: Kính gửi, kết quả, tồn tại, phương hướng, kiến nghị, kết bằng "Trân trọng kính trình./.".

**Thay đổi**
- Tiêu đề mục tự đánh số La Mã theo các mục THỰC SỰ in ra. Trước đó số gán cứng trong khung, bỏ mục Kinh phí là nhảy từ III sang V.
- Ô bắt buộc nay do khung khai báo (`o_nhap[].bat_buoc`), không gán cứng theo mã ô trong mã nguồn.
- `soan-mau`: tên file tải về theo đúng tên loại; dòng "Kính gửi" chỉ bị bỏ ở Quyết định và Kế hoạch, các loại khác giữ lại.
- `ghepWord`: dòng viết hoa toàn bộ (I. MỤC ĐÍCH, YÊU CẦU) in đậm, sát lề, không thụt đầu dòng.

**Sửa lỗi** — bốn khung Quyết định ghi tắt "BỆNH VIỆN ĐA KHOA" ở tiêu đề, trái chuẩn anh Linh đã chốt. Thêm dòng "CAO SU DẦU TIẾNG" và hạ gạch nhỏ ô bên trái xuống một dòng. Lần sửa đầu hạ nhầm cả gạch dưới "Độc lập - Tự do - Hạnh phúc" ở ô bên phải, đã làm lại.

**Sửa tiếp theo góp ý (15/12, chiều):** tên "BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG" về đúng MỘT dòng (hạ cỡ chữ dòng đó xuống 12 cho vừa bề ngang ô), khối ký "KT.GIÁM ĐỐC" và "PHÓ GIÁM ĐỐC" canh giữa so với nhau. Áp cho mọi khung đang dùng. Hai khung đã tắt (`qd_phe_duyet_ke_hoach`, `qd_to_tham_dinh`) lấy cỡ chữ từ kiểu định dạng nên chưa chỉnh được bằng cách này; khi nào bật lại thì sửa tay. Đổi khung Word không phải đổi mã app nên không tăng số phiên bản; chỉ cần nạp lại Edge Function `soan-mau` để nó bỏ bản khung đang nhớ sẵn.

**Chưa làm:** Công văn (thể thức khác hẳn: không có tên loại, "V/v" nằm dưới số hiệu bên trái) và Biên bản (hai khối ký cuối bản). Hai loại này cần khung riêng, chưa dựng.

**Quay lại:** `git revert` đợt này, `tools/bump.sh 2.7.1`, chạy lại `tools/thu_gon.sh`, rồi xoá 4 bản ghi `mau_van_ban` có mã `kh_giam_doc`, `bc_giam_doc`, `tb_giam_doc`, `gm_giam_doc`.
**Sửa lỗi: người nhận không báo được "đã nhận việc", "đã hoàn thành"** (anh Linh 15/12: "hiện tại tui ko thấy ai báo cáo đã xong cả")
- Hiện tượng: trên điện thoại người nhận hiện "12 cập nhật gửi hỏng", lý do "Chỉ người giao được sửa nội dung việc". Không việc nào lên được Đang thực hiện hay Chờ xác nhận.
- Nguyên nhân: hàm `viec_cot_bi_chan` (trigger `viec_bao_ve_cot`, có từ v224) so cột `tu_giao`. Đây là cột tự tính, trong trigger BEFORE UPDATE luôn rỗng, nên mọi lần người nhận đổi trạng thái đều bị coi là sửa nội dung. Dòng cập nhật hiện trạng vẫn ghi được, chỉ trạng thái việc không đổi. Lỗi có từ trước 2.7.0, không do bản 2.7.0 gây ra.
- Sửa trên máy chủ (đã áp lúc khoảng 11:25): bỏ phép so `tu_giao`. Người nhận vẫn không sửa được tiêu đề, mô tả, hạn, người giao, người nhận.
- Kiểm thử mới **A23**: người nhận đổi được trạng thái, không sửa được nội dung, hạn.
- Lúc sửa có 6 việc có dòng cập nhật mới hơn trạng thái của việc (3 việc người nhận đã báo nhận, 3 việc đã báo hoàn thành, của 3 người). Các việc này tự lên đúng trạng thái khi người đó mở app (xem mục dưới); chưa sửa tay trên máy chủ.

**Sửa lỗi: cập nhật "gửi hỏng" không bao giờ được gửi lại**
- Trước: sau 3 lần lỗi, mục bị cất riêng, xoá ảnh và tệp, đổi mã thành `hong-...` và không gửi lại nữa; bấm dòng "gửi hỏng" chỉ hỏi bỏ.
- Nay: mục hỏng tự gửi lại khi mở app và khi có mạng lại (cách lần thử trước ít nhất 5 phút); bấm dòng "N cập nhật gửi hỏng" thì gửi lại ngay, chỉ hỏi bỏ khi vẫn không gửi được.
- Gửi lại bằng mã gốc (bỏ tiền tố `hong-`), nên dòng đã ghi rồi không bị ghi trùng (trùng mã = đã gửi).
- Gửi lại chỉ đổi trạng thái việc khi việc còn ở bước trước (`suaViecNeuTruoc`, thứ tự Mới → Đang thực hiện → Chờ xác nhận → Hoàn thành), nên mục cũ không kéo việc lùi lại.
- Mục mới bị hỏng giữ nguyên mã, ảnh và tệp. Mục hỏng từ bản cũ đã mất ảnh, tệp đính kèm; phần chữ và trạng thái vẫn gửi đủ.
- Hàng đợi gửi theo đúng thứ tự giờ bấm.

**Phần máy chủ của 2.7.0 chưa đạt kiểm thử đêm, nay sửa**
- A2: thu quyền ghi của người chưa đăng nhập trên `dm_can_cu`, `dm_nhiem_vu`, `dm_doi_chieu`, `van_ban_nhap` (RLS vẫn chặn, nhưng quy ước là thu hẳn).
- A7: thêm index `van_ban_nhap_mau_ma_ix` cho khoá ngoại `van_ban_nhap.mau_ma`.
- A20: `van_ban_mo()` trả khoá `quan_tri` thay cho `la_quan_tri` (tên cột cũ). Màn Soạn văn bản không đọc khoá này.
- Ghi chú, không sửa: hai migration của 2.7.0 trên máy chủ mang tên `soan_van_ban_2_5_0` và `khoa_phong_ten_van_ban_2_5_0`. Nội dung đúng là của 2.7.0; tên sai không ảnh hưởng chạy.

**CSDL** (`supabase/sql/2.7.1_nguoi_nhan_cap_nhat_viec.sql`; migration `v2_7_1_bo_tu_giao_khoi_bao_ve_cot`, `v2_7_1b_kiem_thu_a23`, `v2_7_1c_van_ban_a2_a7_a20`)
- Định nghĩa cũ của `kiem_thu` và `van_ban_mo` lưu trong `sao_luu_ham_271`. Khối HOÀN TÁC ở cuối tệp.

**Kiểm thử**
- `tests/v271.test.js` (23 mục): tệp SQL, thứ tự trạng thái, gửi lại mục hỏng (mã gốc, không ghi trùng, không kéo lùi, cách 5 phút, bấm thì gửi ngay, vẫn lỗi thì giữ lý do mới), giao diện hỏi bỏ sau khi gửi lại.
- `kiem_thu()` trên máy chủ: 35/35 đạt.

**Quay lại bản trước:** chạy khối HOÀN TÁC trong tệp SQL (chỉ khi thật cần, vì lỗi người nhận sẽ quay lại), rồi đưa main về `940627d`.

## 2.7.1 (15/12/2026)

**Sửa lỗi: người nhận không báo được "đã nhận việc", "đã hoàn thành"** (anh Linh 15/12: "hiện tại tui ko thấy ai báo cáo đã xong cả")
- Hiện tượng: trên điện thoại người nhận hiện "12 cập nhật gửi hỏng", lý do "Chỉ người giao được sửa nội dung việc". Không việc nào lên được Đang thực hiện hay Chờ xác nhận.
- Nguyên nhân: hàm `viec_cot_bi_chan` (trigger `viec_bao_ve_cot`, có từ v224) so cột `tu_giao`. Đây là cột tự tính, trong trigger BEFORE UPDATE luôn rỗng, nên mọi lần người nhận đổi trạng thái đều bị coi là sửa nội dung. Dòng cập nhật hiện trạng vẫn ghi được, chỉ trạng thái việc không đổi. Lỗi có từ trước 2.7.0, không do bản 2.7.0 gây ra.
- Sửa trên máy chủ (đã áp lúc khoảng 11:25): bỏ phép so `tu_giao`. Người nhận vẫn không sửa được tiêu đề, mô tả, hạn, người giao, người nhận.
- Kiểm thử mới **A23**: người nhận đổi được trạng thái, không sửa được nội dung, hạn.
- Lúc sửa có 6 việc có dòng cập nhật mới hơn trạng thái của việc (3 việc người nhận đã báo nhận, 3 việc đã báo hoàn thành, của 3 người). Các việc này tự lên đúng trạng thái khi người đó mở app (xem mục dưới); chưa sửa tay trên máy chủ.

**Sửa lỗi: cập nhật "gửi hỏng" không bao giờ được gửi lại**
- Trước: sau 3 lần lỗi, mục bị cất riêng, xoá ảnh và tệp, đổi mã thành `hong-...` và không gửi lại nữa; bấm dòng "gửi hỏng" chỉ hỏi bỏ.
- Nay: mục hỏng tự gửi lại khi mở app và khi có mạng lại (cách lần thử trước ít nhất 5 phút); bấm dòng "N cập nhật gửi hỏng" thì gửi lại ngay, chỉ hỏi bỏ khi vẫn không gửi được.
- Gửi lại bằng mã gốc (bỏ tiền tố `hong-`), nên dòng đã ghi rồi không bị ghi trùng (trùng mã = đã gửi).
- Gửi lại chỉ đổi trạng thái việc khi việc còn ở bước trước (`suaViecNeuTruoc`, thứ tự Mới → Đang thực hiện → Chờ xác nhận → Hoàn thành), nên mục cũ không kéo việc lùi lại.
- Mục mới bị hỏng giữ nguyên mã, ảnh và tệp. Mục hỏng từ bản cũ đã mất ảnh, tệp đính kèm; phần chữ và trạng thái vẫn gửi đủ.
- Hàng đợi gửi theo đúng thứ tự giờ bấm.

**Phần máy chủ của 2.7.0 chưa đạt kiểm thử đêm, nay sửa**
- A2: thu quyền ghi của người chưa đăng nhập trên `dm_can_cu`, `dm_nhiem_vu`, `dm_doi_chieu`, `van_ban_nhap` (RLS vẫn chặn, nhưng quy ước là thu hẳn).
- A7: thêm index `van_ban_nhap_mau_ma_ix` cho khoá ngoại `van_ban_nhap.mau_ma`.
- A20: `van_ban_mo()` trả khoá `quan_tri` thay cho `la_quan_tri` (tên cột cũ). Màn Soạn văn bản không đọc khoá này.
- Ghi chú, không sửa: hai migration của 2.7.0 trên máy chủ mang tên `soan_van_ban_2_5_0` và `khoa_phong_ten_van_ban_2_5_0`. Nội dung đúng là của 2.7.0; tên sai không ảnh hưởng chạy.

**CSDL** (`supabase/sql/2.7.1_nguoi_nhan_cap_nhat_viec.sql`; migration `v2_7_1_bo_tu_giao_khoi_bao_ve_cot`, `v2_7_1b_kiem_thu_a23`, `v2_7_1c_van_ban_a2_a7_a20`)
- Định nghĩa cũ của `kiem_thu` và `van_ban_mo` lưu trong `sao_luu_ham_271`. Khối HOÀN TÁC ở cuối tệp.

**Kiểm thử**
- `tests/v271.test.js` (23 mục): tệp SQL, thứ tự trạng thái, gửi lại mục hỏng (mã gốc, không ghi trùng, không kéo lùi, cách 5 phút, bấm thì gửi ngay, vẫn lỗi thì giữ lý do mới), giao diện hỏi bỏ sau khi gửi lại.
- `kiem_thu()` trên máy chủ: 35/35 đạt.

**Quay lại bản trước:** chạy khối HOÀN TÁC trong tệp SQL (chỉ khi thật cần, vì lỗi người nhận sẽ quay lại), rồi đưa main về `940627d`.

## 2.7.0 (15/12/2026)

**Thêm mới — màn Soạn văn bản (đợt 1)**
1. Màn riêng, vào từ màn Tài khoản > Chức năng > "Soạn văn bản" (mở thẳng bằng link `#vb` cũng được). Không đặt trên thanh dưới vì thanh dưới chỉ chứa tối đa 7 nút ở màn 320px, thêm nút thứ 8 là nút hẹp dưới 44px. Mở cho phòng TCHC, phòng KHTH, Ban Giám đốc và quản trị. Nghiệp vụ lấy từ kho riêng của anh Linh `duylinhbl/app-van-ban-tram-y-te`, bỏ hẳn phần bản quyền và phần cập nhật qua GitHub của kho đó.
2. **Danh mục căn cứ pháp lý.** Phần mềm tự in dòng "Căn cứ ..." đúng thể thức theo từng loại văn bản, sắp theo thứ bậc hiệu lực (Luật → Pháp lệnh → Nghị định → Quyết định → Thông tư), văn bản của bệnh viện và của Công ty xếp sau văn bản trung ương, cùng cấp thì văn bản cũ đứng trước. Ngày tháng theo Nghị định 30/2020: ngày dưới 10 và tháng 1, 2 thêm số 0. Mỗi căn cứ một dòng riêng. Người soạn không phải gõ lại căn cứ, cũng không còn cảnh AI viết căn cứ chung chung không số không ngày.
3. **Chọn loại văn bản và nội dung V/v.** Mỗi khung Word mang theo bộ ô nhập riêng và khung mục riêng; chỗ nào để trống mà văn bản vẫn cần thì in `[...]` để người ký thấy ngay, mục nào trống cả thì bỏ luôn.
4. **Nhắc trước khi dựng**, không chặn: chưa có căn cứ của bệnh viện (người ký là người được phân công, ủy quyền ký), có căn cứ đang ở trạng thái cần kiểm tra, có căn cứ chưa tra lại số hiệu và ngày.
5. Lưu bản nháp (của ai người đó thấy) rồi dựng ra file Word bằng khung `.docx` thật của bệnh viện, giữ nguyên quốc hiệu, bảng và khối chữ ký.

**Thay đổi**
- **Gỡ hẳn phần AI trong màn Việc**: khung chat hỏi AI về tệp, màn "Làm việc này cùng AI" 4 bước, "Đối chiếu báo cáo với hồ sơ", "Soạn văn bản với AI". Màn Việc nay chỉ còn giao việc và báo hoàn thành. Bỏ khoảng 780 dòng mã giao diện. Hai Edge Function `ai-file` và `doi-chieu` không còn ai gọi (vẫn để đó, chưa xoá).
- Đợt này CHƯA có AI viết nội dung. Người soạn tự điền các ô. AI để đợt sau.

**Sửa lỗi**
- Mở app bằng link có dấu `#` của một tab mới thêm thì không vào được tab đó: danh sách tab bị chép tay lần thứ hai ở hàm dựng thanh điều hướng. Nay dùng chung một danh sách `TABS`.
- `hop()` nhận MẢNG dòng, không nhận chuỗi HTML. Bài kiểm trình duyệt bắt được lúc dựng.

**CSDL** (`supabase/sql/2.7.0_soan_van_ban.sql`)
- Quyền mới `soan_van_ban`; Ban Giám đốc cấp theo chức danh, TCHC và KHTH cấp theo từng người (quản trị thu lại từng người được trong màn Người dùng & phân quyền). Hàm `duoc_soan_vb()`.
- Bảng `dm_can_cu`, `dm_nhiem_vu`, `dm_doi_chieu`, `van_ban_nhap`; đều bật RLS. Bản nháp chỉ người tạo và quản trị thấy.
- `mau_van_ban` thêm `ky_hieu`, `o_nhap`, `khung_muc`; điền sẵn cho 3 khung đang dùng.
- `khoa_phong` thêm `ten_vb` (tên đủ dùng trong văn bản: "PHÒNG TCHC" → "Phòng Tổ chức Hành chính").
- Hàm gộp `van_ban_mo()` (một màn mở = 1 lượt hỏi) và `nap_can_cu(jsonb)` để nạp danh mục từ file Excel.
- Edge Function `soan-mau` thêm hai thao tác `ghep` và `tai_nhap`: ghép thân văn bản người soạn tự viết vào khung Word, không qua AI.

**Kiểm thử**
- `tests/soan_van_ban.test.js` (50 mục, node): thứ bậc hiệu lực, thể thức dòng căn cứ từng loại, ngày tháng theo Nghị định 30, dựng thân văn bản, kiểm form, số lượt hỏi máy chủ, lùi bản khi máy chủ chưa có hàm gộp.
- `tests/soan_vb_man.test.js` (31 mục, trình duyệt thật): mở màn bằng vai có quyền và không có quyền, chọn khung, chọn V/v, lấy căn cứ gợi ý, tích căn cứ, tìm kiếm, xem trước, **bấm Dựng file Word**, Quay lại, và kiểm màn Việc không còn nút AI nào.
- Bỏ `tests/tro_ly.test.js`, `tests/soan_vb.test.js` (kiểm phần đã gỡ).

**Còn thiếu:** danh mục căn cứ đang rỗng, chờ anh Linh điền file Excel mẫu rồi nạp. Mới có khung Word cho Tờ trình (Giám đốc, Tổng Giám đốc) và Quyết định của Giám đốc; các loại khác (Kế hoạch, Báo cáo, Công văn, Thông báo...) cần thêm file khung `.docx` của bệnh viện.

**Quay lại:** chạy mục HOÀN TÁC trong `supabase/sql/2.7.0_soan_van_ban.sql`, `git revert` đợt này rồi `tools/bump.sh 2.6.1` và chạy lại `tools/thu_gon.sh`. Màn Việc sẽ có lại phần AI như cũ.
## 2.6.1 (15/12/2026)

**Sửa lỗi**
1. Kiểm thử hệ thống vẫn chạy 03:30 mỗi đêm, nhưng kết quả chỉ báo cho người có quyền Quản trị lúc 07:00 sáng (trước: báo ngay lúc 03:30, đổ chuông ban đêm). Mỗi đợt báo tối đa 1 lần, chỉ báo khi danh sách lỗi khác đợt trước. Đợt đêm 15/12 đã báo lúc 03:30 nên 07:00 không báo lại.
2. Lỗi L1 đêm 15/12 ("map is not a function" khi bấm Lưu ở màn Nhóm tua trực, ghi từ bản 2.4.0) đã sửa ở 2.4.1. Nay hàm chọn nhiều phần tử `$$` trả mảng cho mọi màn, để lỗi cùng loại không xảy ra lại.

**CSDL** (`supabase/sql/2.6.1_bao_kiem_thu_7h.sql`)
- `kiem_thu_va_bao()` chỉ chạy và ghi `kiem_thu_log`. Hàm mới `bao_kiem_thu()`, cron `bao-kiem-thu-sang` (00:00 UTC = 07:00), bảng `kiem_thu_da_bao` ghi đợt đã xét.
- `kiem_thu` A22 mới: có lịch báo 07:00, kiểm thử đêm không tự gửi thông báo. Bản cũ ở `sao_luu_ham_261`.

**Kiểm thử:** `tests/v261.test.js`.

**Quay lại:** chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về 2.6.0 (d3f47a7).

## 2.6.0 (14/12/2026)

**Thay đổi cách phân quyền**
1. Tách chức danh khỏi quyền. Chức danh (Giám đốc, Phó Giám đốc, Trưởng khoa, Phụ trách khoa, Phó khoa, Trưởng phòng, Phụ trách phòng, Phó phòng, Điều dưỡng trưởng khoa, Tổ trưởng, Điều dưỡng trưởng bệnh viện, Nhân viên) quyết định ai là lãnh đạo khoa/phòng, nhận thông báo của khoa. Quyền (10 quyền: Quản trị, Điều hành toàn viện, Điều hành khoa/phòng, Xếp lịch trực, Quản lý vật tư, Ký phiếu vật tư, Lập đơn vật tư, Nhập tài chính, Xem tài chính, Gán mã ICD) quyết định ai được làm gì trong app.
2. Mỗi chức danh có bộ quyền mặc định. Quản trị giao thêm hoặc thu lại từng quyền cho từng người, không phải đổi chức danh. Nhân viên được giao việc của trưởng phòng thì tick quyền đó cho riêng người ấy.
3. Màn Người dùng và phân quyền: chọn chức danh, tick quyền (ghi rõ quyền nào theo chức danh, quyền nào cấp riêng); quyền theo khoa cấp thêm được một khoa/phòng ngoài khoa của người đó; mục mới "Chức danh và quyền mặc định". Đổi chức danh trong form thì tự tick lại quyền mặc định, giữ quyền cấp riêng.
4. Lịch công tác, đổi trực: câu người nhận thông báo ghi "lãnh đạo khoa/phòng" thay cho "trưởng khoa và điều dưỡng trưởng".
5. Gộp bản 2.5.2 (phần máy chủ đã chạy từ 17:11): tick PHÒNG TCHC ở Lịch công tác chỉ báo anh Linh; thêm người thì chọn ở mục Từng người.

**Chuyển dữ liệu:** 102 người đang hoạt động giữ đúng quyền cũ (so 102 người × 10 quyền: 0 chênh lệch). Ánh xạ theo xác nhận 14/12: Phượng là Điều dưỡng trưởng khoa (đang phụ trách), Nhật là Phụ trách phòng TCKT, bà Diệp là Tổ trưởng (tương đương ĐD trưởng), ông Lê Anh Chính không còn chức vụ.

**Thay đổi kèm theo:** ghi báo cáo, sự kiện chỉ quản trị (trước: vai trò TCHC); người được báo khi đổi trực được đồng ý là người có quyền Xếp lịch trực.

**CSDL** (`supabase/sql/2.6.0_chuc_danh_quyen.sql`, áp 3 đợt)
- Bảng mới `dm_chuc_danh`, `dm_quyen`, `chuc_danh_quyen`, `nguoi_dung_quyen`; cột `nguoi_dung.chuc_danh_ma`.
- Hàm `co_quyen`, `quyen_hieu_luc`, `la_nhan_tb_khoa`, `nd_ho_so`, `luu_nguoi_dung`, `luu_chuc_danh`; 35 hàm và 34 chính sách đổi sang đọc bảng quyền. Cột cũ (`vai_tro`, `la_quan_tri`, `nhap_tc`, `duoc_xep_lich`, `duoc_nop_don`) chỉ còn là bản sao tự cập nhật, không nơi nào trên máy chủ dùng để kiểm quyền.
- `kiem_thu` A17 đến A21 (chức danh, quản trị còn ít nhất 1, không chính sách/hàm nào đọc cột cũ). Bản cũ ở `sao_luu_quyen_cu_260`, `sao_luu_ham_260`.
- Edge Function `quan-tri-nd` bản 4: kiểm quản trị qua bảng quyền, tạo người theo chức danh.

**Kiểm thử:** `tests/quyen_260.test.js` (mới: coQuyen, các màn, quét src không đọc cột cũ), viết lại phần Người dùng trong `tests/tai_khoan_nghiep_vu.test.js`.

**Quay lại:** chạy khối HOÀN TÁC cuối tệp SQL, rồi đưa main về 2.5.1 (db158e9).

## 2.5.1 (14/12/2026)

**Cải tiến**
1. Lịch công tác, mục Thành phần tham dự: khoa/phòng chọn bằng ô tick (toàn bộ danh sách khoa/phòng), thay cho ô gõ tên. Ô "Toàn viện" chuyển lên đầu mục; tick Toàn viện thì ẩn danh sách khoa/phòng để tránh chọn trùng.
2. Dưới danh sách ghi rõ trưởng khoa, điều dưỡng trưởng sẽ nhận thông báo theo các khoa/phòng đã tick.
3. Ô tick cao tối thiểu 44px, 2 cột trên điện thoại, 3 cột trên máy tính. Mục "Từng người" giữ nguyên.

**Kiểm thử:** `tests/lich_ct_o_tick.test.js` (mới), thêm bài vào `tests/lich_nghiep_vu.test.js` và `tests/v212_trinh_duyet.test.js` (trình duyệt: đo chiều cao ô tick, tick Toàn viện ẩn danh sách).

**CSDL:** không đổi. **Quay lại:** đưa main về 2.5.0 (2607a0c).

## 2.5.0 (14/12/2026)

**Thay đổi quy trình**
1. Đổi trực: người được đề nghị đồng ý, phòng KHTH duyệt là lịch đổi ngay. Trưởng khoa, điều dưỡng trưởng khoa của hai người và Ban Giám đốc nhận thông báo, không phải duyệt. Trước đây cần thêm trưởng khoa và cả hai BGĐ duyệt nên tài xế đổi ngoài app, lịch công bố lệch thực tế.
2. Form đổi trực ghi rõ quy trình mới; thẻ đổi trực ghi "A đổi với B", tình trạng "Chờ người được đề nghị trả lời", "Chờ phòng KHTH duyệt".

**Sửa câu chữ:** thông báo đổi trực bỏ "của anh/chị", ký hiệu ⇄ và →; mỗi thông báo ghi rõ ca nào chuyển cho ai.

**CSDL** (`supabase/sql/2.5.0_doi_truc_khth_duyet.sql`)
- Hàm mới `mo_ta_doi_truc`; viết lại `tao_doi_truc`, `tra_loi_doi_b`, `khth_duyet_doi`, `huy_doi_truc`, `lich_truc_mo`.
- Bỏ `doi_truc_duyet`, `duyet_doi_truc`, `la_nguoi_duyet_doi`, trạng thái `cho_duyet` (bảng rỗng).
- Bỏ 3 chính sách cho ghi thẳng `lich_truc`: mọi thay đổi lịch trực đi qua hàm máy chủ có kiểm quyền và nhật ký.
- `kiem_thu` A16: chạy trọn quy trình đổi trực trên ca giả rồi hoàn tác. Bản hàm cũ lưu ở `sao_luu_ham_250`.
- Vá kèm: bảng sao lưu `sao_luu_ham_231` (2.4.0) còn quyền ghi cho người chưa đăng nhập, làm A2 đỏ; đã khoá.

**Quay lại:** đưa main về 2.4.1 (904d186); chạy mục HOÀN TÁC trong tệp SQL trên.

## 2.4.1 (14/12/2026)

**Sửa lỗi**
1. Màn "Nhóm tua trực" trắng màn khi bấm Lưu, báo `$$("[data-tv]").map is not a function`. Nguyên nhân: `$$()` trả về NodeList — có `forEach` nhưng KHÔNG có `map`. Sửa thành `[...$$()]`.

**Kiểm thử thêm** (hai lớp, vì lỗi này lọt qua mọi bài kiểm cũ)
- `tests/lop.test.js`: quét toàn bộ `src/`, cấm gọi `map/filter/slice/reduce/find/some/every/sort` thẳng trên `$$()`.
- `tests/nhom_tua.test.js` (12 mục, trình duyệt thật): mở màn bằng vai trưởng khoa, kiểm chỉ thấy vị trí trực của khoa mình, mở form sửa, **bấm Lưu** (đúng chỗ vỡ), lưu nhóm rỗng phải báo tại màn, và nhân viên thường không thấy nút.
- Máy chủ giả dùng chung (`tests/trinh_duyet_gia.js`) nay trả dữ liệu nhóm tua và bảng `nhom_truc`, thêm tuỳ chọn `xepLich` để đóng vai trưởng khoa không có quyền xếp lịch.

**Bài học:** lớp nghiệp vụ kiểm bằng node đủ cho luật, không đủ cho DOM. Màn mới có nút bấm phải có ít nhất một bài mở trên trình duyệt và bấm thật.

## 2.4.0 (14/12/2026)

**Thêm mới**
1. Khoa tự sửa nhóm tua trực. Trưởng khoa / điều dưỡng trưởng mở Lịch trực, bấm "Nhóm tua trực": xem, đổi tên, đổi người, thêm và xoá nhóm của ĐÚNG những vị trí trực thuộc khoa mình. Trước đây chỉ KHTH sửa được nên khoa đổi người trong tua là phải báo KHTH sửa hộ. KHTH và quản trị vẫn sửa được mọi vị trí. Sửa hay xoá nhóm KHÔNG đụng tới lịch đã công bố: nhóm chỉ là khuôn để xếp nhanh, lịch lưu từng người cụ thể.
2. Thêm 5 nhân viên vệ sinh (công ty Nano) vào danh bạ để phòng KHTH xếp được chỗ trực Giặt đồ; không cấp tài khoản đăng nhập.

**Thay đổi**
- Cờ mới ở hồ sơ người dùng đánh dấu người có trong danh bạ và lịch trực nhưng không cấp tài khoản (nhân viên nhà thầu). Bài kiểm đêm P4 chỉ còn đòi tài khoản với người có dùng app, nên thôi báo đỏ giả mỗi đêm. P4 hiện vẫn đỏ với chị Nguyễn Thị Kim Hằng — lỗi thật, chưa có số điện thoại.

**CSDL** (`supabase/sql/2.4.0_khoa_tu_sua_nhom_tua.sql`, `supabase/sql/2.3.1_nguoi_khong_dung_app.sql`)
- Hàm `duoc_sua_nhom(p_vi_tri)`; ba chính sách ghi của `nhom_truc` chuyển từ `duoc_xep()` sang hàm này.
- Trigger `tr_nhom_truc_kiem`: nhóm phải có tên, ít nhất một người, không quá số người một ca, không trùng người, không xếp người đã nghỉ hoặc đang để "không xếp trực". Không ép thành viên cùng khoa, vì KHTH vốn được xếp người khoa khác khi thiếu.
- Kiểm trên CSDL thật bằng khối `DO` (7 mục, tự lùi): đúng khoa sửa được, khoa khác bị chặn, nhân viên thường bị chặn, RLS chặn thật chứ không chỉ ẩn nút.
- Cờ `dung_app` trên `nguoi_dung`; `kiem_thu_pq` mục P4 sửa bằng cách lấy định nghĩa đang chạy rồi thay đúng hai chuỗi, không gõ lại thân hàm (gõ lại là cách dễ làm mất các mục P5–P13). Bản cũ lưu ở `sao_luu_ham_231`.

**Kiểm thử:** `lich_nghiep_vu` thêm 13 mục (ai sửa được vị trí nào, danh sách ứng viên, 5 luật kiểm nhóm). Toàn bộ các bộ đều đạt.

**Quay lại:** đưa main về 2.3.0 (84abe45); chạy mục HOÀN TÁC trong hai tệp SQL trên.

## 2.3.0 (14/12/2026)

**Thêm mới**
1. Tìm và lọc việc: ở "Danh sách việc theo năm" có ô tìm (tên việc, nội dung, tên người chủ trì hoặc người giao; nhập không dấu, nhiều từ thì khớp đủ các từ) và ô lọc tình trạng (Tất cả, Chưa hoàn thành, Quá hạn, Chờ xác nhận, Đề nghị gia hạn, Đã hoàn thành). Dòng đếm "Tìm thấy k/n việc". Điều kiện lọc giữ nguyên khi đổi năm.
2. Đề nghị gia hạn: người chủ trì (việc có hạn, đang mở, không tự giao) bấm "Đề nghị gia hạn" ở chi tiết việc, chọn hạn mới và ghi lý do. Người giao nhận thông báo, mở việc thấy thẻ đề nghị, bấm "Đồng ý gia hạn" (hạn tự đổi) hoặc "Không đồng ý" (phải ghi lý do). Người đề nghị được rút khi chưa duyệt. Mỗi việc chỉ một đề nghị chờ duyệt; các đề nghị cũ hiện kèm tình trạng. Việc có đề nghị chờ duyệt ghi "Đề nghị gia hạn" trên thẻ và trong bảng năm.

**Thay đổi: câu chữ theo văn phong phần mềm hành chính** (mọi màn, thông báo đẩy, câu báo lỗi)
- Bỏ xưng hô (tôi, bạn, anh/chị), bỏ emoji, bỏ gạch dài nối câu, bỏ khẩu ngữ (gõ, nhé, nhớ, "app").
- Tên gọi chính: Của tôi → Việc được giao; Tôi giao → Việc đã giao; Tên việc → Tên công việc; Người nhận → Người chủ trì; Hạn/Đến hạn → Hạn hoàn thành; Đang làm → Đang thực hiện; Đã đóng → Hoàn thành; Báo xong → Báo hoàn thành; Giao bởi → Người giao; Sức khỏe hệ thống → Tình trạng hệ thống.
- Đầu màn Việc ghi thứ, ngày thay cho lời chào.
- Có bài kiểm thử tĩnh `tests/cau_chu.test.js` chặn các mẫu trên quay lại.

**CSDL** (`supabase/sql/2.3.0_gia_han_cau_chu.sql`)
- Bảng mới `viec_gia_han` (RLS theo quyền xem việc), 3 hàm `viec_xin_gia_han`, `viec_huy_gia_han`, `viec_duyet_gia_han`; `viec_mo`, `viec_ds` trả thêm `gh`. Kiểm thử máy chủ A15.
- Câu chữ trong các hàm nhắc việc, nhắc lịch, nhắc vật tư, đổi trực, báo lỗi. Định nghĩa 25 hàm trước khi sửa lưu ở bảng `sao_luu_ham_230`.

**Quay lại:** đưa main về bản 2.2.1 (763d3b4); chạy mục HOÀN TÁC trong tệp SQL (khôi phục 25 hàm từ `sao_luu_ham_230`, xóa 3 hàm và bảng `viec_gia_han`). Bản 2.2.1 chạy được với máy chủ 2.3.0 nếu chỉ quay lại phần app.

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

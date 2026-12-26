-- RÀ KIỂM TRA NHẬP LIỆU PHÍA MÁY CHỦ (26/12/2026), CHỈ ĐỌC.
-- Chạy: psql -X -f tools/ra_soat_nhap.sql  (không -1, không ON_ERROR_STOP: câu nào lỗi cột thì bỏ qua câu đó)
set default_transaction_read_only = on;
\pset pager off
\echo ===== 1. Hàm ghi không có trong mã nguồn: các câu chặn trong thân hàm
select p.proname as ham, coalesce((select string_agg(m[1], ' / ') from regexp_matches(pg_get_functiondef(p.oid), 'raise exception\s+''([^'']{0,90})', 'gi') m), '(không chặn gì)') as cau_chan
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('luu_lich_cong_tac','vpp_sua_sl','vpp_thu_hoi','vpp_dat_gia','vpp_them_mon','duyet_thong_bao','cong_bo_lich_truc','luu_nguoi_dung','giao_viec','phat_thong_bao')
 order by 1;
\echo ===== 1b. Toàn văn luu_lich_cong_tac
select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'luu_lich_cong_tac';
\echo ===== 2. Ràng buộc (check, unique, exclude) và trigger
select c.relname as bang, k.conname as ten, k.contype as loai, pg_get_constraintdef(k.oid) as dinh_nghia
  from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and k.contype in ('c','u','x','p')
   and c.relname in ('lich_truc_ky','lich_truc','lich_cong_tac','lich_cong_tac_tp','lich_cong_tac_khoa','viec','vpp_dang_ky','vpp_dang_ky_ct','thong_bao','thong_bao_nguoi_nhan','nguoi_dung','bang_cong_lam_them','loai_viec','nhom_truc','kh_dong','van_ban_nhap')
 order by 1, 2;
select c.relname as bang, t.tgname as trigger, p.proname as ham
  from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_proc p on p.oid = t.tgfoid join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and not t.tgisinternal
   and c.relname in ('lich_truc_ky','lich_truc','lich_cong_tac','viec','vpp_dang_ky','vpp_dang_ky_ct','thong_bao','thong_bao_nguoi_nhan','nguoi_dung','loai_viec','nhom_truc')
 order by 1, 2;
\echo ===== 3. Chính sách ghi (toàn văn)
select tablename as bang, policyname as ten, cmd as lenh, array_to_string(roles, ',') as vai,
       regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g') as dieu_kien, regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g') as kiem_ghi
  from pg_policies where schemaname = 'public' and cmd in ('INSERT','UPDATE','DELETE','ALL')
   and tablename in ('lich_truc_ky','lich_cong_tac','lich_cong_tac_tp','lich_cong_tac_khoa','viec','vpp_dang_ky','vpp_dang_ky_ct','thong_bao','thong_bao_nguoi_nhan','loai_viec','nhom_truc')
 order by 1, 3, 2;
\echo ===== 4. Kho tệp: giới hạn cỡ và loại tệp
select id, public, file_size_limit, allowed_mime_types from storage.buckets order by 1;
\echo ===== 5. Dữ liệu hiện có lệch (chỉ đếm)
select 'kỳ lịch trực đến ngày trước từ ngày: ' || count(*) from lich_truc_ky where den_ngay < tu_ngay;
select 'cặp kỳ lịch trực chồng ngày: ' || count(*) from lich_truc_ky a join lich_truc_ky b on a.id < b.id and a.tu_ngay <= b.den_ngay and b.tu_ngay <= a.den_ngay;
select 'ca trực rơi vào ngày nghỉ đã duyệt: ' || count(*) from lich_truc l join don_nghi d on d.nguoi_nghi = l.nguoi_id and d.trang_thai = 'da_duyet' and l.ngay between d.tu_ngay and d.den_ngay;
select 'ca trực từ hôm nay của người đã nghỉ việc: ' || count(*) from lich_truc l join nguoi_dung n on n.id = l.nguoi_id where not n.hoat_dong and l.ngay >= current_date;
select 'ca trực từ hôm nay của người không tham gia trực: ' || count(*) from lich_truc l join nguoi_dung n on n.id = l.nguoi_id where n.khong_truc and l.ngay >= current_date;
select 'một người hai ô cùng ngày (theo cặp vị trí): ' || coalesce(string_agg(vt || ' x' || so, ', '), '0') from (select string_agg(vi_tri_id::text, '+' order by vi_tri_id) vt, count(*) over (partition by string_agg(vi_tri_id::text, '+' order by vi_tri_id)) so from lich_truc group by ngay, nguoi_id having count(*) > 1) x;
select 'lịch công tác giờ kết thúc không sau giờ bắt đầu: ' || count(*) from lich_cong_tac where gio_kt is not null and gio_bd is not null and gio_kt <= gio_bd;
select 'lịch công tác nội dung trống: ' || count(*) from lich_cong_tac where coalesce(btrim(noi_dung), '') = '';
select 'việc có hạn trước lúc giao: ' || count(*) from viec where han < tao_luc;
select 'việc không có hạn (chưa hủy): ' || count(*) from viec where han is null and trang_thai <> 'huy';
select 'đơn vật tư theo trạng thái: ' || string_agg(trang_thai || '=' || so, ', ') from (select trang_thai, count(*) so from vpp_dang_ky group by 1) x;
select 'người dùng trùng mã nhân viên: ' || count(*) from (select ma_nv from nguoi_dung where coalesce(ma_nv, '') <> '' group by 1 having count(*) > 1) x;
select 'số điện thoại không đủ 9-11 chữ số: ' || count(*) from nguoi_dung where so_dien_thoai is not null and so_dien_thoai !~ '^[0-9]{9,11}$';
select 'làm thêm giờ ở ngày có ca trực: ' || count(*) from bang_cong_lam_them t join bang_cong b on b.id = t.bang_cong_id join lich_truc l on l.nguoi_id = t.nguoi_id and l.ngay = t.ngay where coalesce(t.so_gio, 0) > 0;

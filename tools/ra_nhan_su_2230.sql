-- Rà chỉ đọc cho 2.23.0: đổi nhân sự (anh Linh 29/12) và quyền phát thông báo. Không ghi gì.
\pset pager off
\set v_ai '(select * from nguoi_dung where ho_ten in (\'Võ Minh Hoàng\',\'Hà Huy Thành\',\'Trần Thanh Nam\',\'Trương Xuân Bách\',\'Trần Thị Quỳnh Anh\',\'Nguyễn Thị Kim Chi\'))'
\echo ===== 1. Sáu người đổi: hồ sơ hiện tại
select n.ho_ten, k.ten khoa, n.chuc_danh_ma, c.ten chuc_danh, c.la_truong_bo_phan truong_bp, n.chuc_vu, n.hoat_dong, n.auth_id is not null co_tk, n.khong_truc
  from :v_ai n left join khoa_phong k on k.id = n.khoa_phong_id left join dm_chuc_danh c on c.ma = n.chuc_danh_ma order by 1;
\echo ===== 2. Quyền cấp riêng của sáu người
select n.ho_ten, r.quyen_ma, k.ten khoa_pv, r.duoc_cap, r.ket_thuc_luc from nguoi_dung_quyen r join :v_ai n on n.id = r.nguoi_dung_id
  left join khoa_phong k on k.id = r.khoa_phong_id order by 1, 2;
\echo ===== 3. Lịch trực từ hôm nay của sáu người
select n.ho_ten, l.ngay, v.ten vi_tri, l.thu_tu from lich_truc l join :v_ai n on n.id = l.nguoi_id join vi_tri_truc v on v.id = l.vi_tri_id
 where l.ngay >= current_date order by 1, 2;
\echo ===== 4. Việc chưa xong liên quan sáu người
select n.ho_ten, case when v.nguoi_nhan = n.id then 'nhận' else 'giao' end vai, v.trang_thai, count(*)
  from viec v join :v_ai n on n.id in (v.nguoi_nhan, v.nguoi_giao) where v.trang_thai not in ('da_dong','huy') group by 1, 2, 3 order by 1;
\echo ===== 5. Đơn nghỉ, đổi trực đang chờ
select 'don_nghi' loai, n.ho_ten, d.trang_thai, d.tu_ngay from don_nghi d join :v_ai n on n.id in (d.nguoi_nghi, d.nguoi_lap)
 where d.trang_thai in ('cho_truong','cho_khth');
select 'doi_truc' loai, to_jsonb(d) from doi_truc d where d.tao_luc >= current_date - 45
   and to_jsonb(d)::text ~ (select string_agg(id::text, '|') from :v_ai x) and coalesce(to_jsonb(d)->>'trang_thai','') not in ('da_duyet','tu_choi','huy');
\echo ===== 6. Bảng công tháng 12 của sáu người
select n.ho_ten, k.ten bang_khoa, b.trang_thai, count(o.*) so_o from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id
  join :v_ai n on n.id = o.nguoi_id join khoa_phong k on k.id = b.khoa_phong_id where b.thang = '2026-12-01' group by 1, 2, 3 order by 1;
\echo ===== 7. Người hoạt động ở BGĐ, KHTH, TCHC, TCKT, khoa Dược: chức danh, có trưởng bộ phận không
select k.ten khoa, n.ho_ten, n.chuc_danh_ma, c.ten chuc_danh, c.la_truong_bo_phan truong_bp
  from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id left join dm_chuc_danh c on c.ma = n.chuc_danh_ma
 where n.hoat_dong and k.ten in ('BAN GIÁM ĐỐC','PHÒNG KHTH','PHÒNG TCHC','PHÒNG TCKT','KHOA DƯỢC') order by 1, c.la_truong_bo_phan desc nulls last, 2;
\echo ===== 8. Ai đang có quyền KHTH xác nhận / Điều chỉnh ca trực / Xếp lịch trực
select q.quyen_ma, n.ho_ten, k.ten khoa_pv, q.duoc_cap from nguoi_dung_quyen q join nguoi_dung n on n.id = q.nguoi_dung_id
  left join khoa_phong k on k.id = q.khoa_phong_id
 where n.hoat_dong and q.ket_thuc_luc is null and q.quyen_ma in ('xep_lich_truc','dieu_chinh_truc','toan_vien','quan_tri') order by 1, 2;
select ma, ten from dm_chuc_danh where la_truong_bo_phan order by ma;

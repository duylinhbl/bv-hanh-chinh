-- Rà chỉ đọc: ai thêm, sửa, xóa được lịch công tác (anh Linh 29/12: chỉ anh và Thảo được thêm).
\pset pager off
\echo ===== 1. Toàn văn các hàm ghi hoặc trả quyền lịch công tác
select p.oid::regprocedure as ham, p.prosecdef as quyen_chu, has_function_privilege('authenticated', p.oid, 'execute') as nguoi_dn_goi_duoc
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and (p.proname in ('luu_lich_cong_tac','lich_ct_mo','xem_lich_ct','duoc_phat','tu_phat_duoc')
        or (p.prosrc ~* '(insert into|update|delete from)\s+(public\.)?lich_cong_tac' ))
 order by 1;
select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and (p.proname in ('luu_lich_cong_tac','lich_ct_mo','duoc_phat')
        or (p.prosrc ~* '(insert into|update|delete from)\s+(public\.)?lich_cong_tac' and p.proname not like 'kiem_thu%'));
\echo ===== 2. Quy tắc dữ liệu (RLS) và quyền bảng
select tablename, policyname, cmd, roles, qual, with_check from pg_policies
 where schemaname = 'public' and tablename in ('lich_cong_tac','lich_cong_tac_tp','lich_cong_tac_khoa') order by 1, 3, 2;
select c.relname, c.relrowsecurity as rls_bat, has_table_privilege('authenticated', c.oid, 'INSERT') as ins,
       has_table_privilege('authenticated', c.oid, 'UPDATE') as upd, has_table_privilege('authenticated', c.oid, 'DELETE') as del
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relname in ('lich_cong_tac','lich_cong_tac_tp','lich_cong_tac_khoa');
select tgrelid::regclass, tgname, tgfoid::regproc from pg_trigger where not tgisinternal and tgrelid in
  ('public.lich_cong_tac'::regclass, 'public.lich_cong_tac_tp'::regclass, 'public.lich_cong_tac_khoa'::regclass);
\echo ===== 3. Người đang hoạt động có quyền Thêm lịch (duoc_phat: quyền toan_vien hoặc đơn vị được phát thông báo) hoặc quản trị
select n.ho_ten, k.ten as khoa, co_quyen_cua(n.id, 'toan_vien') as toan_vien, coalesce(k.duoc_phat_thong_bao, false) as don_vi_phat,
       co_quyen_cua(n.id, 'quan_tri') as quan_tri, n.auth_id is not null as co_tk
  from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
 where n.hoat_dong and (co_quyen_cua(n.id, 'toan_vien') or coalesce(k.duoc_phat_thong_bao, false) or co_quyen_cua(n.id, 'quan_tri'))
 order by k.ten, n.ho_ten;
\echo ===== 4. Lịch công tác theo người tạo (toàn bộ, kể cả đã hủy)
select coalesce(n.ho_ten, '(không rõ: ' || l.nguoi_tao || ')') as nguoi_tao, k.ten as khoa, count(*) as so_lich,
       count(*) filter (where not l.huy) as con_hieu_luc, min(l.ngay) as tu_ngay, max(l.ngay) as den_ngay
  from lich_cong_tac l left join nguoi_dung n on n.id = l.nguoi_tao left join khoa_phong k on k.id = n.khoa_phong_id
 group by 1, 2 order by 3 desc;
\echo ===== 5. Cột của bảng lich_cong_tac (để biết rieng_tu, nguoi_tao)
select column_name, data_type, column_default from information_schema.columns
 where table_schema = 'public' and table_name = 'lich_cong_tac' order by ordinal_position;

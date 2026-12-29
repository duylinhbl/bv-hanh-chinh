-- Rà chỉ đọc cho 2.23.0 (phát thông báo, lịch công tác). Không ghi gì.
\pset pager off
\pset format unaligned
\echo ===== 1. Hàm có nhắc quyền phát / cờ phát của khoa / duoc_phat / pham_vi_phat / tu_phat_duoc
select p.oid::regprocedure, p.prosecdef, has_function_privilege('authenticated', p.oid, 'execute') goi_duoc
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prosrc ~ '(duoc_phat_thong_bao|duoc_phat\s*\(|pham_vi_phat\s*\(|tu_phat_duoc\s*\(|duyet_duoc_tin_cua\s*\(|ds_nguoi_duyet\s*\()'
 order by 1;
\echo ===== 2. Toàn văn các hàm đó
select '---- ' || p.oid::regprocedure || E'\n' || pg_get_functiondef(p.oid)
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and (p.prosrc ~ '(duoc_phat_thong_bao|duoc_phat\s*\(|pham_vi_phat\s*\(|tu_phat_duoc\s*\(|duyet_duoc_tin_cua\s*\(|ds_nguoi_duyet\s*\()'
        or p.proname in ('xem_lich_ct','la_nhan_tb_khoa','nguoi_nhan_thong_bao','pham_vi_phat','duoc_phat','tu_phat_duoc','la_toan_vien','co_quyen'))
   and p.proname not like 'kiem_thu%' order by p.proname;
\echo ===== 3. Chức danh, quyền mặc định theo chức danh
select c.ma, c.ten, c.la_truong_bo_phan, string_agg(q.quyen_ma, ',' order by q.quyen_ma) quyen
  from dm_chuc_danh c left join chuc_danh_quyen q on q.chuc_danh_ma = c.ma group by 1, 2, 3 order by 1;
\echo ===== 4. Danh mục quyền
select ma, ten, theo_khoa, thu_tu, phan_he_ma from dm_quyen order by thu_tu, ma;
\echo ===== 5. Cột bảng dm_quyen, nguoi_dung_quyen, thong_bao
select table_name, column_name, data_type, column_default, is_nullable from information_schema.columns
 where table_schema = 'public' and table_name in ('dm_quyen','nguoi_dung_quyen','chuc_danh_quyen','thong_bao') order by 1, ordinal_position;
\echo ===== 6. Khoa được phát thông báo, người có chức danh điều dưỡng trưởng
select ten, duoc_phat_thong_bao from khoa_phong where duoc_phat_thong_bao;
select k.ten, n.ho_ten, n.chuc_danh_ma from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
 where n.hoat_dong and n.chuc_danh_ma ~ 'dieu_duong' order by 1, 2;
\echo ===== 7. Cột cờ khoa được dùng ở đâu ngoài hàm (view, quy tắc RLS)
select schemaname, tablename, policyname, qual, with_check from pg_policies
 where coalesce(qual,'') || coalesce(with_check,'') ~ '(duoc_phat|pham_vi_phat|tu_phat_duoc|them_lich)';
select c.relname, pg_get_viewdef(c.oid) from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'v' and pg_get_viewdef(c.oid) ~ 'duoc_phat';
\echo ===== 8. Quy tắc trên thong_bao và thong_bao_nguoi_nhan, thong_bao_pham_vi
select tablename, policyname, cmd, qual, with_check from pg_policies
 where schemaname = 'public' and tablename in ('thong_bao','thong_bao_nguoi_nhan','thong_bao_pham_vi') order by 1, 3, 2;

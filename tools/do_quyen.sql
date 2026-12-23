-- RÀ PHÂN QUYỀN TOÀN APP (2.19.0), CHỈ ĐỌC: ai thấy gì. Chạy: psql -X -v ON_ERROR_STOP=1 -f tools/do_quyen.sql (giao dịch chỉ đọc).
-- In: bảng chưa bật RLS; chính sách RLS từng bảng; view và quyền đọc; hàm security definer cho người đăng nhập/khách;
-- quyền cấp cho khách (anon); kho tệp; bảng phát realtime; danh mục quyền và người đang giữ.
set default_transaction_read_only = on;
begin read only;
\pset pager off
\echo ===== 1. Bảng public chưa bật RLS
select c.relname as bang from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1;
\echo ===== 2. Bảng bật RLS mà không có chính sách nào (không ai đọc được qua API)
select c.relname as bang from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
   and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) order by 1;
\echo ===== 3. Chính sách RLS (bảng, lệnh, vai, điều kiện)
select tablename as bang, policyname as ten, cmd as lenh, array_to_string(roles, ',') as vai,
       left(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g'), 220) as dieu_kien,
       left(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g'), 120) as kiem_ghi
  from pg_policies where schemaname = 'public' order by 1, 3, 2;
\echo ===== 4. Chính sách cho mọi người đăng nhập đọc hết (điều kiện true)
select tablename as bang, policyname as ten, cmd as lenh from pg_policies
 where schemaname = 'public' and cmd in ('SELECT', 'ALL') and btrim(coalesce(qual, '')) in ('true', '(true)') order by 1;
\echo ===== 5. View public: chạy quyền người gọi hay quyền chủ, ai được đọc
select c.relname as view_ten, coalesce((select 'invoker' from unnest(c.reloptions) o where o like 'security_invoker=%true%'), 'CHỦ (bỏ qua RLS)') as chay_quyen,
       has_table_privilege('authenticated', c.oid, 'select') as dang_nhap_doc, has_table_privilege('anon', c.oid, 'select') as khach_doc
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('v', 'm') order by 1;
\echo ===== 6. Bảng, view khách (anon) đọc hoặc ghi được
select c.relname as ten, c.relkind as loai,
       has_table_privilege('anon', c.oid, 'select') as doc, has_table_privilege('anon', c.oid, 'insert') as them,
       has_table_privilege('anon', c.oid, 'update') as sua, has_table_privilege('anon', c.oid, 'delete') as xoa
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind in ('r', 'v', 'm')
   and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))
 order by 1;
\echo ===== 7. Hàm security definer gọi được bởi khách (anon)
select p.oid::regprocedure as ham from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute') order by 1;
\echo ===== 8. Hàm security definer người đăng nhập gọi được; có/không kiểm quyền trong thân hàm
select p.oid::regprocedure as ham,
       case when pg_get_functiondef(p.oid) ~* '(co_quyen|nd_hien_tai|auth\.uid|duoc_xem|la_lanh_dao|quyen_)' then 'có kiểm' else 'KHÔNG THẤY KIỂM' end as kiem
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute') order by 2 desc, 1;
\echo ===== 9. Kho tệp (bucket): công khai hay riêng, chính sách
select id as kho, public as cong_khai from storage.buckets order by 1;
select policyname as ten, cmd as lenh, array_to_string(roles, ',') as vai, left(regexp_replace(coalesce(qual, with_check, ''), '\s+', ' ', 'g'), 220) as dieu_kien
  from pg_policies where schemaname = 'storage' and tablename = 'objects' order by 1;
\echo ===== 10. Bảng phát realtime (người đăng nhập nghe được thay đổi theo RLS)
select tablename as bang from pg_publication_tables where pubname = 'supabase_realtime' order by 1;
\echo ===== 11. Quyền mặc định theo chức danh
select c.chuc_danh_ma, string_agg(c.quyen_ma, ', ' order by c.quyen_ma) as quyen from chuc_danh_quyen c group by 1 order by 1;
\echo ===== 11b. Quyền cấp riêng từng người (duoc_cap=false là thu lại; có khoa là chỉ trong khoa đó)
select x.quyen_ma, n.ho_ten, k2.ten as khoa_nguoi, case when x.duoc_cap then 'cấp' else 'THU LẠI' end as loai, k.ten as gioi_han_khoa
  from nguoi_dung_quyen x join nguoi_dung n on n.id = x.nguoi_dung_id left join khoa_phong k on k.id = x.khoa_phong_id
  left join khoa_phong k2 on k2.id = n.khoa_phong_id order by 1, 2;
\echo ===== 11c. Ai đang có từng quyền (tính cả chức danh, người đang dùng)
select q.ma, q.ten, count(n.id) as so_nguoi, left(string_agg(n.ho_ten, '; ' order by n.ho_ten), 600) as nguoi
  from dm_quyen q left join nguoi_dung n on n.hoat_dong and co_quyen_cua(n.id, q.ma)
 group by q.ma, q.ten order by q.ma;
\echo ===== 12. Người dùng theo chức danh, vai trò (đếm)
select coalesce(n.chuc_danh_ma, '-') as chuc_danh, coalesce(to_jsonb(n)->>'vai_tro', '-') as vai_tro, count(*) as so, count(*) filter (where n.hoat_dong) as dang_dung
  from nguoi_dung n group by 1, 2 order by 1, 2;
\echo ===== 13. Ban Giám đốc theo chức danh
select n.ho_ten, n.chuc_danh_ma, k.ten as khoa, n.hoat_dong from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
 where n.chuc_danh_ma in ('giam_doc', 'pho_giam_doc') order by 2, 1;
rollback;
\echo Xong. Không ghi gì.

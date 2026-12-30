-- RÀ SOÁT CSDL TOÀN APP (30/12/2026), CHỈ ĐỌC. Không ghi gì: giao dịch read only, cuối tệp rollback.
-- Chạy: psql -X -v ON_ERROR_STOP=1 -f tools/ra_soat_csdl.sql > ra_soat_csdl.txt
-- In: mọi bảng (số dòng thật, dung lượng, lượt đọc/ghi từ lần đặt lại thống kê, có ai tham chiếu);
-- tên lệch quy ước; khoá ngoại thiếu chỉ mục; bảng giống nhau; view; mọi chỗ kiểm quyền (hàm, RLS);
-- tên người hoặc mã cố định trong mã SQL; danh mục quyền và người giữ; định nghĩa các hàm quyền lõi.
-- Giao dịch: tạo vài view tạm (mất khi hết giao dịch) rồi chuyển sang chỉ đọc; cuối tệp rollback.
begin;
\pset pager off
\pset footer off
\pset format unaligned
\pset fieldsep ' | '
\pset null ''
set local statement_timeout = '120s';

-- Các schema của app (bỏ schema hệ thống của Supabase/Postgres)
create temp view _sch as
select n.oid, n.nspname from pg_namespace n
 where n.nspname not in ('pg_catalog','information_schema','pg_toast','auth','storage','realtime','_realtime','extensions',
   'graphql','graphql_public','pgsodium','pgsodium_masks','vault','net','cron','pgbouncer','_analytics','supabase_functions',
   'supabase_migrations','_supavisor','pgtle','topology','tiger','tiger_data')
   and n.nspname !~ '^pg_temp' and n.nspname !~ '^pg_toast';

-- Bảng của app
create temp view _bang as
select c.oid, s.nspname as sch, c.relname as bang, c.relrowsecurity as rls
  from pg_class c join _sch s on s.oid = c.relnamespace where c.relkind in ('r','p');

-- Mã nguồn: hàm, view, chính sách, chốt (để tìm ai tham chiếu bảng nào)
create temp view _ham as
select p.oid, s.nspname as sch, p.proname as ten, p.oid::regprocedure::text as ky, p.prosecdef as chu,
       replace(coalesce(p.prosrc,''), E'\r', '') as src,
       has_function_privilege('anon', p.oid, 'execute') as anon_goi,
       has_function_privilege('authenticated', p.oid, 'execute') as dn_goi
  from pg_proc p join _sch s on s.oid = p.pronamespace
 where p.prokind in ('f','p') and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');

create temp view _view as
select c.oid, s.nspname as sch, c.relname as ten, pg_get_viewdef(c.oid) as src,
       coalesce(c.reloptions,'{}') @> '{security_invoker=true}' as invoker
  from pg_class c join _sch s on s.oid = c.relnamespace where c.relkind in ('v','m');

create temp view _ct as
select schemaname as sch, tablename as bang, policyname as ten, cmd, array_to_string(roles, ',') as vai,
       coalesce(qual,'') || ' ' || coalesce(with_check,'') as src
  from pg_policies where schemaname in (select nspname from _sch);

set transaction read only;
\echo ===== 0. Tổng quan
select (select count(*) from _bang) as so_bang, (select count(*) from _view) as so_view, (select count(*) from _ham) as so_ham,
       (select count(*) from _ct) as so_chinh_sach, (select stats_reset::text from pg_stat_database where datname = current_database()) as thong_ke_tu,
       current_database() as csdl, version() as ban;
select sch, count(*) as so_bang from _bang group by 1 order by 1;

\echo ===== 1. Mọi bảng: dòng thật | dung lượng | đọc (seq+idx) | ghi (thêm/sửa/xoá) từ lần đặt lại thống kê | RLS | số chính sách | được tham chiếu bởi
with tham as (
  select b.oid,
    (select count(*) from _ham h where h.src ~* ('\m' || b.bang || '\M')) as so_ham,
    (select count(*) from _view v where v.src ~* ('\m' || b.bang || '\M')) as so_view,
    (select count(*) from _ct c where c.src ~* ('\m' || b.bang || '\M') and c.bang <> b.bang) as so_ct_khac,
    (select count(*) from pg_constraint f where f.contype = 'f' and f.confrelid = b.oid and f.conrelid <> b.oid) as fk_vao,
    (select count(*) from pg_constraint f where f.contype = 'f' and f.conrelid = b.oid) as fk_ra,
    (select count(*) from pg_trigger t where t.tgrelid = b.oid and not t.tgisinternal) as chot,
    (select count(*) from pg_publication_tables p where p.schemaname = b.sch and p.tablename = b.bang) as realtime
  from _bang b)
select b.sch || '.' || b.bang as bang,
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', b.sch, b.bang), false, true, '')))[1]::text::bigint as dong,
       pg_size_pretty(pg_total_relation_size(b.oid)) as dung_luong,
       coalesce(st.seq_scan,0) + coalesce(st.idx_scan,0) as luot_doc,
       coalesce(st.n_tup_ins,0) || '/' || coalesce(st.n_tup_upd,0) || '/' || coalesce(st.n_tup_del,0) as them_sua_xoa,
       case when b.rls then 'bật' else 'TẮT' end as rls,
       (select count(*) from pg_policies p where p.schemaname = b.sch and p.tablename = b.bang) as cs,
       t.so_ham as ham, t.so_view as view, t.so_ct_khac as cs_khac, t.fk_vao, t.fk_ra, t.chot, t.realtime as rt,
       has_table_privilege('authenticated', b.oid, 'select') as dn_doc,
       has_table_privilege('authenticated', b.oid, 'insert,update,delete') as dn_ghi,
       left(coalesce(obj_description(b.oid, 'pg_class'), ''), 60) as ghi_chu
  from _bang b join tham t on t.oid = b.oid left join pg_stat_user_tables st on st.relid = b.oid
 order by 1;

\echo ===== 1b. Bảng có vẻ bỏ: không hàm, không view, không chính sách bảng khác, không khoá ngoại trỏ vào (đối chiếu thêm với mã app)
select b.sch || '.' || b.bang as bang,
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', b.sch, b.bang), false, true, '')))[1]::text::bigint as dong,
       coalesce(st.seq_scan,0) + coalesce(st.idx_scan,0) as luot_doc, coalesce(st.n_tup_ins,0) + coalesce(st.n_tup_upd,0) + coalesce(st.n_tup_del,0) as luot_ghi
  from _bang b left join pg_stat_user_tables st on st.relid = b.oid
 where not exists (select 1 from _ham h where h.src ~* ('\m' || b.bang || '\M'))
   and not exists (select 1 from _view v where v.src ~* ('\m' || b.bang || '\M'))
   and not exists (select 1 from pg_constraint f where f.contype = 'f' and f.confrelid = b.oid and f.conrelid <> b.oid)
 order by 1;

\echo ===== 2. Cột của mọi bảng (tên:kiểu, * = not null, PK đánh dấu #)
select b.sch || '.' || b.bang as bang,
       string_agg(a.attname || ':' || format_type(a.atttypid, a.atttypmod)
                  || case when a.attnotnull then '*' else '' end
                  || case when exists (select 1 from pg_index i where i.indrelid = b.oid and i.indisprimary and a.attnum = any(i.indkey)) then '#' else '' end,
                  ', ' order by a.attnum) as cot
  from _bang b join pg_attribute a on a.attrelid = b.oid and a.attnum > 0 and not a.attisdropped
 group by 1 order by 1;

\echo ===== 3. Tên lệch quy ước (QUY_UOC mục 3)
with cot as (
  select b.oid, b.sch, b.bang, a.attname as cot, format_type(a.atttypid, a.atttypmod) as kieu, a.attnotnull as nn, a.atttypid
    from _bang b join pg_attribute a on a.attrelid = b.oid and a.attnum > 0 and not a.attisdropped)
select * from (
  select 'tên bảng' as loai, sch || '.' || bang as cho, '' as chi_tiet from _bang where bang !~ '^[a-z][a-z0-9_]*$'
  union all select 'bảng sao lưu còn sót', sch || '.' || bang, '' from _bang where bang ~ '^(sao_luu_|_bk|bk_|backup|tmp_|tam_)' or bang ~ '_(bk|backup|old|cu|tam)$'
  union all select 'tên cột', sch || '.' || bang, cot from cot where cot !~ '^[a-z][a-z0-9_]*$'
  union all select 'cột tiếng Anh', sch || '.' || bang, cot from cot where cot ~ '^(created|updated|deleted|user|name|title|status|type|note|email_verified|is_|has_)' or cot ~ '_(at|by|name|date|time)$'
  union all select 'nguoi_* không phải uuid', sch || '.' || bang, cot || ' ' || kieu from cot where cot ~ '^nguoi_' and atttypid <> 'uuid'::regtype and cot !~ '^nguoi_dung_id$'
  union all select 'thời điểm không _luc', sch || '.' || bang, cot from cot where atttypid = 'timestamptz'::regtype and cot !~ '(_luc$|^luc$)'
  union all select 'boolean để null được', sch || '.' || bang, cot from cot where atttypid = 'bool'::regtype and not nn
  union all select 'cột _id không khoá ngoại', sch || '.' || bang, cot from cot c
    where c.cot ~ '_id$' and c.cot not in ('auth_id', 'push_id', 'drive_id', 'file_id', 'iof_id', 'ioffice_id', 'ref_id')
      and not exists (select 1 from pg_constraint f join pg_attribute a on a.attrelid = f.conrelid and a.attnum = any(f.conkey)
                       where f.contype = 'f' and f.conrelid = c.oid and a.attname = c.cot)
  union all select 'nguoi_* uuid không khoá ngoại', sch || '.' || bang, cot from cot c
    where c.cot ~ '^nguoi_' and c.atttypid = 'uuid'::regtype
      and not exists (select 1 from pg_constraint f join pg_attribute a on a.attrelid = f.conrelid and a.attnum = any(f.conkey)
                       where f.contype = 'f' and f.conrelid = c.oid and a.attname = c.cot)
  union all select 'không khoá chính', sch || '.' || bang, '' from _bang b where not exists (select 1 from pg_index i where i.indrelid = b.oid and i.indisprimary)
) x order by 1, 2, 3;

\echo ===== 4. Khoá ngoại thiếu chỉ mục (xoá/sửa bảng cha sẽ quét cả bảng con)
select f.conrelid::regclass as bang, f.conname as khoa, pg_get_constraintdef(f.oid) as dinh_nghia
  from pg_constraint f join _bang b on b.oid = f.conrelid
 where f.contype = 'f'
   and not exists (select 1 from pg_index i where i.indrelid = f.conrelid
                     and (i.indkey::int2[])[0:array_length(f.conkey,1)-1] @> f.conkey and f.conkey @> (i.indkey::int2[])[0:array_length(f.conkey,1)-1])
 order by 1, 2;

\echo ===== 4b. Chỉ mục trùng nhau (cùng cột, cùng thứ tự)
select i1.indrelid::regclass as bang, i1.indexrelid::regclass as chi_muc_1, i2.indexrelid::regclass as chi_muc_2
  from pg_index i1 join pg_index i2 on i1.indrelid = i2.indrelid and i1.indexrelid < i2.indexrelid
   and i1.indkey::text = i2.indkey::text and coalesce(i1.indexprs::text,'') = coalesce(i2.indexprs::text,'') and coalesce(i1.indpred::text,'') = coalesce(i2.indpred::text,'')
  join _bang b on b.oid = i1.indrelid order by 1;

\echo ===== 5. Bảng giống nhau (trùng tên cột ≥ 60%, bỏ id, tao_luc, sua_luc, nguoi_tao, ghi_chu)
with c as (
  select b.oid, b.sch || '.' || b.bang as bang, a.attname
    from _bang b join pg_attribute a on a.attrelid = b.oid and a.attnum > 0 and not a.attisdropped
   where a.attname not in ('id','tao_luc','sua_luc','nguoi_tao','nguoi_sua','ghi_chu','luc','hoat_dong','thu_tu','ten','ma')
     and b.bang !~ '^sao_luu_'),
n as (select oid, bang, count(*) as so from c group by 1, 2),
chung as (select c1.oid as o1, c2.oid as o2, count(*) as so from c c1 join c c2 on c1.attname = c2.attname and c1.oid < c2.oid group by 1, 2)
select n1.bang as bang_1, n2.bang as bang_2, ch.so as cot_chung, n1.so as cot_1, n2.so as cot_2,
       round(ch.so::numeric / (n1.so + n2.so - ch.so), 2) as ty_le
  from chung ch join n n1 on n1.oid = ch.o1 join n n2 on n2.oid = ch.o2
 where ch.so >= 3 and ch.so::numeric / (n1.so + n2.so - ch.so) >= 0.6 order by ty_le desc, 1;

\echo ===== 6. View: chạy quyền ai, ai đọc được, đọc bảng nào
select v.sch || '.' || v.ten as view_ten, case when v.invoker then 'người gọi' else 'CHỦ (bỏ qua RLS)' end as chay_quyen,
       has_table_privilege('authenticated', v.oid, 'select') as dn_doc, has_table_privilege('anon', v.oid, 'select') as khach_doc,
       (select string_agg(distinct d.refobjid::regclass::text, ', ') from pg_rewrite r join pg_depend d on d.objid = r.oid and d.refobjid <> v.oid
          join pg_class rc on rc.oid = d.refobjid and rc.relkind in ('r','p','v','m') where r.ev_class = v.oid) as doc_tu
  from _view v order by 1;

\echo ===== 7. Danh mục phân hệ, quyền, chức danh
select * from dm_phan_he order by 1;
select q.* from dm_quyen q order by q.phan_he_ma, q.thu_tu nulls last, q.ma;
select * from dm_chuc_danh order by 1;
select c.chuc_danh_ma, string_agg(c.quyen_ma, ', ' order by c.quyen_ma) as quyen_mac_dinh from chuc_danh_quyen c group by 1 order by 1;

\echo ===== 7b. Quyền cấp riêng đang hiệu lực (duoc_cap=false là thu lại; có khoa là chỉ trong khoa đó)
select x.quyen_ma, n.ho_ten, k2.ten as khoa_nguoi, case when x.duoc_cap then 'cấp' else 'THU LẠI' end as loai, k.ten as gioi_han_khoa
  from nguoi_dung_quyen x join nguoi_dung n on n.id = x.nguoi_dung_id left join khoa_phong k on k.id = x.khoa_phong_id
  left join khoa_phong k2 on k2.id = n.khoa_phong_id
 where coalesce((to_jsonb(x)->>'ket_thuc_luc'), '') = '' order by 1, 2;

\echo ===== 7c. Ai đang có từng quyền (tính cả chức danh, người đang dùng)
select q.ma, q.ten, count(n.id) as so_nguoi, left(string_agg(n.ho_ten, '; ' order by n.ho_ten), 500) as nguoi
  from dm_quyen q left join nguoi_dung n on n.hoat_dong and co_quyen_cua(n.id, q.ma) group by q.ma, q.ten order by q.ma;

\echo ===== 7d. Người dùng theo chức danh và vai_tro (cột cũ)
select coalesce(n.chuc_danh_ma, '-') as chuc_danh, coalesce(to_jsonb(n)->>'vai_tro', '-') as vai_tro, count(*) as so,
       count(*) filter (where n.hoat_dong) as dang_dung, count(*) filter (where n.hoat_dong and n.auth_id is not null) as co_tk
  from nguoi_dung n group by 1, 2 order by 1, 2;

\echo ===== 7e. Cột trên nguoi_dung và khoa_phong có vẻ là cờ quyền (la_, duoc_, co_, vai, quyen, chuc)
select a.attrelid::regclass as bang, a.attname as cot, format_type(a.atttypid, a.atttypmod) as kieu,
       (select count(*) from _ham h where h.src ~ ('\m' || a.attname || '\M')) as so_ham_doc,
       (select count(*) from _ct c where c.src ~ ('\m' || a.attname || '\M')) as so_cs_doc
  from pg_attribute a where a.attrelid in ('public.nguoi_dung'::regclass, 'public.khoa_phong'::regclass)
   and a.attnum > 0 and not a.attisdropped and a.attname ~ '^(la_|duoc_|co_|vai|quyen|chuc|nhan_|phat_|xem_|nhom)'
 order by 1, 2;
select 'khoa_phong.' || a.attname as co, string_agg(k.ten, '; ' order by k.ten) as khoa_bat
  from pg_attribute a cross join lateral (select k.ten from khoa_phong k where (to_jsonb(k)->>a.attname) = 'true') k
 where a.attrelid = 'public.khoa_phong'::regclass and a.attnum > 0 and not a.attisdropped and a.atttypid = 'bool'::regtype
 group by 1 order by 1;

\echo ===== 8. Hàm kiểm quyền lõi (tên như co_quyen, la_, duoc_, quyen_, nd_, toi_, pham_vi, nguoi_goi): định nghĩa đầy đủ
select h.ky, case when h.chu then 'CHỦ' else 'người gọi' end as chay, h.anon_goi, h.dn_goi, h.src
  from _ham h where h.sch = 'public'
   and h.ten ~ '^(co_quyen|la_|duoc_|quyen_|nd_hien_tai|nd_ho_so|toi_|pham_vi|nguoi_goi|khoa_cua|thuoc_khoa|vai_)' order by 1;

\echo ===== 9. Mọi hàm và chính sách: dùng cách kiểm quyền nào
-- co_quyen = bảng quyền mới; vai_tro = cột cũ; chuc_danh_ma = đọc chức danh thẳng; la_*/duoc_* = hàm riêng; co_khoa = cờ trên khoa_phong;
-- ho_ten = so tên người; uuid = mã cố định; auth.uid = so thẳng người đăng nhập
with nguon as (
  select 'hàm' as loai, h.sch || '.' || h.ten as ten, case when h.chu then 'CHỦ' else '' end as chu, h.anon_goi, h.src from _ham h
  union all select 'chính sách', c.sch || '.' || c.bang || '.' || c.ten || ' (' || c.cmd || ')', '', false, c.src from _ct c
  union all select 'view', v.sch || '.' || v.ten, case when v.invoker then '' else 'CHỦ' end, false, v.src from _view v),
tk as (
  select n.loai, n.ten, n.chu, n.anon_goi,
    array_remove(array[
      case when n.src ~ '\mco_quyen(_cua)?\s*\(' then 'co_quyen' end,
      case when n.src ~ '\mvai_tro\M' then 'vai_tro' end,
      case when n.src ~ '\mchuc_danh_ma\M' then 'chuc_danh_ma' end,
      case when n.src ~ '\mchuc_vu\M' then 'chuc_vu' end,
      case when n.src ~ '\mnguoi_dung_quyen\M|\mchuc_danh_quyen\M' then 'doc_thang_bang_quyen' end,
      case when n.src ~ '\mho_ten\s*(=|in|<>|ilike|like|~)' then 'SO_HO_TEN' end,
      case when n.src ~* '''[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}''' then 'UUID_CO_DINH' end,
      case when n.src ~ '\mauth\.uid\(\)' then 'auth.uid' end,
      case when n.src ~ '\mkhoa_phong\M' and n.src ~ '\mk\w*\.(duoc_|la_|co_|nhan_)\w+|\mkhoa_phong\.(duoc_|la_|co_|nhan_)\w+' then 'co_khoa' end,
      case when n.src ~ '''(TCHC|KHTH|TCKT|BGĐ|BAN GIÁM ĐỐC|PHÒNG [A-Z]+)''' then 'SO_TEN_KHOA' end
    ], null) as cach,
    (select string_agg(distinct m[1], ',') from regexp_matches(n.src, '\m((la|duoc)_[a-z0-9_]+)\s*\(', 'g') m) as ham_la_duoc
  from nguon n)
select loai, ten, chu, anon_goi, array_to_string(cach, ',') as cach_kiem, coalesce(ham_la_duoc, '') as goi_ham
  from tk where cardinality(cach) > 0 or ham_la_duoc is not null order by 1, 2;

\echo ===== 9b. Đếm: mỗi cách kiểm quyền xuất hiện ở bao nhiêu nơi
with nguon as (
  select h.src from _ham h where h.ten !~ '^kiem_thu' union all select c.src from _ct c union all select v.src from _view v)
select cach, count(*) as so_noi from (
  select unnest(array_remove(array[
      case when src ~ '\mco_quyen(_cua)?\s*\(' then 'co_quyen (bảng quyền)' end,
      case when src ~ '\mvai_tro\M' then 'vai_tro (cột cũ)' end,
      case when src ~ '\mchuc_danh_ma\M' then 'chuc_danh_ma (đọc thẳng)' end,
      case when src ~ '\mho_ten\s*(=|in|<>|ilike|like|~)' then 'so họ tên' end,
      case when src ~* '''[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}''' then 'uuid cố định' end,
      case when src ~ '''(TCHC|KHTH|TCKT|BGĐ|BAN GIÁM ĐỐC|PHÒNG [A-Z]+)''' then 'so tên khoa' end], null)) as cach from nguon) x
 group by 1 order by 2 desc;

\echo ===== 9c. Từng hàm la_/duoc_: được gọi ở bao nhiêu hàm, chính sách
select h.ten, h.ky, case when h.chu then 'CHỦ' else '' end as chu,
       (select count(*) from _ham g where g.oid <> h.oid and g.ten !~ '^kiem_thu' and g.src ~ ('\m' || h.ten || '\s*\(')) as so_ham_goi,
       (select count(*) from _ct c where c.src ~ ('\m' || h.ten || '\s*\(')) as so_cs_goi
  from _ham h where h.sch = 'public' and h.ten ~ '^(co_quyen|la_|duoc_|quyen_|toi_|pham_vi|nguoi_goi)' order by 1;

\echo ===== 9d. Chính sách RLS (rút gọn 160 ký tự)
select c.sch || '.' || c.bang as bang, c.ten, c.cmd, c.vai, left(regexp_replace(c.src, '\s+', ' ', 'g'), 160) as dieu_kien from _ct c order by 1, 3, 2;

\echo ===== 10. Họ tên, mã cố định viết trong mã SQL (tên người, uuid, tên khoa) và nơi viết
with nguon as (
  select 'hàm ' || h.sch || '.' || h.ten as noi, h.src from _ham h where h.ten !~ '^kiem_thu'
  union all select 'chính sách ' || c.bang || '.' || c.ten, c.src from _ct c
  union all select 'view ' || v.ten, v.src from _view v
  union all select 'ràng buộc ' || co.conrelid::regclass || '.' || co.conname, pg_get_constraintdef(co.oid)
    from pg_constraint co where co.contype = 'c' and co.connamespace in (select oid from _sch)),
lit as (
  select n.noi, m[1] as gia_tri from nguon n cross join lateral regexp_matches(n.src, '''([^'']{3,60})''', 'g') m)
select l.gia_tri, coalesce(nd.ho_ten, kp.ten, '') as la_ai, count(*) as so_noi, left(string_agg(distinct l.noi, '; '), 400) as o_dau
  from lit l
  left join nguoi_dung nd on nd.id::text = l.gia_tri or nd.ho_ten = l.gia_tri
  left join khoa_phong kp on kp.id::text = l.gia_tri or kp.ten = l.gia_tri
 where nd.id is not null or kp.id is not null
    or l.gia_tri ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 group by 1, 2 order by 2, 1;

\echo ===== 11. Hàm: số lượng theo cách chạy và ai gọi được
select case when chu then 'CHỦ (definer)' else 'người gọi' end as chay, anon_goi, dn_goi, count(*) from _ham where sch = 'public' group by 1, 2, 3 order by 1, 2, 3;
\echo ----- hàm khách (anon) gọi được
select ky, case when chu then 'CHỦ' else '' end as chu from _ham where anon_goi and sch = 'public' order by 1;
\echo ----- danh sách tên mọi hàm (để đối chiếu với mã trong kho)
select string_agg(ten, ' ' order by ten) from (select distinct ten from _ham where sch = 'public') x;

\echo ===== 12. Chốt (trigger)
select t.tgrelid::regclass as bang, t.tgname as chot, p.proname as ham
  from pg_trigger t join pg_proc p on p.oid = t.tgfoid join _bang b on b.oid = t.tgrelid where not t.tgisinternal order by 1, 2;

\echo ===== 13. Lịch chạy (pg_cron) nếu có
select to_regclass('cron.job') is not null as co_cron \gset
\if :co_cron
select jobid, schedule, left(command, 120) as lenh, active from cron.job order by 1;
\endif

rollback;
\echo Xong. Không ghi gì.

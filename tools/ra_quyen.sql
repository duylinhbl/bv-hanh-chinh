-- Rà chỉ đọc: chỗ chạy bằng quyền người đăng nhập mà đụng hàm người đăng nhập không được gọi.
with recursive bi_khoa as (
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.prokind='f' and not has_function_privilege('authenticated', p.oid, 'execute')),
ham as (
  select p.oid, p.proname, p.prosecdef, has_function_privilege('authenticated', p.oid, 'execute') as goi_duoc,
         replace(pg_get_functiondef(p.oid), E'\r','') as d
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind in ('f','p')),
-- hàm quyền người gọi đụng (trực tiếp hoặc qua hàm quyền người gọi khác) tới hàm bị khóa
cham(oid, duong) as (
  select h.oid, h.proname || ' → ' || k.proname from ham h join bi_khoa k on k.oid<>h.oid
   where not h.prosecdef and h.d ~ ('\m' || k.proname || '\s*\(')
  union
  select h.oid, h.proname || ' → ' || c.duong from ham h join ham g on g.oid<>h.oid and not g.prosecdef
    join cham c on c.oid=g.oid
   where not h.prosecdef and h.d ~ ('\m' || g.proname || '\s*\(') and length(c.duong) < 300)
select 'ham' as loai, c.duong from cham c join ham h on h.oid=c.oid where h.goi_duoc
union all
select 'chot', t.tgrelid::regclass || ': ' || c.duong from pg_trigger t join cham c on c.oid=t.tgfoid where not t.tgisinternal
union all
select 'quy_tac', pol.tablename || '.' || pol.policyname || ' → ' || k.proname from pg_policies pol join bi_khoa k
  on coalesce(pol.qual,'') || ' ' || coalesce(pol.with_check,'') ~ ('\m' || k.proname || '\s*\(') where pol.schemaname='public'
union all
select 'quy_tac', pol.tablename || '.' || pol.policyname || ' → ' || c.duong from pg_policies pol join ham h
  on not h.prosecdef and coalesce(pol.qual,'') || ' ' || coalesce(pol.with_check,'') ~ ('\m' || h.proname || '\s*\(')
  join cham c on c.oid=h.oid where pol.schemaname='public'
union all
select 'mac_dinh', a.adrelid::regclass || '.' || att.attname || ' → ' || k.proname from pg_attrdef a
  join pg_attribute att on att.attrelid=a.adrelid and att.attnum=a.adnum join bi_khoa k on pg_get_expr(a.adbin,a.adrelid) ~ ('\m' || k.proname || '\s*\(')
  join pg_class cl on cl.oid=a.adrelid join pg_namespace n on n.oid=cl.relnamespace where n.nspname='public'
union all
select 'rang_buoc', co.conrelid::regclass || '.' || co.conname || ' → ' || k.proname from pg_constraint co join bi_khoa k
  on co.contype='c' and pg_get_constraintdef(co.oid) ~ ('\m' || k.proname || '\s*\(') join pg_namespace n on n.oid=co.connamespace where n.nspname='public'
union all
select 'view', cl.relname || ' → ' || k.proname from pg_class cl join pg_namespace n on n.oid=cl.relnamespace and n.nspname='public'
  join bi_khoa k on cl.relkind='v' and coalesce(cl.reloptions,'{}') @> '{security_invoker=true}' and pg_get_viewdef(cl.oid) ~ ('\m' || k.proname || '\s*\(')
order by 1, 2;

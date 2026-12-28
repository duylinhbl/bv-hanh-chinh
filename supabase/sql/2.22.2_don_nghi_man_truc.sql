-- 2.22.2: vá màn Trực mất nút Nghỉ phép và danh sách đơn nghỉ (anh Linh 28/12: "Vá luôn").
-- Nguyên nhân: 2.18.1 (23/12) đổi lich_truc_mo sang gọi ds_duyet_don_nghi, hàm đã khóa với người đăng nhập; lich_truc_mo
-- chạy quyền người gọi nên mọi lượt gọi báo "permission denied for function ds_duyet_don_nghi". App lùi về cách hỏi lẻ
-- (không có đơn nghỉ) mà không ghi lỗi, nên không ai thấy. Rà toàn máy chủ ngày 28/12 (tools/ra_quyen.sql) chỉ còn chỗ này.
-- Sửa: hàm mới toi_duyet_don_nghi(khoa, người nghỉ) = người đăng nhập có phải người duyệt không (chạy quyền chủ, chỉ trả
-- đúng/sai cho chính mình); lich_truc_mo dùng hàm này. ds_duyet_don_nghi vẫn khóa. Luật duyệt không đổi.
-- Tự kiểm: rà lại toàn bộ (còn chỗ nào là dừng), thử thật lich_truc_mo bằng vai trưởng khoa và nhân viên.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.22.2_don_nghi_man_truc.sql (sau 2.22.1). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if not coalesce((select prosecdef from pg_proc where oid = to_regprocedure('public.tg_viec_han()')), false) then
    raise exception 'Chưa chạy 2.22.1. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2222') is not null then raise exception 'Đã có sao_luu_ham_2222: tệp này đã chạy rồi'; end if;
  if to_regprocedure('public.ds_duyet_don_nghi(uuid,uuid)') is null then raise exception 'Thiếu ds_duyet_don_nghi. Dừng lại'; end if;
  if position('h.id = any(ds_duyet_don_nghi(t.khoa_phong_id, t.nguoi_nghi))' in pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure)) = 0 then
    raise exception 'lich_truc_mo khác bản 2.18.1. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2222 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2222 enable row level security;
revoke all on public.sao_luu_ham_2222 from public, anon, authenticated;
insert into public.sao_luu_ham_2222(ham, dinh_nghia) values ('lich_truc_mo', pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure));

-- ===== Phần 2: hàm kiểm người duyệt cho chính người đăng nhập =====
create function public.toi_duyet_don_nghi(p_khoa uuid, p_nghi uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(nguoi_goi() = any(ds_duyet_don_nghi(p_khoa, p_nghi)), false)
$f$;
revoke all on function public.toi_duyet_don_nghi(uuid, uuid) from public, anon;
grant execute on function public.toi_duyet_don_nghi(uuid, uuid) to authenticated;

-- ===== Phần 3: lich_truc_mo dùng hàm mới =====
do $t$
declare v_d text := replace(pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure), E'\r', '');
begin
  execute replace(v_d, 'h.id = any(ds_duyet_don_nghi(t.khoa_phong_id, t.nguoi_nghi))', 'toi_duyet_don_nghi(t.khoa_phong_id, t.nguoi_nghi)');
end $t$;

-- ===== Phần 4: tự kiểm =====
do $k$
declare v_la text; v_tk record; v_nv record; v_j jsonb; v_b boolean;
begin
  if position('ds_duyet_don_nghi' in pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure)) > 0 then
    raise exception '2.22.2 lỗi: lich_truc_mo còn gọi ds_duyet_don_nghi'; end if;
  -- Rà lại toàn bộ (như tools/ra_quyen.sql): còn chỗ nào chạy quyền người đăng nhập mà đụng hàm bị khóa là dừng.
  select string_agg(x.loai || ': ' || x.duong, '; ') into v_la from (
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
  ) x;
  if v_la is not null then raise exception '2.22.2 lỗi: còn chỗ đụng hàm bị khóa: %', v_la; end if;
  -- Trưởng khoa đang hoạt động có người khác cùng khoa; nhân viên thường (không phải trưởng, không quản trị) của khoa đó.
  select n.id, n.auth_id, n.khoa_phong_id into v_tk from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id is not null and la_truong_bo_phan(n.id, n.khoa_phong_id)
     and exists (select 1 from nguoi_dung m where m.khoa_phong_id = n.khoa_phong_id and m.id <> n.id and m.hoat_dong
                  and m.auth_id is not null and not la_truong_bo_phan(m.id, n.khoa_phong_id) and not co_quyen_cua(m.id, 'quan_tri'))
   limit 1;
  if v_tk.id is null then raise exception '2.22.2 lỗi: không tìm được trưởng khoa để thử'; end if;
  select m.id, m.auth_id into v_nv from nguoi_dung m where m.khoa_phong_id = v_tk.khoa_phong_id and m.id <> v_tk.id and m.hoat_dong
     and m.auth_id is not null and not la_truong_bo_phan(m.id, v_tk.khoa_phong_id) and not co_quyen_cua(m.id, 'quan_tri') limit 1;
  begin
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_tk.auth_id, 'role', 'authenticated')::text, true);
    set local role authenticated;
    v_j := lich_truc_mo(current_date);
    if v_j is null or not (v_j ? 'don_nghi') or not (v_j ? 'nguoi') then raise exception '2.22.2 lỗi: lich_truc_mo của trưởng khoa thiếu dữ liệu'; end if;
    if not toi_duyet_don_nghi(v_tk.khoa_phong_id, v_nv.id) then raise exception '2.22.2 lỗi: trưởng khoa không duyệt được đơn của khoa mình'; end if;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nv.auth_id, 'role', 'authenticated')::text, true);
    v_j := lich_truc_mo(current_date);
    if v_j is null or not (v_j ? 'don_nghi') then raise exception '2.22.2 lỗi: lich_truc_mo của nhân viên thiếu dữ liệu'; end if;
    v_b := toi_duyet_don_nghi(v_tk.khoa_phong_id, v_tk.id);
    if v_b then raise exception '2.22.2 lỗi: nhân viên duyệt được đơn của trưởng khoa'; end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then null;
  end;
  perform set_config('request.jwt.claims', '', true);
  raise notice '2.22.2 Phần 4: đạt';
end $k$;

-- ===== HOÀN TÁC (chạy tay: psql -1 -v ON_ERROR_STOP=1) =====
-- do $h$ begin execute (select dinh_nghia from public.sao_luu_ham_2222 where ham = 'lich_truc_mo'); end $h$;
-- drop function public.toi_duyet_don_nghi(uuid, uuid); drop table public.sao_luu_ham_2222;

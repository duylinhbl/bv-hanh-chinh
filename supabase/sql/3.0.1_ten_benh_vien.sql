-- 3.0.1: TÊN BỆNH VIỆN. Anh Linh 30/12/2026: "Chữ đa khoa viết như này, ko phải Đa khoa" → "Bệnh viện đa khoa Cao su Dầu Tiếng".
-- Sửa câu mẫu soạn văn bản (bảng mau_van_ban, mọi cột chữ). Văn bản đã soạn, căn cứ trích từ văn bản cơ quan khác giữ nguyên.
-- Phần 2 chỉ đếm (không sửa) các bảng khác còn chữ "Bệnh viện Đa khoa" để anh xem.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.0.1_ten_benh_vien.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.mau_van_ban') is null then raise exception 'Không có bảng mau_van_ban. Dừng lại'; end if;
  if to_regclass('public.sao_luu_301') is not null then raise exception 'Đã có sao_luu_301: tệp này đã chạy rồi'; end if;
end $k$;

-- ===== Phần 1: sao lưu rồi sửa câu mẫu =====
create table public.sao_luu_301 (bang text not null, khoa text not null, dong jsonb not null, luc timestamptz not null default now(), primary key (bang, khoa));
alter table public.sao_luu_301 enable row level security;
revoke all on public.sao_luu_301 from public, anon, authenticated;
do $d$
declare c record; n int; v_tong int := 0; v_pk text;
begin
  select string_agg(quote_ident(a.attname), ' || ''|'' || ' order by a.attnum) into v_pk
    from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
   where i.indrelid = 'public.mau_van_ban'::regclass and i.indisprimary;
  if v_pk is null then raise exception 'mau_van_ban không có khoá chính'; end if;
  execute format('insert into public.sao_luu_301(bang, khoa, dong) select ''mau_van_ban'', (%s)::text, to_jsonb(t) from public.mau_van_ban t
                  where to_jsonb(t)::text like ''%%Bệnh viện Đa khoa%%''', v_pk);
  for c in select a.attname, format_type(a.atttypid, a.atttypmod) kieu from pg_attribute a
            where a.attrelid = 'public.mau_van_ban'::regclass and a.attnum > 0 and not a.attisdropped and a.atttypid in ('text'::regtype, 'jsonb'::regtype) loop
    if c.kieu = 'jsonb' then
      execute format('update public.mau_van_ban set %1$I = replace(%1$I::text, ''Bệnh viện Đa khoa'', ''Bệnh viện đa khoa'')::jsonb where %1$I::text like ''%%Bệnh viện Đa khoa%%''', c.attname);
    else
      execute format('update public.mau_van_ban set %1$I = replace(%1$I, ''Bệnh viện Đa khoa'', ''Bệnh viện đa khoa'') where %1$I like ''%%Bệnh viện Đa khoa%%''', c.attname);
    end if;
    get diagnostics n = row_count; v_tong := v_tong + n;
  end loop;
  if exists (select 1 from public.mau_van_ban t where to_jsonb(t)::text like '%Bệnh viện Đa khoa%') then raise exception 'Còn câu mẫu chưa sửa'; end if;
  raise notice '3.0.1: sửa % ô ở % câu mẫu', v_tong, (select count(*) from public.sao_luu_301);
end $d$;

-- ===== Phần 2: chỉ đếm chỗ khác còn chữ cũ (không sửa) =====
do $d$
declare r record; n bigint; v text := '';
begin
  for r in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace
            where s.nspname = 'public' and c.relkind = 'r' and c.relname not in ('mau_van_ban', 'sao_luu_301') loop
    execute format('select count(*) from public.%I t where to_jsonb(t)::text like ''%%Bệnh viện Đa khoa%%''', r.relname) into n;
    if n > 0 then v := v || r.relname || ' ' || n || '; '; end if;
  end loop;
  raise notice '3.0.1: bảng khác còn "Bệnh viện Đa khoa" (giữ nguyên): %', coalesce(nullif(v, ''), 'không có');
end $d$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- do $h$ declare r record; c record; v_pk text; begin
--   select string_agg(quote_ident(a.attname), ' || ''|'' || ' order by a.attnum) into v_pk from pg_index i
--     join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = 'public.mau_van_ban'::regclass and i.indisprimary;
--   for r in select khoa, dong from public.sao_luu_301 where bang = 'mau_van_ban' loop
--     for c in select a.attname, a.atttypid from pg_attribute a where a.attrelid = 'public.mau_van_ban'::regclass and a.attnum > 0 and not a.attisdropped
--               and a.atttypid in ('text'::regtype, 'jsonb'::regtype) loop
--       execute format('update public.mau_van_ban set %1$I = %2$s where (%3$s)::text = $2', c.attname,
--         case when c.atttypid = 'jsonb'::regtype then '$1->' || quote_literal(c.attname) else '$1->>' || quote_literal(c.attname) end, v_pk) using r.dong, r.khoa;
--     end loop;
--   end loop; end $h$;
-- drop table public.sao_luu_301;

-- 3.0.2: NGÀY LỄ KHÔNG NHẬP TRÙNG. Anh Linh 30/12/2026: "validate ngày lễ trong năm nhé, ai nhập rồi nhập lại báo trùng, cho tui với thảo coi với để biết đường mà nhập".
-- ngay_le_luu: ngày đã có thì báo "Ngày lễ đã có", không ghi đè (muốn đổi tên thì xóa rồi thêm lại).
-- ngay_le_ds: trả thêm người nhập và lúc nhập để người có quyền Ngày lễ thấy ai đã nhập.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.0.2_ngay_le_trung.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.sao_luu_302') is not null then raise exception 'Đã có sao_luu_302: tệp này đã chạy rồi'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_302 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_302 enable row level security;
revoke all on public.sao_luu_302 from public, anon, authenticated;
insert into public.sao_luu_302(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.ngay_le_luu(date,text,boolean)'::regprocedure, 'public.ngay_le_ds(integer)'::regprocedure);

-- ===== Phần 2: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;
select pg_temp._thay('public.ngay_le_luu(date,text,boolean)'::regprocedure,
  $s$insert into dm_ngay_le(ngay, ten, nguoi_nhap) values (p_ngay, trim(p_ten), (select id from nd_hien_tai()))
    on conflict (ngay) do update set ten = excluded.ten, nguoi_nhap = excluded.nguoi_nhap;$s$,
  $s$if exists (select 1 from dm_ngay_le where ngay = p_ngay) then raise exception 'Ngày lễ đã có'; end if;   -- 3.0.2: không ghi đè
    insert into dm_ngay_le(ngay, ten, nguoi_nhap) values (p_ngay, trim(p_ten), (select id from nd_hien_tai()));$s$);
select pg_temp._thay('public.ngay_le_ds(integer)'::regprocedure,
  $s$jsonb_agg(jsonb_build_object('ngay', ngay, 'ten', ten) order by ngay) from dm_ngay_le$s$,
  $s$jsonb_agg(jsonb_build_object('ngay', l.ngay, 'ten', l.ten, 'nguoi', n.ho_ten, 'luc', l.tao_luc) order by l.ngay)
                   from dm_ngay_le l left join nguoi_dung n on n.id = l.nguoi_nhap$s$);

-- ===== Phần 3: kiểm =====
do $t$ begin
  if pg_get_functiondef('public.ngay_le_luu(date,text,boolean)'::regprocedure) not like '%Ngày lễ đã có%'
     or pg_get_functiondef('public.ngay_le_luu(date,text,boolean)'::regprocedure) like '%on conflict%' then raise exception 'sai: ngay_le_luu'; end if;
  if pg_get_functiondef('public.ngay_le_ds(integer)'::regprocedure) not like '%''nguoi'', n.ho_ten%' then raise exception 'sai: ngay_le_ds'; end if;
  perform public.ngay_le_ds(2027);
  raise notice '3.0.2 ngày lễ: đạt (% ngày lễ năm 2027 đã nhập)', (select count(*) from public.dm_ngay_le where extract(year from ngay) = 2027);
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_302 loop execute r.dinh_nghia; end loop;
-- end $h$;
-- drop table public.sao_luu_302;

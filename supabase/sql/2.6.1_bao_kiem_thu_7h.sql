-- 2.6.1: kiểm thử vẫn chạy 03:30 đêm, kết quả báo cho quản trị lúc 07:00 sáng (giờ VN).
-- Anh Linh 15/12 lúc 06:48: "Người làm gì mà 3h sáng đổ chuông ầm ầm kêu tui dậy vậy?", đồng ý đề xuất dời thông báo tới 7:00.
-- kiem_thu_va_bao(): chỉ chạy và ghi kiem_thu_log, không gửi thông báo.
-- bao_kiem_thu(): cron 'bao-kiem-thu-sang' 00:00 UTC = 07:00 VN; lấy đợt kiểm thử mới nhất trong 24 giờ,
--   có lỗi và danh sách lỗi khác đợt trước thì báo người có quyền Quản trị (như cách cũ, chỉ đổi giờ gửi).
-- HOÀN TÁC ở cuối tệp.

-- ===== Sao lưu định nghĩa hàm sẽ thay =====
create table if not exists public.sao_luu_ham_261 (
  id bigint generated always as identity primary key,
  ten text not null,
  dinh_nghia text not null,
  luu_luc timestamptz not null default now()
);
revoke all on public.sao_luu_ham_261 from anon, authenticated;
alter table public.sao_luu_ham_261 enable row level security;
insert into public.sao_luu_ham_261(ten, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid)
from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('kiem_thu', 'kiem_thu_va_bao');

-- ===== Chạy kiểm thử đêm: chỉ ghi nhật ký =====
create or replace function public.kiem_thu_va_bao()
returns jsonb language plpgsql set search_path to 'public' as $function$
declare v_dot uuid := gen_random_uuid(); r record; v_tong int := 0; v_hong int := 0;
begin
  for r in select * from public.kiem_thu()
           union all select * from public.kiem_thu_them()
           union all select * from public.kiem_thu_sl()
           union all select * from public.kiem_thu_thuoc()
           union all select * from public.kiem_thu_vpp()
           union all select * from public.kiem_thu_pq()
           union all select * from public.kiem_thu_loi() loop
    insert into kiem_thu_log(dot, ten, dat, chi_tiet) values (v_dot, r.t_ten, r.t_dat, left(r.t_ct, 300));
    v_tong := v_tong + 1; if not r.t_dat then v_hong := v_hong + 1; end if;
  end loop;
  delete from kiem_thu_log where luc < now() - interval '60 days';
  -- Thông báo do bao_kiem_thu() gửi lúc 07:00, không gửi ban đêm.
  return jsonb_build_object('tong', v_tong, 'hong', v_hong, 'dot', v_dot, 'bao_luc', '07:00');
end $function$;
revoke all on function public.kiem_thu_va_bao() from public, anon, authenticated;

-- ===== Báo kết quả lúc 07:00 =====
-- Mỗi đợt kiểm thử báo tối đa 1 lần (cron chạy lại cũng không báo trùng).
create table if not exists public.kiem_thu_da_bao (
  dot uuid primary key,
  da_bao boolean not null,
  luc timestamptz not null default now()
);
revoke all on public.kiem_thu_da_bao from anon, authenticated;
alter table public.kiem_thu_da_bao enable row level security;
-- Đợt đêm 15/12 (03:30) đã báo theo cách cũ: ghi nhận để 07:00 không báo lại.
insert into public.kiem_thu_da_bao(dot, da_bao)
select dot, true from public.kiem_thu_log where luc > now() - interval '24 hours' group by dot
on conflict (dot) do nothing;

create or replace function public.bao_kiem_thu()
returns jsonb language plpgsql set search_path to 'public' as $function$
declare v_dot uuid; v_dot_truoc uuid; v_hong int; v_nay text; v_truoc text; v_bao boolean;
begin
  select dot into v_dot from kiem_thu_log where luc > now() - interval '24 hours' order by luc desc limit 1;
  if v_dot is null then return jsonb_build_object('dot', null, 'da_bao', false); end if;
  if exists (select 1 from kiem_thu_da_bao where dot = v_dot) then
    return jsonb_build_object('dot', v_dot, 'da_bao', false, 'ly_do', 'đợt này đã xét');
  end if;
  select dot into v_dot_truoc from kiem_thu_log where dot <> v_dot order by luc desc limit 1;
  select count(*), string_agg(ten, '; ' order by ten) into v_hong, v_nay from kiem_thu_log where dot = v_dot and not dat;
  select string_agg(ten, '; ' order by ten) into v_truoc from kiem_thu_log where dot = v_dot_truoc and not dat;
  v_bao := v_hong > 0 and coalesce(v_truoc, '') is distinct from coalesce(v_nay, '');
  if v_bao then
    perform gui_push(array(select id from nguoi_dung where hoat_dong and co_quyen_cua(id, 'quan_tri')),
      'Kiểm thử hệ thống: ' || v_hong || ' lỗi', left(v_nay, 180), './', 'kiem-thu');
  end if;
  insert into kiem_thu_da_bao(dot, da_bao) values (v_dot, v_bao);
  delete from kiem_thu_da_bao where luc < now() - interval '60 days';
  return jsonb_build_object('dot', v_dot, 'hong', v_hong, 'da_bao', v_bao);
end $function$;
revoke all on function public.bao_kiem_thu() from public, anon, authenticated;

select cron.schedule('bao-kiem-thu-sang', '0 0 * * *', 'select public.bao_kiem_thu()');

-- ===== kiem_thu: A6 thêm hàm mới, A22 mới =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := pg_get_functiondef(p_ham);
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

select pg_temp._thay('public.kiem_thu()'::regprocedure, $s$'kiem_thu','kiem_thu_va_bao','co_quyen_cua'$s$,
  $s$'kiem_thu','kiem_thu_va_bao','bao_kiem_thu','co_quyen_cua'$s$);

select pg_temp._thay('public.kiem_thu()'::regprocedure,
$s$'OK: chỉ xem quyền của mình' end;
    raise exception using errcode='KT001', message=v;
  exception when sqlstate 'KT001' then t_dat:=left(sqlerrm,2)='OK'; t_ct:=sqlerrm; return next;
    when others then t_dat:=false; t_ct:='lỗi chạy test: '||sqlerrm; return next; end;$s$,
$s$'OK: chỉ xem quyền của mình' end;
    raise exception using errcode='KT001', message=v;
  exception when sqlstate 'KT001' then t_dat:=left(sqlerrm,2)='OK'; t_ct:=sqlerrm; return next;
    when others then t_dat:=false; t_ct:='lỗi chạy test: '||sqlerrm; return next; end;

  t_ten := 'A22 Kết quả kiểm thử đêm báo lúc 7:00 sáng, không báo ban đêm';
  select count(*) into n from cron.job where jobname = 'bao-kiem-thu-sang' and schedule = '0 0 * * *' and active
    and command like '%bao_kiem_thu()%';
  select count(*) into n2 from pg_proc where oid = 'public.kiem_thu_va_bao()'::regprocedure and prosrc like '%gui_push%';
  t_dat := n = 1 and n2 = 0;
  t_ct := case when t_dat then 'OK: báo lúc 7:00' when n <> 1 then 'thiếu lịch báo lúc 7:00' else 'kiểm thử đêm còn tự gửi thông báo' end;
  return next;$s$);

-- =====================================================================
-- HOÀN TÁC (quay lại 2.6.0):
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_261 order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- select cron.unschedule('bao-kiem-thu-sang');
-- drop function if exists public.bao_kiem_thu();
-- (giữ bảng kiem_thu_da_bao, sao_luu_ham_261; app: main về d3f47a7)

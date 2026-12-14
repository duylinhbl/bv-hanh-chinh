-- 2.5.2 (14/12/2026): Lịch công tác, tick khoa/phòng thì báo đúng lãnh đạo khoa/phòng.
-- Anh Linh 14/12: "bỏ hết ra, chỉ 1 mình tui, còn thảo thêm ai thì sẽ lấy ở ô ở dưới".
-- Lỗi: lãnh đạo chỉ lấy vai trò truong_khoa/bgd, nên tick PHÒNG TCHC ra chị Thảo (vai trò
-- truong_khoa để quản trị) mà sót trưởng phòng (vai trò tchc).
-- Quy tắc mới, một chỗ duy nhất la_lanh_dao_khoa():
--   khoa/phòng có người vai trò tchc (PHÒNG TCHC): lãnh đạo = người vai trò tchc;
--   khoa/phòng khác: vai trò truong_khoa (trưởng khoa, ĐD trưởng); BGĐ luôn tính.
-- Không đổi vai trò, quyền hay dữ liệu tài khoản của ai.

create or replace function public.la_lanh_dao_khoa(p_vai text, p_khoa uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select p_vai in ('tchc','bgd')
      or (p_vai = 'truong_khoa' and not exists (select 1 from nguoi_dung t
            where t.hoat_dong and t.vai_tro::text = 'tchc' and t.khoa_phong_id = p_khoa))
$f$;
revoke all on function public.la_lanh_dao_khoa(text, uuid) from public, anon;
grant execute on function public.la_lanh_dao_khoa(text, uuid) to authenticated;

do $$
declare d text; f regprocedure;
begin
  foreach f in array array['public.ds_lanh_dao()'::regprocedure,
    'public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure]
  loop
    d := pg_get_functiondef(f);
    if position($q$n.vai_tro in ('truong_khoa','bgd')$q$ in d) = 0 then raise exception '% đã khác bản 2.5.1', f; end if;
    execute replace(d, $q$n.vai_tro in ('truong_khoa','bgd')$q$, $q$la_lanh_dao_khoa(n.vai_tro::text, n.khoa_phong_id)$q$);
  end loop;
end $$;

-- kiem_thu A17
do $$
declare d text; c text := $c$
  t_ten := 'A17 Lịch công tác: lãnh đạo khoa/phòng đúng (PHÒNG TCHC chỉ trưởng phòng)';
  select count(*) into n from nguoi_dung x where x.hoat_dong and x.khoa_phong_id is not null
    and ((x.vai_tro::text in ('tchc','bgd') and x.id not in (select l.id from ds_lanh_dao() l))
      or (x.vai_tro::text = 'truong_khoa' and x.id in (select l.id from ds_lanh_dao() l)
          and exists (select 1 from nguoi_dung t where t.hoat_dong and t.vai_tro::text = 'tchc' and t.khoa_phong_id = x.khoa_phong_id))
      or (x.vai_tro::text = 'truong_khoa' and x.id not in (select l.id from ds_lanh_dao() l)
          and not exists (select 1 from nguoi_dung t where t.hoat_dong and t.vai_tro::text = 'tchc' and t.khoa_phong_id = x.khoa_phong_id)));
  t_dat := n = 0; t_ct := case when n = 0 then 'OK: đúng lãnh đạo từng khoa/phòng' else 'sai: ' || n || ' người tính sai' end; return next;
$c$;
begin
  d := pg_get_functiondef('public.kiem_thu()'::regprocedure);
  if position('A17 Lịch công tác' in d) > 0 then return; end if;
  if d !~ E'  end if;\n  return;\nend \\$function\\$\n?$' then raise exception 'kiem_thu đã khác bản 2.5.0'; end if;
  execute regexp_replace(d, E'  end if;\n  return;\nend \\$function\\$\n?$', E'  end if;\n' || c || E'  return;\nend $function$\n');
end $$;

-- HOÀN TÁC (chạy tay nếu cần quay lại 2.5.1):
-- do $$ declare d text; f regprocedure; begin
--   foreach f in array array['public.ds_lanh_dao()'::regprocedure,
--     'public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure] loop
--     d := pg_get_functiondef(f);
--     execute replace(d, $q$la_lanh_dao_khoa(n.vai_tro::text, n.khoa_phong_id)$q$, $q$n.vai_tro in ('truong_khoa','bgd')$q$);
--   end loop; end $$;
-- drop function public.la_lanh_dao_khoa(text, uuid);   -- sau khi hoàn tác 2 hàm trên
-- (A17 trong kiem_thu: xoá khối A17 hoặc để lại, sẽ báo sai sau khi hoàn tác.)

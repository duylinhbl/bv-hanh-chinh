-- v209c: quản trị tự lo người dùng (anh Linh 11/12/2026: "user bị thiếu hay sai tui toàn nhờ bồ").
-- App: sửa được họ tên, tạo tài khoản cho hồ sơ có sẵn (Edge Function quan-tri-nd, action tao_tk).
-- Ở đây: chốt chặn để số điện thoại (= tên đăng nhập) và auth_id KHÔNG bị sửa thẳng từ app.
-- Hai cột này phải đi qua Edge Function (service role) để hồ sơ và tài khoản đăng nhập luôn khớp;
-- sửa thẳng thì người ta đăng nhập một số, danh bạ ghi một số, hoặc hồ sơ bị gắn nhầm tài khoản người khác.
create or replace function public.chan_sua_dang_nhap() returns trigger
language plpgsql set search_path to 'public' as $$
begin
  if current_user in ('authenticated','anon')
     and (new.auth_id is distinct from old.auth_id or new.so_dien_thoai is distinct from old.so_dien_thoai) then
    raise exception 'Số điện thoại và tài khoản đăng nhập chỉ đổi bằng nút Đổi số / Tạo tài khoản đăng nhập'
      using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.chan_sua_dang_nhap() from public, anon, authenticated;
drop trigger if exists tr_chan_sua_dang_nhap on public.nguoi_dung;
create trigger tr_chan_sua_dang_nhap before update on public.nguoi_dung
  for each row execute function public.chan_sua_dang_nhap();

-- Kiểm thử đêm P13.
create or replace function public.kiem_thu_pq_p13() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from pg_trigger where tgname='tr_chan_sua_dang_nhap' and tgrelid='public.nguoi_dung'::regclass and tgenabled<>'D')
     and exists(select 1 from pg_trigger where tgname='tr_chan_mat_quan_tri' and tgrelid='public.nguoi_dung'::regclass and tgenabled<>'D')
$$;
revoke all on function public.kiem_thu_pq_p13() from public, authenticated;
do $$ declare d text := pg_get_functiondef('public.kiem_thu_pq'::regproc); begin
  if position('P13' in d) = 0 then
    execute regexp_replace(d, 'end\s*\$function\$\s*$',
      E'co := kiem_thu_pq_p13();\n return query select ''P13 Số điện thoại/tài khoản chỉ đổi qua máy chủ, luôn còn quản trị'', co, case when co then ''ok'' else ''thiếu trigger tr_chan_sua_dang_nhap hoặc tr_chan_mat_quan_tri'' end;\nend $function$');
  end if; end $$;

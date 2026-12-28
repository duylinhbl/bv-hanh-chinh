-- 2.22.1: vá lỗi "permission denied for function nguoi_goi" (anh Linh 28/12, bấm Giao việc trên điện thoại).
-- Nguyên nhân: 6 chốt của 2.22.0 chạy bằng quyền người gọi; khi người dùng ghi thẳng (sửa việc, đơn vật tư, tạo kỳ lịch)
-- hoặc qua hàm chạy quyền người gọi (giao_viec), chốt gọi nguoi_goi() / lich_truc_nguoi_loi() là hai hàm đã khóa với người
-- đăng nhập nên báo lỗi quyền. Thử 2.22.0 chạy bằng quyền chủ CSDL nên không thấy.
-- Sửa: 6 hàm chốt chạy quyền chủ (security definer), hai hàm phụ vẫn khóa. Người gọi vẫn là người đăng nhập (auth.uid đọc từ
-- phiên), luật không đổi. Thêm tự kiểm: chạy thật bằng vai người đăng nhập; rà mọi chốt/hàm quyền người gọi còn gọi hàm bị khóa.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.22.1_chot_chay_quyen_chu.sql (sau 2.22.0). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
declare v_t text;
begin
  if to_regclass('public.sao_luu_ham_2220') is null then raise exception 'Chưa chạy 2.22.0. Dừng lại'; end if;
  foreach v_t in array array['tg_vpp_dk_kiem','tg_lich_truc_kiem_nguoi','tg_lich_truc_ky_chong','tg_lich_cong_tac_gio','tg_viec_han','tg_lam_them_nghi'] loop
    if to_regprocedure('public.' || v_t || '()') is null then raise exception 'Thiếu hàm %. Dừng lại', v_t; end if;
    if (select prosecdef from pg_proc where oid = to_regprocedure('public.' || v_t || '()')) then raise exception 'Hàm % đã chạy quyền chủ: tệp này đã chạy rồi', v_t; end if;
  end loop;
end $k$;

-- ===== Phần 1: 6 chốt chạy quyền chủ =====
alter function public.tg_vpp_dk_kiem() security definer;
alter function public.tg_lich_truc_kiem_nguoi() security definer;
alter function public.tg_lich_truc_ky_chong() security definer;
alter function public.tg_lich_cong_tac_gio() security definer;
alter function public.tg_viec_han() security definer;
alter function public.tg_lam_them_nghi() security definer;
revoke all on function public.tg_vpp_dk_kiem(), public.tg_lich_truc_kiem_nguoi(), public.tg_lich_truc_ky_chong(),
  public.tg_lich_cong_tac_gio(), public.tg_viec_han(), public.tg_lam_them_nghi() from public, anon, authenticated;

-- ===== Phần 4: tự kiểm =====
do $k$
declare v_la text[]; v_auth uuid; v_viec uuid; v_n int;
begin
  if exists (select 1 from pg_proc where proname in ('tg_vpp_dk_kiem','tg_lich_truc_kiem_nguoi','tg_lich_truc_ky_chong','tg_lich_cong_tac_gio','tg_viec_han','tg_lam_them_nghi') and not prosecdef) then
    raise exception '2.22.1 lỗi: còn chốt chạy quyền người gọi'; end if;
  -- Rà toàn bộ: chốt (trigger) chạy quyền người gọi mà gọi hàm người đăng nhập không được gọi (cùng kiểu lỗi này): báo để biết.
  select array_agg(distinct f.proname::text || ' → ' || g.proname::text) into v_la
    from pg_trigger t join pg_proc f on f.oid = t.tgfoid join pg_namespace nf on nf.oid = f.pronamespace
    join pg_proc g on g.oid <> f.oid join pg_namespace ng on ng.oid = g.pronamespace and ng.nspname = 'public'
   where not t.tgisinternal and nf.nspname = 'public' and not f.prosecdef
     and not has_function_privilege('authenticated', g.oid, 'execute')
     and pg_get_functiondef(f.oid) ~ ('\m' || g.proname || '\s*\(');
  raise notice '2.22.1: chốt quyền người gọi còn gọi hàm bị khóa: %', coalesce(array_to_string(v_la, '; '), 'không có');
  -- Hàm người đăng nhập gọi được, chạy quyền người gọi, mà gọi hàm bị khóa: báo để biết (không dừng).
  select array_agg(distinct f.proname::text || ' → ' || g.proname::text) into v_la
    from pg_proc f join pg_namespace nf on nf.oid = f.pronamespace and nf.nspname = 'public'
    join pg_proc g on g.oid <> f.oid join pg_namespace ng on ng.oid = g.pronamespace and ng.nspname = 'public'
   where f.prokind = 'f' and not f.prosecdef and has_function_privilege('authenticated', f.oid, 'execute')
     and not has_function_privilege('authenticated', g.oid, 'execute')
     and pg_get_functiondef(f.oid) ~ ('\m' || g.proname || '\s*\(');
  raise notice '2.22.1: hàm quyền người gọi còn gọi hàm bị khóa: %', coalesce(array_to_string(v_la, '; '), 'không có');
  -- Thử thật bằng vai người đăng nhập: người giao lưu lại việc của mình (các chốt của bảng việc chạy), rồi lùi.
  select v.id, n.auth_id into v_viec, v_auth from viec v join nguoi_dung n on n.id = v.nguoi_giao
   where n.hoat_dong and n.auth_id is not null and v.han is not null and v.trang_thai <> 'huy' limit 1;
  if v_viec is not null then
    begin
      perform set_config('request.jwt.claims', jsonb_build_object('sub', v_auth, 'role', 'authenticated')::text, true);
      set local role authenticated;
      update viec set tieu_de = tieu_de where id = v_viec;
      raise exception using errcode = 'KT001', message = 'OK';
    exception when sqlstate 'KT001' then null;
    end;
    perform set_config('request.jwt.claims', '', true);
  end if;
  raise notice '2.22.1 Phần 4: đạt';
end $k$;

-- ===== HOÀN TÁC (chạy tay: psql -1 -v ON_ERROR_STOP=1) =====
-- alter function public.tg_vpp_dk_kiem() security invoker; alter function public.tg_lich_truc_kiem_nguoi() security invoker;
-- alter function public.tg_lich_truc_ky_chong() security invoker; alter function public.tg_lich_cong_tac_gio() security invoker;
-- alter function public.tg_viec_han() security invoker; alter function public.tg_lam_them_nghi() security invoker;

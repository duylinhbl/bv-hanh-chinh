-- 2.20.0: Văn bản đến vào 1 chạm từ đầu trang; chị Thảo được Trình như anh Linh.
-- Anh Linh 25/12/2026 09:23: "cho thảo coi đc văn bản đến nhé, mà văn bản đến có thể nào làm ra ngoài đc ko? nhấn dô tên mệt thế";
-- 09:24 "Cho trình luôn"; 09:39 chốt nút Văn bản đến ở đầu trang kèm số văn bản chờ (thanh dưới giữ nguyên 7 nút).
--   * van_ban_den_dem(): số văn bản đang chờ người đăng nhập: Mới (người trình) + Chờ phê + Xem để biết chưa mở. Không có quyền: 0.
--   * Cấp trinh_van_ban cho chị Lê Thanh Thảo (xem, trình, nhận thông báo "Có văn bản mới" như anh Linh).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.20.0_van_ban_den_nut.sql (sau 2.19.1). HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regclass('public.sao_luu_ham_2191') is null then raise exception 'Chưa chạy 2.19.1_lich_cong_ty_tep.sql. Dừng lại'; end if;
  if to_regprocedure('public.van_ban_den_dem()') is not null then raise exception 'Đã có van_ban_den_dem: tệp này đã chạy rồi'; end if;
end $k$;

create function public.van_ban_den_dem()
returns int language sql stable security definer set search_path to 'public' as $f$
  with t as (select (select h.id from nd_hien_tai() h) as toi, coalesce(co_quyen('trinh_van_ban'), false) as trinh)
  select (case when t.trinh then (select count(*) from van_ban_den where trang_thai = 'moi') else 0 end
        + (select count(*) from van_ban_den_xu_ly x where x.nguoi_nhan = t.toi and x.vai = 'xu_ly_chinh' and x.xong_luc is null)
        + (select count(*) from van_ban_den_xu_ly x where x.nguoi_nhan = t.toi and x.vai = 'xem_biet' and x.mo_luc is null))::int
    from t
$f$;
revoke all on function public.van_ban_den_dem() from public, anon;
grant execute on function public.van_ban_den_dem() to authenticated, service_role;

do $c$
declare v_id uuid; v_n int;
begin
  select count(*), min(n.id::text)::uuid into v_n, v_id from public.nguoi_dung n where n.ho_ten = 'Lê Thanh Thảo' and n.hoat_dong;
  if v_n <> 1 then raise exception 'Tìm "Lê Thanh Thảo" ra % người (cần đúng 1). Dừng lại', v_n; end if;
  delete from public.nguoi_dung_quyen where nguoi_dung_id = v_id and quyen_ma = 'trinh_van_ban' and not duoc_cap;
  if not public.co_quyen_cua(v_id, 'trinh_van_ban') then
    insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu) values (v_id, 'trinh_van_ban', true, '2.20.0: anh Linh 25/12');
  end if;
  if not public.co_quyen_cua(v_id, 'trinh_van_ban') then raise exception 'Chị Thảo chưa có quyền Trình văn bản. Dừng lại'; end if;
  raise notice 'Cấp Trình văn bản cho Lê Thanh Thảo';
end $c$;

notify pgrst, 'reload schema';

-- Chạy thử (tự lùi)
do $t$
begin
  begin
    if has_function_privilege('anon', 'public.van_ban_den_dem()', 'execute') then raise exception 'LỌT: khách gọi được van_ban_den_dem'; end if;
    if (select van_ban_den_dem()) <> 0 then raise exception 'LỖI: không đăng nhập thì số phải là 0'; end if;
    raise exception using errcode = 'KT200', message = 'xong';
  exception when sqlstate 'KT200' then raise notice '2.20.0 văn bản đến một chạm: chạy thử đạt, đã hoàn tác';
  end;
end $t$;

-- HOÀN TÁC:
-- begin;
-- delete from public.nguoi_dung_quyen where quyen_ma = 'trinh_van_ban' and ghi_chu = '2.20.0: anh Linh 25/12';
-- drop function public.van_ban_den_dem();
-- notify pgrst, 'reload schema';
-- commit;

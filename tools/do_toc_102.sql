-- 1.0.2: đo thời gian các hàm app gọi nhiều/chậm, dưới tên 2 người thật (1 người có quyền quản lý vật tư, 1 nhân viên thường).
-- Chạy trong giao dịch rồi ROLLBACK (không ghi gì). Dùng trước và sau khi lên 1.0.2 để so.
begin;
create temp table _do(ai text, viec text, ms numeric); grant all on _do to authenticated;
do $d$ declare u record; t0 timestamptz; i int; x jsonb; c bigint; n int := 10; begin
  for u in (select 'quản lý vật tư' ai, n.auth_id from nguoi_dung n where n.hoat_dong and n.auth_id is not null
              and public.co_quyen_cua(n.id, 'quan_ly_vat_tu') order by n.ho_ten limit 1)
           union all
           (select 'nhân viên', n.auth_id from nguoi_dung n where n.hoat_dong and n.auth_id is not null
              and not public.co_quyen_cua(n.id, 'quan_ly_vat_tu') and not public.co_quyen_cua(n.id, 'quan_tri')
              and not public.co_quyen_cua(n.id, 'lap_don_vat_tu', n.khoa_phong_id) order by n.ho_ten limit 1) loop
    perform set_config('request.jwt.claims', json_build_object('sub', u.auth_id, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    t0 := clock_timestamp(); for i in 1..n loop x := public.khoi_dong(); end loop; insert into _do values (u.ai, 'khoi_dong', extract(epoch from clock_timestamp()-t0)*1000/n);
    t0 := clock_timestamp(); for i in 1..n loop x := public.vat_tu_mo(); end loop; insert into _do values (u.ai, 'vat_tu_mo', extract(epoch from clock_timestamp()-t0)*1000/n);
    t0 := clock_timestamp(); for i in 1..n loop x := public.thong_bao_ds(); end loop; insert into _do values (u.ai, 'thong_bao_ds', extract(epoch from clock_timestamp()-t0)*1000/n);
    t0 := clock_timestamp(); for i in 1..n loop select count(*) into c from public.lich_truc where ngay >= date_trunc('month', current_date) - interval '1 month'; end loop; insert into _do values (u.ai, 'đọc lịch trực 2 tháng', extract(epoch from clock_timestamp()-t0)*1000/n);
    t0 := clock_timestamp(); for i in 1..n loop select count(*) into c from public.vpp_bao_gia; end loop; insert into _do values (u.ai, 'đọc báo giá vật tư', extract(epoch from clock_timestamp()-t0)*1000/n);
    t0 := clock_timestamp(); for i in 1..n loop x := public.viec_form(); end loop; insert into _do values (u.ai, 'viec_form', extract(epoch from clock_timestamp()-t0)*1000/n);
    execute 'reset role';
  end loop;
end $d$;
select ai, viec, round(ms, 1) ms from _do order by 1, 2;
rollback;

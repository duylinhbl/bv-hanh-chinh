-- 2.15.0: Lịch trực ghi chú người trực nghỉ phép, đặt trên phần CBVC làm ngày (Hấp sấy, Viện phí).
-- Anh Linh 22/12: "lịch trực thêm ghi chú bs hoặc điều dưỡng hoặc tài xế nghỉ phép, thêm trên chỗ hấp sấy và viện phí";
--   "1. đúng; 2. chỉ hiện ai có trực thôi, bs mai ko trực khỏi lên; đơn nghỉ phép cứ ghi nghỉ phép;
--   ghi chú chỉ có thì lên, ko có bỏ qua khỏi ghi".
--
-- Hàm nghi_phep_tren_lich(từ, đến): mỗi ngày trong khoảng, ai đang nghỉ theo đơn đã duyệt xong (da_duyet).
-- Chỉ người có trực: không đánh dấu "không trực" và đã từng có ca ở vị trí nhóm trực hoặc đang trong nhóm tua.
-- Chỉ trả ngày và người, không trả loại nghỉ, lý do. Ai đăng nhập cũng gọi được (như xem lịch trực).
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.15.0_nghi_phep_tren_lich.sql
-- Phần 2 chạy thử trên dữ liệu giả năm 2099 rồi tự hoàn tác. HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regprocedure('public.nghi_phep_tren_lich(date,date)') is not null then
    raise exception 'Đã có hàm nghi_phep_tren_lich, dừng lại'; end if;
  if to_regclass('public.don_nghi') is null then raise exception 'Chưa có bảng don_nghi (2.14.0), dừng lại'; end if;
end $k$;

-- ===== Phần 1: hàm =====
create function public.nghi_phep_tren_lich(p_tu date, p_den date)
returns table(ngay date, nguoi_id uuid) language sql stable security definer set search_path to 'public' as $f$
  select distinct g::date, d.nguoi_nghi
    from don_nghi d
    join nguoi_dung n on n.id = d.nguoi_nghi and n.hoat_dong and not n.khong_truc
   cross join generate_series(greatest(d.tu_ngay, p_tu), least(d.den_ngay, p_den), interval '1 day') g
   where auth.uid() is not null
     and p_den >= p_tu and p_den - p_tu <= 62
     and d.trang_thai = 'da_duyet' and d.tu_ngay <= p_den and d.den_ngay >= p_tu
     and (exists (select 1 from lich_truc l join vi_tri_truc v on v.id = l.vi_tri_id and v.nhom = 'truc' where l.nguoi_id = d.nguoi_nghi)
          or exists (select 1 from nhom_truc t where d.nguoi_nghi = any(t.thanh_vien)))
   order by 1, 2
$f$;
comment on function public.nghi_phep_tren_lich(date, date) is 'Người có trực đang nghỉ theo đơn đã duyệt, theo ngày: ghi chú trên lịch trực';
revoke all on function public.nghi_phep_tren_lich(date, date) from public, anon;
grant execute on function public.nghi_phep_tren_lich(date, date) to authenticated, service_role;

-- ===== Phần 2: chạy thử, xong tự hoàn tác =====
do $t$
declare v_k uuid; v_a uuid; v_b uuid; v_c uuid; v_x uuid; v_kq text;
begin
  select n.id, n.khoa_phong_id into v_a, v_k from nguoi_dung n where n.hoat_dong and not n.khong_truc and n.khoa_phong_id is not null and n.auth_id is not null order by n.ho_ten limit 1;
  select n.id into v_b from nguoi_dung n where n.hoat_dong and not n.khong_truc and n.id <> v_a order by n.ho_ten limit 1;
  select n.id into v_c from nguoi_dung n where n.hoat_dong and not n.khong_truc and n.id not in (v_a, v_b)
     and not exists (select 1 from lich_truc l where l.nguoi_id = n.id) and not exists (select 1 from nhom_truc t where n.id = any(t.thanh_vien))
   order by n.ho_ten limit 1;
  select n.id into v_x from nguoi_dung n where n.hoat_dong and n.id not in (v_a, v_b) order by n.ho_ten desc limit 1;
  if v_a is null or v_b is null or v_c is null or v_x is null then raise notice 'Phần 2 bỏ qua: không đủ người để thử'; return; end if;
  begin
    perform set_config('request.jwt.claims', jsonb_build_object('sub', (select auth_id from nguoi_dung where id = v_a), 'role', 'authenticated')::text, true);
    insert into vi_tri_truc(id, ma, ten, so_nguoi, nhom, goi_y_khoa) values (32000, 'kt_2150', 'Thử 2.15.0', 1, 'truc', array[]::text[]);
    insert into lich_truc_ky(tu_ngay, den_ngay, trang_thai) values ('2099-01-01', '2099-01-14', 'cong_bo');
    insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id) values ('2099-01-01', 32000, 0, v_a), ('2099-01-02', 32000, 0, v_b);
    -- A: đã duyệt 03–05 (hiện). B: chờ KHTH 03–04 (không hiện). C: đã duyệt nhưng chưa từng trực (không hiện). A bị hủy 07 (không hiện).
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, trang_thai, nguoi_lap) values
      (v_a, v_k, 'phep_nam', '2099-01-03', '2099-01-05', 'da_duyet', v_x),
      (v_b, v_k, 'phep_nam', '2099-01-03', '2099-01-04', 'cho_khth', v_x),
      (v_c, v_k, 'phep_nam', '2099-01-03', '2099-01-03', 'da_duyet', v_x),
      (v_a, v_k, 'om', '2099-01-07', '2099-01-07', 'huy', v_x);
    select string_agg(to_char(ngay, 'DD') || ':' || case nguoi_id when v_a then 'A' when v_b then 'B' when v_c then 'C' else '?' end, ' ' order by ngay)
      into v_kq from nghi_phep_tren_lich('2099-01-04', '2099-01-10');
    if v_kq is distinct from '04:A 05:A' then raise exception 'sai: %', v_kq; end if;
    perform set_config('request.jwt.claims', '', true);
    if exists (select 1 from nghi_phep_tren_lich('2099-01-01', '2099-01-14')) then raise exception 'sai: chưa đăng nhập vẫn đọc được'; end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then
    if sqlerrm = 'OK' then raise notice 'Phần 2: chạy thử đạt (chỉ đơn đã duyệt, chỉ người có trực, cắt theo khoảng ngày), đã hoàn tác';
    else raise notice 'Phần 2: %', sqlerrm; end if;
  end;
  perform set_config('request.jwt.claims', '', true);
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại 2.14.1):
-- begin;
-- drop function public.nghi_phep_tren_lich(date, date);
-- notify pgrst, 'reload schema';
-- commit;
-- (app: main về 45e8321)

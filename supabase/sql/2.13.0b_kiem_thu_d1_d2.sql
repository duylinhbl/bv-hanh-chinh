-- 2.13.0b: sửa hai bài kiểm thử D1, D2 trong kiem_thu() theo cách chọn người nhận thông báo mới của 2.13.0.
-- Từ 2.13.0, phát thông báo không tick "Toàn bộ nhân viên" thì chỉ lãnh đạo khoa/phòng nhận (A39 kiểm việc này).
-- D1 (gửi một khoa) và D2 (toàn viện) đóng vai nhân viên thường để xem có thấy tin không, nên phải phát kèm tick
-- Toàn bộ nhân viên (p_toan_bo = true). Chạy 21/12 lúc 17:40 thì hai bài báo "sai: nhận 0…" và "sai: 0 / 0".
-- Chỉ đổi bài kiểm thử, không đổi dữ liệu hay hàm nào khác.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.13.0b_kiem_thu_d1_d2.sql
-- HOÀN TÁC ở cuối tệp. Định nghĩa kiem_thu cũ lưu thêm một dòng ở sao_luu_ham_2130.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.nghi_phep_truc') is null or to_regclass('public.sao_luu_ham_2130') is null then
    raise exception 'Chưa chạy 2.13.0_nghi_phep_truc.sql'; end if;
  if to_regprocedure('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)') is null then
    raise exception 'Thiếu phat_thong_bao bản 2.13.0'; end if;
  if exists (select 1 from public.sao_luu_ham_2130 where ham = 'kiem_thu() trước 2.13.0b') then
    raise exception 'Tệp này đã chạy rồi'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
insert into public.sao_luu_ham_2130 (ham, dinh_nghia)
values ('kiem_thu() trước 2.13.0b', pg_get_functiondef('public.kiem_thu()'::regprocedure));

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: D1, D2 phát kèm tick Toàn bộ nhân viên =====
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$t_ten:='D1 Thông báo gửi một khoa: chỉ khoa đó + người gửi + BGĐ/TCHC thấy';$s$,
  $s$t_ten:='D1 Thông báo gửi một khoa (tick Toàn bộ nhân viên): chỉ khoa đó + người gửi + BGĐ/TCHC thấy';$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$tb:=phat_thong_bao('KT thử','nội dung thử',false,24,false,array[p2.k]);$s$,
  $s$tb:=phat_thong_bao('KT thử','nội dung thử',false,24,false,array[p2.k],null,true);$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$t_ten:='D2 Thông báo toàn viện: mọi người đều thấy';$s$,
  $s$t_ten:='D2 Thông báo toàn viện (tick Toàn bộ nhân viên): mọi người đều thấy';$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$tb:=phat_thong_bao('KT thử','nội dung thử',false,24,true,null);$s$,
  $s$tb:=phat_thong_bao('KT thử','nội dung thử',false,24,true,null,null,true);$s$);

-- ===== Phần 3: chạy lại D1, D2 và các bài của 2.13.0 =====
do $t$
declare r record; v_hong text := ''; v_so int := 0;
begin
  for r in select * from public.kiem_thu() where t_ten ~ '^(D[12]|A39|A4[01]) ' loop
    v_so := v_so + 1;
    raise notice '% | % | %', r.t_ten, r.t_dat, r.t_ct;
    if not r.t_dat then v_hong := v_hong || ' ' || split_part(r.t_ten, ' ', 1); end if;
  end loop;
  if v_hong <> '' then raise exception 'Kiểm thử chưa đạt:%', v_hong; end if;
  raise notice 'Đạt % bài (D1, D2 chỉ chạy khi có người BGĐ có tài khoản)', v_so;
end $t$;

-- =====================================================================
-- HOÀN TÁC (về kiem_thu của 2.13.0):
-- begin;
-- do $u$ begin execute (select dinh_nghia from public.sao_luu_ham_2130 where ham = 'kiem_thu() trước 2.13.0b'); end $u$;
-- delete from public.sao_luu_ham_2130 where ham = 'kiem_thu() trước 2.13.0b';
-- commit;

-- 2.15.1: Thông báo của đơn nghỉ không đánh dấu Khẩn.
-- Anh Linh 22/12: "ghi chữ khẩn dô chi dạ? mọi thứ khi đổi ok rồi, ko cần ghi khẩn đâu"; "chỗ duyệt nghỉ phép, đâu cần ghi khẩn đâu".
--
-- 2.14.0 gửi 6 thông báo của đơn nghỉ với khan = true (chờ duyệt, chờ KHTH xác nhận, không được duyệt, KHTH không đồng ý,
-- lịch trực đã điều chỉnh). Bản này bỏ tham số khẩn ở cả 6 chỗ trong tao_don_nghi, duyet_don_nghi, khth_xac_nhan_don_nghi.
-- Luồng duyệt, xác nhận giữ nguyên. Các thông báo đơn nghỉ đã gửi cũng bỏ đánh dấu Khẩn (danh sách id lưu ở sao_luu_tb_khan_2151).
-- Thông báo đổi trực (2.5.0) không đổi.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.15.1_bo_khan_don_nghi.sql
-- HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2151.

-- ===== Phần 0: đối chiếu =====
do $k$
declare r record; v_n int;
begin
  if to_regclass('public.sao_luu_ham_2151') is not null then raise exception 'Đã có bảng sao_luu_ham_2151: đổi tên bảng đó trước khi chạy lại'; end if;
  for r in select x::regprocedure f from unnest(array['public.tao_don_nghi(uuid,text,date,date,text,jsonb)',
                                                     'public.duyet_don_nghi(uuid,boolean,text)',
                                                     'public.khth_xac_nhan_don_nghi(uuid,boolean,text)']) x loop
    v_n := (select count(*) from regexp_matches(replace(pg_get_functiondef(r.f), E'\r', ''), ', true\);', 'g'));
    if v_n <> 2 then raise exception 'Hàm % có % chỗ ", true);", mong 2 như bản 2.14.1. Dừng lại', r.f, v_n; end if;
  end loop;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2151 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2151 enable row level security;
revoke all on public.sao_luu_ham_2151 from public, anon, authenticated;
insert into public.sao_luu_ham_2151 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.tao_don_nghi(uuid,text,date,date,text,jsonb)'::regprocedure, 'public.duyet_don_nghi(uuid,boolean,text)'::regprocedure,
                 'public.khth_xac_nhan_don_nghi(uuid,boolean,text)'::regprocedure);

-- ===== Phần 2: bỏ tham số khẩn ở 6 thông báo =====
-- Trong 3 hàm này, ", true);" chỉ có ở cuối lời gọi gui_tb_noi_bo (đã đối chiếu số lượng ở Phần 0).
do $s$
declare r record; v_d text;
begin
  for r in select ham, dinh_nghia from public.sao_luu_ham_2151 loop
    v_d := regexp_replace(replace(r.dinh_nghia, E'\r', ''), ', true\);', ');', 'g');
    execute v_d;
  end loop;
end $s$;
-- create or replace giữ nguyên quyền; ghi lại cho chắc như các bản trước.
revoke all on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) from public, anon;
grant execute on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) to authenticated, service_role;
revoke all on function public.duyet_don_nghi(uuid, boolean, text) from public, anon;
grant execute on function public.duyet_don_nghi(uuid, boolean, text) to authenticated, service_role;
revoke all on function public.khth_xac_nhan_don_nghi(uuid, boolean, text) from public, anon;
grant execute on function public.khth_xac_nhan_don_nghi(uuid, boolean, text) to authenticated, service_role;

-- Thông báo đơn nghỉ đã gửi: bỏ đánh dấu Khẩn, lưu id để hoàn tác.
create table public.sao_luu_tb_khan_2151 as
select t.id from public.thong_bao t
 where t.khan and (t.tieu_de in ('Đơn nghỉ chờ duyệt', 'Đơn nghỉ có đổi ca trực chờ phòng KHTH xác nhận', 'Đơn nghỉ không được duyệt',
                                 'Phòng KHTH không đồng ý đơn nghỉ có đổi ca trực',
                                 'Nghỉ phép, điều chỉnh ca trực chờ duyệt', 'Điều chỉnh ca trực chờ phòng KHTH xác nhận',
                                 'Không đồng ý điều chỉnh ca trực', 'Phòng KHTH không đồng ý điều chỉnh ca trực')
                   or t.tieu_de like 'Lịch trực đã điều chỉnh: % nghỉ');
alter table public.sao_luu_tb_khan_2151 enable row level security;
revoke all on public.sao_luu_tb_khan_2151 from public, anon, authenticated;
update public.thong_bao set khan = false where id in (select id from public.sao_luu_tb_khan_2151);

-- ===== Phần 3: kiểm =====
do $c$
declare r record; v_n int; v_g int; v_tb int;
begin
  for r in select ham from public.sao_luu_ham_2151 loop
    v_n := (select count(*) from regexp_matches(replace(pg_get_functiondef(r.ham::regprocedure), E'\r', ''), ', true\);', 'g'));
    v_g := (select count(*) from regexp_matches(replace(pg_get_functiondef(r.ham::regprocedure), E'\r', ''), 'gui_tb_noi_bo\(', 'g'));
    if v_n <> 0 then raise exception 'sai: % còn % thông báo Khẩn', r.ham, v_n; end if;
    if v_g <> (select count(*) from regexp_matches((select replace(dinh_nghia, E'\r', '') from public.sao_luu_ham_2151 s where s.ham = r.ham), 'gui_tb_noi_bo\(', 'g')) then
      raise exception 'sai: % đổi số lời gọi thông báo', r.ham; end if;
  end loop;
  select count(*) into v_tb from public.sao_luu_tb_khan_2151;
  raise notice 'Phần 3: đạt (3 hàm không còn thông báo Khẩn, số lời gọi giữ nguyên; % thông báo đã gửi bỏ Khẩn)', v_tb;
end $c$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại 2.15.0):
-- begin;
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_2151 loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) from public, anon;
-- grant execute on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) to authenticated, service_role;
-- revoke all on function public.duyet_don_nghi(uuid, boolean, text) from public, anon;
-- grant execute on function public.duyet_don_nghi(uuid, boolean, text) to authenticated, service_role;
-- revoke all on function public.khth_xac_nhan_don_nghi(uuid, boolean, text) from public, anon;
-- grant execute on function public.khth_xac_nhan_don_nghi(uuid, boolean, text) to authenticated, service_role;
-- update public.thong_bao set khan = true where id in (select id from public.sao_luu_tb_khan_2151);
-- notify pgrst, 'reload schema';
-- commit;
-- (giữ các bảng sao_luu_ham_2151, sao_luu_tb_khan_2151; muốn chạy lại tệp này thì đổi tên các bảng đó trước; app: main về 4b9be75)

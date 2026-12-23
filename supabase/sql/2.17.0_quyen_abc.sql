-- 2.17.0: Quyền Chấm điểm ABC tách khỏi quyền Xác nhận bảng công; chỉ trưởng khoa/phòng mở lại bảng công.
-- Anh Linh 23/12: "ABC chỉ chấm đc cho phòng mình, in file excel trình ký sếp mới đúng nhé, nên có chấm gì đi nửa cũng phải trình sếp.
-- Hiền ko có toàn viện mục ABC, chỉ ABC của khoa phòng mình, bạn ấy tổng hợp bảng công của toàn viện nên cần đối chiếu thôi.
-- 2 cho 2 bạn đó chấm thoải mái, trưởng khoa phòng xác nhận là khóa luôn, cần mở ra chỉ trưởng khoa phòng mở ra đc nhé".
--   - Quyền mới cham_abc (theo khoa): chấm điểm chấp hành, chuyên môn cho người trong khoa/phòng mình. Trưởng khoa/phòng
--     (xac_nhan_cong) vẫn chấm được như trước.
--   - Điểm ABC chỉ hiện với người chấm công, chấm ABC, xác nhận của chính khoa/phòng đó; quyền Chấm công toàn viện chỉ xem
--     bảng công để đối chiếu, không thấy ABC khoa khác.
--   - Mở lại bảng đã xác nhận: chỉ trưởng khoa/phòng (bỏ quyền mở lại của Chấm công toàn viện).
--   - Cấp cham_abc: chị Lê Thanh Thảo (PHÒNG TCHC), chị Đinh Thị Thu Hiền (PHÒNG TCKT).
--
-- Chạy sau 2.17.0_ho_ly_thue_ngoai.sql, cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.17.0_quyen_abc.sql
-- HOÀN TÁC ở cuối tệp. Định nghĩa hàm cũ lưu ở sao_luu_ham_2170b.

-- ===== Phần 0: đối chiếu =====
create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;

do $k$
declare r record; v_n int;
begin
  if to_regclass('public.sao_luu_ham_2170b') is not null then raise exception 'Đã có bảng sao_luu_ham_2170b: đổi tên bảng đó trước khi chạy lại'; end if;
  if exists (select 1 from public.dm_quyen where ma = 'cham_abc') then raise exception 'Đã có quyền cham_abc'; end if;
  for r in select x.f::regprocedure f, x.s from (values
    ('public.quyen_bang_cong(uuid)', $s$'xac_nhan', p_khoa is not null and co_quyen('xac_nhan_cong', p_khoa),$s$),
    ('public.kiem_sua_bang_cong(uuid,text)', $s$if p_vai = 'xac_nhan' and not (v_q->>'xac_nhan')::boolean then raise exception 'Chỉ trưởng khoa/phòng xác nhận, chấm điểm ABC'; end if;$s$),
    ('public.bang_cong_ghi_abc(uuid,jsonb)', $s$v_b := kiem_sua_bang_cong(p_bang, 'xac_nhan');$s$),
    ('public.bang_cong_mo(uuid,date)', $s$'abc', coalesce((select jsonb_agg($s$),
    ('public.bang_cong_mo(uuid,date)', $s$from bang_cong_abc a where a.bang_cong_id = v_b.id), '[]'::jsonb),$s$),
    ('public.bang_cong_mo_lai(uuid)', $s$if not ((v_q->>'xac_nhan')::boolean or (v_q->>'toan_vien')::boolean) then raise exception 'Chỉ trưởng khoa/phòng hoặc phòng TCKT mở lại bảng công'; end if;$s$)
    ) x(f, s) loop
    v_n := pg_temp._dem(r.f, r.s);
    if v_n <> 1 then raise exception 'Hàm % có % chỗ "%", mong 1. Dừng lại', r.f, v_n, left(r.s, 80); end if;
  end loop;
  -- Hai người được cấp: đúng tên, đúng khoa, đang hoạt động.
  if (select count(*) from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
       where n.hoat_dong and ((n.id = '70781c60-f819-4300-be36-78afc7b53af8' and n.ho_ten = 'Lê Thanh Thảo' and k.ten = 'PHÒNG TCHC')
                           or (n.id = '4f89a978-87f3-490b-9f42-0c858e2e3626' and n.ho_ten = 'Đinh Thị Thu Hiền' and k.ten = 'PHÒNG TCKT'))) <> 2 then
    raise exception 'Không khớp chị Thảo (PHÒNG TCHC) hoặc chị Thu Hiền (PHÒNG TCKT). Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2170b (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2170b enable row level security;
revoke all on public.sao_luu_ham_2170b from public, anon, authenticated;
insert into public.sao_luu_ham_2170b (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.quyen_bang_cong(uuid)'::regprocedure, 'public.kiem_sua_bang_cong(uuid,text)'::regprocedure,
   'public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure, 'public.bang_cong_mo(uuid,date)'::regprocedure,
   'public.bang_cong_mo_lai(uuid)'::regprocedure);

-- ===== Phần 2: quyền =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
select 'cham_abc', 'Chấm điểm ABC', 'Chấm điểm chấp hành, chuyên môn xét ABC cho người trong khoa/phòng', true, q.thu_tu
  from public.dm_quyen q where q.ma = 'xac_nhan_cong';
update public.dm_quyen set mo_ta = 'Xác nhận, mở lại bảng chấm công tháng, chấm điểm ABC của khoa/phòng' where ma = 'xac_nhan_cong';
update public.dm_quyen set mo_ta = 'Xem, xuất bảng chấm công mọi khoa/phòng để đối chiếu; nhóm chấm công, chấm theo giờ; danh mục chấm công'
 where ma = 'cham_cong_toan_vien';

insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, ghi_chu)
select n.id, 'cham_abc', true, n.khoa_phong_id, '2.17.0: anh Duy Linh giao chấm điểm ABC ' || k.ten || ' (23/12/2026)'
  from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
 where n.id in ('70781c60-f819-4300-be36-78afc7b53af8', '4f89a978-87f3-490b-9f42-0c858e2e3626');

-- ===== Phần 3: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- abc: được chấm điểm ABC; xem_abc: được thấy điểm ABC (người chấm công, chấm ABC, xác nhận của chính khoa/phòng).
select pg_temp._thay('public.quyen_bang_cong(uuid)'::regprocedure,
  $s$'xac_nhan', p_khoa is not null and co_quyen('xac_nhan_cong', p_khoa),$s$,
  $s$'xac_nhan', p_khoa is not null and co_quyen('xac_nhan_cong', p_khoa),
    'abc', p_khoa is not null and (co_quyen('xac_nhan_cong', p_khoa) or co_quyen('cham_abc', p_khoa)),
    'xem_abc', p_khoa is not null and (co_quyen('xac_nhan_cong', p_khoa) or co_quyen('cham_abc', p_khoa) or co_quyen('cham_cong', p_khoa)),$s$);

select pg_temp._thay('public.kiem_sua_bang_cong(uuid,text)'::regprocedure,
  $s$if p_vai = 'xac_nhan' and not (v_q->>'xac_nhan')::boolean then raise exception 'Chỉ trưởng khoa/phòng xác nhận, chấm điểm ABC'; end if;$s$,
  $s$if p_vai = 'xac_nhan' and not (v_q->>'xac_nhan')::boolean then raise exception 'Chỉ trưởng khoa/phòng xác nhận bảng công'; end if;
  if p_vai = 'abc' and not (v_q->>'abc')::boolean then raise exception 'Không có quyền chấm điểm ABC khoa/phòng này'; end if;$s$);

select pg_temp._thay('public.bang_cong_ghi_abc(uuid,jsonb)'::regprocedure,
  $s$v_b := kiem_sua_bang_cong(p_bang, 'xac_nhan');$s$,
  $s$v_b := kiem_sua_bang_cong(p_bang, 'abc');$s$);

-- Hai chỗ thay của bang_cong_mo phải chạy cùng một lần (thay một chỗ thì hàm chưa đúng cú pháp).
do $m$
declare v_d text := replace(pg_get_functiondef('public.bang_cong_mo(uuid,date)'::regprocedure), E'\r', '');
begin
  v_d := replace(v_d, $s$'abc', coalesce((select jsonb_agg($s$,
    $s$'abc', case when not coalesce((v_q->>'xem_abc')::boolean, false) then '[]'::jsonb else coalesce((select jsonb_agg($s$);
  v_d := replace(v_d, $s$from bang_cong_abc a where a.bang_cong_id = v_b.id), '[]'::jsonb),$s$,
    $s$from bang_cong_abc a where a.bang_cong_id = v_b.id), '[]'::jsonb) end,$s$);
  execute v_d;
end $m$;

select pg_temp._thay('public.bang_cong_mo_lai(uuid)'::regprocedure,
  $s$if not ((v_q->>'xac_nhan')::boolean or (v_q->>'toan_vien')::boolean) then raise exception 'Chỉ trưởng khoa/phòng hoặc phòng TCKT mở lại bảng công'; end if;$s$,
  $s$if not (v_q->>'xac_nhan')::boolean then raise exception 'Chỉ trưởng khoa/phòng mở lại bảng công'; end if;$s$);

-- ===== Phần 4: kiểm =====
do $t$
declare v_th uuid := '70781c60-f819-4300-be36-78afc7b53af8'; v_hi uuid := '4f89a978-87f3-490b-9f42-0c858e2e3626';
  v_tchc uuid := (select id from public.khoa_phong where ten = 'PHÒNG TCHC'); v_tckt uuid := (select id from public.khoa_phong where ten = 'PHÒNG TCKT');
  v_noi uuid := (select id from public.khoa_phong where ten = 'KHOA NỘI'); v_j jsonb; v_bang uuid; v_ten text;
begin
  if not public.co_quyen_cua(v_th, 'cham_abc', v_tchc) or public.co_quyen_cua(v_th, 'cham_abc', v_tckt) then raise exception 'sai: quyền ABC chị Thảo'; end if;
  if not public.co_quyen_cua(v_hi, 'cham_abc', v_tckt) or public.co_quyen_cua(v_hi, 'cham_abc', v_noi) then raise exception 'sai: quyền ABC chị Thu Hiền'; end if;
  if public.co_quyen_cua(v_th, 'xac_nhan_cong', v_tchc) or public.co_quyen_cua(v_hi, 'xac_nhan_cong', v_tckt) then raise exception 'sai: hai chị có quyền xác nhận'; end if;
  begin
    -- chị Thu Hiền: bảng công KHOA NỘI xem được (toàn viện) nhưng không có điểm ABC, không chấm ABC, không mở lại
    perform set_config('request.jwt.claims', jsonb_build_object('sub', (select auth_id from public.nguoi_dung where id = v_hi), 'role', 'authenticated')::text, true);
    if (select auth_id from public.nguoi_dung where id = v_hi) is null then raise exception using errcode = 'KT171', message = 'chị Thu Hiền chưa có tài khoản'; end if;
    v_j := public.quyen_bang_cong(v_noi);
    if (v_j->>'abc')::boolean or (v_j->>'xem_abc')::boolean or not (v_j->>'toan_vien')::boolean then raise exception 'sai: quyền KHOA NỘI của chị Thu Hiền %', v_j; end if;
    v_j := public.quyen_bang_cong(v_tckt);
    if not (v_j->>'abc')::boolean or not (v_j->>'xem_abc')::boolean or (v_j->>'xac_nhan')::boolean then raise exception 'sai: quyền PHÒNG TCKT của chị Thu Hiền %', v_j; end if;
    insert into public.bang_cong(khoa_phong_id, thang) values (v_noi, '2099-01-01') returning id into v_bang;
    insert into public.bang_cong_abc(bang_cong_id, nguoi_id, diem_chap_hanh, diem_chuyen_mon)
    select v_bang, n.id, 20, 50 from public.nguoi_dung n where n.hoat_dong and n.khoa_phong_id = v_noi limit 1;
    begin perform public.bang_cong_ghi_abc(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id',
        (select nguoi_id from public.bang_cong_abc where bang_cong_id = v_bang), 'chap_hanh', 10)));
      raise exception 'LỌT: chấm ABC khoa khác';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    update public.bang_cong set trang_thai = 'da_xac_nhan' where id = v_bang;
    begin perform public.bang_cong_mo_lai(v_bang); raise exception 'LỌT: Chấm công toàn viện mở lại được bảng';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if;
      if sqlerrm <> 'Chỉ trưởng khoa/phòng mở lại bảng công' then raise exception 'sai: mở lại báo "%"', sqlerrm; end if; end;
    -- chị Thảo: chấm ABC PHÒNG TCHC được, xác nhận không được
    perform set_config('request.jwt.claims', jsonb_build_object('sub', (select auth_id from public.nguoi_dung where id = v_th), 'role', 'authenticated')::text, true);
    insert into public.bang_cong(khoa_phong_id, thang) values (v_tchc, '2099-01-01') returning id into v_bang;
    perform public.bang_cong_ghi_abc(v_bang, jsonb_build_array(jsonb_build_object('nguoi_id', v_th, 'chap_hanh', 18, 'chuyen_mon', 45)));
    if (select diem_chap_hanh from public.bang_cong_abc where bang_cong_id = v_bang and nguoi_id = v_th) <> 18 then raise exception 'sai: không lưu điểm ABC'; end if;
    begin perform public.bang_cong_xac_nhan(v_bang); raise exception 'LỌT: chị Thảo xác nhận được bảng công';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    raise exception using errcode = 'KT170', message = 'xong';
  exception
    when sqlstate 'KT170' then raise notice 'Phần 4: chạy thử đạt, đã hoàn tác';
    when sqlstate 'KT171' then raise notice 'Phần 4: bỏ qua phần đăng nhập thử (%)', sqlerrm;
  end;
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay, trong một giao dịch, trước HOÀN TÁC của 2.17.0_ho_ly_thue_ngoai.sql nếu quay lại cả bản):
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2170b order by id loop execute r.dinh_nghia; end loop;
-- end $h$;
-- delete from public.nguoi_dung_quyen where quyen_ma = 'cham_abc';
-- delete from public.chuc_danh_quyen where quyen_ma = 'cham_abc';
-- delete from public.dm_quyen where ma = 'cham_abc';
-- update public.dm_quyen set mo_ta = 'Xác nhận bảng chấm công tháng, chấm điểm ABC của khoa/phòng' where ma = 'xac_nhan_cong';
-- update public.dm_quyen set mo_ta = 'Xem, xuất bảng chấm công mọi khoa/phòng; nhóm chấm công, chấm theo giờ; danh mục chấm công' where ma = 'cham_cong_toan_vien';
-- drop table public.sao_luu_ham_2170b;
-- notify pgrst, 'reload schema';
-- commit;

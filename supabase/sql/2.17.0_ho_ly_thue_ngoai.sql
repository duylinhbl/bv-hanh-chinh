-- 2.17.0: Tách đội hộ lý thuê ngoài khỏi phòng TCHC.
-- Anh Linh 23/12: "dàn hộ lý bồ tách ra dùm tui đc ko? tui ko quản nhân viên hộ lý, tui thuê ngoài cái team đó";
-- trả lời câu hỏi: "1 đúng, 2 đúng, 3 đúng, 4 trong thiết kế ko có hộ lý phần giao việc bỏ giao việc ra, sau này tui cần thì
-- chỉ giao đúng bà Trang tổ trưởng, còn h bỏ hết ra là đc. 5. bên đó tự xử, tui ko quản lý".
--   1. Lập đơn vị riêng "Hộ lý thuê ngoài", không thuộc phòng TCHC.
--   2. Không chấm công trên app.
--   3. Vẫn có tên trên lịch trực như hiện tại.
--   4. Không có trong giao việc, phát tin (danh sách người, danh sách khoa/phòng). Tài khoản giữ nguyên.
--   5. App không duyệt đơn nghỉ, đổi trực cho đội này (đơn vị không có trưởng bộ phận nên không ai lập được đơn nghỉ).
--
-- CSDL: thuộc tính của đơn vị, không thêm cột riêng cho từng phân hệ: khoa_phong.thue_ngoai.
-- Các hàm đọc thuộc tính này:
--   ds_khoa()                 danh sách khoa/phòng nhận việc, nhận tin, lịch công tác: bỏ đơn vị thuê ngoài
--   nguoi_dung_ds()           màn Người dùng & phân quyền: vẫn đủ mọi đơn vị (để chuyển người qua lại)
--   viec_form()               danh sách người nhận việc: bỏ người của đơn vị thuê ngoài
--   giao_viec(...)            chặn giao cho người hoặc đơn vị thuê ngoài
--   nguoi_nhan_thong_bao(...) người nhận tin phát: bỏ người của đơn vị thuê ngoài
--   bang_cong_ds(date)        danh sách khoa/phòng chấm công: bỏ đơn vị thuê ngoài
--   bang_cong_mo(uuid, date)  chặn mở bảng công của đơn vị thuê ngoài
-- Lịch trực (ds_nguoi_truc, lich_truc_mo) không đổi.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.17.0_ho_ly_thue_ngoai.sql
-- HOÀN TÁC ở cuối tệp. Định nghĩa hàm cũ lưu ở sao_luu_ham_2170, khoa cũ của từng người ở sao_luu_ho_ly_2170.

-- ===== Phần 0: đối chiếu =====
create or replace function pg_temp._dem(p_ham regprocedure, p_cu text) returns int language sql as $f$
  select (length(d) - length(replace(d, p_cu, ''))) / length(p_cu)
    from (select replace(pg_get_functiondef(p_ham), E'\r', '') d) x
$f$;

do $k$
declare r record; v_n int; v_ds text;
begin
  if to_regclass('public.sao_luu_ham_2170') is not null then raise exception 'Đã có bảng sao_luu_ham_2170: đổi tên bảng đó trước khi chạy lại'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'khoa_phong' and column_name = 'thue_ngoai') then
    raise exception 'Đã có cột khoa_phong.thue_ngoai'; end if;
  if exists (select 1 from public.khoa_phong where ten = 'HỘ LÝ THUÊ NGOÀI') then raise exception 'Đã có đơn vị HỘ LÝ THUÊ NGOÀI'; end if;
  if not exists (select 1 from public.khoa_phong where ten = 'PHÒNG TCHC') then raise exception 'Không có PHÒNG TCHC'; end if;

  -- Đúng 5 người của đội (công ty Nano, thêm từ 2.4.0, không tài khoản), không hơn không kém.
  select string_agg(n.ho_ten || ' | ' || coalesce(n.chuc_vu, '-') || ' | tài khoản=' || (n.auth_id is not null) || ' | dung_app=' || n.dung_app, E'\n' order by n.ho_ten)
    into v_ds from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
   where n.hoat_dong and k.ten = 'PHÒNG TCHC'
     and (not n.dung_app or n.chuc_vu ilike '%vệ sinh%' or n.chuc_vu ilike '%hộ lý%' or n.nghe_nghiep_ma in ('ho_ly', 've_sinh'));
  raise notice E'Người có thể thuộc đội hộ lý ở PHÒNG TCHC:\n%', v_ds;
  select count(*) into v_n from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
   where n.hoat_dong and k.ten = 'PHÒNG TCHC'
     and n.ho_ten in ('Bùi Thị Diễm Hương', 'Huỳnh Thị Thu Sương', 'Lâm Phước Hậu', 'Nguyễn Ngọc Thảo Trang', 'Nguyễn Thị Ngọc Lan');
  if v_n <> 5 then raise exception 'Tìm thấy % trong 5 người của đội hộ lý ở PHÒNG TCHC. Dừng lại', v_n; end if;
  if exists (select 1 from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
              where n.hoat_dong and k.ten = 'PHÒNG TCHC'
                and (not n.dung_app or n.chuc_vu ilike '%vệ sinh%' or n.chuc_vu ilike '%hộ lý%' or n.nghe_nghiep_ma in ('ho_ly', 've_sinh'))
                and n.ho_ten not in ('Bùi Thị Diễm Hương', 'Huỳnh Thị Thu Sương', 'Lâm Phước Hậu', 'Nguyễn Ngọc Thảo Trang', 'Nguyễn Thị Ngọc Lan')) then
    raise exception 'PHÒNG TCHC còn người khác giống đội hộ lý (danh sách ở trên). Dừng lại để anh Linh xem'; end if;

  -- Mỗi đoạn cần thay có đúng 1 chỗ.
  for r in select x.f::regprocedure f, x.s from (values
    ('public.viec_form()', $s$from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.hoat_dong), '[]'::jsonb),$s$),
    ('public.giao_viec(uuid,text,text,uuid,timestamptz,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])',
       $s$if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;$s$),
    ('public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)', $s$where n.hoat_dong and n.auth_id is not null and n.id is distinct from p_tru$s$),
    ('public.nguoi_dung_ds()', $s$from ds_khoa() k), '[]'::jsonb)$s$),
    ('public.bang_cong_ds(date)', $s$where k.loai <> 'bgd' and (v_tv$s$),
    ('public.bang_cong_mo(uuid,date)', $s$if p_khoa is null or not exists (select 1 from khoa_phong where id = p_khoa) then raise exception 'Chưa chọn khoa/phòng'; end if;$s$)
    ) x(f, s) loop
    v_n := pg_temp._dem(r.f, r.s);
    if v_n <> 1 then raise exception 'Hàm % có % chỗ "%", mong 1. Dừng lại', r.f, v_n, left(r.s, 80); end if;
  end loop;
  if replace(pg_get_functiondef('public.ds_khoa()'::regprocedure), E'\r', '') not like '%select id,ten from khoa_phong order by ten%' then
    raise exception 'ds_khoa đã khác bản 17/12. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2170 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2170 enable row level security;
revoke all on public.sao_luu_ham_2170 from public, anon, authenticated;
insert into public.sao_luu_ham_2170 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
 where p.oid in ('public.ds_khoa()'::regprocedure, 'public.viec_form()'::regprocedure,
   'public.giao_viec(uuid,text,text,uuid,timestamptz,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])'::regprocedure,
   'public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)'::regprocedure, 'public.nguoi_dung_ds()'::regprocedure,
   'public.bang_cong_ds(date)'::regprocedure, 'public.bang_cong_mo(uuid,date)'::regprocedure);

-- ===== Phần 2: đơn vị thuê ngoài =====
alter table public.khoa_phong add column thue_ngoai boolean not null default false;
comment on column public.khoa_phong.thue_ngoai is 'true: đơn vị thuê ngoài (vd hộ lý). Có trong danh bạ và lịch trực; không nhận việc, không nhận tin phát, không chấm công trên app';

insert into public.khoa_phong (ten, loai, duoc_phat_thong_bao, ten_vb, thue_ngoai)
values ('HỘ LÝ THUÊ NGOÀI', 'phong', false, 'Hộ lý thuê ngoài', true);

create table public.sao_luu_ho_ly_2170 (nguoi_id uuid primary key, ho_ten text not null, khoa_cu uuid not null, luc timestamptz not null default now());
alter table public.sao_luu_ho_ly_2170 enable row level security;
revoke all on public.sao_luu_ho_ly_2170 from public, anon, authenticated;
insert into public.sao_luu_ho_ly_2170 (nguoi_id, ho_ten, khoa_cu)
select n.id, n.ho_ten, n.khoa_phong_id from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
 where n.hoat_dong and k.ten = 'PHÒNG TCHC'
   and n.ho_ten in ('Bùi Thị Diễm Hương', 'Huỳnh Thị Thu Sương', 'Lâm Phước Hậu', 'Nguyễn Ngọc Thảo Trang', 'Nguyễn Thị Ngọc Lan');
update public.nguoi_dung set khoa_phong_id = (select id from public.khoa_phong where ten = 'HỘ LÝ THUÊ NGOÀI')
 where id in (select nguoi_id from public.sao_luu_ho_ly_2170);

-- Bảng công phòng TCHC đang chấm: bỏ các dòng của đội (đã lưu lại). Bảng đã xác nhận giữ nguyên.
create table public.sao_luu_cong_2170 as
select 'o' bang, to_jsonb(o) dong from public.bang_cong_o o join public.bang_cong b on b.id = o.bang_cong_id
 where b.trang_thai = 'dang_cham' and o.nguoi_id in (select nguoi_id from public.sao_luu_ho_ly_2170)
union all
select 'lam_them', to_jsonb(t) from public.bang_cong_lam_them t join public.bang_cong b on b.id = t.bang_cong_id
 where b.trang_thai = 'dang_cham' and t.nguoi_id in (select nguoi_id from public.sao_luu_ho_ly_2170)
union all
select 'abc', to_jsonb(a) from public.bang_cong_abc a join public.bang_cong b on b.id = a.bang_cong_id
 where b.trang_thai = 'dang_cham' and a.nguoi_id in (select nguoi_id from public.sao_luu_ho_ly_2170);
alter table public.sao_luu_cong_2170 enable row level security;
revoke all on public.sao_luu_cong_2170 from public, anon, authenticated;
delete from public.bang_cong_o o using public.bang_cong b
 where b.id = o.bang_cong_id and b.trang_thai = 'dang_cham' and o.nguoi_id in (select nguoi_id from public.sao_luu_ho_ly_2170);
delete from public.bang_cong_lam_them t using public.bang_cong b
 where b.id = t.bang_cong_id and b.trang_thai = 'dang_cham' and t.nguoi_id in (select nguoi_id from public.sao_luu_ho_ly_2170);
delete from public.bang_cong_abc a using public.bang_cong b
 where b.id = a.bang_cong_id and b.trang_thai = 'dang_cham' and a.nguoi_id in (select nguoi_id from public.sao_luu_ho_ly_2170);

do $n$
begin
  raise notice 'Đã chuyển % người sang HỘ LÝ THUÊ NGOÀI; bỏ % dòng bảng công đang chấm',
    (select count(*) from public.sao_luu_ho_ly_2170), (select count(*) from public.sao_luu_cong_2170);
end $n$;

-- ===== Phần 3: hàm =====
create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- Khoa/phòng nhận việc, nhận tin, lịch công tác: không có đơn vị thuê ngoài.
create or replace function public.ds_khoa()
returns table(id uuid, ten text) language sql security definer set search_path to 'public' as $f$
  select id, ten from khoa_phong where not thue_ngoai order by ten
$f$;

-- Màn Người dùng & phân quyền vẫn thấy mọi đơn vị.
select pg_temp._thay('public.nguoi_dung_ds()'::regprocedure,
  $s$from ds_khoa() k), '[]'::jsonb)$s$,
  $s$from (select kp.id, kp.ten from khoa_phong kp) k), '[]'::jsonb)$s$);

select pg_temp._thay('public.viec_form()'::regprocedure,
  $s$from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.hoat_dong), '[]'::jsonb),$s$,
  $s$from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.hoat_dong and not coalesce(k.thue_ngoai, false)), '[]'::jsonb),$s$);

select pg_temp._thay('public.giao_viec(uuid,text,text,uuid,timestamptz,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])'::regprocedure,
  $s$if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;$s$,
  $s$if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;
  if exists (select 1 from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
              where k.thue_ngoai and (n.id = p_nguoi_nhan or n.id = any(coalesce(p_phoi_hop, '{}'))))
     or exists (select 1 from khoa_phong k where k.thue_ngoai and k.id = any(coalesce(p_khoa, '{}'))) then
    raise exception 'Không giao việc cho đơn vị thuê ngoài'; end if;$s$);

select pg_temp._thay('public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)'::regprocedure,
  $s$where n.hoat_dong and n.auth_id is not null and n.id is distinct from p_tru$s$,
  $s$where n.hoat_dong and n.auth_id is not null and n.id is distinct from p_tru
     and not exists (select 1 from khoa_phong k where k.id = n.khoa_phong_id and k.thue_ngoai)$s$);

select pg_temp._thay('public.bang_cong_ds(date)'::regprocedure,
  $s$where k.loai <> 'bgd' and (v_tv$s$,
  $s$where k.loai <> 'bgd' and not k.thue_ngoai and (v_tv$s$);

select pg_temp._thay('public.bang_cong_mo(uuid,date)'::regprocedure,
  $s$if p_khoa is null or not exists (select 1 from khoa_phong where id = p_khoa) then raise exception 'Chưa chọn khoa/phòng'; end if;$s$,
  $s$if p_khoa is null or not exists (select 1 from khoa_phong where id = p_khoa) then raise exception 'Chưa chọn khoa/phòng'; end if;
  if exists (select 1 from khoa_phong where id = p_khoa and thue_ngoai) then raise exception 'Đơn vị thuê ngoài không chấm công trên app'; end if;$s$);

-- create or replace giữ nguyên quyền đã cấp.

-- ===== Phần 4: chạy thử (tự hoàn tác) =====
do $t$
declare v_dv uuid := (select id from public.khoa_phong where ten = 'HỘ LÝ THUÊ NGOÀI'); v_hl uuid; v_tv record; v_j jsonb;
begin
  select nguoi_id into v_hl from public.sao_luu_ho_ly_2170 order by ho_ten limit 1;
  if exists (select 1 from public.ds_khoa() where id = v_dv) then raise exception 'sai: ds_khoa còn đơn vị thuê ngoài'; end if;
  if (select count(*) from public.ds_khoa()) <> (select count(*) from public.khoa_phong) - 1 then raise exception 'sai: ds_khoa thiếu khoa/phòng'; end if;
  if not (public.nguoi_dung_ds() -> 'khoa') @> jsonb_build_array(jsonb_build_object('id', v_dv)) then raise exception 'sai: màn Người dùng không có đơn vị thuê ngoài'; end if;
  if exists (select 1 from jsonb_array_elements(public.viec_form() -> 'nguoi') x where (x->>'id')::uuid in (select nguoi_id from public.sao_luu_ho_ly_2170)) then
    raise exception 'sai: form giao việc còn người của đội hộ lý'; end if;
  if not exists (select 1 from jsonb_array_elements(public.viec_form() -> 'nguoi') x
                  where (x->>'ho_ten') = 'Lê Thanh Thảo') then raise exception 'sai: form giao việc mất người phòng TCHC'; end if;
  if (select count(*) from public.nguoi_dung where khoa_phong_id = v_dv) <> 5 then raise exception 'sai: đơn vị không đủ 5 người'; end if;
  begin
    -- người có quyền chấm công toàn viện, đăng nhập được
    select n.id, n.auth_id a into v_tv from public.nguoi_dung n
     where n.hoat_dong and n.auth_id is not null and public.co_quyen_cua(n.id, 'cham_cong_toan_vien') order by n.ho_ten limit 1;
    if v_tv.id is not null then
      perform set_config('request.jwt.claims', jsonb_build_object('sub', v_tv.a, 'role', 'authenticated')::text, true);
      v_j := public.bang_cong_ds((now() at time zone 'Asia/Ho_Chi_Minh')::date);
      if (v_j -> 'khoa') @> jsonb_build_array(jsonb_build_object('id', v_dv)) then raise exception 'sai: chấm công còn đơn vị thuê ngoài'; end if;
      begin perform public.bang_cong_mo(v_dv, (now() at time zone 'Asia/Ho_Chi_Minh')::date); raise exception 'LỌT: mở được bảng công đơn vị thuê ngoài';
      exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
      begin perform public.giao_viec(gen_random_uuid(), 'Thử 2.17.0', null, v_hl, null, 1::smallint, null, null, null, null, null, null, null);
        raise exception 'LỌT: giao được việc cho hộ lý';
      exception when others then if sqlerrm like 'LỌT%' then raise; end if;
        if sqlerrm <> 'Không giao việc cho đơn vị thuê ngoài' then raise exception 'sai: giao việc cho hộ lý báo "%"', sqlerrm; end if; end;
    else raise notice 'Phần 4: không có người chấm công toàn viện đăng nhập được, bỏ qua phần thử bảng công, giao việc';
    end if;
    -- tin phát toàn bộ nhân viên: đội hộ lý không nhận, kể cả khi có tài khoản
    update public.nguoi_dung set auth_id = coalesce(auth_id, gen_random_uuid()) where id = v_hl;
    if exists (select 1 from public.nguoi_nhan_thong_bao(true, '{}', true, null) x(id) where x.id = v_hl) then raise exception 'sai: hộ lý nhận tin phát'; end if;
    raise exception using errcode = 'KT170', message = 'xong';
  exception when sqlstate 'KT170' then raise notice 'Phần 4: chạy thử đạt, đã hoàn tác';
  end;
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại 2.16.1), trong một giao dịch:
-- begin;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2170 order by id loop execute r.dinh_nghia; end loop;
-- end $h$;
-- update public.nguoi_dung n set khoa_phong_id = s.khoa_cu from public.sao_luu_ho_ly_2170 s where s.nguoi_id = n.id;
-- insert into public.bang_cong_o select (jsonb_populate_record(null::public.bang_cong_o, dong)).* from public.sao_luu_cong_2170 where bang = 'o';
-- insert into public.bang_cong_lam_them select (jsonb_populate_record(null::public.bang_cong_lam_them, dong)).* from public.sao_luu_cong_2170 where bang = 'lam_them';
-- insert into public.bang_cong_abc select (jsonb_populate_record(null::public.bang_cong_abc, dong)).* from public.sao_luu_cong_2170 where bang = 'abc';
-- delete from public.khoa_phong where ten = 'HỘ LÝ THUÊ NGOÀI';
-- alter table public.khoa_phong drop column thue_ngoai;
-- drop table public.sao_luu_cong_2170, public.sao_luu_ho_ly_2170, public.sao_luu_ham_2170;
-- notify pgrst, 'reload schema';
-- commit;

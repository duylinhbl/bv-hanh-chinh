-- 3.1.0: Văn bản đến làm theo iOffice VNPT: vào sổ cấp số đến; Mới chỉ giữ văn bản của bệnh viện; lịch tuần không vào Mới.
-- Anh Linh 30/12/2026 18:50: "trình thì phải có số đến, h số đến ở đâu cũng ko thấy? rồi lịch có rồi thì văn bản đến ko cần báo lịch nửa,
-- các văn bản đến thì cái nào của bv thôi chứ nhỉ? … sao ko làm giống nó luôn nhỉ?"; 18:58 chốt:
--   1. Vào sổ: thao tác Vào sổ cấp số đến ngay; Trình làm sau (như văn thư VNPT). Trình văn bản chưa vào sổ thì vào sổ luôn.
--   2. Số đến app tự cấp, sổ theo năm: năm mới bắt đầu lại từ 1 (văn bản đã có số năm 2026 giữ nguyên).
--   3. Mới chỉ nhận văn bản ghi tên bệnh viện ở Nơi nhận. Gửi chung "các đơn vị trực thuộc", không đọc được Nơi nhận → thẻ Khác, không báo.
--   4. Lịch làm việc tuần không vào Mới, không báo; chỉ xem ở thẻ Lịch công ty.
-- Trạng thái mới: cho_trinh (đã vào sổ, chờ trình), khac, lich. Kết quả lọc mới: chung. Thẻ Bỏ qua gộp vào thẻ Không liên quan.
-- Sửa đúng chỗ trong thân các hàm đang chạy (mỗi chỗ phải thấy đúng 1 lần), phần còn lại giữ nguyên.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.1.0_van_ban_den_vao_so.sql (sau 2.20.0). Cùng lúc thay công cụ tools/ioffice (lọc ra "chung").
-- HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regprocedure('public.van_ban_den_dem()') is null then raise exception 'Chưa chạy 2.20.0_van_ban_den_nut.sql. Dừng lại'; end if;
  if to_regprocedure('public.van_ban_den_vao_so(uuid)') is not null then raise exception 'Đã có van_ban_den_vao_so: tệp này đã chạy rồi'; end if;
  if exists (select 1 from public.van_ban_den where trang_thai = 'cho_loc' and loc is not null) then
    raise notice 'Có văn bản đang chờ lọc lại; lượt lấy sau lọc theo luật mới';
  end if;
end $k$;

create table public.sao_luu_ham_310_vbd (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_310_vbd enable row level security;
revoke all on public.sao_luu_ham_310_vbd from public, anon, authenticated;
insert into public.sao_luu_ham_310_vbd(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('van_ban_den_ds', 'van_ban_den_mo', 'van_ban_den_trinh', 'van_ban_den_bo_qua',
                                              'van_ban_den_loc', 'van_ban_den_dem', 'lich_cong_ty_can_doc');
do $k$ begin if (select count(*) from public.sao_luu_ham_310_vbd) <> 7 then raise exception 'Thiếu hàm cần sửa. Dừng lại'; end if; end $k$;
create table public.sao_luu_vbd_310 as select id, trang_thai, loc from public.van_ban_den;
alter table public.sao_luu_vbd_310 enable row level security;
revoke all on public.sao_luu_vbd_310 from public, anon, authenticated;

-- ===== Phần 1: trạng thái, kết quả lọc, thao tác =====
alter table public.van_ban_den drop constraint van_ban_den_trang_thai_check;
alter table public.van_ban_den add constraint van_ban_den_trang_thai_check
  check (trang_thai in ('cho_loc', 'moi', 'cho_trinh', 'khac', 'lich', 'khong_lq', 'bo_qua', 'cho_phe', 'da_giao', 'da_luu'));
alter table public.van_ban_den drop constraint van_ban_den_loc_check;
alter table public.van_ban_den add constraint van_ban_den_loc_check check (loc in ('dinh', 'chung', 'khong_dinh', 'khong_doc'));
comment on column public.van_ban_den.loc is 'Kết quả lọc Nơi nhận: dinh (có tên bệnh viện, vào Mới), chung (gửi chung các đơn vị, thẻ Khác), khong_dinh (Không liên quan), khong_doc (không đọc được, thẻ Khác)';
comment on column public.van_ban_den.trang_thai is 'cho_loc, moi (chưa vào sổ), cho_trinh (đã vào sổ), khac, lich (lịch làm việc tuần), khong_lq, bo_qua, cho_phe, da_giao, da_luu';
comment on table public.van_ban_den is 'Văn bản đến: lấy tự động từ iOffice tập đoàn (nguon vrg_*) hoặc nhập tay. Số đến cấp khi vào sổ (hoặc trình), sổ theo năm';
alter table public.van_ban_den_xu_ly drop constraint van_ban_den_xu_ly_thao_tac_check;
alter table public.van_ban_den_xu_ly add constraint van_ban_den_xu_ly_thao_tac_check
  check (thao_tac in ('vao_so', 'trinh', 'giao', 'luu', 'bo_qua', 'dua_lai'));

-- ===== Phần 2: hàm mới =====
-- Văn bản lịch làm việc tuần của Công ty (một chỗ cho cả lọc và đọc lịch).
create function public.la_lich_cong_ty(p_trich_yeu text)
returns boolean language sql immutable set search_path to 'public' as $f$
  select coalesce(p_trich_yeu ~* 'lịch\s+(làm\s+việc|công\s+tác)|chương\s+trình\s+(làm\s+việc|công\s+tác)', false)
$f$;

-- Cấp số đến (sổ theo năm, khoá theo năm để không trùng số). Chỉ hàm vào sổ, trình gọi.
create function public.van_ban_den_cap_so(p_id uuid, p_nguoi uuid)
returns int language plpgsql security definer set search_path to 'public' as $f$
declare v_nam smallint := extract(year from (now() at time zone 'Asia/Ho_Chi_Minh'))::smallint; v_so int;
begin
  perform pg_advisory_xact_lock(hashtext('so_den_van_ban'), v_nam);
  if exists (select 1 from van_ban_den where id = p_id and so_den is not null) then raise exception 'Văn bản đã vào sổ'; end if;
  select coalesce(max(so_den), 0) + 1 into v_so from van_ban_den where nam = v_nam;
  update van_ban_den set nam = v_nam, so_den = v_so, ngay_den = (now() at time zone 'Asia/Ho_Chi_Minh')::date, sua_luc = now() where id = p_id;
  insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, y_kien, xong_luc)
  values (p_id, 'vao_so', p_nguoi, 'Số đến ' || v_so || '/' || v_nam, now());
  return v_so;
end $f$;

-- Vào sổ (người có quyền Trình văn bản): cấp số đến, chuyển sang thẻ Chờ trình.
create function public.van_ban_den_vao_so(p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_toi uuid := (select h.id from nd_hien_tai() h); v van_ban_den%rowtype; v_so int;
begin
  if v_toi is null then raise exception 'Chưa đăng nhập'; end if;
  if not co_quyen('trinh_van_ban') then raise exception 'Chỉ người được giao trình văn bản'; end if;
  select * into v from van_ban_den where id = p_id for update;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  if v.so_den is not null then raise exception 'Văn bản đã vào sổ'; end if;
  if v.trang_thai not in ('moi', 'khac', 'bo_qua', 'khong_lq') then raise exception 'Văn bản đã đổi trạng thái, mở lại để xem'; end if;
  v_so := van_ban_den_cap_so(p_id, v_toi);
  update van_ban_den set trang_thai = 'cho_trinh', sua_luc = now() where id = p_id;
  return jsonb_build_object('so_den', v_so, 'nam', (select nam from van_ban_den where id = p_id));
end $f$;

-- ===== Phần 3: sửa đúng chỗ trong hàm đang chạy =====
create function pg_temp.sua_ham(p_ham text, p_cu text[], p_moi text[]) returns void language plpgsql as $s$
declare d text := replace((select dinh_nghia from public.sao_luu_ham_310_vbd where ham = p_ham), E'\r', ''); i int;
begin
  if d is null then raise exception 'Không có hàm %', p_ham; end if;
  for i in 1 .. array_length(p_cu, 1) loop
    if (length(d) - length(replace(d, p_cu[i], ''))) / length(p_cu[i]) <> 1 then
      raise exception 'Hàm % khác bản đang chạy (chỗ sửa thứ % không thấy đúng 1 lần). Dừng lại', p_ham, i;
    end if;
    d := replace(d, p_cu[i], p_moi[i]);
  end loop;
  execute d;
end $s$;

-- Lọc: Mới chỉ văn bản ghi tên bệnh viện; gửi chung, không đọc được → Khác; lịch tuần → lich. Chỉ Mới mới báo.
select pg_temp.sua_ham('van_ban_den_loc(text,jsonb)', array[
$c$declare r jsonb; v_moi int := 0; v_khong int := 0; v_bao int := 0; v_cu text; v_nguoi uuid[];$c$,
$c$    if coalesce(r->>'loc', '') not in ('dinh', 'khong_dinh', 'khong_doc') then continue; end if;
    select loc into v_cu from van_ban_den where id = (r->>'id')::uuid and nguon = p_nguon and trang_thai = 'cho_loc' for update;
    if not found then continue; end if;
    update van_ban_den set loc = r->>'loc', noi_nhan = left(nullif(btrim(r->>'noi_nhan'), ''), 2000),
           trang_thai = case when r->>'loc' = 'khong_dinh' then 'khong_lq' else 'moi' end, sua_luc = now()
     where id = (r->>'id')::uuid;
    if r->>'loc' = 'khong_dinh' then v_khong := v_khong + 1;
    else v_moi := v_moi + 1; if v_cu is null then v_bao := v_bao + 1; end if;   -- lọc lại: đã báo lần trước
    end if;$c$,
$c$  return jsonb_build_object('moi', v_moi, 'khong_lq', v_khong, 'bao', v_bao);$c$
], array[
$c$declare r jsonb; v_moi int := 0; v_khong int := 0; v_khac int := 0; v_lich int := 0; v_bao int := 0; v_cu text; v_tt text; v_nguoi uuid[];$c$,
$c$    if coalesce(r->>'loc', '') not in ('dinh', 'chung', 'khong_dinh', 'khong_doc') then continue; end if;
    select loc, case when la_lich_cong_ty(trich_yeu) then 'lich' end into v_cu, v_tt
      from van_ban_den where id = (r->>'id')::uuid and nguon = p_nguon and trang_thai = 'cho_loc' for update;
    if not found then continue; end if;
    -- 3.1.0: Mới chỉ văn bản ghi tên bệnh viện; gửi chung, không đọc được → Khác; lịch tuần → Lịch công ty. Chỉ Mới mới báo.
    v_tt := coalesce(v_tt, case r->>'loc' when 'dinh' then 'moi' when 'khong_dinh' then 'khong_lq' else 'khac' end);
    update van_ban_den set loc = r->>'loc', noi_nhan = left(nullif(btrim(r->>'noi_nhan'), ''), 2000), trang_thai = v_tt, sua_luc = now()
     where id = (r->>'id')::uuid;
    case v_tt
      when 'moi' then v_moi := v_moi + 1; if v_cu is null then v_bao := v_bao + 1; end if;   -- lọc lại: đã báo lần trước
      when 'khong_lq' then v_khong := v_khong + 1;
      when 'lich' then v_lich := v_lich + 1;
      else v_khac := v_khac + 1;
    end case;$c$,
$c$  return jsonb_build_object('moi', v_moi, 'khac', v_khac, 'khong_lq', v_khong, 'lich', v_lich, 'bao', v_bao);$c$
]);

-- Danh sách: thẻ Chờ trình, Khác; Bỏ qua gộp vào Không liên quan (thẻ bo_qua giữ cho bản app cũ).
select pg_temp.sua_ham('van_ban_den_ds(text,text,integer)', array[
$c$  if p_the not in ('moi', 'bo_qua', 'khong_lq', 'cho_phe', 'xem_biet', 'so') then raise exception 'Thẻ không đúng'; end if;
  if p_the in ('moi', 'bo_qua', 'khong_lq') and not (v_q->>'trinh')::boolean then raise exception 'Chỉ người trình xem văn bản mới'; end if;$c$,
$c$       when 'khong_lq' then v.trang_thai = 'khong_lq'$c$,
$c$      'moi', case when (v_q->>'trinh')::boolean then (select count(*) from van_ban_den where trang_thai = 'moi') else 0 end,$c$
], array[
$c$  if p_the not in ('moi', 'cho_trinh', 'khac', 'bo_qua', 'khong_lq', 'cho_phe', 'xem_biet', 'so') then raise exception 'Thẻ không đúng'; end if;
  if p_the in ('moi', 'cho_trinh', 'khac', 'bo_qua', 'khong_lq') and not (v_q->>'trinh')::boolean then raise exception 'Chỉ người trình xem văn bản mới'; end if;$c$,
$c$       when 'khong_lq' then v.trang_thai in ('khong_lq', 'bo_qua')
       when 'cho_trinh' then v.trang_thai = 'cho_trinh'
       when 'khac' then v.trang_thai = 'khac'$c$,
$c$      'moi', case when (v_q->>'trinh')::boolean then (select count(*) from van_ban_den where trang_thai = 'moi') else 0 end,
      'cho_trinh', case when (v_q->>'trinh')::boolean then (select count(*) from van_ban_den where trang_thai = 'cho_trinh') else 0 end,
      'khac', case when (v_q->>'trinh')::boolean then (select count(*) from van_ban_den where trang_thai = 'khac') else 0 end,$c$
]);

-- Mở: trình được cả văn bản Chờ trình, Khác; vào sổ được văn bản chưa có số.
select pg_temp.sua_ham('van_ban_den_mo(uuid)', array[
$c$    'trinh_duoc', (v_q->>'trinh')::boolean and v.trang_thai in ('moi', 'bo_qua', 'khong_lq'),$c$
], array[
$c$    'trinh_duoc', (v_q->>'trinh')::boolean and v.trang_thai in ('moi', 'cho_trinh', 'khac', 'bo_qua', 'khong_lq'),
    'vao_so_duoc', (v_q->>'trinh')::boolean and v.so_den is null and v.trang_thai in ('moi', 'khac', 'bo_qua', 'khong_lq'),$c$
]);

-- Trình: văn bản chưa vào sổ thì vào sổ luôn; đã vào sổ thì giữ số.
select pg_temp.sua_ham('van_ban_den_trinh(uuid,uuid,uuid[],date,text)', array[
$c$  if v.trang_thai not in ('moi', 'bo_qua', 'khong_lq') then raise exception 'Văn bản đã trình'; end if;$c$,
$c$  perform pg_advisory_xact_lock(hashtext('so_den_van_ban'), v_nam);
  select coalesce(max(so_den), 0) + 1 into v_so from van_ban_den where nam = v_nam;
  update van_ban_den set trang_thai = 'cho_phe', nam = v_nam, so_den = v_so, ngay_den = (now() at time zone 'Asia/Ho_Chi_Minh')::date,
         han_xu_ly = p_han, sua_luc = now() where id = p_id;$c$
], array[
$c$  if v.trang_thai not in ('moi', 'cho_trinh', 'khac', 'bo_qua', 'khong_lq') then raise exception 'Văn bản đã trình'; end if;$c$,
$c$  if v.so_den is null then v_so := van_ban_den_cap_so(p_id, v_toi.id); select nam into v_nam from van_ban_den where id = p_id;
  else v_so := v.so_den; v_nam := v.nam; end if;
  update van_ban_den set trang_thai = 'cho_phe', han_xu_ly = p_han, sua_luc = now() where id = p_id;$c$
]);

-- Bỏ qua: văn bản Mới, Khác chưa vào sổ. Đưa lại Mới: Bỏ qua, Không liên quan, Khác.
select pg_temp.sua_ham('van_ban_den_bo_qua(uuid,boolean)', array[
$c$  if (p_bo and v.trang_thai <> 'moi') or (not p_bo and v.trang_thai not in ('bo_qua', 'khong_lq')) then raise exception 'Văn bản đã đổi trạng thái, mở lại để xem'; end if;$c$
], array[
$c$  if (p_bo and (v.trang_thai not in ('moi', 'khac') or v.so_den is not null))
     or (not p_bo and v.trang_thai not in ('bo_qua', 'khong_lq', 'khac')) then raise exception 'Văn bản đã đổi trạng thái, mở lại để xem'; end if;$c$
]);

-- Số trên nút Văn bản đến: người trình đếm cả văn bản đã vào sổ chờ trình.
select pg_temp.sua_ham('van_ban_den_dem()', array[
$c$(select count(*) from van_ban_den where trang_thai = 'moi')$c$
], array[
$c$(select count(*) from van_ban_den where trang_thai in ('moi', 'cho_trinh'))$c$
]);

select pg_temp.sua_ham('lich_cong_ty_can_doc(integer)', array[
$c$             and v.trich_yeu ~* 'lịch\s+(làm\s+việc|công\s+tác)|chương\s+trình\s+(làm\s+việc|công\s+tác)'$c$
], array[
$c$             and la_lich_cong_ty(v.trich_yeu)$c$
]);

-- ===== Phần 4: quyền gọi hàm =====
revoke all on function public.la_lich_cong_ty(text) from public, anon;
grant execute on function public.la_lich_cong_ty(text) to authenticated, service_role;
revoke all on function public.van_ban_den_cap_so(uuid, uuid) from public, anon, authenticated;
revoke all on function public.van_ban_den_vao_so(uuid) from public, anon;
grant execute on function public.van_ban_den_vao_so(uuid) to authenticated, service_role;
revoke all on function public.van_ban_den_loc(text, jsonb), public.lich_cong_ty_can_doc(int) from public, anon, authenticated;
grant execute on function public.van_ban_den_loc(text, jsonb), public.lich_cong_ty_can_doc(int) to service_role;

-- ===== Phần 5: xếp lại văn bản chưa vào sổ =====
-- Lịch tuần → lich; Mới mà Nơi nhận không ghi tên bệnh viện → Khác (gửi chung: loc chung); Mới không đọc được → Khác.
-- Cụm tên bệnh viện giống công cụ (tools/ioffice/nghiep_vu.py DINH_BV, DINH_BV_KD).
do $x$
declare v_lich int; v_chung int; v_doc int;
begin
  update public.van_ban_den set trang_thai = 'lich', sua_luc = now()
   where so_den is null and trang_thai in ('moi', 'bo_qua', 'khong_lq') and public.la_lich_cong_ty(trich_yeu);
  get diagnostics v_lich = row_count;
  update public.van_ban_den set trang_thai = 'khac', loc = 'chung', sua_luc = now()
   where so_den is null and trang_thai = 'moi' and loc = 'dinh'
     and coalesce(noi_nhan, '') !~* '(bệnh\s*viện|\mbv\M|\mbvđk\M|\mbvcs\M|bÖnh\s*viÖn|beänh\s*vieän|benh\s*vien|\mbvdk\M)';
  get diagnostics v_chung = row_count;
  update public.van_ban_den set trang_thai = 'khac', sua_luc = now() where so_den is null and trang_thai = 'moi' and loc = 'khong_doc';
  get diagnostics v_doc = row_count;
  raise notice 'Xếp lại: lịch tuần %, gửi chung → Khác %, không đọc được → Khác %; còn ở Mới %',
    v_lich, v_chung, v_doc, (select count(*) from public.van_ban_den where trang_thai = 'moi');
end $x$;

notify pgrst, 'reload schema';

-- ===== Phần 6: chạy thử (tự lùi) =====
do $t$
declare v_a uuid; v_b uuid; v_c uuid; v_d uuid; v_r jsonb; v_s1 int; v_s2 int; v_n uuid := (select id from nguoi_dung order by ho_ten limit 1);
begin
  begin
    if has_function_privilege('anon', 'public.van_ban_den_vao_so(uuid)', 'execute') then raise exception 'LỌT: khách gọi được vào sổ'; end if;
    if has_function_privilege('authenticated', 'public.van_ban_den_cap_so(uuid,uuid)', 'execute') then raise exception 'LỌT: người dùng gọi thẳng cấp số'; end if;
    if has_function_privilege('authenticated', 'public.van_ban_den_loc(text,jsonb)', 'execute') then raise exception 'LỌT: người dùng gọi được lọc'; end if;
    perform van_ban_den_nhan('vrg_noi_bo', '[{"ma_nguon":"KT310-A","trich_yeu":"Thử 3.1.0 A"},{"ma_nguon":"KT310-B","trich_yeu":"Thử 3.1.0 B"},
      {"ma_nguon":"KT310-C","trich_yeu":"Lịch làm việc của Ban lãnh đạo Công ty tuần 01"},{"ma_nguon":"KT310-D","trich_yeu":"Thử 3.1.0 D"}]'::jsonb);
    select id into v_a from van_ban_den where ma_nguon = 'KT310-A';
    select id into v_b from van_ban_den where ma_nguon = 'KT310-B';
    select id into v_c from van_ban_den where ma_nguon = 'KT310-C';
    select id into v_d from van_ban_den where ma_nguon = 'KT310-D';
    v_r := van_ban_den_loc('vrg_noi_bo', jsonb_build_array(jsonb_build_object('id', v_a, 'loc', 'dinh', 'noi_nhan', 'Bệnh viện'),
             jsonb_build_object('id', v_b, 'loc', 'chung', 'noi_nhan', 'Các đơn vị trực thuộc'),
             jsonb_build_object('id', v_c, 'loc', 'dinh', 'noi_nhan', 'Bệnh viện'), jsonb_build_object('id', v_d, 'loc', 'khong_doc')));
    if (v_r->>'moi')::int <> 1 or (v_r->>'khac')::int <> 2 or (v_r->>'lich')::int <> 1 or (v_r->>'bao')::int <> 1 then raise exception 'LỖI lọc: %', v_r; end if;
    if (select string_agg(trang_thai, ',' order by ma_nguon) from van_ban_den where ma_nguon like 'KT310-%') <> 'moi,khac,lich,khac' then
      raise exception 'LỖI: trạng thái sau lọc %', (select string_agg(trang_thai, ',' order by ma_nguon) from van_ban_den where ma_nguon like 'KT310-%'); end if;
    -- Cấp số liền nhau, không trùng; trình văn bản đã vào sổ giữ số; trình văn bản chưa vào sổ cấp số tiếp theo.
    v_s1 := van_ban_den_cap_so(v_a, v_n);
    update van_ban_den set trang_thai = 'cho_trinh' where id = v_a;
    v_s2 := van_ban_den_cap_so(v_b, v_n);
    if v_s2 <> v_s1 + 1 then raise exception 'LỖI: số đến không liền nhau % %', v_s1, v_s2; end if;
    begin perform van_ban_den_cap_so(v_a, v_n); raise exception 'LỌT: cấp số 2 lần';
    exception when raise_exception then if sqlerrm like 'LỌT%' then raise; end if; end;
    if (select thao_tac from van_ban_den_xu_ly where van_ban_den_id = v_a order by id limit 1) <> 'vao_so' then raise exception 'LỖI: chưa ghi bước vào sổ'; end if;
    raise exception using errcode = 'KT310', message = 'xong';
  exception when sqlstate 'KT310' then raise notice '3.1.0 vào sổ văn bản đến: chạy thử đạt, đã hoàn tác';
  end;
end $t$;

-- HOÀN TÁC (chạy tay khi cần quay lại 3.0.2; công cụ tools/ioffice cũng về bản trước):
-- begin;
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_310_vbd loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.van_ban_den_loc(text, jsonb), public.lich_cong_ty_can_doc(int) from public, anon, authenticated;
-- grant execute on function public.van_ban_den_loc(text, jsonb), public.lich_cong_ty_can_doc(int) to service_role;
-- -- Văn bản Chờ trình, Khác, lịch về Mới (đã có số thì giữ; bản cũ trình lại cấp số mới). Gửi chung về dính như bản cũ.
-- update public.van_ban_den set trang_thai = 'moi' where trang_thai in ('cho_trinh', 'khac', 'lich');
-- update public.van_ban_den set loc = 'dinh' where loc = 'chung';
-- delete from public.van_ban_den_xu_ly where thao_tac = 'vao_so';
-- alter table public.van_ban_den_xu_ly drop constraint van_ban_den_xu_ly_thao_tac_check;
-- alter table public.van_ban_den_xu_ly add constraint van_ban_den_xu_ly_thao_tac_check check (thao_tac in ('trinh', 'giao', 'luu', 'bo_qua', 'dua_lai'));
-- alter table public.van_ban_den drop constraint van_ban_den_loc_check;
-- alter table public.van_ban_den add constraint van_ban_den_loc_check check (loc in ('dinh', 'khong_dinh', 'khong_doc'));
-- alter table public.van_ban_den drop constraint van_ban_den_trang_thai_check;
-- alter table public.van_ban_den add constraint van_ban_den_trang_thai_check check (trang_thai in ('cho_loc', 'moi', 'khong_lq', 'bo_qua', 'cho_phe', 'da_giao', 'da_luu'));
-- drop function public.van_ban_den_vao_so(uuid), public.van_ban_den_cap_so(uuid, uuid), public.la_lich_cong_ty(text);
-- drop table public.sao_luu_ham_310_vbd, public.sao_luu_vbd_310;
-- notify pgrst, 'reload schema';
-- commit;

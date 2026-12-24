-- 2.19.0: Lịch công ty — lịch làm việc tuần của Ban lãnh đạo Công ty (văn bản lịch lấy từ iOffice tập đoàn) hiện thành bảng theo ngày.
-- Anh Linh 24/12/2026: "tách phần lịch công ty cho tui nhìn trực quan hơn là nhấn chọn"; bảng theo ngày (giờ, nội dung, thành phần,
-- địa điểm), tô nổi dòng có Bệnh viện đa khoa, bí thư các chi bộ, công đoàn bộ phận, các đơn vị; chỉ anh và chị Thảo xem.
--   * Công cụ máy chủ (tools/ioffice/lich_cong_ty.py) tách tệp PDF lịch tuần thành mục, ghi vào lich_cong_ty, lich_cong_ty_muc.
--   * Quyền mới xem_lich_cong_ty (cấp theo người ở Người dùng và phân quyền); cụm từ tô nổi ở dm_lich_cong_ty_to.
--   * Không đổi văn bản đến: văn bản lịch vẫn nằm trong sổ như mọi văn bản khác.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.19.0_lich_cong_ty.sql (sau 2.18.3). HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regprocedure('public.van_ban_den_tep_xong(bigint,text,bigint,text,text,text)') is null then raise exception 'Chưa chạy 2.18.2. Dừng lại'; end if;
  if to_regclass('public.lich_cong_ty') is not null then raise exception 'Đã có bảng lich_cong_ty: tệp này đã chạy rồi'; end if;
end $k$;

-- ===== Phần 1: bảng =====
create table public.lich_cong_ty (
  id bigint generated always as identity primary key,
  van_ban_den_id uuid not null unique references public.van_ban_den(id) on delete cascade,
  tu_ngay date not null,
  den_ngay date not null check (den_ngay >= tu_ngay),
  ngay_ban_hanh date,
  cach text not null check (cach in ('ke_bang', 'uoc_luong')),
  so_muc int not null default 0,
  doc_luc timestamptz not null default now()
);
comment on table public.lich_cong_ty is 'Lịch làm việc tuần của Ban lãnh đạo Công ty, tách từ văn bản lịch iOffice (mỗi văn bản một bản; tuần có bản bổ sung thì lấy bản ban hành sau)';
create index lich_cong_ty_tu_ngay_idx on public.lich_cong_ty(tu_ngay);
create table public.lich_cong_ty_muc (
  id bigint generated always as identity primary key,
  lich_id bigint not null references public.lich_cong_ty(id) on delete cascade,
  thu_tu int not null,
  ngay date,
  thu text not null default '',
  ghi_chu_ngay text not null default '',
  gio text not null default '',
  noi_dung text not null default '',
  thanh_phan text not null default '',
  dia_diem text not null default '',
  chuan_bi text not null default ''
);
create index lich_cong_ty_muc_lich_id_idx on public.lich_cong_ty_muc(lich_id);
create table public.dm_lich_cong_ty_to (
  cum_tu text primary key check (length(btrim(cum_tu)) > 0),
  thu_tu smallint not null default 0
);
comment on table public.dm_lich_cong_ty_to is 'Cụm từ tô nổi dòng trong Lịch công ty (không phân biệt hoa thường, dấu)';
insert into public.dm_lich_cong_ty_to(cum_tu, thu_tu) values
  ('Bệnh viện', 1), ('BVĐK', 2), ('BV', 3), ('Bí thư các chi bộ', 4), ('Công đoàn bộ phận', 5), ('Các đơn vị', 6);
alter table public.lich_cong_ty enable row level security;
alter table public.lich_cong_ty_muc enable row level security;
alter table public.dm_lich_cong_ty_to enable row level security;
revoke all on public.lich_cong_ty, public.lich_cong_ty_muc, public.dm_lich_cong_ty_to from public, anon, authenticated;

-- ===== Phần 2: quyền =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
select 'xem_lich_cong_ty', 'Xem lịch công ty', 'Xem lịch làm việc tuần của Ban lãnh đạo Công ty', false,
       (select coalesce(max(thu_tu), 0) from public.dm_quyen where phan_he_ma = 'qlhc') + 1;
do $c$
declare r record; v_n int := 0;
begin
  for r in select n.id, n.ho_ten from public.nguoi_dung n
            where n.hoat_dong and n.ho_ten in ('Bùi Lê Duy Linh', 'Lê Thanh Thảo') loop
    insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu) values (r.id, 'xem_lich_cong_ty', true, '2.19.0: lịch công ty')
    on conflict do nothing;
    v_n := v_n + 1;
    raise notice 'Cấp xem_lich_cong_ty cho %', r.ho_ten;
  end loop;
  if v_n <> 2 then raise notice 'Chú ý: cấp được % người (cần 2: anh Linh, chị Thảo)', v_n; end if;
end $c$;

-- ===== Phần 3: hàm =====
-- Văn bản lịch chưa tách (cho công cụ máy chủ). Tệp phải tải xong.
create or replace function public.lich_cong_ty_can_doc(p_so int)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'ngay_ban_hanh', v.ngay_ban_hanh,
           'tep', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'file_path', t.file_path, 'xem_path', t.xem_path) order by t.id), '[]'::jsonb)
                     from van_ban_den_tep t where t.van_ban_den_id = v.id)) order by v.ngay_ban_hanh desc nulls last), '[]'::jsonb)
    from (select v.* from van_ban_den v
           where v.nguon in ('vrg_noi_bo', 'vrg_den')
             and v.trich_yeu ~* 'lịch\s+(làm\s+việc|công\s+tác)|chương\s+trình\s+(làm\s+việc|công\s+tác)'
             and not exists (select 1 from lich_cong_ty l where l.van_ban_den_id = v.id)
             and exists (select 1 from van_ban_den_tep t where t.van_ban_den_id = v.id)
             and not exists (select 1 from van_ban_den_tep t where t.van_ban_den_id = v.id and t.file_path is null and t.loi is null)
           order by v.ngay_ban_hanh desc nulls last limit greatest(coalesce(p_so, 20), 1)) v
$f$;

-- Ghi kết quả tách (cho công cụ máy chủ): thay toàn bộ mục của văn bản.
create or replace function public.lich_cong_ty_ghi(p_vbd uuid, p jsonb)
returns bigint language plpgsql security definer set search_path to 'public' as $f$
declare v_id bigint; v_m jsonb; v_i int := 0;
begin
  if not exists (select 1 from van_ban_den where id = p_vbd) then raise exception 'Không có văn bản %', p_vbd; end if;
  insert into lich_cong_ty(van_ban_den_id, tu_ngay, den_ngay, ngay_ban_hanh, cach, so_muc)
  values (p_vbd, (p->>'tu_ngay')::date, (p->>'den_ngay')::date, (select ngay_ban_hanh from van_ban_den where id = p_vbd),
          coalesce(p->>'cach', 'ke_bang'), jsonb_array_length(coalesce(p->'muc', '[]'::jsonb)))
  on conflict (van_ban_den_id) do update set tu_ngay = excluded.tu_ngay, den_ngay = excluded.den_ngay, cach = excluded.cach,
      so_muc = excluded.so_muc, ngay_ban_hanh = excluded.ngay_ban_hanh, doc_luc = now()
  returning id into v_id;
  delete from lich_cong_ty_muc where lich_id = v_id;
  for v_m in select * from jsonb_array_elements(coalesce(p->'muc', '[]'::jsonb)) loop
    v_i := v_i + 1;
    insert into lich_cong_ty_muc(lich_id, thu_tu, ngay, thu, ghi_chu_ngay, gio, noi_dung, thanh_phan, dia_diem, chuan_bi)
    values (v_id, v_i, nullif(v_m->>'ngay', '')::date, left(coalesce(v_m->>'thu', ''), 20), left(coalesce(v_m->>'ghi_chu_ngay', ''), 40),
            left(coalesce(v_m->>'gio', ''), 20), left(coalesce(v_m->>'noi_dung', ''), 4000), left(coalesce(v_m->>'thanh_phan', ''), 2000),
            left(coalesce(v_m->>'dia_diem', ''), 1000), left(coalesce(v_m->>'chuan_bi', ''), 1000));
  end loop;
  return v_id;
end $f$;

-- Xem lịch một tuần (người có quyền xem_lich_cong_ty). p_tu_ngay null: tuần có hôm nay, không có thì tuần gần nhất.
-- Tuần có nhiều bản (bổ sung): lấy bản ban hành sau cùng.
create or replace function public.lich_cong_ty_xem(p_tu_ngay date default null)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; v_tu date; l lich_cong_ty%rowtype;
begin
  if not coalesce(co_quyen('xem_lich_cong_ty'), false) then raise exception 'Không có quyền xem lịch công ty'; end if;
  v_tu := coalesce(p_tu_ngay,
                   (select max(tu_ngay) from lich_cong_ty where v_hom between tu_ngay and den_ngay + 2),
                   (select max(tu_ngay) from lich_cong_ty where tu_ngay <= v_hom),
                   (select min(tu_ngay) from lich_cong_ty));
  select * into l from lich_cong_ty where tu_ngay = v_tu order by ngay_ban_hanh desc nulls last, doc_luc desc limit 1;
  return jsonb_build_object(
    'tuan', case when l.id is null then null else jsonb_build_object('tu_ngay', l.tu_ngay, 'den_ngay', l.den_ngay, 'ngay_ban_hanh', l.ngay_ban_hanh,
              'van_ban_den_id', l.van_ban_den_id, 'so_ky_hieu', (select so_ky_hieu from van_ban_den where id = l.van_ban_den_id), 'cach', l.cach,
              'so_ban', (select count(*) from lich_cong_ty where tu_ngay = l.tu_ngay)) end,
    'truoc', (select max(tu_ngay) from lich_cong_ty where tu_ngay < v_tu),
    'sau', (select min(tu_ngay) from lich_cong_ty where tu_ngay > v_tu),
    'muc', coalesce((select jsonb_agg(jsonb_build_object('ngay', m.ngay, 'thu', m.thu, 'ghi_chu_ngay', m.ghi_chu_ngay, 'gio', m.gio,
              'noi_dung', m.noi_dung, 'thanh_phan', m.thanh_phan, 'dia_diem', m.dia_diem, 'chuan_bi', m.chuan_bi) order by m.thu_tu)
              from lich_cong_ty_muc m where m.lich_id = l.id), '[]'::jsonb),
    'to', coalesce((select jsonb_agg(cum_tu order by thu_tu) from dm_lich_cong_ty_to), '[]'::jsonb));
end $f$;

revoke all on function public.lich_cong_ty_can_doc(int), public.lich_cong_ty_ghi(uuid, jsonb), public.lich_cong_ty_xem(date) from public, anon, authenticated;
grant execute on function public.lich_cong_ty_can_doc(int), public.lich_cong_ty_ghi(uuid, jsonb) to service_role;
grant execute on function public.lich_cong_ty_xem(date) to authenticated, service_role;

notify pgrst, 'reload schema';

-- ===== Phần 4: chạy thử (tự lùi) =====
do $t$
declare v_vbd uuid; v_l bigint; v_r jsonb;
begin
  perform van_ban_den_nhan('vrg_noi_bo', '[{"ma_nguon":"KT2190","trich_yeu":"Lịch làm việc của Ban lãnh đạo Công ty tuần 52","tep":[{"ma_nguon":"KT2190-T","file_ten":"lich.pdf"}]}]'::jsonb);
  select id into v_vbd from van_ban_den where ma_nguon = 'KT2190';
  if exists (select 1 from jsonb_array_elements(lich_cong_ty_can_doc(500)) x where (x->>'id')::uuid = v_vbd) then
    raise exception 'LỌT: tệp chưa tải xong thì chưa tách'; end if;
  perform van_ban_den_tep_xong((select id from van_ban_den_tep where van_ban_den_id = v_vbd), v_vbd || '/1.pdf', 10, null, 'lich.pdf', v_vbd || '/1.pdf');
  if not exists (select 1 from jsonb_array_elements(lich_cong_ty_can_doc(500)) x where (x->>'id')::uuid = v_vbd) then
    raise exception 'LỌT: văn bản lịch đã tải tệp phải nằm trong danh sách tách'; end if;
  v_l := lich_cong_ty_ghi(v_vbd, '{"tu_ngay":"2026-12-21","den_ngay":"2026-12-25","cach":"ke_bang","muc":[{"ngay":"2026-12-21","thu":"Thứ hai","gio":"09:30","noi_dung":"Họp","dia_diem":"Bệnh viện"},{"ngay":"2026-12-22","thu":"Thứ ba","gio":"07:00","noi_dung":"Đi Hà Nội"}]}'::jsonb);
  if (select count(*) from lich_cong_ty_muc where lich_id = v_l) <> 2 then raise exception 'LỌT: phải ghi 2 mục'; end if;
  v_l := lich_cong_ty_ghi(v_vbd, '{"tu_ngay":"2026-12-21","den_ngay":"2026-12-25","cach":"ke_bang","muc":[{"ngay":"2026-12-21","gio":"09:30","noi_dung":"Họp lại"}]}'::jsonb);
  if (select count(*) from lich_cong_ty_muc where lich_id = v_l) <> 1 then raise exception 'LỌT: ghi lại phải thay mục cũ'; end if;
  if exists (select 1 from jsonb_array_elements(lich_cong_ty_can_doc(500)) x where (x->>'id')::uuid = v_vbd) then
    raise exception 'LỌT: đã tách thì không nằm trong danh sách nữa'; end if;
  begin
    v_r := lich_cong_ty_xem(null);
    raise exception 'LỌT: không có quyền vẫn xem được';
  exception when raise_exception then
    if sqlerrm like 'LỌT%' then raise; end if;
  end;
  if has_function_privilege('authenticated', 'public.lich_cong_ty_ghi(uuid, jsonb)', 'execute') then raise exception 'LỌT: người đăng nhập ghi được lịch'; end if;
  raise exception using errcode = 'KT191', message = 'xong';
exception when sqlstate 'KT191' then raise notice '2.19.0 lịch công ty: chạy thử đạt, đã hoàn tác';
end $t$;

-- HOÀN TÁC (chạy tay khi cần quay lại; công cụ tools/ioffice về bản 2.18.3):
-- begin;
-- drop function public.lich_cong_ty_can_doc(int), public.lich_cong_ty_ghi(uuid, jsonb), public.lich_cong_ty_xem(date);
-- delete from public.nguoi_dung_quyen where quyen_ma = 'xem_lich_cong_ty';
-- delete from public.chuc_danh_quyen where quyen_ma = 'xem_lich_cong_ty';
-- delete from public.dm_quyen where ma = 'xem_lich_cong_ty';
-- drop table public.lich_cong_ty_muc, public.lich_cong_ty, public.dm_lich_cong_ty_to;
-- notify pgrst, 'reload schema';
-- commit;

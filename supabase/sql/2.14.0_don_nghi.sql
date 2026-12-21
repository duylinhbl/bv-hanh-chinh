-- 2.14.0: Đơn nghỉ cho mọi nhân viên (sườn cho bảng công); có ca trực thì kèm điều chỉnh ca.
-- Anh Linh 21/12: "khoa, phòng nào của khoa phòng đó thấy nhân sự … chọn tài xế thì chỉ có tx thôi, còn chọn đ d thì show chức danh đ d";
--   "ko cần thiết phải có ca, ko có ca nghỉ vẫn ghi nhận chấm công nhé, vì sắp tới tui đưa bản công dô";
--   "Tạm màn trực đi … Bảng công nhiều lắm, mai tui đưa ông, h chỉ build cái sườn trước.
--    Tui và Thảo chỉ thấy phòng mình thôi, ko chơi cả viện nhé".
--
-- 1. Đơn nghỉ (don_nghi): một đơn = một người nghỉ một khoảng ngày, một loại nghỉ. Ghi cho mọi nhân viên, có ca trực hay không.
--    Bảng công sau này đọc theo người, theo ngày từ bảng này (chỉ đơn trang_thai = 'da_duyet').
--    Loại nghỉ là danh mục riêng (dm_loai_nghi): tệp này để sẵn 4 loại tạm, chỉnh theo bảng công sau.
-- 2. Người lập: người có quyền "Lập đơn nghỉ" (mã cũ dieu_chinh_truc) chỉ lập cho người cùng khoa/phòng với mình,
--    kể cả quản trị. Trưởng bộ phận của khoa/phòng người nghỉ duyệt (người lập là trưởng bộ phận thì bỏ bước này;
--    trưởng bộ phận nghỉ thì quản trị duyệt). Người nghỉ có ca trực từ hôm nay trở đi trong các ngày nghỉ thì đơn kèm
--    phần điều chỉnh ca (don_nghi_ca, mỗi vị trí một dòng), phòng KHTH xác nhận thì lịch mới đổi. Không có ca: duyệt là xong.
-- 3. Nghề trực của vị trí (vi_tri_truc.nghe_nghiep): app chỉ gợi ý người thay đúng nghề, cùng khoa/phòng người lập.
--    Máy chủ không chặn theo nghề (thiếu người thì vẫn xếp được người đang có tên trên lịch).
-- 4. Bảng nghi_phep_truc (2.13.0) chuyển hết sang don_nghi + don_nghi_ca (giữ nguyên id, loại 'phep_nam'),
--    rồi đổi tên thành sao_luu_nghi_phep_truc_2140 (không ai đọc được). Các hàm 2.13.0 của bảng đó bị xoá.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.14.0_don_nghi.sql
-- Phần 0 dừng lại nếu máy chủ khác bản đang chạy. Phần 9 chạy thử trọn luồng trên ca giả năm 2099 rồi tự hoàn tác.
-- HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2140.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if coalesce((select md5(replace(p.prosrc, E'\r', '')) from pg_proc p where p.oid = to_regprocedure('public.lich_truc_mo(date)'))
              <> 'a1f17d93fe23b3750ca1fd80c1846e10', true) then
    raise exception 'Hàm lich_truc_mo trên máy chủ khác bản 2.13.0, dừng lại'; end if;
  if to_regclass('public.nghi_phep_truc') is null then raise exception 'Chưa có bảng nghi_phep_truc (2.13.0)'; end if;
  if to_regprocedure('public.tao_nghi_phep_truc(smallint,uuid,date,date,text,jsonb)') is null then raise exception 'Thiếu hàm 2.13.0'; end if;
  if to_regclass('public.dm_nghe_nghiep') is null then raise exception 'Chưa có bảng dm_nghe_nghiep (2.11.0)'; end if;
  if to_regclass('public.don_nghi') is not null then raise exception 'Đã có bảng don_nghi: tệp này đã chạy rồi'; end if;
  if to_regclass('public.sao_luu_ham_2140') is not null then raise exception 'Đã có bảng sao_luu_ham_2140: đổi tên bảng đó trước khi chạy lại'; end if;
  if not exists (select 1 from dm_quyen where ma = 'dieu_chinh_truc') then raise exception 'Thiếu quyền dieu_chinh_truc (2.13.0)'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2140 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2140 enable row level security;
revoke all on public.sao_luu_ham_2140 from public, anon, authenticated;
insert into public.sao_luu_ham_2140 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid)
from pg_proc p where p.oid in ('public.lich_truc_mo(date)'::regprocedure, 'public.kiem_thu()'::regprocedure,
  'public.tao_nghi_phep_truc(smallint,uuid,date,date,text,jsonb)'::regprocedure,
  'public.duyet_nghi_phep_truc(uuid,boolean,text)'::regprocedure,
  'public.khth_xac_nhan_nghi_phep(uuid,boolean,text)'::regprocedure,
  'public.huy_nghi_phep_truc(uuid)'::regprocedure,
  'public.mo_ta_nghi_phep(public.nghi_phep_truc)'::regprocedure,
  'public.vi_tri_dieu_chinh_duoc()'::regprocedure);

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không tìm thấy đoạn cần thay trong %', p_ham; end if;
  if position(p_cu in substr(v_d, position(p_cu in v_d) + 1)) > 0 then raise exception 'Đoạn cần thay xuất hiện hơn 1 lần trong %', p_ham; end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: danh mục loại nghỉ, nghề trực của vị trí, tên quyền =====
create table public.dm_loai_nghi (
  ma text primary key check (ma ~ '^[a-z][a-z0-9_]{1,39}$'),
  ten text not null check (length(trim(ten)) between 1 and 80),
  hoat_dong boolean not null default true,
  thu_tu int not null default 0
);
comment on table public.dm_loai_nghi is 'Loại nghỉ của đơn nghỉ (bảng công đọc theo mã). Không đổi mã, muốn thôi thì ẩn';
create unique index dm_loai_nghi_ten_uq on public.dm_loai_nghi(lower(trim(ten)));
alter table public.dm_loai_nghi enable row level security;
revoke all on public.dm_loai_nghi from public, anon, authenticated;
grant select on public.dm_loai_nghi to authenticated;
create policy dln_xem on public.dm_loai_nghi for select to authenticated using (true);
-- Tạm 4 loại; anh Linh đưa bảng công thì chỉnh.
insert into public.dm_loai_nghi(ma, ten, thu_tu) values
  ('phep_nam', 'Nghỉ phép năm', 10), ('om', 'Nghỉ ốm', 20), ('viec_rieng', 'Nghỉ việc riêng', 30), ('khong_luong', 'Nghỉ không lương', 40);

alter table public.vi_tri_truc add column nghe_nghiep text[];
comment on column public.vi_tri_truc.nghe_nghiep is 'Mã nghề (dm_nghe_nghiep) được trực vị trí này, dùng gợi ý người thay. Trống: không lọc theo nghề';
update public.vi_tri_truc v set nghe_nghiep = m.nghe from (values
  ('truc_vien', array['bac_si']), ('kt_ngoai', array['dieu_duong']), ('sieu_am', array['bac_si', 'ktv_hinh_anh']),
  ('dd_cap_cuu', array['dieu_duong']), ('noi', array['dieu_duong', 'y_si']), ('nhi', array['dieu_duong']),
  ('ngoai', array['dieu_duong']), ('san', array['ho_sinh']), ('xn', array['ktv_xet_nghiem']), ('tai_xe', array['lai_xe']),
  ('it', array['cong_nghe_thong_tin'])) m(ma, nghe)
 where v.ma = m.ma;

update public.dm_quyen set ten = 'Lập đơn nghỉ',
  mo_ta = 'Lập đơn nghỉ cho người trong khoa/phòng mình; có ca trực thì xếp người thay, trưởng bộ phận duyệt, phòng KHTH xác nhận'
 where ma = 'dieu_chinh_truc';

-- ===== Phần 3: bảng đơn nghỉ =====
create table public.don_nghi (
  id uuid primary key default gen_random_uuid(),
  nguoi_nghi uuid not null references public.nguoi_dung(id),
  khoa_phong_id uuid references public.khoa_phong(id),           -- khoa/phòng của người nghỉ lúc lập (trưởng bộ phận duyệt)
  loai_nghi_ma text not null references public.dm_loai_nghi(ma),
  tu_ngay date not null,
  den_ngay date not null,
  ly_do text check (ly_do is null or length(ly_do) <= 300),
  trang_thai text not null default 'cho_truong' check (trang_thai in ('cho_truong', 'cho_khth', 'da_duyet', 'tu_choi', 'huy')),
  nguoi_lap uuid not null references public.nguoi_dung(id),
  tao_luc timestamptz not null default now(),
  nguoi_duyet uuid references public.nguoi_dung(id),
  duyet_luc timestamptz,
  nguoi_xac_nhan uuid references public.nguoi_dung(id),
  xac_nhan_luc timestamptz,
  y_kien_tu_choi text,
  xong_luc timestamptz,
  constraint don_nghi_khoang_ngay check (den_ngay >= tu_ngay and den_ngay - tu_ngay <= 365)
);
comment on table public.don_nghi is 'Đơn nghỉ của nhân viên. Bảng công đọc đơn da_duyet theo người, theo ngày';
create index don_nghi_nguoi_ngay_idx on public.don_nghi(nguoi_nghi, tu_ngay);
create index don_nghi_cho_idx on public.don_nghi(trang_thai) where trang_thai in ('cho_truong', 'cho_khth');
create index don_nghi_tao_luc_idx on public.don_nghi(tao_luc desc);
create index don_nghi_khoa_phong_id_idx on public.don_nghi(khoa_phong_id);
create index don_nghi_loai_nghi_ma_idx on public.don_nghi(loai_nghi_ma);
create index don_nghi_nguoi_lap_idx on public.don_nghi(nguoi_lap);
create index don_nghi_nguoi_duyet_idx on public.don_nghi(nguoi_duyet);
create index don_nghi_nguoi_xac_nhan_idx on public.don_nghi(nguoi_xac_nhan);

-- Điều chỉnh ca kèm đơn: mỗi vị trí một dòng. ca_cu: lịch các ngày có ca của người nghỉ lúc lập; ca_moi: đủ người các ngày đó sau điều chỉnh.
create table public.don_nghi_ca (
  don_nghi_id uuid not null references public.don_nghi(id) on delete cascade,
  vi_tri_id smallint not null references public.vi_tri_truc(id),
  ca_cu jsonb not null,
  ca_moi jsonb not null,
  primary key (don_nghi_id, vi_tri_id)
);
create index don_nghi_ca_vi_tri_id_idx on public.don_nghi_ca(vi_tri_id);

-- Ai xem được 1 đơn: người nghỉ, người lập, người lập đơn của khoa đó, trưởng bộ phận khoa đó,
-- phòng KHTH (đơn có ca), quản trị. Ghi: chỉ qua các hàm bên dưới.
-- Hàm chạy quyền chủ (không qua RLS) nên hai chính sách dưới không gọi vòng lẫn nhau.
create or replace function public.xem_don_nghi(p_id uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select h.id in (d.nguoi_nghi, d.nguoi_lap)
      or la_truong_bo_phan(h.id, d.khoa_phong_id)
      or (d.khoa_phong_id = h.khoa_phong_id and co_quyen('dieu_chinh_truc', d.khoa_phong_id))
      or (duoc_xep() and exists (select 1 from don_nghi_ca c where c.don_nghi_id = d.id))
      or co_quyen('quan_tri')
    from don_nghi d cross join nd_hien_tai() h where d.id = p_id), false)
$f$;
revoke all on function public.xem_don_nghi(uuid) from public, anon;
grant execute on function public.xem_don_nghi(uuid) to authenticated, service_role;

alter table public.don_nghi enable row level security;
alter table public.don_nghi_ca enable row level security;
revoke all on public.don_nghi, public.don_nghi_ca from public, anon, authenticated;
grant select on public.don_nghi, public.don_nghi_ca to authenticated;
create policy dn_xem on public.don_nghi for select to authenticated using (xem_don_nghi(id));
create policy dnc_xem on public.don_nghi_ca for select to authenticated using (xem_don_nghi(don_nghi_id));

-- ===== Phần 4: chuyển đề nghị 2.13.0 sang đơn nghỉ =====
insert into public.don_nghi(id, nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, ly_do, trang_thai, nguoi_lap, tao_luc,
                            nguoi_duyet, duyet_luc, nguoi_xac_nhan, xac_nhan_luc, y_kien_tu_choi, xong_luc)
select t.id, t.nguoi_nghi, n.khoa_phong_id, 'phep_nam', t.tu_ngay, t.den_ngay, nullif(trim(t.ly_do), ''),
       case t.trang_thai when 'da_doi' then 'da_duyet' else t.trang_thai end, t.nguoi_xep, t.tao_luc,
       t.nguoi_duyet, t.duyet_luc, t.nguoi_xac_nhan, t.xac_nhan_luc, t.y_kien_tu_choi, t.xong_luc
  from public.nghi_phep_truc t join public.nguoi_dung n on n.id = t.nguoi_nghi;
insert into public.don_nghi_ca(don_nghi_id, vi_tri_id, ca_cu, ca_moi)
select t.id, t.vi_tri_id, t.ca_cu, t.ca_moi from public.nghi_phep_truc t;
do $c$ begin raise notice 'Đã chuyển % đề nghị 2.13.0 sang đơn nghỉ', (select count(*) from public.don_nghi); end $c$;

drop function public.tao_nghi_phep_truc(smallint, uuid, date, date, text, jsonb);
drop function public.duyet_nghi_phep_truc(uuid, boolean, text);
drop function public.khth_xac_nhan_nghi_phep(uuid, boolean, text);
drop function public.huy_nghi_phep_truc(uuid);
drop function public.mo_ta_nghi_phep(public.nghi_phep_truc);
drop function public.vi_tri_dieu_chinh_duoc();
drop policy npt_xem on public.nghi_phep_truc;
revoke all on public.nghi_phep_truc from public, anon, authenticated;
alter table public.nghi_phep_truc rename to sao_luu_nghi_phep_truc_2140;

-- ===== Phần 5: mô tả, người nhận =====
create or replace function public.mo_ta_don_nghi(p_id uuid)
returns text language sql stable security definer set search_path to 'public' as $f$
  select n.ho_ten || ' ' || lower(l.ten)
      || case when d.tu_ngay = d.den_ngay then ' ngày ' || to_char(d.tu_ngay, 'DD/MM')
              else ' từ ' || to_char(d.tu_ngay, 'DD/MM') || ' đến ' || to_char(d.den_ngay, 'DD/MM') end
      || coalesce('. Lý do: ' || nullif(trim(d.ly_do), ''), '') || '.'
      || coalesce((select string_agg(E'\nLịch ' || v.ten || ' sau điều chỉnh:' || coalesce((
               select string_agg(E'\n' || to_char(x.ngay, 'DD/MM') || ': ' || x.ds, '' order by x.ngay)
                 from (select y.ngay, string_agg(coalesce(v.nhan_o[y.thu_tu + 1] || ' ', '') || m.ho_ten, ', ' order by y.thu_tu) ds
                         from jsonb_to_recordset(c.ca_moi) y(ngay date, thu_tu int, nguoi_id uuid)
                         join nguoi_dung m on m.id = y.nguoi_id group by y.ngay) x), ''), '' order by v.id)
           from don_nghi_ca c join vi_tri_truc v on v.id = c.vi_tri_id where c.don_nghi_id = d.id), '')
    from don_nghi d join nguoi_dung n on n.id = d.nguoi_nghi join dm_loai_nghi l on l.ma = d.loai_nghi_ma
   where d.id = p_id
$f$;
revoke all on function public.mo_ta_don_nghi(uuid) from public, anon, authenticated;

-- Người duyệt đơn: trưởng bộ phận khoa/phòng người nghỉ, trừ chính người nghỉ; không có ai thì quản trị.
create or replace function public.ds_duyet_don_nghi(p_khoa uuid, p_nghi uuid)
returns uuid[] language sql stable security definer set search_path to 'public' as $f$
  select coalesce(nullif(array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null
                                  and n.id <> p_nghi and la_truong_bo_phan(n.id, p_khoa)), '{}'),
                  array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.id <> p_nghi
                           and co_quyen_cua(n.id, 'quan_tri')))
$f$;
revoke all on function public.ds_duyet_don_nghi(uuid, uuid) from public, anon, authenticated;

-- ===== Phần 6: các bước =====
-- Lập. p_ca: mọi ô của các vị trí, các ngày người nghỉ có ca (từ hôm nay trở đi) SAU điều chỉnh:
-- [{vi_tri_id, ngay, thu_tu, nguoi_id}], nguoi_id null = để trống. Không có ca thì [].
create or replace function public.tao_don_nghi(p_nguoi_nghi uuid, p_loai text, p_tu date, p_den date, p_ly_do text, p_ca jsonb)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare
  v_me uuid; v_khoa_toi uuid; v_hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_ten text; v_khoa uuid; v_ca jsonb := coalesce(p_ca, '[]'::jsonb); v_ngay date; v_vt text;
  v_co_ca boolean; v_truong boolean; v_tt text; v_id uuid;
begin
  select id, khoa_phong_id into v_me, v_khoa_toi from nd_hien_tai();
  if v_me is null then raise exception 'Chưa đăng nhập'; end if;
  if v_khoa_toi is null or not co_quyen('dieu_chinh_truc', v_khoa_toi) then raise exception 'Không có quyền lập đơn nghỉ'; end if;
  select ho_ten, khoa_phong_id into v_ten, v_khoa from nguoi_dung where id = p_nguoi_nghi and hoat_dong;
  if v_ten is null then raise exception 'Không tìm thấy người nghỉ'; end if;
  if v_khoa is distinct from v_khoa_toi then raise exception 'Chỉ lập đơn nghỉ cho người trong khoa/phòng mình'; end if;
  if not exists (select 1 from dm_loai_nghi where ma = p_loai and hoat_dong) then raise exception 'Chọn loại nghỉ'; end if;
  if p_tu is null or p_den is null or p_den < p_tu then raise exception 'Khoảng ngày không hợp lệ'; end if;
  if p_tu < v_hom - 31 then raise exception 'Chỉ ghi đơn nghỉ trong vòng 31 ngày đã qua'; end if;
  if p_den - p_tu > 365 then raise exception 'Mỗi đơn tối đa 366 ngày'; end if;
  if length(coalesce(p_ly_do, '')) > 300 then raise exception 'Lý do tối đa 300 ký tự'; end if;
  if exists (select 1 from don_nghi d where d.nguoi_nghi = p_nguoi_nghi and d.trang_thai in ('cho_truong', 'cho_khth', 'da_duyet')
              and d.tu_ngay <= p_den and d.den_ngay >= p_tu) then
    raise exception '% đã có đơn nghỉ trùng các ngày này', v_ten; end if;

  -- Các ô của người nghỉ từ hôm nay trở đi trong các ngày nghỉ (ngày đã qua giữ nguyên lịch).
  if to_regclass('pg_temp._o') is not null then drop table pg_temp._o; end if;
  if to_regclass('pg_temp._c') is not null then drop table pg_temp._c; end if;
  create temp table _o on commit drop as
    select distinct l.vi_tri_id, l.ngay from lich_truc l
     where l.nguoi_id = p_nguoi_nghi and l.ngay between greatest(p_tu, v_hom) and p_den;
  v_co_ca := exists (select 1 from _o);

  if jsonb_typeof(v_ca) <> 'array' then raise exception 'Thiếu danh sách ca'; end if;
  create temp table _c on commit drop as
    select x.vi_tri_id, x.ngay, x.thu_tu, x.nguoi_id from jsonb_to_recordset(v_ca) x(vi_tri_id smallint, ngay date, thu_tu int, nguoi_id uuid);
  if exists (select 1 from _c where vi_tri_id is null or ngay is null or thu_tu is null
              or not exists (select 1 from _o where _o.vi_tri_id = _c.vi_tri_id and _o.ngay = _c.ngay)) then
    raise exception 'Có ô không thuộc ca của %', v_ten; end if;
  select o.ngay, v.ten into v_ngay, v_vt from _o o join vi_tri_truc v on v.id = o.vi_tri_id
   where (select count(distinct c.thu_tu) from _c c where c.vi_tri_id = o.vi_tri_id and c.ngay = o.ngay
            and c.thu_tu between 0 and v.so_nguoi - 1) <> v.so_nguoi
      or (select count(*) from _c c where c.vi_tri_id = o.vi_tri_id and c.ngay = o.ngay) <> v.so_nguoi
   order by o.ngay limit 1;
  if found then raise exception 'Chưa xếp lại ca % ngày %', v_vt, to_char(v_ngay, 'DD/MM'); end if;
  select c.ngay into v_ngay from _c c where c.nguoi_id is not null group by c.vi_tri_id, c.ngay, c.nguoi_id having count(*) > 1 limit 1;
  if found then raise exception 'Ngày % có một người trực hai ô', to_char(v_ngay, 'DD/MM'); end if;
  if exists (select 1 from _c where nguoi_id = p_nguoi_nghi) then raise exception '% nghỉ, không xếp ca được', v_ten; end if;
  if exists (select 1 from _c c left join nguoi_dung n on n.id = c.nguoi_id
              where c.nguoi_id is not null and (n.id is null or not n.hoat_dong or n.khong_truc)) then
    raise exception 'Có người không tham gia trực'; end if;
  select v.ten into v_vt from don_nghi d join don_nghi_ca c on c.don_nghi_id = d.id join vi_tri_truc v on v.id = c.vi_tri_id
   where d.trang_thai in ('cho_truong', 'cho_khth') and d.tu_ngay <= p_den and d.den_ngay >= p_tu
     and exists (select 1 from _o where _o.vi_tri_id = c.vi_tri_id) limit 1;
  if found then raise exception 'Vị trí % đã có đơn nghỉ đang chờ trong các ngày này', v_vt; end if;

  v_truong := la_truong_bo_phan(v_me, v_khoa) and v_me <> p_nguoi_nghi;
  v_tt := case when not v_truong then 'cho_truong' when v_co_ca then 'cho_khth' else 'da_duyet' end;
  insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, ly_do, trang_thai, nguoi_lap,
                       nguoi_duyet, duyet_luc, xong_luc)
  values (p_nguoi_nghi, v_khoa, p_loai, p_tu, p_den, nullif(trim(p_ly_do), ''), v_tt, v_me,
          case when v_truong then v_me end, case when v_truong then now() end, case when v_tt = 'da_duyet' then now() end)
  returning id into v_id;
  insert into don_nghi_ca(don_nghi_id, vi_tri_id, ca_cu, ca_moi)
  select v_id, o.vi_tri_id,
    coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu, 'nguoi_id', l.nguoi_id)
                               order by l.ngay, l.thu_tu)
                from lich_truc l where l.vi_tri_id = o.vi_tri_id and l.ngay in (select ngay from _o o2 where o2.vi_tri_id = o.vi_tri_id)), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('ngay', c.ngay, 'vi_tri_id', c.vi_tri_id, 'thu_tu', c.thu_tu, 'nguoi_id', c.nguoi_id)
                               order by c.ngay, c.thu_tu)
                from _c c where c.vi_tri_id = o.vi_tri_id and c.nguoi_id is not null), '[]'::jsonb)
    from (select distinct vi_tri_id from _o) o;

  if v_tt = 'cho_truong' then
    perform gui_tb_noi_bo(ds_duyet_don_nghi(v_khoa, p_nguoi_nghi), 'Đơn nghỉ chờ duyệt', mo_ta_don_nghi(v_id) || E'\nDuyệt tại mục Trực.', true);
  elsif v_tt = 'cho_khth' then
    perform gui_tb_noi_bo(ds_khth_xac_nhan(), 'Đơn nghỉ có đổi ca trực chờ phòng KHTH xác nhận', mo_ta_don_nghi(v_id) || E'\nXác nhận tại mục Trực.', true);
  elsif p_nguoi_nghi <> v_me then
    perform gui_tb_noi_bo(array[p_nguoi_nghi], 'Đơn nghỉ đã duyệt', mo_ta_don_nghi(v_id));
  end if;
  return v_id;
end $f$;

-- Trưởng bộ phận duyệt. Có ca: chuyển phòng KHTH; không có ca: xong.
create or replace function public.duyet_don_nghi(p_id uuid, p_dong_y boolean, p_y_kien text default null)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_me uuid; v_ten text; v_d don_nghi%rowtype; v_co_ca boolean;
begin
  select id, ho_ten into v_me, v_ten from nd_hien_tai();
  select * into v_d from don_nghi where id = p_id for update;
  if not found or v_d.trang_thai <> 'cho_truong' then raise exception 'Đơn không còn ở bước chờ trưởng bộ phận duyệt'; end if;
  if not (la_truong_bo_phan(v_me, v_d.khoa_phong_id) or co_quyen('quan_tri')) then raise exception 'Chỉ trưởng bộ phận duyệt được'; end if;
  if v_me in (v_d.nguoi_lap, v_d.nguoi_nghi) then raise exception 'Không tự duyệt đơn do mình lập hoặc của chính mình'; end if;
  if not coalesce(p_dong_y, false) then
    update don_nghi set trang_thai = 'tu_choi', nguoi_duyet = v_me, duyet_luc = now(), xong_luc = now(),
           y_kien_tu_choi = 'Trưởng bộ phận (' || v_ten || '): ' || coalesce(nullif(trim(p_y_kien), ''), 'không đồng ý')
     where id = p_id;
    perform gui_tb_noi_bo(array(select distinct x from unnest(array[v_d.nguoi_lap, v_d.nguoi_nghi]) x),
      'Đơn nghỉ không được duyệt',
      mo_ta_don_nghi(p_id) || coalesce(E'\nÝ kiến: ' || nullif(trim(p_y_kien), ''), '') || E'\nTrưởng bộ phận: ' || v_ten || '.', true);
    return;
  end if;
  v_co_ca := exists (select 1 from don_nghi_ca where don_nghi_id = p_id);
  update don_nghi set trang_thai = case when v_co_ca then 'cho_khth' else 'da_duyet' end, nguoi_duyet = v_me, duyet_luc = now(),
         xong_luc = case when v_co_ca then null else now() end
   where id = p_id;
  if v_co_ca then
    perform gui_tb_noi_bo(ds_khth_xac_nhan(), 'Đơn nghỉ có đổi ca trực chờ phòng KHTH xác nhận',
      mo_ta_don_nghi(p_id) || E'\nTrưởng bộ phận đã duyệt: ' || v_ten || E'.\nXác nhận tại mục Trực.', true);
    perform gui_tb_noi_bo(array[v_d.nguoi_lap], 'Trưởng bộ phận đã duyệt đơn nghỉ', 'Đơn đang chờ phòng KHTH xác nhận đổi ca trực.');
  else
    perform gui_tb_noi_bo(array(select distinct x from unnest(array[v_d.nguoi_lap, v_d.nguoi_nghi]) x), 'Đơn nghỉ đã duyệt', mo_ta_don_nghi(p_id));
  end if;
end $f$;

-- Phòng KHTH xác nhận: đổi lịch đúng các ô đã lập, trong cùng giao dịch, rồi báo người có ca thay đổi.
create or replace function public.khth_xac_nhan_don_nghi(p_id uuid, p_dong_y boolean, p_y_kien text default null)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_me uuid; v_ten text; v_d don_nghi%rowtype; r record; v_hien jsonb; v_ngay_qua date; v_doi uuid[] := '{}';
        v_hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if not duoc_xep() then raise exception 'Chỉ phòng KHTH xác nhận được'; end if;
  select id, ho_ten into v_me, v_ten from nd_hien_tai();
  select * into v_d from don_nghi where id = p_id for update;
  if not found or v_d.trang_thai <> 'cho_khth' then raise exception 'Đơn không ở bước chờ phòng KHTH xác nhận'; end if;
  if v_me in (v_d.nguoi_lap, v_d.nguoi_nghi) or v_me is not distinct from v_d.nguoi_duyet then
    raise exception 'Người lập, người duyệt hoặc người nghỉ không tự xác nhận, chờ phòng KHTH'; end if;
  if not coalesce(p_dong_y, false) then
    update don_nghi set trang_thai = 'tu_choi', nguoi_xac_nhan = v_me, xac_nhan_luc = now(), xong_luc = now(),
           y_kien_tu_choi = 'Phòng KHTH (' || v_ten || '): ' || coalesce(nullif(trim(p_y_kien), ''), 'không đồng ý')
     where id = p_id;
    perform gui_tb_noi_bo(array(select distinct x from unnest(array[v_d.nguoi_lap, v_d.nguoi_duyet, v_d.nguoi_nghi]) x where x is not null),
      'Phòng KHTH không đồng ý đơn nghỉ có đổi ca trực',
      mo_ta_don_nghi(p_id) || coalesce(E'\nÝ kiến: ' || nullif(trim(p_y_kien), ''), '') || E'\nGiữ nguyên lịch trực đã công bố.', true);
    return;
  end if;
  for r in select * from don_nghi_ca where don_nghi_id = p_id order by vi_tri_id loop
    select coalesce(jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu, 'nguoi_id', l.nguoi_id)
                              order by l.ngay, l.thu_tu), '[]'::jsonb)
      into v_hien from lich_truc l
     where l.vi_tri_id = r.vi_tri_id and l.ngay in (select (x->>'ngay')::date from jsonb_array_elements(r.ca_cu) x);
    if v_hien <> r.ca_cu then raise exception 'Lịch trực các ngày này đã thay đổi sau khi lập. Người lập hủy và lập lại.'; end if;
    v_ngay_qua := lich_truc_ngay_qua_bi_doi(r.ca_cu, r.ca_moi, v_hom);
    if v_ngay_qua is not null and not co_quyen('quan_tri') then
      raise exception 'Ngày % đã qua, không đổi được ca. Cần sửa để chấm công thì nhờ quản trị.', to_char(v_ngay_qua, 'DD/MM'); end if;
    delete from lich_truc where vi_tri_id = r.vi_tri_id and ngay in (select (x->>'ngay')::date from jsonb_array_elements(r.ca_cu) x);
    insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)
    select x.ngay, r.vi_tri_id, x.thu_tu, x.nguoi_id from jsonb_to_recordset(r.ca_moi) x(ngay date, thu_tu smallint, nguoi_id uuid);
    v_doi := v_doi || lich_truc_nguoi_doi(r.ca_cu, r.ca_moi);
  end loop;
  update don_nghi set trang_thai = 'da_duyet', nguoi_xac_nhan = v_me, xac_nhan_luc = now(), xong_luc = now() where id = p_id;
  insert into nhat_ky_hoc(loai, nguoi_luu, du_lieu)
  select 'don_nghi', v_me, to_jsonb(d) || jsonb_build_object('ca', (select jsonb_agg(to_jsonb(c)) from don_nghi_ca c where c.don_nghi_id = d.id))
    from don_nghi d where d.id = p_id;
  perform gui_tb_noi_bo(array(select distinct x from unnest(v_doi || array[v_d.nguoi_lap, v_d.nguoi_duyet, v_d.nguoi_nghi]) x where x is not null),
    'Lịch trực đã điều chỉnh: ' || (select ho_ten from nguoi_dung where id = v_d.nguoi_nghi) || ' nghỉ',
    mo_ta_don_nghi(p_id) || E'\nPhòng KHTH xác nhận: ' || v_ten || '.', true);
end $f$;

-- Người lập hủy khi chưa xong.
create or replace function public.huy_don_nghi(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_me uuid;
begin
  select id into v_me from nd_hien_tai();
  update don_nghi set trang_thai = 'huy', xong_luc = now()
   where id = p_id and nguoi_lap = v_me and trang_thai in ('cho_truong', 'cho_khth');
  if not found then raise exception 'Không hủy được đơn này'; end if;
end $f$;

revoke all on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) from public, anon;
revoke all on function public.duyet_don_nghi(uuid, boolean, text) from public, anon;
revoke all on function public.khth_xac_nhan_don_nghi(uuid, boolean, text) from public, anon;
revoke all on function public.huy_don_nghi(uuid) from public, anon;
grant execute on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) to authenticated, service_role;
grant execute on function public.duyet_don_nghi(uuid, boolean, text) to authenticated, service_role;
grant execute on function public.khth_xac_nhan_don_nghi(uuid, boolean, text) to authenticated, service_role;
grant execute on function public.huy_don_nghi(uuid) to authenticated, service_role;

-- ===== Phần 7: mở màn Lịch trực: quyền lập đơn, loại nghỉ, các đơn (RLS lọc người được xem) =====
select pg_temp._thay('public.lich_truc_mo(date)'::regprocedure,
  $s$    -- 2.13.0: vị trí được lập nghỉ phép, điều chỉnh ca; các đề nghị (RLS lọc người được xem); quyền duyệt từng đề nghị.
    'dieu_chinh', coalesce((select jsonb_agg(jsonb_build_object('vi_tri_id', d.vi_tri_id, 'khoa_phong_id', d.khoa_phong_id))
                 from vi_tri_dieu_chinh_duoc() d), '[]'::jsonb),
    'nghi_phep', coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object(
                     'duyet_duoc', t.trang_thai = 'cho_truong' and t.nguoi_xep <> h.id
                                   and (la_truong_bo_phan(h.id, t.khoa_phong_id) or co_quyen('quan_tri')),
                     'xac_nhan_duoc', t.trang_thai = 'cho_khth' and duoc_xep()
                                   and h.id is distinct from t.nguoi_xep and h.id is distinct from t.nguoi_duyet)
                   order by t.tao_luc desc)
                 from (select * from nghi_phep_truc
                        where trang_thai in ('cho_truong', 'cho_khth') or tao_luc >= now() - interval '45 days'
                        order by tao_luc desc limit 40) t
                 left join nd_hien_tai() h on true), '[]'::jsonb))$s$,
  $s$    -- 2.14.0: quyền lập đơn nghỉ (chỉ cho người cùng khoa/phòng), loại nghỉ, các đơn (RLS lọc người được xem).
    'lap_nghi', coalesce((select h.khoa_phong_id is not null and co_quyen('dieu_chinh_truc', h.khoa_phong_id) from nd_hien_tai() h), false),
    'loai_nghi', coalesce((select jsonb_agg(jsonb_build_object('ma', l.ma, 'ten', l.ten) order by l.thu_tu, l.ten)
                 from dm_loai_nghi l where l.hoat_dong), '[]'::jsonb),
    'don_nghi', coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object(
                     'ca', coalesce((select jsonb_agg(jsonb_build_object('vi_tri_id', c.vi_tri_id, 'ca_moi', c.ca_moi) order by c.vi_tri_id)
                                       from don_nghi_ca c where c.don_nghi_id = t.id), '[]'::jsonb),
                     'duyet_duoc', t.trang_thai = 'cho_truong' and h.id not in (t.nguoi_lap, t.nguoi_nghi)
                                   and (la_truong_bo_phan(h.id, t.khoa_phong_id) or co_quyen('quan_tri')),
                     'xac_nhan_duoc', t.trang_thai = 'cho_khth' and duoc_xep() and h.id not in (t.nguoi_lap, t.nguoi_nghi)
                                   and h.id is distinct from t.nguoi_duyet)
                   order by t.tao_luc desc)
                 from (select * from don_nghi
                        where trang_thai in ('cho_truong', 'cho_khth') or tao_luc >= now() - interval '45 days'
                        order by tao_luc desc limit 40) t
                 left join nd_hien_tai() h on true), '[]'::jsonb))$s$);

-- ===== Phần 8: kiểm thử chạy hằng đêm: A40, A41 viết lại cho đơn nghỉ; thêm A42 =====
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$    t_ten := 'A40 Nghỉ phép: chỉ ghi qua hàm máy chủ, người ngoài không gọi được';
    v_sai := null;
    if has_table_privilege('authenticated', 'public.nghi_phep_truc', 'insert,update,delete') then v_sai := 'LỌT: ghi thẳng bảng nghi_phep_truc'; end if;
    if has_table_privilege('anon', 'public.nghi_phep_truc', 'select') then v_sai := 'LỌT: anon đọc được nghi_phep_truc'; end if;
    if has_function_privilege('anon', 'public.tao_nghi_phep_truc(smallint,uuid,date,date,text,jsonb)', 'execute')
       or has_function_privilege('anon', 'public.khth_xac_nhan_nghi_phep(uuid,boolean,text)', 'execute') then v_sai := 'LỌT: anon gọi được hàm nghỉ phép'; end if;
    if has_function_privilege('authenticated', 'public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)', 'execute') then v_sai := 'LỌT: gọi thẳng được hàm chọn người nhận'; end if;
    if not exists (select 1 from pg_policies where tablename = 'nghi_phep_truc' and policyname = 'npt_xem') then v_sai := 'sai: thiếu chính sách xem'; end if;
    t_dat := v_sai is null; t_ct := coalesce(v_sai, 'OK: chỉ qua hàm, có kiểm quyền'); return next;

    t_ten := 'A41 Nghỉ phép đã xác nhận: lịch trực khớp bản sau điều chỉnh (trừ ngày đã sửa lại sau đó)';
    select count(*) into n2 from nghi_phep_truc t
     where t.trang_thai = 'da_doi' and t.den_ngay >= current_date - 30
       and not exists (select 1 from nhat_ky_hoc h where h.luc > t.xac_nhan_luc and h.loai in ('dieu_chinh_truc', 'doi_truc', 'nghi_phep_truc'))
       and t.ca_moi <> coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu, 'nguoi_id', l.nguoi_id)
                                    order by l.ngay, l.thu_tu)
                                 from lich_truc l where l.vi_tri_id = t.vi_tri_id and l.ngay between t.tu_ngay and t.den_ngay), '[]'::jsonb);
    t_dat := n2 = 0; t_ct := case when t_dat then 'OK: khớp' else 'sai: ' || n2 || ' lần điều chỉnh lệch lịch' end; return next;$s$,
  $s$    t_ten := 'A40 Đơn nghỉ: chỉ ghi qua hàm máy chủ, người ngoài không gọi được';
    v_sai := null;
    if has_table_privilege('authenticated', 'public.don_nghi', 'insert,update,delete')
       or has_table_privilege('authenticated', 'public.don_nghi_ca', 'insert,update,delete') then v_sai := 'LỌT: ghi thẳng bảng đơn nghỉ'; end if;
    if has_table_privilege('anon', 'public.don_nghi', 'select') or has_table_privilege('authenticated', 'public.sao_luu_nghi_phep_truc_2140', 'select') then
      v_sai := 'LỌT: đọc được đơn nghỉ hoặc bảng sao lưu'; end if;
    if has_function_privilege('anon', 'public.tao_don_nghi(uuid,text,date,date,text,jsonb)', 'execute')
       or has_function_privilege('anon', 'public.khth_xac_nhan_don_nghi(uuid,boolean,text)', 'execute') then v_sai := 'LỌT: anon gọi được hàm đơn nghỉ'; end if;
    if has_function_privilege('authenticated', 'public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)', 'execute') then v_sai := 'LỌT: gọi thẳng được hàm chọn người nhận'; end if;
    if (select count(*) from pg_policies where tablename in ('don_nghi', 'don_nghi_ca') and policyname in ('dn_xem', 'dnc_xem')) <> 2 then v_sai := 'sai: thiếu chính sách xem'; end if;
    t_dat := v_sai is null; t_ct := coalesce(v_sai, 'OK: chỉ qua hàm, có kiểm quyền'); return next;

    t_ten := 'A41 Đơn nghỉ đã xác nhận: lịch trực khớp bản sau điều chỉnh (trừ ngày đã sửa lại sau đó)';
    select count(*) into n2 from don_nghi d join don_nghi_ca c on c.don_nghi_id = d.id
     where d.trang_thai = 'da_duyet' and d.xac_nhan_luc is not null and d.den_ngay >= current_date - 30
       and not exists (select 1 from nhat_ky_hoc h where h.luc > d.xac_nhan_luc and h.loai in ('dieu_chinh_truc', 'doi_truc', 'nghi_phep_truc', 'don_nghi'))
       and c.ca_moi <> coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu, 'nguoi_id', l.nguoi_id)
                                    order by l.ngay, l.thu_tu)
                                 from lich_truc l where l.vi_tri_id = c.vi_tri_id
                                  and l.ngay in (select (x->>'ngay')::date from jsonb_array_elements(c.ca_cu) x)), '[]'::jsonb);
    t_dat := n2 = 0; t_ct := case when t_dat then 'OK: khớp' else 'sai: ' || n2 || ' lần điều chỉnh lệch lịch' end; return next;

    t_ten := 'A42 Nghề trực của vị trí có trong danh mục nghề, đơn nghỉ có loại nghỉ còn dùng';
    select count(*) into n2 from vi_tri_truc v, unnest(coalesce(v.nghe_nghiep, '{}')) m where not exists (select 1 from dm_nghe_nghiep d where d.ma = m);
    t_dat := n2 = 0 and exists (select 1 from dm_loai_nghi where hoat_dong);
    t_ct := case when t_dat then 'OK: khớp' else 'sai: ' || n2 || ' mã nghề lạ hoặc không còn loại nghỉ nào' end; return next;$s$);

-- ===== Phần 9: chạy thử trọn luồng trên ca giả (năm 2099), xong tự hoàn tác =====
do $t$
declare
  v_k uuid; v_kten text; v_truong record; v_xep record; v_khth record; v_a uuid; v_b uuid; v_c uuid; v_d uuid; v_ngoai uuid;
  v_id uuid; v_id2 uuid; v_kq text; v_so int; v_ca jsonb;
begin
  select k.id, k.ten into v_k, v_kten from khoa_phong k
   where exists (select 1 from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, k.id))
     and (select count(*) from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id = k.id and not n.khong_truc) >= 6
   order by (k.ten = 'PHÒNG TCHC') desc, k.ten limit 1;
  select n.id, n.auth_id a into v_truong from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, v_k) limit 1;
  select n.id, n.auth_id a into v_khth from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xep_lich_truc')
     and n.khoa_phong_id is distinct from v_k
   order by co_quyen_cua(n.id, 'quan_tri') limit 1;
  select n.id into v_ngoai from nguoi_dung n where n.hoat_dong and n.khoa_phong_id is distinct from v_k and n.khoa_phong_id is not null limit 1;
  if v_k is null or v_truong.id is null or v_khth.id is null or v_ngoai is null then
    raise notice 'Phần 9 bỏ qua: không có khoa đủ người, trưởng bộ phận hoặc người xếp lịch'; return;
  end if;
  begin
    select n.id, n.auth_id a into v_xep from nguoi_dung n
     where n.hoat_dong and n.khoa_phong_id = v_k and n.id <> v_truong.id and not la_truong_bo_phan(n.id, v_k) and not n.khong_truc
       and n.auth_id is not null
     order by n.ho_ten limit 1;
    if v_xep.id is null then raise exception using errcode = 'KT001', message = 'BỎ QUA: khoa không có nhân viên có tài khoản để đóng vai người lập'; end if;
    insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, ghi_chu) values (v_xep.id, 'dieu_chinh_truc', true, v_k, 'thử 2.14.0')
      on conflict do nothing;
    select id into v_a from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and not khong_truc and id not in (v_xep.id, v_truong.id) order by ho_ten limit 1;
    select id into v_b from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and not khong_truc and id not in (v_xep.id, v_truong.id, v_a) order by ho_ten limit 1;
    select id into v_c from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and not khong_truc and id not in (v_xep.id, v_truong.id, v_a, v_b) order by ho_ten limit 1;
    select id into v_d from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and id not in (v_xep.id, v_truong.id, v_a, v_b, v_c) order by ho_ten limit 1;
    if v_d is null then raise exception using errcode = 'KT001', message = 'BỎ QUA: khoa không đủ 4 người có tài khoản ngoài người lập, trưởng bộ phận'; end if;
    insert into vi_tri_truc(id, ma, ten, so_nguoi, nhom, goi_y_khoa, nhan_o) values (32000, 'kt_2140', 'Thử 2.14.0', 2, 'truc', array[v_kten], array['Trực chính', 'Trực phụ']);
    insert into lich_truc_ky(tu_ngay, den_ngay, trang_thai) values ('2099-01-01', '2099-01-14', 'cong_bo');
    insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id) values
      ('2099-01-02', 32000, 0, v_a), ('2099-01-02', 32000, 1, v_b),
      ('2099-01-03', 32000, 0, v_b), ('2099-01-03', 32000, 1, v_c),
      ('2099-01-04', 32000, 0, v_c), ('2099-01-04', 32000, 1, v_a);
    v_ca := jsonb_build_array(
      jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-03', 'thu_tu', 0, 'nguoi_id', v_b), jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-03', 'thu_tu', 1, 'nguoi_id', v_a),
      jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-04', 'thu_tu', 0, 'nguoi_id', v_a), jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-04', 'thu_tu', 1, 'nguoi_id', v_b));

    -- 1. Người lập (nhân viên có quyền): C nghỉ 03–05, có ca 03, 04
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_xep.a, 'role', 'authenticated')::text, true);
    begin perform tao_don_nghi(v_ngoai, 'phep_nam', '2099-01-03', '2099-01-05', null, '[]'); raise exception 'LỌT: lập đơn cho người khoa khác';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    begin perform tao_don_nghi(v_c, 'phep_nam', '2099-01-03', '2099-01-05', null, '[]'); raise exception 'LỌT: người có ca mà không xếp lại ca';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    begin perform tao_don_nghi(v_c, 'phep_nam', '2099-01-03', '2099-01-05', null, jsonb_set(v_ca, '{1,nguoi_id}', to_jsonb(v_c)));
      raise exception 'LỌT: người nghỉ vẫn được xếp ca';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    v_id := tao_don_nghi(v_c, 'phep_nam', '2099-01-03', '2099-01-05', 'Thử', v_ca);
    if (select trang_thai from don_nghi where id = v_id) <> 'cho_truong' then raise exception 'sai: nhân viên lập mà không qua trưởng bộ phận'; end if;
    if (select nguoi_id from lich_truc where ngay = '2099-01-03' and vi_tri_id = 32000 and thu_tu = 1) <> v_c then raise exception 'sai: lịch đổi trước khi duyệt'; end if;
    begin perform tao_don_nghi(v_c, 'om', '2099-01-05', '2099-01-06', null, '[]'); raise exception 'LỌT: hai đơn trùng ngày';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    if not exists (select 1 from thong_bao t join thong_bao_nguoi_nhan r on r.thong_bao_id = t.id
                    where t.tieu_de = 'Đơn nghỉ chờ duyệt' and r.nguoi_id = v_truong.id) then
      raise exception 'sai: trưởng bộ phận không nhận được thông báo'; end if;

    -- 2. KHTH chưa xác nhận được khi trưởng bộ phận chưa duyệt
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_khth.a, 'role', 'authenticated')::text, true);
    begin perform khth_xac_nhan_don_nghi(v_id, true); raise exception 'LỌT: KHTH xác nhận trước trưởng bộ phận';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;

    -- 3. Trưởng bộ phận duyệt → chờ KHTH
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_truong.a, 'role', 'authenticated')::text, true);
    perform duyet_don_nghi(v_id, true);
    if (select trang_thai from don_nghi where id = v_id) <> 'cho_khth' then raise exception 'sai: duyệt xong không chuyển KHTH'; end if;

    -- 4. KHTH xác nhận: lịch đổi đúng 4 ô, ngày 02 giữ nguyên, người có ca đổi nhận thông báo
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_khth.a, 'role', 'authenticated')::text, true);
    perform khth_xac_nhan_don_nghi(v_id, true);
    select string_agg(to_char(ngay, 'DD') || thu_tu || ':' || case nguoi_id when v_a then 'A' when v_b then 'B' when v_c then 'C' end, ' ' order by ngay, thu_tu)
      into v_kq from lich_truc where vi_tri_id = 32000;
    if v_kq <> '020:A 021:B 030:B 031:A 040:A 041:B' then raise exception 'sai: lịch sau xác nhận %', v_kq; end if;
    if (select trang_thai from don_nghi where id = v_id) <> 'da_duyet' then raise exception 'sai: xác nhận xong đơn chưa xong'; end if;
    select count(*) into v_so from thong_bao t join thong_bao_nguoi_nhan r on r.thong_bao_id = t.id
     where t.tieu_de like 'Lịch trực đã điều chỉnh:%' and r.nguoi_id in (v_a, v_b, v_c, v_xep.id) and t.noi_dung like '%Trực chính%';
    if v_so < 4 then raise exception 'sai: chỉ % người nhận thông báo lịch mới', v_so; end if;

    -- 5. Đơn không có ca: D nghỉ 10/01 (không có ca) → trưởng duyệt là xong, không qua KHTH
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_xep.a, 'role', 'authenticated')::text, true);
    v_id2 := tao_don_nghi(v_d, 'om', '2099-01-10', '2099-01-10', null, '[]');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_truong.a, 'role', 'authenticated')::text, true);
    perform duyet_don_nghi(v_id2, true);
    if (select trang_thai from don_nghi where id = v_id2) <> 'da_duyet' then raise exception 'sai: đơn không có ca chưa xong sau khi duyệt'; end if;

    -- 6. Trưởng bộ phận tự lập đơn có ca: chuyển thẳng KHTH; không có ca: xong luôn
    v_id2 := tao_don_nghi(v_a, 'viec_rieng', '2099-01-02', '2099-01-02', null, jsonb_build_array(
      jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-02', 'thu_tu', 0, 'nguoi_id', v_c), jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-02', 'thu_tu', 1, 'nguoi_id', v_b)));
    if (select trang_thai from don_nghi where id = v_id2) <> 'cho_khth' then raise exception 'sai: trưởng bộ phận lập đơn có ca mà vẫn chờ duyệt'; end if;
    v_id2 := tao_don_nghi(v_b, 'phep_nam', '2099-01-12', '2099-01-12', null, '[]');
    if (select trang_thai from don_nghi where id = v_id2) <> 'da_duyet' then raise exception 'sai: trưởng bộ phận lập đơn không có ca mà chưa xong'; end if;

    -- 7. Người ngoài khoa không thấy đơn của khoa này (RLS)
    perform set_config('request.jwt.claims', jsonb_build_object('sub', (select auth_id from nguoi_dung where id = v_ngoai), 'role', 'authenticated')::text, true);
    if (select auth_id from nguoi_dung where id = v_ngoai) is not null then
      set local role authenticated;
      select count(*) into v_so from don_nghi where id = v_id;
      reset role;
      if v_so > 0 and not co_quyen_cua(v_ngoai, 'quan_tri') and not co_quyen_cua(v_ngoai, 'xep_lich_truc') then raise exception 'LỌT: người khoa khác thấy đơn nghỉ'; end if;
    end if;

    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then
    if sqlerrm = 'OK' then raise notice 'Phần 9: chạy thử trọn luồng đạt (khoa %), đã hoàn tác', v_kten;
    else raise notice 'Phần 9: %', sqlerrm; end if;
  end;
  perform set_config('request.jwt.claims', '', true);
end $t$;

do $t$
declare r record; v_hong text := '';
begin
  for r in select * from public.kiem_thu() where t_ten ~ '^A(39|4[012]) ' loop
    raise notice '% | % | %', r.t_ten, r.t_dat, r.t_ct;
    if not r.t_dat then v_hong := v_hong || ' ' || split_part(r.t_ten, ' ', 1); end if;
  end loop;
  if v_hong <> '' then raise exception 'Kiểm thử chưa đạt:%', v_hong; end if;
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại 2.13.0; đơn lập ở 2.14.0 mất, đề nghị chuyển từ 2.13.0 trở lại như cũ):
-- begin;
-- alter table public.sao_luu_nghi_phep_truc_2140 rename to nghi_phep_truc;
-- grant select on public.nghi_phep_truc to authenticated;
-- update public.nghi_phep_truc t set trang_thai = case d.trang_thai when 'da_duyet' then 'da_doi' else d.trang_thai end,
--        nguoi_duyet = d.nguoi_duyet, duyet_luc = d.duyet_luc, nguoi_xac_nhan = d.nguoi_xac_nhan, xac_nhan_luc = d.xac_nhan_luc,
--        y_kien_tu_choi = d.y_kien_tu_choi, xong_luc = d.xong_luc
--   from public.don_nghi d where d.id = t.id;
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from public.sao_luu_ham_2140
--             where ham not in ('lich_truc_mo(date)', 'kiem_thu()') order by id loop execute r.dinh_nghia; end loop;
--   execute (select dinh_nghia from public.sao_luu_ham_2140 where ham = 'lich_truc_mo(date)');
--   execute (select dinh_nghia from public.sao_luu_ham_2140 where ham = 'kiem_thu()');
-- end $h$;
-- revoke all on function public.tao_nghi_phep_truc(smallint, uuid, date, date, text, jsonb) from public, anon;
-- revoke all on function public.duyet_nghi_phep_truc(uuid, boolean, text) from public, anon;
-- revoke all on function public.khth_xac_nhan_nghi_phep(uuid, boolean, text) from public, anon;
-- revoke all on function public.huy_nghi_phep_truc(uuid) from public, anon;
-- revoke all on function public.mo_ta_nghi_phep(public.nghi_phep_truc) from public, anon, authenticated;
-- revoke all on function public.vi_tri_dieu_chinh_duoc() from public, anon;
-- grant execute on function public.tao_nghi_phep_truc(smallint, uuid, date, date, text, jsonb) to authenticated, service_role;
-- grant execute on function public.duyet_nghi_phep_truc(uuid, boolean, text) to authenticated, service_role;
-- grant execute on function public.khth_xac_nhan_nghi_phep(uuid, boolean, text) to authenticated, service_role;
-- grant execute on function public.huy_nghi_phep_truc(uuid) to authenticated, service_role;
-- grant execute on function public.vi_tri_dieu_chinh_duoc() to authenticated, service_role;
-- create policy npt_xem on public.nghi_phep_truc for select to authenticated using (
--   nguoi_xep = (select h.id from nd_hien_tai() h) or nguoi_nghi = (select h.id from nd_hien_tai() h)
--   or duoc_xep() or la_truong_bo_phan((select h.id from nd_hien_tai() h), khoa_phong_id)
--   or (khoa_phong_id is not null and co_quyen('dieu_chinh_truc', khoa_phong_id)));
-- drop function public.tao_don_nghi(uuid, text, date, date, text, jsonb); drop function public.duyet_don_nghi(uuid, boolean, text);
-- drop function public.khth_xac_nhan_don_nghi(uuid, boolean, text); drop function public.huy_don_nghi(uuid);
-- drop function public.mo_ta_don_nghi(uuid); drop function public.ds_duyet_don_nghi(uuid, uuid);
-- drop table public.don_nghi_ca; drop table public.don_nghi; drop function public.xem_don_nghi(uuid);
-- drop table public.dm_loai_nghi;
-- alter table public.vi_tri_truc drop column nghe_nghiep;
-- update public.dm_quyen set ten = 'Điều chỉnh ca trực',
--   mo_ta = 'Lập nghỉ phép, điều chỉnh ca trực của vị trí thuộc khoa/phòng; trưởng bộ phận duyệt, phòng KHTH xác nhận'
--  where ma = 'dieu_chinh_truc';
-- notify pgrst, 'reload schema';
-- commit;
-- (giữ bảng sao_luu_ham_2140; muốn chạy lại tệp này thì đổi tên bảng đó trước; app: main về commit trước 2.14.0)

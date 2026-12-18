-- 2.9.0: giao việc theo khoa/phòng; soạn văn bản từ công việc được giao.
-- Anh Linh 18/12: "sếp muốn phần giao việc check chọn khoa phòng là đc, ko cần chọn ông nào chủ trì đâu.
-- chọn khoa giao việc, ông trưởng khoa/phòng thấy là đc. làm giống hổm phần thêm lịch ấy. phần người nhận việc
-- thêm chức năng soạn văn bản giống cá nhân đi bồ, mà soạn văn bản này chỉ trưởng khoa phòng hoặc điều dưỡng trưởng thấy thôi"
--
-- Thiết kế:
-- 1. viec.khoa_nhan: việc giao cho khoa/phòng, không có người chủ trì (nguoi_nhan để trống). Mỗi việc có đúng một
--    trong hai: nguoi_nhan hoặc khoa_nhan. Tick nhiều khoa/phòng thì mỗi khoa/phòng một việc (mỗi nơi tự báo hoàn thành).
-- 2. Ai nhận việc của khoa/phòng: người có chức danh nhận thông báo của khoa (dm_chuc_danh.duoc_nhan_tb_khoa),
--    cùng danh sách lãnh đạo mà Lịch công tác dùng (ds_lanh_dao). Tính lúc đọc, đổi chức danh là đổi người nhận.
-- 3. Chỉ người có quyền toan_vien giao theo khoa/phòng (chính sách viec_them giữ nguyên, đã đủ chặn).
-- 4. Quyền mới soan_vb_viec: soạn văn bản từ công việc được giao. Theo chức danh: trưởng khoa, phụ trách khoa,
--    trưởng phòng, phụ trách phòng, điều dưỡng trưởng khoa, điều dưỡng trưởng bệnh viện. Màn Soạn văn bản cá nhân
--    (quyền soan_van_ban) giữ nguyên. van_ban_nhap.viec_id gắn bản soạn với việc; ai xem được việc thì xem được bản soạn.
--
-- Chạy cả tệp trong một giao dịch (psql -1 -f). Phần 0 dừng lại nếu hàm trên máy chủ khác bản đã đối chiếu.
-- HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_290.

-- ===== Phần 0: đối chiếu hàm sẽ thay =====
do $k$
declare r record; v_sai text := '';
begin
  for r in select * from (values
    ('public.giao_viec(uuid,text,text,uuid,timestamp with time zone,smallint,bigint,text,jsonb,text,text,uuid[])', '32cb2416fffd841604063c0d5f5df5d3'),
    ('public.viec_ds(text)', '2492714af3319d55a4a2536d4b66ccdb'),
    ('public.viec_mo(uuid)', 'fb40d8bb78aca46f0ae621022b801867'),
    ('public.viec_form()', '08708fba90eebd929d78448c705dc83c'),
    ('public.khoi_dong()', '8c6095d7a13be8fd789e7ec3c63af51b'),
    ('public.tg_push_viec()', 'e27e9ece7321a957fe839ea9be0bc3a8'),
    ('public.tg_viec_da_nhan()', 'afdd04a85f601d40ceb43c23d25f8d80'),
    ('public.kiem_tra_chuyen_trang_thai()', '08c18be2e2a224d3e102b0aabf422116'),
    ('public.viec_cot_bi_chan(viec,viec,uuid)', '25c55779863b1cc828f3857406ba4214'),
    ('public.nhac_viec()', '3c8a34e7c0a43c6558d6a8eb4b5d6f08'),
    ('public.viec_xin_gia_han(uuid,timestamp with time zone,text)', 'e58e7625b1ec7fc7b8c3df3d0d9fb720'),
    ('public.tg_viec_phoi_hop()', '2a7c85bbf283683ef0963e6b6fd78c73')) t(ham, md5) loop
    if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure(r.ham)) is distinct from r.md5 then
      v_sai := v_sai || ' ' || r.ham;
    end if;
  end loop;
  if v_sai <> '' then raise exception 'Hàm trên máy chủ khác bản đã đối chiếu, dừng lại:%', v_sai; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'viec' and column_name = 'khoa_nhan') then
    raise exception 'Đã có cột viec.khoa_nhan: tệp này đã chạy rồi';
  end if;
end $k$;

-- ===== Phần 1: lưu định nghĩa cũ =====
create table if not exists public.sao_luu_ham_290 (
  id bigint generated always as identity primary key,
  ten text not null,
  dinh_nghia text not null,
  luu_luc timestamptz not null default now()
);
revoke all on public.sao_luu_ham_290 from anon, authenticated;
alter table public.sao_luu_ham_290 enable row level security;
insert into public.sao_luu_ham_290(ten, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p
where p.oid in ('public.giao_viec(uuid,text,text,uuid,timestamp with time zone,smallint,bigint,text,jsonb,text,text,uuid[])'::regprocedure,
  'public.viec_ds(text)'::regprocedure, 'public.viec_mo(uuid)'::regprocedure, 'public.viec_form()'::regprocedure,
  'public.khoi_dong()'::regprocedure, 'public.tg_push_viec()'::regprocedure, 'public.tg_viec_da_nhan()'::regprocedure,
  'public.kiem_tra_chuyen_trang_thai()'::regprocedure, 'public.viec_cot_bi_chan(viec,viec,uuid)'::regprocedure,
  'public.nhac_viec()'::regprocedure, 'public.viec_xin_gia_han(uuid,timestamp with time zone,text)'::regprocedure,
  'public.tg_viec_phoi_hop()'::regprocedure, 'public.kiem_thu()'::regprocedure);
insert into public.sao_luu_ham_290(ten, dinh_nghia)
select 'chinh_sach ' || schemaname || '.' || tablename || '.' || policyname,
       format('cmd=%s roles=%s using=%s check=%s', cmd, roles, qual, with_check)
from pg_policies
where (schemaname, tablename, policyname) in (('public','viec','viec_xem'), ('public','viec','viec_sua'),
  ('public','cap_nhat_hien_trang','ct_them'), ('public','viec_phoi_hop','vph_xem'), ('storage','objects','anh_them'),
  ('storage','objects','anh_xem'), ('public','van_ban_nhap','van_ban_nhap_xem'), ('public','van_ban_nhap','van_ban_nhap_them'), ('public','van_ban_nhap','van_ban_nhap_sua'),
  ('public','dm_can_cu','dm_can_cu_xem'), ('public','dm_nhiem_vu','dm_nhiem_vu_xem'), ('public','dm_doi_chieu','dm_doi_chieu_xem'));

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := pg_get_functiondef(p_ham);
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: cột, ràng buộc =====
alter table public.viec add column khoa_nhan uuid references public.khoa_phong(id);
comment on column public.viec.khoa_nhan is 'Khoa/phòng nhận việc (giao theo khoa/phòng, không có người chủ trì). Có đúng một trong nguoi_nhan, khoa_nhan.';
alter table public.viec alter column nguoi_nhan drop not null;
alter table public.viec add constraint viec_mot_noi_nhan check (num_nonnulls(nguoi_nhan, khoa_nhan) = 1);
create index viec_khoa_nhan_ix on public.viec(khoa_nhan, trang_thai) where khoa_nhan is not null;
create index viec_file_path_ix on public.viec(file_path) where file_path is not null;

alter table public.van_ban_nhap add column viec_id uuid references public.viec(id) on delete set null;
comment on column public.van_ban_nhap.viec_id is 'Công việc mà văn bản này soạn để thực hiện (soạn từ màn chi tiết việc).';
create index van_ban_nhap_viec_id_ix on public.van_ban_nhap(viec_id) where viec_id is not null;

-- ===== Phần 3: hàm phụ =====
-- Khoa/phòng mà người đang đăng nhập nhận việc thay (chức danh nhận thông báo của khoa); không phải lãnh đạo khoa thì NULL.
create or replace function public.khoa_nhan_viec_toi()
 returns uuid language sql stable set search_path to 'public'
as $f$ select h.khoa_phong_id from nd_hien_tai() h where h.khoa_phong_id is not null and la_nhan_tb_khoa(h.id) $f$;
revoke all on function public.khoa_nhan_viec_toi() from public, anon;
grant execute on function public.khoa_nhan_viec_toi() to authenticated;

-- Những người nhận một việc: người chủ trì, hoặc lãnh đạo đang hoạt động của khoa/phòng nhận việc. Dùng để gửi nhắc.
create or replace function public.nguoi_nhan_viec(p_nguoi_nhan uuid, p_khoa_nhan uuid)
 returns uuid[] language sql stable set search_path to 'public'
as $f$
  select case when p_nguoi_nhan is not null then array[p_nguoi_nhan]
    else array(select l.id from ds_lanh_dao() l where l.khoa_id = p_khoa_nhan order by l.ho_ten) end
$f$;
revoke all on function public.nguoi_nhan_viec(uuid, uuid) from public, anon;
grant execute on function public.nguoi_nhan_viec(uuid, uuid) to authenticated;

-- Xem danh mục căn cứ, nhiệm vụ: người soạn văn bản, hoặc người được soạn văn bản từ công việc.
create or replace function public.duoc_dung_dm_vb()
 returns boolean language sql stable set search_path to 'public'
as $f$ select coalesce(duoc_soan_vb() or co_quyen('soan_vb_viec'), false) $f$;
revoke all on function public.duoc_dung_dm_vb() from public, anon;
grant execute on function public.duoc_dung_dm_vb() to authenticated;

-- ===== Phần 4: chính sách =====
drop policy viec_xem on public.viec;
create policy viec_xem on public.viec for select to authenticated using (
  nguoi_nhan = (select h.id from nd_hien_tai() h)
  or nguoi_giao = (select h.id from nd_hien_tai() h)
  or (nguoi_nhan is null and khoa_nhan = (select khoa_nhan_viec_toi()))
  or la_phoi_hop(id));

drop policy viec_sua on public.viec;
create policy viec_sua on public.viec for update to public using (
  nguoi_nhan = (select h.id from nd_hien_tai() h)
  or nguoi_giao = (select h.id from nd_hien_tai() h)
  or (nguoi_nhan is null and khoa_nhan = (select khoa_nhan_viec_toi())));

drop policy ct_them on public.cap_nhat_hien_trang;
create policy ct_them on public.cap_nhat_hien_trang for insert to authenticated with check (
  nguoi_id = (select h.id from nd_hien_tai() h)
  and (exists (select 1 from viec v where v.id = cap_nhat_hien_trang.viec_id
         and (v.nguoi_nhan = cap_nhat_hien_trang.nguoi_id or v.nguoi_giao = cap_nhat_hien_trang.nguoi_id
              or (v.nguoi_nhan is null and v.khoa_nhan = (select khoa_nhan_viec_toi()))))
       or (la_phoi_hop(viec_id) and trang_thai is null and buoc is null)));

drop policy vph_xem on public.viec_phoi_hop;
create policy vph_xem on public.viec_phoi_hop for select to authenticated using (
  nguoi_id = (select h.id from nd_hien_tai() h)
  or la_phoi_hop(viec_id)
  or exists (select 1 from viec v where v.id = viec_phoi_hop.viec_id
       and (v.nguoi_giao = (select h.id from nd_hien_tai() h) or v.nguoi_nhan = (select h.id from nd_hien_tai() h)
            or (v.nguoi_nhan is null and v.khoa_nhan = (select khoa_nhan_viec_toi())))));

drop policy anh_them on storage.objects;
create policy anh_them on storage.objects for insert to authenticated with check (
  bucket_id = 'anh' and exists (select 1 from public.viec v
    where v.id::text = (storage.foldername(objects.name))[1]
      and (v.nguoi_nhan = (select h.id from public.nd_hien_tai() h) or v.nguoi_giao = (select h.id from public.nd_hien_tai() h)
           or (v.nguoi_nhan is null and v.khoa_nhan = (select public.khoa_nhan_viec_toi()))
           or public.la_phoi_hop(v.id))));

-- Tệp giao kèm khi tick nhiều khoa/phòng chỉ tải một lần (thư mục của việc đầu), các việc cùng đợt trỏ chung đường dẫn.
drop policy anh_xem on storage.objects;
create policy anh_xem on storage.objects for select to authenticated using (
  bucket_id = 'anh' and exists (select 1 from public.viec v
    where v.id::text = (storage.foldername(objects.name))[1] or v.file_path = objects.name));

drop policy van_ban_nhap_xem on public.van_ban_nhap;
create policy van_ban_nhap_xem on public.van_ban_nhap for select to authenticated using (
  nguoi_id = (select h.id from nd_hien_tai() h) or co_quyen('quan_tri')
  or (viec_id is not null and exists (select 1 from viec v where v.id = van_ban_nhap.viec_id)));

drop policy van_ban_nhap_them on public.van_ban_nhap;
-- Bản nháp gắn với việc: chỉ người nhận việc có quyền soan_vb_viec. Bản nháp không gắn việc: như 2.7.0 (duoc_soan_vb).
create or replace function public.duoc_soan_nhap(p_viec_id uuid) returns boolean
language sql stable security invoker set search_path to 'public' as $$
  select case when p_viec_id is null then duoc_soan_vb()
    else co_quyen('soan_vb_viec') and exists (select 1 from viec v where v.id = p_viec_id
           and (v.nguoi_nhan = (select h.id from nd_hien_tai() h)
                or (v.nguoi_nhan is null and v.khoa_nhan = (select khoa_nhan_viec_toi())))) end
$$;
revoke all on function public.duoc_soan_nhap(uuid) from public, anon;
grant execute on function public.duoc_soan_nhap(uuid) to authenticated;
create policy van_ban_nhap_them on public.van_ban_nhap for insert to authenticated with check (
  nguoi_id = (select h.id from nd_hien_tai() h) and duoc_soan_nhap(viec_id));
-- Sửa: vẫn chỉ bản của mình; không gắn sang việc mình không nhận (viec_id cũ giữ nguyên thì vẫn sửa được).
drop policy van_ban_nhap_sua on public.van_ban_nhap;
create policy van_ban_nhap_sua on public.van_ban_nhap for update to authenticated
  using (nguoi_id = (select h.id from nd_hien_tai() h))
  with check (nguoi_id = (select h.id from nd_hien_tai() h) and (viec_id is null or duoc_soan_nhap(viec_id)));

drop policy dm_can_cu_xem on public.dm_can_cu;
create policy dm_can_cu_xem on public.dm_can_cu for select to authenticated using (duoc_dung_dm_vb());
drop policy dm_nhiem_vu_xem on public.dm_nhiem_vu;
create policy dm_nhiem_vu_xem on public.dm_nhiem_vu for select to authenticated using (duoc_dung_dm_vb());
drop policy dm_doi_chieu_xem on public.dm_doi_chieu;
create policy dm_doi_chieu_xem on public.dm_doi_chieu for select to authenticated using (duoc_dung_dm_vb());

-- ===== Phần 5: hàm của màn Việc =====
drop function public.giao_viec(uuid, text, text, uuid, timestamp with time zone, smallint, bigint, text, jsonb, text, text, uuid[]);
create function public.giao_viec(p_id uuid, p_tieu_de text, p_mo_ta text, p_nguoi_nhan uuid, p_han timestamp with time zone,
  p_uu_tien smallint, p_loai_viec_id bigint, p_thu_muc_dc text, p_cac_buoc jsonb, p_file_path text, p_file_ten text,
  p_phoi_hop uuid[], p_khoa uuid[] default null)
 returns jsonb language plpgsql set search_path to 'public'
as $function$
declare v_toi uuid := (select id from nd_hien_tai()); v_khoa uuid[]; v_ids uuid[] := '{}'; v_id uuid; v_k uuid; v_nhan uuid[];
begin
  if v_toi is null then raise exception 'Chưa đăng nhập'; end if;
  if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;
  v_khoa := array(select distinct x from unnest(coalesce(p_khoa, '{}')) x where x is not null);
  if cardinality(v_khoa) = 0 then
    -- Giao cho một người (như trước 2.9.0)
    if p_nguoi_nhan is null then raise exception 'Chọn người nhận'; end if;
    if coalesce(array_length(p_phoi_hop, 1), 0) > 5 then raise exception 'Tối đa 5 người phối hợp'; end if;
    insert into viec (id, tieu_de, mo_ta, nguoi_giao, nguoi_nhan, han, uu_tien, loai_viec_id, thu_muc_dc, cac_buoc, file_path, file_ten)
    values (p_id, btrim(p_tieu_de), p_mo_ta, v_toi, p_nguoi_nhan, p_han, coalesce(p_uu_tien, 1), p_loai_viec_id, p_thu_muc_dc, p_cac_buoc, p_file_path, p_file_ten);
    insert into viec_phoi_hop (viec_id, nguoi_id)
      select p_id, x from unnest(coalesce(p_phoi_hop, '{}')) x where x <> p_nguoi_nhan and x <> v_toi group by x;
    return jsonb_build_object('id', p_id, 'so_may', case when p_nguoi_nhan = v_toi then null else so_may_push(p_nguoi_nhan) end);
  end if;
  -- Giao theo khoa/phòng: mỗi khoa/phòng một việc, việc đầu mang mã p_id (tệp kèm nằm trong thư mục của việc này).
  if p_nguoi_nhan is not null then raise exception 'Giao theo khoa/phòng thì không chọn người chủ trì'; end if;
  if coalesce(array_length(p_phoi_hop, 1), 0) > 0 then raise exception 'Việc giao theo khoa/phòng không kèm người phối hợp'; end if;
  if not la_toan_vien() then raise exception 'Chỉ người điều hành toàn viện được giao việc theo khoa/phòng'; end if;
  if (select count(*) from khoa_phong k where k.id = any(v_khoa)) <> cardinality(v_khoa) then raise exception 'Có khoa/phòng không còn trong danh mục'; end if;
  for v_k in select k.id from khoa_phong k where k.id = any(v_khoa) order by k.ten loop
    v_id := case when cardinality(v_ids) = 0 then p_id else gen_random_uuid() end;
    insert into viec (id, tieu_de, mo_ta, nguoi_giao, khoa_nhan, han, uu_tien, loai_viec_id, thu_muc_dc, cac_buoc, file_path, file_ten)
    values (v_id, btrim(p_tieu_de), p_mo_ta, v_toi, v_k, p_han, coalesce(p_uu_tien, 1), p_loai_viec_id, p_thu_muc_dc, p_cac_buoc, p_file_path, p_file_ten);
    v_ids := v_ids || v_id;
  end loop;
  v_nhan := array(select l.id from ds_lanh_dao() l where l.khoa_id = any(v_khoa) and l.id <> v_toi);
  return jsonb_build_object('id', p_id, 'ids', to_jsonb(v_ids), 'so_nguoi', cardinality(v_nhan),
    'so_may', (select coalesce(sum(so_may_push(x)), 0) from unnest(v_nhan) x),
    'khoa_trong', coalesce((select jsonb_agg(k.ten order by k.ten) from khoa_phong k where k.id = any(v_khoa)
                              and not exists (select 1 from ds_lanh_dao() l where l.khoa_id = k.id)), '[]'::jsonb));
end $function$;
revoke all on function public.giao_viec(uuid, text, text, uuid, timestamp with time zone, smallint, bigint, text, jsonb, text, text, uuid[], uuid[]) from public, anon;
grant execute on function public.giao_viec(uuid, text, text, uuid, timestamp with time zone, smallint, bigint, text, jsonb, text, text, uuid[], uuid[]) to authenticated;

-- Danh sách việc: 'toi' gồm việc mình chủ trì và việc giao cho khoa/phòng mình làm lãnh đạo.
-- Mỗi dòng thêm khoa_nhan_ten và la_nhan (mình là người nhận việc này).
create or replace function public.viec_ds(p_pv text)
 returns jsonb language sql stable set search_path to 'public'
as $function$
  with toi as (select h.id, khoa_nhan_viec_toi() kh from nd_hien_tai() h)
  select jsonb_build_object(
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id) from (
        select x.*, k.ten khoa_nhan_ten,
               coalesce(x.nguoi_nhan = t.id or (x.nguoi_nhan is null and x.khoa_nhan = t.kh), false) la_nhan
        from viec x cross join toi t left join khoa_phong k on k.id = x.khoa_nhan
        where x.trang_thai <> 'huy'
          and (p_pv <> 'toi' or x.nguoi_nhan = t.id or (x.nguoi_nhan is null and x.khoa_nhan = t.kh))
        order by x.han nulls last limit 500) v), '[]'::jsonb),
    'ph', case when p_pv = 'toi' then coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
        where p.nguoi_id = (select id from toi)), '[]'::jsonb) else '[]'::jsonb end,
    'gh', coalesce((select jsonb_agg(g.viec_id) from viec_gia_han g where g.trang_thai = 'cho_duyet'), '[]'::jsonb))
$function$;

create or replace function public.viec_mo(p_id uuid)
 returns jsonb language sql stable set search_path to 'public'
as $function$
  select jsonb_build_object(
    'viec', (select to_jsonb(v) || jsonb_build_object(
               'khoa_nhan_ten', (select k.ten from khoa_phong k where k.id = v.khoa_nhan),
               'la_nhan', coalesce(v.nguoi_nhan = (select h.id from nd_hien_tai() h)
                                   or (v.nguoi_nhan is null and v.khoa_nhan = khoa_nhan_viec_toi()), false))
             from viec v where v.id = p_id),
    'cn', coalesce((select jsonb_agg(to_jsonb(c) order by c.gio_bam desc) from cap_nhat_hien_trang c where c.viec_id = p_id), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(p.nguoi_id) from viec_phoi_hop p where p.viec_id = p_id), '[]'::jsonb),
    'gh', coalesce((select jsonb_agg(to_jsonb(g) order by g.tao_luc desc) from viec_gia_han g where g.viec_id = p_id), '[]'::jsonb),
    'nhap', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 've_viec', n.ve_viec, 'mau_ma', n.mau_ma, 'ten_file', n.ten_file,
               'nguoi_id', n.nguoi_id, 'sua_luc', coalesce(n.sua_luc, n.tao_luc)) order by n.tao_luc desc)
             from van_ban_nhap n where n.viec_id = p_id), '[]'::jsonb))
$function$;

create or replace function public.viec_form()
 returns jsonb language sql stable set search_path to 'public'
as $function$
  select jsonb_build_object(
    'nguoi', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'chuc_vu', n.chuc_vu,
        'khoa_phong', case when k.id is null then null else jsonb_build_object('ten', k.ten) end) order by n.ho_ten)
      from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id where n.hoat_dong), '[]'::jsonb),
    'loai', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'nhom', l.nhom, 'ten', l.ten, 'buoc', l.buoc, 'can_cu', l.can_cu) order by l.thu_tu)
      from loai_viec l where l.hoat_dong), '[]'::jsonb),
    'khoa', coalesce((select jsonb_agg(to_jsonb(k)) from ds_khoa() k), '[]'::jsonb),
    'lanh_dao', coalesce((select jsonb_agg(to_jsonb(l)) from ds_lanh_dao() l), '[]'::jsonb))
$function$;

create or replace function public.khoi_dong()
 returns jsonb language sql stable set search_path to 'public'
as $function$
  with toi as (select n.* from nguoi_dung n where n.auth_id = auth.uid() limit 1)
  select case when not exists (select 1 from toi) then null else jsonb_build_object(
    'me', (select to_jsonb(t) || jsonb_build_object('quyen', quyen_hieu_luc(t.id), 'khoa_phong',
             (select jsonb_build_object('duoc_phat_thong_bao', k.duoc_phat_thong_bao) from khoa_phong k where k.id = t.khoa_phong_id))
           from toi t),
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id)
             from (select x.*, k.ten khoa_nhan_ten, true la_nhan
                   from viec x left join khoa_phong k on k.id = x.khoa_nhan
                   where (x.nguoi_nhan = (select id from toi)
                          or (x.nguoi_nhan is null and x.khoa_nhan = khoa_nhan_viec_toi()))
                     and x.trang_thai <> 'huy'
                   order by x.han nulls last limit 500) v), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
             where p.nguoi_id = (select id from toi)), '[]'::jsonb),
    'dem', (select count(*) from thong_bao_nguoi_nhan where nguoi_id = (select id from toi) and da_doc_luc is null)
  ) end
$function$;

-- Thông báo việc mới: gửi người chủ trì, hoặc lãnh đạo khoa/phòng nhận việc.
create or replace function public.tg_push_viec()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare v_khoa text := (select k.ten from khoa_phong k where k.id = new.khoa_nhan);
begin
  if tg_op = 'INSERT' then
    perform gui_push(array(select x from unnest(nguoi_nhan_viec(new.nguoi_nhan, new.khoa_nhan)) x where x is distinct from new.nguoi_giao),
      'Việc mới: ' || new.tieu_de,
      'Người giao: ' || coalesce((select ho_ten from nguoi_dung where id = new.nguoi_giao), '') || coalesce('. Giao cho ' || v_khoa, ''),
      './?v=' || new.id, 'v-' || new.id);
  elsif tg_op = 'UPDATE' and new.trang_thai = 'cho_xac_nhan' and old.trang_thai <> 'cho_xac_nhan' and new.nguoi_giao is distinct from new.nguoi_nhan then
    perform gui_push(array[new.nguoi_giao], 'Chờ xác nhận hoàn thành: ' || new.tieu_de,
      coalesce((select ho_ten from nguoi_dung where id = coalesce(new.nguoi_nhan, (select h.id from nd_hien_tai() h))), 'Người nhận')
        || coalesce(' (' || v_khoa || ')', '') || ' báo đã hoàn thành',
      './?v=' || new.id, 'vx-' || new.id);
  end if;
  return null;
end $function$;

-- Báo người giao "đã nhận việc": với việc của khoa/phòng, người nhận là lãnh đạo khoa mở việc ra.
create or replace function public.tg_viec_da_nhan()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare ng uuid; tn text; v_toi uuid := (select id from nd_hien_tai()); v_nhan uuid;
begin
  v_nhan := case when new.nguoi_nhan is null and new.khoa_nhan is not null and new.khoa_nhan = khoa_nhan_viec_toi()
                 then v_toi else new.nguoi_nhan end;
  ng := viec_bao_da_nhan(old.trang_thai::text, new.trang_thai::text, new.nguoi_giao, v_nhan, v_toi);
  if ng is null then return new; end if;
  select ho_ten into tn from nguoi_dung where id = v_nhan;
  perform gui_push(array[ng], '' || coalesce(tn, 'Người nhận')
                   || coalesce(' (' || (select k.ten from khoa_phong k where k.id = new.khoa_nhan) || ')', '') || ' đã nhận việc',
                   left(new.tieu_de, 100), './?v=' || new.id, 'viec-' || new.id);
  return new;
end $function$;

-- Đóng việc: việc của khoa/phòng chỉ người giao đóng (trước đây so nguoi_giao = nguoi_nhan, NULL lọt qua).
select pg_temp._thay('public.kiem_tra_chuyen_trang_thai()'::regprocedure,
  $s$if not (new.nguoi_giao = new.nguoi_nhan or (select id from nd_hien_tai()) = new.nguoi_giao) then$s$,
  $s$if not coalesce(new.nguoi_giao is not distinct from new.nguoi_nhan or (select id from nd_hien_tai()) = new.nguoi_giao, false) then$s$);

-- Người nhận không đổi được khoa/phòng nhận việc.
select pg_temp._thay('public.viec_cot_bi_chan(viec,viec,uuid)'::regprocedure,
  $s$when moi.nguoi_giao is distinct from cu.nguoi_giao or moi.nguoi_nhan is distinct from cu.nguoi_nhan$s$,
  $s$when moi.nguoi_giao is distinct from cu.nguoi_giao or moi.nguoi_nhan is distinct from cu.nguoi_nhan
      or moi.khoa_nhan is distinct from cu.khoa_nhan$s$);

-- Nhắc hạn: việc của khoa/phòng nhắc lãnh đạo khoa/phòng đó.
select pg_temp._thay('public.nhac_viec()'::regprocedure,
  $s$v.nguoi_nhan, v.nguoi_giao, v.trang_thai::text tt from viec v$s$,
  $s$v.nguoi_nhan, v.khoa_nhan, v.nguoi_giao, v.trang_thai::text tt from viec v$s$);
select pg_temp._thay('public.nhac_viec()'::regprocedure,
  $s$elsif k = 'vqh3' then ds := array(select distinct x from unnest(array[r.nguoi_nhan,r.nguoi_giao]) x where x is not null);
    else ds := array[r.nguoi_nhan]; end if;$s$,
  $s$elsif k = 'vqh3' then ds := array(select distinct x from unnest(nguoi_nhan_viec(r.nguoi_nhan, r.khoa_nhan) || r.nguoi_giao) x where x is not null);
    else ds := nguoi_nhan_viec(r.nguoi_nhan, r.khoa_nhan); end if;$s$);

-- Đề nghị gia hạn: lãnh đạo khoa/phòng nhận việc gửi được (trước đây so nguoi_nhan <> mình, NULL lọt qua).
select pg_temp._thay('public.viec_xin_gia_han(uuid,timestamp with time zone,text)'::regprocedure,
  $s$if v_viec.nguoi_nhan <> v_me then raise exception 'Chỉ người chủ trì được đề nghị gia hạn'; end if;$s$,
  $s$if not coalesce(v_viec.nguoi_nhan = v_me or (v_viec.nguoi_nhan is null and v_viec.khoa_nhan = khoa_nhan_viec_toi()), false) then
    raise exception 'Chỉ người chủ trì được đề nghị gia hạn'; end if;$s$);

-- Thông báo người phối hợp: việc của khoa/phòng ghi tên khoa/phòng ở chỗ người chủ trì.
select pg_temp._thay('public.tg_viec_phoi_hop()'::regprocedure,
  $s$'Chủ trì: '||coalesce((select ho_ten from nguoi_dung where id=v.nguoi_nhan),'')$s$,
  $s$'Chủ trì: '||coalesce((select ho_ten from nguoi_dung where id=v.nguoi_nhan),(select ten from khoa_phong where id=v.khoa_nhan),'')$s$);

-- ===== Phần 6: quyền soạn văn bản từ công việc =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
values ('soan_vb_viec', 'Soạn văn bản từ công việc', 'Soạn văn bản ngay trong công việc được giao (khung mẫu, căn cứ pháp lý như màn Soạn văn bản)', false, 12)
on conflict (ma) do nothing;
insert into public.chuc_danh_quyen(chuc_danh_ma, quyen_ma)
select c.ma, 'soan_vb_viec' from public.dm_chuc_danh c
where c.ma in ('truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong', 'dieu_duong_truong_khoa', 'dieu_duong_truong_bv')
on conflict do nothing;

-- ===== Phần 7: kiểm thử A24, A25, A26 trong kiem_thu() =====
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$p1 record; p2 record;$s$, $s$p1 record; p2 record; ld record;$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$  -- ===== A. CẤU TRÚC =====$s$,
  $s$  select auth_id a, id i, khoa_phong_id k into ld from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id is not null and la_nhan_tb_khoa(id) and not co_quyen_cua(id, 'toan_vien') order by ho_ten limit 1;

  -- ===== A. CẤU TRÚC =====$s$);
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$    raise exception using errcode = 'KT001', message = coalesce(v, 'OK: nhận việc, báo hoàn thành được; sửa nội dung, hạn bị chặn');
  exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
    when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end if;$s$,
  $s$    raise exception using errcode = 'KT001', message = coalesce(v, 'OK: nhận việc, báo hoàn thành được; sửa nội dung, hạn bị chặn');
  exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
    when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end if;

  if ld.a is not null and tc.i is not null then
  t_ten := 'A24 Việc giao cho khoa/phòng: lãnh đạo khoa thấy, nhận việc được; không tự đóng việc';
  begin
    insert into viec(tieu_de, nguoi_giao, khoa_nhan, han, trang_thai)
      values ('KT giao khoa', tc.i, ld.k, now() + interval '1 day', 'moi') returning id into tb;
    perform _kt_vai(ld.a);
    v := null;
    if not exists (select 1 from jsonb_array_elements(viec_ds('toi') -> 'viec') e where e ->> 'id' = tb::text and (e ->> 'la_nhan')::boolean) then
      v := 'sai: lãnh đạo khoa không thấy việc giao cho khoa mình'; end if;
    if v is null then
      begin update viec set trang_thai = 'dang_lam' where id = tb; get diagnostics n = row_count;
        if n = 0 then v := 'sai: lãnh đạo khoa không nhận được việc'; end if;
      exception when others then v := 'sai: nhận việc bị chặn: ' || sqlerrm; end;
    end if;
    if v is null then
      begin update viec set trang_thai = 'da_dong' where id = tb; get diagnostics n = row_count;
        if n > 0 then v := 'LỌT: lãnh đạo khoa tự đóng việc'; end if;
      exception when others then null; end;
    end if;
    if v is null then
      begin update viec set khoa_nhan = null, nguoi_nhan = ld.i where id = tb; get diagnostics n = row_count;
        if n > 0 then v := 'LỌT: lãnh đạo khoa đổi được nơi nhận việc'; end if;
      exception when others then null; end;
    end if;
    raise exception using errcode = 'KT001', message = coalesce(v, 'OK: lãnh đạo khoa thấy, nhận việc; đóng việc, đổi nơi nhận bị chặn');
  exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
    when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end if;

  if p1.a is not null and tc.i is not null then
  t_ten := 'A25 Việc giao cho khoa/phòng: nhân viên trong khoa không thấy';
  begin
    insert into viec(tieu_de, nguoi_giao, khoa_nhan, han, trang_thai)
      values ('KT giao khoa', tc.i, p1.k, now() + interval '1 day', 'moi') returning id into tb;
    perform _kt_vai(p1.a);
    select count(*) into n from viec where id = tb;
    raise exception using errcode = 'KT001', message = case when n = 0 then 'OK: nhân viên không thấy việc của lãnh đạo khoa' else 'LỌT: nhân viên thấy việc giao cho lãnh đạo khoa' end;
  exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
    when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end if;

  t_ten := 'A26 Soạn văn bản từ việc chỉ cho trưởng khoa/phòng, phụ trách, điều dưỡng trưởng';
  select count(*) filter (where chuc_danh_ma in ('truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong', 'dieu_duong_truong_khoa', 'dieu_duong_truong_bv')),
         count(*) filter (where chuc_danh_ma not in ('truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong', 'dieu_duong_truong_khoa', 'dieu_duong_truong_bv'))
    into n, n2 from chuc_danh_quyen where quyen_ma = 'soan_vb_viec';
  t_dat := n = 6 and n2 = 0; t_ct := n || ' chức danh đúng, ' || n2 || ' chức danh ngoài danh sách'; return next;$s$);

-- ===== Phần 8: chạy kiểm thử mới =====
do $t$
declare r record; v_hong text := '';
begin
  for r in select * from public.kiem_thu() where t_ten ~ '^A(2[3-6]|1 |2 |7 |20 )' loop
    raise notice '% | % | %', r.t_ten, r.t_dat, r.t_ct;
    if not r.t_dat then v_hong := v_hong || ' ' || split_part(r.t_ten, ' ', 1); end if;
  end loop;
  if v_hong <> '' then raise exception 'Kiểm thử chưa đạt:%', v_hong; end if;
end $t$;

-- =====================================================================
-- HOÀN TÁC (quay lại 2.7.5). Việc đã giao theo khoa/phòng được chuyển cho lãnh đạo đầu tiên (theo tên) của khoa/phòng đó;
-- khoa/phòng không có lãnh đạo thì việc bị xoá, xem trước bằng: select id, tieu_de from viec where khoa_nhan is not null;
-- begin;
-- update public.viec v set nguoi_nhan = (select l.id from public.ds_lanh_dao() l where l.khoa_id = v.khoa_nhan order by l.ho_ten limit 1), khoa_nhan = null
--   where v.khoa_nhan is not null and exists (select 1 from public.ds_lanh_dao() l where l.khoa_id = v.khoa_nhan);
-- delete from public.viec where khoa_nhan is not null;
-- drop function public.giao_viec(uuid, text, text, uuid, timestamp with time zone, smallint, bigint, text, jsonb, text, text, uuid[], uuid[]);
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_290 where ten not like 'chinh_sach %' order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- revoke all on function public.giao_viec(uuid, text, text, uuid, timestamp with time zone, smallint, bigint, text, jsonb, text, text, uuid[]) from public, anon;
-- grant execute on function public.giao_viec(uuid, text, text, uuid, timestamp with time zone, smallint, bigint, text, jsonb, text, text, uuid[]) to authenticated;
-- drop policy viec_xem on public.viec;
-- create policy viec_xem on public.viec for select to authenticated using (nguoi_nhan = (select h.id from public.nd_hien_tai() h) or nguoi_giao = (select h.id from public.nd_hien_tai() h) or public.la_phoi_hop(id));
-- drop policy viec_sua on public.viec;
-- create policy viec_sua on public.viec for update to public using (nguoi_nhan = (select h.id from public.nd_hien_tai() h) or nguoi_giao = (select h.id from public.nd_hien_tai() h));
-- drop policy ct_them on public.cap_nhat_hien_trang;
-- create policy ct_them on public.cap_nhat_hien_trang for insert to authenticated with check (nguoi_id = (select h.id from public.nd_hien_tai() h)
--   and (exists (select 1 from public.viec v where v.id = cap_nhat_hien_trang.viec_id and (v.nguoi_nhan = cap_nhat_hien_trang.nguoi_id or v.nguoi_giao = cap_nhat_hien_trang.nguoi_id))
--        or (public.la_phoi_hop(viec_id) and trang_thai is null and buoc is null)));
-- drop policy vph_xem on public.viec_phoi_hop;
-- create policy vph_xem on public.viec_phoi_hop for select to authenticated using (nguoi_id = (select h.id from public.nd_hien_tai() h) or public.la_phoi_hop(viec_id)
--   or exists (select 1 from public.viec v where v.id = viec_phoi_hop.viec_id and (v.nguoi_giao = (select h.id from public.nd_hien_tai() h) or v.nguoi_nhan = (select h.id from public.nd_hien_tai() h))));
-- drop policy anh_them on storage.objects;
-- create policy anh_them on storage.objects for insert to authenticated with check (bucket_id = 'anh' and exists (select 1 from public.viec v
--   where v.id::text = (storage.foldername(objects.name))[1] and (v.nguoi_nhan = (select h.id from public.nd_hien_tai() h) or v.nguoi_giao = (select h.id from public.nd_hien_tai() h) or public.la_phoi_hop(v.id))));
-- drop policy anh_xem on storage.objects;
-- create policy anh_xem on storage.objects for select to authenticated using (bucket_id = 'anh' and exists (select 1 from public.viec v where v.id::text = (storage.foldername(objects.name))[1]));
-- drop policy van_ban_nhap_xem on public.van_ban_nhap;
-- create policy van_ban_nhap_xem on public.van_ban_nhap for select to authenticated using (nguoi_id = (select h.id from public.nd_hien_tai() h) or public.co_quyen('quan_tri'));
-- drop policy van_ban_nhap_them on public.van_ban_nhap;
-- create policy van_ban_nhap_them on public.van_ban_nhap for insert to authenticated with check (nguoi_id = (select h.id from public.nd_hien_tai() h) and public.duoc_soan_vb());
-- drop policy van_ban_nhap_sua on public.van_ban_nhap;
-- create policy van_ban_nhap_sua on public.van_ban_nhap for update to authenticated using (nguoi_id = (select h.id from public.nd_hien_tai() h)) with check (nguoi_id = (select h.id from public.nd_hien_tai() h));
-- drop policy dm_can_cu_xem on public.dm_can_cu;     create policy dm_can_cu_xem on public.dm_can_cu for select to authenticated using (public.duoc_soan_vb());
-- drop policy dm_nhiem_vu_xem on public.dm_nhiem_vu; create policy dm_nhiem_vu_xem on public.dm_nhiem_vu for select to authenticated using (public.duoc_soan_vb());
-- drop policy dm_doi_chieu_xem on public.dm_doi_chieu; create policy dm_doi_chieu_xem on public.dm_doi_chieu for select to authenticated using (public.duoc_soan_vb());
-- delete from public.chuc_danh_quyen where quyen_ma = 'soan_vb_viec';
-- delete from public.nguoi_dung_quyen where quyen_ma = 'soan_vb_viec';
-- delete from public.dm_quyen where ma = 'soan_vb_viec';
-- drop function public.duoc_soan_nhap(uuid); drop function public.duoc_dung_dm_vb(); drop function public.nguoi_nhan_viec(uuid, uuid); drop function public.khoa_nhan_viec_toi();
-- alter table public.van_ban_nhap drop column viec_id;
-- alter table public.viec drop constraint viec_mot_noi_nhan;
-- alter table public.viec drop column khoa_nhan;
-- alter table public.viec alter column nguoi_nhan set not null;
-- commit;
-- (giữ bảng sao_luu_ham_290; app: main về dfd2d0b)

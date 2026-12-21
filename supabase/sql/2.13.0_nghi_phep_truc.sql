-- 2.13.0: Nghỉ phép, điều chỉnh ca trực; nhãn Trực chính, Trực phụ; người nhận thông báo.
-- Anh Linh 21/12: "tài xế Thực nghỉ phép 3 ngày thứ 4-5-6 thì lịch trực thay đổi … Bồ nghĩ cách cho tui và thảo cập nhật được trên app";
--   "tạo 1 nút nghỉ phép, trong đó thêm cách 1 vào có vẻ ổn"; "tách cho tui trực chính và trực phụ";
--   "trưởng khoa, điều dưỡng trưởng khoa và trưởng phòng và 1 số người có quyền ví dụ như Thảo sẽ xếp lịch nhé,
--    sau khi xếp xong trưởng bộ phận duyệt rồi mới tới ông khth xác nhận đổi lịch trực"; "Đồng ý, làm đi".
-- Thông báo: "gửi khoa phòng thì chỉ có trưởng khoa và điều dưỡng trưởng khoa thôi … toàn viện cũng chỉ có trưởng khoa phòng.
--   tách cho tui 1 nút là check box full nhân viên"; "không tick thì chỉ có trưởng và điều dưỡng trưởng khoa/phòng".
--
-- 1. Người nhận thông báo: không tick "Toàn bộ nhân viên" thì chỉ lãnh đạo khoa/phòng (chức danh nhận thông báo theo khoa,
--    cùng nhóm với Lịch công tác) của khoa đã chọn, hoặc của mọi khoa khi chọn Toàn viện. Tick thì gửi mọi người có tài khoản
--    trong phạm vi đó (như trước 2.13.0). Áp cho cả tin tự phát và tin trưởng bộ phận duyệt rồi mới phát.
-- 2. Trực chính, Trực phụ: vi_tri_truc.nhan_o đặt tên cho từng ô của một vị trí. Hiện chỉ Tài xế có nhãn.
-- 3. Nghỉ phép, điều chỉnh ca (bảng nghi_phep_truc):
--    người có quyền "Điều chỉnh ca trực" của khoa/phòng phụ trách vị trí lập → trưởng bộ phận duyệt → phòng KHTH xác nhận → lịch đổi.
--    Người lập là trưởng bộ phận thì bỏ bước duyệt. Lịch chỉ đổi ở bước KHTH xác nhận, đúng các ô đã lập, trong 1 giao dịch.
--    Trưởng bộ phận = chức danh có dm_chuc_danh.la_truong_bo_phan (trưởng khoa, phụ trách khoa, trưởng phòng, phụ trách phòng)
--    của khoa/phòng phụ trách vị trí (vi_tri_truc.goi_y_khoa, như nhóm tua). Quản trị duyệt thay khi cần.
--    Quyền "Điều chỉnh ca trực" theo khoa: mặc định cho trưởng khoa, phụ trách khoa, trưởng phòng, phụ trách phòng,
--    điều dưỡng trưởng khoa; cấp riêng cho người khác ở màn quản trị người dùng (tệp này cấp cho Lê Thanh Thảo, phòng TCHC).
--    Người lập, người duyệt không tự xác nhận (kể cả quản trị): bước cuối để phòng KHTH kiểm.
--    Báo từng bước: lập → trưởng bộ phận; trưởng bộ phận duyệt → phòng KHTH; KHTH xác nhận → người có ca thay đổi,
--    người lập, người duyệt; không đồng ý ở bước nào thì báo người lập kèm lý do.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.13.0_nghi_phep_truc.sql
-- Phần 0 dừng lại nếu hàm trên máy chủ khác bản đang chạy. Phần 9 chạy thử trọn luồng trên ca giả năm 2099 rồi tự hoàn tác.
-- HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2130.

-- ===== Phần 0: đối chiếu =====
do $k$
declare r record; v_sai text := '';
begin
  for r in select * from (values
    ('public.lich_truc_mo(date)', 'eec810ed62d202fd380b3a4ffa61ce38'),
    ('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid)', '8ac0ab9d2af7fd9d2dccbee27c6fe98d'),
    ('public.duyet_thong_bao(uuid,boolean,text)', '5b5ef6c80048ed8ce16c48480ef733fc'),
    ('public.gui_tb_noi_bo(uuid[],text,text,boolean)', '783b383f4fd0e96426b3360aba066ea4'),
    ('public.lich_truc_nguoi_doi(jsonb,jsonb)', '3b281ffeffda5b60fe83518b58c174f8')) t(ham, md5) loop
    if coalesce((select md5(replace(p.prosrc, E'\r', '')) from pg_proc p where p.oid = to_regprocedure(r.ham)) <> r.md5, true) then
      v_sai := v_sai || ' ' || r.ham;
    end if;
  end loop;
  if v_sai <> '' then raise exception 'Hàm trên máy chủ khác bản đang chạy, dừng lại:%', v_sai; end if;
  if to_regprocedure('public.lich_truc_ngay_qua_bi_doi(jsonb,jsonb,date)') is null then raise exception 'Thiếu hàm lich_truc_ngay_qua_bi_doi (v224b)'; end if;
  if to_regprocedure('public.kiem_thu()') is null then raise exception 'Thiếu hàm kiem_thu'; end if;
  if to_regclass('public.nghi_phep_truc') is not null then raise exception 'Đã có bảng nghi_phep_truc: tệp này đã chạy rồi'; end if;
  if to_regclass('public.sao_luu_ham_2130') is not null then raise exception 'Đã có bảng sao_luu_ham_2130: đổi tên bảng đó trước khi chạy lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2130 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2130 enable row level security;
revoke all on public.sao_luu_ham_2130 from public, anon, authenticated;
insert into public.sao_luu_ham_2130 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid)
from pg_proc p where p.oid in ('public.lich_truc_mo(date)'::regprocedure,
  'public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid)'::regprocedure,
  'public.duyet_thong_bao(uuid,boolean,text)'::regprocedure, 'public.kiem_thu()'::regprocedure);

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: người nhận thông báo =====
alter table public.thong_bao add column toan_bo_nhan_vien boolean not null default false;
comment on column public.thong_bao.toan_bo_nhan_vien is 'true: gửi mọi người có tài khoản trong phạm vi; false: chỉ lãnh đạo khoa/phòng (la_nhan_tb_khoa)';

-- Một chỗ duy nhất quyết định ai nhận tin phát (phat_thong_bao, duyet_thong_bao dùng chung).
create or replace function public.nguoi_nhan_thong_bao(p_toan_vien boolean, p_khoa uuid[], p_toan_bo boolean, p_tru uuid)
returns setof uuid language sql stable security definer set search_path to 'public' as $f$
  select n.id from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.id is distinct from p_tru
     and (coalesce(p_toan_vien, false) or n.khoa_phong_id = any(coalesce(p_khoa, '{}')))
     and (coalesce(p_toan_bo, false) or la_nhan_tb_khoa(n.id))
$f$;
revoke all on function public.nguoi_nhan_thong_bao(boolean, uuid[], boolean, uuid) from public, anon, authenticated;

drop function public.phat_thong_bao(text, text, boolean, integer, boolean, uuid[], uuid);
create function public.phat_thong_bao(p_tieu_de text, p_noi_dung text, p_khan boolean, p_nhac_gio integer, p_toan_vien boolean,
  p_khoa uuid[], p_sua_id uuid default null, p_toan_bo boolean default false)
returns uuid language plpgsql security definer set search_path to 'public' as $function$
declare me uuid; tb uuid; tu_phat boolean; ds uuid[]; pv text; toan boolean; kh uuid[]; v_toan_bo boolean := coalesce(p_toan_bo, false);
begin
  pv := pham_vi_phat();
  if pv = 'khong' then raise exception 'Không có quyền phát thông báo'; end if;
  select id into me from nd_hien_tai();
  if coalesce(trim(p_tieu_de),'')='' or coalesce(trim(p_noi_dung),'')='' then raise exception 'Thiếu tiêu đề hoặc nội dung'; end if;

  toan := coalesce(p_toan_vien,false);
  kh   := coalesce(p_khoa,'{}');
  if pv = 'khoa' then
    -- Trưởng khoa: ép phạm vi về đúng khoa mình, bỏ qua thứ máy người dùng gửi lên.
    -- Chặn ở đây chứ không chỉ ẩn nút trên màn hình.
    if toan then raise exception 'Trưởng khoa chỉ gửi được trong khoa mình, không phát toàn viện'; end if;
    toan := false; kh := array[khoa_toi()];
  end if;
  if not toan and coalesce(array_length(kh,1),0)=0 then raise exception 'Chưa chọn nơi nhận'; end if;

  tu_phat := tu_phat_duoc();

  if p_sua_id is not null then
    if not exists(select 1 from thong_bao where id=p_sua_id and nguoi_phat=me and trang_thai<>'da_phat')
      then raise exception 'Không sửa được tin này'; end if;
    update thong_bao set tieu_de=trim(p_tieu_de), noi_dung=trim(p_noi_dung),
      khan=coalesce(p_khan,false), gio_nhac_lai=coalesce(p_nhac_gio,24),
      toan_vien=toan, toan_bo_nhan_vien=v_toan_bo, tao_luc=now(),
      trang_thai=case when tu_phat then 'da_phat' else 'cho_duyet' end,
      y_kien_duyet=null, nguoi_duyet=null, duyet_luc=null
     where id=p_sua_id;
    tb := p_sua_id;
    delete from thong_bao_pham_vi where thong_bao_id=tb;
  else
    insert into thong_bao(tieu_de,noi_dung,nguoi_phat,khan,gio_nhac_lai,toan_vien,toan_bo_nhan_vien,trang_thai)
      values(trim(p_tieu_de),trim(p_noi_dung),me,coalesce(p_khan,false),coalesce(p_nhac_gio,24),
             toan, v_toan_bo, case when tu_phat then 'da_phat' else 'cho_duyet' end)
      returning id into tb;
  end if;

  if not toan then
    insert into thong_bao_pham_vi(thong_bao_id,khoa_phong_id) select tb,unnest(kh);
  end if;

  if tu_phat then
    insert into thong_bao_nguoi_nhan(thong_bao_id,nguoi_id)
      select tb, x.id from nguoi_nhan_thong_bao(toan, kh, v_toan_bo, me) x(id);
  else
    ds := ds_nguoi_duyet(me);
    if coalesce(array_length(ds,1),0) > 0 then
      perform gui_push(ds, 'Có thông báo chờ duyệt',
        left((select ho_ten from nguoi_dung where id=me) || ': ' || trim(p_tieu_de), 140),
        './?tb=' || tb, 'duyet-' || tb);
    end if;
  end if;
  return tb;
end $function$;
revoke all on function public.phat_thong_bao(text, text, boolean, integer, boolean, uuid[], uuid, boolean) from public, anon;
grant execute on function public.phat_thong_bao(text, text, boolean, integer, boolean, uuid[], uuid, boolean) to authenticated, service_role;

select pg_temp._thay('public.duyet_thong_bao(uuid,boolean,text)'::regprocedure,
  $s$    insert into thong_bao_nguoi_nhan(thong_bao_id,nguoi_id)
      select p_id,n.id from nguoi_dung n
       where n.hoat_dong and n.auth_id is not null and n.id<>t.nguoi_phat
         and (t.toan_vien or n.khoa_phong_id = any(kh))
      on conflict do nothing;$s$,
  $s$    insert into thong_bao_nguoi_nhan(thong_bao_id,nguoi_id)
      select p_id, x.id from nguoi_nhan_thong_bao(t.toan_vien, kh, t.toan_bo_nhan_vien, t.nguoi_phat) x(id)
      on conflict do nothing;$s$);

-- ===== Phần 3: Trực chính, Trực phụ =====
alter table public.vi_tri_truc add column nhan_o text[];
alter table public.vi_tri_truc add constraint vi_tri_truc_nhan_o_du
  check (nhan_o is null or cardinality(nhan_o) = so_nguoi);
comment on column public.vi_tri_truc.nhan_o is 'Tên từng ô của vị trí theo thứ tự (thu_tu 0, 1…), vd Trực chính, Trực phụ. Trống: không đặt tên ô';
update public.vi_tri_truc set nhan_o = array['Trực chính', 'Trực phụ'] where ma = 'tai_xe' and so_nguoi = 2;

-- ===== Phần 4: trưởng bộ phận, quyền Điều chỉnh ca trực =====
alter table public.dm_chuc_danh add column la_truong_bo_phan boolean not null default false;
comment on column public.dm_chuc_danh.la_truong_bo_phan is 'Duyệt nghỉ phép, điều chỉnh ca trực của khoa/phòng mình';
update public.dm_chuc_danh set la_truong_bo_phan = true where ma in ('truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong');

insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
select 'dieu_chinh_truc', 'Điều chỉnh ca trực',
       'Lập nghỉ phép, điều chỉnh ca trực của vị trí thuộc khoa/phòng; trưởng bộ phận duyệt, phòng KHTH xác nhận',
       true, coalesce(max(thu_tu), 0) + 1
  from public.dm_quyen where phan_he_ma = 'qlhc';
insert into public.chuc_danh_quyen(chuc_danh_ma, quyen_ma)
select c, 'dieu_chinh_truc' from unnest(array['truong_khoa', 'phu_trach_khoa', 'truong_phong', 'phu_trach_phong', 'dieu_duong_truong_khoa']) c
on conflict do nothing;

-- Cấp riêng cho chị Thảo (phòng TCHC). Không đúng 1 người thì bỏ qua, quản trị cấp ở màn người dùng.
do $c$
declare v_ids uuid[];
begin
  select array_agg(n.id) into v_ids from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
   where n.hoat_dong and n.ho_ten = 'Lê Thanh Thảo' and k.ten = 'PHÒNG TCHC';
  if coalesce(array_length(v_ids, 1), 0) = 1 then
    insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
    values (v_ids[1], 'dieu_chinh_truc', true, '2.13.0: anh Duy Linh giao xếp nghỉ phép, điều chỉnh ca trực (21/12/2026)');
    raise notice 'Đã cấp quyền Điều chỉnh ca trực cho Lê Thanh Thảo';
  else
    raise notice 'Không cấp quyền cho chị Thảo: tìm thấy % người. Quản trị cấp ở màn người dùng.', coalesce(array_length(v_ids, 1), 0);
  end if;
end $c$;

create or replace function public.la_truong_bo_phan(p_nguoi uuid, p_khoa uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select p_khoa is not null and exists (
    select 1 from nguoi_dung n join dm_chuc_danh c on c.ma = n.chuc_danh_ma
     where n.id = p_nguoi and n.hoat_dong and c.la_truong_bo_phan and n.khoa_phong_id = p_khoa)
$f$;
revoke all on function public.la_truong_bo_phan(uuid, uuid) from public, anon;
grant execute on function public.la_truong_bo_phan(uuid, uuid) to authenticated, service_role;

-- Vị trí người đang đăng nhập được lập nghỉ phép, điều chỉnh ca, kèm khoa/phòng phụ trách (người duyệt).
-- Khoa phụ trách lấy theo goi_y_khoa như nhóm tua; vị trí phục vụ nhiều khoa thì ưu tiên khoa của người lập.
-- Quản trị: mọi vị trí; vị trí không ghi khoa phụ trách thì không có bước trưởng bộ phận.
create or replace function public.vi_tri_dieu_chinh_duoc()
returns table(vi_tri_id smallint, khoa_phong_id uuid) language sql stable security definer set search_path to 'public' as $f$
  with v_toi as (select h.id, h.khoa_phong_id, co_quyen('quan_tri') qt from nd_hien_tai() h),
  v_vt as (
    select v.id,
      (select k.id from khoa_phong k cross join v_toi t
        where k.ten = any(v.goi_y_khoa) and co_quyen('dieu_chinh_truc', k.id)
        order by (k.id = t.khoa_phong_id) desc, k.ten limit 1) khoa_quyen,
      (select k.id from khoa_phong k cross join v_toi t
        where k.ten = any(v.goi_y_khoa)
        order by (k.id = t.khoa_phong_id) desc, k.ten limit 1) khoa_dau
    from vi_tri_truc v)
  select x.id, coalesce(x.khoa_quyen, x.khoa_dau)
    from v_vt x cross join v_toi t
   where x.khoa_quyen is not null or t.qt
$f$;
revoke all on function public.vi_tri_dieu_chinh_duoc() from public, anon;
grant execute on function public.vi_tri_dieu_chinh_duoc() to authenticated, service_role;

-- ===== Phần 5: bảng nghỉ phép, điều chỉnh ca =====
create table public.nghi_phep_truc (
  id uuid primary key default gen_random_uuid(),
  vi_tri_id smallint not null references public.vi_tri_truc(id),
  khoa_phong_id uuid references public.khoa_phong(id),          -- khoa/phòng phụ trách vị trí; trống: không có bước trưởng bộ phận
  nguoi_nghi uuid not null references public.nguoi_dung(id),
  tu_ngay date not null,
  den_ngay date not null,
  ly_do text not null check (length(trim(ly_do)) between 1 and 300),
  ca_cu jsonb not null,                                          -- lịch các ngày này lúc lập: [{ngay, vi_tri_id, thu_tu, nguoi_id}]
  ca_moi jsonb not null,                                         -- lịch sau điều chỉnh, đủ mọi ô của các ngày này
  trang_thai text not null default 'cho_truong' check (trang_thai in ('cho_truong', 'cho_khth', 'da_doi', 'tu_choi', 'huy')),
  nguoi_xep uuid not null references public.nguoi_dung(id),
  tao_luc timestamptz not null default now(),
  nguoi_duyet uuid references public.nguoi_dung(id),
  duyet_luc timestamptz,
  nguoi_xac_nhan uuid references public.nguoi_dung(id),
  xac_nhan_luc timestamptz,
  y_kien_tu_choi text,
  xong_luc timestamptz,
  constraint nghi_phep_truc_khoang_ngay check (den_ngay >= tu_ngay and den_ngay - tu_ngay <= 30)
);
create index nghi_phep_truc_vi_tri_ngay_idx on public.nghi_phep_truc(vi_tri_id, tu_ngay);
create index nghi_phep_truc_cho_idx on public.nghi_phep_truc(trang_thai) where trang_thai in ('cho_truong', 'cho_khth');
create index nghi_phep_truc_tao_luc_idx on public.nghi_phep_truc(tao_luc desc);
create index nghi_phep_truc_khoa_phong_id_idx on public.nghi_phep_truc(khoa_phong_id);
create index nghi_phep_truc_nguoi_nghi_idx on public.nghi_phep_truc(nguoi_nghi);
create index nghi_phep_truc_nguoi_xep_idx on public.nghi_phep_truc(nguoi_xep);
create index nghi_phep_truc_nguoi_duyet_idx on public.nghi_phep_truc(nguoi_duyet);
create index nghi_phep_truc_nguoi_xac_nhan_idx on public.nghi_phep_truc(nguoi_xac_nhan);
alter table public.nghi_phep_truc enable row level security;
revoke all on public.nghi_phep_truc from public, anon, authenticated;
grant select on public.nghi_phep_truc to authenticated;
-- Xem: người lập, người nghỉ, trưởng bộ phận, người có quyền điều chỉnh ca của khoa đó, phòng KHTH, quản trị.
-- Ghi: chỉ qua các hàm bên dưới (có kiểm quyền), không ghi thẳng bảng.
create policy npt_xem on public.nghi_phep_truc for select to authenticated using (
  nguoi_xep = (select h.id from nd_hien_tai() h) or nguoi_nghi = (select h.id from nd_hien_tai() h)
  or duoc_xep() or la_truong_bo_phan((select h.id from nd_hien_tai() h), khoa_phong_id)
  or (khoa_phong_id is not null and co_quyen('dieu_chinh_truc', khoa_phong_id)));

-- Mô tả một lần điều chỉnh (dùng cho mọi thông báo).
create or replace function public.mo_ta_nghi_phep(p_t public.nghi_phep_truc)
returns text language sql stable security definer set search_path to 'public' as $f$
  select (select ho_ten from nguoi_dung where id = p_t.nguoi_nghi)
      || case when p_t.tu_ngay = p_t.den_ngay then ' nghỉ ngày ' || to_char(p_t.tu_ngay, 'DD/MM')
              else ' nghỉ từ ' || to_char(p_t.tu_ngay, 'DD/MM') || ' đến ' || to_char(p_t.den_ngay, 'DD/MM') end
      || '. Lý do: ' || trim(p_t.ly_do) || '.'
      || E'\nLịch ' || v.ten || ' sau điều chỉnh:'
      || coalesce((select string_agg(E'\n' || to_char(d.ngay, 'DD/MM') || ': ' || d.ds, '' order by d.ngay)
           from (select x.ngay, string_agg(coalesce(v.nhan_o[x.thu_tu + 1] || ' ', '') || n.ho_ten, ', ' order by x.thu_tu) ds
                   from jsonb_to_recordset(p_t.ca_moi) x(ngay date, thu_tu int, nguoi_id uuid)
                   join nguoi_dung n on n.id = x.nguoi_id group by x.ngay) d), '')
    from vi_tri_truc v where v.id = p_t.vi_tri_id
$f$;
revoke all on function public.mo_ta_nghi_phep(public.nghi_phep_truc) from public, anon, authenticated;

-- Người nhận theo bước. Không có ai đúng vai thì quản trị nhận thay để đề nghị không bị bỏ quên.
create or replace function public.ds_truong_bo_phan(p_khoa uuid)
returns uuid[] language sql stable security definer set search_path to 'public' as $f$
  select coalesce(nullif(array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, p_khoa)), '{}'),
                  array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'quan_tri')))
$f$;
create or replace function public.ds_khth_xac_nhan()
returns uuid[] language sql stable security definer set search_path to 'public' as $f$
  select coalesce(nullif(array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xep_lich_truc')), '{}'),
                  array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'quan_tri')))
$f$;
revoke all on function public.ds_truong_bo_phan(uuid) from public, anon, authenticated;
revoke all on function public.ds_khth_xac_nhan() from public, anon, authenticated;

-- ===== Phần 6: các bước =====
-- Lập. p_ca = mọi ô của vị trí trong các ngày đã chọn SAU điều chỉnh: [{ngay, thu_tu, nguoi_id}].
create or replace function public.tao_nghi_phep_truc(p_vi_tri smallint, p_nguoi_nghi uuid, p_tu date, p_den date, p_ly_do text, p_ca jsonb)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare
  v_me uuid; v_vt vi_tri_truc%rowtype; v_khoa uuid; v_hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_ngay date; v_ten_nghi text; v_cu jsonb; v_moi jsonb; v_t nghi_phep_truc%rowtype; v_bo_duyet boolean;
begin
  select id into v_me from nd_hien_tai();
  if v_me is null then raise exception 'Chưa đăng nhập'; end if;
  select * into v_vt from vi_tri_truc where id = p_vi_tri;
  if not found then raise exception 'Không tìm thấy vị trí trực'; end if;
  select d.khoa_phong_id into v_khoa from vi_tri_dieu_chinh_duoc() d where d.vi_tri_id = p_vi_tri;
  if not found then raise exception 'Không có quyền điều chỉnh ca trực vị trí %', v_vt.ten; end if;
  if p_tu is null or p_den is null or p_den < p_tu then raise exception 'Khoảng ngày không hợp lệ'; end if;
  if p_tu < v_hom then raise exception 'Không điều chỉnh được ca của ngày đã qua'; end if;
  if p_den - p_tu > 30 then raise exception 'Mỗi lần điều chỉnh tối đa 31 ngày'; end if;
  if coalesce(trim(p_ly_do), '') = '' then raise exception 'Nhập lý do'; end if;
  select ho_ten into v_ten_nghi from nguoi_dung where id = p_nguoi_nghi and hoat_dong;
  if v_ten_nghi is null then raise exception 'Không tìm thấy người nghỉ'; end if;

  select min(g)::date into v_ngay from generate_series(p_tu, p_den, interval '1 day') g
   where not exists (select 1 from lich_truc_ky k where g::date between k.tu_ngay and k.den_ngay);
  if v_ngay is not null then raise exception 'Ngày % chưa có kỳ lịch trực', to_char(v_ngay, 'DD/MM'); end if;

  if jsonb_typeof(coalesce(p_ca, 'null'::jsonb)) <> 'array' then raise exception 'Thiếu danh sách ca'; end if;
  if exists (select 1 from jsonb_to_recordset(p_ca) x(ngay date, thu_tu int, nguoi_id uuid)
              where x.ngay is null or x.ngay < p_tu or x.ngay > p_den or x.thu_tu is null
                 or x.thu_tu < 0 or x.thu_tu >= v_vt.so_nguoi or x.nguoi_id is null) then
    raise exception 'Có ca nằm ngoài các ngày hoặc các ô của vị trí %', v_vt.ten; end if;
  select x.ngay into v_ngay from jsonb_to_recordset(p_ca) x(ngay date, thu_tu int) group by x.ngay, x.thu_tu having count(*) > 1 limit 1;
  if found then raise exception 'Ngày % có ô xếp hai lần', to_char(v_ngay, 'DD/MM'); end if;
  select x.ngay into v_ngay from jsonb_to_recordset(p_ca) x(ngay date, nguoi_id uuid) group by x.ngay, x.nguoi_id having count(*) > 1 limit 1;
  if found then raise exception 'Ngày % có một người trực hai ô', to_char(v_ngay, 'DD/MM'); end if;
  if exists (select 1 from jsonb_to_recordset(p_ca) x(nguoi_id uuid) where x.nguoi_id = p_nguoi_nghi) then
    raise exception '% nghỉ, không xếp ca được', v_ten_nghi; end if;
  if exists (select 1 from jsonb_to_recordset(p_ca) x(nguoi_id uuid) left join nguoi_dung n on n.id = x.nguoi_id
              where n.id is null or not n.hoat_dong or n.khong_truc) then
    raise exception 'Có người không tham gia trực'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu, 'nguoi_id', l.nguoi_id)
                            order by l.ngay, l.thu_tu), '[]'::jsonb)
    into v_cu from lich_truc l where l.vi_tri_id = p_vi_tri and l.ngay between p_tu and p_den;
  select coalesce(jsonb_agg(jsonb_build_object('ngay', x.ngay, 'vi_tri_id', p_vi_tri, 'thu_tu', x.thu_tu, 'nguoi_id', x.nguoi_id)
                            order by x.ngay, x.thu_tu), '[]'::jsonb)
    into v_moi from jsonb_to_recordset(p_ca) x(ngay date, thu_tu int, nguoi_id uuid);
  if not exists (select 1 from jsonb_to_recordset(v_cu) x(nguoi_id uuid) where x.nguoi_id = p_nguoi_nghi) then
    raise exception '% không có ca % trong các ngày đã chọn', v_ten_nghi, v_vt.ten; end if;
  if coalesce(array_length(lich_truc_nguoi_doi(v_cu, v_moi), 1), 0) = 0 then raise exception 'Lịch chưa thay đổi'; end if;
  if exists (select 1 from nghi_phep_truc t where t.vi_tri_id = p_vi_tri and t.trang_thai in ('cho_truong', 'cho_khth')
              and t.tu_ngay <= p_den and t.den_ngay >= p_tu) then
    raise exception 'Vị trí % đã có điều chỉnh đang chờ duyệt trong các ngày này', v_vt.ten; end if;

  v_bo_duyet := v_khoa is null or la_truong_bo_phan(v_me, v_khoa);
  insert into nghi_phep_truc(vi_tri_id, khoa_phong_id, nguoi_nghi, tu_ngay, den_ngay, ly_do, ca_cu, ca_moi, trang_thai,
                             nguoi_xep, nguoi_duyet, duyet_luc)
  values (p_vi_tri, v_khoa, p_nguoi_nghi, p_tu, p_den, trim(p_ly_do), v_cu, v_moi,
          case when v_bo_duyet then 'cho_khth' else 'cho_truong' end, v_me,
          case when v_bo_duyet and v_khoa is not null then v_me end, case when v_bo_duyet and v_khoa is not null then now() end)
  returning * into v_t;

  if v_bo_duyet then
    perform gui_tb_noi_bo(ds_khth_xac_nhan(), 'Điều chỉnh ca trực chờ phòng KHTH xác nhận',
      mo_ta_nghi_phep(v_t) || E'\nXác nhận tại mục Trực.', true);
  else
    perform gui_tb_noi_bo(ds_truong_bo_phan(v_khoa), 'Nghỉ phép, điều chỉnh ca trực chờ duyệt',
      mo_ta_nghi_phep(v_t) || E'\nDuyệt tại mục Trực.', true);
  end if;
  return v_t.id;
end $f$;

-- Trưởng bộ phận duyệt. Đồng ý thì chuyển phòng KHTH; không đồng ý thì báo người lập.
create or replace function public.duyet_nghi_phep_truc(p_id uuid, p_dong_y boolean, p_y_kien text default null)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_me uuid; v_ten text; v_t nghi_phep_truc%rowtype;
begin
  select id, ho_ten into v_me, v_ten from nd_hien_tai();
  select * into v_t from nghi_phep_truc where id = p_id for update;
  if not found or v_t.trang_thai <> 'cho_truong' then raise exception 'Đề nghị không còn ở bước chờ trưởng bộ phận duyệt'; end if;
  if not (la_truong_bo_phan(v_me, v_t.khoa_phong_id) or co_quyen('quan_tri')) then raise exception 'Chỉ trưởng bộ phận duyệt được'; end if;
  if v_t.nguoi_xep = v_me then raise exception 'Không tự duyệt điều chỉnh do mình lập'; end if;
  if not coalesce(p_dong_y, false) then
    update nghi_phep_truc set trang_thai = 'tu_choi', nguoi_duyet = v_me, duyet_luc = now(), xong_luc = now(),
           y_kien_tu_choi = 'Trưởng bộ phận (' || v_ten || '): ' || coalesce(nullif(trim(p_y_kien), ''), 'không đồng ý')
     where id = p_id;
    perform gui_tb_noi_bo(array[v_t.nguoi_xep], 'Không đồng ý điều chỉnh ca trực',
      coalesce('Ý kiến: ' || nullif(trim(p_y_kien), '') || E'\n', '') || 'Trưởng bộ phận: ' || v_ten || E'.\nGiữ nguyên lịch trực đã công bố.', true);
    return;
  end if;
  update nghi_phep_truc set trang_thai = 'cho_khth', nguoi_duyet = v_me, duyet_luc = now() where id = p_id returning * into v_t;
  perform gui_tb_noi_bo(ds_khth_xac_nhan(), 'Điều chỉnh ca trực chờ phòng KHTH xác nhận',
    mo_ta_nghi_phep(v_t) || E'\nTrưởng bộ phận đã duyệt: ' || v_ten || E'.\nXác nhận tại mục Trực.', true);
  perform gui_tb_noi_bo(array[v_t.nguoi_xep], 'Trưởng bộ phận đã duyệt điều chỉnh ca trực', 'Đề nghị đang chờ phòng KHTH xác nhận.');
end $f$;

-- Phòng KHTH xác nhận: đổi lịch đúng các ô đã lập, trong cùng giao dịch, rồi báo người có ca thay đổi.
create or replace function public.khth_xac_nhan_nghi_phep(p_id uuid, p_dong_y boolean, p_y_kien text default null)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_me uuid; v_ten text; v_t nghi_phep_truc%rowtype; v_hien jsonb; v_ngay_qua date;
        v_hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if not duoc_xep() then raise exception 'Chỉ phòng KHTH xác nhận được'; end if;
  select id, ho_ten into v_me, v_ten from nd_hien_tai();
  select * into v_t from nghi_phep_truc where id = p_id for update;
  if not found or v_t.trang_thai <> 'cho_khth' then raise exception 'Đề nghị không ở bước chờ phòng KHTH xác nhận'; end if;
  -- Người lập, người duyệt (kể cả quản trị) không tự xác nhận: bước này để phòng KHTH kiểm.
  if v_me in (v_t.nguoi_xep, v_t.nguoi_duyet) then raise exception 'Người lập hoặc người duyệt không tự xác nhận, chờ phòng KHTH'; end if;
  if not coalesce(p_dong_y, false) then
    update nghi_phep_truc set trang_thai = 'tu_choi', nguoi_xac_nhan = v_me, xac_nhan_luc = now(), xong_luc = now(),
           y_kien_tu_choi = 'Phòng KHTH (' || v_ten || '): ' || coalesce(nullif(trim(p_y_kien), ''), 'không đồng ý')
     where id = p_id;
    perform gui_tb_noi_bo(array(select distinct x from unnest(array[v_t.nguoi_xep, v_t.nguoi_duyet]) x where x is not null),
      'Phòng KHTH không đồng ý điều chỉnh ca trực',
      coalesce('Ý kiến: ' || nullif(trim(p_y_kien), '') || E'\n', '') || 'Giữ nguyên lịch trực đã công bố.', true);
    return;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu, 'nguoi_id', l.nguoi_id)
                            order by l.ngay, l.thu_tu), '[]'::jsonb)
    into v_hien from lich_truc l where l.vi_tri_id = v_t.vi_tri_id and l.ngay between v_t.tu_ngay and v_t.den_ngay;
  if v_hien <> v_t.ca_cu then
    raise exception 'Lịch trực các ngày này đã thay đổi sau khi lập. Người lập hủy và lập lại.'; end if;
  v_ngay_qua := lich_truc_ngay_qua_bi_doi(v_t.ca_cu, v_t.ca_moi, v_hom);
  if v_ngay_qua is not null and not co_quyen('quan_tri') then
    raise exception 'Ngày % đã qua, không đổi được ca. Cần sửa để chấm công thì nhờ quản trị.', to_char(v_ngay_qua, 'DD/MM'); end if;

  delete from lich_truc where vi_tri_id = v_t.vi_tri_id and ngay between v_t.tu_ngay and v_t.den_ngay;
  insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)
  select x.ngay, v_t.vi_tri_id, x.thu_tu, x.nguoi_id from jsonb_to_recordset(v_t.ca_moi) x(ngay date, thu_tu smallint, nguoi_id uuid);
  update nghi_phep_truc set trang_thai = 'da_doi', nguoi_xac_nhan = v_me, xac_nhan_luc = now(), xong_luc = now()
   where id = p_id returning * into v_t;
  insert into nhat_ky_hoc(loai, nguoi_luu, du_lieu) values ('nghi_phep_truc', v_me, to_jsonb(v_t));
  perform gui_tb_noi_bo(array(select distinct x from unnest(lich_truc_nguoi_doi(v_t.ca_cu, v_t.ca_moi) || array[v_t.nguoi_xep, v_t.nguoi_duyet]) x
                              where x is not null),
    'Lịch trực đã điều chỉnh: ' || (select ho_ten from nguoi_dung where id = v_t.nguoi_nghi) || ' nghỉ',
    mo_ta_nghi_phep(v_t) || E'\nPhòng KHTH xác nhận: ' || v_ten || '.', true);
end $f$;

-- Người lập hủy khi chưa xong.
create or replace function public.huy_nghi_phep_truc(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_me uuid;
begin
  select id into v_me from nd_hien_tai();
  update nghi_phep_truc set trang_thai = 'huy', xong_luc = now()
   where id = p_id and nguoi_xep = v_me and trang_thai in ('cho_truong', 'cho_khth');
  if not found then raise exception 'Không hủy được đề nghị này'; end if;
end $f$;

revoke all on function public.tao_nghi_phep_truc(smallint, uuid, date, date, text, jsonb) from public, anon;
revoke all on function public.duyet_nghi_phep_truc(uuid, boolean, text) from public, anon;
revoke all on function public.khth_xac_nhan_nghi_phep(uuid, boolean, text) from public, anon;
revoke all on function public.huy_nghi_phep_truc(uuid) from public, anon;
grant execute on function public.tao_nghi_phep_truc(smallint, uuid, date, date, text, jsonb) to authenticated, service_role;
grant execute on function public.duyet_nghi_phep_truc(uuid, boolean, text) to authenticated, service_role;
grant execute on function public.khth_xac_nhan_nghi_phep(uuid, boolean, text) to authenticated, service_role;
grant execute on function public.huy_nghi_phep_truc(uuid) to authenticated, service_role;

-- ===== Phần 7: mở màn Lịch trực, thêm vị trí điều chỉnh được và các đề nghị nghỉ phép =====
select pg_temp._thay('public.lich_truc_mo(date)'::regprocedure,
  $s$    'doi',     coalesce((select jsonb_agg(to_jsonb(d) order by d.tao_luc desc)
                 from (select * from doi_truc where tao_luc >= now() - interval '45 days' order by tao_luc desc limit 40) d), '[]'::jsonb))$s$,
  $s$    'doi',     coalesce((select jsonb_agg(to_jsonb(d) order by d.tao_luc desc)
                 from (select * from doi_truc where tao_luc >= now() - interval '45 days' order by tao_luc desc limit 40) d), '[]'::jsonb),
    -- 2.13.0: vị trí được lập nghỉ phép, điều chỉnh ca; các đề nghị (RLS lọc người được xem); quyền duyệt từng đề nghị.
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
                 left join nd_hien_tai() h on true), '[]'::jsonb))$s$);

-- ===== Phần 8: kiểm thử chạy hằng đêm (A39–A41) =====
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$    t_ct := case when t_dat then 'OK: nghề khớp' else 'sai: lệch ' || v_so || ' người' end;
    return next;
  end;$s$,
  $s$    t_ct := case when t_dat then 'OK: nghề khớp' else 'sai: lệch ' || v_so || ' người' end;
    return next;
  end;

  -- ===== 2.13.0: người nhận thông báo, nghỉ phép, điều chỉnh ca =====
  declare
    v_k uuid; v_tong int; v_ld int; v_sai text;
  begin
    reset role;   -- như A27, A28: _kt_vai ở các mục trước có thể để vai authenticated, vai này không gọi được hàm chọn người nhận
    t_ten := 'A39 Phát thông báo: không tick Toàn bộ nhân viên thì chỉ lãnh đạo khoa/phòng, tick thì mọi người có tài khoản';
    select n.khoa_phong_id into v_k from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id is not null
      group by n.khoa_phong_id order by count(*) desc limit 1;
    select count(*) into v_tong from nguoi_nhan_thong_bao(false, array[v_k], true, null);
    select count(*) into v_ld from nguoi_nhan_thong_bao(false, array[v_k], false, null);
    select count(*) into n2 from nguoi_nhan_thong_bao(true, '{}', false, null) x(id) where not la_nhan_tb_khoa(x.id);
    t_dat := v_tong = (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k)
             and v_ld = (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and la_nhan_tb_khoa(id))
             and n2 = 0;
    t_ct := case when t_dat then 'OK: khoa đông nhất ' || v_tong || ' người, không tick ' || v_ld || ' lãnh đạo'
            else 'sai: ' || v_tong || '/' || v_ld || ', toàn viện lọt ' || n2 || ' người không phải lãnh đạo' end;
    return next;

    t_ten := 'A40 Nghỉ phép: chỉ ghi qua hàm máy chủ, người ngoài không gọi được';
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
    t_dat := n2 = 0; t_ct := case when t_dat then 'OK: khớp' else 'sai: ' || n2 || ' lần điều chỉnh lệch lịch' end; return next;
  end;$s$);

-- ===== Phần 9: chạy thử trọn luồng trên ca giả (năm 2099), xong tự hoàn tác =====
-- Đóng vai bằng claims; dùng người thật của một khoa có trưởng bộ phận, vị trí và kỳ lịch giả.
do $t$
declare
  v_k uuid; v_kten text; v_truong record; v_xep record; v_khth record; v_a uuid; v_b uuid; v_c uuid; v_id uuid; v_id2 uuid;
  v_kq text; v_so int;
begin
  select k.id, k.ten into v_k, v_kten from khoa_phong k
   where exists (select 1 from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, k.id))
     and (select count(*) from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id = k.id and not n.khong_truc) >= 5
   order by (k.ten = 'PHÒNG TCHC') desc, k.ten limit 1;
  select n.id, n.auth_id a into v_truong from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, v_k) limit 1;
  select n.id, n.auth_id a into v_khth from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xep_lich_truc')
   order by co_quyen_cua(n.id, 'quan_tri') limit 1;
  if v_k is null or v_truong.id is null or v_khth.id is null then
    raise notice 'Phần 9 bỏ qua: không có khoa đủ người, trưởng bộ phận hoặc người xếp lịch'; return;
  end if;
  begin
    -- người lập: một nhân viên của khoa (không phải trưởng bộ phận), cấp quyền tạm trong giao dịch thử
    select n.id, n.auth_id a into v_xep from nguoi_dung n
     where n.hoat_dong and n.khoa_phong_id = v_k and n.id <> v_truong.id and not la_truong_bo_phan(n.id, v_k) and not n.khong_truc
       and n.auth_id is not null
     order by n.ho_ten limit 1;
    if v_xep.id is null then raise exception using errcode = 'KT001', message = 'BỎ QUA: khoa không có nhân viên có tài khoản để đóng vai người lập'; end if;
    insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, ghi_chu) values (v_xep.id, 'dieu_chinh_truc', true, v_k, 'thử 2.13.0')
      on conflict do nothing;
    -- A, B, C phải có tài khoản: thông báo chỉ tới người có tài khoản (gui_tb_noi_bo), bước 4 đếm người nhận.
    select id into v_a from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and not khong_truc and id not in (v_xep.id, v_truong.id) order by ho_ten limit 1;
    select id into v_b from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and not khong_truc and id not in (v_xep.id, v_truong.id, v_a) order by ho_ten limit 1;
    select id into v_c from nguoi_dung where hoat_dong and auth_id is not null and khoa_phong_id = v_k and not khong_truc and id not in (v_xep.id, v_truong.id, v_a, v_b) order by ho_ten limit 1;
    if v_c is null then raise exception using errcode = 'KT001', message = 'BỎ QUA: khoa không đủ 3 người có tài khoản ngoài người lập, trưởng bộ phận'; end if;
    insert into vi_tri_truc(id, ma, ten, so_nguoi, nhom, goi_y_khoa, nhan_o) values (32000, 'kt_2130', 'Thử 2.13.0', 2, 'truc', array[v_kten], array['Trực chính', 'Trực phụ']);
    insert into lich_truc_ky(tu_ngay, den_ngay, trang_thai) values ('2099-01-01', '2099-01-14', 'cong_bo');
    insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id) values
      ('2099-01-02', 32000, 0, v_a), ('2099-01-02', 32000, 1, v_b),
      ('2099-01-03', 32000, 0, v_b), ('2099-01-03', 32000, 1, v_c),
      ('2099-01-04', 32000, 0, v_c), ('2099-01-04', 32000, 1, v_a);

    -- 1. Người lập (nhân viên có quyền): C nghỉ 03–04, A và B trực thay
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_xep.a, 'role', 'authenticated')::text, true);
    begin
      perform tao_nghi_phep_truc(32000::smallint, v_c, '2099-01-03', '2099-01-04', 'Nghỉ phép',
        jsonb_build_array(jsonb_build_object('ngay', '2099-01-03', 'thu_tu', 0, 'nguoi_id', v_b), jsonb_build_object('ngay', '2099-01-03', 'thu_tu', 1, 'nguoi_id', v_c),
                          jsonb_build_object('ngay', '2099-01-04', 'thu_tu', 0, 'nguoi_id', v_a), jsonb_build_object('ngay', '2099-01-04', 'thu_tu', 1, 'nguoi_id', v_b)));
      raise exception 'LỌT: người nghỉ vẫn được xếp ca';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    v_id := tao_nghi_phep_truc(32000::smallint, v_c, '2099-01-03', '2099-01-04', 'Nghỉ phép',
      jsonb_build_array(jsonb_build_object('ngay', '2099-01-03', 'thu_tu', 0, 'nguoi_id', v_b), jsonb_build_object('ngay', '2099-01-03', 'thu_tu', 1, 'nguoi_id', v_a),
                        jsonb_build_object('ngay', '2099-01-04', 'thu_tu', 0, 'nguoi_id', v_a), jsonb_build_object('ngay', '2099-01-04', 'thu_tu', 1, 'nguoi_id', v_b)));
    if (select trang_thai from nghi_phep_truc where id = v_id) <> 'cho_truong' then raise exception 'sai: nhân viên lập mà không qua trưởng bộ phận'; end if;
    if (select nguoi_id from lich_truc where ngay = '2099-01-03' and vi_tri_id = 32000 and thu_tu = 1) <> v_c then raise exception 'sai: lịch đổi trước khi duyệt'; end if;
    if not exists (select 1 from thong_bao t join thong_bao_nguoi_nhan r on r.thong_bao_id = t.id
                    where t.tieu_de = 'Nghỉ phép, điều chỉnh ca trực chờ duyệt' and r.nguoi_id = v_truong.id) then
      raise exception 'sai: trưởng bộ phận không nhận được thông báo'; end if;

    -- 2. KHTH chưa xác nhận được khi trưởng bộ phận chưa duyệt
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_khth.a, 'role', 'authenticated')::text, true);
    begin perform khth_xac_nhan_nghi_phep(v_id, true); raise exception 'LỌT: KHTH xác nhận trước trưởng bộ phận';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;

    -- 3. Trưởng bộ phận duyệt
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_truong.a, 'role', 'authenticated')::text, true);
    perform duyet_nghi_phep_truc(v_id, true);
    if (select trang_thai from nghi_phep_truc where id = v_id) <> 'cho_khth' then raise exception 'sai: duyệt xong không chuyển KHTH'; end if;

    -- 4. KHTH xác nhận: lịch đổi đúng 4 ô, ngày 02 giữ nguyên, người có ca đổi nhận thông báo
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_khth.a, 'role', 'authenticated')::text, true);
    perform khth_xac_nhan_nghi_phep(v_id, true);
    select string_agg(to_char(ngay, 'DD') || thu_tu || ':' || case nguoi_id when v_a then 'A' when v_b then 'B' when v_c then 'C' end, ' ' order by ngay, thu_tu)
      into v_kq from lich_truc where vi_tri_id = 32000;
    if v_kq <> '020:A 021:B 030:B 031:A 040:A 041:B' then raise exception 'sai: lịch sau xác nhận %', v_kq; end if;
    select count(*) into v_so from thong_bao t join thong_bao_nguoi_nhan r on r.thong_bao_id = t.id
     where t.tieu_de like 'Lịch trực đã điều chỉnh:%' and r.nguoi_id in (v_a, v_b, v_c, v_xep.id) and t.noi_dung like '%Trực chính%';
    if v_so < 3 then raise exception 'sai: chỉ % người nhận thông báo lịch mới (thiếu nhãn Trực chính hoặc thiếu người)', v_so; end if;

    -- 5. Trưởng bộ phận tự lập thì chuyển thẳng KHTH
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_truong.a, 'role', 'authenticated')::text, true);
    v_id2 := tao_nghi_phep_truc(32000::smallint, v_a, '2099-01-02', '2099-01-02', 'Nghỉ ốm',
      jsonb_build_array(jsonb_build_object('ngay', '2099-01-02', 'thu_tu', 0, 'nguoi_id', v_c), jsonb_build_object('ngay', '2099-01-02', 'thu_tu', 1, 'nguoi_id', v_b)));
    if (select trang_thai from nghi_phep_truc where id = v_id2) <> 'cho_khth' then raise exception 'sai: trưởng bộ phận lập mà vẫn chờ duyệt'; end if;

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
  for r in select * from public.kiem_thu() where t_ten ~ '^A(39|4[01]) ' loop
    raise notice '% | % | %', r.t_ten, r.t_dat, r.t_ct;
    if not r.t_dat then v_hong := v_hong || ' ' || split_part(r.t_ten, ' ', 1); end if;
  end loop;
  if v_hong <> '' then raise exception 'Kiểm thử chưa đạt:%', v_hong; end if;
end $t$;

-- Báo PostgREST đọc lại danh sách hàm (phat_thong_bao đổi tham số, các hàm nghỉ phép mới).
notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (quay lại 2.12.0). Đề nghị nghỉ phép đã lập sẽ mất; lịch trực đã đổi do KHTH xác nhận GIỮ NGUYÊN
-- (muốn trả lại thì xem ca_cu trong bảng sao lưu dưới đây).
--   create table public.sao_luu_nghi_phep_2130 as select * from public.nghi_phep_truc;
-- begin;
-- drop function public.lich_truc_mo(date);   -- rồi chạy lại định nghĩa cũ ở bước dưới
-- drop function public.phat_thong_bao(text, text, boolean, integer, boolean, uuid[], uuid, boolean);
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2130 order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- revoke all on function public.phat_thong_bao(text, text, boolean, integer, boolean, uuid[], uuid) from public, anon;
-- grant execute on function public.phat_thong_bao(text, text, boolean, integer, boolean, uuid[], uuid) to authenticated, service_role;
-- drop function public.tao_nghi_phep_truc(smallint, uuid, date, date, text, jsonb);
-- drop function public.duyet_nghi_phep_truc(uuid, boolean, text);
-- drop function public.khth_xac_nhan_nghi_phep(uuid, boolean, text);
-- drop function public.huy_nghi_phep_truc(uuid);
-- drop function public.mo_ta_nghi_phep(public.nghi_phep_truc);
-- drop table public.nghi_phep_truc;
-- drop function public.ds_truong_bo_phan(uuid); drop function public.ds_khth_xac_nhan();
-- drop function public.vi_tri_dieu_chinh_duoc(); drop function public.la_truong_bo_phan(uuid, uuid);
-- drop function public.nguoi_nhan_thong_bao(boolean, uuid[], boolean, uuid);
-- delete from public.nguoi_dung_quyen where quyen_ma = 'dieu_chinh_truc';
-- delete from public.chuc_danh_quyen where quyen_ma = 'dieu_chinh_truc';
-- delete from public.dm_quyen where ma = 'dieu_chinh_truc';
-- alter table public.dm_chuc_danh drop column la_truong_bo_phan;
-- alter table public.vi_tri_truc drop constraint vi_tri_truc_nhan_o_du; alter table public.vi_tri_truc drop column nhan_o;
-- alter table public.thong_bao drop column toan_bo_nhan_vien;
-- notify pgrst, 'reload schema';
-- commit;
-- (giữ bảng sao_luu_ham_2130; muốn chạy lại tệp này thì đổi tên bảng đó trước; app: main về commit trước 2.13.0)

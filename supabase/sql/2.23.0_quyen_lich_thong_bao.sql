-- 2.23.0: siết quyền lịch công tác và quyền phát thông báo (anh Linh 29/12).
-- 1. Lịch công tác: "toàn viện chỉ tui với Thảo thêm đc lịch thôi". Trước đây quyền ghi lịch đi chung quyền phát thông báo
--    (duoc_phat), 22 người thêm được. Nay có quyền riêng them_lich_ct, chỉ cấp cho anh Linh và Thảo; quản trị không tự có.
--    Người có quyền thêm, sửa, hủy, xóa được mọi lịch (anh và Thảo sửa lịch của nhau). Máy chủ chặn ở hàm lưu, hàm xóa
--    và quy tắc xóa thẳng; app chỉ hiện nút cho người có quyền.
-- 2. Phát thông báo toàn viện: trước đây mọi người ở 4 đơn vị có cờ duoc_phat_thong_bao (BGĐ, KHTH, TCHC, TCKT) đều phát
--    được. Nay chỉ 9 người anh Linh duyệt 29/12: BGĐ (Quốc, Nữ: quyền Điều hành toàn viện theo chức danh), anh Linh, Thảo,
--    Lưu Văn Huy, Hà Huy Thành (phụ trách KHTH tới 31/12; 2.24.0 chuyển cho Võ Minh Hoàng từ 01/01), Trần Minh Nhật, Thu Hiền,
--    và Kim Chi chỉ gửi được cho điều dưỡng trưởng các khoa. Cờ của khoa không còn cho quyền phát. Trưởng khoa vẫn gửi
--    trong khoa mình như cũ. Ai được tự phát, ai phải chờ duyệt: không đổi.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.23.0_quyen_lich_thong_bao.sql (sau 2.22.2). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regprocedure('public.toi_duyet_don_nghi(uuid,uuid)') is null then raise exception 'Chưa chạy 2.22.2. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2230') is not null then raise exception 'Đã có sao_luu_ham_2230: tệp này đã chạy rồi'; end if;
  if exists (select 1 from dm_quyen where ma = 'them_lich_ct') then raise exception 'Đã có quyền them_lich_ct. Dừng lại'; end if;
  if position('if not (duoc_phat() or qt) then raise exception ''Không có quyền ghi lịch công tác''; end if;'
       in pg_get_functiondef('public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure)) = 0
    then raise exception 'luu_lich_cong_tac khác bản đã rà ngày 29/12. Dừng lại'; end if;
  if position('''quyen'', duoc_phat(),' in pg_get_functiondef('public.lich_ct_mo(date,date)'::regprocedure)) = 0
    then raise exception 'lich_ct_mo khác bản đã rà ngày 29/12. Dừng lại'; end if;
  if position('elsif p_loai=''lich_cong_tac'' then delete from lich_cong_tac where id=p_id;' in pg_get_functiondef('public.xoa_muc(text,uuid)'::regprocedure)) = 0
    then raise exception 'xoa_muc khác bản đã rà ngày 29/12. Dừng lại'; end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lich_cong_tac' and policyname = 'lct_xoa')
    then raise exception 'Thiếu quy tắc lct_xoa. Dừng lại'; end if;
  if (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Bùi Lê Duy Linh') <> 1
    or (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Lê Thanh Thảo' and co_quyen_cua(id, 'quan_tri')) <> 1
    then raise exception 'Không xác định đúng 1 tài khoản anh Linh và 1 tài khoản Thảo. Dừng lại'; end if;
  if exists (select 1 from dm_quyen where ma in ('phat_tb_toan_vien', 'phat_tb_dd_truong')) then raise exception 'Đã có quyền phát thông báo mới. Dừng lại'; end if;
  if (select count(*) from (values ('Lưu Văn Huy'), ('Đinh Thị Thu Hiền'), ('Trần Minh Nhật'), ('Hà Huy Thành'), ('Nguyễn Thị Kim Chi')) v(t)
       where (select count(*) from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.ho_ten = v.t) = 1) <> 5
    then raise exception 'Không xác định đúng 1 tài khoản cho Huy, Thu Hiền, Nhật, Thành, Kim Chi. Dừng lại'; end if;
  if not exists (select 1 from dm_chuc_danh where ma = 'dieu_duong_truong_khoa') then raise exception 'Thiếu chức danh điều dưỡng trưởng khoa. Dừng lại'; end if;
  if position('when exists (select 1 from khoa_phong k where k.id = h.khoa_phong_id and k.duoc_phat_thong_bao) then ''toan_vien'''
       in pg_get_functiondef('public.pham_vi_phat()'::regprocedure)) = 0 then raise exception 'pham_vi_phat khác bản đã rà ngày 29/12. Dừng lại'; end if;
  if to_regprocedure('public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)') is null then raise exception 'Thiếu nguoi_nhan_thong_bao. Dừng lại'; end if;
  -- kiem_thu (bài A39) ghi chữ ký 4 tham số; hàm đổi sang 5 tham số nên phải đổi theo, nếu không kiem_thu dừng hẳn.
  if position('''public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)''' in pg_get_functiondef('public.kiem_thu()'::regprocedure)) = 0
    then raise exception 'kiem_thu khác bản đã rà ngày 29/12 (chỗ kiểm nguoi_nhan_thong_bao). Dừng lại'; end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname <> 'kiem_thu'
              and position('nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)' in p.prosrc) > 0)
    then raise exception 'Có hàm khác ghi chữ ký nguoi_nhan_thong_bao 4 tham số. Dừng lại'; end if;
  -- Ngoài các chỗ dưới đây, không hàm nào khác được đọc cờ phát của khoa hay gọi nguoi_nhan_thong_bao.
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
              and p.prosrc ~ 'duoc_phat_thong_bao' and p.proname not in ('duoc_phat', 'pham_vi_phat', 'khoi_dong', 'viec_trang', 'viec_ds', 'viec_mo')
              and p.proname not like 'kiem_thu%')
    then raise exception 'Có hàm khác đọc cờ phát của khoa: %', (select string_agg(p.proname, ', ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosrc ~ 'duoc_phat_thong_bao' and p.proname not in ('duoc_phat', 'pham_vi_phat', 'khoi_dong', 'viec_trang', 'viec_ds', 'viec_mo')
             and p.proname not like 'kiem_thu%'); end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2230 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2230 enable row level security;
revoke all on public.sao_luu_ham_2230 from public, anon, authenticated;
insert into public.sao_luu_ham_2230(ham, dinh_nghia) values
  ('luu_lich_cong_tac', pg_get_functiondef('public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure)),
  ('lich_ct_mo', pg_get_functiondef('public.lich_ct_mo(date,date)'::regprocedure)),
  ('xoa_muc', pg_get_functiondef('public.xoa_muc(text,uuid)'::regprocedure)),
  ('pham_vi_phat', pg_get_functiondef('public.pham_vi_phat()'::regprocedure)),
  ('duoc_phat', pg_get_functiondef('public.duoc_phat()'::regprocedure)),
  ('phat_thong_bao', pg_get_functiondef('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)'::regprocedure)),
  ('duyet_thong_bao', pg_get_functiondef('public.duyet_thong_bao(uuid,boolean,text)'::regprocedure)),
  ('nguoi_nhan_thong_bao', pg_get_functiondef('public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)'::regprocedure)),
  ('kiem_thu', pg_get_functiondef('public.kiem_thu()'::regprocedure)),
  ('lct_xoa', (select 'create policy lct_xoa on public.lich_cong_tac for delete to authenticated using (' || qual || ')'
                 from pg_policies where schemaname = 'public' and tablename = 'lich_cong_tac' and policyname = 'lct_xoa'));

create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $t$;

-- ===== Phần 2: quyền riêng lịch công tác =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma)
  values ('them_lich_ct', 'Lịch công tác', 'Thêm, sửa, hủy, xóa lịch công tác toàn viện', false, 22, 'qlhc');
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
  select id, 'them_lich_ct', true, '2.23.0: anh Linh chốt 29/12' from nguoi_dung
   where hoat_dong and auth_id is not null and (ho_ten = 'Bùi Lê Duy Linh' or (ho_ten = 'Lê Thanh Thảo' and co_quyen_cua(id, 'quan_tri')));

create function public.duoc_them_lich_ct() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('them_lich_ct'), false) $f$;
revoke all on function public.duoc_them_lich_ct() from public, anon;
grant execute on function public.duoc_them_lich_ct() to authenticated;

select pg_temp._thay('public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure,
  $s$if not (duoc_phat() or qt) then raise exception 'Không có quyền ghi lịch công tác'; end if;$s$,
  $s$if not duoc_them_lich_ct() then raise exception 'Không có quyền ghi lịch công tác'; end if;$s$);
select pg_temp._thay('public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure,
  $s$if old.nguoi_tao<>me and not qt then raise exception 'Chỉ người tạo được sửa'; end if;$s$,
  $s$-- 2.23.0: người có quyền lịch công tác sửa được mọi lịch.$s$);
select pg_temp._thay('public.lich_ct_mo(date,date)'::regprocedure, $s$'quyen', duoc_phat(),$s$, $s$'quyen', duoc_them_lich_ct(),$s$);
select pg_temp._thay('public.xoa_muc(text,uuid)'::regprocedure,
  $s$elsif p_loai='lich_cong_tac' then delete from lich_cong_tac where id=p_id;$s$,
  $s$elsif p_loai='lich_cong_tac' then
    if not duoc_them_lich_ct() then raise exception 'Không có quyền xóa lịch công tác'; end if;
    delete from lich_cong_tac where id=p_id;$s$);
drop policy lct_xoa on public.lich_cong_tac;
create policy lct_xoa on public.lich_cong_tac for delete to authenticated using ((select duoc_them_lich_ct()));

-- ===== Phần 3: phát thông báo =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma) values
  ('phat_tb_toan_vien', 'Phát thông báo toàn viện', 'Phát thông báo cho toàn viện hoặc các khoa/phòng được chọn', false, 23, 'qlhc'),
  ('phat_tb_dd_truong', 'Phát thông báo điều dưỡng trưởng', 'Phát thông báo cho điều dưỡng trưởng các khoa', false, 24, 'qlhc');
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
  select n.id, 'phat_tb_toan_vien', true, '2.23.0: anh Linh duyệt 29/12' from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null
     and (n.ho_ten in ('Lưu Văn Huy', 'Đinh Thị Thu Hiền', 'Trần Minh Nhật', 'Hà Huy Thành')
          or (n.ho_ten = 'Lê Thanh Thảo' and co_quyen_cua(n.id, 'quan_tri')));
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
  select n.id, 'phat_tb_dd_truong', true, '2.23.0: anh Linh duyệt 29/12' from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.ho_ten = 'Nguyễn Thị Kim Chi';

-- Tin chỉ gửi điều dưỡng trưởng khoa: ghi trên tin để lúc duyệt vẫn gửi đúng người.
alter table public.thong_bao add column chi_dd_truong boolean not null default false;
comment on column public.thong_bao.chi_dd_truong is 'true: chỉ gửi điều dưỡng trưởng các khoa trong phạm vi (quyền phat_tb_dd_truong)';

-- Một chỗ duy nhất quyết định ai nhận tin phát: thêm trường hợp chỉ điều dưỡng trưởng khoa.
drop function public.nguoi_nhan_thong_bao(boolean, uuid[], boolean, uuid);
create function public.nguoi_nhan_thong_bao(p_toan_vien boolean, p_khoa uuid[], p_toan_bo boolean, p_tru uuid, p_chi_dd boolean default false)
returns setof uuid language sql stable security definer set search_path to 'public' as $f$
  select n.id from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.id is distinct from p_tru
     and not exists (select 1 from khoa_phong k where k.id = n.khoa_phong_id and k.thue_ngoai)
     and (coalesce(p_toan_vien, false) or n.khoa_phong_id = any(coalesce(p_khoa, '{}')))
     and case when coalesce(p_chi_dd, false) then n.chuc_danh_ma = 'dieu_duong_truong_khoa'
              else coalesce(p_toan_bo, false) or la_nhan_tb_khoa(n.id) end
$f$;
revoke all on function public.nguoi_nhan_thong_bao(boolean, uuid[], boolean, uuid, boolean) from public, anon, authenticated;
select pg_temp._thay('public.kiem_thu()'::regprocedure,
  $s$'public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)'$s$, $s$'public.nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid,boolean)'$s$);

-- Phạm vi phát: bỏ cờ của khoa, thêm quyền riêng.
select pg_temp._thay('public.pham_vi_phat()'::regprocedure,
  $s$when exists (select 1 from khoa_phong k where k.id = h.khoa_phong_id and k.duoc_phat_thong_bao) then 'toan_vien'$s$,
  $s$when co_quyen('phat_tb_toan_vien') then 'toan_vien'
      when co_quyen('phat_tb_dd_truong') then 'dd_truong'$s$);
create or replace function public.duoc_phat() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select pham_vi_phat() in ('toan_vien', 'dd_truong') $f$;

select pg_temp._thay('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)'::regprocedure,
  $s$  if not toan and coalesce(array_length(kh,1),0)=0 then raise exception 'Chưa chọn nơi nhận'; end if;$s$,
  $s$  -- 2.23.0: quyền phát cho điều dưỡng trưởng: chỉ gửi điều dưỡng trưởng khoa, không có "toàn bộ nhân viên".
  if pv = 'dd_truong' then v_toan_bo := false; end if;
  if not toan and coalesce(array_length(kh,1),0)=0 then raise exception 'Chưa chọn nơi nhận'; end if;$s$);
select pg_temp._thay('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)'::regprocedure,
  $s$toan_vien=toan, toan_bo_nhan_vien=v_toan_bo, tao_luc=now(),$s$,
  $s$toan_vien=toan, toan_bo_nhan_vien=v_toan_bo, chi_dd_truong=(pv = 'dd_truong'), tao_luc=now(),$s$);
select pg_temp._thay('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)'::regprocedure,
  $s$insert into thong_bao(tieu_de,noi_dung,nguoi_phat,khan,gio_nhac_lai,toan_vien,toan_bo_nhan_vien,trang_thai)$s$,
  $s$insert into thong_bao(tieu_de,noi_dung,nguoi_phat,khan,gio_nhac_lai,toan_vien,toan_bo_nhan_vien,chi_dd_truong,trang_thai)$s$);
select pg_temp._thay('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)'::regprocedure,
  $s$toan, v_toan_bo, case when tu_phat then 'da_phat' else 'cho_duyet' end)$s$,
  $s$toan, v_toan_bo, pv = 'dd_truong', case when tu_phat then 'da_phat' else 'cho_duyet' end)$s$);
select pg_temp._thay('public.phat_thong_bao(text,text,boolean,integer,boolean,uuid[],uuid,boolean)'::regprocedure,
  $s$from nguoi_nhan_thong_bao(toan, kh, v_toan_bo, me) x(id)$s$,
  $s$from nguoi_nhan_thong_bao(toan, kh, v_toan_bo, me, pv = 'dd_truong') x(id)$s$);
select pg_temp._thay('public.duyet_thong_bao(uuid,boolean,text)'::regprocedure,
  $s$nguoi_nhan_thong_bao(t.toan_vien, kh, t.toan_bo_nhan_vien, t.nguoi_phat)$s$,
  $s$nguoi_nhan_thong_bao(t.toan_vien, kh, t.toan_bo_nhan_vien, t.nguoi_phat, t.chi_dd_truong)$s$);

-- ===== Phần 4: tự kiểm =====
do $k$
declare v_la text; v_n int; v_linh record; v_nv record; v_lid uuid; v_ok boolean;
begin
  if (select count(*) from nguoi_dung n where n.hoat_dong and co_quyen_cua(n.id, 'them_lich_ct')) <> 2 then
    raise exception '2.23.0 lỗi: quyền lịch công tác không đúng 2 người'; end if;
  if position('duoc_phat' in pg_get_functiondef('public.luu_lich_cong_tac(uuid,date,time,time,text,text,uuid[],uuid[],boolean,boolean,boolean)'::regprocedure)) > 0
    or position('duoc_phat' in pg_get_functiondef('public.lich_ct_mo(date,date)'::regprocedure)) > 0 then
    raise exception '2.23.0 lỗi: lịch công tác còn đi theo quyền phát thông báo'; end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
              and position('nguoi_nhan_thong_bao(boolean,uuid[],boolean,uuid)' in p.prosrc) > 0) then
    raise exception '2.23.0 lỗi: còn hàm ghi chữ ký nguoi_nhan_thong_bao 4 tham số'; end if;
  -- Rà lại toàn bộ chỗ chạy quyền người đăng nhập mà đụng hàm bị khóa (như tools/ra_quyen.sql).
  select string_agg(x.loai || ': ' || x.duong, '; ') into v_la from (
with recursive bi_khoa as (
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.prokind='f' and not has_function_privilege('authenticated', p.oid, 'execute')),
ham as (
  select p.oid, p.proname, p.prosecdef, has_function_privilege('authenticated', p.oid, 'execute') as goi_duoc,
         replace(pg_get_functiondef(p.oid), E'\r','') as d
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind in ('f','p')),
-- hàm quyền người gọi đụng (trực tiếp hoặc qua hàm quyền người gọi khác) tới hàm bị khóa
cham(oid, duong) as (
  select h.oid, h.proname || ' → ' || k.proname from ham h join bi_khoa k on k.oid<>h.oid
   where not h.prosecdef and h.d ~ ('\m' || k.proname || '\s*\(')
  union
  select h.oid, h.proname || ' → ' || c.duong from ham h join ham g on g.oid<>h.oid and not g.prosecdef
    join cham c on c.oid=g.oid
   where not h.prosecdef and h.d ~ ('\m' || g.proname || '\s*\(') and length(c.duong) < 300)
select 'ham' as loai, c.duong from cham c join ham h on h.oid=c.oid where h.goi_duoc
union all
select 'chot', t.tgrelid::regclass || ': ' || c.duong from pg_trigger t join cham c on c.oid=t.tgfoid where not t.tgisinternal
union all
select 'quy_tac', pol.tablename || '.' || pol.policyname || ' → ' || k.proname from pg_policies pol join bi_khoa k
  on coalesce(pol.qual,'') || ' ' || coalesce(pol.with_check,'') ~ ('\m' || k.proname || '\s*\(') where pol.schemaname='public'
union all
select 'quy_tac', pol.tablename || '.' || pol.policyname || ' → ' || c.duong from pg_policies pol join ham h
  on not h.prosecdef and coalesce(pol.qual,'') || ' ' || coalesce(pol.with_check,'') ~ ('\m' || h.proname || '\s*\(')
  join cham c on c.oid=h.oid where pol.schemaname='public'
union all
select 'mac_dinh', a.adrelid::regclass || '.' || att.attname || ' → ' || k.proname from pg_attrdef a
  join pg_attribute att on att.attrelid=a.adrelid and att.attnum=a.adnum join bi_khoa k on pg_get_expr(a.adbin,a.adrelid) ~ ('\m' || k.proname || '\s*\(')
  join pg_class cl on cl.oid=a.adrelid join pg_namespace n on n.oid=cl.relnamespace where n.nspname='public'
union all
select 'rang_buoc', co.conrelid::regclass || '.' || co.conname || ' → ' || k.proname from pg_constraint co join bi_khoa k
  on co.contype='c' and pg_get_constraintdef(co.oid) ~ ('\m' || k.proname || '\s*\(') join pg_namespace n on n.oid=co.connamespace where n.nspname='public'
union all
select 'view', cl.relname || ' → ' || k.proname from pg_class cl join pg_namespace n on n.oid=cl.relnamespace and n.nspname='public'
  join bi_khoa k on cl.relkind='v' and coalesce(cl.reloptions,'{}') @> '{security_invoker=true}' and pg_get_viewdef(cl.oid) ~ ('\m' || k.proname || '\s*\(')
  ) x;
  if v_la is not null then raise exception '2.23.0 lỗi: còn chỗ đụng hàm bị khóa: %', v_la; end if;
  -- Thử thật bằng vai người đăng nhập: anh Linh thêm, sửa, xóa được; nhân viên phòng được phát thông báo thì bị chặn.
  select id, auth_id into v_linh from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Bùi Lê Duy Linh';
  select n.id, n.auth_id into v_nv from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
   where n.hoat_dong and n.auth_id is not null and not co_quyen_cua(n.id, 'them_lich_ct') and not co_quyen_cua(n.id, 'quan_tri')
   order by k.duoc_phat_thong_bao desc, n.ho_ten limit 1;
  begin
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_linh.auth_id, 'role', 'authenticated')::text, true);
    set local role authenticated;
    if not (lich_ct_mo(current_date, current_date + 7) ->> 'quyen')::boolean then raise exception '2.23.0 lỗi: anh Linh không có quyền lịch'; end if;
    v_lid := luu_lich_cong_tac(null, current_date + 30, '08:00', '09:00', 'KT 2.23.0', null, '{}', '{}', false, false, false);
    perform luu_lich_cong_tac(v_lid, current_date + 30, '08:00', '10:00', 'KT 2.23.0 sửa', null, '{}', '{}', false, false, false);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nv.auth_id, 'role', 'authenticated')::text, true);
    if (lich_ct_mo(current_date, current_date + 7) ->> 'quyen')::boolean then raise exception '2.23.0 lỗi: nhân viên thấy nút thêm lịch'; end if;
    v_ok := false;
    begin perform luu_lich_cong_tac(null, current_date + 30, '08:00', '09:00', 'KT 2.23.0 nv', null, '{}', '{}', false, false, false);
    exception when others then v_ok := sqlerrm = 'Không có quyền ghi lịch công tác'; end;
    if not v_ok then raise exception '2.23.0 lỗi: nhân viên vẫn thêm được lịch'; end if;
    v_ok := false;
    begin perform luu_lich_cong_tac(v_lid, current_date + 30, '08:00', '09:00', 'KT 2.23.0 nv sửa', null, '{}', '{}', false, false, false);
    exception when others then v_ok := sqlerrm = 'Không có quyền ghi lịch công tác'; end;
    if not v_ok then raise exception '2.23.0 lỗi: nhân viên vẫn sửa được lịch'; end if;
    delete from lich_cong_tac where id = v_lid;
    get diagnostics v_n = row_count;
    if v_n <> 0 then raise exception '2.23.0 lỗi: nhân viên xóa thẳng được lịch'; end if;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_linh.auth_id, 'role', 'authenticated')::text, true);
    delete from lich_cong_tac where id = v_lid;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception '2.23.0 lỗi: anh Linh không xóa được lịch'; end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then null;
  end;
  perform set_config('request.jwt.claims', '', true);

  -- Phát thông báo: đúng người được phát toàn viện, 13 người anh gỡ không còn phát được.
  select string_agg(n.ho_ten, ', ' order by n.ho_ten) into v_la from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null
     and (co_quyen_cua(n.id, 'quan_tri') or co_quyen_cua(n.id, 'toan_vien') or co_quyen_cua(n.id, 'phat_tb_toan_vien'));
  raise notice '2.23.0: phát thông báo toàn viện: %', v_la;
  select string_agg(n.ho_ten, ', ') into v_la from nguoi_dung n
   where n.hoat_dong and n.ho_ten in ('Lê Thị Minh Hà','Nguyễn Quốc Đại Bàng','Trần Thị Quỳnh Anh','Nguyễn Thị Kim Ngọc','Tô Ngọc Ẩn',
          'Nguyễn Văn Lộc','Nguyễn Văn Trung','Trần Nhật Nam','Võ Thành Thực','Bùi Thị Huyền','Hồ Kim Ngân','Mai Thu Hằng','Phan Quốc Dũng')
     and (co_quyen_cua(n.id, 'quan_tri') or co_quyen_cua(n.id, 'toan_vien') or co_quyen_cua(n.id, 'phat_tb_toan_vien')
          or co_quyen_cua(n.id, 'phat_tb_dd_truong'));
  if v_la is not null then raise exception '2.23.0 lỗi: người đã gỡ vẫn phát được: %', v_la; end if;
  select string_agg(v.t, ', ') into v_la from (values ('Bùi Minh Quốc'), ('Trần Bích Nữ'), ('Bùi Lê Duy Linh'), ('Lê Thanh Thảo'), ('Lưu Văn Huy'),
         ('Hà Huy Thành'), ('Trần Minh Nhật'), ('Đinh Thị Thu Hiền')) v(t)
   where not exists (select 1 from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.ho_ten = v.t
                       and (co_quyen_cua(n.id, 'quan_tri') or co_quyen_cua(n.id, 'toan_vien') or co_quyen_cua(n.id, 'phat_tb_toan_vien')));
  if v_la is not null then raise exception '2.23.0 lỗi: người trong danh sách chưa phát được: %', v_la; end if;
  if exists (select 1 from nguoi_nhan_thong_bao(true, '{}', false, null, true) x(id) join nguoi_dung n on n.id = x.id
              where n.chuc_danh_ma <> 'dieu_duong_truong_khoa') then raise exception '2.23.0 lỗi: tin điều dưỡng trưởng gửi sai người'; end if;
  -- Thử thật: Kim Chi phát cho điều dưỡng trưởng; một người đã gỡ quyền phát bị chặn.
  select id, auth_id into v_nv from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Nguyễn Thị Kim Chi';
  begin
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nv.auth_id, 'role', 'authenticated')::text, true);
    set local role authenticated;
    if pham_vi_phat() <> 'dd_truong' then raise exception '2.23.0 lỗi: Kim Chi không có phạm vi điều dưỡng trưởng'; end if;
    v_lid := phat_thong_bao('KT 2.23.0', 'Thử', false, 24, true, '{}', null, true);
    reset role;
    if not (select chi_dd_truong and not toan_bo_nhan_vien from thong_bao where id = v_lid) then raise exception '2.23.0 lỗi: tin của Kim Chi không đánh dấu điều dưỡng trưởng'; end if;
    if exists (select 1 from thong_bao_nguoi_nhan r join nguoi_dung n on n.id = r.nguoi_id where r.thong_bao_id = v_lid and n.chuc_danh_ma <> 'dieu_duong_truong_khoa') then
      raise exception '2.23.0 lỗi: tin của Kim Chi tới người không phải điều dưỡng trưởng'; end if;
    select n.id, n.auth_id into v_nv from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.ho_ten in ('Nguyễn Thị Kim Ngọc','Bùi Thị Huyền','Nguyễn Văn Trung')
      and not co_quyen_cua(n.id, 'quan_ly_khoa') limit 1;
    if v_nv.id is not null then
      perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nv.auth_id, 'role', 'authenticated')::text, true);
      set local role authenticated;
      v_ok := false;
      begin perform phat_thong_bao('KT 2.23.0', 'Thử', false, 24, true, '{}');
      exception when others then v_ok := sqlerrm = 'Không có quyền phát thông báo'; end;
      if not v_ok then raise exception '2.23.0 lỗi: người đã gỡ vẫn phát được thông báo'; end if;
      reset role;
    end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then null;
  end;
  perform set_config('request.jwt.claims', '', true);
  raise notice '2.23.0 Phần 4: đạt';
end $k$;

-- ===== HOÀN TÁC (chạy tay: psql -1 -v ON_ERROR_STOP=1) =====
-- drop function public.nguoi_nhan_thong_bao(boolean, uuid[], boolean, uuid, boolean);
-- do $h$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2230 where ham <> 'lct_xoa' loop execute r.dinh_nghia; end loop;
--   drop policy lct_xoa on public.lich_cong_tac; execute (select dinh_nghia from public.sao_luu_ham_2230 where ham = 'lct_xoa');
-- end $h$;
-- drop function public.duoc_them_lich_ct(); delete from public.nguoi_dung_quyen where quyen_ma = 'them_lich_ct';
-- revoke all on function public.nguoi_nhan_thong_bao(boolean, uuid[], boolean, uuid) from public, anon, authenticated;
-- alter table public.thong_bao drop column chi_dd_truong;
-- delete from public.nguoi_dung_quyen where quyen_ma in ('phat_tb_toan_vien', 'phat_tb_dd_truong');
-- delete from public.dm_quyen where ma in ('them_lich_ct', 'phat_tb_toan_vien', 'phat_tb_dd_truong'); drop table public.sao_luu_ham_2230;

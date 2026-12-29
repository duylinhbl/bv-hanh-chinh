-- 2.23.1: chấm công, vật tư, chuyên cần, nghỉ phép (anh Linh 29/12, "Đúng" 15:53).
-- 1. Quyền chấm công: Lưu Văn Huy (PHÒNG KHTH), Nguyễn Kim Ngọc Diệp (KHOA CĐHA, đang lập vật tư theo chức danh tổ trưởng),
--    Trần Thị Quỳnh Anh chấm công và lập đơn vật tư KHOA DƯỢC ngay từ bây giờ (về Dược từ 04/01, thay Bách lập vật tư tháng).
--    CĐHA và Dược trước nay không ai có quyền chấm công nên chưa có bảng công tháng 12.
-- 2. Lập đơn vật tư cho khoa ghi trên quyền: quyền lap_don_vat_tu có ghi khoa thì lập đơn khoa đó (khoa_vat_tu()), không ghi thì
--    khoa của người đó như cũ. Mọi người khác không đổi (trước bản này không ai có quyền vật tư ghi khoa).
-- 3. Đinh Thị Thu Hiền (TCKT) xem được điểm ABC các khoa để đối chiếu (quyền xem_abc_toan_vien), không chấm, không sửa.
-- 4. Nghỉ phép chỉ ghi thứ 2 đến thứ 6, không ghi thứ 7, chủ nhật, ngày lễ: bảng công tự tính bỏ các ngày đó; nhập tay ký hiệu
--    phép (P) vào các ngày đó bị chặn (ky_hieu_loi, app báo cùng câu). Xóa các ô P nhập tay vào thứ 7, chủ nhật, lễ của tháng 12
--    (16 ô ở Khoa Khám bệnh, không có đơn nghỉ), rồi tính lại bảng theo lịch trực.
-- 5. Số công trực T, I chủ nhật = 2 như thứ 7 (danh mục ghi 1).
-- Chuyên cần 30 cho người có ca trực trong tháng: chỉ ở app (src/cham_cong/nghiep_vu.js), máy chủ không đổi.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.23.1_cham_cong_vat_tu_phep.sql (sau 2.23.0). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.sao_luu_ham_2230') is null then raise exception 'Chưa chạy 2.23.0. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2231') is not null then raise exception 'Đã có sao_luu_ham_2231: tệp này đã chạy rồi'; end if;
  if exists (select 1 from dm_quyen where ma = 'xem_abc_toan_vien') then raise exception 'Đã có quyền xem_abc_toan_vien. Dừng lại'; end if;
  if to_regprocedure('public.khoa_vat_tu()') is not null then raise exception 'Đã có khoa_vat_tu(). Dừng lại'; end if;
  if position($s$join v_ngay g on g.ngay between d.tu_ngay and d.den_ngay$s$ in pg_get_functiondef('public.tinh_bang_cong(uuid)'::regprocedure)) = 0
    then raise exception 'tinh_bang_cong khác bản đã rà ngày 29/12. Dừng lại'; end if;
  if position($s$if not found or not k.hoat_dong then return format('Ký hiệu %s không có trong danh mục', p_kh); end if;$s$
       in pg_get_functiondef('public.ky_hieu_loi(uuid,uuid,date,text)'::regprocedure)) = 0 then raise exception 'ky_hieu_loi khác bản đã rà. Dừng lại'; end if;
  if position($s$'xem_abc', p_khoa is not null and (co_quyen('xac_nhan_cong', p_khoa) or co_quyen('cham_abc', p_khoa) or co_quyen('cham_cong', p_khoa)),$s$
       in pg_get_functiondef('public.quyen_bang_cong(uuid)'::regprocedure)) = 0 then raise exception 'quyen_bang_cong khác bản đã rà. Dừng lại'; end if;
  if position($s$with toi as (select khoa_phong_id from nd_hien_tai()),$s$ in pg_get_functiondef('public.vat_tu_mo()'::regprocedure)) = 0
    or position($s$'ky', (select to_jsonb(k) from k),$s$ in pg_get_functiondef('public.vat_tu_mo()'::regprocedure)) = 0
    then raise exception 'vat_tu_mo khác bản đã rà. Dừng lại'; end if;
  if (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Lưu Văn Huy') <> 1
    or (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Nguyễn Kim Ngọc Diệp') <> 1
    or (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Trần Thị Quỳnh Anh') <> 1
    or (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Đinh Thị Thu Hiền') <> 1
    or (select count(*) from khoa_phong where ten = 'KHOA DƯỢC') <> 1
    then raise exception 'Không xác định đúng 1 tài khoản cho Huy, Diệp, Quỳnh Anh, Thu Hiền hoặc 1 KHOA DƯỢC. Dừng lại'; end if;
  -- Trước bản này không ai có quyền lập vật tư ghi khoa: khoa_vat_tu() đổi đúng cho Quỳnh Anh, người khác như cũ.
  if exists (select 1 from nguoi_dung_quyen where quyen_ma = 'lap_don_vat_tu' and duoc_cap and khoa_phong_id is not null and ket_thuc_luc is null)
    then raise exception 'Đã có người được lập vật tư ghi khoa. Dừng lại để rà'; end if;
  -- Quy tắc chặn (restrictive) có khoa_toi() ở bảng đơn vật tư thì không nhân đôi được: dừng để rà.
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('vpp_dang_ky', 'vpp_dang_ky_ct') and permissive <> 'PERMISSIVE'
              and coalesce(qual, '') || coalesce(with_check, '') ~ 'khoa_toi\(\)') then raise exception 'Có quy tắc chặn dùng khoa_toi() ở đơn vật tư. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2231 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2231 enable row level security;
revoke all on public.sao_luu_ham_2231 from public, anon, authenticated;
insert into public.sao_luu_ham_2231(ham, dinh_nghia) values
  ('tinh_bang_cong', pg_get_functiondef('public.tinh_bang_cong(uuid)'::regprocedure)),
  ('ky_hieu_loi', pg_get_functiondef('public.ky_hieu_loi(uuid,uuid,date,text)'::regprocedure)),
  ('quyen_bang_cong', pg_get_functiondef('public.quyen_bang_cong(uuid)'::regprocedure)),
  ('vat_tu_mo', pg_get_functiondef('public.vat_tu_mo()'::regprocedure));
-- Hàm vật tư đang lấy khoa người đăng nhập (khoa_toi()): sao lưu để đổi sang khoa lập vật tư.
insert into public.sao_luu_ham_2231(ham, dinh_nghia)
  select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind = 'f' and p.proname not like 'kiem_thu%' and p.prosrc ~ 'vpp_' and p.prosrc ~ 'khoa_toi\(\)';
-- Ô P nhập tay vào thứ 7, chủ nhật, lễ của bảng tháng 12 đang chấm (xóa ở Phần 4).
create table public.sao_luu_o_2231 as
  select o.* from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id join dm_ky_hieu_cong k on k.ma = o.ky_hieu_ma
   where b.thang = date '2026-12-01' and b.trang_thai = 'dang_cham' and o.nguon = 'tay' and k.la_phep_nam
     and (extract(isodow from o.ngay) > 5 or exists (select 1 from dm_ngay_le l where l.ngay = o.ngay));
alter table public.sao_luu_o_2231 enable row level security;
revoke all on public.sao_luu_o_2231 from public, anon, authenticated;

create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $t$;

-- ===== Phần 2: quyền chấm công, vật tư theo khoa, xem ABC =====
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, ghi_chu)
  select n.id, v.q, true, case when v.k = '' then n.khoa_phong_id else (select id from khoa_phong where ten = v.k) end, '2.23.1: anh Linh chốt 29/12'
    from (values ('Lưu Văn Huy', 'cham_cong', ''), ('Nguyễn Kim Ngọc Diệp', 'cham_cong', ''),
                 ('Trần Thị Quỳnh Anh', 'cham_cong', 'KHOA DƯỢC'), ('Trần Thị Quỳnh Anh', 'lap_don_vat_tu', 'KHOA DƯỢC')) v(t, q, k)
    join nguoi_dung n on n.ho_ten = v.t and n.hoat_dong and n.auth_id is not null;

insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma)
  values ('xem_abc_toan_vien', 'Xem ABC toàn viện', 'Xem điểm ABC các khoa, phòng để đối chiếu; không chấm, không sửa', false, 25, 'qlhc');
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
  select id, 'xem_abc_toan_vien', true, '2.23.1: anh Linh chốt 29/12' from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Đinh Thị Thu Hiền';
select pg_temp._thay('public.quyen_bang_cong(uuid)'::regprocedure,
  $s$'xem_abc', p_khoa is not null and (co_quyen('xac_nhan_cong', p_khoa) or co_quyen('cham_abc', p_khoa) or co_quyen('cham_cong', p_khoa)),$s$,
  $s$'xem_abc', p_khoa is not null and (co_quyen('xac_nhan_cong', p_khoa) or co_quyen('cham_abc', p_khoa) or co_quyen('cham_cong', p_khoa) or co_quyen('xem_abc_toan_vien')),$s$);

-- Khoa lập đơn vật tư của người đăng nhập: khoa ghi trên quyền lap_don_vat_tu (nếu có), không thì khoa của người đó.
create function public.khoa_vat_tu() returns uuid language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select r.khoa_phong_id from nguoi_dung_quyen r join nd_hien_tai() h on h.id = r.nguoi_dung_id
                    where r.quyen_ma = 'lap_don_vat_tu' and r.duoc_cap and r.khoa_phong_id is not null and r.ket_thuc_luc is null
                    order by r.cap_luc desc limit 1), khoa_toi()) $f$;
revoke all on function public.khoa_vat_tu() from public, anon;
grant execute on function public.khoa_vat_tu() to authenticated;

select pg_temp._thay('public.vat_tu_mo()'::regprocedure,
  $s$with toi as (select khoa_phong_id from nd_hien_tai()),$s$, $s$with toi as (select khoa_vat_tu() khoa_phong_id),$s$);
select pg_temp._thay('public.vat_tu_mo()'::regprocedure,
  $s$'ky', (select to_jsonb(k) from k),$s$, $s$'khoa_id', (select khoa_phong_id from toi), 'ky', (select to_jsonb(k) from k),$s$);
-- Hàm vật tư khác: khoa người đăng nhập → khoa lập vật tư (người không có quyền ghi khoa: như cũ).
do $v$
declare r record;
begin
  for r in select ham, dinh_nghia from sao_luu_ham_2231 where ham ~ '\(' and ham not like 'quy_tac %' loop
    if r.ham in ('tinh_bang_cong', 'ky_hieu_loi', 'quyen_bang_cong', 'vat_tu_mo') then continue; end if;
    execute replace(replace(r.dinh_nghia, E'\r', ''), 'khoa_toi()', 'khoa_vat_tu()');
    raise notice '2.23.1: % lập theo khoa vật tư', r.ham;
  end loop;
end $v$;
-- Quy tắc đơn vật tư có khoa_toi(): đổi sang khoa lập vật tư (người không có quyền ghi khoa: như cũ; Quỳnh Anh: chỉ khoa Dược).
do $p$
declare r record;
begin
  for r in select * from pg_policies where schemaname = 'public' and tablename in ('vpp_dang_ky', 'vpp_dang_ky_ct')
             and coalesce(qual, '') || coalesce(with_check, '') ~ 'khoa_toi\(\)' loop
    insert into sao_luu_ham_2231(ham, dinh_nghia) values ('quy_tac ' || r.tablename || '.' || r.policyname,
      format('alter policy %I on public.%I', r.policyname, r.tablename)
        || case when r.qual is null then '' else ' using (' || r.qual || ')' end
        || case when r.with_check is null then '' else ' with check (' || r.with_check || ')' end);
    execute format('alter policy %I on public.%I', r.policyname, r.tablename)
      || case when r.qual is null then '' else ' using (' || replace(r.qual, 'khoa_toi()', 'khoa_vat_tu()') || ')' end
      || case when r.with_check is null then '' else ' with check (' || replace(r.with_check, 'khoa_toi()', 'khoa_vat_tu()') || ')' end;
  end loop;
end $p$;

-- ===== Phần 3: nghỉ phép chỉ thứ 2 đến thứ 6 =====
select pg_temp._thay('public.tinh_bang_cong(uuid)'::regprocedure,
  $s$join v_ngay g on g.ngay between d.tu_ngay and d.den_ngay$s$, $s$join v_ngay g on g.ngay between d.tu_ngay and d.den_ngay and g.lam$s$);
select pg_temp._thay('public.ky_hieu_loi(uuid,uuid,date,text)'::regprocedure,
  $s$if not found or not k.hoat_dong then return format('Ký hiệu %s không có trong danh mục', p_kh); end if;$s$,
  $s$if not found or not k.hoat_dong then return format('Ký hiệu %s không có trong danh mục', p_kh); end if;
  -- 2.23.1: nghỉ phép chỉ chấm thứ 2 đến thứ 6.
  if k.la_phep_nam and (extract(isodow from p_ngay) > 5 or exists (select 1 from dm_ngay_le l where l.ngay = p_ngay)) then
    return format('Ngày %s là %s, không chấm được %s', to_char(p_ngay, 'DD/MM'),
      case when exists (select 1 from dm_ngay_le l where l.ngay = p_ngay) then 'ngày lễ' when extract(isodow from p_ngay) = 6 then 'thứ 7' else 'chủ nhật' end, p_kh);
  end if;$s$);

-- Số công trực chủ nhật bằng thứ 7 (anh Linh 29/12: "7 và cn x2 lễ x3"); trước đây T, I chủ nhật ghi 1.
create table public.sao_luu_dm_2231 as select * from dm_ky_hieu_cong where ma in ('T', 'I');
alter table public.sao_luu_dm_2231 enable row level security;
revoke all on public.sao_luu_dm_2231 from public, anon, authenticated;
update public.dm_ky_hieu_cong set cong_cn = 2 where ma in ('T', 'I') and cong_cn = 1 and cong_t7 = 2 and cong_le = 3;
do $d$ begin
  if (select count(*) from dm_ky_hieu_cong where ma in ('T', 'I') and cong_t7 = 2 and cong_cn = 2 and cong_le = 3) <> 2 then
    raise exception 'Số công T, I khác bản đã rà (thứ 7 = 2, chủ nhật = 1, lễ = 3). Dừng lại'; end if;
end $d$;

-- ===== Phần 4: xóa ô P nhập tay vào thứ 7, chủ nhật, lễ tháng 12, tính lại bảng =====
do $x$
declare v_n int; v_b uuid;
begin
  select count(*) into v_n from sao_luu_o_2231;
  if v_n > 16 then raise exception 'Có % ô P vào thứ 7, chủ nhật, lễ (đã rà 16). Dừng lại để rà', v_n; end if;
  delete from bang_cong_o o using sao_luu_o_2231 s where o.bang_cong_id = s.bang_cong_id and o.nguoi_id = s.nguoi_id and o.ngay = s.ngay and o.nguon = 'tay';
  get diagnostics v_n = row_count;
  raise notice '2.23.1: xóa % ô P nhập tay vào thứ 7, chủ nhật, lễ', v_n;
  for v_b in select distinct bang_cong_id from sao_luu_o_2231 loop perform tinh_bang_cong(v_b); end loop;
end $x$;

-- ===== Phần 5: tự kiểm =====
do $t$
declare v_la text; v_n int; v_qa record; v_huy record; v_nv record; v_hien record; v_duoc uuid; v_khth uuid; v_ky uuid; v_ok boolean; v_cn date;
begin
  select id into v_duoc from khoa_phong where ten = 'KHOA DƯỢC';
  select n.id, n.auth_id, n.khoa_phong_id into v_qa from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.ho_ten = 'Trần Thị Quỳnh Anh';
  select n.id, n.auth_id, n.khoa_phong_id into v_huy from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.ho_ten = 'Lưu Văn Huy';
  select n.id, n.auth_id into v_hien from nguoi_dung n where n.hoat_dong and n.auth_id is not null and n.ho_ten = 'Đinh Thị Thu Hiền';
  v_khth := v_huy.khoa_phong_id;
  if not co_quyen_cua(v_huy.id, 'cham_cong', v_khth)
    or not co_quyen_cua((select id from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Nguyễn Kim Ngọc Diệp'), 'cham_cong',
                        (select khoa_phong_id from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Nguyễn Kim Ngọc Diệp'))
    or not co_quyen_cua(v_qa.id, 'cham_cong', v_duoc) or co_quyen_cua(v_qa.id, 'cham_cong', v_qa.khoa_phong_id)
    or not co_quyen_cua(v_qa.id, 'lap_don_vat_tu', v_duoc) then raise exception '2.23.1 lỗi: quyền chấm công, vật tư không đúng'; end if;
  if (select count(*) from nguoi_dung n where n.hoat_dong and co_quyen_cua(n.id, 'xem_abc_toan_vien')) <> 1 then
    raise exception '2.23.1 lỗi: quyền xem ABC toàn viện không đúng 1 người'; end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f'
              and p.proname not like 'kiem_thu%' and p.prosrc ~ 'vpp_' and p.prosrc ~ 'khoa_toi\(\)') then
    raise exception '2.23.1 lỗi: còn hàm vật tư lấy khoa người đăng nhập'; end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('vpp_dang_ky', 'vpp_dang_ky_ct')
              and coalesce(qual, '') || coalesce(with_check, '') ~ 'khoa_toi\(\)') then raise exception '2.23.1 lỗi: quy tắc vật tư còn theo khoa người đăng nhập'; end if;
  if position('and g.lam' in pg_get_functiondef('public.tinh_bang_cong(uuid)'::regprocedure)) = 0 then raise exception '2.23.1 lỗi: phép vẫn tính thứ 7, chủ nhật'; end if;
  v_cn := date '2026-12-06';
  if ky_hieu_loi(v_huy.id, v_khth, v_cn, 'P') is distinct from 'Ngày 06/12 là chủ nhật, không chấm được P'
    or ky_hieu_loi(v_huy.id, v_khth, v_cn - 1, 'P') is distinct from 'Ngày 05/12 là thứ 7, không chấm được P' then
    raise exception '2.23.1 lỗi: chưa chặn P vào thứ 7, chủ nhật (%)', ky_hieu_loi(v_huy.id, v_khth, v_cn, 'P'); end if;
  if coalesce(ky_hieu_loi(v_huy.id, v_khth, v_cn + 1, 'P'), '') like '%không chấm được P' and ky_hieu_loi(v_huy.id, v_khth, v_cn + 1, 'P') like 'Ngày 07/12 là%' then
    raise exception '2.23.1 lỗi: chặn nhầm P ngày thứ 2'; end if;
  if exists (select 1 from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id join dm_ky_hieu_cong k on k.ma = o.ky_hieu_ma
              where b.thang = date '2026-12-01' and b.trang_thai = 'dang_cham' and k.la_phep_nam
                and (extract(isodow from o.ngay) > 5 or exists (select 1 from dm_ngay_le l where l.ngay = o.ngay))) then
    raise exception '2.23.1 lỗi: còn ô P vào thứ 7, chủ nhật, lễ ở bảng tháng 12'; end if;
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
  if v_la is not null then raise exception '2.23.1 lỗi: còn chỗ đụng hàm bị khóa: %', v_la; end if;
  select n.id, n.auth_id, n.khoa_phong_id into v_nv from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id is not null
     and not co_quyen_cua(n.id, 'quan_tri') and not co_quyen_cua(n.id, 'cham_cong_toan_vien') and not co_quyen_cua(n.id, 'xem_abc_toan_vien')
     and not co_quyen_cua(n.id, 'cham_cong') and not co_quyen_cua(n.id, 'cham_abc') and not co_quyen_cua(n.id, 'xac_nhan_cong')
   order by n.ho_ten limit 1;
  select id into v_ky from vpp_ky where trang_thai = 'mo' order by thang desc limit 1;
  begin
    -- Quỳnh Anh: lập vật tư khoa Dược, không lập được khoa mình.
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_qa.auth_id, 'role', 'authenticated')::text, true);
    set local role authenticated;
    if khoa_vat_tu() is distinct from v_duoc or (vat_tu_mo() ->> 'khoa_id')::uuid is distinct from v_duoc then
      raise exception '2.23.1 lỗi: Quỳnh Anh chưa lập vật tư theo khoa Dược'; end if;
    if v_ky is not null then
      if not exists (select 1 from vpp_dang_ky where ky_id = v_ky and khoa_phong_id = v_duoc) then
        insert into vpp_dang_ky(ky_id, khoa_phong_id) values (v_ky, v_duoc); end if;
      v_ok := false;
      begin insert into vpp_dang_ky(ky_id, khoa_phong_id) values (v_ky, v_qa.khoa_phong_id);
      exception when insufficient_privilege then v_ok := true; when unique_violation then v_ok := true; end;
      if not v_ok then raise exception '2.23.1 lỗi: Quỳnh Anh lập được đơn vật tư khoa KHTH'; end if;
    end if;
    -- Huy: khoa vật tư vẫn là khoa mình.
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_huy.auth_id, 'role', 'authenticated')::text, true);
    if khoa_vat_tu() is distinct from v_khth then raise exception '2.23.1 lỗi: khoa vật tư của Huy đổi'; end if;
    -- Thu Hiền thấy ABC khoa khác; nhân viên thường không thấy.
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_hien.auth_id, 'role', 'authenticated')::text, true);
    if not (quyen_bang_cong(v_duoc) ->> 'xem_abc')::boolean or (quyen_bang_cong(v_duoc) ->> 'abc')::boolean then
      raise exception '2.23.1 lỗi: Thu Hiền chưa xem được ABC khoa khác, hoặc chấm được'; end if;
    if v_nv.id is not null then
      perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nv.auth_id, 'role', 'authenticated')::text, true);
      if coalesce((quyen_bang_cong(v_nv.khoa_phong_id) ->> 'xem_abc')::boolean, false) then raise exception '2.23.1 lỗi: nhân viên thường thấy ABC'; end if;
      if khoa_vat_tu() is distinct from v_nv.khoa_phong_id then raise exception '2.23.1 lỗi: khoa vật tư của nhân viên đổi'; end if;
    end if;
    raise exception using errcode = 'KT001', message = 'ok';
  exception when sqlstate 'KT001' then null;
  end;
  raise notice '2.23.1 Phần 5: đạt';
end $t$;

-- ===== HOÀN TÁC (chạy tay: psql -1 -v ON_ERROR_STOP=1) =====
-- do $h$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2231 loop execute r.dinh_nghia; end loop;
--   insert into public.bang_cong_o select * from public.sao_luu_o_2231 s
--     where not exists (select 1 from public.bang_cong_o o where o.bang_cong_id = s.bang_cong_id and o.nguoi_id = s.nguoi_id and o.ngay = s.ngay and o.nguon = 'tay');
--   delete from public.bang_cong_o o using public.sao_luu_o_2231 s where o.bang_cong_id = s.bang_cong_id and o.nguoi_id = s.nguoi_id and o.ngay = s.ngay and o.nguon = 'tu_dong';
--   for r in select distinct bang_cong_id from public.sao_luu_o_2231 loop perform public.tinh_bang_cong(r.bang_cong_id); end loop;
-- end $h$;
-- drop function public.khoa_vat_tu();
-- delete from public.nguoi_dung_quyen where ghi_chu = '2.23.1: anh Linh chốt 29/12';
-- delete from public.dm_quyen where ma = 'xem_abc_toan_vien';
-- update public.dm_ky_hieu_cong d set cong_cn = s.cong_cn from public.sao_luu_dm_2231 s where s.ma = d.ma;
-- drop table public.sao_luu_dm_2231; drop table public.sao_luu_o_2231; drop table public.sao_luu_ham_2231;

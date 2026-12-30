-- 3.0.0: QUYỀN MỘT NGUỒN. Mọi nơi chỉ hỏi quyền qua co_quyen / co_quyen_cua (chức danh + cấp thêm − thu lại).
-- Anh Linh chốt 30/12/2026 (sau báo cáo rà soát ra-soat-csdl/bao-cao-ra-soat-csdl-30-12.md):
--   "3. ok": Quản trị chỉ còn quản trị hệ thống (tài khoản, quyền, danh mục, xem hết, sửa xoá mục sai);
--            quyền nghiệp vụ cấp riêng, máy cấp bù cho người đang có để không ai mất quyền.
--   "4. chỉ khth và dược", sửa 30/12: "gán ICD chỉ có KHTH là bs Hoàng, và dược là tk dược": chỉ bs Võ Minh Hoàng và trưởng khoa Dược.
--   "6. không, cho chạy luôn bây giờ": không đợi 2.24.0.
--
-- Việc làm:
--   1. Bỏ quyền ngầm:
--      la_tchc()/la_tchc_cua() (= quản trị HOẶC quản lý vật tư HOẶC nhập tài chính) ở 18 hàm + 31 quy tắc vật tư
--        → co_quyen('quan_ly_vat_tu'). Xoá 2 hàm la_tchc, la_tchc_cua.
--      duoc_xep, duoc_soan_vb, nhap_tai_chinh, xem_tai_chinh, pham_vi_phat, tu_phat_duoc: bỏ "hoặc quản trị".
--      duoc_gan_icd: bỏ "hoặc quản trị" và bỏ so tên khoa (KHOA DƯỢC, PHÒNG KHTH); chỉ còn quyền gan_icd.
--      Duyệt thông báo (duyet_duoc_tin_cua, ds_nguoi_duyet): "quản trị" thay bằng quyền mới duyet_thong_bao.
--   2. Cấp bù: chụp năng lực từng người trước khi đổi, ai mất thì cấp quyền thật tương ứng (ghi chú "3.0.0: cấp bù").
--   3. ICD: bỏ gan_icd khỏi quyền mặc định Giám đốc, Phó Giám đốc; chỉ cấp riêng bs Võ Minh Hoàng (KHTH) và
--      trưởng khoa Dược (anh Linh 30/12). Trưởng khoa Dược đổi ngày 01/01/2027 thì tác vụ đổi nhân sự chuyển quyền.
--   4. Xoá cột cũ: nguoi_dung.vai_tro, la_quan_tri, duoc_xep_lich, nhap_tc, duoc_nop_don; khoa_phong.duoc_phat_thong_bao;
--      kiểu vai_tro. luu_nguoi_dung thôi ghi cột cũ; khoi_dong thôi trả cờ khoa.
--   5. dm_quyen thêm cột nhom (xếp quyền theo chức năng trên màn hình), sửa tên hiển thị cho khớp việc.
--   6. ds_co_quyen(p_quyen): danh sách người đang có một quyền, cho chức năng nền (gửi báo cáo tuần, sao lưu Drive, đồng bộ thuốc).
-- Giữ "hoặc quản trị" ở: quản lý tài khoản, chức danh, nghề, danh mục, nhật ký, lỗi app, kiểm thử, xem hồ sơ và quyền người khác,
--   xoá mục sai (xoa_muc, xoa_ky_truc, sửa lịch trực ngày quá, sửa đơn vật tư sau khi nhận, ghi bù đơn nghỉ ngày qua),
--   người duyệt dự phòng khi khoa không có trưởng (ds_duyet_don_nghi, ds_khth_xac_nhan, ds_truong_bo_phan), xem đơn nghỉ.
--
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_quyen_mot_nguon.sql (một giao dịch). Phần 0 dừng nếu máy chủ khác bản đã rà 30/12.
-- Không phụ thuộc 2.24.0: chỉ thay đúng đoạn đã rà trong từng hàm, đoạn khác của hàm (2.24.0 có sửa) giữ nguyên.
-- Phần 7 tự kiểm: năng lực từng người trước và sau phải khớp, chỉ trừ gán ICD (đúng ý anh). Lệch thì cả giao dịch lùi.
-- HOÀN TÁC ở cuối tệp (định nghĩa cũ lưu ở bảng sao_luu_300).

-- ===== Phần 0: đối chiếu =====
do $k$
declare v_thieu text := '';
begin
  if to_regclass('public.sao_luu_300') is not null then raise exception 'Đã có sao_luu_300: tệp này đã chạy rồi'; end if;
  if exists (select 1 from dm_quyen where ma = 'duyet_thong_bao') then raise exception 'Đã có quyền duyet_thong_bao. Dừng lại'; end if;
  if to_regprocedure('public.la_tchc()') is null or to_regprocedure('public.la_tchc_cua(uuid)') is null then raise exception 'Thiếu la_tchc. Dừng lại'; end if;
  -- Đúng bản 30/12 của các hàm sẽ viết lại toàn bộ
  select string_agg(t.ham, ', ') into v_thieu from (values
    ('duoc_xep()', 'co_quyen(''quan_tri'') or co_quyen(''xep_lich_truc'')'),
    ('duoc_soan_vb()', 'co_quyen(''quan_tri'') or co_quyen(''soan_van_ban'')'),
    ('nhap_tai_chinh()', 'co_quyen(''quan_tri'') or co_quyen(''nhap_tai_chinh'')'),
    ('xem_tai_chinh()', 'co_quyen(''quan_tri'') or co_quyen(''nhap_tai_chinh'') or co_quyen(''xem_tai_chinh'')'),
    ('tu_phat_duoc()', 'co_quyen(''quan_tri'') or co_quyen(''toan_vien'') or co_quyen(''quan_ly_khoa'')'),
    ('duoc_gan_icd()', 'kp.ten in (''KHOA DƯỢC'',''PHÒNG KHTH'')'),
    ('duoc_len_vt()', 'la_tchc() or co_quyen(''lap_don_vat_tu'')'),
    ('pham_vi_phat()', 'when co_quyen(''quan_tri'') or co_quyen(''toan_vien'') then ''toan_vien'''),
    ('duyet_duoc_tin_cua(uuid)', 'select co_quyen(''quan_tri'') or co_quyen(''toan_vien'')'),
    ('ds_nguoi_duyet(uuid)', 'and (co_quyen_cua(n.id, ''toan_vien'') or co_quyen_cua(n.id, ''quan_tri''))) cap_tren'),
    ('la_tchc_cua(uuid)', 'co_quyen_cua(p_nguoi, ''quan_tri'') or co_quyen_cua(p_nguoi, ''quan_ly_vat_tu'') or co_quyen_cua(p_nguoi, ''nhap_tai_chinh'')'),
    ('khoi_dong()', 'jsonb_build_object(''duoc_phat_thong_bao'', k.duoc_phat_thong_bao)'),
    ('luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb,text)', 'la_quan_tri = co_quyen_cua(n.id, ''quan_tri''), nhap_tc = co_quyen_cua(n.id, ''nhap_tai_chinh''),')
  ) t(ham, doan)
  where to_regprocedure('public.' || t.ham) is null
     or position(t.doan in replace(pg_get_functiondef(to_regprocedure('public.' || t.ham)), E'\r', '')) = 0;
  if v_thieu is not null then raise exception 'Hàm khác bản đã rà ngày 30/12, dừng lại: %', v_thieu; end if;
  -- Ngoài các hàm đã rà, không hàm nào khác đọc cột cũ (kiem_thu sửa riêng ở Phần 5).
  select string_agg(distinct p.proname, ', ') into v_thieu from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname not in ('kiem_thu', 'luu_nguoi_dung', '_quyen_cu_260', 'khoi_dong')
     and p.prosrc ~ '(\.vai_tro\M|\mvai_tro\s*(=|in|::)|\mla_quan_tri\M|\mduoc_xep_lich\M|\mduoc_nop_don\M|\mduoc_phat_thong_bao\M|\mnhap_tc\s*=)';
  if v_thieu is not null then raise exception 'Có hàm khác còn đọc cột cũ: %', v_thieu; end if;
  if (select count(*) from nguoi_dung where hoat_dong and auth_id is not null and ho_ten = 'Võ Minh Hoàng') <> 1
    then raise exception 'Không xác định đúng 1 tài khoản bs Võ Minh Hoàng. Dừng lại'; end if;
  if (select count(*) from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
       where n.hoat_dong and n.auth_id is not null and k.ten = 'KHOA DƯỢC' and exists (select 1 from dm_chuc_danh c where c.ma = n.chuc_danh_ma and c.la_truong_bo_phan)) <> 1
    then raise exception 'Không xác định đúng 1 trưởng khoa Dược. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_300 (loai text not null, ten text not null, noi_dung text, luc timestamptz not null default now(), primary key (loai, ten));
alter table public.sao_luu_300 enable row level security;
revoke all on public.sao_luu_300 from public, anon, authenticated;
-- Định nghĩa mọi hàm sẽ đổi
insert into public.sao_luu_300(loai, ten, noi_dung)
select 'ham', p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace s on s.oid = p.pronamespace
 where s.nspname = 'public' and p.proname !~ '^kiem_thu'
   and (p.prosrc ~ '\mla_tchc(_cua)?\s*\(' or p.proname in ('duoc_xep', 'duoc_soan_vb', 'nhap_tai_chinh', 'xem_tai_chinh', 'tu_phat_duoc',
        'duoc_gan_icd', 'duoc_len_vt', 'pham_vi_phat', 'duyet_duoc_tin_cua', 'ds_nguoi_duyet', 'khoi_dong', 'luu_nguoi_dung',
        'la_tchc', 'la_tchc_cua', '_quyen_cu_260'));
insert into public.sao_luu_300(loai, ten, noi_dung)
select 'ham', p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace s on s.oid = p.pronamespace
 where s.nspname = 'public' and p.proname ~ '^kiem_thu' on conflict do nothing;
-- Quy tắc RLS sẽ đổi
insert into public.sao_luu_300(loai, ten, noi_dung)
select 'quy_tac', schemaname || '.' || tablename || '.' || policyname,
       jsonb_build_object('bang', tablename, 'ten', policyname, 'qual', qual, 'with_check', with_check)::text
  from pg_policies where schemaname = 'public' and coalesce(qual, '') || ' ' || coalesce(with_check, '') ~ '\mla_tchc\s*\(';
-- Cột cũ, cờ khoa, quyền chức danh, quyền từng người
insert into public.sao_luu_300(loai, ten, noi_dung)
select 'cot_cu', n.id::text, jsonb_build_object('vai_tro', n.vai_tro, 'la_quan_tri', n.la_quan_tri, 'duoc_xep_lich', n.duoc_xep_lich,
       'nhap_tc', n.nhap_tc, 'duoc_nop_don', n.duoc_nop_don)::text from nguoi_dung n;
insert into public.sao_luu_300(loai, ten, noi_dung)
select 'co_khoa', k.id::text, jsonb_build_object('duoc_phat_thong_bao', k.duoc_phat_thong_bao)::text from khoa_phong k;
insert into public.sao_luu_300(loai, ten, noi_dung)
select 'chuc_danh_quyen', c.chuc_danh_ma || '|' || c.quyen_ma, '' from chuc_danh_quyen c;
insert into public.sao_luu_300(loai, ten, noi_dung) values
  ('dm_quyen', 'tat_ca', (select jsonb_agg(to_jsonb(q))::text from dm_quyen q)),
  ('nguoi_dung_quyen', 'max_id', (select max(id)::text from nguoi_dung_quyen));

-- ===== Phần 2: chụp năng lực từng người trước khi đổi =====
-- Mỗi người đang dùng có tài khoản: mọi quyền (co_quyen_cua) + các hàm năng lực gọi bằng chính người đó.
create temp table _nang_luc (giai_doan text, nguoi uuid, ma text, gia_tri text) on commit drop;
create function pg_temp._chup(p_gd text) returns void language plpgsql as $c$
declare r record; v_bc boolean;
begin
  insert into _nang_luc select p_gd, n.id, 'quyen:' || q.ma, co_quyen_cua(n.id, q.ma)::text
    from nguoi_dung n cross join dm_quyen q where n.hoat_dong and n.auth_id is not null and q.ma not in ('quan_tri', 'duyet_thong_bao');
  for r in select n.id, n.auth_id from nguoi_dung n where n.hoat_dong and n.auth_id is not null loop
    perform set_config('request.jwt.claims', json_build_object('sub', r.auth_id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', r.auth_id::text, true);
    insert into _nang_luc values
      (p_gd, r.id, 'xep_lich', duoc_xep()::text),
      (p_gd, r.id, 'soan_vb', duoc_soan_vb()::text),
      (p_gd, r.id, 'dung_dm_vb', duoc_dung_dm_vb()::text),
      (p_gd, r.id, 'nhap_tc', nhap_tai_chinh()::text),
      (p_gd, r.id, 'xem_tc', xem_tai_chinh()::text),
      (p_gd, r.id, 'pham_vi_phat', pham_vi_phat()),
      (p_gd, r.id, 'tu_phat', tu_phat_duoc()::text),
      (p_gd, r.id, 'len_vt', duoc_len_vt()::text),
      (p_gd, r.id, 'gan_icd', duoc_gan_icd()::text),
      (p_gd, r.id, 'quan_tri', co_quyen('quan_tri')::text);
    -- quản lý vật tư: trước là la_tchc(), sau là quyền quan_ly_vat_tu
    if p_gd = 'truoc' then execute 'select public.la_tchc()' into v_bc; else v_bc := co_quyen('quan_ly_vat_tu'); end if;
    insert into _nang_luc values (p_gd, r.id, 'ql_vat_tu', v_bc::text);
    -- duyệt thông báo của từng tác giả (mọi người dùng)
    insert into _nang_luc select p_gd, r.id, 'duyet_tin:' || a.id, duyet_duoc_tin_cua(a.id)::text from nguoi_dung a where a.hoat_dong;
  end loop;
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  insert into _nang_luc select p_gd, null, 'nguoi_duyet:' || a.id, array_to_string(array(select x from unnest(ds_nguoi_duyet(a.id)) x order by x), ',')
    from nguoi_dung a where a.hoat_dong;
  if p_gd = 'truoc' then
    insert into _nang_luc select p_gd, null, 'nhan_tb_vat_tu',
      array_to_string(array(select n.id from nguoi_dung n where n.hoat_dong and public.la_tchc_cua(n.id) order by n.id), ',');
  else
    insert into _nang_luc select p_gd, null, 'nhan_tb_vat_tu',
      array_to_string(array(select n.id from nguoi_dung n where n.hoat_dong and co_quyen_cua(n.id, 'quan_ly_vat_tu') order by n.id), ',');
  end if;
end $c$;
select pg_temp._chup('truoc');

-- ===== Phần 3: danh mục quyền =====
alter table public.dm_quyen add column nhom text;
update public.dm_quyen set nhom = case
  when ma in ('quan_tri') then 'Hệ thống'
  when ma in ('toan_vien', 'quan_ly_khoa', 'phat_tb_toan_vien', 'phat_tb_dd_truong', 'them_lich_ct') then 'Điều hành, thông báo'
  when ma in ('xep_lich_truc', 'dieu_chinh_truc') then 'Lịch trực, nghỉ'
  when ma in ('cham_cong', 'cham_abc', 'xac_nhan_cong', 'cham_cong_toan_vien', 'ngay_le_cong', 'xem_abc_toan_vien') then 'Chấm công'
  when ma in ('soan_van_ban', 'soan_vb_viec', 'trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den', 'xem_lich_cong_ty') then 'Văn bản'
  when ma in ('quan_ly_vat_tu', 'ky_phieu_vat_tu', 'lap_don_vat_tu', 'nhap_tai_chinh', 'xem_tai_chinh') then 'Vật tư, tài chính'
  when ma in ('gan_icd') then 'Tra cứu'
  when phan_he_ma = 'xn' then 'Xét nghiệm tại nhà'
  else 'Khác' end;
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma, nhom)
  values ('duyet_thong_bao', 'Duyệt thông báo', 'Duyệt thông báo của người khác trước khi phát', false, 26, 'qlhc', 'Điều hành, thông báo');
update public.dm_quyen set mo_ta = 'Quản lý tài khoản, chức danh, quyền, danh mục; xem mọi mục; sửa, xoá mục ghi sai' where ma = 'quan_tri';
update public.dm_quyen set mo_ta = 'Mở kỳ đăng ký, sửa món, giá, số lượng, cấp phát vật tư; nhận nhắc việc vật tư' where ma = 'quan_ly_vat_tu';
update public.dm_quyen set ten = 'Gán mã ICD' , mo_ta = 'Gán, sửa mã ICD cho thuốc trong tra cứu' where ma = 'gan_icd';
alter table public.dm_quyen alter column nhom set not null;

-- ===== Phần 4: hàm năng lực một nguồn =====
create or replace function public.duoc_xep() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('xep_lich_truc'), false) $f$;
create or replace function public.duoc_soan_vb() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('soan_van_ban'), false) $f$;
create or replace function public.nhap_tai_chinh() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('nhap_tai_chinh'), false) $f$;
create or replace function public.xem_tai_chinh() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('nhap_tai_chinh') or co_quyen('xem_tai_chinh'), false) $f$;
create or replace function public.tu_phat_duoc() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('toan_vien') or co_quyen('quan_ly_khoa') or co_quyen('duyet_thong_bao'), false) $f$;
create or replace function public.duoc_gan_icd() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('gan_icd'), false) $f$;
create or replace function public.duoc_len_vt() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('quan_ly_vat_tu') or co_quyen('lap_don_vat_tu'), false) $f$;

-- Danh sách người đang có một quyền (cho chức năng nền chạy bằng quyền máy chủ)
create function public.ds_co_quyen(p_quyen text) returns uuid[] language sql stable security definer set search_path to 'public' as $f$
  select coalesce(array_agg(n.id order by n.id), '{}') from nguoi_dung n where n.hoat_dong and co_quyen_cua(n.id, p_quyen) $f$;
revoke all on function public.ds_co_quyen(text) from public, anon, authenticated;
grant execute on function public.ds_co_quyen(text) to service_role;

-- Thay đoạn trong hàm (đúng đoạn đã rà; không thấy thì dừng)
create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $t$;

select pg_temp._thay('public.pham_vi_phat()'::regprocedure,
  $s$when co_quyen('quan_tri') or co_quyen('toan_vien') then 'toan_vien'$s$, $s$when co_quyen('toan_vien') then 'toan_vien'$s$);
select pg_temp._thay('public.duyet_duoc_tin_cua(uuid)'::regprocedure,
  $s$select co_quyen('quan_tri') or co_quyen('toan_vien')$s$, $s$select co_quyen('toan_vien') or co_quyen('duyet_thong_bao')$s$);
select pg_temp._thay('public.ds_nguoi_duyet(uuid)'::regprocedure,
  $s$and (co_quyen_cua(n.id, 'toan_vien') or co_quyen_cua(n.id, 'quan_tri'))) cap_tren$s$,
  $s$and (co_quyen_cua(n.id, 'toan_vien') or co_quyen_cua(n.id, 'duyet_thong_bao'))) cap_tren$s$);
-- khoi_dong: thôi trả cờ phát thông báo của khoa (app không đọc)
do $d$
declare v_d text := replace(pg_get_functiondef('public.khoi_dong()'::regprocedure), E'\r', ''); v_m text;
begin
  v_m := regexp_replace(v_d, $r$,\s*'khoa_phong',\s*\(select jsonb_build_object\('duoc_phat_thong_bao', k\.duoc_phat_thong_bao\) from khoa_phong k where k\.id = t\.khoa_phong_id\)\)$r$, ')');
  if v_m = v_d then raise exception 'khoi_dong: không thấy đoạn cờ khoa'; end if;
  execute v_m;
end $d$;
-- luu_nguoi_dung: thôi ghi 5 cột cũ (giữ nguyên phần còn lại)
do $d$
declare v_d text := replace(pg_get_functiondef('public.luu_nguoi_dung(uuid,text,uuid,text,text,boolean,jsonb,text)'::regprocedure), E'\r', ''); v_m text;
begin
  v_m := regexp_replace(v_d, $r$\n\s*update nguoi_dung n set\s*\n\s*la_quan_tri = co_quyen_cua\(n\.id, 'quan_tri'\), nhap_tc = .*?where n\.id = p_id and n\.hoat_dong;$r$, '');
  if v_m = v_d then raise exception 'luu_nguoi_dung: không thấy đoạn ghi cột cũ'; end if;
  execute v_m;
end $d$;

-- la_tchc() → co_quyen('quan_ly_vat_tu'); la_tchc_cua(x) → co_quyen_cua(x, 'quan_ly_vat_tu') ở 17 hàm vật tư còn lại
do $d$
declare r record; v_d text; v_m text; n int := 0;
begin
  for r in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname not in ('la_tchc', 'la_tchc_cua') and p.proname !~ '^kiem_thu'
              and p.prosrc ~ '\mla_tchc(_cua)?\s*\(' loop
    v_d := replace(pg_get_functiondef(r.oid), E'\r', '');
    v_m := regexp_replace(v_d, '\m(public\.)?la_tchc\(\)', 'co_quyen(''quan_ly_vat_tu'')', 'g');
    v_m := regexp_replace(v_m, '\m(public\.)?la_tchc_cua\(([a-z_.]+)\)', 'co_quyen_cua(\2, ''quan_ly_vat_tu'')', 'g');
    if v_m ~ '\mla_tchc(_cua)?\s*\(' then raise exception 'Còn la_tchc trong %', r.oid::regprocedure; end if;
    execute v_m; n := n + 1;
  end loop;
  if n <> 17 then raise exception 'Số hàm vật tư thay được khác bản đã rà: % (đúng 17)', n; end if;
end $d$;

-- Quy tắc RLS vật tư: la_tchc() → co_quyen('quan_ly_vat_tu')
do $d$
declare r record; v_u text; v_c text; n int := 0;
begin
  for r in select schemaname s, tablename b, policyname t, qual, with_check from pg_policies
            where schemaname = 'public' and coalesce(qual, '') || ' ' || coalesce(with_check, '') ~ '\mla_tchc\s*\(' loop
    v_u := regexp_replace(r.qual, '\mla_tchc\(\)', 'co_quyen(''quan_ly_vat_tu''::text)', 'g');
    v_c := regexp_replace(r.with_check, '\mla_tchc\(\)', 'co_quyen(''quan_ly_vat_tu''::text)', 'g');
    if v_u is not null then execute format('alter policy %I on %I.%I using (%s)', r.t, r.s, r.b, v_u); end if;
    if v_c is not null then execute format('alter policy %I on %I.%I with check (%s)', r.t, r.s, r.b, v_c); end if;
    n := n + 1;
  end loop;
  if n <> 31 then raise exception 'Số quy tắc vật tư khác bản đã rà: % (đúng 31)', n; end if;
end $d$;

-- ===== Phần 5: cấp bù, ICD, kiểm thử đêm =====
-- Ai trước làm được mà nay mất thì cấp quyền thật tương ứng.
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
select distinct t.nguoi, v.quyen, true, '3.0.0: cấp bù khi Quản trị thôi tự có quyền nghiệp vụ'
  from _nang_luc t join (values ('xep_lich', 'xep_lich_truc'), ('soan_vb', 'soan_van_ban'), ('nhap_tc', 'nhap_tai_chinh'),
       ('ql_vat_tu', 'quan_ly_vat_tu')) v(nl, quyen) on v.nl = t.ma
 where t.giai_doan = 'truoc' and t.gia_tri = 'true' and not co_quyen_cua(t.nguoi, v.quyen);
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
select distinct t.nguoi, 'xem_tai_chinh', true, '3.0.0: cấp bù khi Quản trị thôi tự có quyền nghiệp vụ'
  from _nang_luc t where t.giai_doan = 'truoc' and t.ma = 'xem_tc' and t.gia_tri = 'true'
   and not co_quyen_cua(t.nguoi, 'xem_tai_chinh') and not co_quyen_cua(t.nguoi, 'nhap_tai_chinh');
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
select distinct t.nguoi, 'phat_tb_toan_vien', true, '3.0.0: cấp bù khi Quản trị thôi tự có quyền nghiệp vụ'
  from _nang_luc t where t.giai_doan = 'truoc' and t.ma = 'pham_vi_phat' and t.gia_tri = 'toan_vien'
   and not co_quyen_cua(t.nguoi, 'toan_vien') and not co_quyen_cua(t.nguoi, 'phat_tb_toan_vien');
-- duyệt thông báo: trước ai duyệt được tin của người ngoài khoa mình nhờ Quản trị (không có Điều hành toàn viện)
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
select distinct q.nguoi, 'duyet_thong_bao', true, '3.0.0: cấp bù khi Quản trị thôi tự có quyền nghiệp vụ'
  from _nang_luc q where q.giai_doan = 'truoc' and q.ma = 'quan_tri' and q.gia_tri = 'true' and not co_quyen_cua(q.nguoi, 'toan_vien');

-- ICD: chỉ bs Hoàng (KHTH) và trưởng khoa Dược
delete from public.chuc_danh_quyen where quyen_ma = 'gan_icd';
update public.nguoi_dung_quyen set ket_thuc_luc = now(), ghi_chu = coalesce(ghi_chu || '; ', '') || '3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược'
 where quyen_ma = 'gan_icd' and ket_thuc_luc is null;
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
select n.id, 'gan_icd', true, '3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược (anh Linh chốt 30/12)'
  from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
 where n.hoat_dong and n.auth_id is not null and (n.ho_ten = 'Võ Minh Hoàng' or (k.ten = 'KHOA DƯỢC' and exists (select 1 from dm_chuc_danh c where c.ma = n.chuc_danh_ma and c.la_truong_bo_phan)));

-- Kiểm thử đêm: bỏ chỗ nhắc bảng sao lưu, hàm, cột đã xoá
do $d$
declare v_d text := replace(pg_get_functiondef('public.kiem_thu()'::regprocedure), E'\r', ''); v_m text;
begin
  v_m := replace(v_d, $s$    update nguoi_dung set la_quan_tri=true, vai_tro='bgd', chuc_danh_ma='giam_doc' where id=p1.i; get diagnostics n=row_count;$s$,
                       $s$    update nguoi_dung set chuc_danh_ma='giam_doc' where id=p1.i; get diagnostics n=row_count;$s$);
  v_m := replace(v_m, $s$ or has_table_privilege('authenticated', 'public.sao_luu_nghi_phep_truc_2140', 'select')$s$, '');
  v_m := replace(v_m, $s$'kiem_thu', 'luu_nguoi_dung', '_quyen_cu_260'$s$, $s$'kiem_thu', 'luu_nguoi_dung'$s$);
  if v_m = v_d then raise exception 'kiem_thu: không thấy đoạn cần sửa'; end if;
  execute v_m;
end $d$;

-- ===== Phần 6: xoá hàm và cột cũ =====
drop function public.la_tchc();
drop function public.la_tchc_cua(uuid);
drop function public._quyen_cu_260(uuid, text);
alter table public.nguoi_dung drop column vai_tro, drop column la_quan_tri, drop column duoc_xep_lich, drop column nhap_tc, drop column duoc_nop_don;
alter table public.khoa_phong drop column duoc_phat_thong_bao;
-- Kiểu vai_tro: bảng sao lưu sao_luu_quyen_cu_260 còn dùng; 3.0.0_don_bang.sql xoá bảng đó rồi xoá kiểu.
do $d$ begin
  if not exists (select 1 from pg_attribute a where a.atttypid = 'public.vai_tro'::regtype and a.attnum > 0 and not a.attisdropped) then
    drop type public.vai_tro;
  end if;
end $d$;

-- ===== Phần 7: tự kiểm =====
select pg_temp._chup('sau');
do $k$
declare v_lech text; v_icd text;
begin
  -- Năng lực từng người trước và sau (bỏ gán ICD, bỏ quyền quan_tri vốn không đổi)
  select string_agg(n.ho_ten || ' ' || a.ma || ' ' || coalesce(a.gia_tri, '∅') || '→' || coalesce(b.gia_tri, '∅'), '; ')
    into v_lech
    from _nang_luc a join _nang_luc b on b.giai_doan = 'sau' and b.nguoi is not distinct from a.nguoi and b.ma = a.ma
    left join nguoi_dung n on n.id = a.nguoi
   where a.giai_doan = 'truoc' and a.ma not in ('gan_icd', 'quyen:gan_icd', 'nhan_tb_vat_tu')
     and a.gia_tri is distinct from b.gia_tri
     and not (a.ma like 'quyen:%' and a.gia_tri = 'false' and b.gia_tri = 'true'
              and exists (select 1 from nguoi_dung_quyen r where r.nguoi_dung_id = a.nguoi and r.quyen_ma = substr(a.ma, 7)
                           and r.ket_thuc_luc is null and r.ghi_chu like '3.0.0: cấp bù%'));
  if v_lech is not null then raise exception 'Năng lực đổi ngoài ý muốn: %', left(v_lech, 1500); end if;
  -- Người nhận nhắc việc vật tư giữ nguyên
  if (select gia_tri from _nang_luc where giai_doan = 'truoc' and ma = 'nhan_tb_vat_tu')
     is distinct from (select gia_tri from _nang_luc where giai_doan = 'sau' and ma = 'nhan_tb_vat_tu')
    then raise exception 'Người nhận nhắc việc vật tư đổi'; end if;
  -- Gán ICD: đúng bs Hoàng + trưởng khoa Dược
  select string_agg(n.ho_ten, ', ') into v_icd from nguoi_dung n left join khoa_phong k on k.id = n.khoa_phong_id
   where n.hoat_dong and n.auth_id is not null
     and co_quyen_cua(n.id, 'gan_icd') <> (n.ho_ten = 'Võ Minh Hoàng' or (coalesce(k.ten = 'KHOA DƯỢC', false) and exists (select 1 from dm_chuc_danh c where c.ma = n.chuc_danh_ma and c.la_truong_bo_phan)));
  if v_icd is not null then raise exception 'Gán ICD sai người: %', v_icd; end if;
  -- Không còn quyền ngầm, cột cũ
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public'
              and p.prosrc ~ '\mla_tchc(_cua)?\s*\(') then raise exception 'Còn hàm gọi la_tchc'; end if;
  if exists (select 1 from pg_policies where coalesce(qual, '') || coalesce(with_check, '') ~ '\mla_tchc\s*\(') then raise exception 'Còn quy tắc gọi la_tchc'; end if;
  if exists (select 1 from pg_proc p where p.proname in ('duoc_gan_icd') and p.prosrc ~ 'khoa_phong') then raise exception 'Còn so tên khoa ở gán ICD'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'nguoi_dung'
              and column_name in ('vai_tro', 'la_quan_tri', 'duoc_xep_lich', 'nhap_tc', 'duoc_nop_don')) then raise exception 'Còn cột cũ'; end if;
  raise notice 'Phần 7 đạt: năng lực mọi người giữ nguyên (trừ gán ICD), % người được cấp bù, % người gán ICD',
    (select count(distinct nguoi_dung_id) from nguoi_dung_quyen where ghi_chu like '3.0.0: cấp bù%' and ket_thuc_luc is null),
    (select count(*) from nguoi_dung n where n.hoat_dong and co_quyen_cua(n.id, 'gan_icd'));
end $k$;

-- ===== HOÀN TÁC (chạy riêng, một giao dịch: bỏ dấu "-- " đầu các dòng dưới vào một tệp, psql -1 -v ON_ERROR_STOP=1 -f <tệp>) =====
-- Nếu đã chạy 3.0.0_don_bang.sql: chạy tệp này TRƯỚC, rồi mới nạp lại bang_bo_3012.sql (bảng vpp_cap_phat nạp lại giữ quy tắc theo quyền mới, cùng nghĩa).
-- set local check_function_bodies = off;
-- do $h$ begin if to_regtype('public.vai_tro') is null then create type public.vai_tro as enum ('nhan_vien', 'truong_khoa', 'tchc', 'bgd'); end if; end $h$;
-- alter table public.nguoi_dung add column vai_tro public.vai_tro not null default 'nhan_vien', add column la_quan_tri boolean not null default false,
--   add column duoc_xep_lich boolean not null default false, add column nhap_tc boolean not null default false, add column duoc_nop_don boolean not null default false;
-- alter table public.khoa_phong add column duoc_phat_thong_bao boolean not null default false;
-- alter table public.dm_quyen drop column nhom;
-- set constraints all immediate;
-- update public.nguoi_dung n set vai_tro = (x.v->>'vai_tro')::public.vai_tro, la_quan_tri = (x.v->>'la_quan_tri')::boolean,
--   duoc_xep_lich = (x.v->>'duoc_xep_lich')::boolean, nhap_tc = (x.v->>'nhap_tc')::boolean, duoc_nop_don = (x.v->>'duoc_nop_don')::boolean
--   from (select ten::uuid id, noi_dung::jsonb v from public.sao_luu_300 where loai = 'cot_cu') x where x.id = n.id;
-- update public.khoa_phong k set duoc_phat_thong_bao = (x.noi_dung::jsonb->>'duoc_phat_thong_bao')::boolean
--   from public.sao_luu_300 x where x.loai = 'co_khoa' and x.ten::uuid = k.id;
-- do $h$ declare r record; begin
--   for r in select noi_dung from public.sao_luu_300 where loai = 'ham' order by (ten ~ '^la_tchc_cua') desc, (ten ~ '^la_tchc') desc loop execute r.noi_dung; end loop;
--   for r in select noi_dung::jsonb j from public.sao_luu_300 where loai = 'quy_tac' and to_regclass('public.' || (noi_dung::jsonb->>'bang')) is not null loop
--     if r.j->>'qual' is not null then execute format('alter policy %I on public.%I using (%s)', r.j->>'ten', r.j->>'bang', r.j->>'qual'); end if;
--     if r.j->>'with_check' is not null then execute format('alter policy %I on public.%I with check (%s)', r.j->>'ten', r.j->>'bang', r.j->>'with_check'); end if;
--   end loop; end $h$;
-- drop function public.ds_co_quyen(text);
-- revoke all on function public.la_tchc_cua(uuid) from public, anon, authenticated; grant execute on function public.la_tchc_cua(uuid) to service_role;
-- revoke all on function public._quyen_cu_260(uuid, text) from public, anon, authenticated; grant execute on function public._quyen_cu_260(uuid, text) to service_role;
-- grant execute on function public.la_tchc() to anon, authenticated, service_role;
-- delete from public.chuc_danh_quyen;
-- insert into public.chuc_danh_quyen(chuc_danh_ma, quyen_ma) select split_part(ten, '|', 1), split_part(ten, '|', 2) from public.sao_luu_300 where loai = 'chuc_danh_quyen';
-- delete from public.nguoi_dung_quyen where id > (select noi_dung::bigint from public.sao_luu_300 where loai = 'nguoi_dung_quyen' and ten = 'max_id');
-- update public.nguoi_dung_quyen set ket_thuc_luc = null, ghi_chu = nullif(replace(replace(ghi_chu, '; 3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược', ''), '3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược', ''), '')
--   where quyen_ma = 'gan_icd' and ghi_chu like '%3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược';
-- delete from public.dm_quyen where ma = 'duyet_thong_bao';
-- update public.dm_quyen q set ten = x.j->>'ten', mo_ta = x.j->>'mo_ta' from (select jsonb_array_elements(noi_dung::jsonb) j from public.sao_luu_300 where loai = 'dm_quyen') x where x.j->>'ma' = q.ma;
-- drop table public.sao_luu_300;

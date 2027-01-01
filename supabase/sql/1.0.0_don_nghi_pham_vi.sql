-- 1.0.0 (bản gom đầu năm 2027): AI THẤY ĐƠN NGHỈ NÀO. Anh Linh 31/12/2026: "đoạn này của khoa nào khoa đó thấy, tui thấy làm gì chời,
-- với Hiền thấy. nhìn rối mắt lắm, 2 sếp quản lý trưởng khoa/phòng còn tui chỉ thấy phòng tui là đc rồi"; "cứ sửa thôi, ko lên, chờ gom lên 1 lần".
-- xem_don_nghi (quy tắc RLS dn_xem của bảng don_nghi, danh sách Đơn nghỉ ở màn Trực) chỉ còn:
--   1. người nghỉ, người lập đơn;
--   2. trong khoa/phòng của đơn: trưởng khoa/phòng, người có quyền Điều chỉnh ca trực của khoa đó;
--   3. người duyệt đơn (ds_duyet_don_nghi): BGĐ thấy đơn của trưởng/phụ trách khoa phòng; khoa không có trưởng thì Quản trị như cũ;
--   4. người có quyền Xếp lịch trực (KHTH: Huy, Thành): đơn có ca như cũ;
--   5. quyền mới "Xem đơn nghỉ toàn viện" (xem_don_nghi_toan_vien): cấp chị Đinh Thị Thu Hiền (PHÒNG TCKT).
-- Bỏ: Quản trị xem mọi đơn, và Quản trị tự xem đơn có ca qua duoc_xep() (lý do anh Linh, chị Thảo thấy đơn toàn viện).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 1.0.0_don_nghi_pham_vi.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.sao_luu_100_dn') is not null then raise exception 'Đã có sao_luu_100_dn: tệp này đã chạy rồi'; end if;
  if exists (select 1 from public.dm_quyen where ma = 'xem_don_nghi_toan_vien') then raise exception 'Đã có quyền xem_don_nghi_toan_vien. Dừng lại'; end if;
  if (select count(*) from public.nguoi_dung n join public.khoa_phong k on k.id = n.khoa_phong_id
       where n.id = '4f89a978-87f3-490b-9f42-0c858e2e3626' and n.ho_ten = 'Đinh Thị Thu Hiền' and k.ten = 'PHÒNG TCKT' and n.hoat_dong) <> 1 then
    raise exception 'Không khớp chị Đinh Thị Thu Hiền (PHÒNG TCKT). Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_100_dn (ten text primary key, noi_dung text not null, luc timestamptz not null default now());
alter table public.sao_luu_100_dn enable row level security;
revoke all on public.sao_luu_100_dn from public, anon, authenticated;
insert into public.sao_luu_100_dn values ('xem_don_nghi', pg_get_functiondef('public.xem_don_nghi(uuid)'::regprocedure));

-- ===== Phần 2: quyền mới, cấp chị Thu Hiền =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu, phan_he_ma, nhom)
  select 'xem_don_nghi_toan_vien', 'Xem đơn nghỉ toàn viện', 'Xem đơn nghỉ của mọi khoa/phòng ở màn Trực', false,
         coalesce((select max(thu_tu) from public.dm_quyen where phan_he_ma = 'qlhc'), 0) + 1, 'qlhc', 'Lịch trực, nghỉ';
insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu)
  values ('4f89a978-87f3-490b-9f42-0c858e2e3626', 'xem_don_nghi_toan_vien', true, '1.0.0: anh Linh 31/12 "với Hiền thấy"');

-- ===== Phần 3: hàm xem đơn =====
create or replace function public.xem_don_nghi(p_id uuid) returns boolean
  language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select h.id in (d.nguoi_nghi, d.nguoi_lap)
      or (d.khoa_phong_id = h.khoa_phong_id and (la_truong_bo_phan(h.id, d.khoa_phong_id) or co_quyen('dieu_chinh_truc', d.khoa_phong_id)))
      or h.id = any(ds_duyet_don_nghi(d.khoa_phong_id, d.nguoi_nghi))
      or (co_quyen('xep_lich_truc') and exists (select 1 from don_nghi_ca c where c.don_nghi_id = d.id))
      or co_quyen('xem_don_nghi_toan_vien')
    from don_nghi d cross join nd_hien_tai() h where d.id = p_id), false)
$f$;

-- ===== Phần 4: kiểm (đơn thử tạo rồi lùi lại; xem bằng vai authenticated của từng người) =====
do $t$
declare
  v_linh uuid; v_tchc uuid; v_tk record; v_nv uuid; v_bgd uuid; v_hien uuid := '4f89a978-87f3-490b-9f42-0c858e2e3626';
  d_tchc uuid; d_nv uuid; d_tk uuid; a_linh uuid; a_hien uuid; a_bgd uuid; a_tk uuid; a_nv uuid; v_ct text;
begin
  if not co_quyen_cua(v_hien, 'xem_don_nghi_toan_vien') then raise exception '1.0.0 lỗi: chưa cấp quyền chị Thu Hiền'; end if;
  if pg_get_functiondef('public.xem_don_nghi(uuid)'::regprocedure) ~ 'quan_tri|duoc_xep' then raise exception '1.0.0 lỗi: xem_don_nghi còn Quản trị'; end if;
  select n.id, n.khoa_phong_id into v_linh, v_tchc from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
   where n.ho_ten = 'Bùi Lê Duy Linh' and k.ten = 'PHÒNG TCHC' and n.hoat_dong and n.auth_id is not null;
  if v_linh is null then raise exception '1.0.0 lỗi: không thấy anh Linh'; end if;
  select n.id, n.khoa_phong_id into v_tk from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id is distinct from v_tchc and la_truong_bo_phan(n.id, n.khoa_phong_id)
     and exists (select 1 from nguoi_dung m where m.khoa_phong_id = n.khoa_phong_id and m.hoat_dong and m.auth_id is not null
                  and not la_truong_bo_phan(m.id, m.khoa_phong_id) and not co_quyen_cua(m.id, 'xem_don_nghi_toan_vien')
                  and not co_quyen_cua(m.id, 'dieu_chinh_truc', m.khoa_phong_id) and not co_quyen_cua(m.id, 'xep_lich_truc'))
   order by n.ho_ten limit 1;
  select m.id into v_nv from nguoi_dung m where m.khoa_phong_id = v_tk.khoa_phong_id and m.hoat_dong and m.auth_id is not null
     and not la_truong_bo_phan(m.id, m.khoa_phong_id) and not co_quyen_cua(m.id, 'xem_don_nghi_toan_vien')
     -- nhân viên thường: người có quyền Điều chỉnh ca trực của khoa thấy đơn cả khoa theo luật, không dùng để thử (chạy thử 01/01/2027)
     and not co_quyen_cua(m.id, 'dieu_chinh_truc', m.khoa_phong_id) and not co_quyen_cua(m.id, 'xep_lich_truc') order by m.ho_ten limit 1;
  select n.id into v_bgd from nguoi_dung n join dm_chuc_danh c on c.ma = n.chuc_danh_ma
   where n.hoat_dong and n.auth_id is not null and c.la_ban_giam_doc order by n.ho_ten limit 1;
  if v_tk.id is null or v_nv is null or v_bgd is null then raise exception '1.0.0 lỗi: thiếu người để thử'; end if;
  -- Lấy mã đăng nhập trước khi đổi vai: sau set local role, RLS nguoi_dung chặn nên câu hỏi trả rỗng (lần chạy thử 01/01/2027).
  select auth_id into a_linh from nguoi_dung where id = v_linh; select auth_id into a_hien from nguoi_dung where id = v_hien;
  select auth_id into a_bgd from nguoi_dung where id = v_bgd; select auth_id into a_tk from nguoi_dung where id = v_tk.id;
  select auth_id into a_nv from nguoi_dung where id = v_nv;
  if a_linh is null or a_hien is null or a_bgd is null or a_tk is null or a_nv is null then raise exception '1.0.0 lỗi: thiếu mã đăng nhập người thử'; end if;
  begin
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap)
      values (v_linh, v_tchc, 'phep_nam', current_date, current_date, v_linh) returning id into d_tchc;
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap)
      values (v_nv, v_tk.khoa_phong_id, 'phep_nam', current_date, current_date, v_tk.id) returning id into d_nv;
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap)
      values (v_tk.id, v_tk.khoa_phong_id, 'phep_nam', current_date, current_date, v_tk.id) returning id into d_tk;
    -- Từng vế của xem_don_nghi cho 5 người thử × 3 đơn thử (tính trước khi đổi vai), ghi kèm câu báo lỗi để biết vì sao.
    select string_agg(format('%s/%s: nghi_lap=%s khoa=%s duyet=%s xep_ca=%s toan_vien=%s', p.ten, d.ten,
             p.id in (x.nguoi_nghi, x.nguoi_lap),
             (x.khoa_phong_id = p.khoa and (la_truong_bo_phan(p.id, x.khoa_phong_id) or co_quyen_cua(p.id, 'dieu_chinh_truc', x.khoa_phong_id))),
             p.id = any(ds_duyet_don_nghi(x.khoa_phong_id, x.nguoi_nghi)),
             (co_quyen_cua(p.id, 'xep_lich_truc') and exists (select 1 from don_nghi_ca c where c.don_nghi_id = x.id)),
             co_quyen_cua(p.id, 'xem_don_nghi_toan_vien')), '; ' order by p.ten, d.ten) into v_ct
      from (select n.id, n.khoa_phong_id khoa, v.ten from (values (v_linh, 'linh'), (v_hien, 'hien'), (v_bgd, 'bgd'), (v_tk.id, 'tk'), (v_nv, 'nv')) v(id, ten)
              join nguoi_dung n on n.id = v.id) p
      cross join (values (d_tchc, 'd_tchc'), (d_nv, 'd_nv'), (d_tk, 'd_tk')) d(id, ten) join don_nghi x on x.id = d.id;
    raise notice '1.0.0 đơn nghỉ người thử: tk % nv %', v_tk.id, v_nv;
    set local role authenticated;
    -- anh Linh: phòng mình, không thấy khoa khác
    perform set_config('request.jwt.claims', jsonb_build_object('sub', a_linh, 'role', 'authenticated')::text, true);
    if not exists (select 1 from don_nghi where id = d_tchc) or exists (select 1 from don_nghi where id in (d_nv, d_tk)) then
      raise exception '1.0.0 lỗi: anh Linh thấy sai phạm vi. %', v_ct; end if;
    -- chị Thu Hiền: toàn viện
    perform set_config('request.jwt.claims', jsonb_build_object('sub', a_hien, 'role', 'authenticated')::text, true);
    if (select count(*) from don_nghi where id in (d_tchc, d_nv, d_tk)) <> 3 then raise exception '1.0.0 lỗi: chị Thu Hiền không thấy toàn viện. %', v_ct; end if;
    -- BGĐ: đơn của trưởng khoa, không thấy đơn nhân viên khoa đó, không thấy phòng TCHC của nhân viên
    perform set_config('request.jwt.claims', jsonb_build_object('sub', a_bgd, 'role', 'authenticated')::text, true);
    if not exists (select 1 from don_nghi where id = d_tk) or exists (select 1 from don_nghi where id = d_nv) then
      raise exception '1.0.0 lỗi: BGĐ thấy sai phạm vi. %', v_ct; end if;
    -- trưởng khoa: đơn khoa mình, không thấy phòng khác
    perform set_config('request.jwt.claims', jsonb_build_object('sub', a_tk, 'role', 'authenticated')::text, true);
    if not exists (select 1 from don_nghi where id = d_nv) or exists (select 1 from don_nghi where id = d_tchc) then
      raise exception '1.0.0 lỗi: trưởng khoa thấy sai phạm vi. %', v_ct; end if;
    -- nhân viên: chỉ đơn của mình
    perform set_config('request.jwt.claims', jsonb_build_object('sub', a_nv, 'role', 'authenticated')::text, true);
    if not exists (select 1 from don_nghi where id = d_nv) or exists (select 1 from don_nghi where id in (d_tk, d_tchc)) then
      raise exception '1.0.0 lỗi: nhân viên thấy sai phạm vi. %', v_ct; end if;
    if lich_truc_mo(current_date) is null then raise exception '1.0.0 lỗi: lich_truc_mo không chạy'; end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then null;
  end;
  perform set_config('request.jwt.claims', '', true);
  raise notice '1.0.0 đơn nghỉ Phần 4: đạt';
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- do $h$ begin execute (select noi_dung from public.sao_luu_100_dn where ten = 'xem_don_nghi'); end $h$;
-- delete from public.nguoi_dung_quyen where quyen_ma = 'xem_don_nghi_toan_vien';
-- delete from public.dm_quyen where ma = 'xem_don_nghi_toan_vien';
-- drop table public.sao_luu_100_dn;

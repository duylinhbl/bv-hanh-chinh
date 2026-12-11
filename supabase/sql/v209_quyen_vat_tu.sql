-- v209 — Vật tư: chỉ người LÊN vật tư mới thấy và ghi được (anh Linh 11/12/2026).
-- "chỉ những ai lên vật tư mới thấy menu vật tư, 2 PGĐ không cần thấy mấy cái đó"
--
-- Lỗ hổng trước v209: chính sách ghi của vpp_dang_ky / vpp_dang_ky_ct chỉ hỏi
-- "cùng khoa với đơn" (khoa_phong_id = khoa_toi()). Nghĩa là BẤT KỲ nhân viên nào trong khoa,
-- gọi thẳng API, cũng tạo/sửa/xoá được đơn vật tư của khoa. Giao diện ẩn nút không đủ.
--
-- Luật mới, một chỗ: duoc_len_vt() = la_tchc() (quản trị, TCHC, người nhập chi phí)
--                                    hoặc cờ nguoi_dung.duoc_nop_don.
-- Khớp với thayVatTu() ở app.js và duocNopDon() ở vpp.js.
-- XEM đơn (SELECT) giữ nguyên: xem_tai_chinh() vẫn cho BGĐ xem số liệu chi tiêu khi cần
-- (qua báo cáo), chỉ là không còn menu.

create or replace function public.duoc_len_vt() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select la_quan_tri or nhap_tc or vai_tro = 'tchc' or coalesce(duoc_nop_don,false)
                   from nd_hien_tai()), false)
$$;
revoke all on function public.duoc_len_vt() from public;
grant execute on function public.duoc_len_vt() to authenticated;

drop policy if exists vpp_dk_them on public.vpp_dang_ky;
create policy vpp_dk_them on public.vpp_dang_ky for insert to authenticated
  with check (duoc_len_vt() and khoa_phong_id = khoa_toi()
              and exists (select 1 from vpp_ky k where k.id = vpp_dang_ky.ky_id and k.trang_thai = 'mo'));

drop policy if exists vpp_dk_sua on public.vpp_dang_ky;
create policy vpp_dk_sua on public.vpp_dang_ky for update to authenticated
  using (la_tchc() or (duoc_len_vt() and khoa_phong_id = khoa_toi() and trang_thai = any (array['nhap','tra_lai'])))
  with check (la_tchc() or (duoc_len_vt() and khoa_phong_id = khoa_toi()));

drop policy if exists vpp_dk_xoa on public.vpp_dang_ky;
create policy vpp_dk_xoa on public.vpp_dang_ky for delete to authenticated
  using (la_tchc() or (duoc_len_vt() and khoa_phong_id = khoa_toi() and trang_thai = any (array['nhap','tra_lai'])));

drop policy if exists vpp_dkct_insert on public.vpp_dang_ky_ct;
create policy vpp_dkct_insert on public.vpp_dang_ky_ct for insert to authenticated
  with check (exists (select 1 from vpp_dang_ky d where d.id = vpp_dang_ky_ct.dang_ky_id
    and (la_tchc() or (duoc_len_vt() and d.khoa_phong_id = khoa_toi() and d.trang_thai = any (array['nhap','tra_lai']))))) ;

drop policy if exists vpp_dkct_update on public.vpp_dang_ky_ct;
create policy vpp_dkct_update on public.vpp_dang_ky_ct for update to authenticated
  using (exists (select 1 from vpp_dang_ky d where d.id = vpp_dang_ky_ct.dang_ky_id
    and (la_tchc() or (duoc_len_vt() and d.khoa_phong_id = khoa_toi() and d.trang_thai = any (array['nhap','tra_lai']))))) 
  with check (exists (select 1 from vpp_dang_ky d where d.id = vpp_dang_ky_ct.dang_ky_id
    and (la_tchc() or (duoc_len_vt() and d.khoa_phong_id = khoa_toi() and d.trang_thai = any (array['nhap','tra_lai']))))) ;

drop policy if exists vpp_dkct_delete on public.vpp_dang_ky_ct;
create policy vpp_dkct_delete on public.vpp_dang_ky_ct for delete to authenticated
  using (exists (select 1 from vpp_dang_ky d where d.id = vpp_dang_ky_ct.dang_ky_id
    and (la_tchc() or (duoc_len_vt() and d.khoa_phong_id = khoa_toi() and d.trang_thai = any (array['nhap','tra_lai']))))) ;

-- Kiểm thử đêm: P11 — mọi chính sách GHI của hai bảng đơn vật tư đều đòi duoc_len_vt()/la_tchc().
create or replace function public.kiem_thu_pq_p11() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce(bool_and(coalesce(qual,'') || coalesce(with_check,'') ~ 'duoc_len_vt\(\)'), false)
    and count(*) = 6
  from pg_policies where schemaname='public' and tablename in ('vpp_dang_ky','vpp_dang_ky_ct')
    and cmd in ('INSERT','UPDATE','DELETE')
$$;
revoke all on function public.kiem_thu_pq_p11() from public, authenticated;

-- Gắn P11 vào kiem_thu_pq() (chèn trước dòng "end" cuối, giữ nguyên P1–P10).
do $$ declare d text; begin
  d := pg_get_functiondef('public.kiem_thu_pq'::regproc);
  if position('P11' in d) = 0 then
    d := regexp_replace(d, 'end\s*\$function\$\s*$',
      E'co := kiem_thu_pq_p11();\n return query select ''P11 Đơn vật tư: chỉ người được lên vật tư mới ghi được'', co, case when co then ''ok'' else ''chính sách ghi vpp_dang_ky/_ct không còn đòi duoc_len_vt()'' end;\nend $function$');
    execute d;
  end if;
end $$;

-- DỮ LIỆU — anh Linh chốt danh sách 11/12/2026 ("danh sách đúng"). Mỗi tên khớp đúng 1 người đang hoạt động.
-- Sau v209 trưởng khoa KHÔNG còn mặc nhiên thấy Vật tư; ai lên vật tư phải được bật cờ.
update public.nguoi_dung set duoc_nop_don = true where hoat_dong and ho_ten in (
  'Nguyễn Thu Hương','Huỳnh Ngọc Như Anh','Dư Ngọc Diệu Anh','Nguyễn Thị Long',
  'Ngô Thị Hải Yến','Nguyễn Kim Ngọc Diệp','Trần Thanh Nam');

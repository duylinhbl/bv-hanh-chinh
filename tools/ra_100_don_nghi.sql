\echo == 1. quy tac RLS don_nghi
select policyname, permissive, cmd, roles, qual from pg_policies where schemaname='public' and tablename='don_nghi';
\echo == 2. quyen cua anh Linh
select n.id, n.chuc_danh_ma, k.ten khoa, c.la_truong_bo_phan, c.la_ban_giam_doc from nguoi_dung n join khoa_phong k on k.id=n.khoa_phong_id left join dm_chuc_danh c on c.ma=n.chuc_danh_ma where n.ho_ten='Bùi Lê Duy Linh' and n.hoat_dong;
select r.quyen_ma, r.duoc_cap, r.khoa_phong_id from nguoi_dung_quyen r join nguoi_dung n on n.id=r.nguoi_dung_id where n.ho_ten='Bùi Lê Duy Linh' and r.ket_thuc_luc is null order by 1;
\echo == 3. tai hien phan 4 (lui het)
begin;
\i :phan123
do $t$
declare v_linh uuid; v_tchc uuid; v_tk record; v_nv uuid; d_nv uuid; d_tk uuid; d_tchc uuid; r record;
begin
  select n.id, n.khoa_phong_id into v_linh, v_tchc from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
   where n.ho_ten = 'Bùi Lê Duy Linh' and k.ten = 'PHÒNG TCHC' and n.hoat_dong and n.auth_id is not null;
  select n.id, n.khoa_phong_id into v_tk from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and n.khoa_phong_id is distinct from v_tchc and la_truong_bo_phan(n.id, n.khoa_phong_id)
     and exists (select 1 from nguoi_dung m where m.khoa_phong_id = n.khoa_phong_id and m.hoat_dong and m.auth_id is not null
                  and not la_truong_bo_phan(m.id, m.khoa_phong_id) and not co_quyen_cua(m.id, 'xem_don_nghi_toan_vien'))
   order by n.ho_ten limit 1;
  select m.id into v_nv from nguoi_dung m where m.khoa_phong_id = v_tk.khoa_phong_id and m.hoat_dong and m.auth_id is not null
     and not la_truong_bo_phan(m.id, m.khoa_phong_id) and not co_quyen_cua(m.id, 'xem_don_nghi_toan_vien') order by m.ho_ten limit 1;
  raise notice 'tk=% khoa=% nv=%', v_tk.id, v_tk.khoa_phong_id, v_nv;
  insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap) values (v_linh, v_tchc, 'phep_nam', current_date, current_date, v_linh) returning id into d_tchc;
  insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap) values (v_nv, v_tk.khoa_phong_id, 'phep_nam', current_date, current_date, v_tk.id) returning id into d_nv;
  insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap) values (v_tk.id, v_tk.khoa_phong_id, 'phep_nam', current_date, current_date, v_tk.id) returning id into d_tk;
  for r in select d.id, case d.id when d_tchc then 'tchc' when d_nv then 'nv' else 'tk' end ten,
      v_linh in (d.nguoi_nghi, d.nguoi_lap) t1,
      (d.khoa_phong_id = v_tchc and (la_truong_bo_phan(v_linh, d.khoa_phong_id) or co_quyen_cua(v_linh, 'dieu_chinh_truc', d.khoa_phong_id))) t2,
      v_linh = any(ds_duyet_don_nghi(d.khoa_phong_id, d.nguoi_nghi)) t3,
      (co_quyen_cua(v_linh, 'xep_lich_truc') and exists (select 1 from don_nghi_ca c where c.don_nghi_id = d.id)) t4,
      co_quyen_cua(v_linh, 'xem_don_nghi_toan_vien') t5,
      (select count(*) from don_nghi_ca c where c.don_nghi_id = d.id) so_ca
    from don_nghi d where d.id in (d_tchc, d_nv, d_tk) loop
    raise notice 'don % : nghi_lap=% khoa=% duyet=% xep_co_ca=% toan_vien=% so_ca=%', r.ten, r.t1, r.t2, r.t3, r.t4, r.t5, r.so_ca;
  end loop;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', (select auth_id from nguoi_dung where id = v_linh), 'role', 'authenticated')::text, true);
  set local role authenticated;
  raise notice 'Linh thay: tchc=% nv=% tk=%', exists(select 1 from don_nghi where id=d_tchc), exists(select 1 from don_nghi where id=d_nv), exists(select 1 from don_nghi where id=d_tk);
end $t$;
rollback;
\echo == 4. trigger tren don_nghi
select tgname, pg_get_triggerdef(t.oid) from pg_trigger t where tgrelid='public.don_nghi'::regclass and not tgisinternal;

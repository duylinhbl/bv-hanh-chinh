-- 3.0.0: HOÀN TÁC GỘP (tự sinh từ khối HOÀN TÁC cuối từng tệp 3.0.0, đúng thứ tự ngược). Một giao dịch:
--   psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_hoan_tac.sql
-- Chỉ dùng TRƯỚC 01/01/2027 00:05 (việc đổi nhân sự chưa chạy). Sau đó: xem 3.0.0_doi_nhan_su.sql mục HOÀN TÁC.
-- Nếu đã chạy 3.0.0_don_bang.sql: chạy tệp này xong mới nạp lại /srv/qlhc/chuyen/300/bang_bo_3012.sql.

set constraints all immediate;
-- ===== 3.0.0_dashboard.sql
drop function if exists public.quan_tri_mo();

-- ===== 3.0.0_doi_nhan_su.sql (trước 01/01 00:05, chưa việc nào chạy)
select cron.unschedule('doi-nhan-su-hen');
drop function public.chay_nhan_su_hen(); drop function public.ap_dung_nhan_su_hen(bigint); drop function public.ghi_loi_nen(text, text);
drop table public.nhan_su_hen;

-- ===== 3.0.0_don_nghi_bgd.sql
do $h$ declare r record; begin
  for r in select dinh_nghia from public.sao_luu_nghi_300 order by id loop execute r.dinh_nghia; end loop; end $h$;
revoke all on function public.ds_duyet_don_nghi(uuid, uuid) from public, anon, authenticated;
alter table public.dm_chuc_danh drop column la_ban_giam_doc;
drop table public.sao_luu_nghi_300;
notify pgrst, 'reload schema';

-- ===== 3.0.0_cham_cong.sql
drop trigger dong_bo_qua_trinh on public.nguoi_dung; drop trigger dong_bo_qua_trinh on public.cham_cong_nguoi;
do $h$ declare r record; begin
  for r in select noi_dung from public.sao_luu_cc_300 where loai = 'ham' loop execute r.noi_dung; end loop;
  update public.dm_ca_cong d set ky_hieu_ma = s.ky_hieu_ma, phien = s.phien, co_bu = s.co_bu, cong_rieng_t7 = s.cong_rieng_t7, cong_rieng_cn = s.cong_rieng_cn
    from jsonb_populate_recordset(null::public.dm_ca_cong, (select noi_dung::jsonb from public.sao_luu_cc_300 where ten = 'dm_ca_cong')) s where s.id = d.id;
  delete from public.dm_nhom_cong_ky_hieu;
  insert into public.dm_nhom_cong_ky_hieu select * from jsonb_populate_recordset(null::public.dm_nhom_cong_ky_hieu, (select noi_dung::jsonb from public.sao_luu_cc_300 where ten = 'dm_nhom_cong_ky_hieu'));
  update public.dm_ky_hieu_cong set cong_le = (select (noi_dung::jsonb->>'cong_le')::numeric from public.sao_luu_cc_300 where ten = 'dm_ky_hieu_cong_tx') where ma = 'Tˣ';
  update public.dm_ky_hieu_cong set cong_thuong = 1 where ma = 'B1/2';
  update public.bang_cong_o set ky_hieu_ma = 'I' where ky_hieu_ma = 'I''';
  delete from public.dm_ky_hieu_cong where ma = 'I''';
end $h$;
alter table public.dm_ca_cong drop column cong_rieng_le; alter table public.dm_nhom_cong drop column bu_ngay_nghi_khong_cong;
drop function public.bang_cong_nhat_ky(uuid); drop function public.bang_cong_lech_ds(date); drop function public.ky_hieu_chan(date, text);
drop function public.nhom_cong_mac_dinh(uuid, uuid); drop function public.thuoc_bang_cong(uuid, uuid, date); drop function public.khoa_cham_cong_ngay(uuid, date);
drop function public.tg_dong_bo_qua_trinh(); drop function public.dong_bo_qua_trinh(uuid);
drop table public.bang_cong_o_nhat_ky; drop table public.qua_trinh_cong_tac; drop function public.tg_qua_trinh_khong_chong(); drop function public.ngay_hieu_luc();
delete from public.bang_cong_o o using public.bang_cong b where b.id = o.bang_cong_id and b.trang_thai = 'dang_cham' and o.nguon = 'tu_dong';
update public.bang_cong_o set cong_rieng = null where nguon = 'tay' and cong_rieng is not null;   -- 3.0.0 đặt số công riêng cho ô tay CN, lễ, B tài xế
insert into public.bang_cong_o select * from jsonb_populate_recordset(null::public.bang_cong_o, (select noi_dung::jsonb from public.sao_luu_cc_300 where ten = 'bang_cong_o_tu_dong'))
  on conflict (bang_cong_id, nguoi_id, ngay) do nothing;
drop table public.sao_luu_cc_300;
notify pgrst, 'reload schema';

-- ===== 3.0.0_khoa_khach.sql
do $h$ declare r record; begin
  for r in select ten, noi_dung from public.sao_luu_300 where loai = 'khach' loop
    if to_regprocedure(r.ten) is not null then execute format('grant execute on function %s to %s', r.ten, case when r.noi_dung = 'true' then 'public' else 'anon' end); end if;
  end loop;
  delete from public.sao_luu_300 where loai = 'khach'; end $h$;

-- ===== 3.0.0_quyen_mot_nguon.sql
set local check_function_bodies = off;
do $h$ begin if to_regtype('public.vai_tro') is null then create type public.vai_tro as enum ('nhan_vien', 'truong_khoa', 'tchc', 'bgd'); end if; end $h$;
alter table public.nguoi_dung add column vai_tro public.vai_tro not null default 'nhan_vien', add column la_quan_tri boolean not null default false,
  add column duoc_xep_lich boolean not null default false, add column nhap_tc boolean not null default false, add column duoc_nop_don boolean not null default false;
alter table public.khoa_phong add column duoc_phat_thong_bao boolean not null default false;
alter table public.dm_quyen drop column nhom;
set constraints all immediate;
update public.nguoi_dung n set vai_tro = (x.v->>'vai_tro')::public.vai_tro, la_quan_tri = (x.v->>'la_quan_tri')::boolean,
  duoc_xep_lich = (x.v->>'duoc_xep_lich')::boolean, nhap_tc = (x.v->>'nhap_tc')::boolean, duoc_nop_don = (x.v->>'duoc_nop_don')::boolean
  from (select ten::uuid id, noi_dung::jsonb v from public.sao_luu_300 where loai = 'cot_cu') x where x.id = n.id;
update public.khoa_phong k set duoc_phat_thong_bao = (x.noi_dung::jsonb->>'duoc_phat_thong_bao')::boolean
  from public.sao_luu_300 x where x.loai = 'co_khoa' and x.ten::uuid = k.id;
do $h$ declare r record; begin
  for r in select noi_dung from public.sao_luu_300 where loai = 'ham' order by (ten ~ '^la_tchc_cua') desc, (ten ~ '^la_tchc') desc loop execute r.noi_dung; end loop;
  for r in select noi_dung::jsonb j from public.sao_luu_300 where loai = 'quy_tac' and to_regclass('public.' || (noi_dung::jsonb->>'bang')) is not null loop
    if r.j->>'qual' is not null then execute format('alter policy %I on public.%I using (%s)', r.j->>'ten', r.j->>'bang', r.j->>'qual'); end if;
    if r.j->>'with_check' is not null then execute format('alter policy %I on public.%I with check (%s)', r.j->>'ten', r.j->>'bang', r.j->>'with_check'); end if;
  end loop; end $h$;
drop function public.ds_co_quyen(text);
revoke all on function public.la_tchc_cua(uuid) from public, anon, authenticated; grant execute on function public.la_tchc_cua(uuid) to service_role;
revoke all on function public._quyen_cu_260(uuid, text) from public, anon, authenticated; grant execute on function public._quyen_cu_260(uuid, text) to service_role;
grant execute on function public.la_tchc() to anon, authenticated, service_role;
delete from public.chuc_danh_quyen;
insert into public.chuc_danh_quyen(chuc_danh_ma, quyen_ma) select split_part(ten, '|', 1), split_part(ten, '|', 2) from public.sao_luu_300 where loai = 'chuc_danh_quyen';
delete from public.nguoi_dung_quyen where id > (select noi_dung::bigint from public.sao_luu_300 where loai = 'nguoi_dung_quyen' and ten = 'max_id');
update public.nguoi_dung_quyen set ket_thuc_luc = null, ghi_chu = nullif(replace(replace(ghi_chu, '; 3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược', ''), '3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược', ''), '')
  where quyen_ma = 'gan_icd' and ghi_chu like '%3.0.0: gán ICD chỉ bs Hoàng và trưởng khoa Dược';
delete from public.dm_quyen where ma = 'duyet_thong_bao';
update public.dm_quyen q set ten = x.j->>'ten', mo_ta = x.j->>'mo_ta' from (select jsonb_array_elements(noi_dung::jsonb) j from public.sao_luu_300 where loai = 'dm_quyen') x where x.j->>'ma' = q.ma;
drop table public.sao_luu_300;

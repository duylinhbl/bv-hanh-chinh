-- 3.0.0: ĐỔI NHÂN SỰ HẸN GIỜ (thay cho bản 2.24.0 đã định). Anh Linh chốt 29/12/2026:
--   Từ 01/01/2027: bs Võ Minh Hoàng phụ trách phòng KHTH (thay Hà Huy Thành); Hà Huy Thành về làm trưởng khoa Dược;
--     Trần Thanh Nam (trưởng khoa Dược) và Trương Xuân Bách nghỉ việc; Nguyễn Thị Kim Ngọc (TCHC) về khoa Ngoại;
--     Nguyễn Thị Hoài Phương (khoa Nội) về phòng TCHC; Trần Thị Quỳnh Anh chấm công cả tháng 1 ở khoa Dược.
--   Từ 04/01/2027: Trần Thị Quỳnh Anh về nhân viên khoa Dược, gỡ quyền soạn văn bản.
--   Quyền: xếp lịch trực Thành → Hoàng; phát thông báo toàn viện Thành → Hoàng (phụ trách KHTH); lập đơn vật tư khoa Dược Nam → Thành;
--     gán ICD Nam → Thành (anh Linh 30/12: chỉ bs Hoàng và trưởng khoa Dược); người nghỉ việc thôi mọi quyền.
--   Giữ nguyên lịch trực đã xếp (ca của bs Hoàng 06, 11, 13/01). Không nhập ngày lễ (chị Hiền nhập).
-- Cách chạy: bảng nhan_su_hen giữ từng việc đổi kèm giờ chạy; pg_cron gọi chay_nhan_su_hen() 5 phút một lần, việc nào tới giờ thì làm
--   (01/01 00:05 và 04/01 00:05 giờ Việt Nam). Mỗi việc ghi kết quả, lỗi việc này không chặn việc khác. Quá trình công tác ghi theo ngày
--   hiệu lực (01/01, 04/01) kể cả khi tác vụ chạy trễ, nên bảng công tháng 12 giữ đủ người, tháng 1 tính từ ngày về khoa mới.
-- Quyền chỉ đổi qua nguoi_dung_quyen (sau 3.0.0_quyen_mot_nguon.sql không còn cột quyền cũ).
-- Chạy SAU 3.0.0_cham_cong.sql (cần quá trình công tác): psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_doi_nhan_su.sql.
-- Phần 3 chạy thử toàn bộ việc trong giao dịch con rồi lùi lại, kiểm kết quả. HOÀN TÁC ở cuối tệp (trước giờ chạy: bỏ hẹn; sau giờ chạy: xem ghi chú).

-- ===== Phần 0: đối chiếu =====
do $k$
declare v text;
begin
  if to_regclass('public.qua_trinh_cong_tac') is null then raise exception 'Chưa chạy 3.0.0_cham_cong.sql. Dừng lại'; end if;
  if to_regclass('public.nhan_su_hen') is not null then raise exception 'Đã có bảng nhan_su_hen: tệp này đã chạy rồi'; end if;
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then raise exception 'Máy chủ chưa có pg_cron. Dừng lại'; end if;
  if exists (select 1 from cron.job where jobname = 'doi-nhan-su-hen') then raise exception 'Đã có tác vụ doi-nhan-su-hen. Dừng lại'; end if;
  select string_agg(t.ten, ', ') into v from (values
    ('662ae74e-c320-4d1b-aac5-3873037d6d97'::uuid, 'Võ Minh Hoàng', 'KHOA KHÁM BỆNH', 'nhan_vien'),
    ('55a8c89e-36ec-463c-bf39-98e06b2cc3cb', 'Hà Huy Thành', 'PHÒNG KHTH', 'truong_phong'),
    ('a61c973a-ca20-44d6-bb1c-9098989153f1', 'Trần Thanh Nam', 'KHOA DƯỢC', 'truong_khoa'),
    ('3fa46dcf-b537-49a1-ae55-b6f6319815da', 'Trương Xuân Bách', 'KHOA DƯỢC', 'nhan_vien'),
    ('e19541ff-e2dd-4385-bcbb-7a2b81fc0b59', 'Nguyễn Thị Kim Ngọc', 'PHÒNG TCHC', 'nhan_vien'),
    ('ef4d1bf4-86a7-42ff-9cdc-03fd7f6b4b7c', 'Nguyễn Thị Hoài Phương', 'KHOA NỘI', 'nhan_vien'),
    ('a4086cb3-d04b-490b-9a3f-f9933482f59b', 'Trần Thị Quỳnh Anh', 'PHÒNG KHTH', 'nhan_vien')
  ) t(id, ten, khoa, chuc_danh)
  where not exists (select 1 from nguoi_dung n join khoa_phong k on k.id = n.khoa_phong_id
                     where n.id = t.id and n.ho_ten = t.ten and n.hoat_dong and k.ten = t.khoa and n.chuc_danh_ma = t.chuc_danh);
  if v is not null then raise exception 'Người khác với dữ liệu đọc ngày 30/12 (tên, khoa, chức danh, còn làm việc): %. Dừng lại', v; end if;
  select string_agg(m, ', ') into v from unnest(array['xep_lich_truc', 'phat_tb_toan_vien', 'gan_icd', 'lap_don_vat_tu', 'soan_van_ban']) m
   where not exists (select 1 from dm_quyen q where q.ma = m);
  if v is not null then raise exception 'Thiếu quyền trong danh mục: %', v; end if;
  select string_agg(t.ten, ', ') into v from (values ('KHOA DƯỢC'), ('PHÒNG KHTH'), ('PHÒNG TCHC'), ('KHOA NGOẠI')) t(ten)
   where (select count(*) from khoa_phong k where k.ten = t.ten) <> 1;
  if v is not null then raise exception 'Không xác định đúng khoa/phòng: %', v; end if;
  if not exists (select 1 from dm_chuc_danh where ma = 'phu_trach_phong' and la_truong_bo_phan)
     or not exists (select 1 from dm_chuc_danh where ma = 'truong_khoa' and la_truong_bo_phan) then raise exception 'Thiếu chức danh phụ trách phòng, trưởng khoa'; end if;
end $k$;

-- ===== Phần 1: bảng việc hẹn giờ, hàm chạy =====
create table public.nhan_su_hen (
  id bigint generated always as identity primary key,
  hieu_luc date not null,                 -- ngày hiệu lực (ghi quá trình công tác từ ngày này)
  chay_tu timestamptz not null,           -- từ lúc này tác vụ mới làm
  nguoi_id uuid not null references public.nguoi_dung(id),
  khoa_phong_id uuid references public.khoa_phong(id),        -- đổi khoa/phòng
  chuc_danh_ma text references public.dm_chuc_danh(ma),        -- đổi chức danh
  khoa_cham_cong_id uuid references public.khoa_phong(id),    -- chấm công ở khoa/phòng khác khoa đang ở
  bo_khoa_cham_cong boolean not null default false,           -- thôi chấm công ở khoa khác (về chấm theo khoa đang ở)
  nghi_viec boolean not null default false,                   -- thôi làm việc: khoá tài khoản, thôi mọi quyền
  thu_quyen text[] not null default '{}',                     -- thôi các quyền này (mọi khoa)
  cap_quyen jsonb not null default '[]',                      -- [{ma, khoa_phong_id}] cấp thêm
  ghi_chu text not null,
  da_chay_luc timestamptz,
  ket_qua text,
  tao_luc timestamptz not null default now());
create index nhan_su_hen_nguoi on public.nhan_su_hen(nguoi_id);                  -- kiem_thu A7: khoá ngoại có index
create index nhan_su_hen_khoa on public.nhan_su_hen(khoa_phong_id);
create index nhan_su_hen_chuc_danh on public.nhan_su_hen(chuc_danh_ma);
create index nhan_su_hen_khoa_cc on public.nhan_su_hen(khoa_cham_cong_id);
alter table public.nhan_su_hen enable row level security;
revoke all on public.nhan_su_hen from public, anon, authenticated;
comment on table public.nhan_su_hen is '3.0.0: đổi nhân sự hẹn giờ (khoa, chức danh, nghỉ việc, quyền). pg_cron doi-nhan-su-hen 5 phút một lần.';

create or replace function public.ap_dung_nhan_su_hen(p_id bigint) returns text language plpgsql security definer set search_path to 'public' as $f$
declare h nhan_su_hen%rowtype; v_ghi text; n_thu int := 0; n_cap int := 0; r jsonb;
begin
  select * into h from nhan_su_hen where id = p_id for update;
  if h.da_chay_luc is not null then return h.ket_qua; end if;
  v_ghi := '3.0.0 hẹn ' || to_char(h.hieu_luc, 'DD/MM/YYYY') || ': ' || h.ghi_chu;
  perform set_config('qlhc.ngay_hieu_luc', h.hieu_luc::text, true);
  if h.nghi_viec then
    update nguoi_dung_quyen set ket_thuc_luc = now(), ghi_chu = coalesce(ghi_chu || '; ', '') || v_ghi
     where nguoi_dung_id = h.nguoi_id and ket_thuc_luc is null;
    get diagnostics n_thu = row_count;
    update nguoi_dung set hoat_dong = false where id = h.nguoi_id;
  elsif cardinality(h.thu_quyen) > 0 then
    update nguoi_dung_quyen set ket_thuc_luc = now(), ghi_chu = coalesce(ghi_chu || '; ', '') || v_ghi
     where nguoi_dung_id = h.nguoi_id and quyen_ma = any(h.thu_quyen) and duoc_cap and ket_thuc_luc is null;
    get diagnostics n_thu = row_count;
  end if;
  if h.khoa_phong_id is not null then update nguoi_dung set khoa_phong_id = h.khoa_phong_id where id = h.nguoi_id; end if;
  if h.chuc_danh_ma is not null then update nguoi_dung set chuc_danh_ma = h.chuc_danh_ma where id = h.nguoi_id; end if;
  if h.khoa_cham_cong_id is not null then
    insert into cham_cong_nguoi(nguoi_id, nhom_cong_ma, khoa_cham_cong_id)
    values (h.nguoi_id, nhom_cong_mac_dinh(h.nguoi_id, h.khoa_cham_cong_id), h.khoa_cham_cong_id)
    on conflict (nguoi_id) do update set khoa_cham_cong_id = excluded.khoa_cham_cong_id, sua_luc = now();
  end if;
  if h.bo_khoa_cham_cong then
    update cham_cong_nguoi set khoa_cham_cong_id = null, sua_luc = now() where nguoi_id = h.nguoi_id;
  end if;
  for r in select * from jsonb_array_elements(h.cap_quyen) loop
    if not exists (select 1 from nguoi_dung_quyen q where q.nguoi_dung_id = h.nguoi_id and q.quyen_ma = r->>'ma' and q.duoc_cap
                    and q.ket_thuc_luc is null and q.khoa_phong_id is not distinct from nullif(r->>'khoa_phong_id', '')::uuid) then
      insert into nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, khoa_phong_id, ghi_chu)
      values (h.nguoi_id, r->>'ma', true, nullif(r->>'khoa_phong_id', '')::uuid, v_ghi);
      n_cap := n_cap + 1;
    end if;
  end loop;
  perform set_config('qlhc.ngay_hieu_luc', '', true);
  update nhan_su_hen set da_chay_luc = now(), ket_qua = format('Đã làm: thôi %s quyền, cấp %s quyền', n_thu, n_cap) where id = p_id;
  return format('Đã làm: thôi %s quyền, cấp %s quyền', n_thu, n_cap);
end $f$;
revoke all on function public.ap_dung_nhan_su_hen(bigint) from public, anon, authenticated;

-- pg_cron gọi: làm các việc tới giờ, mỗi việc một giao dịch con.
create or replace function public.chay_nhan_su_hen() returns int language plpgsql security definer set search_path to 'public' as $f$
declare r record; n int := 0;
begin
  for r in select id from nhan_su_hen where da_chay_luc is null and chay_tu <= now() order by chay_tu, id loop
    begin
      perform ap_dung_nhan_su_hen(r.id); n := n + 1;
    exception when others then
      update nhan_su_hen set ket_qua = 'Lỗi ' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') || ': ' || sqlerrm where id = r.id;
      perform ghi_loi_nen('chay_nhan_su_hen', 'Việc ' || r.id || ': ' || sqlerrm);
    end;
  end loop;
  return n;
end $f$;
revoke all on function public.chay_nhan_su_hen() from public, anon, authenticated;

-- Ghi lỗi chạy nền vào loi_app để canh lỗi thấy được (không có thì bỏ qua).
create or replace function public.ghi_loi_nen(p_nguon text, p_loi text) returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  begin
    execute 'select public.ghi_loi(p_chu_ky => $1, p_thong_diep => $2, p_chi_tiet => '''', p_ver => ''3.0.0'', p_man_hinh => $3, p_thao_tac => ''chạy nền'', p_ua => '''')'
      using left(p_nguon || ': ' || p_loi, 120), left(p_loi, 300), p_nguon;
  exception when others then null;
  end;
end $f$;
revoke all on function public.ghi_loi_nen(text, text) from public, anon, authenticated;

-- ===== Phần 2: các việc anh Linh đã chốt =====
insert into public.nhan_su_hen(hieu_luc, chay_tu, nguoi_id, khoa_phong_id, chuc_danh_ma, khoa_cham_cong_id, bo_khoa_cham_cong, nghi_viec, thu_quyen, cap_quyen, ghi_chu)
select h.hieu_luc, (h.hieu_luc + time '00:05') at time zone 'Asia/Ho_Chi_Minh', h.nguoi_id,
       (select id from khoa_phong where ten = h.khoa), h.chuc_danh, (select id from khoa_phong where ten = h.khoa_cc), h.bo_cc, h.nghi, h.thu,
       coalesce((select jsonb_agg(jsonb_build_object('ma', c.ma, 'khoa_phong_id', (select id from khoa_phong where ten = c.khoa))) from jsonb_to_recordset(h.cap) c(ma text, khoa text)), '[]'),
       h.ghi_chu
  from (values
    (date '2027-01-01', '662ae74e-c320-4d1b-aac5-3873037d6d97'::uuid, 'PHÒNG KHTH', 'phu_trach_phong', null::text, false, false, '{}'::text[],
       '[{"ma": "xep_lich_truc"}, {"ma": "phat_tb_toan_vien"}]'::jsonb, 'bs Võ Minh Hoàng phụ trách phòng KHTH'),
    (date '2027-01-01', '55a8c89e-36ec-463c-bf39-98e06b2cc3cb', 'KHOA DƯỢC', 'truong_khoa', null, false, false, '{xep_lich_truc,phat_tb_toan_vien}',
       '[{"ma": "gan_icd"}, {"ma": "lap_don_vat_tu", "khoa": "KHOA DƯỢC"}]', 'Hà Huy Thành về làm trưởng khoa Dược'),
    (date '2027-01-01', 'a61c973a-ca20-44d6-bb1c-9098989153f1', null, null, null, false, true, '{}', '[]', 'Trần Thanh Nam nghỉ việc'),
    (date '2027-01-01', '3fa46dcf-b537-49a1-ae55-b6f6319815da', null, null, null, false, true, '{}', '[]', 'Trương Xuân Bách nghỉ việc'),
    (date '2027-01-01', 'e19541ff-e2dd-4385-bcbb-7a2b81fc0b59', 'KHOA NGOẠI', null, null, false, false, '{}', '[]', 'Nguyễn Thị Kim Ngọc về khoa Ngoại'),
    (date '2027-01-01', 'ef4d1bf4-86a7-42ff-9cdc-03fd7f6b4b7c', 'PHÒNG TCHC', null, null, false, false, '{}', '[]', 'Nguyễn Thị Hoài Phương về phòng TCHC'),
    (date '2027-01-01', 'a4086cb3-d04b-490b-9a3f-f9933482f59b', null, null, 'KHOA DƯỢC', false, false, '{}', '[]', 'Trần Thị Quỳnh Anh chấm công tháng 1 ở khoa Dược'),
    (date '2027-01-04', 'a4086cb3-d04b-490b-9a3f-f9933482f59b', 'KHOA DƯỢC', 'nhan_vien', null, true, false, '{soan_van_ban}', '[]',
       'Trần Thị Quỳnh Anh về nhân viên khoa Dược, thôi soạn văn bản')
  ) h(hieu_luc, nguoi_id, khoa, chuc_danh, khoa_cc, bo_cc, nghi, thu, cap, ghi_chu);

-- ===== Phần 3: chạy thử toàn bộ rồi lùi lại =====
do $k$
declare v_hoang uuid := '662ae74e-c320-4d1b-aac5-3873037d6d97'; v_thanh uuid := '55a8c89e-36ec-463c-bf39-98e06b2cc3cb';
  v_nam uuid := 'a61c973a-ca20-44d6-bb1c-9098989153f1'; v_qa uuid := 'a4086cb3-d04b-490b-9a3f-f9933482f59b';
  v_duoc uuid := (select id from khoa_phong where ten = 'KHOA DƯỢC'); v_khth uuid := (select id from khoa_phong where ten = 'PHÒNG KHTH');
  v_ca int := (select count(*) from lich_truc where nguoi_id = v_hoang and ngay >= '2027-01-01'); v_loi text := '';
begin
  begin
    perform ap_dung_nhan_su_hen(id) from nhan_su_hen order by chay_tu, id;
    if (select count(*) from nhan_su_hen where da_chay_luc is null) > 0 then v_loi := v_loi || 'còn việc chưa làm; '; end if;
    if not exists (select 1 from nguoi_dung where id = v_hoang and khoa_phong_id = v_khth and chuc_danh_ma = 'phu_trach_phong') then v_loi := v_loi || 'Hoàng chưa phụ trách KHTH; '; end if;
    if not (co_quyen_cua(v_hoang, 'xep_lich_truc') and co_quyen_cua(v_hoang, 'phat_tb_toan_vien') and co_quyen_cua(v_hoang, 'gan_icd')) then v_loi := v_loi || 'Hoàng thiếu quyền; '; end if;
    if co_quyen_cua(v_thanh, 'xep_lich_truc') or co_quyen_cua(v_thanh, 'phat_tb_toan_vien') then v_loi := v_loi || 'Thành còn quyền KHTH; '; end if;
    if not (co_quyen_cua(v_thanh, 'gan_icd') and co_quyen_cua(v_thanh, 'lap_don_vat_tu', v_duoc) and la_truong_bo_phan(v_thanh, v_duoc)) then v_loi := v_loi || 'Thành thiếu quyền trưởng khoa Dược; '; end if;
    if exists (select 1 from nguoi_dung where id in (v_nam, '3fa46dcf-b537-49a1-ae55-b6f6319815da') and hoat_dong) then v_loi := v_loi || 'Nam, Bách còn làm việc; '; end if;
    if exists (select 1 from nguoi_dung_quyen where nguoi_dung_id in (v_nam, '3fa46dcf-b537-49a1-ae55-b6f6319815da') and ket_thuc_luc is null) then v_loi := v_loi || 'Nam, Bách còn quyền; '; end if;
    if co_quyen_cua(v_qa, 'soan_van_ban') or not co_quyen_cua(v_qa, 'lap_don_vat_tu', v_duoc) or not co_quyen_cua(v_qa, 'cham_cong', v_duoc)
       or not exists (select 1 from nguoi_dung where id = v_qa and khoa_phong_id = v_duoc) then v_loi := v_loi || 'Quỳnh Anh sai; '; end if;
    -- Quá trình công tác theo ngày hiệu lực
    if not exists (select 1 from qua_trinh_cong_tac where nguoi_id = v_thanh and khoa_phong_id = v_khth and den_ngay = '2026-12-31')
       or not exists (select 1 from qua_trinh_cong_tac where nguoi_id = v_thanh and khoa_phong_id = v_duoc and tu_ngay = '2027-01-01' and den_ngay is null) then v_loi := v_loi || 'quá trình Thành sai; '; end if;
    if not exists (select 1 from qua_trinh_cong_tac where nguoi_id = v_nam and den_ngay = '2026-12-31')
       or exists (select 1 from qua_trinh_cong_tac where nguoi_id = v_nam and den_ngay is null) then v_loi := v_loi || 'quá trình Nam sai; '; end if;
    if not exists (select 1 from qua_trinh_cong_tac where nguoi_id = v_qa and khoa_phong_id = v_duoc and tu_ngay = '2027-01-01' and den_ngay is null)
       or (select count(*) from qua_trinh_cong_tac where nguoi_id = v_qa and tu_ngay >= '2027-01-01') <> 1 then v_loi := v_loi || 'quá trình Quỳnh Anh sai; '; end if;
    if not thuoc_bang_cong(v_thanh, v_khth, '2026-12-01') or thuoc_bang_cong(v_thanh, v_khth, '2027-01-01') or not thuoc_bang_cong(v_nam, v_duoc, '2026-12-01')
      then v_loi := v_loi || 'người của bảng công sai; '; end if;
    if (select count(*) from lich_truc where nguoi_id = v_hoang and ngay >= '2027-01-01') <> v_ca then v_loi := v_loi || 'lịch trực bs Hoàng đổi; '; end if;
    raise exception using errcode = 'QL300', message = v_loi;
  exception when sqlstate 'QL300' then
    v_loi := sqlerrm;
  end;
  if v_loi <> '' then raise exception '3.0.0 đổi nhân sự, chạy thử sai: %', v_loi; end if;
  if exists (select 1 from nhan_su_hen where da_chay_luc is not null) then raise exception 'Chạy thử chưa lùi lại'; end if;
  raise notice '3.0.0 đổi nhân sự: chạy thử 8 việc đạt, đã lùi lại; hẹn chạy 01/01/2027 00:05 và 04/01/2027 00:05 (giờ Việt Nam)';
end $k$;

-- ===== Phần 4: hẹn giờ (pg_cron giờ GMT; 5 phút một lần, việc chưa tới giờ thì bỏ qua) =====
select cron.schedule('doi-nhan-su-hen', '*/5 * * * *', 'select public.chay_nhan_su_hen()');
do $k$ begin
  if not exists (select 1 from cron.job where jobname = 'doi-nhan-su-hen' and active) then raise exception 'Chưa đặt được tác vụ hẹn giờ'; end if;
end $k$;

-- ===== HOÀN TÁC =====
-- Trước 01/01/2027 00:05 (chưa việc nào chạy): bỏ "-- " đầu dòng, chạy một giao dịch.
-- select cron.unschedule('doi-nhan-su-hen');
-- drop function public.chay_nhan_su_hen(); drop function public.ap_dung_nhan_su_hen(bigint); drop function public.ghi_loi_nen(text, text);
-- drop table public.nhan_su_hen;
-- Sau khi đã chạy: không hoàn tác tự động. Xem select * from nhan_su_hen (việc nào đã làm, kết quả); khoa, chức danh, quyền sửa ở màn Tài khoản;
-- quyền đã thôi có ghi chú '3.0.0 hẹn ...' trên nguoi_dung_quyen (đặt lại ket_thuc_luc = null nếu cần).

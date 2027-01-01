-- 1.1.0: BÁO CÁO CÔNG TÁC THÁNG GỬI CÔNG TY TRONG APP (anh Linh 01/01/2027: "đưa báo cáo tháng vào app qlhc luôn").
-- Thay lịch chạy ngoài app (đọc bản cloud cũ). Chức năng nền bao-cao-thang soạn Word từ Lịch công tác và gửi như báo cáo tuần.
--   1. bc_thang_log: nhật ký mỗi lần gửi (kỳ = ngày 01 của tháng báo cáo), lưu các dòng công tác, kế hoạch đã gửi
--      để tháng sau mang sang những việc kế hoạch chưa làm (luật anh Linh 04/12/2026).
--   2. bc_thang_bo: dòng chuyển tiếp quản trị đã bỏ cho một kỳ (Quản trị > Báo cáo).
--   3. Ghi sẵn kỳ 11/2026 (anh Linh gửi tay 04/12/2026) để kỳ 12/2026 mang sang kế hoạch chưa làm;
--      kỳ 12/2026 bỏ sẵn dòng KSK DN tư nhân (anh Linh 01/01/2027), chỉ mang sang dòng đổi giấy phép.
--   4. Lịch chạy 08:45 và 09:15 giờ VN mỗi ngày (01:45, 02:15 GMT); chức năng nền tự xét ngày gửi.
--   5. quan_tri_mo(): thêm lần gửi báo cáo tháng gần nhất.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 1.1.0_bao_cao_thang.sql. HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$ begin
  if to_regclass('public.bc_thang_log') is not null or to_regclass('public.bc_thang_bo') is not null then raise exception 'Đã có bc_thang_log/bc_thang_bo: tệp này đã chạy rồi'; end if;
  if exists (select 1 from cron.job where jobname in ('bao-cao-thang', 'bao-cao-thang-thu-lai')) then raise exception 'Đã có lịch bao-cao-thang. Dừng lại'; end if;
  if not exists (select 1 from cron.job where jobname = 'bao-cao-tuan' and command like '%http://api-gw:8000/functions/v1/bao-cao-tuan%') then
    raise exception 'Lịch bao-cao-tuan khác bản đã rà (đường gọi chức năng nền). Dừng lại'; end if;
  if position($s$'so_bang', (select count(*) from pg_tables where schemaname = 'public'))$s$ in pg_get_functiondef('public.quan_tri_mo()'::regprocedure)) = 0
    then raise exception 'quan_tri_mo khác bản đã rà. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: bảng =====
create table public.bc_thang_log (
  id bigint generated always as identity primary key,
  ky date not null check (extract(day from ky) = 1),
  luc timestamptz not null default now(),
  nguon text not null,
  ok boolean not null default false,
  dry boolean not null default false,
  thu boolean not null default false,
  so_viec integer,
  cong_viec jsonb,
  ke_hoach jsonb,
  ten_file text,
  loi text
);
comment on table public.bc_thang_log is 'Nhật ký gửi báo cáo công tác tháng cho Công ty (chức năng nền bao-cao-thang). ky = ngày 01 của tháng báo cáo';
create index bc_thang_log_ky_idx on public.bc_thang_log(ky, luc desc);
alter table public.bc_thang_log enable row level security;
create policy bctl_xem on public.bc_thang_log for select to authenticated using (coalesce((select co_quyen('quan_tri')), false));
revoke all on public.bc_thang_log from public, anon;
grant select on public.bc_thang_log to authenticated;

create table public.bc_thang_bo (
  ky date not null check (extract(day from ky) = 1),
  dong text not null check (length(trim(dong)) between 1 and 500),
  nguoi_bo uuid not null references public.nguoi_dung(id),
  bo_luc timestamptz not null default now(),
  primary key (ky, dong)
);
comment on table public.bc_thang_bo is 'Dòng kế hoạch chuyển tiếp mà quản trị bỏ, không đưa vào báo cáo tháng của kỳ ky';
create index bc_thang_bo_nguoi_bo_idx on public.bc_thang_bo(nguoi_bo);
alter table public.bc_thang_bo enable row level security;
create policy bctb_xem on public.bc_thang_bo for select to authenticated using (coalesce((select co_quyen('quan_tri')), false));
revoke all on public.bc_thang_bo from public, anon, authenticated;
grant select on public.bc_thang_bo to authenticated;

-- Bỏ / lấy lại một dòng chuyển tiếp. Một đường ghi, tự kiểm quyền quản trị.
create function public.bc_thang_bo_dong(p_ky date, p_dong text, p_bo boolean) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare v_toi nguoi_dung := nd_hien_tai();
begin
  if v_toi.id is null or not co_quyen('quan_tri') then raise exception 'Chức năng dành cho quản trị' using errcode = '42501'; end if;
  if p_ky is null or extract(day from p_ky) <> 1 or coalesce(trim(p_dong), '') = '' then raise exception 'Thiếu kỳ hoặc nội dung'; end if;
  if p_bo then
    insert into bc_thang_bo(ky, dong, nguoi_bo) values (p_ky, trim(p_dong), v_toi.id) on conflict (ky, dong) do nothing;
  else
    delete from bc_thang_bo where ky = p_ky and dong = trim(p_dong);
  end if;
end $f$;
comment on function public.bc_thang_bo_dong(date, text, boolean) is 'security definer: bảng bc_thang_bo không cho ghi thẳng; hàm tự kiểm quyền quản trị';
revoke all on function public.bc_thang_bo_dong(date, text, boolean) from public, anon;
grant execute on function public.bc_thang_bo_dong(date, text, boolean) to authenticated;

-- ===== Phần 2: kỳ 11/2026 anh Linh gửi tay ngày 04/12/2026 (kế hoạch tháng 12 để kỳ 12 mang sang) =====
insert into public.bc_thang_log(ky, luc, nguon, ok, dry, thu, so_viec, ke_hoach, ten_file)
values ('2026-11-01', '2026-12-04 15:00:12+07', 'gui tay', true, false, false, 14, jsonb_build_array(
  '- Duy trì công tác tiếp nhận cấp cứu, khám chữa bệnh.',
  '- Tiếp tục thực hiện thay đổi giấy phép hoạt động chuyển đổi mô hình 100 giường sang 60 giường.',
  '- Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng.',
  '- Thực hiện khám sức khỏe định kỳ lần 2 Công ty Cổ phần Cao su Bà Rịa.'), 'Báo cáo công tác tháng 11 - BVĐK.docx');

-- Kỳ 12/2026 chỉ mang sang dòng đổi giấy phép; bỏ dòng KSK DN tư nhân (anh Linh 01/01/2027: "mang cái dòng đổi gphđ thôi, ksk từ từ đi, mùa này hết khám rồi").
do $b$ declare v_id uuid; v_n int; begin
  select count(*), min(id::text)::uuid into v_n, v_id from nguoi_dung where ho_ten = 'Bùi Lê Duy Linh' and hoat_dong;
  if v_n <> 1 then raise exception 'Không thấy đúng 1 người Bùi Lê Duy Linh (%). Dừng lại', v_n; end if;
  insert into public.bc_thang_bo(ky, dong, nguoi_bo, bo_luc) values ('2026-12-01', '- Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng.', v_id, '2027-01-01 21:43:47+07');
end $b$;

-- ===== Phần 3: lịch chạy =====
select cron.schedule('bao-cao-thang', '45 1 * * *', $c$select net.http_post(url:='http://api-gw:8000/functions/v1/bao-cao-thang', headers:=jsonb_build_object('Content-Type','application/json','x-push-key',(select v from public.bi_mat where k='push_key')), body:='{}'::jsonb, timeout_milliseconds:=120000)$c$);
select cron.schedule('bao-cao-thang-thu-lai', '15 2 * * *', $c$select net.http_post(url:='http://api-gw:8000/functions/v1/bao-cao-thang', headers:=jsonb_build_object('Content-Type','application/json','x-push-key',(select v from public.bi_mat where k='push_key')), body:='{}'::jsonb, timeout_milliseconds:=120000)$c$);

-- ===== Phần 4: bảng điều khiển =====
create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $t$;
select pg_temp._thay('public.quan_tri_mo()'::regprocedure,
  $s$'so_bang', (select count(*) from pg_tables where schemaname = 'public'))$s$,
  $s$'bao_cao_thang', (select to_jsonb(b) from (select ky, luc, ok, so_viec, loi from bc_thang_log where not dry and not thu order by luc desc limit 1) b),
    'so_bang', (select count(*) from pg_tables where schemaname = 'public'))$s$);

-- ===== Phần 5: tự kiểm (lỗi thì cả tệp lùi) =====
do $t$ declare v_n int; begin
  select count(*) into v_n from cron.job where jobname in ('bao-cao-thang', 'bao-cao-thang-thu-lai');
  if v_n <> 2 then raise exception 'Tự kiểm: thiếu lịch chạy bao-cao-thang (%)', v_n; end if;
  if position('bao_cao_thang' in pg_get_functiondef('public.quan_tri_mo()'::regprocedure)) = 0 then raise exception 'Tự kiểm: quan_tri_mo chưa có bao_cao_thang'; end if;
  if (select jsonb_array_length(ke_hoach) from bc_thang_log where ky = '2026-11-01') <> 4 then raise exception 'Tự kiểm: kỳ 11/2026 chưa ghi đủ kế hoạch'; end if;
  if (select count(*) from bc_thang_bo where ky = '2026-12-01') <> 1 then raise exception 'Tự kiểm: chưa bỏ dòng KSK DN tư nhân kỳ 12/2026'; end if;
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- select cron.unschedule('bao-cao-thang'); select cron.unschedule('bao-cao-thang-thu-lai');
-- create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
-- declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
-- begin if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay'; end if; execute replace(v_d, p_cu, p_moi); end $t$;
-- select pg_temp._thay('public.quan_tri_mo()'::regprocedure,
--   $s$'bao_cao_thang', (select to_jsonb(b) from (select ky, luc, ok, so_viec, loi from bc_thang_log where not dry and not thu order by luc desc limit 1) b),
--     'so_bang'$s$, $s$'so_bang'$s$);
-- drop function public.bc_thang_bo_dong(date, text, boolean);
-- drop table public.bc_thang_bo; drop table public.bc_thang_log;

-- 1.0.2: QUYỀN XEM/GHI (RLS) TÍNH MỘT LẦN MỖI CÂU HỎI, KHÔNG TÍNH LẠI TỪNG DÒNG. Số liệu máy chủ 02/01/2027 (tools/doc_102.sh):
-- vat_tu_mo() trung bình 1.027 ms, đọc lich_truc 336 ms; nguoi_dung bị quét 6,7 triệu lượt, nguoi_dung_quyen 6,3 triệu.
-- Lý do: luật xem của nhiều bảng gọi thẳng co_quyen('…'), duoc_xep(), khoa_vat_tu()… nên CSDL gọi lại hàm cho từng dòng
-- (mỗi lượt gọi lại đọc nguoi_dung, nguoi_dung_quyen, chuc_danh_quyen, dm_quyen).
-- Sửa: bọc các lời gọi KHÔNG phụ thuộc dòng thành ( SELECT public.f(...) AS w ): CSDL tính 1 lần cho cả câu hỏi. Kết quả y hệt
-- (các hàm đều STABLE, đọc người đang đăng nhập), chỉ nhanh hơn. Lời gọi có cột của dòng (vd co_quyen('…', khoa_phong_id)) giữ nguyên.
-- Thêm: dời giờ 3 tác vụ định kỳ lệch nhau để không khởi động cùng phút (02/01 14:30 cả 4 tác vụ lỗi "job startup timeout").
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 1.0.2_rls_nhanh.sql. HOÀN TÁC ở cuối tệp.

-- Đọc luật với search_path rỗng để tên hàm luôn có "public." (pg_policies viết gọn tên khi public nằm trong search_path).
set local search_path = '';

do $k$ begin
  if to_regclass('public.sao_luu_102_pol') is not null then raise exception 'Đã có sao_luu_102_pol: tệp này đã chạy rồi'; end if;
end $k$;

-- ===== Phần 1: sao lưu luật và lịch =====
create table public.sao_luu_102_pol (bang text not null, ten text not null, qual text, with_check text, primary key (bang, ten));
alter table public.sao_luu_102_pol enable row level security;
revoke all on public.sao_luu_102_pol from public, anon, authenticated;
insert into public.sao_luu_102_pol select tablename, policyname, qual, with_check from pg_policies where schemaname = 'public';

create table public.sao_luu_102_cron (jobname text primary key, schedule text not null);
alter table public.sao_luu_102_cron enable row level security;
revoke all on public.sao_luu_102_cron from public, anon, authenticated;
insert into public.sao_luu_102_cron select jobname, schedule from cron.job where jobname in ('nhac-lich-ct', 'nhac-han-viec', 'kh-dong-bo');

-- ===== Phần 2: bọc lời gọi hàm không phụ thuộc dòng =====
-- Mẫu: public.co_quyen('ma'::text) hoặc public.<hàm không đối số>() đứng trần (không đứng sau SELECT / FROM).
create function pg_temp._boc(p text) returns text language sql immutable as $f$
  select regexp_replace(p,
    '(?<!SELECT |FROM )public\.(co_quyen\(''[a-z_]+''::text\)|(duoc_xep|khoa_vat_tu|duoc_len_vt|duoc_gan_icd|xem_tai_chinh|la_toan_vien|duoc_dung_dm_vb|duoc_phat)\(\))',
    '( SELECT public.\1 AS w)', 'g')
$f$;
do $b$ declare r record; v_q text; v_c text; v_n int := 0; begin
  for r in select * from public.sao_luu_102_pol loop
    v_q := pg_temp._boc(r.qual); v_c := pg_temp._boc(r.with_check);
    if v_q is distinct from r.qual then
      execute format('alter policy %I on public.%I using (%s)', r.ten, r.bang, v_q); end if;
    if v_c is distinct from r.with_check then
      execute format('alter policy %I on public.%I with check (%s)', r.ten, r.bang, v_c); end if;
    if v_q is distinct from r.qual or v_c is distinct from r.with_check then v_n := v_n + 1; end if;
  end loop;
  raise notice '1.0.2 đã bọc lời gọi ở % luật', v_n;
  if v_n < 40 then raise exception 'sai: chỉ bọc được % luật (máy chủ 02/01 có khoảng 70)', v_n; end if;
end $b$;

-- ===== Phần 3: lịch tác vụ lệch phút =====
select cron.alter_job(jobid, schedule := case jobname when 'nhac-lich-ct' then '1-59/5 * * * *'
                                                      when 'nhac-han-viec' then '2-59/10 * * * *'
                                                      when 'kh-dong-bo' then '7-59/15 23,0-12 * * *' end)
from cron.job where jobname in ('nhac-lich-ct', 'nhac-han-viec', 'kh-dong-bo');

-- ===== Phần 4: kiểm =====
do $t$ declare v_con int; v_so int; v_cu int; begin
  select count(*) into v_con from pg_policies where schemaname = 'public'
    and (coalesce(qual, '') ~ '(?<!SELECT |FROM )public\.(co_quyen\(''[a-z_]+''::text\)|(duoc_xep|khoa_vat_tu|duoc_len_vt|duoc_gan_icd|xem_tai_chinh|la_toan_vien|duoc_dung_dm_vb|duoc_phat)\(\))'
      or coalesce(with_check, '') ~ '(?<!SELECT |FROM )public\.(co_quyen\(''[a-z_]+''::text\)|(duoc_xep|khoa_vat_tu|duoc_len_vt|duoc_gan_icd|xem_tai_chinh|la_toan_vien|duoc_dung_dm_vb|duoc_phat)\(\))');
  if v_con > 0 then raise exception 'sai: còn % luật gọi hàm từng dòng', v_con; end if;
  select count(*) into v_so from pg_policies where schemaname = 'public';
  select count(*) into v_cu from public.sao_luu_102_pol;
  if v_so <> v_cu then raise exception 'sai: số luật đổi % → %', v_cu, v_so; end if;
  if exists (select 1 from pg_policies p join public.sao_luu_102_pol s on s.bang = p.tablename and s.ten = p.policyname
             where p.schemaname = 'public' and (p.qual is null) <> (s.qual is null)) then raise exception 'sai: luật mất/thêm USING'; end if;
  if (select count(*) from cron.job where jobname in ('nhac-lich-ct', 'nhac-han-viec', 'kh-dong-bo')
      and schedule in ('1-59/5 * * * *', '2-59/10 * * * *', '7-59/15 23,0-12 * * *')) <> (select count(*) from public.sao_luu_102_cron)
    then raise exception 'sai: lịch tác vụ'; end if;
  if (select qual from pg_policies where schemaname = 'public' and tablename = 'lich_truc' and policyname = 'lt_xem') not like '%( SELECT public.duoc_xep() AS w)%'
    then raise exception 'sai: lt_xem chưa bọc duoc_xep()'; end if;
  raise notice '1.0.2 quyền nhanh: đạt (% luật, không còn gọi hàm từng dòng)', v_so;
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- set local search_path = '';
-- do $h$ declare r record; begin
--   for r in select * from public.sao_luu_102_pol loop
--     if r.qual is not null then execute format('alter policy %I on public.%I using (%s)', r.ten, r.bang, r.qual); end if;
--     if r.with_check is not null then execute format('alter policy %I on public.%I with check (%s)', r.ten, r.bang, r.with_check); end if;
--   end loop;
--   perform cron.alter_job(j.jobid, schedule := c.schedule) from cron.job j join public.sao_luu_102_cron c using (jobname);
-- end $h$;
-- drop table public.sao_luu_102_pol;
-- drop table public.sao_luu_102_cron;

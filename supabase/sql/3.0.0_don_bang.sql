-- 3.0.0: DỌN CSDL. Xoá 58 bảng sao lưu tạm của các đợt 2.3.0–2.23.2 và 5 bảng không còn chức năng nào dùng.
-- Anh Linh chốt 30/12/2026: "1. ok" (xuất 58 bảng sao lưu ra tệp trên máy chủ rồi xoá khỏi CSDL);
--   "2. xóa 5 thằng ko dùng. icd10 và ai vẫn còn nhé" (giữ icd10 cũ, dc_ho_so, file_chat).
-- Bảng không dùng: loai_cong_viec (thay bằng loai_viec từ v66), tu_dien_dl, tu_dien_linh_vuc, tu_dien_chon (menu Tra cứu từ điển
--   tắt từ v93), vpp_cap_phat (không chức năng nào ghi, đọc). Rà ngày 30/12: không hàm, view, quy tắc, khoá ngoại ngoài nhóm này nhắc tới.
-- Chạy SAU 3.0.0_quyen_mot_nguon.sql (tệp đó đã bỏ chỗ kiểm thử đêm nhắc bảng sao_luu_nghi_phep_truc_2140 và hàm _quyen_cu_260).
-- Trước khi chạy, xuất 63 bảng (cả dữ liệu) ra tệp trên máy chủ, giữ làm đường lùi:
--   tools/xuat_bang_bo.sh > /srv/qlhc/chuyen/300/bang_bo_3012.sql (pg_dump có dữ liệu, đúng 63 bảng trong danh sách dưới).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_don_bang.sql. HOÀN TÁC: psql -1 -v ON_ERROR_STOP=1 -f <tệp đã xuất>.

create temp table _bo(bang text primary key) on commit drop;
insert into _bo(bang) values ('loai_cong_viec'), ('tu_dien_chon'), ('tu_dien_dl'), ('tu_dien_linh_vuc'), ('vpp_cap_phat');
insert into _bo(bang) select unnest(array[
  'sao_luu_can_cu_2150', 'sao_luu_ccn_2170', 'sao_luu_cong_2170', 'sao_luu_cs_2220', 'sao_luu_dm_2231', 
  'sao_luu_doi_chieu_2150', 'sao_luu_ham_2100', 'sao_luu_ham_2110', 'sao_luu_ham_2120', 'sao_luu_ham_2130', 
  'sao_luu_ham_2140', 'sao_luu_ham_2141', 'sao_luu_ham_2150', 'sao_luu_ham_2151', 'sao_luu_ham_2170', 
  'sao_luu_ham_2170b', 'sao_luu_ham_2170c', 'sao_luu_ham_2170d', 'sao_luu_ham_2180', 'sao_luu_ham_2181', 
  'sao_luu_ham_2181_vbd', 'sao_luu_ham_2181b', 'sao_luu_ham_2182_vbd', 'sao_luu_ham_2183_vbd', 'sao_luu_ham_2190', 
  'sao_luu_ham_2190_vbd', 'sao_luu_ham_2191', 'sao_luu_ham_2210', 'sao_luu_ham_2220', 'sao_luu_ham_2222', 
  'sao_luu_ham_2230', 'sao_luu_ham_2231', 'sao_luu_ham_2232', 'sao_luu_ham_230', 'sao_luu_ham_231', 'sao_luu_ham_250', 
  'sao_luu_ham_260', 'sao_luu_ham_261', 'sao_luu_ham_271', 'sao_luu_ham_290', 'sao_luu_ho_ly_2170', 
  'sao_luu_khoa_2231', 'sao_luu_lt_2231', 'sao_luu_ndq_2100', 'sao_luu_ndq_2190', 'sao_luu_ndq_2190_quoc', 
  'sao_luu_nghi_phep_truc_2140', 'sao_luu_nhiem_vu_2150', 'sao_luu_nhom_2181b', 'sao_luu_o_2231', 
  'sao_luu_quyen_cu_260', 'sao_luu_tb_khan_2151', 'sao_luu_tb_trung_210', 'sao_luu_tt_viec_271', 'sao_luu_vbd_2181', 
  'sao_luu_vbd_2182', 'sao_luu_vbd_2183', 'viec_loai_cu_v222'
]);

-- ===== Phần 0: đối chiếu =====
do $k$
declare v text;
begin
  if to_regclass('public.sao_luu_300') is null then raise exception 'Chưa chạy 3.0.0_quyen_mot_nguon.sql. Dừng lại'; end if;
  if (select count(*) from _bo) <> 63 then raise exception 'Danh sách xoá không đủ 63 bảng'; end if;
  select string_agg(bang, ', ') into v from _bo where to_regclass('public.' || bang) is null;
  if v is not null then raise exception 'Thiếu bảng (đã xoá hoặc đổi tên?): %', v; end if;
  -- Không hàm, view, quy tắc nào ngoài nhóm còn nhắc tới bảng sẽ xoá
  select string_agg(distinct p.proname || ' → ' || b.bang, '; ') into v
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace join _bo b on p.prosrc ~ ('\m' || b.bang || '\M')
   where s.nspname = 'public';
  if v is not null then raise exception 'Còn hàm nhắc tới bảng sẽ xoá: %', v; end if;
  select string_agg(distinct c.relname || ' → ' || b.bang, '; ') into v
    from pg_class c join pg_namespace s on s.oid = c.relnamespace join _bo b on pg_get_viewdef(c.oid) ~ ('\m' || b.bang || '\M')
   where s.nspname in ('public', 'giao_tiep') and c.relkind in ('v', 'm');
  if v is not null then raise exception 'Còn view nhắc tới bảng sẽ xoá: %', v; end if;
  select string_agg(distinct p.tablename || '.' || p.policyname, '; ') into v
    from pg_policies p join _bo b on coalesce(p.qual, '') || ' ' || coalesce(p.with_check, '') ~ ('\m' || b.bang || '\M')
   where p.tablename not in (select bang from _bo);
  if v is not null then raise exception 'Còn quy tắc bảng khác nhắc tới bảng sẽ xoá: %', v; end if;
  select string_agg(f.conrelid::regclass || ' → ' || f.confrelid::regclass, '; ') into v
    from pg_constraint f where f.contype = 'f' and f.confrelid in (select ('public.' || bang)::regclass from _bo)
     and f.conrelid not in (select ('public.' || bang)::regclass from _bo);
  if v is not null then raise exception 'Còn khoá ngoại từ bảng khác trỏ vào: %', v; end if;
end $k$;

-- ===== Phần 1: xoá (con trước, cha sau) =====
do $d$
declare r record; n int := 0;
begin
  for r in select bang from _bo order by case bang when 'tu_dien_chon' then 0 when 'tu_dien_dl' then 1 else 2 end, bang loop
    execute format('drop table public.%I', r.bang); n := n + 1;
  end loop;
  raise notice 'Đã xoá % bảng', n;
end $d$;

-- Kiểu vai_tro của cột cũ (3.0.0_quyen_mot_nguon.sql đã xoá cột): bảng sao lưu cuối cùng dùng nó vừa xoá
do $d$ begin
  if to_regtype('public.vai_tro') is not null and not exists (select 1 from pg_attribute a
       where a.atttypid = 'public.vai_tro'::regtype and a.attnum > 0 and not a.attisdropped) then
    drop type public.vai_tro;
  end if;
end $d$;

-- ===== Phần 2: tự kiểm =====
do $k$
declare n int;
begin
  select count(*) into n from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relkind = 'r' and c.relname ~ '^sao_luu_' and c.relname not in ('sao_luu_log', 'sao_luu_300');
  if n > 0 then raise exception 'Còn % bảng sao lưu tạm', n; end if;
  if to_regtype('public.vai_tro') is not null then raise exception 'Còn kiểu vai_tro'; end if;
  if to_regclass('public.loai_viec') is null or to_regclass('public.icd10') is null or to_regclass('public.dc_ho_so') is null
     or to_regclass('public.file_chat') is null then raise exception 'Mất bảng phải giữ'; end if;
  raise notice 'Phần 2 đạt: còn % bảng', (select count(*) from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'public' and c.relkind = 'r');
end $k$;

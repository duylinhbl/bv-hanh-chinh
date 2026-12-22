-- 2.15.0: Nạp danh mục căn cứ pháp lý, nhiệm vụ, đối chiếu cho màn Soạn văn bản; ô Loại văn bản và ô Căn cứ tìm được.
-- Anh Linh 22/12: "nạp trước đi, chỗ căn cứ cho tìm kiếm nhé, tương tự chỗ 1. cho luôn tìm kiếm đi, chứ loại văn bản nhiều lắm lựa nó lâu".
-- Nguồn: Google Sheet "Can cu phap ly BV - da dien" (sheet CanCu 170 dòng, NhiemVu 43 dòng, DoiChieu 16 dòng), giữ nguyên giá trị như file.
--   Ngày dd/mm/yyyy đổi sang kiểu ngày; cột Xác minh: "Đã tra" = da_tra đúng, còn lại = chưa tra (app nhắc khi dùng).
--
-- Cách nạp (theo sheet HuongDan): Số hiệu là khóa. Căn cứ đã có cùng số hiệu thì sửa theo file, chưa có thì thêm,
-- căn cứ có trong bảng mà file không còn thì ẩn (hoat_dong = false), không xóa, để bản nháp cũ vẫn trỏ đúng căn cứ.
-- Văn bản chưa có số hiệu thì khóa là trích yếu. Nhiệm vụ và đối chiếu không có gì trỏ tới: thay cả bảng theo file.
-- nap_can_cu (app gọi, quản trị) đổi từ "xóa hết rồi chèn" sang cách nạp trên.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.15.0_can_cu_soan_vb.sql
-- HOÀN TÁC ở cuối tệp. Dữ liệu và hàm cũ lưu ở các bảng sao_luu_*_2150.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.dm_can_cu') is null or to_regclass('public.dm_nhiem_vu') is null or to_regclass('public.dm_doi_chieu') is null then
    raise exception 'Chưa có bảng danh mục của màn Soạn văn bản (2.7.0), dừng lại'; end if;
  if to_regprocedure('public.khong_dau(text)') is null then raise exception 'Chưa có hàm khong_dau, dừng lại'; end if;
  if to_regprocedure('public.nap_can_cu(jsonb)') is null then raise exception 'Chưa có hàm nap_can_cu, dừng lại'; end if;
  if to_regclass('public.sao_luu_can_cu_2150') is not null then raise exception 'Đã có bảng sao_luu_can_cu_2150: đổi tên các bảng sao_luu_*_2150 trước khi chạy lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_can_cu_2150 as select * from public.dm_can_cu;
create table public.sao_luu_nhiem_vu_2150 as select * from public.dm_nhiem_vu;
create table public.sao_luu_doi_chieu_2150 as select * from public.dm_doi_chieu;
create table public.sao_luu_ham_2150 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
insert into public.sao_luu_ham_2150 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p where p.oid = 'public.nap_can_cu(jsonb)'::regprocedure;
do $s$ declare t text; begin
  foreach t in array array['sao_luu_can_cu_2150', 'sao_luu_nhiem_vu_2150', 'sao_luu_doi_chieu_2150', 'sao_luu_ham_2150'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop; end $s$;

-- ===== Phần 2: cột Nguồn của nhiệm vụ, hàm nạp =====
alter table public.dm_nhiem_vu add column if not exists nguon text;
comment on column public.dm_nhiem_vu.nguon is 'Văn bản, hồ sơ đã làm trước đây cho việc này (cột Nguồn của sheet NhiemVu)';

-- Nạp căn cứ theo khóa số hiệu (chưa có số hiệu thì trích yếu). Không kiểm quyền: chỉ máy chủ và nap_can_cu gọi.
create function public._nap_can_cu(p_ds jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_them int; v_sua int; v_an int;
begin
  create temp table _cc on commit drop as
  select x.loai, nullif(btrim(x.so_hieu), '') so_hieu, x.ngay, nullif(x.co_quan, '') co_quan, x.trich_yeu,
         nullif(x.noi_dung_ap_dung, '') noi_dung_ap_dung, nullif(x.linh_vuc, '') linh_vuc,
         coalesce(nullif(x.trang_thai, ''), 'Còn hiệu lực') trang_thai, nullif(x.thay_the_boi, '') thay_the_boi,
         coalesce(x.da_tra, false) da_tra, nullif(x.ghi_chu, '') ghi_chu
    from jsonb_to_recordset(p_ds) as x(loai text, so_hieu text, ngay date, co_quan text, trich_yeu text,
                                       noi_dung_ap_dung text, linh_vuc text, trang_thai text,
                                       thay_the_boi text, da_tra boolean, ghi_chu text);
  if exists (select 1 from _cc where coalesce(btrim(trich_yeu), '') = '') then raise exception 'Có dòng căn cứ thiếu trích yếu'; end if;
  if exists (select 1 from _cc where so_hieu is not null group by so_hieu having count(*) > 1) then
    raise exception 'Số hiệu bị trùng trong file: %', (select string_agg(so_hieu, ', ') from (select so_hieu from _cc where so_hieu is not null group by so_hieu having count(*) > 1) d); end if;
  if exists (select 1 from _cc where so_hieu is null group by trich_yeu having count(*) > 1) then raise exception 'Văn bản chưa có số hiệu bị trùng trích yếu'; end if;

  update dm_can_cu d set loai = c.loai, ngay = c.ngay, co_quan = c.co_quan, trich_yeu = c.trich_yeu,
         noi_dung_ap_dung = c.noi_dung_ap_dung, linh_vuc = c.linh_vuc, trang_thai = c.trang_thai, thay_the_boi = c.thay_the_boi,
         da_tra = c.da_tra, ghi_chu = c.ghi_chu, hoat_dong = true,
         kd = khong_dau(coalesce(c.so_hieu, '') || ' ' || c.trich_yeu || ' ' || coalesce(c.noi_dung_ap_dung, ''))
    from _cc c
   where (c.so_hieu is not null and d.so_hieu = c.so_hieu) or (c.so_hieu is null and d.so_hieu is null and d.trich_yeu = c.trich_yeu);
  get diagnostics v_sua = row_count;

  insert into dm_can_cu(loai, so_hieu, ngay, co_quan, trich_yeu, noi_dung_ap_dung, linh_vuc, trang_thai, thay_the_boi, da_tra, ghi_chu, kd)
  select c.loai, c.so_hieu, c.ngay, c.co_quan, c.trich_yeu, c.noi_dung_ap_dung, c.linh_vuc, c.trang_thai, c.thay_the_boi, c.da_tra, c.ghi_chu,
         khong_dau(coalesce(c.so_hieu, '') || ' ' || c.trich_yeu || ' ' || coalesce(c.noi_dung_ap_dung, ''))
    from _cc c
   where not exists (select 1 from dm_can_cu d where (c.so_hieu is not null and d.so_hieu = c.so_hieu)
                                                  or (c.so_hieu is null and d.so_hieu is null and d.trich_yeu = c.trich_yeu));
  get diagnostics v_them = row_count;

  update dm_can_cu d set hoat_dong = false
   where d.hoat_dong and not exists (select 1 from _cc c where (c.so_hieu is not null and d.so_hieu = c.so_hieu)
                                                            or (c.so_hieu is null and d.so_hieu is null and d.trich_yeu = c.trich_yeu));
  get diagnostics v_an = row_count;
  drop table _cc;
  return jsonb_build_object('them', v_them, 'sua', v_sua, 'an', v_an);
end $f$;
revoke all on function public._nap_can_cu(jsonb) from public, anon, authenticated;

-- Nhiệm vụ và đối chiếu: thay cả bảng theo file (không bảng nào trỏ tới hai bảng này).
create function public._nap_nhiem_vu(p_nv jsonb, p_dc jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_nv int; v_dc int;
begin
  delete from dm_nhiem_vu;
  insert into dm_nhiem_vu(nhom, noi_dung, loai_vb, ai_ky, thoi_gian, nguon, luu_y, thu_tu)
  select x.nhom, x.noi_dung, nullif(x.loai_vb, ''), nullif(x.ai_ky, ''), nullif(x.thoi_gian, ''), nullif(x.nguon, ''), nullif(x.luu_y, ''), x.thu_tu
    from jsonb_to_recordset(p_nv) as x(nhom text, noi_dung text, loai_vb text, ai_ky text, thoi_gian text, nguon text, luu_y text, thu_tu int);
  get diagnostics v_nv = row_count;
  delete from dm_doi_chieu;
  insert into dm_doi_chieu(nhom, linh_vuc, so_hieu_ds)
  select x.nhom, nullif(x.linh_vuc, ''), nullif(x.so_hieu_ds, '')
    from jsonb_to_recordset(p_dc) as x(nhom text, linh_vuc text, so_hieu_ds text);
  get diagnostics v_dc = row_count;
  return jsonb_build_object('nhiem_vu', v_nv, 'doi_chieu', v_dc);
end $f$;
revoke all on function public._nap_nhiem_vu(jsonb, jsonb) from public, anon, authenticated;

-- App gọi (quản trị): giữ tên, tham số, kiểu trả về như 2.7.0; trả số dòng trong file.
-- security definer để gọi được _nap_can_cu (hàm đó không cấp cho ai); quyền kiểm ngay dòng đầu.
create or replace function public.nap_can_cu(p_ds jsonb)
returns int language plpgsql security definer set search_path to 'public' as $f$
begin
  if not co_quyen('quan_tri') then raise exception 'Chỉ quản trị được nạp danh mục căn cứ'; end if;
  perform _nap_can_cu(p_ds);
  return jsonb_array_length(p_ds);
end $f$;
revoke all on function public.nap_can_cu(jsonb) from public, anon;
grant execute on function public.nap_can_cu(jsonb) to authenticated;

-- ===== Phần 3: nạp dữ liệu =====
do $n$
declare v_cc jsonb; v_nv jsonb;
begin
  v_cc := _nap_can_cu($d$[
  {
"loai": "Luật",
"so_hieu": "15/2023/QH15",
"ngay": "2023-01-09",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Khám bệnh, chữa bệnh",
"noi_dung_ap_dung": "Quyền, nghĩa vụ người bệnh; điều kiện hành nghề; tổ chức, hoạt động cơ sở KCB.",
"linh_vuc": "Khám bệnh, chữa bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Ngày ban hành theo file mẫu; tra lại văn bản gốc."
},
  {
"loai": "Nghị định",
"so_hieu": "96/2023/NĐ-CP",
"ngay": "2023-12-30",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh",
"noi_dung_ap_dung": "Giấy phép hoạt động, phạm vi chuyên môn, tổ chức cơ sở KCB, quy mô giường bệnh.",
"linh_vuc": "Khám bệnh, chữa bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của các QĐ phân công, CV xác định quy mô giường bệnh (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "32/2023/TT-BYT",
"ngay": "2023-12-31",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh",
"noi_dung_ap_dung": "Hồ sơ, thủ tục cấp/điều chỉnh giấy phép hoạt động; chứng chỉ hành nghề; thực hành.",
"linh_vuc": "Khám bệnh, chữa bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của nhiều QĐ, Biên bản thẩm định cấp GPHĐ (Drive, 27 tài liệu viện dẫn)."
},
  {
"loai": "Thông tư",
"so_hieu": "23/2024/TT-BYT",
"ngay": null,
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Danh mục kỹ thuật trong khám bệnh, chữa bệnh",
"noi_dung_ap_dung": "Danh mục kỹ thuật làm cơ sở phê duyệt phạm vi hoạt động chuyên môn, xây dựng giá.",
"linh_vuc": "Khám bệnh, chữa bệnh; Giá dịch vụ y tế, danh mục kỹ thuật",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của các thông báo KSK định kỳ (Drive). Chưa chắc ngày ban hành, cần tra."
},
  {
"loai": "Thông tư",
"so_hieu": "25/2025/TT-BYT",
"ngay": "2025-06-30",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chi tiết thi hành Luật BHXH, Luật ATVSLĐ về lĩnh vực y tế và một số điều của Luật KBCB",
"noi_dung_ap_dung": "Thủ tục, điều kiện về y tế liên quan BHXH, ATVSLĐ, KCB.",
"linh_vuc": "Khám bệnh, chữa bệnh; Tiền lương, chế độ, BHXH; An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Quyết định/Giấy phép hoạt động (Drive). Trích yếu viết lại theo snippet, cần đối chiếu."
},
  {
"loai": "Thông tư",
"so_hieu": "13/2025/TT-BYT",
"ngay": "2025-06-06",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn triển khai hồ sơ bệnh án điện tử",
"noi_dung_ap_dung": "Bệnh án điện tử, lộ trình triển khai tại cơ sở KCB.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử; Khám bệnh, chữa bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ phân công nhiệm vụ chuyên môn (an toàn thông tin/CĐS)."
},
  {
"loai": "Thông tư",
"so_hieu": "46/2018/TT-BYT",
"ngay": "2018-12-28",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định hồ sơ bệnh án điện tử",
"noi_dung_ap_dung": "Hồ sơ bệnh án điện tử, giá trị pháp lý, lưu trữ.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử; Khám bệnh, chữa bệnh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Đề án CĐS (Drive). Kiểm tra còn hiệu lực sau TT 13/2025/TT-BYT."
},
  {
"loai": "Thông tư",
"so_hieu": "49/2017/TT-BYT",
"ngay": "2017-12-28",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn hoạt động y tế từ xa",
"noi_dung_ap_dung": "Khám bệnh, chữa bệnh từ xa.",
"linh_vuc": "Khám bệnh, chữa bệnh; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Đề án CĐS (Drive). Trích yếu theo snippet, cần tra."
},
  {
"loai": "Thông tư",
"so_hieu": "54/2017/TT-BYT",
"ngay": "2017-12-29",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại các cơ sở KCB",
"noi_dung_ap_dung": "Tiêu chí ứng dụng CNTT bệnh viện.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Đề án CĐS (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "19/2013/TT-BYT",
"ngay": "2013-07-12",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn thực hiện quản lý chất lượng dịch vụ KCB tại bệnh viện",
"noi_dung_ap_dung": "Tổ chức quản lý chất lượng bệnh viện, an toàn người bệnh.",
"linh_vuc": "Chất lượng bệnh viện, an toàn người bệnh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Quyết định",
"so_hieu": "6858/QĐ-BYT",
"ngay": "2016-11-18",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam",
"noi_dung_ap_dung": "Đánh giá chất lượng bệnh viện hằng năm.",
"linh_vuc": "Chất lượng bệnh viện, an toàn người bệnh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của tài liệu Tiêu chí chất lượng bệnh viện (Drive). Kiểm tra bản thay thế/cập nhật."
},
  {
"loai": "Thông tư",
"so_hieu": "45/2015/TT-BYT",
"ngay": "2015-11-30",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định về trang phục y tế",
"noi_dung_ap_dung": "Trang phục y tế của nhân viên cơ sở KCB.",
"linh_vuc": "Khám bệnh, chữa bệnh; Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Quy định trang phục (Drive)."
},
  {
"loai": "Quyết định",
"so_hieu": "1895/1997/BYT-QĐ",
"ngay": "1997-09-19",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Quy chế bệnh viện",
"noi_dung_ap_dung": "Quy chế hoạt động chuyên môn bệnh viện.",
"linh_vuc": "Khám bệnh, chữa bệnh; Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ ban hành Quy chế BV; kiểm tra phần còn hiệu lực sau Luật KBCB 2023."
},
  {
"loai": "Thông tư",
"so_hieu": "01/2013/TT-BYT",
"ngay": "2013-01-11",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn thực hiện quản lý chất lượng xét nghiệm tại cơ sở KCB",
"noi_dung_ap_dung": "Quản lý chất lượng xét nghiệm.",
"linh_vuc": "Khám bệnh, chữa bệnh; Chất lượng bệnh viện, an toàn người bệnh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "25/2026/TT-BYT",
"da_tra": false,
"ghi_chu": "TT 25/2026 sửa đổi, bổ sung (theo QĐ thành lập đoàn KSK)."
},
  {
"loai": "Thông tư",
"so_hieu": "25/2026/TT-BYT",
"ngay": "2026-06-30",
"co_quan": "Bộ Y tế",
"trich_yeu": "Sửa đổi, bổ sung một số điều của TT 01/2013/TT-BYT hướng dẫn quản lý chất lượng xét nghiệm",
"noi_dung_ap_dung": "Quản lý chất lượng xét nghiệm; hiệu lực từ 15/8/2026.",
"linh_vuc": "Khám bệnh, chữa bệnh; Chất lượng bệnh viện, an toàn người bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ thành lập đoàn KSK (Drive; 21 tài liệu viện dẫn)."
},
  {
"loai": "Quyết định",
"so_hieu": "2429/QĐ-BYT",
"ngay": "2017-06-12",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Tiêu chí đánh giá mức chất lượng phòng xét nghiệm y học",
"noi_dung_ap_dung": "Tự đánh giá mức chất lượng PXN.",
"linh_vuc": "Chất lượng bệnh viện, an toàn người bệnh; An toàn sinh học, xét nghiệm",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Từ email (CV 1650/KCXN-KC)."
},
  {
"loai": "Thông tư",
"so_hieu": "22/2013/TT-BYT",
"ngay": "2013-08-09",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn việc đào tạo liên tục cho cán bộ y tế",
"noi_dung_ap_dung": "Đào tạo liên tục, cấp chứng chỉ.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Thông tư",
"so_hieu": "26/2020/TT-BYT",
"ngay": "2020-12-28",
"co_quan": "Bộ Y tế",
"trich_yeu": "Sửa đổi, bổ sung một số điều của TT 22/2013/TT-BYT",
"noi_dung_ap_dung": "Đào tạo liên tục.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Quyết định",
"so_hieu": "2546/QĐ-BYT",
"ngay": "2026-08-10",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Bộ tiêu chuẩn bảo đảm chất lượng đào tạo liên tục và cập nhật kiến thức y khoa liên tục",
"noi_dung_ap_dung": "Tổ chức đào tạo liên tục.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Thông tư",
"so_hieu": "03/2023/TT-BYT",
"ngay": "2023-02-17",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn vị trí việc làm, định mức số lượng người làm việc và cơ cấu viên chức theo chức danh nghề nghiệp trong đơn vị sự nghiệp y tế công lập",
"noi_dung_ap_dung": "Xây dựng đề án vị trí việc làm, biên chế.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Bệnh viện thuộc doanh nghiệp, cần đối chiếu phạm vi áp dụng."
},
  {
"loai": "Thông tư liên tịch",
"so_hieu": "26/2015/TTLT-BYT-BNV",
"ngay": "2015-10-07",
"co_quan": "Bộ Y tế; Bộ Nội vụ",
"trich_yeu": "Quy định mã số, tiêu chuẩn chức danh nghề nghiệp điều dưỡng, hộ sinh, kỹ thuật y",
"noi_dung_ap_dung": "Xếp chức danh, nâng lương theo chức danh nghề nghiệp.",
"linh_vuc": "Tổ chức bộ máy, nhân sự; Tiền lương, chế độ, BHXH; Điều dưỡng, chăm sóc người bệnh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Phiếu mô tả công việc/QĐ phân công (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "36/2026/TT-BYT",
"ngay": "2026-09-30",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chi tiết một số điều của Luật Thi đua, khen thưởng đối với ngành y tế",
"noi_dung_ap_dung": "Khen thưởng, danh hiệu thi đua ngành y tế.",
"linh_vuc": "Đào tạo, thi đua khen thưởng; Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV tặng kỷ niệm chương Vì sức khỏe nhân dân (Drive)."
},
  {
"loai": "Luật",
"so_hieu": "25/2008/QH12",
"ngay": "2008-11-14",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Bảo hiểm y tế",
"noi_dung_ap_dung": "Quyền lợi, thanh toán BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Dòng mẫu của file; đã được sửa đổi bởi Luật 46/2014/QH13 và Luật 51/2024/QH15."
},
  {
"loai": "Luật",
"so_hieu": "46/2014/QH13",
"ngay": "2014-06-13",
"co_quan": "Quốc hội",
"trich_yeu": "Luật sửa đổi, bổ sung một số điều của Luật BHYT",
"noi_dung_ap_dung": "Sửa đổi Luật BHYT 2008.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV BHXH về quyết toán (Drive)."
},
  {
"loai": "Luật",
"so_hieu": "51/2024/QH15",
"ngay": "2024-11-27",
"co_quan": "Quốc hội",
"trich_yeu": "Luật sửa đổi, bổ sung một số điều của Luật BHYT",
"noi_dung_ap_dung": "Sửa đổi Luật BHYT; hiệu lực từ 01/7/2025.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV BHXH về quyết toán (Drive). Ngày theo hiểu biết chung, cần tra."
},
  {
"loai": "Nghị định",
"so_hieu": "188/2025/NĐ-CP",
"ngay": "2025-07-01",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết và hướng dẫn thi hành một số điều của Luật BHYT",
"noi_dung_ap_dung": "Thanh toán chi phí KCB BHYT, quỹ BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 5324 quyết toán kinh phí KCB BHYT quý II/2026 (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "146/2018/NĐ-CP",
"ngay": "2018-10-17",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết, hướng dẫn thi hành một số điều của Luật BHYT",
"noi_dung_ap_dung": "Hướng dẫn Luật BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "188/2025/NĐ-CP",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 5324 (Drive) - \"theo thời kỳ áp dụng\"."
},
  {
"loai": "Nghị định",
"so_hieu": "75/2023/NĐ-CP",
"ngay": "2023-10-19",
"co_quan": "Chính phủ",
"trich_yeu": "Sửa đổi, bổ sung một số điều của NĐ 146/2018/NĐ-CP",
"noi_dung_ap_dung": "Hướng dẫn Luật BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "188/2025/NĐ-CP",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Biên bản xác định số vượt dự kiến chi KCB BHYT (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "12/2026/TT-BTC",
"ngay": "2026-02-10",
"co_quan": "Bộ Tài chính",
"trich_yeu": "Quy định trình tự, thủ tục giám định chi phí KCB BHYT, biểu mẫu tổng hợp thanh toán, quyết toán",
"noi_dung_ap_dung": "Giám định, quyết toán BHYT; biên bản quyết toán Mẫu 06/BH ký số, hóa đơn điện tử.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Tài chính, kế toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 5324 (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "48/2017/TT-BYT",
"ngay": "2017-12-28",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định trích chuyển dữ liệu điện tử trong quản lý và thanh toán chi phí KCB BHYT",
"noi_dung_ap_dung": "Gửi dữ liệu giám định BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Quyết định",
"so_hieu": "130/QĐ-BYT",
"ngay": "2023-01-18",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chuẩn và định dạng dữ liệu đầu ra phục vụ quản lý, giám định, thanh toán chi phí KCB",
"noi_dung_ap_dung": "Chuẩn dữ liệu XML gửi BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "4750/QĐ-BYT",
"da_tra": false,
"ghi_chu": "Từ email BHXH (CV 28/BHXH-CĐBHYT)."
},
  {
"loai": "Quyết định",
"so_hieu": "4750/QĐ-BYT",
"ngay": "2023-12-29",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chuẩn và định dạng dữ liệu đầu ra phục vụ quản lý, giám định, thanh toán chi phí KCB",
"noi_dung_ap_dung": "Chuẩn dữ liệu đầu ra; BHXH dừng nhận theo QĐ này từ 01/02/2026.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "3176/QĐ-BYT",
"da_tra": false,
"ghi_chu": "Từ email BHXH; CV 28/BHXH-CĐBHYT ngày 14/01/2026."
},
  {
"loai": "Quyết định",
"so_hieu": "3176/QĐ-BYT",
"ngay": "2024-10-29",
"co_quan": "Bộ Y tế",
"trich_yeu": "Sửa đổi, bổ sung QĐ 4750/QĐ-BYT về chuẩn dữ liệu đầu ra",
"noi_dung_ap_dung": "Chuẩn dữ liệu đầu ra; đã có QĐ 1931/QĐ-BYT ngày 29/6/2026 sửa đổi, bổ sung.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Từ email BHXH; Drive. Ngày: email ghi 29/10/2024, Drive ghi 29/12/2024, cần đối chiếu."
},
  {
"loai": "Quyết định",
"so_hieu": "1931/QĐ-BYT",
"ngay": "2026-06-29",
"co_quan": "Bộ Y tế",
"trich_yeu": "Sửa đổi, bổ sung QĐ 3176/QĐ-BYT",
"noi_dung_ap_dung": "Chuẩn dữ liệu đầu ra BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Quyết định",
"so_hieu": "582/QĐ-BYT",
"ngay": "2026-03-09",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn lập dự kiến chi, điều chỉnh dự kiến chi KCB BHYT và xác định số chi vượt dự kiến chi",
"noi_dung_ap_dung": "Dự kiến chi KCB BHYT; xác định số vượt quỹ.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Biên bản xác định số vượt dự kiến chi (Drive)."
},
  {
"loai": "Quyết định",
"so_hieu": "2010/QĐ-BYT",
"ngay": "2025-06-19",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành tạm thời một số danh mục mã dùng chung phục vụ gửi dữ liệu chi phí KCB BHYT",
"noi_dung_ap_dung": "Mã danh mục dùng chung.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Quyết định",
"so_hieu": "3618/QĐ-BHXH",
"ngay": "2022-12-12",
"co_quan": "BHXH Việt Nam",
"trich_yeu": "Ban hành Quy trình giám định BHYT",
"noi_dung_ap_dung": "Giám định BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Kiểm tra bản thay thế sau TT 12/2026/TT-BTC."
},
  {
"loai": "Thông tư",
"so_hieu": "39/2024/TT-BYT",
"ngay": "2024-11-17",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành danh mục và tỷ lệ, điều kiện thanh toán đối với dịch vụ kỹ thuật y tế thuộc phạm vi được hưởng BHYT",
"noi_dung_ap_dung": "Thanh toán dịch vụ kỹ thuật BHYT.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán; Giá dịch vụ y tế, danh mục kỹ thuật",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Trích yếu theo snippet, cần tra."
},
  {
"loai": "Nghị quyết",
"so_hieu": "50/2026/NQ-HĐND",
"ngay": "2026-09-22",
"co_quan": "HĐND TP. Hồ Chí Minh",
"trich_yeu": "Quy định mức hỗ trợ chi phí cùng chi trả BHYT",
"noi_dung_ap_dung": "Mức hỗ trợ cùng chi trả cho đối tượng trên địa bàn Thành phố.",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 14269/SYT-KHTC và 15905 của Sở Y tế (Drive)."
},
  {
"loai": "Nghị quyết",
"so_hieu": "399/NQ-HĐND",
"ngay": "2025-08-28",
"co_quan": "HĐND TP. Hồ Chí Minh",
"trich_yeu": "Quy định giá cụ thể dịch vụ KCB thuộc danh mục do quỹ BHYT thanh toán",
"noi_dung_ap_dung": "Giá dịch vụ KCB BHYT tại Thành phố.",
"linh_vuc": "Giá dịch vụ y tế, danh mục kỹ thuật; Bảo hiểm y tế, giám định, quyết toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Số hiệu bị cắt, cần xem văn bản gốc."
},
  {
"loai": "Thông tư",
"so_hieu": "21/2023/TT-BYT",
"ngay": "2023-11-17",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định khung giá dịch vụ KCB của Nhà nước và hướng dẫn áp dụng giá, thanh toán chi phí KCB trong một số trường hợp",
"noi_dung_ap_dung": "Giá dịch vụ y tế.",
"linh_vuc": "Giá dịch vụ y tế, danh mục kỹ thuật",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Số hiệu 21/2023 hay 22/2023 cần kiểm tra (Drive có cả hai)."
},
  {
"loai": "Quyết định",
"so_hieu": "10/QĐ-BVĐK",
"ngay": "2026-02-06",
"co_quan": "Bệnh viện đa khoa Cao su Dầu Tiếng",
"trich_yeu": "Quy định giá cụ thể dịch vụ KCB thuộc danh mục do quỹ BHYT thanh toán và giá dịch vụ KCB khác",
"noi_dung_ap_dung": "Bảng giá dịch vụ của bệnh viện.",
"linh_vuc": "Giá dịch vụ y tế, danh mục kỹ thuật",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (văn bản nội bộ)."
},
  {
"loai": "Quyết định",
"so_hieu": "81/QĐ-BVĐK",
"ngay": "2026-11-23",
"co_quan": "Bệnh viện đa khoa Cao su Dầu Tiếng",
"trich_yeu": "Ban hành danh mục vận chuyển xe ô tô cứu thương và xe ô tô công tác",
"noi_dung_ap_dung": "Giá dịch vụ vận chuyển (đi cùng Tờ trình 82).",
"linh_vuc": "Giá dịch vụ y tế, danh mục kỹ thuật; Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Drive (văn bản nội bộ)."
},
  {
"loai": "Luật",
"so_hieu": "105/2016/QH13",
"ngay": "2016-04-06",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Dược",
"noi_dung_ap_dung": "Quản lý dược, thuốc.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Đã có Luật Dược sửa đổi 44/2024/QH15 (theo Drive)."
},
  {
"loai": "Luật",
"so_hieu": "44/2024/QH15",
"ngay": null,
"co_quan": "Quốc hội",
"trich_yeu": "Luật Dược (sửa đổi, bổ sung một số điều của Luật Dược 105/2016/QH13)",
"noi_dung_ap_dung": "Quản lý dược; nền tảng NĐ 163/2025.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Scan_0062 (Drive). Ngày ban hành trong Drive ghi 29/6/2024, nghi sai, cần tra."
},
  {
"loai": "Nghị định",
"so_hieu": "163/2025/NĐ-CP",
"ngay": "2025-06-29",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều và biện pháp tổ chức, hướng dẫn thi hành Luật Dược",
"noi_dung_ap_dung": "Hội đồng thuốc, quản lý thuốc, hủy thuốc.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ Hội đồng thuốc, hội đồng hủy thuốc (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "54/2017/NĐ-CP",
"ngay": "2017-05-08",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều và biện pháp thi hành Luật Dược",
"noi_dung_ap_dung": "Hướng dẫn Luật Dược 2016.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "163/2025/NĐ-CP",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Thông tư",
"so_hieu": "18/2026/TT-BYT",
"ngay": "2026-06-01",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chi tiết một số điều của Luật Dược và NĐ 163/2025/NĐ-CP về thuốc, nguyên liệu làm thuốc phải kiểm soát đặc biệt; tổ chức hoạt động Khoa dược",
"noi_dung_ap_dung": "Quản lý thuốc kiểm soát đặc biệt; Khoa dược.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ phân công cán bộ quản lý thuốc kiểm soát đặc biệt (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "20/2017/TT-BYT",
"ngay": "2017-05-10",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định về thuốc và nguyên liệu làm thuốc phải kiểm soát đặc biệt",
"noi_dung_ap_dung": "Thuốc gây nghiện, hướng thần, tiền chất.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "18/2026/TT-BYT",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Thông tư",
"so_hieu": "21/2013/TT-BYT",
"ngay": "2013-08-08",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định tổ chức và hoạt động của Hội đồng thuốc và điều trị trong bệnh viện",
"noi_dung_ap_dung": "Hội đồng thuốc và điều trị.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Thông tư",
"so_hieu": "36/2018/TT-BYT",
"ngay": "2018-11-22",
"co_quan": "Bộ Y tế",
"trich_yeu": "Thực hành tốt bảo quản thuốc, nguyên liệu làm thuốc",
"noi_dung_ap_dung": "Bảo quản thuốc (GSP).",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Thông tư",
"so_hieu": "07/2024/TT-BYT",
"ngay": "2024-05-17",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định về đấu thầu thuốc tại cơ sở y tế công lập",
"noi_dung_ap_dung": "Đấu thầu thuốc, thay đổi thông tin thuốc trúng thầu.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế; Mua sắm, đấu thầu",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV Trung tâm Mua sắm tập trung (Drive). Kiểm tra TT 40/2025/TT-BYT."
},
  {
"loai": "Thông tư",
"so_hieu": "40/2025/TT-BYT",
"ngay": "2025-10-25",
"co_quan": "Bộ Y tế",
"trich_yeu": "Thông tư của Bộ Y tế về mua sắm/đấu thầu thuốc (khoản 4 Điều 18, Điều 31, 33)",
"noi_dung_ap_dung": "Thỏa thuận khung, mua thêm thuốc trúng thầu.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế; Mua sắm, đấu thầu",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV của Trung tâm Mua sắm tập trung (Drive). Trích yếu chưa rõ, cần tra."
},
  {
"loai": "Thông tư",
"so_hieu": "28/2024/TT-BYT",
"ngay": "2024-11-01",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Danh mục thuốc thiết yếu và đặc điểm kinh tế - kỹ thuật của thuốc thực hiện kê khai giá",
"noi_dung_ap_dung": "Danh mục thuốc thiết yếu.",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Luật",
"so_hieu": "22/2023/QH15",
"ngay": "2023-06-23",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Đấu thầu",
"noi_dung_ap_dung": "Lựa chọn nhà thầu.",
"linh_vuc": "Mua sắm, đấu thầu",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Dòng mẫu của file; đã được Luật 57/2024/QH15 sửa đổi."
},
  {
"loai": "Luật",
"so_hieu": "57/2024/QH15",
"ngay": "2024-11-29",
"co_quan": "Quốc hội",
"trich_yeu": "Luật sửa đổi, bổ sung một số điều của các Luật có liên quan đến đầu tư, kinh doanh (trong đó Luật Đấu thầu)",
"noi_dung_ap_dung": "Sửa đổi Luật Đấu thầu.",
"linh_vuc": "Mua sắm, đấu thầu",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Hồ sơ thẩm định dịch vụ (Drive). Trích yếu cần đối chiếu."
},
  {
"loai": "Nghị định",
"so_hieu": "214/2025/NĐ-CP",
"ngay": "2025-08-04",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều và biện pháp thi hành Luật Đấu thầu về lựa chọn nhà thầu",
"noi_dung_ap_dung": "Hồ sơ, trình tự chọn nhà thầu.",
"linh_vuc": "Mua sắm, đấu thầu",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Phiếu 2564, CV 13754 (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "349/2026/NĐ-CP",
"ngay": "2026-09-09",
"co_quan": "Chính phủ",
"trich_yeu": "Sửa đổi, bổ sung các Nghị định quy định chi tiết Luật Đấu thầu về lựa chọn nhà thầu",
"noi_dung_ap_dung": "Bổ sung khoản 4 Điều 84 NĐ 214/2025 (gói thầu khám sức khỏe định kỳ, sàng lọc).",
"linh_vuc": "Mua sắm, đấu thầu; Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 13754 (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "134/2026/TT-BTC",
"ngay": null,
"co_quan": "Bộ Tài chính",
"trich_yeu": "Quy định lựa chọn đơn vị khám sức khỏe cho người dân",
"noi_dung_ap_dung": "Gói thầu KSK định kỳ, sàng lọc miễn phí.",
"linh_vuc": "Mua sắm, đấu thầu; Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 13754 (Drive). Ngày chưa rõ."
},
  {
"loai": "Quyết định",
"so_hieu": "624/QĐ-HĐTVCSDT",
"ngay": "2025-12-10",
"co_quan": "Hội đồng thành viên Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quyết định của HĐTV Công ty (quy chế mua sắm/lựa chọn nhà thầu nội bộ)",
"noi_dung_ap_dung": "Phân cấp, trình tự mua sắm của Công ty.",
"linh_vuc": "Mua sắm, đấu thầu; Tài chính, kế toán",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 2564, hồ sơ thẩm định (Drive). Tên quy chế cần mở văn bản gốc."
},
  {
"loai": "Thông tư",
"so_hieu": "99/2025/TT-BTC",
"ngay": "2025-10-27",
"co_quan": "Bộ Tài chính",
"trich_yeu": "Hướng dẫn Chế độ kế toán doanh nghiệp",
"noi_dung_ap_dung": "Kế toán, chứng từ, thanh toán.",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (3 tài liệu)."
},
  {
"loai": "Quyết định",
"so_hieu": "745/QĐ-CSDT",
"ngay": null,
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Quy chế chi tiêu nội bộ của Công ty",
"noi_dung_ap_dung": "Mức chi, thanh toán, hội họp, công tác phí.",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Tên file Drive ghi \"795\", nội dung ghi \"Số: 745/QĐ-CSDT\"; cần mở bản gốc xác nhận số/ngày. Hệ thống qlvbcs.vrg.vn có QĐ 795/QĐ-CSDT ngày 09/12/2026 (Quy chế chi tiêu nội bộ), xem dòng 795 bên dưới; 745 trên hệ thống là Giấy ủy quyền 745/UQ-CSDT ngày 13/05/2026."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1023/KHĐT",
"ngay": "2019-09-17",
"co_quan": "Phòng Kế hoạch - Đầu tư (Công ty)",
"trich_yeu": "Theo dõi, báo cáo tài sản, vật tư không còn sử dụng tại các đơn vị trực thuộc",
"noi_dung_ap_dung": "Báo cáo tài sản, vật tư không dùng.",
"linh_vuc": "Đất đai, tài sản, xây dựng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Đã dùng khi lập báo cáo; email khdt@caosudautieng.com.vn."
},
  {
"loai": "Nghị quyết",
"so_hieu": "204/2025/QH15",
"ngay": null,
"co_quan": "Quốc hội",
"trich_yeu": "Nghị quyết về tỷ lệ % tính thuế giá trị gia tăng (trên hóa đơn)",
"noi_dung_ap_dung": "Thuế GTGT trên hóa đơn.",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của hóa đơn trong Drive."
},
  {
"loai": "Bộ luật",
"so_hieu": "45/2019/QH14",
"ngay": "2019-11-20",
"co_quan": "Quốc hội",
"trich_yeu": "Bộ luật Lao động",
"noi_dung_ap_dung": "Hợp đồng, thời giờ làm việc, nghỉ ngơi, lương, kỷ luật.",
"linh_vuc": "Tiền lương, chế độ, BHXH; Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Dòng mẫu; Luật sửa đổi hiệu lực 01/03/2027 theo thông tin phiên trước, cần tra."
},
  {
"loai": "Nghị định",
"so_hieu": "145/2020/NĐ-CP",
"ngay": "2020-12-14",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều của Bộ luật Lao động về điều kiện lao động và quan hệ lao động",
"noi_dung_ap_dung": "Thời giờ làm việc, làm thêm giờ, đối thoại, QC dân chủ.",
"linh_vuc": "Tiền lương, chế độ, BHXH; Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH liên tịch Hội nghị NLĐ 2027 (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "73/2024/NĐ-CP",
"ngay": "2024-06-30",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định mức lương cơ sở và chế độ tiền lương",
"noi_dung_ap_dung": "Mức lương cơ sở 2,34 triệu đồng từ 01/7/2024.",
"linh_vuc": "Tiền lương, chế độ, BHXH",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (142 đề nghị phê duyệt giá KCB). Kiểm tra mức lương cơ sở hiện hành."
},
  {
"loai": "Nghị định",
"so_hieu": "293/2025/NĐ-CP",
"ngay": "2025-11-10",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định mức lương tối thiểu đối với người lao động theo hợp đồng lao động",
"noi_dung_ap_dung": "Lương tối thiểu vùng.",
"linh_vuc": "Tiền lương, chế độ, BHXH",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của TB 1761 nâng lương đợt 2/2026 (Drive)."
},
  {
"loai": "Luật",
"so_hieu": "41/2024/QH15",
"ngay": "2024-06-29",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Bảo hiểm xã hội",
"noi_dung_ap_dung": "Chế độ BHXH.",
"linh_vuc": "Tiền lương, chế độ, BHXH",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Tên trong Drive \"Luật Bảo hiểm xã hội năm 2024\"; số hiệu/ngày theo hiểu biết chung, cần tra."
},
  {
"loai": "Thông tư",
"so_hieu": "10/2020/TT-BLĐTBXH",
"ngay": "2020-11-12",
"co_quan": "Bộ LĐ-TB&XH",
"trich_yeu": "Hướng dẫn nội dung HĐLĐ, hội đồng thương lượng tập thể và nghề, công việc ảnh hưởng xấu tới chức năng sinh sản, nuôi con",
"noi_dung_ap_dung": "Lao động nữ, HĐLĐ.",
"linh_vuc": "Tiền lương, chế độ, BHXH",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Luật",
"so_hieu": "06/2022/QH15",
"ngay": "2022-06-15",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Thi đua, khen thưởng",
"noi_dung_ap_dung": "Danh hiệu, hình thức khen thưởng.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (CV 36/2026/TT-BYT). Số hiệu theo hiểu biết chung, cần tra."
},
  {
"loai": "Luật",
"so_hieu": "36/2018/QH14",
"ngay": "2018-11-20",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Phòng, chống tham nhũng (đã sửa đổi bởi Luật 59/2020/QH14, 81/2025/QH15, 132/2025/QH15)",
"noi_dung_ap_dung": "Kê khai tài sản, thu nhập.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân; Đất đai, tài sản, xây dựng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH 2178, QĐ 812 (Drive). Số hiệu 3 luật sửa đổi lấy từ Drive."
},
  {
"loai": "Nghị định",
"so_hieu": "164/2026/NĐ-CP",
"ngay": "2026-05-15",
"co_quan": "Chính phủ",
"trich_yeu": "Kiểm soát tài sản, thu nhập của người có chức vụ, quyền hạn",
"noi_dung_ap_dung": "Kê khai tài sản, thu nhập 2026.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân; Đất đai, tài sản, xây dựng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH 2178, hướng dẫn kê khai (Drive)."
},
  {
"loai": "Kế hoạch",
"so_hieu": "2520/KH-CSVN",
"ngay": "2026-09-08",
"co_quan": "Tập đoàn Công nghiệp Cao su Việt Nam",
"trich_yeu": "Kế hoạch kiểm soát tài sản, thu nhập 2026 (căn cứ trong KH 2178)",
"noi_dung_ap_dung": "Tổ chức kê khai tài sản thu nhập.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH 2178 (Drive)."
},
  {
"loai": "Luật",
"so_hieu": "55/2024/QH15",
"ngay": "2024-11-29",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ",
"noi_dung_ap_dung": "PCCC, CNCH.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH PCCC mùa khô 2026-2027 (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "105/2025/NĐ-CP",
"ngay": "2025-05-15",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều và biện pháp thi hành Luật PCCC và CNCH",
"noi_dung_ap_dung": "Hồ sơ, điều kiện PCCC cơ sở.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH PCCC, Biên bản kiểm tra PCCC (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "36/2025/TT-BCA",
"ngay": "2025-05-15",
"co_quan": "Bộ Công an",
"trich_yeu": "Quy định chi tiết một số điều của Luật PCCC và CNCH và NĐ 105/2025/NĐ-CP",
"noi_dung_ap_dung": "Hướng dẫn nghiệp vụ PCCC; có điều khoản hiệu lực 15/9/2026.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH PCCC mùa khô (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "106/2025/NĐ-CP",
"ngay": null,
"co_quan": "Chính phủ",
"trich_yeu": "Quy định xử phạt vi phạm hành chính trong lĩnh vực PCCC và CNCH",
"noi_dung_ap_dung": "Xử phạt vi phạm PCCC.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH PCCC mùa khô (Drive). Ngày chưa rõ."
},
  {
"loai": "Nghị định",
"so_hieu": "290/2026/NĐ-CP",
"ngay": "2026-07-21",
"co_quan": "Chính phủ",
"trich_yeu": "Nghị định về lực lượng bảo vệ (nhiệm vụ, quyền hạn, trang bị)",
"noi_dung_ap_dung": "Bảo vệ cơ quan, doanh nghiệp; hiệu lực 15/9/2026.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 1370/CSDT-BVPC&TT ngày 18/8/2026 (Drive). Trích yếu viết theo nội dung CV, cần tra."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1370/CSDT-BVPC&TT",
"ngay": "2026-08-18",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Công văn: Triển khai NĐ 290/2026/NĐ-CP và tăng cường phòng, chống mất cắp mủ, tài sản",
"noi_dung_ap_dung": "Nhiệm vụ bảo vệ, phòng chống mất cắp.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Văn bản nội bộ Công ty (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "168/2024/NĐ-CP",
"ngay": "2024-12-26",
"co_quan": "Chính phủ",
"trich_yeu": "Xử phạt vi phạm hành chính về trật tự, an toàn giao thông đường bộ",
"noi_dung_ap_dung": "Chấp hành pháp luật giao thông của người lao động.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 1678 (Drive); sửa đổi bởi NĐ 238/2026/NĐ-CP ngày 26/6/2026."
},
  {
"loai": "Nghị định",
"so_hieu": "63/2026/NĐ-CP",
"ngay": "2026-02-28",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều và biện pháp thi hành Luật Bảo vệ bí mật nhà nước",
"noi_dung_ap_dung": "Bí mật nhà nước.",
"linh_vuc": "Văn thư, lưu trữ, hành chính; An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Quyết định",
"so_hieu": "649/QĐ-CSDT",
"ngay": "2025-08-25",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy trình bảo vệ trật tự, an ninh (cùng bộ QĐ 640, 641, 642 ngày 25/8/2025: tiếp công nhân, giải quyết khiếu nại, tố cáo)",
"noi_dung_ap_dung": "Quy trình nội bộ.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh; Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Từ email; chỉ đối chiếu số/ngày; tên từng QĐ cần mở bản gốc."
},
  {
"loai": "Luật",
"so_hieu": "84/2015/QH13",
"ngay": "2015-06-25",
"co_quan": "Quốc hội",
"trich_yeu": "Luật An toàn, vệ sinh lao động",
"noi_dung_ap_dung": "ATVSLĐ, bệnh nghề nghiệp.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh; Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Dòng mẫu; kiểm tra sửa đổi."
},
  {
"loai": "Thông tư",
"so_hieu": "19/2016/TT-BYT",
"ngay": "2016-06-30",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn quản lý vệ sinh lao động và sức khỏe người lao động",
"noi_dung_ap_dung": "Khám sức khỏe người lao động, vệ sinh lao động.",
"linh_vuc": "Khám sức khỏe, bệnh nghề nghiệp; An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Thông tư",
"so_hieu": "56/2025/TT-BYT",
"ngay": "2025-12-31",
"co_quan": "Bộ Y tế",
"trich_yeu": "Hướng dẫn quản lý bệnh nghề nghiệp",
"noi_dung_ap_dung": "Khám, giám định, quản lý bệnh nghề nghiệp.",
"linh_vuc": "Khám sức khỏe, bệnh nghề nghiệp; An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ thành lập đoàn KSK (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "36/2019/TT-BLĐTBXH",
"ngay": "2019-12-30",
"co_quan": "Bộ LĐ-TB&XH",
"trich_yeu": "Hướng dẫn về ATVSLĐ (máy, thiết bị, vật tư, chất có yêu cầu nghiêm ngặt)",
"noi_dung_ap_dung": "Kiểm định, báo cáo thiết bị nghiêm ngặt ATVSLĐ.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của TB 1437/TB-CSDT ngày 26/8/2026 (Drive). Trích yếu theo snippet."
},
  {
"loai": "Thông tư",
"so_hieu": "29/2021/TT-BLĐTBXH",
"ngay": "2021-12-28",
"co_quan": "Bộ LĐ-TB&XH",
"trich_yeu": "Quy định tiêu chuẩn phân loại lao động theo điều kiện lao động",
"noi_dung_ap_dung": "Phân loại lao động.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh; Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Thông tư",
"so_hieu": "07/2016/TT-BLĐTBXH",
"ngay": "2016-05-15",
"co_quan": "Bộ LĐ-TB&XH",
"trich_yeu": "Quy định một số nội dung tổ chức thực hiện công tác ATVSLĐ đối với cơ sở sản xuất, kinh doanh",
"noi_dung_ap_dung": "Tổ chức ATVSLĐ ở cơ sở.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Quyết định",
"so_hieu": "1613/BYT-QĐ",
"ngay": "1997-08-15",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Tiêu chuẩn phân loại sức khỏe để khám tuyển, khám nhân đạo cho người lao động",
"noi_dung_ap_dung": "Phân loại sức khỏe người lao động.",
"linh_vuc": "Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ thành lập đoàn KSK (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "42/2025/TT-BYT",
"ngay": null,
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định về tiêu chuẩn sức khỏe của người điều khiển phương tiện giao thông đường sắt",
"noi_dung_ap_dung": "Tiêu chuẩn sức khỏe lái tàu.",
"linh_vuc": "Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ thành lập đoàn KSK (Drive)."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1753/TB-CSDT",
"ngay": "2026-10-08",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Thông báo: Khám sức khỏe định kỳ và khám bệnh nghề nghiệp CB, CN Công ty lần II năm 2026",
"noi_dung_ap_dung": "Kế hoạch KSK lần II/2026.",
"linh_vuc": "Khám sức khỏe, bệnh nghề nghiệp",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Văn bản nội bộ Công ty (Drive)."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1437/TB-CSDT",
"ngay": "2026-08-26",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Thông báo: Rà soát, lập báo cáo tình trạng sử dụng các loại máy, thiết bị, vật tư, chất có yêu cầu nghiêm ngặt về ATVSLĐ",
"noi_dung_ap_dung": "Báo cáo thiết bị ATVSLĐ.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Văn bản nội bộ Công ty (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "332/2025/NĐ-CP",
"ngay": "2025-12-18",
"co_quan": "Chính phủ",
"trich_yeu": "Bảo đảm an toàn bức xạ, an toàn, an ninh, thanh sát hạt nhân; thông báo, khai báo, cấp phép, thanh tra, kiểm tra",
"noi_dung_ap_dung": "Giấy phép tiến hành công việc bức xạ, ứng phó sự cố.",
"linh_vuc": "An toàn bức xạ",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 11758/SYT, Kế hoạch ứng phó sự cố bức xạ (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "59/2025/TT-BKHCN",
"ngay": "2025-12-31",
"co_quan": "Bộ KH&CN",
"trich_yeu": "Quy định về bảo đảm an toàn bức xạ và ứng phó sự cố bức xạ và hạt nhân",
"noi_dung_ap_dung": "Hồ sơ cấp phép, ứng phó sự cố.",
"linh_vuc": "An toàn bức xạ",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Kế hoạch ứng phó sự cố bức xạ TXR (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "28/2015/TT-BKHCN",
"ngay": "2015-12-30",
"co_quan": "Bộ KH&CN",
"trich_yeu": "Ban hành Quy chuẩn kỹ thuật quốc gia đối với thiết bị X-quang chẩn đoán y tế (QCVN 11:2015/BKHCN)",
"noi_dung_ap_dung": "Kiểm định, an toàn thiết bị X-quang.",
"linh_vuc": "An toàn bức xạ",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Báo cáo kiểm định X-quang (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "08/2022/NĐ-CP",
"ngay": "2022-01-10",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều của Luật Bảo vệ môi trường",
"noi_dung_ap_dung": "Chất thải, giấy phép môi trường.",
"linh_vuc": "Môi trường, chất thải y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của HĐ chất thải y tế (Drive). Đã được NĐ 05/2025/NĐ-CP sửa đổi."
},
  {
"loai": "Nghị định",
"so_hieu": "05/2025/NĐ-CP",
"ngay": "2025-01-06",
"co_quan": "Chính phủ",
"trich_yeu": "Sửa đổi, bổ sung một số điều của NĐ 08/2022/NĐ-CP",
"noi_dung_ap_dung": "Chất thải, môi trường.",
"linh_vuc": "Môi trường, chất thải y tế",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Thông tư",
"so_hieu": "02/2022/TT-BTNMT",
"ngay": "2022-01-10",
"co_quan": "Bộ TN&MT",
"trich_yeu": "Quy định chi tiết thi hành một số điều của Luật Bảo vệ môi trường",
"noi_dung_ap_dung": "Phân loại, lưu giữ, vận chuyển chất thải nguy hại, mã CTNH.",
"linh_vuc": "Môi trường, chất thải y tế",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Kiểm tra TT 07/2025/TT-BTNMT."
},
  {
"loai": "Thông tư",
"so_hieu": "07/2025/TT-BTNMT",
"ngay": "2025-02-28",
"co_quan": "Bộ TN&MT",
"trich_yeu": "Quy định chi tiết thi hành một số điều của Luật Bảo vệ môi trường",
"noi_dung_ap_dung": "Chất thải.",
"linh_vuc": "Môi trường, chất thải y tế",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Trích yếu cần đối chiếu."
},
  {
"loai": "Thông tư",
"so_hieu": "20/2021/TT-BYT",
"ngay": "2021-11-26",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định về quản lý chất thải y tế trong phạm vi khuôn viên cơ sở y tế",
"noi_dung_ap_dung": "Phân loại, thu gom, báo cáo chất thải y tế.",
"linh_vuc": "Môi trường, chất thải y tế",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (báo cáo quản lý chất thải y tế)."
},
  {
"loai": "Luật",
"so_hieu": "91/2025/QH15",
"ngay": "2025-06-26",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Bảo vệ dữ liệu cá nhân",
"noi_dung_ap_dung": "Xử lý dữ liệu cá nhân, dữ liệu nhạy cảm.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV góp ý gói thầu ATTT (Drive)."
},
  {
"loai": "Luật",
"so_hieu": "116/2025/QH15",
"ngay": "2025-12-10",
"co_quan": "Quốc hội",
"trich_yeu": "Luật An ninh mạng",
"noi_dung_ap_dung": "An ninh mạng.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV góp ý gói thầu ATTT (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "356/2025/NĐ-CP",
"ngay": "2025-12-31",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều và biện pháp thi hành Luật Bảo vệ dữ liệu cá nhân",
"noi_dung_ap_dung": "Dữ liệu cá nhân.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của QĐ phân công nhiệm vụ chuyên môn (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "331/2026/NĐ-CP",
"ngay": "2026-08-19",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định về bảo vệ an ninh mạng đối với hệ thống thông tin",
"noi_dung_ap_dung": "Cấp độ an toàn thông tin, hệ thống thông tin.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive; trích yếu theo snippet, cần đối chiếu."
},
  {
"loai": "Nghị định",
"so_hieu": "85/2016/NĐ-CP",
"ngay": "2016-07-01",
"co_quan": "Chính phủ",
"trich_yeu": "Về bảo đảm an toàn hệ thống thông tin theo cấp độ",
"noi_dung_ap_dung": "Cấp độ an toàn thông tin.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "331/2026/NĐ-CP",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Kiểm tra sau NĐ 331/2026."
},
  {
"loai": "Nghị định",
"so_hieu": "13/2023/NĐ-CP",
"ngay": "2023-04-17",
"co_quan": "Chính phủ",
"trich_yeu": "Bảo vệ dữ liệu cá nhân",
"noi_dung_ap_dung": "Dữ liệu cá nhân.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "356/2025/NĐ-CP",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 102 (Drive)."
},
  {
"loai": "Quyết định",
"so_hieu": "5316/QĐ-BYT",
"ngay": "2020-12-22",
"co_quan": "Bộ Y tế",
"trich_yeu": "Kế hoạch thực hiện Chương trình chuyển đổi số y tế đến 2025, định hướng 2030",
"noi_dung_ap_dung": "Chuyển đổi số y tế.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Đề án CĐS (Drive)."
},
  {
"loai": "Văn bản khác",
"so_hieu": "977/SYT-CNTT",
"ngay": "2025-07-23",
"co_quan": "Sở Y tế TP. Hồ Chí Minh",
"trich_yeu": "Công văn: Phần mềm liên thông văn bản dùng chung",
"noi_dung_ap_dung": "Kết nối, liên thông văn bản.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử; Văn thư, lưu trữ, hành chính",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Từ email."
},
  {
"loai": "Quyết định",
"so_hieu": "2551/QĐ-BYT",
"ngay": "2026-08-10",
"co_quan": "Bộ Y tế",
"trich_yeu": "Ban hành Quy chế quản lý, vận hành, khai thác Phần mềm Thống kê y tế",
"noi_dung_ap_dung": "Báo cáo thống kê trên phần mềm.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV 11532 (Drive)."
},
  {
"loai": "Thông tư",
"so_hieu": "23/2025/TT-BYT",
"ngay": "2025-06-28",
"co_quan": "Bộ Y tế",
"trich_yeu": "Quy định chế độ báo cáo thống kê ngành y tế và Sổ theo dõi tử vong tại cộng đồng (Sổ A6)",
"noi_dung_ap_dung": "Báo cáo thống kê.",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử; Chất lượng bệnh viện, an toàn người bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Nghị định",
"so_hieu": "165/2026/NĐ-CP",
"ngay": "2026-05-15",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết và hướng dẫn thi hành một số điều của Luật Phòng bệnh",
"noi_dung_ap_dung": "Phòng bệnh, tiêm chủng.",
"linh_vuc": "Y tế dự phòng, tiêm chủng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Nghị định",
"so_hieu": "90/2026/NĐ-CP",
"ngay": "2026-03-30",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định xử phạt vi phạm hành chính trong lĩnh vực y tế",
"noi_dung_ap_dung": "Xử phạt trong lĩnh vực y tế.",
"linh_vuc": "Khám bệnh, chữa bệnh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Hội nghị giao ban (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "15/2018/NĐ-CP",
"ngay": "2018-02-02",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết thi hành một số điều của Luật An toàn thực phẩm",
"noi_dung_ap_dung": "ATTP.",
"linh_vuc": "Y tế dự phòng, tiêm chủng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Quyết định",
"so_hieu": "73/QĐ-HĐTV-CSDT",
"ngay": "2017-05-05",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Điều lệ tổ chức và hoạt động của Bệnh viện đa khoa Cao su Dầu Tiếng",
"noi_dung_ap_dung": "Điều lệ BV.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Kiểm tra sau Phương án sắp xếp (QĐ 200/QĐ-HĐTVCSDT)."
},
  {
"loai": "Quyết định",
"so_hieu": "200/QĐ-HĐTVCSDT",
"ngay": "2026-05-12",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Phương án chi tiết sắp xếp, tái cơ cấu Bệnh viện đa khoa Cao su Dầu Tiếng",
"noi_dung_ap_dung": "Tái cơ cấu BV.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Văn bản khác",
"so_hieu": "135/HĐQTCSVN-TCCB",
"ngay": "2026-03-05",
"co_quan": "Tập đoàn Công nghiệp Cao su Việt Nam",
"trich_yeu": "Công văn: Chủ trương thực hiện phương án sắp xếp, cơ cấu lại BVĐK Cao su Dầu Tiếng",
"noi_dung_ap_dung": "Tái cơ cấu BV.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Quyết định",
"so_hieu": "140/QĐ-CSDT-TCCB-ĐT",
"ngay": "2017-04-13",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Giao tự chủ một phần tại Bệnh viện",
"noi_dung_ap_dung": "Tự chủ tài chính.",
"linh_vuc": "Tổ chức bộ máy, nhân sự; Tài chính, kế toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive."
},
  {
"loai": "Quyết định",
"so_hieu": "365/QĐ-CSDT",
"ngay": "2024-05-17",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kiện toàn Quy chế dân chủ ở cơ sở tại nơi làm việc",
"noi_dung_ap_dung": "Hội nghị NLĐ, đối thoại.",
"linh_vuc": "Đảng, đoàn thể, người lao động; Tiền lương, chế độ, BHXH",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH liên tịch Hội nghị NLĐ 2027 (Drive)."
},
  {
"loai": "Luật",
"so_hieu": "10/2022/QH15",
"ngay": "2022-11-10",
"co_quan": "Quốc hội",
"trich_yeu": "Luật Thực hiện dân chủ ở cơ sở",
"noi_dung_ap_dung": "Dân chủ ở cơ sở.",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (NĐ 59/2023). Số/ngày theo hiểu biết chung, cần tra."
},
  {
"loai": "Nghị định",
"so_hieu": "59/2023/NĐ-CP",
"ngay": "2023-08-14",
"co_quan": "Chính phủ",
"trich_yeu": "Quy định chi tiết một số điều của Luật Thực hiện dân chủ ở cơ sở",
"noi_dung_ap_dung": "Dân chủ ở cơ sở.",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của KH liên tịch Hội nghị NLĐ 2027 (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "115/2020/NĐ-CP",
"ngay": "2020-09-25",
"co_quan": "Chính phủ",
"trich_yeu": "Tuyển dụng, sử dụng và quản lý viên chức",
"noi_dung_ap_dung": "Viên chức.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive (QĐ 1289 tiêu chuẩn bổ nhiệm)."
},
  {
"loai": "Nghị định",
"so_hieu": "85/2023/NĐ-CP",
"ngay": "2023-12-07",
"co_quan": "Chính phủ",
"trich_yeu": "Sửa đổi, bổ sung một số điều của NĐ 115/2020/NĐ-CP",
"noi_dung_ap_dung": "Viên chức.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": ""
},
  {
"loai": "Nghị định",
"so_hieu": "181/2026/NĐ-CP",
"ngay": "2026-05-21",
"co_quan": "Chính phủ",
"trich_yeu": "Quản lý người giữ chức danh, chức vụ và người đại diện phần vốn nhà nước tại doanh nghiệp",
"noi_dung_ap_dung": "Quản lý cán bộ doanh nghiệp.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của TB 364 (Drive)."
},
  {
"loai": "Nghị định",
"so_hieu": "365/2025/NĐ-CP",
"ngay": "2025-12-31",
"co_quan": "Chính phủ",
"trich_yeu": "Giám sát, kiểm tra, đánh giá, xếp loại, báo cáo và công khai thông tin trong quản lý và đầu tư vốn nhà nước tại doanh nghiệp",
"noi_dung_ap_dung": "Đánh giá định kỳ.",
"linh_vuc": "Tổ chức bộ máy, nhân sự; Tài chính, kế toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của TB 364 (Drive)."
},
  {
"loai": "Văn bản khác",
"so_hieu": "45-HD/BTCTW",
"ngay": "2025-11-21",
"co_quan": "Ban Tổ chức Trung ương",
"trich_yeu": "Hướng dẫn: Hướng dẫn một số nội dung Quy định 377-QĐ/TW ngày 08/10/2025 của Bộ Chính trị",
"noi_dung_ap_dung": "Công tác cán bộ, quy hoạch.",
"linh_vuc": "Tổ chức bộ máy, nhân sự; Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của TB rà soát quy hoạch (Drive)."
},
  {
"loai": "Văn bản khác",
"so_hieu": "50-CT/TW",
"ngay": "2025-07-23",
"co_quan": "Ban Bí thư",
"trich_yeu": "Chỉ thị: Chỉ thị về sinh hoạt cấp ủy, chi bộ",
"noi_dung_ap_dung": "Sinh hoạt chi bộ.",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Kế hoạch chi bộ (Drive)."
},
  {
"loai": "Quyết định",
"so_hieu": "41/2026/QĐ-UBND",
"ngay": "2026-06-26",
"co_quan": "UBND TP. Hồ Chí Minh",
"trich_yeu": "Phân cấp quản lý đất đai",
"noi_dung_ap_dung": "Thủ tục đất đai, cấp GCNQSDĐ.",
"linh_vuc": "Đất đai, tài sản, xây dựng",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV đề nghị cấp GCNQSDĐ (Drive). Trích yếu theo snippet."
},
  {
"loai": "Quyết định",
"so_hieu": "44/2026/QĐ-UBND",
"ngay": null,
"co_quan": "UBND TP. Hồ Chí Minh",
"trich_yeu": "Chủ trương sắp xếp, cơ cấu lại Bệnh viện Đa khoa Cao su Dầu Tiếng (nội dung theo snippet)",
"noi_dung_ap_dung": "Sắp xếp lại BV.",
"linh_vuc": "Tổ chức bộ máy, nhân sự; Đất đai, tài sản, xây dựng",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của Drive. Cần mở bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "863/QĐ-UBND",
"ngay": "2015-04-10",
"co_quan": "UBND tỉnh/TP",
"trich_yeu": "Thu hồi đất, giao đất (Sân bay Dầu Tiếng)",
"noi_dung_ap_dung": "Cơ sở pháp lý đất.",
"linh_vuc": "Đất đai, tài sản, xây dựng",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Số/ngày lấy từ phần \"Căn cứ\" của CV cấp GCNQSDĐ (Drive)."
},
  {
"loai": "Quyết định",
"so_hieu": "542/QĐ-HĐTVCSDT",
"ngay": "2025-11-13",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Quy chế Thi đua, khen thưởng của Công ty",
"noi_dung_ap_dung": "Căn cứ xét thi đua, khen thưởng trong Công ty, kể cả Bệnh viện.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "104/QĐ-HĐTVCSDT (2022)",
"ngay": "2022-05-19",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Sửa đổi, bổ sung Quy chế thi đua, khen thưởng",
"noi_dung_ap_dung": "Sửa đổi, bổ sung Quy chế thi đua, khen thưởng bản 2022.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Trùng số với QĐ 104/QĐ-HĐTVCSDT ngày 25/02/2026 (quy chế mua sắm). Cần xem còn hiệu lực sau QĐ 542."
},
  {
"loai": "Quyết định",
"so_hieu": "813/QĐ-CSDT",
"ngay": "2025-12-04",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Quy chế chấm điểm thi đua lao động sản xuất đối với cá nhân và tập thể",
"noi_dung_ap_dung": "Chấm điểm thi đua lao động sản xuất cá nhân, tập thể.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Cần đối chiếu điều khoản thay thế QĐ 440 và QĐ 215."
},
  {
"loai": "Quyết định",
"so_hieu": "440/QĐ-CSDT",
"ngay": "2023-10-04",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế chấm điểm thi đua lao động sản xuất đối với cá nhân và tập thể trực thuộc Công ty",
"noi_dung_ap_dung": "Chấm điểm thi đua lao động sản xuất cá nhân, tập thể (bản 2023).",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Có thể đã được QĐ 813/QĐ-CSDT thay thế, cần mở văn bản."
},
  {
"loai": "Quyết định",
"so_hieu": "215/QĐ-CSDT",
"ngay": "2022-05-18",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế chấm điểm thi đua lao động sản xuất đối với cá nhân và tập thể trực thuộc Công ty",
"noi_dung_ap_dung": "Chấm điểm thi đua lao động sản xuất cá nhân, tập thể (bản 2022).",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Có thể đã được QĐ 440 hoặc QĐ 813 thay thế, cần mở văn bản."
},
  {
"loai": "Quyết định",
"so_hieu": "78/QĐ-CSDT",
"ngay": "2026-01-26",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Quy chế và hoạt động Cụm thi đua cơ sở trực thuộc Công ty",
"noi_dung_ap_dung": "Tổ chức và hoạt động Cụm thi đua cơ sở trực thuộc Công ty.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "436/QĐ-HĐTVCSDT",
"ngay": "2026-08-21",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kiện toàn Hội đồng Thi đua Khen thưởng Công ty",
"noi_dung_ap_dung": "Thành phần Hội đồng Thi đua Khen thưởng Công ty (bản kiện toàn mới nhất thấy trên hệ thống).",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "2113/CSDT-TCLĐTL",
"ngay": "2026-12-03",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Công văn: Xét khen thưởng năm 2026",
"noi_dung_ap_dung": "Hướng dẫn xét khen thưởng năm 2026.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1998/CSDT-TCLĐTL",
"ngay": "2026-11-12",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Công văn: Hướng dẫn khen thưởng các điển hình tiên tiến trong sự nghiệp phát triển văn hóa (theo VB 3060-CSVN-TCCB ngày 02/11/2026 của Tập đoàn)",
"noi_dung_ap_dung": "Hướng dẫn khen thưởng các điển hình tiên tiến.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1076/TB-CSDT",
"ngay": "2026-07-03",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Thông báo: Mức tiền thưởng các danh hiệu thi đua và hình thức khen thưởng theo mức lương cơ sở",
"noi_dung_ap_dung": "Mức tiền thưởng danh hiệu thi đua và hình thức khen thưởng theo mức lương cơ sở.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "731/QĐ-CSDT",
"ngay": "2026-11-11",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kiện toàn Ban Tổ chức các lớp đào tạo và Ban đào tạo nội bộ Công ty",
"noi_dung_ap_dung": "Thành phần Ban tổ chức các lớp đào tạo và Ban đào tạo nội bộ (bản kiện toàn mới nhất).",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1097/TB-CSDT",
"ngay": "2026-07-07",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Thông báo: Đăng ký tham gia các lớp đào tạo trình độ Đại học và Thạc sĩ năm học 2026-2027",
"noi_dung_ap_dung": "Đăng ký các lớp đại học, thạc sĩ năm học 2026-2027.",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "491/QĐ-HĐTVCSDT",
"ngay": "2024-10-17",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế quản lý người giữ chức danh, chức vụ tại Công ty và Người đại diện phần vốn, Kiểm soát viên",
"noi_dung_ap_dung": "Quản lý người giữ chức danh, chức vụ tại Công ty và Người đại diện phần vốn.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "505/QĐ-CSDT",
"ngay": "2025-07-01",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế hoạt động của Văn phòng Công ty",
"noi_dung_ap_dung": "Mẫu tham khảo về tổ chức, hoạt động của Văn phòng Công ty.",
"linh_vuc": "Văn thư, lưu trữ, hành chính",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "658/QĐ-HĐTVCSDT",
"ngay": "2025-12-22",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kiện toàn Ban chỉ đạo và Tổ công tác rà soát, xây dựng các quy chế, quy định mới liên quan SXKD và đầu tư",
"noi_dung_ap_dung": "Ban chỉ đạo và Tổ công tác rà soát, xây dựng các quy chế, quy định nội bộ.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Kế hoạch",
"so_hieu": "1158/KH-CSDT",
"ngay": "2026-07-16",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kế hoạch kiểm tra việc thực hiện quy chế làm việc, quy chế quản lý, quy tắc ứng xử tại các đơn vị trực thuộc",
"noi_dung_ap_dung": "Kiểm tra thực hiện quy chế làm việc, quy chế quản lý, quy tắc ứng xử (kỳ 6 tháng đầu năm 2026).",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Kiểm tra theo kỳ 6 tháng, có kế hoạch và thông báo đánh giá hằng kỳ."
},
  {
"loai": "Quyết định",
"so_hieu": "572/QĐ-CSDT",
"ngay": "2026-08-22",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kiện toàn Ban chỉ đạo xây dựng và thực hiện quy chế dân chủ cơ sở tại nơi làm việc",
"noi_dung_ap_dung": "Ban chỉ đạo xây dựng và thực hiện Quy chế dân chủ ở cơ sở tại nơi làm việc (bản kiện toàn mới nhất).",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Quy chế dân chủ hiện có QĐ 365/QĐ-CSDT (17/5/2024) ở dòng riêng."
},
  {
"loai": "Quyết định",
"so_hieu": "170/QĐ-CSDT",
"ngay": "2017-05-03",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Quy chế công tác văn thư và lưu trữ",
"noi_dung_ap_dung": "Quy chế công tác văn thư và lưu trữ của Công ty.",
"linh_vuc": "Văn thư, lưu trữ, hành chính",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Bản cũ nhất thấy trên hệ thống, cần xem còn hiệu lực."
},
  {
"loai": "Văn bản khác",
"so_hieu": "577/CSDT-VPCT",
"ngay": "2023-06-13",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Công văn: Nhắc nhở một số nghiệp vụ liên quan đến công tác văn thư",
"noi_dung_ap_dung": "Nhắc nhở một số nghiệp vụ công tác văn thư.",
"linh_vuc": "Văn thư, lưu trữ, hành chính",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "384/QĐ-CSDT",
"ngay": null,
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Nội quy lao động của Công ty",
"noi_dung_ap_dung": "Nội quy lao động của Công ty, căn cứ xử lý kỷ luật.",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Chỉ thấy số 384 qua TB 768/TB-CSDT (19/7/2023). Chưa rõ ngày ban hành, cần mở văn bản."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1433/CSDT-TCLĐTL",
"ngay": "2025-10-21",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Công văn: Tăng cường tuyên truyền, phổ biến Nội quy lao động Công ty; nâng cao trách nhiệm người đứng đầu đơn vị",
"noi_dung_ap_dung": "Tăng cường phổ biến Nội quy lao động, nâng cao trách nhiệm chấp hành.",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "1035/TB-CSDT",
"ngay": "2024-08-23",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Thông báo: Nhắc nhở các đơn vị xử lý kỷ luật đúng theo Nội quy lao động Công ty",
"noi_dung_ap_dung": "Xử lý kỷ luật đúng theo Nội quy lao động Công ty.",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "643/QĐ-CSDT",
"ngay": "2025-08-25",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế phòng, chống tham nhũng, thực hành tiết kiệm, chống lãng phí và hoạt động của Tổ thường trực",
"noi_dung_ap_dung": "Phòng, chống tham nhũng, thực hành tiết kiệm, chống lãng phí.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "638/QĐ-CSDT",
"ngay": "2025-08-25",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế tổ chức, hoạt động thanh tra và trình tự, thủ tục tiến hành một cuộc thanh tra",
"noi_dung_ap_dung": "Tổ chức, hoạt động thanh tra và trình tự, thủ tục tiến hành một cuộc thanh tra.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "639/QĐ-CSDT",
"ngay": "2025-08-25",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế quản lý hoạt động nghiệp vụ bảo vệ",
"noi_dung_ap_dung": "Quản lý hoạt động nghiệp vụ bảo vệ.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "59/QĐ-CSDT",
"ngay": "2026-01-21",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế tổ chức hoạt động của Đội PCCC&CNCH tại Trung tâm Công ty",
"noi_dung_ap_dung": "Quy chế tổ chức hoạt động của Đội PCCC&CNCH tại Trung tâm Công ty.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "60/QĐ-CSDT",
"ngay": "2026-01-21",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Nội quy, quy định PCCC&CNCH tại Trung tâm Công ty",
"noi_dung_ap_dung": "Nội quy, quy định PCCC&CNCH tại Trung tâm Công ty.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Cùng nội dung với QĐ 594/QĐ-CSDT (27/9/2024), cần đối chiếu bản nào còn hiệu lực."
},
  {
"loai": "Quyết định",
"so_hieu": "753a/QĐ-CSDT",
"ngay": "2025-10-23",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế hoạt động mạng lưới an toàn vệ sinh viên và lực lượng sơ cứu, cấp cứu của Công ty",
"noi_dung_ap_dung": "Mạng lưới an toàn vệ sinh viên và lực lượng sơ cứu.",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Số hiệu có chữ a, cần đối chiếu bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "812/QĐ-CSDT",
"ngay": "2026-12-15",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Ban hành Danh mục người có nghĩa vụ kê khai tài sản, thu nhập năm 2026",
"noi_dung_ap_dung": "Danh mục người có nghĩa vụ kê khai tài sản, thu nhập năm 2026.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Kế hoạch",
"so_hieu": "2178/KHLT-CSDT",
"ngay": "2026-12-15",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Kế hoạch tổ chức triển khai công tác kê khai tài sản, thu nhập năm 2026",
"noi_dung_ap_dung": "Kế hoạch triển khai kê khai tài sản, thu nhập năm 2026.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "2179/TB-CSDT",
"ngay": "2026-12-15",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Thông báo: Thực hiện kê khai tài sản, thu nhập năm 2026",
"noi_dung_ap_dung": "Thông báo thực hiện kê khai tài sản, thu nhập năm 2026.",
"linh_vuc": "Thanh tra, khiếu nại, tiếp dân",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "795/QĐ-CSDT",
"ngay": "2026-12-09",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế chi tiêu nội bộ của Công ty",
"noi_dung_ap_dung": "Quy chế chi tiêu nội bộ Công ty, căn cứ các khoản chi của Bệnh viện thuộc Công ty.",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Cần đối chiếu",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Dòng 745/QĐ-CSDT ở trên có thể là cùng văn bản (tên file Drive ghi 795). Cần mở bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "395/QĐ-CSDT",
"ngay": "2022-08-15",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế chi tiêu nội bộ Công ty",
"noi_dung_ap_dung": "Quy chế chi tiêu nội bộ Công ty (bản 2022).",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Cần xem QĐ 795 có thay thế không."
},
  {
"loai": "Quyết định",
"so_hieu": "629/QĐ-CSDT",
"ngay": "2023-12-29",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Bổ sung quy chế chi tiêu nội bộ Công ty",
"noi_dung_ap_dung": "Bổ sung Quy chế chi tiêu nội bộ Công ty.",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Cần xem QĐ 795 có thay thế không."
},
  {
"loai": "Quyết định",
"so_hieu": "965/QĐ-CSDT",
"ngay": "2025-12-31",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế quản lý tiền mặt và tiền gửi ngân hàng của Công ty",
"noi_dung_ap_dung": "Quản lý tiền mặt và tiền gửi ngân hàng của Công ty.",
"linh_vuc": "Tài chính, kế toán",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "104/QĐ-HĐTVCSDT (2026)",
"ngay": "2026-02-25",
"co_quan": "HĐTV Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Sửa đổi, bổ sung một số Điều của Quy chế mua sắm ban hành kèm QĐ 624/QĐ-HĐTVCSDT",
"noi_dung_ap_dung": "Sửa đổi, bổ sung Quy chế mua sắm ban hành kèm QĐ 624/QĐ-HĐTVCSDT.",
"linh_vuc": "Mua sắm, đấu thầu",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Trùng số với QĐ 104/QĐ-HĐTVCSDT ngày 19/5/2022 (thi đua khen thưởng)."
},
  {
"loai": "Quyết định",
"so_hieu": "734/QĐ-CSDT",
"ngay": "2026-11-12",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế quản lý và sử dụng xe máy tại Công ty",
"noi_dung_ap_dung": "Quản lý và sử dụng xe máy tại Công ty.",
"linh_vuc": "Đất đai, tài sản, xây dựng",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Quyết định",
"so_hieu": "242/QĐ-CSDT",
"ngay": "2023-07-06",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Quy chế quản lý và sử dụng máy, thiết bị tại Công ty",
"noi_dung_ap_dung": "Quản lý và sử dụng máy, thiết bị tại Công ty.",
"linh_vuc": "Đất đai, tài sản, xây dựng",
"trang_thai": "Cần kiểm tra",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc."
},
  {
"loai": "Văn bản khác",
"so_hieu": "745/UQ-CSDT",
"ngay": "2026-05-13",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Giấy ủy quyền tổ chức đối thoại với NLĐ khi triển khai Phương án chi tiết sắp xếp, tái cơ cấu BVĐK theo QĐ 200/QĐ-HĐTVCSDT ngày 12/5/2026",
"noi_dung_ap_dung": "Giấy ủy quyền tổ chức đối thoại với người lao động khi triển khai Phương án sắp xếp Bệnh viện.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Nhắc đến QĐ 200/QĐ-HĐTVCSDT đã có ở dòng riêng."
},
  {
"loai": "Văn bản khác",
"so_hieu": "885/UQ-CSDT",
"ngay": "2026-06-09",
"co_quan": "Công ty TNHH MTV Cao su Dầu Tiếng",
"trich_yeu": "Giấy ủy quyền ký hợp đồng hợp tác chuyên môn y tế với bác sĩ KCB tại Bệnh viện",
"noi_dung_ap_dung": "Giấy ủy quyền ký hợp đồng hợp tác chuyên môn y tế với bác sĩ khám chữa bệnh tại Bệnh viện.",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"trang_thai": "Còn hiệu lực",
"thay_the_boi": "",
"da_tra": false,
"ghi_chu": "Nguồn: qlvbcs.vrg.vn, Văn bản đến nội bộ, tra 18/12/2026. Mới đọc trích yếu trên danh sách, chưa mở văn bản gốc. Cùng nội dung: 1709/UQ-CSDT (17/12/2025), 1332/UQ-CSDT (24/9/2025)."
}
]$d$::jsonb);
  v_nv := _nap_nhiem_vu($d$[
  {
"nhom": "01. Tổ chức bộ máy, nhân sự",
"noi_dung": "Phương án sắp xếp, tái cơ cấu Bệnh viện; điều lệ tổ chức hoạt động",
"loai_vb": "Tờ trình; Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo chỉ đạo của Công ty",
"nguon": "CV 135/HĐQTCSVN-TCCB; QĐ 200/QĐ-HĐTVCSDT; Phương án sử dụng đất, góp ý (Drive)",
"luu_y": "Căn cứ chủ trương của Tập đoàn, HĐTV; nêu rõ cơ cấu tổ chức.",
"thu_tu": 1
},
  {
"nhom": "01. Tổ chức bộ máy, nhân sự",
"noi_dung": "Rà soát, bổ sung quy hoạch cán bộ lãnh đạo, quản lý giai đoạn 2026-2031",
"loai_vb": "Tờ trình; Biên bản",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo thông báo của Công ty",
"nguon": "TB 423/TB-HĐTVCSDT; CV 32; CV 307 (Drive)",
"luu_y": "Theo Hướng dẫn 45-HD/BTCTW; họp hội nghị quy trình quy hoạch.",
"thu_tu": 2
},
  {
"nhom": "01. Tổ chức bộ máy, nhân sự",
"noi_dung": "Đánh giá định kỳ hằng quý và hằng năm đối với cán bộ lãnh đạo, quản lý",
"loai_vb": "Báo cáo; Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Hằng quý; cuối năm",
"nguon": "CV 24, 34 (Drive); QĐ 588 kiểm điểm, đánh giá, xếp loại",
"luu_y": "Gửi đúng hạn Phòng Tổ chức cán bộ Công ty.",
"thu_tu": 3
},
  {
"nhom": "01. Tổ chức bộ máy, nhân sự",
"noi_dung": "Bổ nhiệm lại chức vụ, bổ nhiệm viên chức quản lý",
"loai_vb": "Tờ trình; Quyết định",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Khi đến hạn bổ nhiệm",
"nguon": "QĐ 462 bổ nhiệm lại PGĐ; TB 1008 thực hiện quy trình bổ nhiệm (Drive)",
"luu_y": "Thực hiện đúng quy trình 5 bước theo quy định của Công ty.",
"thu_tu": 4
},
  {
"nhom": "02. Tiền lương, chế độ, BHXH",
"noi_dung": "Thông báo nâng lương thường xuyên",
"loai_vb": "Thông báo; Quyết định",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo đợt (đợt 2 năm 2026 đã thực hiện)",
"nguon": "TB 1761 (Drive)",
"luu_y": "Đối chiếu thời hạn giữ bậc; lương tối thiểu theo NĐ 293/2025/NĐ-CP.",
"thu_tu": 5
},
  {
"nhom": "02. Tiền lương, chế độ, BHXH",
"noi_dung": "Chấm công, tổng hợp công, công bù hằng tháng",
"loai_vb": "Bảng chấm công",
"ai_ky": "Trưởng khoa/phòng",
"thoi_gian": "Hằng tháng",
"nguon": "Bảng chấm công TCHC 2026",
"luu_y": "Theo ký hiệu X, XT, B, P, O, TC, TP; giữ nguyên quy ước.",
"thu_tu": 6
},
  {
"nhom": "02. Tiền lương, chế độ, BHXH",
"noi_dung": "Hỗ trợ đám tang, chế độ thăm hỏi",
"loai_vb": "Tờ trình",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Khi phát sinh",
"nguon": "Tờ trình hỗ trợ đám tang (Drive)",
"luu_y": "Căn cứ Quy chế chi tiêu nội bộ Công ty.",
"thu_tu": 7
},
  {
"nhom": "03. Mua sắm, đấu thầu, sửa chữa",
"noi_dung": "Mua sắm máy tính bàn phục vụ bệnh án điện tử, vận hành hệ thống",
"loai_vb": "Tờ trình; Quyết định",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Theo nhu cầu phát sinh",
"nguon": "Hồ sơ mua 02 máy tính bàn (Drive)",
"luu_y": "Kèm báo giá; theo Luật Đấu thầu và NĐ 214/2025/NĐ-CP.",
"thu_tu": 8
},
  {
"nhom": "03. Mua sắm, đấu thầu, sửa chữa",
"noi_dung": "Gói thầu an toàn thông tin, chuyển đổi số",
"loai_vb": "Tờ trình; Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo kế hoạch CĐS",
"nguon": "Phiếu 2564/PLYK-QLĐT&XD; CV 165; Báo cáo 102/BC-BVĐK",
"luu_y": "Góp ý dự thảo; căn cứ Luật BVDLCN, NĐ 356/2025, NĐ 331/2026.",
"thu_tu": 9
},
  {
"nhom": "03. Mua sắm, đấu thầu, sửa chữa",
"noi_dung": "Sửa chữa điện nước, châm ga máy lạnh, chống thấm nhà vệ sinh",
"loai_vb": "Tờ trình; Đề nghị thanh toán",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Theo nhu cầu phát sinh",
"nguon": "DNTT sửa chữa điện nước (Drive)",
"luu_y": "Kèm báo giá và biên bản nghiệm thu.",
"thu_tu": 10
},
  {
"nhom": "03. Mua sắm, đấu thầu, sửa chữa",
"noi_dung": "Lựa chọn đơn vị khám sức khỏe cho người dân, khám sàng lọc miễn phí",
"loai_vb": "Công văn",
"ai_ky": "Trình Sở Y tế",
"thoi_gian": "Theo yêu cầu của Sở Y tế",
"nguon": "CV 13754 (Drive)",
"luu_y": "Căn cứ NĐ 349/2026/NĐ-CP, TT 134/2026/TT-BTC.",
"thu_tu": 11
},
  {
"nhom": "04. Dược, vật tư, trang thiết bị",
"noi_dung": "Thay đổi thông tin thuốc trúng thầu; triển khai CV Trung tâm Mua sắm tập trung",
"loai_vb": "Công văn",
"ai_ky": "Trưởng khoa/phòng",
"thoi_gian": "Khi có thông báo",
"nguon": "CV 14302, 13796, 15692 (Drive)",
"luu_y": "Phối hợp Khoa Dược; theo TT 07/2024/TT-BYT và TT 40/2025/TT-BYT.",
"thu_tu": 12
},
  {
"nhom": "04. Dược, vật tư, trang thiết bị",
"noi_dung": "Phân công cán bộ quản lý thuốc, nguyên liệu làm thuốc phải kiểm soát đặc biệt",
"loai_vb": "Quyết định",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Khi thay đổi nhân sự",
"nguon": "QĐ 63, 79; CV 148 (Drive)",
"luu_y": "Theo TT 18/2026/TT-BYT.",
"thu_tu": 13
},
  {
"nhom": "04. Dược, vật tư, trang thiết bị",
"noi_dung": "Hội đồng thuốc và điều trị; hội đồng hủy thuốc",
"loai_vb": "Quyết định",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Khi thay đổi thành viên",
"nguon": "QĐ 55b (Drive)",
"luu_y": "Theo NĐ 163/2025/NĐ-CP.",
"thu_tu": 14
},
  {
"nhom": "05. Bảo hiểm y tế, quyết toán",
"noi_dung": "Quyết toán kinh phí KCB BHYT hằng quý; hóa đơn điện tử quyết toán",
"loai_vb": "Công văn; Biên bản",
"ai_ky": "Trình BHXH",
"thoi_gian": "Hằng quý",
"nguon": "CV 5324 (Drive)",
"luu_y": "Biên bản quyết toán Mẫu 06/BH ký số theo TT 12/2026/TT-BTC.",
"thu_tu": 15
},
  {
"nhom": "05. Bảo hiểm y tế, quyết toán",
"noi_dung": "Dự kiến chi KCB BHYT; xác định số vượt dự kiến chi",
"loai_vb": "Biên bản; Công văn",
"ai_ky": "Trình BHXH",
"thoi_gian": "Hằng năm / theo thông báo",
"nguon": "Biên bản xác định số vượt (Drive); QĐ 582/QĐ-BYT",
"luu_y": "Đối chiếu số liệu với BHXH cơ sở.",
"thu_tu": 16
},
  {
"nhom": "05. Bảo hiểm y tế, quyết toán",
"noi_dung": "Chữ ký số xác thực dữ liệu điện tử đề nghị giám định, thanh toán BHYT",
"loai_vb": "Công văn",
"ai_ky": "Trình BHXH",
"thoi_gian": "Hằng năm",
"nguon": "CV chi phí đăng ký chữ ký số 2025, 2026 (Drive)",
"luu_y": "Theo TT 48/2017/TT-BYT và chuẩn dữ liệu QĐ 130, 4750, 3176/QĐ-BYT.",
"thu_tu": 17
},
  {
"nhom": "05. Bảo hiểm y tế, quyết toán",
"noi_dung": "Triển khai Nghị quyết 50/2026/NQ-HĐND về hỗ trợ cùng chi trả BHYT",
"loai_vb": "Công văn",
"ai_ky": "Trình BHXH",
"thoi_gian": "Theo văn bản Sở Y tế",
"nguon": "CV 14269, 15905 (Drive)",
"luu_y": "Nhận diện đối tượng theo nghị quyết.",
"thu_tu": 18
},
  {
"nhom": "06. Giá dịch vụ, danh mục kỹ thuật",
"noi_dung": "Đề nghị phê duyệt, điều chỉnh giá dịch vụ (vận chuyển, KCB khác)",
"loai_vb": "Tờ trình; Quyết định",
"ai_ky": "Trình Sở Y tế",
"thoi_gian": "Khi có thay đổi",
"nguon": "Tờ trình 82; QĐ 81/QĐ-BVĐK; QĐ 10/QĐ-BVĐK",
"luu_y": "Theo TT 21/2023/TT-BYT (kiểm tra số hiệu) và nghị quyết giá của HĐND.",
"thu_tu": 19
},
  {
"nhom": "07. Chuyên môn khám chữa bệnh",
"noi_dung": "Điều chỉnh giấy phép hoạt động, phê duyệt quy mô giường bệnh",
"loai_vb": "Công văn",
"ai_ky": "Trình Sở Y tế",
"thoi_gian": "Khi thay đổi",
"nguon": "CV CSKCB về điều chỉnh GPHĐ (Drive); CV 104",
"luu_y": "Căn cứ NĐ 96/2023/NĐ-CP, TT 32/2023/TT-BYT.",
"thu_tu": 20
},
  {
"nhom": "07. Chuyên môn khám chữa bệnh",
"noi_dung": "Phân công thực hành cho người học",
"loai_vb": "Quyết định",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Theo đợt",
"nguon": "QĐ phân công thực hành (Drive)",
"luu_y": "Tối đa theo quy định số người thực hành cùng thời điểm.",
"thu_tu": 21
},
  {
"nhom": "08. Chất lượng bệnh viện",
"noi_dung": "Báo cáo chất lượng bệnh viện; tự đánh giá chất lượng xét nghiệm",
"loai_vb": "Báo cáo",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Hằng năm",
"nguon": "Tiêu chí chất lượng bệnh viện (Drive); QĐ 2429/QĐ-BYT",
"luu_y": "Theo QĐ 6858/QĐ-BYT (kiểm tra bản cập nhật).",
"thu_tu": 22
},
  {
"nhom": "09. Kiểm soát nhiễm khuẩn, môi trường",
"noi_dung": "Báo cáo kết quả quản lý chất thải y tế; hợp đồng xử lý chất thải",
"loai_vb": "Báo cáo; Hợp đồng",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Hằng năm",
"nguon": "Báo cáo 125; HĐKT chất thải (Drive)",
"luu_y": "Theo TT 20/2021/TT-BYT, NĐ 08/2022, NĐ 05/2025.",
"thu_tu": 23
},
  {
"nhom": "10. An toàn lao động, PCCC, an ninh",
"noi_dung": "Kế hoạch và kết quả PCCC mùa khô; kiểm tra PCCC",
"loai_vb": "Kế hoạch; Báo cáo",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Mùa khô hằng năm",
"nguon": "KH 27; QĐ 124; Biên bản 1132 (Drive)",
"luu_y": "Căn cứ Luật PCCC 55/2024/QH15, NĐ 105/2025/NĐ-CP.",
"thu_tu": 24
},
  {
"nhom": "10. An toàn lao động, PCCC, an ninh",
"noi_dung": "Bảo vệ trật tự, an ninh; tiếp công nhân; giải quyết khiếu nại, tố cáo",
"loai_vb": "Báo cáo; Kế hoạch",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Hằng năm",
"nguon": "Báo cáo 118/BC-BVĐK; QĐ 640-642, 649/QĐ-CSDT",
"luu_y": "Báo cáo BVTS, PCCC, quân sự.",
"thu_tu": 25
},
  {
"nhom": "10. An toàn lao động, PCCC, an ninh",
"noi_dung": "Rà soát thiết bị, vật tư yêu cầu nghiêm ngặt về ATVSLĐ",
"loai_vb": "Báo cáo",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo thông báo Công ty",
"nguon": "TB 1437/TB-CSDT; KIỂM ĐỊNH (Drive)",
"luu_y": "Theo TT 36/2019/TT-BLĐTBXH (cần đối chiếu).",
"thu_tu": 26
},
  {
"nhom": "10. An toàn lao động, PCCC, an ninh",
"noi_dung": "Kiểm định, cấp giấy phép X-quang; kế hoạch ứng phó sự cố bức xạ",
"loai_vb": "Công văn; Kế hoạch",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo thời hạn giấy phép",
"nguon": "Báo cáo kiểm định; Kế hoạch ứng phó sự cố bức xạ (Drive)",
"luu_y": "Theo NĐ 332/2025/NĐ-CP, TT 59/2025/TT-BKHCN.",
"thu_tu": 27
},
  {
"nhom": "11. Khám sức khỏe, y tế cơ quan",
"noi_dung": "Khám sức khỏe định kỳ và khám bệnh nghề nghiệp CB, CN Công ty (lần I, II)",
"loai_vb": "Quyết định; Công văn; Hợp đồng",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Hai lần mỗi năm",
"nguon": "TB 1753/TB-CSDT; QĐ thành lập đoàn KSK (Drive)",
"luu_y": "Theo TT 56/2025/TT-BYT, TT 25/2026/TT-BYT.",
"thu_tu": 28
},
  {
"nhom": "11. Khám sức khỏe, y tế cơ quan",
"noi_dung": "Khám sức khỏe cho người dân trên địa bàn xã",
"loai_vb": "Kế hoạch; Công văn",
"ai_ky": "Trình Sở Y tế",
"thoi_gian": "Theo đợt",
"nguon": "CV 148, 129 (Drive)",
"luu_y": "Phối hợp UBND xã.",
"thu_tu": 29
},
  {
"nhom": "11. Khám sức khỏe, y tế cơ quan",
"noi_dung": "Đánh giá sức khỏe sau tai nạn lao động",
"loai_vb": "Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Khi phát sinh",
"nguon": "CV 154; CV trả lời Cty TNLĐ (Drive)",
"luu_y": "Theo Luật ATVSLĐ.",
"thu_tu": 30
},
  {
"nhom": "12. Đào tạo, thi đua khen thưởng",
"noi_dung": "Nhu cầu đào tạo, bồi dưỡng năm kế tiếp",
"loai_vb": "Báo cáo; Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Hằng năm",
"nguon": "TB 1245/TB-CSDT",
"luu_y": "Tổng hợp từ các khoa.",
"thu_tu": 31
},
  {
"nhom": "12. Đào tạo, thi đua khen thưởng",
"noi_dung": "Báo cáo sáng kiến, giải pháp, đề tài; công nhận sáng kiến",
"loai_vb": "Báo cáo",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Hằng năm",
"nguon": "TB 1504; QĐ 753 (Drive)",
"luu_y": "Kèm đơn đề nghị công nhận.",
"thu_tu": 32
},
  {
"nhom": "12. Đào tạo, thi đua khen thưởng",
"noi_dung": "Khen thưởng, kỷ niệm chương, huy hiệu; chấm điểm thi đua",
"loai_vb": "Tờ trình; Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Cuối năm",
"nguon": "TB 31, 865/TB-CSDT; CV 2650; Bảng chấm điểm thi đua (Drive)",
"luu_y": "Theo TT 36/2026/TT-BYT.",
"thu_tu": 33
},
  {
"nhom": "13. Văn thư, hành chính, tài sản",
"noi_dung": "Kiểm kê, báo cáo tài sản, vật tư không còn sử dụng",
"loai_vb": "Báo cáo",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo yêu cầu",
"nguon": "VB 1023/KHĐT ngày 17/9/2019",
"luu_y": "Gửi khdt@caosudautieng.com.vn.",
"thu_tu": 34
},
  {
"nhom": "13. Văn thư, hành chính, tài sản",
"noi_dung": "Kê khai tài sản, thu nhập hằng năm",
"loai_vb": "Báo cáo; Kế hoạch",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Hằng năm",
"nguon": "KH 2178, 2179; QĐ 812 (Drive)",
"luu_y": "Theo NĐ 164/2026/NĐ-CP.",
"thu_tu": 35
},
  {
"nhom": "13. Văn thư, hành chính, tài sản",
"noi_dung": "Đề nghị cấp Giấy chứng nhận quyền sử dụng đất",
"loai_vb": "Công văn",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Khi phát sinh",
"nguon": "CV đề nghị cấp GCNQSDĐ (Drive)",
"luu_y": "Căn cứ QĐ 41/2026/QĐ-UBND.",
"thu_tu": 36
},
  {
"nhom": "13. Văn thư, hành chính, tài sản",
"noi_dung": "Triển khai phần mềm quản lý văn bản, liên thông văn bản",
"loai_vb": "Công văn",
"ai_ky": "Trình Sở Y tế",
"thoi_gian": "Theo hướng dẫn",
"nguon": "CV 977/SYT-CNTT; CV 89 (Drive)",
"luu_y": "Kết nối phần mềm dùng chung của Thành phố.",
"thu_tu": 37
},
  {
"nhom": "14. Chuyển đổi số, CNTT",
"noi_dung": "Đề án chuyển đổi số và bệnh án điện tử; hợp đồng EMR",
"loai_vb": "Tờ trình; Đề án",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo lộ trình",
"nguon": "Đề án CĐS; CV 102; Hợp đồng EMR (Drive)",
"luu_y": "TT 13/2025/TT-BYT; Luật BVDLCN.",
"thu_tu": 38
},
  {
"nhom": "14. Chuyển đổi số, CNTT",
"noi_dung": "Tổ An toàn thông tin; phân công nhiệm vụ chuyên môn",
"loai_vb": "Quyết định",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Khi thay đổi nhân sự",
"nguon": "QĐ 82a (Drive)",
"luu_y": "Theo NĐ 85/2016 và NĐ 331/2026.",
"thu_tu": 39
},
  {
"nhom": "15. Đảng, đoàn thể, người lao động",
"noi_dung": "Tổ chức Hội nghị người lao động 2027; kinh phí",
"loai_vb": "Kế hoạch; Tờ trình",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Cuối năm / quý I",
"nguon": "KH liên tịch 2103; kinh phí 40 (Drive)",
"luu_y": "Theo NĐ 145/2020, NĐ 59/2023, QĐ 365/QĐ-CSDT.",
"thu_tu": 40
},
  {
"nhom": "15. Đảng, đoàn thể, người lao động",
"noi_dung": "Học tập và làm theo Bác; Quy chế làm việc chi bộ; phân công BCH chi bộ",
"loai_vb": "Kế hoạch; Quyết định",
"ai_ky": "Giám đốc bệnh viện",
"thoi_gian": "Hằng năm",
"nguon": "QĐ phân công BCH chi bộ 2025-2027; Phiếu đăng ký QĐ 144 (Drive)",
"luu_y": "Văn bản Đảng theo thể thức riêng.",
"thu_tu": 41
},
  {
"nhom": "16. Báo cáo định kỳ, chuyên đề",
"noi_dung": "Báo cáo kiểm tra thực hiện kế hoạch 9 tháng, quý IV; chỉ tiêu kế hoạch 2027",
"loai_vb": "Báo cáo",
"ai_ky": "Trình Công ty (TGĐ ký)",
"thoi_gian": "Theo thông báo Công ty",
"nguon": "TB 1580; QĐ 635; QĐ 265 giao KH 2026; TCV 2449 (Drive)",
"luu_y": "Chuẩn bị số liệu theo biểu của Phòng QLĐT&XD.",
"thu_tu": 42
},
  {
"nhom": "16. Báo cáo định kỳ, chuyên đề",
"noi_dung": "Báo cáo thống kê y tế, báo cáo chuyên đề (phòng chống dại, tiêm chủng, y tế tư nhân)",
"loai_vb": "Báo cáo",
"ai_ky": "Trình Sở Y tế",
"thoi_gian": "Hằng tháng/quý/năm",
"nguon": "CV 11532; Báo cáo y tế tư nhân (Drive)",
"luu_y": "Phần mềm Thống kê y tế, TT 23/2025/TT-BYT.",
"thu_tu": 43
}
]$d$::jsonb,
    $d$[
  {
"nhom": "01. Tổ chức bộ máy, nhân sự",
"linh_vuc": "Tổ chức bộ máy, nhân sự",
"so_hieu_ds": "15/2023/QH15; 96/2023/NĐ-CP; 200/QĐ-HĐTVCSDT; 135/HĐQTCSVN-TCCB; 73/QĐ-HĐTV-CSDT; 115/2020/NĐ-CP; 181/2026/NĐ-CP; 45-HD/BTCTW; 03/2023/TT-BYT"
},
  {
"nhom": "02. Tiền lương, chế độ, BHXH",
"linh_vuc": "Tiền lương, chế độ, BHXH",
"so_hieu_ds": "45/2019/QH14; 145/2020/NĐ-CP; 73/2024/NĐ-CP; 293/2025/NĐ-CP; 41/2024/QH15; 26/2015/TTLT-BYT-BNV; 10/2020/TT-BLĐTBXH"
},
  {
"nhom": "03. Mua sắm, đấu thầu, sửa chữa",
"linh_vuc": "Mua sắm, đấu thầu",
"so_hieu_ds": "22/2023/QH15; 57/2024/QH15; 214/2025/NĐ-CP; 349/2026/NĐ-CP; 134/2026/TT-BTC; 624/QĐ-HĐTVCSDT; 99/2025/TT-BTC"
},
  {
"nhom": "04. Dược, vật tư, trang thiết bị",
"linh_vuc": "Dược, vật tư, trang thiết bị y tế",
"so_hieu_ds": "105/2016/QH13; 44/2024/QH15; 163/2025/NĐ-CP; 18/2026/TT-BYT; 21/2013/TT-BYT; 36/2018/TT-BYT; 07/2024/TT-BYT; 40/2025/TT-BYT; 28/2024/TT-BYT"
},
  {
"nhom": "05. Bảo hiểm y tế, quyết toán",
"linh_vuc": "Bảo hiểm y tế, giám định, quyết toán",
"so_hieu_ds": "25/2008/QH12; 51/2024/QH15; 188/2025/NĐ-CP; 12/2026/TT-BTC; 48/2017/TT-BYT; 130/QĐ-BYT; 4750/QĐ-BYT; 3176/QĐ-BYT; 1931/QĐ-BYT; 582/QĐ-BYT; 3618/QĐ-BHXH; 50/2026/NQ-HĐND"
},
  {
"nhom": "06. Giá dịch vụ, danh mục kỹ thuật",
"linh_vuc": "Giá dịch vụ y tế, danh mục kỹ thuật",
"so_hieu_ds": "21/2023/TT-BYT; 23/2024/TT-BYT; 39/2024/TT-BYT; 399/NQ-HĐND; 10/QĐ-BVĐK; 81/QĐ-BVĐK"
},
  {
"nhom": "07. Chuyên môn khám chữa bệnh",
"linh_vuc": "Khám bệnh, chữa bệnh",
"so_hieu_ds": "15/2023/QH15; 96/2023/NĐ-CP; 32/2023/TT-BYT; 23/2024/TT-BYT; 25/2025/TT-BYT; 1895/1997/BYT-QĐ; 90/2026/NĐ-CP"
},
  {
"nhom": "08. Chất lượng bệnh viện",
"linh_vuc": "Chất lượng bệnh viện, an toàn người bệnh",
"so_hieu_ds": "6858/QĐ-BYT; 19/2013/TT-BYT; 2429/QĐ-BYT; 01/2013/TT-BYT; 25/2026/TT-BYT"
},
  {
"nhom": "09. Kiểm soát nhiễm khuẩn, môi trường",
"linh_vuc": "Kiểm soát nhiễm khuẩn; Môi trường, chất thải y tế",
"so_hieu_ds": "20/2021/TT-BYT; 08/2022/NĐ-CP; 05/2025/NĐ-CP; 02/2022/TT-BTNMT; 07/2025/TT-BTNMT"
},
  {
"nhom": "10. An toàn lao động, PCCC, an ninh",
"linh_vuc": "An toàn vệ sinh lao động, PCCC, an ninh",
"so_hieu_ds": "55/2024/QH15; 105/2025/NĐ-CP; 36/2025/TT-BCA; 106/2025/NĐ-CP; 290/2026/NĐ-CP; 84/2015/QH13; 36/2019/TT-BLĐTBXH; 332/2025/NĐ-CP; 59/2025/TT-BKHCN; 168/2024/NĐ-CP"
},
  {
"nhom": "11. Khám sức khỏe, y tế cơ quan",
"linh_vuc": "Khám sức khỏe, bệnh nghề nghiệp",
"so_hieu_ds": "84/2015/QH13; 19/2016/TT-BYT; 56/2025/TT-BYT; 25/2026/TT-BYT; 1613/BYT-QĐ; 29/2021/TT-BLĐTBXH; 1753/TB-CSDT"
},
  {
"nhom": "12. Đào tạo, thi đua khen thưởng",
"linh_vuc": "Đào tạo, thi đua khen thưởng",
"so_hieu_ds": "06/2022/QH15; 36/2026/TT-BYT; 22/2013/TT-BYT; 26/2020/TT-BYT; 2546/QĐ-BYT"
},
  {
"nhom": "13. Văn thư, hành chính, tài sản",
"linh_vuc": "Văn thư, lưu trữ, hành chính",
"so_hieu_ds": "1023/KHĐT; 36/2018/QH14; 164/2026/NĐ-CP; 41/2026/QĐ-UBND; 63/2026/NĐ-CP; 977/SYT-CNTT; 745/QĐ-CSDT"
},
  {
"nhom": "14. Chuyển đổi số, CNTT",
"linh_vuc": "Chuyển đổi số, bệnh án điện tử",
"so_hieu_ds": "13/2025/TT-BYT; 46/2018/TT-BYT; 91/2025/QH15; 116/2025/QH15; 356/2025/NĐ-CP; 331/2026/NĐ-CP; 85/2016/NĐ-CP; 5316/QĐ-BYT"
},
  {
"nhom": "15. Đảng, đoàn thể, người lao động",
"linh_vuc": "Đảng, đoàn thể, người lao động",
"so_hieu_ds": "145/2020/NĐ-CP; 59/2023/NĐ-CP; 10/2022/QH15; 365/QĐ-CSDT; 50-CT/TW"
},
  {
"nhom": "16. Báo cáo định kỳ, chuyên đề",
"linh_vuc": "Văn thư, lưu trữ, hành chính",
"so_hieu_ds": "23/2025/TT-BYT; 2551/QĐ-BYT; 365/2025/NĐ-CP; 165/2026/NĐ-CP"
}
]$d$::jsonb);
  raise notice 'Nạp căn cứ: thêm %, sửa %, ẩn %; nhiệm vụ %, đối chiếu %', v_cc->>'them', v_cc->>'sua', v_cc->>'an', v_nv->>'nhiem_vu', v_nv->>'doi_chieu';
end $n$;

-- ===== Phần 4: kiểm sau nạp =====
do $c$
begin
  if (select count(*) from dm_can_cu where hoat_dong) <> 170 then raise exception 'sai: số căn cứ đang dùng %', (select count(*) from dm_can_cu where hoat_dong); end if;
  if (select count(*) from dm_nhiem_vu) <> 43 or (select count(*) from dm_doi_chieu) <> 16 then raise exception 'sai: số nhiệm vụ, đối chiếu'; end if;
  if (select trang_thai from dm_can_cu where so_hieu = '10/QĐ-BVĐK') is distinct from 'Còn hiệu lực' then raise exception 'sai: QĐ 10/QĐ-BVĐK'; end if;
  if (select trang_thai from dm_can_cu where so_hieu = '21/2023/TT-BYT') is distinct from 'Cần kiểm tra' then raise exception 'sai: TT 21/2023 phải giữ Cần kiểm tra như file'; end if;
  if exists (select 1 from dm_can_cu where hoat_dong and kd is null) then raise exception 'sai: thiếu chữ tìm kiếm'; end if;
  raise notice 'Phần 4: kiểm sau nạp đạt (% căn cứ, % nhiệm vụ, % đối chiếu)', 170, 43, 16;
end $c$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại trước 2.15.0):
-- begin;
-- delete from public.dm_can_cu;
-- insert into public.dm_can_cu overriding system value select * from public.sao_luu_can_cu_2150;
-- select setval(pg_get_serial_sequence('public.dm_can_cu', 'id'), greatest((select max(id) from public.dm_can_cu), 1));
-- delete from public.dm_nhiem_vu;
-- alter table public.dm_nhiem_vu drop column nguon;
-- insert into public.dm_nhiem_vu overriding system value select * from public.sao_luu_nhiem_vu_2150;
-- select setval(pg_get_serial_sequence('public.dm_nhiem_vu', 'id'), greatest((select max(id) from public.dm_nhiem_vu), 1));
-- delete from public.dm_doi_chieu;
-- insert into public.dm_doi_chieu select * from public.sao_luu_doi_chieu_2150;
-- do $h$ begin execute (select dinh_nghia from public.sao_luu_ham_2150 where ham = 'nap_can_cu(jsonb)'); end $h$;
-- revoke all on function public.nap_can_cu(jsonb) from public, anon;
-- grant execute on function public.nap_can_cu(jsonb) to authenticated;
-- drop function public._nap_can_cu(jsonb);
-- drop function public._nap_nhiem_vu(jsonb, jsonb);
-- notify pgrst, 'reload schema';
-- commit;
-- (giữ các bảng sao_luu_*_2150; muốn chạy lại tệp này thì đổi tên các bảng đó trước)

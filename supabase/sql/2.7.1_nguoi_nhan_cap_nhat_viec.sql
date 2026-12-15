-- 2.7.1: người nhận nhận việc, báo hoàn thành được trở lại.
-- Anh Linh 15/12 11:04: "hiện tại tui ko thấy ai báo cáo đã xong cả?" (ảnh: 12 cập nhật gửi hỏng,
-- lỗi "Chỉ người giao được sửa nội dung việc").
--
-- Nguyên nhân: viec.tu_giao là cột sinh tự động (nguoi_giao = nguoi_nhan). Trong trigger BEFORE UPDATE
-- (viec_bao_ve_cot, từ v224), NEW.tu_giao luôn NULL, nên phép so "moi.tu_giao is distinct from cu.tu_giao"
-- luôn đúng và mọi cập nhật của người nhận bị coi là sửa nội dung. tu_giao đã được bảo vệ gián tiếp qua
-- nguoi_giao/nguoi_nhan, nên bỏ khỏi phép so.
--
-- Phần 1 đã áp lúc ~11:25 ngày 15/12 (migration v2_7_1_bo_tu_giao_khoi_bao_ve_cot); ghi lại đúng định nghĩa đang chạy.
-- Phần 2: kiem_thu A23 bắt lại lỗi này. Phần 3: phần máy chủ của 2.7.0 cho đạt A2, A7, A20. HOÀN TÁC ở cuối tệp.

-- ===== Phần 1: viec_cot_bi_chan (đã áp) =====
CREATE OR REPLACE FUNCTION public.viec_cot_bi_chan(cu viec, moi viec, toi uuid)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case
    when toi is null or toi = cu.nguoi_giao then null
    when moi.nguoi_giao is distinct from cu.nguoi_giao or moi.nguoi_nhan is distinct from cu.nguoi_nhan
      then 'Chỉ người giao được đổi người giao/người nhận'
    when cu.han is not null and moi.han is distinct from cu.han
      then 'Chỉ người giao được đổi hạn. Cần thêm thời gian thì gửi đề nghị gia hạn.'
    when moi.tieu_de is distinct from cu.tieu_de or moi.mo_ta is distinct from cu.mo_ta
      or moi.uu_tien is distinct from cu.uu_tien
      or moi.tao_luc is distinct from cu.tao_luc or moi.phieu_id is distinct from cu.phieu_id
      or moi.can_giao_lai is distinct from cu.can_giao_lai
      then 'Chỉ người giao được sửa nội dung việc'
    else null end
$function$;

-- ===== Phần 2: kiem_thu A23 =====
create table if not exists public.sao_luu_ham_271 (
  id bigint generated always as identity primary key,
  ten text not null,
  dinh_nghia text not null,
  luu_luc timestamptz not null default now()
);
revoke all on public.sao_luu_ham_271 from anon, authenticated;
alter table public.sao_luu_ham_271 enable row level security;
insert into public.sao_luu_ham_271(ten, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid)
from pg_proc p where p.oid = 'public.kiem_thu()'::regprocedure;

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := pg_get_functiondef(p_ham);
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

select pg_temp._thay('public.kiem_thu()'::regprocedure,
$s$else 'kiểm thử đêm còn tự gửi thông báo' end;
  return next;$s$,
$s$else 'kiểm thử đêm còn tự gửi thông báo' end;
  return next;

  if p1.a is not null and tc.i is not null then
  t_ten := 'A23 Người nhận đổi được trạng thái việc, không sửa được nội dung, hạn';
  begin
    insert into viec(tieu_de, nguoi_giao, nguoi_nhan, han, trang_thai)
      values ('KT người nhận', tc.i, p1.i, now() + interval '1 day', 'moi') returning id into tb;
    perform _kt_vai(p1.a);
    v := null;
    begin update viec set trang_thai = 'dang_lam' where id = tb; get diagnostics n = row_count;
      if n = 0 then v := 'sai: người nhận không cập nhật được việc của mình'; end if;
    exception when others then v := 'sai: nhận việc bị chặn: ' || sqlerrm; end;
    if v is null then
      begin update viec set trang_thai = 'cho_xac_nhan' where id = tb;
      exception when others then v := 'sai: báo hoàn thành bị chặn: ' || sqlerrm; end;
    end if;
    if v is null then
      begin update viec set tieu_de = 'KT sửa' where id = tb; get diagnostics n = row_count;
        if n > 0 then v := 'LỌT: người nhận sửa được tiêu đề'; end if;
      exception when others then null; end;
    end if;
    if v is null then
      begin update viec set han = now() + interval '5 day' where id = tb; get diagnostics n = row_count;
        if n > 0 then v := 'LỌT: người nhận đổi được hạn'; end if;
      exception when others then null; end;
    end if;
    raise exception using errcode = 'KT001', message = coalesce(v, 'OK: nhận việc, báo hoàn thành được; sửa nội dung, hạn bị chặn');
  exception when sqlstate 'KT001' then t_dat := left(sqlerrm, 2) = 'OK'; t_ct := sqlerrm; return next;
    when others then t_dat := false; t_ct := 'lỗi chạy test: ' || sqlerrm; return next; end;
  end if;$s$);

-- ===== Phần 3: phần máy chủ của 2.7.0 (Soạn văn bản) chưa đạt kiểm thử A2, A7, A20 =====
-- A2: bảng mới còn quyền ghi cho người chưa đăng nhập (RLS vẫn chặn, nhưng quy ước là thu hẳn).
revoke insert, update, delete, truncate on public.dm_can_cu, public.dm_nhiem_vu, public.dm_doi_chieu, public.van_ban_nhap from anon;
-- A7: khoá ngoại van_ban_nhap.mau_ma chưa có index.
create index if not exists van_ban_nhap_mau_ma_ix on public.van_ban_nhap(mau_ma);
-- A20: van_ban_mo trả khoá 'la_quan_tri' (tên cột cũ) dù đã tính bằng co_quyen; đổi tên khoá thành 'quan_tri'.
-- App (src/van_ban) không đọc khoá này.
insert into public.sao_luu_ham_271(ten, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p where p.oid = 'public.van_ban_mo()'::regprocedure;
select pg_temp._thay('public.van_ban_mo()'::regprocedure, $s$'la_quan_tri', co_quyen('quan_tri')$s$, $s$'quan_tri', co_quyen('quan_tri')$s$);

-- =====================================================================
-- HOÀN TÁC (quay lại 2.7.0; lỗi người nhận bị chặn sẽ quay lại, chỉ dùng khi thật cần):
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_271 order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- Phần 1: thêm lại "or moi.tu_giao is distinct from cu.tu_giao" sau dòng "or moi.uu_tien is distinct from cu.uu_tien".
-- Phần 3: drop index if exists public.van_ban_nhap_mau_ma_ix; (quyền ghi anon không cần trả lại)
-- (giữ bảng sao_luu_ham_271; app: main về 940627d)

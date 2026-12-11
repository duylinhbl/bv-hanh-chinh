-- v209b: Giao việc cho NHIỀU người theo kiểu "chủ trì + phối hợp" (anh Duy Linh chọn cách 1, 11/12/2026).
-- viec.nguoi_nhan vẫn là MỘT người CHỦ TRÌ: chỉ người này báo hoàn thành, ghi bước, đổi trạng thái.
-- Người PHỐI HỢP (tối đa 5): xem việc, gửi ghi chú/ảnh/file, KHÔNG đổi trạng thái, KHÔNG ghi bước.
-- Chỉ NGƯỜI GIAO thêm/bớt phối hợp, và chỉ trong phạm vi được giao việc (giống luật viec_them).
-- Báo cáo tuần, nhắc hạn vẫn tính theo chủ trì.

create table if not exists public.viec_phoi_hop(
  id       uuid not null default gen_random_uuid() unique,  -- ghi_nhat_ky() cần cột id
  viec_id  uuid not null references public.viec(id) on delete cascade,
  nguoi_id uuid not null references public.nguoi_dung(id),
  them_luc timestamptz not null default now(),
  them_boi uuid references public.nguoi_dung(id),
  primary key (viec_id, nguoi_id));
create index if not exists viec_phoi_hop_nguoi on public.viec_phoi_hop(nguoi_id);
create index if not exists viec_phoi_hop_them_boi on public.viec_phoi_hop(them_boi);  -- kiem_thu() đòi index cho mọi khoá ngoại
alter table public.viec_phoi_hop enable row level security;

-- SECURITY DEFINER để chính sách của viec gọi được mà không vòng lặp RLS viec <-> viec_phoi_hop.
create or replace function public.la_phoi_hop(p_viec uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from viec_phoi_hop where viec_id=p_viec and nguoi_id=(select id from nd_hien_tai()))
$$;
revoke all on function public.la_phoi_hop(uuid) from public, anon;
grant execute on function public.la_phoi_hop(uuid) to authenticated;

drop policy if exists vph_xem on public.viec_phoi_hop;
create policy vph_xem on public.viec_phoi_hop for select to authenticated using (
  nguoi_id=(select id from nd_hien_tai()) or la_phoi_hop(viec_id)
  or exists(select 1 from viec v where v.id=viec_id and (v.nguoi_giao=(select id from nd_hien_tai()) or v.nguoi_nhan=(select id from nd_hien_tai()))));
drop policy if exists vph_them on public.viec_phoi_hop;
create policy vph_them on public.viec_phoi_hop for insert to authenticated with check (
  exists(select 1 from viec v where v.id=viec_id and v.nguoi_giao=(select id from nd_hien_tai()) and v.trang_thai not in ('da_dong','huy')));
drop policy if exists vph_xoa on public.viec_phoi_hop;
create policy vph_xoa on public.viec_phoi_hop for delete to authenticated using (
  exists(select 1 from viec v where v.id=viec_id and v.nguoi_giao=(select id from nd_hien_tai())));
revoke all on public.viec_phoi_hop from anon, authenticated;  -- Supabase mặc định cấp hết; kiem_thu() đòi anon không ghi
grant select, insert, delete on public.viec_phoi_hop to authenticated;

-- Kiểm tra khi thêm: đúng phạm vi, không trùng chủ trì/người giao, tối đa 5, người đang làm việc; báo push.
create or replace function public.tg_viec_phoi_hop() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v viec; toi nguoi_dung; n int;
begin
  select * into v from viec where id=new.viec_id;
  select * into toi from nd_hien_tai();
  if v.id is null then raise exception 'Không tìm thấy việc'; end if;
  if toi.id is distinct from v.nguoi_giao then raise exception 'Chỉ người giao việc được thêm người phối hợp'; end if;
  if new.nguoi_id in (v.nguoi_nhan, v.nguoi_giao) then raise exception 'Người này đã là chủ trì hoặc người giao'; end if;
  if not exists(select 1 from nguoi_dung where id=new.nguoi_id and hoat_dong) then raise exception 'Người phối hợp không còn hoạt động'; end if;
  if not (la_toan_vien() or (toi.vai_tro='truong_khoa' and trong_pham_vi(new.nguoi_id))) then
    raise exception 'Người phối hợp ngoài khoa/phòng bạn phụ trách'; end if;
  select count(*) into n from viec_phoi_hop where viec_id=new.viec_id;
  if n>=5 then raise exception 'Tối đa 5 người phối hợp cho một việc'; end if;
  new.them_luc:=now(); new.them_boi:=toi.id;
  perform gui_push(array[new.nguoi_id],'Phối hợp: '||v.tieu_de,
    'Chủ trì: '||coalesce((select ho_ten from nguoi_dung where id=v.nguoi_nhan),'')||'. Giao bởi '||coalesce(toi.ho_ten,''),
    './?v='||v.id,'vp-'||v.id);
  return new;
end $$;
drop trigger if exists viec_phoi_hop_them on public.viec_phoi_hop;
create trigger viec_phoi_hop_them before insert on public.viec_phoi_hop for each row execute function public.tg_viec_phoi_hop();
drop trigger if exists nk_vph on public.viec_phoi_hop;
create trigger nk_vph after insert or delete on public.viec_phoi_hop for each row execute function public.ghi_nhat_ky();

-- Người phối hợp được XEM việc.
alter policy viec_xem on public.viec using (
  nguoi_nhan=(select id from nd_hien_tai()) or nguoi_giao=(select id from nd_hien_tai()) or la_phoi_hop(id));
-- Người phối hợp được GỬI cập nhật, nhưng không kèm trạng thái và không ghi bước.
alter policy ct_them on public.cap_nhat_hien_trang with check (
  nguoi_id=(select id from nd_hien_tai()) and (
    exists(select 1 from viec v where v.id=cap_nhat_hien_trang.viec_id and (v.nguoi_nhan=cap_nhat_hien_trang.nguoi_id or v.nguoi_giao=cap_nhat_hien_trang.nguoi_id))
    or (la_phoi_hop(viec_id) and trang_thai is null and buoc is null)));
-- Người phối hợp được tải ảnh/file vào thư mục của việc.
alter policy anh_them on storage.objects with check (
  bucket_id='anh' and exists(select 1 from public.viec v where v.id::text=(storage.foldername(objects.name))[1]
    and (v.nguoi_nhan=(select id from public.nd_hien_tai()) or v.nguoi_giao=(select id from public.nd_hien_tai()) or public.la_phoi_hop(v.id))));

-- Kiểm thử P12: bảng có RLS, viec_xem/ct_them/anh_them có nhánh phối hợp, có trigger chặn.
create or replace function public.kiem_thu_pq_p12() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select (select relrowsecurity from pg_class where oid='public.viec_phoi_hop'::regclass)
    and exists(select 1 from pg_policies where schemaname='public' and tablename='viec' and policyname='viec_xem' and qual ~ 'la_phoi_hop')
    and exists(select 1 from pg_policies where schemaname='public' and tablename='cap_nhat_hien_trang' and policyname='ct_them' and with_check ~ 'la_phoi_hop' and with_check ~ 'trang_thai IS NULL')
    and exists(select 1 from pg_policies where schemaname='storage' and policyname='anh_them' and with_check ~ 'la_phoi_hop')
    and exists(select 1 from pg_trigger where tgname='viec_phoi_hop_them' and tgrelid='public.viec_phoi_hop'::regclass)
    and not exists(select 1 from pg_policies where schemaname='public' and tablename='viec_phoi_hop' and cmd in ('UPDATE','ALL'))
$$;
revoke all on function public.kiem_thu_pq_p12() from public, authenticated;
revoke all on function public.tg_viec_phoi_hop() from public, anon, authenticated;
-- Gắn P12 vào kiem_thu_pq() (chèn trước "end" cuối, giữ nguyên P1–P11). Chạy SAU v209_quyen_vat_tu.sql.
do $$ declare d text := pg_get_functiondef('public.kiem_thu_pq'::regproc); begin
  if position('P12' in d) = 0 then
    execute regexp_replace(d, 'end\s*\$function\$\s*$',
      E'co := kiem_thu_pq_p12();\n return query select ''P12 Phối hợp: chỉ xem + gửi ghi chú, không đổi trạng thái'', co, case when co then ''ok'' else ''thiếu nhánh phối hợp hoặc trigger chặn trên viec_phoi_hop'' end;\nend $function$');
  end if; end $$;

-- Vá 2 bài ĐỎ có sẵn của kiem_thu() (không do v209 gây ra, phát hiện khi chạy lại 11/12/2026):
-- A2: anon còn quyền ghi bảng lich_cong_tac_khoa; A7: 2 khoá ngoại thiếu index.
revoke insert, update, delete, truncate on public.lich_cong_tac_khoa from anon;
create index if not exists lich_cong_tac_khoa_khoa_id on public.lich_cong_tac_khoa(khoa_id);
create index if not exists thong_bao_nguoi_duyet on public.thong_bao(nguoi_duyet);

-- 2.19.1: Lịch công ty hiện nguyên tệp lịch tuần, tô vàng dòng liên quan; bỏ tách bảng.
-- Anh Linh 24/12/2026 12:00: "tui chỉ muốn nó show ra lịch tuần và đc note theo cách bồ nói, lịch có sau sẽ ghi đè lịch trước,
-- cần đối chiếu tui vào eoffice cty"; 12:01 "Đúng, làm vậy". Bản 2.19.0 tách bảng trên 21 lịch thật còn thiếu mục.
--   * lich_cong_ty: mỗi văn bản lịch một dòng (tuần, tệp PDF để hiện). Bỏ bảng lich_cong_ty_muc, cột cach, so_muc.
--     Lịch đã ghi ở 2.19.0 xóa để công cụ máy chủ đọc lại (chỉ đọc dòng "Từ ngày … đến ngày …").
--   * lich_cong_ty_xem trả tuần và tệp của bản ban hành sau cùng (bản sau thay bản trước), cụm từ tô vàng.
--   * duoc_xem_van_ban_den: người có quyền xem_lich_cong_ty xem được tệp của văn bản lịch (kho tệp kiểm bằng hàm này).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.19.1_lich_cong_ty_tep.sql (sau 2.19.0), cùng lúc thay công cụ tools/ioffice. HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regclass('public.lich_cong_ty_muc') is null then raise exception 'Chưa chạy 2.19.0_lich_cong_ty.sql. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2191') is not null then raise exception 'Đã có sao_luu_ham_2191: tệp này đã chạy rồi'; end if;
end $k$;

create table public.sao_luu_ham_2191 as
  select f::text as ham, pg_get_functiondef(f) as dinh_nghia
    from unnest(array['public.lich_cong_ty_can_doc(int)', 'public.lich_cong_ty_ghi(uuid,jsonb)', 'public.lich_cong_ty_xem(date)',
                      'public.duoc_xem_van_ban_den(uuid)']::regprocedure[]) f;
alter table public.sao_luu_ham_2191 enable row level security;
revoke all on public.sao_luu_ham_2191 from public, anon, authenticated;

-- ===== Bảng =====
delete from public.lich_cong_ty;
drop table public.lich_cong_ty_muc;
alter table public.lich_cong_ty drop column cach, drop column so_muc,
  add column tep_id bigint references public.van_ban_den_tep(id) on delete cascade;
alter table public.lich_cong_ty alter column tep_id set not null;
comment on table public.lich_cong_ty is 'Lịch làm việc tuần của Ban lãnh đạo Công ty: mỗi văn bản lịch một dòng (tuần, tệp PDF để hiện). Tuần có bản bổ sung thì hiện bản ban hành sau cùng';

-- ===== Hàm =====
-- Ghi một văn bản lịch (cho công cụ máy chủ): tuần đọc ở đầu tệp, tệp PDF để hiện.
create or replace function public.lich_cong_ty_ghi(p_vbd uuid, p jsonb)
returns bigint language plpgsql security definer set search_path to 'public' as $f$
declare v_id bigint; v_tep bigint := (p->>'tep_id')::bigint;
begin
  if not exists (select 1 from van_ban_den_tep where id = v_tep and van_ban_den_id = p_vbd) then raise exception 'Tệp % không thuộc văn bản %', v_tep, p_vbd; end if;
  insert into lich_cong_ty(van_ban_den_id, tu_ngay, den_ngay, ngay_ban_hanh, tep_id)
  values (p_vbd, (p->>'tu_ngay')::date, (p->>'den_ngay')::date, (select ngay_ban_hanh from van_ban_den where id = p_vbd), v_tep)
  on conflict (van_ban_den_id) do update set tu_ngay = excluded.tu_ngay, den_ngay = excluded.den_ngay, tep_id = excluded.tep_id,
      ngay_ban_hanh = excluded.ngay_ban_hanh, doc_luc = now()
  returning id into v_id;
  return v_id;
end $f$;

-- Xem lịch một tuần (người có quyền xem_lich_cong_ty). p_tu_ngay null: tuần có hôm nay, không có thì tuần gần nhất.
-- Tuần có nhiều bản (bổ sung): bản ban hành sau cùng.
drop function public.lich_cong_ty_xem(date);
create function public.lich_cong_ty_xem(p_tu_ngay date default null)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; v_tu date; l lich_cong_ty%rowtype;
begin
  if not coalesce(co_quyen('xem_lich_cong_ty'), false) then raise exception 'Không có quyền xem lịch công ty'; end if;
  v_tu := coalesce(p_tu_ngay,
                   (select max(tu_ngay) from lich_cong_ty where v_hom between tu_ngay and den_ngay + 2),
                   (select max(tu_ngay) from lich_cong_ty where tu_ngay <= v_hom),
                   (select min(tu_ngay) from lich_cong_ty));
  select * into l from lich_cong_ty where tu_ngay = v_tu order by ngay_ban_hanh desc nulls last, doc_luc desc limit 1;
  return jsonb_build_object(
    'tuan', case when l.id is null then null else jsonb_build_object('tu_ngay', l.tu_ngay, 'den_ngay', l.den_ngay, 'ngay_ban_hanh', l.ngay_ban_hanh,
              'van_ban_den_id', l.van_ban_den_id, 'so_ky_hieu', (select so_ky_hieu from van_ban_den where id = l.van_ban_den_id),
              'so_ban', (select count(*) from lich_cong_ty where tu_ngay = l.tu_ngay),
              'tep', (select jsonb_build_object('id', t.id, 'file_ten', t.file_ten, 'file_path', t.file_path, 'xem_path', t.xem_path)
                        from van_ban_den_tep t where t.id = l.tep_id)) end,
    'truoc', (select max(tu_ngay) from lich_cong_ty where tu_ngay < v_tu),
    'sau', (select min(tu_ngay) from lich_cong_ty where tu_ngay > v_tu),
    'to', coalesce((select jsonb_agg(cum_tu order by thu_tu) from dm_lich_cong_ty_to), '[]'::jsonb));
end $f$;
revoke all on function public.lich_cong_ty_ghi(uuid, jsonb), public.lich_cong_ty_xem(date) from public, anon, authenticated;
grant execute on function public.lich_cong_ty_ghi(uuid, jsonb) to service_role;
grant execute on function public.lich_cong_ty_xem(date) to authenticated, service_role;

-- Người xem lịch công ty xem được tệp của văn bản lịch. Sửa đúng 1 chỗ trong thân hàm, giữ nguyên phần còn lại.
do $s$
declare d text; a text := 'select coalesce(co_quyen(''trinh_van_ban'')';
begin
  select dinh_nghia into d from public.sao_luu_ham_2191 where ham = 'duoc_xem_van_ban_den(uuid)';
  if d is null then raise exception 'Không thấy định nghĩa duoc_xem_van_ban_den'; end if;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'Thân hàm duoc_xem_van_ban_den khác bản 2.18.0. Dừng lại'; end if;
  execute replace(d, a, a || E'\n    or (co_quyen(''xem_lich_cong_ty'') and exists (select 1 from lich_cong_ty l where l.van_ban_den_id = p_id))');
end $s$;

notify pgrst, 'reload schema';

-- ===== Chạy thử (tự lùi) =====
do $t$
declare v uuid; t bigint; r jsonb;
begin
  begin
    select v2.id, t2.id into v, t from van_ban_den v2 join van_ban_den_tep t2 on t2.van_ban_den_id = v2.id limit 1;
    if v is not null then
      perform lich_cong_ty_ghi(v, jsonb_build_object('tu_ngay', '2030-01-07', 'den_ngay', '2030-01-11', 'tep_id', t));
      perform lich_cong_ty_ghi(v, jsonb_build_object('tu_ngay', '2030-01-07', 'den_ngay', '2030-01-12', 'tep_id', t));
      if (select count(*) from lich_cong_ty where van_ban_den_id = v) <> 1 or (select den_ngay from lich_cong_ty where van_ban_den_id = v) <> '2030-01-12'
        then raise exception 'LỖI: ghi lại một văn bản lịch phải thay dòng cũ'; end if;
    end if;
    if has_function_privilege('authenticated', 'public.lich_cong_ty_ghi(uuid,jsonb)', 'execute') then raise exception 'LỌT: người dùng gọi được hàm ghi lịch'; end if;
    if position('xem_lich_cong_ty' in pg_get_functiondef('public.duoc_xem_van_ban_den(uuid)'::regprocedure)) = 0 then raise exception 'LỖI: chưa mở tệp lịch cho người xem lịch'; end if;
    raise exception using errcode = 'KT193', message = 'xong';
  exception when sqlstate 'KT193' then raise notice '2.19.1 lịch công ty theo tệp: chạy thử đạt, đã hoàn tác';
  end;
end $t$;

-- HOÀN TÁC (chạy tay; công cụ tools/ioffice về bản 2.19.0, các lượt sau tự tách lại):
-- begin;
-- delete from public.lich_cong_ty;
-- alter table public.lich_cong_ty drop column tep_id, add column cach text not null default 'uoc_luong' check (cach in ('ke_bang', 'uoc_luong')), add column so_muc int not null default 0;
-- create table public.lich_cong_ty_muc (id bigint generated always as identity primary key, lich_id bigint not null references public.lich_cong_ty(id) on delete cascade,
--   thu_tu int not null, ngay date, thu text not null default '', ghi_chu_ngay text not null default '', gio text not null default '',
--   noi_dung text not null default '', thanh_phan text not null default '', dia_diem text not null default '', chuan_bi text not null default '');
-- create index lich_cong_ty_muc_lich_id_idx on public.lich_cong_ty_muc(lich_id);
-- alter table public.lich_cong_ty_muc enable row level security;
-- revoke all on public.lich_cong_ty_muc from public, anon, authenticated;
-- drop function public.lich_cong_ty_xem(date);
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_2191 loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.lich_cong_ty_can_doc(int), public.lich_cong_ty_ghi(uuid, jsonb), public.lich_cong_ty_xem(date), public.duoc_xem_van_ban_den(uuid) from public, anon, authenticated;
-- grant execute on function public.lich_cong_ty_can_doc(int), public.lich_cong_ty_ghi(uuid, jsonb) to service_role;
-- grant execute on function public.lich_cong_ty_xem(date), public.duoc_xem_van_ban_den(uuid) to authenticated, service_role;
-- drop table public.sao_luu_ham_2191;
-- notify pgrst, 'reload schema';
-- commit;

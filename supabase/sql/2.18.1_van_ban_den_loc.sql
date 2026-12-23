-- 2.18.1: Văn bản đến — sửa tải tệp, tên tệp gốc, trích yếu; chỉ đưa vào Mới văn bản dính bệnh viện.
-- Anh Linh 23/12/2026 (sau khi 2.18.0 lên 14:37): tệp chưa tải được (tep-xxxx, đang tải); tên tệp ghi đúng tên gốc Văn phòng Công ty ban hành;
-- "chỉ lấy nào dính đến bv thôi, ko lùa hết". Trang tập đoàn không có trường nơi nhận (dò 2 lượt), anh chọn cách 1 (15:11):
-- công cụ đọc mục "Nơi nhận" trong tệp văn bản, có tên bệnh viện thì vào Mới. Không dính: thẻ "Không liên quan", không báo, đưa lại được.
-- Tệp không đọc được chữ (bản quét, tải lỗi) vẫn vào Mới cho khỏi sót. "Các đơn vị trực thuộc": tạm tính là dính (chờ anh chốt).
--   * Văn bản mới về ở trạng thái cho_loc (ẩn), công cụ tải tệp, đọc Nơi nhận, gọi van_ban_den_loc → moi hoặc khong_lq, báo người trình.
--   * van_ban_den_tep_xong nhận thêm tên tệp gốc (Content-Disposition).
--   * Dữ liệu đã lấy (2.18.0): cắt "n tệp đính kèm …" khỏi trích yếu; văn bản chưa trình đưa về cho_loc để lọc lại; tệp lỗi tải lại.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.1_van_ban_den_loc.sql (sau 2.18.0, 2.18.0b). Cùng lúc thay công cụ tools/ioffice (tai_tep, tep_xong đổi).
-- HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.van_ban_den') is null then raise exception 'Chưa chạy 2.18.0. Dừng lại'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'van_ban_den' and column_name = 'loc') then
    raise exception 'Đã có cột van_ban_den.loc: tệp này đã chạy rồi'; end if;
  if to_regprocedure('public.van_ban_den_tep_xong(bigint,text,bigint,text)') is null then raise exception 'Thiếu van_ban_den_tep_xong bản 2.18.0. Dừng lại'; end if;
end $k$;

create table public.sao_luu_ham_2181_vbd (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2181_vbd enable row level security;
revoke all on public.sao_luu_ham_2181_vbd from public, anon, authenticated;
insert into public.sao_luu_ham_2181_vbd(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('van_ban_den_dong', 'van_ban_den_ds', 'van_ban_den_mo', 'van_ban_den_trinh', 'van_ban_den_bo_qua', 'van_ban_den_nhan', 'van_ban_den_tep_xong');
create table public.sao_luu_vbd_2181 as select id, trich_yeu, trang_thai from public.van_ban_den;
alter table public.sao_luu_vbd_2181 enable row level security;
revoke all on public.sao_luu_vbd_2181 from public, anon, authenticated;

-- ===== Phần 1: cột, trạng thái =====
alter table public.van_ban_den add column noi_nhan text, add column loc text check (loc in ('dinh', 'khong_dinh', 'khong_doc'));
comment on column public.van_ban_den.noi_nhan is 'Đoạn "Nơi nhận" công cụ đọc được trong tệp văn bản (2.18.1)';
comment on column public.van_ban_den.loc is 'Kết quả lọc: dinh (có tên bệnh viện hoặc gửi chung đơn vị trực thuộc), khong_dinh, khong_doc (không đọc được, vẫn vào Mới)';
alter table public.van_ban_den drop constraint van_ban_den_trang_thai_check;
alter table public.van_ban_den add constraint van_ban_den_trang_thai_check
  check (trang_thai in ('cho_loc', 'moi', 'khong_lq', 'bo_qua', 'cho_phe', 'da_giao', 'da_luu'));

-- ===== Phần 2: hàm =====
create or replace function public.van_ban_den_dong(v van_ban_den)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('id', v.id, 'nguon', v.nguon, 'so_ky_hieu', v.so_ky_hieu, 'hinh_thuc', v.hinh_thuc, 'trich_yeu', v.trich_yeu,
    'ngay_ban_hanh', v.ngay_ban_hanh, 'don_vi_ban_hanh', v.don_vi_ban_hanh, 'don_vi_soan_thao', v.don_vi_soan_thao, 'nguoi_ky', v.nguoi_ky,
    'do_khan', v.do_khan, 'do_mat', v.do_mat, 'chuyen_den_luc', v.chuyen_den_luc, 'lay_luc', v.lay_luc, 'trang_thai', v.trang_thai,
    'nam', v.nam, 'noi_nhan', v.noi_nhan, 'loc', v.loc, 'so_den', v.so_den, 'ngay_den', v.ngay_den, 'han_xu_ly', v.han_xu_ly,
    'so_tep', (select count(*) from van_ban_den_tep t where t.van_ban_den_id = v.id))
$f$;

create or replace function public.van_ban_den_ds(p_the text, p_tim text default '', p_trang int default 1)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_toi uuid := (select id from nd_hien_tai()); v_q jsonb := quyen_van_ban_den(); v_tim text := lower(btrim(coalesce(p_tim, '')));
  v_trang int := greatest(coalesce(p_trang, 1), 1); v_ids uuid[]; v_tong int;
begin
  if v_toi is null then raise exception 'Chưa đăng nhập'; end if;
  if not ((v_q->>'trinh')::boolean or (v_q->>'phe')::boolean or (v_q->>'xem')::boolean
          or exists (select 1 from van_ban_den_xu_ly x where x.nguoi_nhan = v_toi)) then
    raise exception 'Chức năng dành cho người trình, lãnh đạo'; end if;
  if p_the not in ('moi', 'bo_qua', 'khong_lq', 'cho_phe', 'xem_biet', 'so') then raise exception 'Thẻ không đúng'; end if;
  if p_the in ('moi', 'bo_qua', 'khong_lq') and not (v_q->>'trinh')::boolean then raise exception 'Chỉ người trình xem văn bản mới'; end if;
  with ds as (
    select v.* from van_ban_den v
     where case p_the
       when 'moi' then v.trang_thai = 'moi'
       when 'bo_qua' then v.trang_thai = 'bo_qua'
       when 'khong_lq' then v.trang_thai = 'khong_lq'
       when 'cho_phe' then exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id and x.nguoi_nhan = v_toi and x.vai = 'xu_ly_chinh' and x.xong_luc is null)
       when 'xem_biet' then exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id and x.nguoi_nhan = v_toi and x.vai = 'xem_biet')
       else v.so_den is not null and ((v_q->>'trinh')::boolean or exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id and x.nguoi_nhan = v_toi)) end
       and (v_tim = '' or lower(coalesce(v.so_ky_hieu, '') || ' ' || v.trich_yeu || ' ' || coalesce(v.don_vi_soan_thao, '') || ' ' || coalesce(v.so_den::text, '')) like '%' || v_tim || '%'))
  select count(*)::int, array(select d.id from ds d order by
           case when p_the = 'so' then d.nam end desc nulls last, case when p_the = 'so' then d.so_den end desc nulls last,
           case d.do_khan when 'hoa_toc' then 0 when 'khan' then 1 else 2 end, d.ngay_ban_hanh desc nulls last, d.lay_luc desc
         limit 20 offset (v_trang - 1) * 20)
    into v_tong, v_ids from ds;
  return jsonb_build_object(
    'quyen', v_q, 'the', p_the, 'trang', v_trang, 'tong', v_tong,
    'ds', coalesce((select jsonb_agg(van_ban_den_dong(v) || jsonb_build_object(
              'da_mo', (select bool_and(x.mo_luc is not null) from van_ban_den_xu_ly x where x.van_ban_den_id = v.id and x.nguoi_nhan = v_toi)) order by i.n)
            from unnest(v_ids) with ordinality i(id, n) join van_ban_den v on v.id = i.id), '[]'::jsonb),
    'dem', jsonb_build_object(
      'moi', case when (v_q->>'trinh')::boolean then (select count(*) from van_ban_den where trang_thai = 'moi') else 0 end,
      'cho_phe', (select count(*) from van_ban_den_xu_ly x where x.nguoi_nhan = v_toi and x.vai = 'xu_ly_chinh' and x.xong_luc is null),
      'xem_biet', (select count(*) from van_ban_den_xu_ly x where x.nguoi_nhan = v_toi and x.vai = 'xem_biet' and x.mo_luc is null)),
    'lay_gan_nhat', case when (v_q->>'trinh')::boolean then (select jsonb_build_object('luc', l.luc, 'so_moi', l.so_moi, 'loi', l.loi)
                      from van_ban_den_lay_log l order by l.luc desc limit 1) end);
end $f$;

create or replace function public.van_ban_den_mo(p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_toi uuid := (select id from nd_hien_tai()); v van_ban_den%rowtype; v_q jsonb := quyen_van_ban_den();
begin
  select * into v from van_ban_den where id = p_id;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  if not duoc_xem_van_ban_den(p_id) then raise exception 'Văn bản không trình tới anh/chị'; end if;
  update van_ban_den_xu_ly set mo_luc = now(), xong_luc = case when vai = 'xem_biet' then now() else xong_luc end
   where van_ban_den_id = p_id and nguoi_nhan = v_toi and mo_luc is null;
  return jsonb_build_object(
    'vb', van_ban_den_dong(v), 'quyen', v_q,
    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_ten', t.file_ten, 'file_path', t.file_path, 'kich_thuoc', t.kich_thuoc) order by t.id)
                     from van_ban_den_tep t where t.van_ban_den_id = p_id), '[]'::jsonb),
    'xu_ly', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'thao_tac', x.thao_tac, 'nguoi_gui', g.ho_ten, 'nguoi_nhan', n.ho_ten, 'nguoi_nhan_id', x.nguoi_nhan,
                       'vai', x.vai, 'y_kien', x.y_kien, 'nhan_luc', x.nhan_luc, 'mo_luc', x.mo_luc, 'xong_luc', x.xong_luc) order by x.nhan_luc, x.id)
                     from van_ban_den_xu_ly x join nguoi_dung g on g.id = x.nguoi_gui left join nguoi_dung n on n.id = x.nguoi_nhan where x.van_ban_den_id = p_id), '[]'::jsonb),
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('id', k.khoa_phong_id, 'ten', kp.ten, 'vai', k.vai, 'viec_id', k.viec_id, 'trang_thai', vc.trang_thai)
                       order by k.vai, kp.ten)
                     from van_ban_den_khoa k join khoa_phong kp on kp.id = k.khoa_phong_id left join viec vc on vc.id = k.viec_id where k.van_ban_den_id = p_id), '[]'::jsonb),
    'phe_duoc', exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.nguoi_nhan = v_toi and x.vai = 'xu_ly_chinh' and x.xong_luc is null),
    'trinh_duoc', (v_q->>'trinh')::boolean and v.trang_thai in ('moi', 'bo_qua', 'khong_lq'),
    -- form trình: người có quyền phê (xử lý chính), xem để biết; form phê: khoa phòng
    'nguoi_phe', case when (v_q->>'trinh')::boolean then coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'chuc_vu', n.chuc_vu) order by n.ho_ten)
                   from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'phe_van_ban')), '[]'::jsonb) end,
    'nguoi_xem', case when (v_q->>'trinh')::boolean then coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'chuc_vu', n.chuc_vu) order by n.ho_ten)
                   from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xem_van_ban_den')), '[]'::jsonb) end,
    'khoa_ds', case when exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.nguoi_nhan = v_toi and x.vai = 'xu_ly_chinh' and x.xong_luc is null)
                 then coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'ten', k.ten) order by k.ten) from khoa_phong k), '[]'::jsonb) end);
end $f$;

create or replace function public.van_ban_den_trinh(p_id uuid, p_xu_ly uuid, p_xem uuid[], p_han date, p_ghi_chu text)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_toi nguoi_dung%rowtype; v van_ban_den%rowtype; v_nam smallint := extract(year from (now() at time zone 'Asia/Ho_Chi_Minh'))::smallint;
  v_so int; v_xem uuid[]; v_ten text;
begin
  select * into v_toi from nd_hien_tai();
  if v_toi.id is null then raise exception 'Chưa đăng nhập'; end if;
  if not co_quyen('trinh_van_ban') then raise exception 'Chỉ người được giao trình văn bản'; end if;
  select * into v from van_ban_den where id = p_id for update;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  if v.trang_thai not in ('moi', 'bo_qua', 'khong_lq') then raise exception 'Văn bản đã trình'; end if;
  if p_xu_ly is null then raise exception 'Chọn lãnh đạo xử lý'; end if;
  if not exists (select 1 from nguoi_dung n where n.id = p_xu_ly and n.hoat_dong and co_quyen_cua(n.id, 'phe_van_ban')) then
    raise exception 'Người xử lý chưa có quyền phê văn bản'; end if;
  v_xem := array(select distinct x from unnest(coalesce(p_xem, '{}')) x where x is not null and x <> p_xu_ly);
  if exists (select 1 from unnest(v_xem) x where not exists (select 1 from nguoi_dung n where n.id = x and n.hoat_dong)) then
    raise exception 'Có người xem để biết không còn hoạt động'; end if;
  if p_han is not null and p_han < (now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Hạn xử lý đã qua'; end if;
  perform pg_advisory_xact_lock(hashtext('so_den_van_ban'), v_nam);
  select coalesce(max(so_den), 0) + 1 into v_so from van_ban_den where nam = v_nam;
  update van_ban_den set trang_thai = 'cho_phe', nam = v_nam, so_den = v_so, ngay_den = (now() at time zone 'Asia/Ho_Chi_Minh')::date,
         han_xu_ly = p_han, sua_luc = now() where id = p_id;
  insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, nguoi_nhan, vai, y_kien)
  select p_id, 'trinh', v_toi.id, x.n, x.vai, nullif(btrim(coalesce(p_ghi_chu, '')), '')
    from (select p_xu_ly n, 'xu_ly_chinh' vai union all select unnest(v_xem), 'xem_biet') x;
  v_ten := coalesce(v.so_ky_hieu || ': ', '') || v.trich_yeu;
  perform gui_tb_noi_bo(array[p_xu_ly], 'Văn bản trình: ' || v_ten,
    v_toi.ho_ten || ' trình văn bản số đến ' || v_so || '/' || v_nam || E'.\n' || v_ten
    || case when p_han is not null then E'\nHạn xử lý: ' || to_char(p_han, 'DD/MM/YYYY') else '' end
    || coalesce(E'\nGhi chú: ' || nullif(btrim(coalesce(p_ghi_chu, '')), ''), '') || E'\nXem tại mục Văn bản đến.', false);
  perform gui_tb_noi_bo(v_xem, 'Văn bản để biết: ' || v_ten,
    v_toi.ho_ten || ' gửi văn bản số đến ' || v_so || '/' || v_nam || ' để biết.' || E'\n' || v_ten || E'\nXem tại mục Văn bản đến.', false);
  return jsonb_build_object('so_den', v_so, 'nam', v_nam);
end $f$;

create or replace function public.van_ban_den_bo_qua(p_id uuid, p_bo boolean)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_toi uuid := (select id from nd_hien_tai()); v van_ban_den%rowtype;
begin
  if not co_quyen('trinh_van_ban') then raise exception 'Chỉ người được giao trình văn bản'; end if;
  select * into v from van_ban_den where id = p_id for update;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  if (p_bo and v.trang_thai <> 'moi') or (not p_bo and v.trang_thai not in ('bo_qua', 'khong_lq')) then raise exception 'Văn bản đã đổi trạng thái, mở lại để xem'; end if;
  update van_ban_den set trang_thai = case when p_bo then 'bo_qua' else 'moi' end, sua_luc = now() where id = p_id;
  insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, xong_luc) values (p_id, case when p_bo then 'bo_qua' else 'dua_lai' end, v_toi, now());
end $f$;

create or replace function public.van_ban_den_nhan(p_nguon text, p_ds jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb; t jsonb; v_id uuid; v_moi int := 0; v_n int := 0;
begin
  if p_nguon not in ('vrg_noi_bo', 'vrg_den') then raise exception 'Nguồn không đúng'; end if;
  for r in select * from jsonb_array_elements(coalesce(p_ds, '[]'::jsonb)) loop
    v_n := v_n + 1;
    if coalesce(btrim(r->>'ma_nguon'), '') = '' or coalesce(btrim(r->>'trich_yeu'), '') = '' then continue; end if;
    insert into van_ban_den(nguon, ma_nguon, ma_nguon_ct, so_ky_hieu, hinh_thuc, trich_yeu, ngay_ban_hanh, don_vi_ban_hanh, don_vi_soan_thao,
                            nguoi_ky, do_khan, chuyen_den_luc, trang_thai)
    values (p_nguon, r->>'ma_nguon', r->>'ma_nguon_ct', nullif(btrim(r->>'so_ky_hieu'), ''), nullif(btrim(r->>'hinh_thuc'), ''), btrim(r->>'trich_yeu'),
            nullif(r->>'ngay_ban_hanh', '')::date, nullif(btrim(r->>'don_vi_ban_hanh'), ''), nullif(btrim(r->>'don_vi_soan_thao'), ''),
            nullif(btrim(r->>'nguoi_ky'), ''), case when r->>'do_khan' in ('khan', 'hoa_toc') then r->>'do_khan' else 'thuong' end,
            nullif(r->>'chuyen_den_luc', '')::timestamptz, 'cho_loc')
    on conflict (nguon, ma_nguon) where ma_nguon is not null do nothing
    returning id into v_id;
    if v_id is not null then v_moi := v_moi + 1;
    else select id into v_id from van_ban_den where nguon = p_nguon and ma_nguon = r->>'ma_nguon'; end if;
    for t in select * from jsonb_array_elements(coalesce(r->'tep', '[]'::jsonb)) loop
      if coalesce(btrim(t->>'ma_nguon'), '') = '' then continue; end if;
      insert into van_ban_den_tep(van_ban_den_id, ma_nguon, file_ten) values (v_id, t->>'ma_nguon', left(coalesce(nullif(btrim(t->>'file_ten'), ''), 'tep'), 200))
      on conflict (van_ban_den_id, ma_nguon) where ma_nguon is not null do nothing;
    end loop;
    v_id := null;
  end loop;
  return jsonb_build_object('doc', v_n, 'moi', v_moi,
    'cho_loc', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'ma_nguon', v.ma_nguon,
                    'tep_xong', not exists (select 1 from van_ban_den_tep t where t.van_ban_den_id = v.id and t.file_path is null and coalesce(t.loi, '') not like 'bo:%'),
                    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_path', t.file_path, 'file_ten', t.file_ten) order by t.id)
                                     from van_ban_den_tep t where t.van_ban_den_id = v.id and t.file_path is not null), '[]'::jsonb)))
                  from van_ban_den v where v.nguon = p_nguon and v.trang_thai = 'cho_loc'), '[]'::jsonb),
    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'van_ban_den_id', t.van_ban_den_id, 'ma_nguon', t.ma_nguon, 'file_ten', t.file_ten,
                       'ma_nguon_vb', v.ma_nguon, 'ma_nguon_ct', v.ma_nguon_ct))
                     from van_ban_den_tep t join van_ban_den v on v.id = t.van_ban_den_id
                    where v.nguon = p_nguon and t.file_path is null and t.ma_nguon is not null and coalesce(t.loi, '') not like 'bo:%'), '[]'::jsonb));
end $f$;

drop function public.van_ban_den_tep_xong(bigint, text, bigint, text);
create or replace function public.van_ban_den_tep_xong(p_tep bigint, p_path text, p_kich_thuoc bigint, p_loi text, p_file_ten text default null)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_path is not null then
    update van_ban_den_tep set file_path = p_path, kich_thuoc = p_kich_thuoc, tai_luc = now(), loi = null,
           file_ten = coalesce(left(nullif(btrim(p_file_ten), ''), 200), file_ten) where id = p_tep;
  else
    update van_ban_den_tep set loi = case when loi like 'lan2:%' then 'bo:' || left(p_loi, 200) when loi like 'lan1:%' then 'lan2:' || left(p_loi, 200)
                                          else 'lan1:' || left(p_loi, 200) end where id = p_tep;
  end if;
end $f$;

-- Kết quả lọc của công cụ: p_ds = [{id, loc: dinh|khong_dinh|khong_doc, noi_nhan}]. Chỉ đổi văn bản đang cho_loc.
-- dinh, khong_doc → moi; khong_dinh → khong_lq. Báo người trình số văn bản mới vào Mới.
create or replace function public.van_ban_den_loc(p_nguon text, p_ds jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb; v_moi int := 0; v_khong int := 0; v_n int; v_nguoi uuid[];
begin
  for r in select * from jsonb_array_elements(coalesce(p_ds, '[]'::jsonb)) loop
    if coalesce(r->>'loc', '') not in ('dinh', 'khong_dinh', 'khong_doc') then continue; end if;
    update van_ban_den set loc = r->>'loc', noi_nhan = left(nullif(btrim(r->>'noi_nhan'), ''), 2000),
           trang_thai = case when r->>'loc' = 'khong_dinh' then 'khong_lq' else 'moi' end, sua_luc = now()
     where id = (r->>'id')::uuid and nguon = p_nguon and trang_thai = 'cho_loc';
    get diagnostics v_n = row_count;
    if v_n > 0 then if r->>'loc' = 'khong_dinh' then v_khong := v_khong + 1; else v_moi := v_moi + 1; end if; end if;
  end loop;
  if v_moi > 0 then
    v_nguoi := array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'trinh_van_ban'));
    -- Thông báo do máy gửi: đứng tên chính người nhận (bảng thông báo bắt buộc người phát).
    with tb as (
      insert into thong_bao(tieu_de, noi_dung, nguoi_phat, khan, gio_nhac_lai, toan_vien)
      select 'Có ' || v_moi || ' văn bản mới từ iOffice tập đoàn',
             'Có ' || v_moi || ' văn bản mới ' || case p_nguon when 'vrg_den' then '(mục Văn bản đến của tập đoàn)' else '(văn bản nội bộ)' end
             || E'. Xem tại mục Văn bản đến.', x, false, 4, false
        from unnest(v_nguoi) x returning id, nguoi_phat)
    insert into thong_bao_nguoi_nhan(thong_bao_id, nguoi_id) select id, nguoi_phat from tb;
  end if;
  return jsonb_build_object('moi', v_moi, 'khong_lq', v_khong);
end $f$;

revoke all on function public.van_ban_den_nhan(text, jsonb), public.van_ban_den_tep_xong(bigint, text, bigint, text, text),
  public.van_ban_den_loc(text, jsonb) from public, anon, authenticated;
grant execute on function public.van_ban_den_nhan(text, jsonb), public.van_ban_den_tep_xong(bigint, text, bigint, text, text),
  public.van_ban_den_loc(text, jsonb) to service_role;

-- ===== Phần 3: sửa dữ liệu đã lấy (2.18.0) =====
-- Trích yếu dính "n tệp đính kèm …" (chữ của ô tệp trong danh sách tập đoàn).
update public.van_ban_den set trich_yeu = btrim(regexp_replace(trich_yeu, '\s*\(?\s*\d+\s+(tệp|file|tập tin)\s+đính\s+kèm.*$', '', 'i')), sua_luc = now()
 where nguon in ('vrg_noi_bo', 'vrg_den') and trich_yeu ~* '\d+\s+(tệp|file|tập tin)\s+đính\s+kèm'
   and btrim(regexp_replace(trich_yeu, '\s*\(?\s*\d+\s+(tệp|file|tập tin)\s+đính\s+kèm.*$', '', 'i')) <> '';
-- Văn bản chưa ai đụng tới (chưa trình, chưa bỏ qua) lọc lại theo Nơi nhận.
update public.van_ban_den v set trang_thai = 'cho_loc', sua_luc = now()
 where v.nguon in ('vrg_noi_bo', 'vrg_den') and v.trang_thai = 'moi' and v.so_den is null
   and not exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id);
-- Tệp chưa tải được: tải lại từ đầu bằng công cụ mới.
update public.van_ban_den_tep set loi = null where file_path is null;

notify pgrst, 'reload schema';

-- ===== Phần 4: chạy thử (tự lùi) =====
do $t$
declare v_id uuid; v_r jsonb; v_tep bigint;
begin
  v_r := van_ban_den_nhan('vrg_noi_bo', '[{"ma_nguon":"KT2181-1","trich_yeu":"Thử lọc","tep":[{"ma_nguon":"KT2181-T","file_ten":"tep-1"}]},{"ma_nguon":"KT2181-2","trich_yeu":"Thử lọc 2"}]'::jsonb);
  select id into v_id from van_ban_den where ma_nguon = 'KT2181-1';
  if (select trang_thai from van_ban_den where id = v_id) <> 'cho_loc' then raise exception 'LỌT: văn bản mới phải ở cho_loc'; end if;
  if not exists (select 1 from jsonb_array_elements(v_r->'cho_loc') x where (x->>'id')::uuid = v_id and not (x->>'tep_xong')::boolean) then
    raise exception 'LỌT: danh sách chờ lọc phải báo tệp chưa xong'; end if;
  select id into v_tep from van_ban_den_tep where van_ban_den_id = v_id;
  perform van_ban_den_tep_xong(v_tep, v_id || '/1.pdf', 10, null, 'Thông báo gốc.pdf');
  if (select file_ten from van_ban_den_tep where id = v_tep) <> 'Thông báo gốc.pdf' then raise exception 'LỌT: chưa ghi tên tệp gốc'; end if;
  v_r := van_ban_den_loc('vrg_noi_bo', jsonb_build_array(jsonb_build_object('id', v_id, 'loc', 'dinh', 'noi_nhan', 'Bệnh viện'),
           jsonb_build_object('id', (select id from van_ban_den where ma_nguon = 'KT2181-2'), 'loc', 'khong_dinh')));
  if (v_r->>'moi')::int <> 1 or (v_r->>'khong_lq')::int <> 1 then raise exception 'LỌT: kết quả lọc %', v_r; end if;
  if (select trang_thai from van_ban_den where ma_nguon = 'KT2181-2') <> 'khong_lq' then raise exception 'LỌT: không dính phải vào Không liên quan'; end if;
  v_r := van_ban_den_loc('vrg_noi_bo', jsonb_build_array(jsonb_build_object('id', v_id, 'loc', 'khong_dinh')));
  if (v_r->>'khong_lq')::int <> 0 then raise exception 'LỌT: lọc lại văn bản đã lọc'; end if;
  raise exception using errcode = 'KT181', message = 'xong';
exception when sqlstate 'KT181' then raise notice '2.18.1 Phần 4: chạy thử đạt, đã hoàn tác';
end $t$;

-- HOÀN TÁC (chạy tay khi cần quay lại 2.18.0; công cụ tools/ioffice cũng phải về bản 2.18.0):
-- begin;
-- drop function public.van_ban_den_loc(text, jsonb), public.van_ban_den_tep_xong(bigint, text, bigint, text, text);
-- update public.van_ban_den v set trang_thai = case when s.trang_thai = 'moi' and v.trang_thai in ('cho_loc', 'khong_lq') then 'moi' else v.trang_thai end,
--        trich_yeu = s.trich_yeu from public.sao_luu_vbd_2181 s where s.id = v.id;
-- update public.van_ban_den set trang_thai = 'moi' where trang_thai in ('cho_loc', 'khong_lq');
-- alter table public.van_ban_den drop constraint van_ban_den_trang_thai_check;
-- alter table public.van_ban_den add constraint van_ban_den_trang_thai_check check (trang_thai in ('moi', 'bo_qua', 'cho_phe', 'da_giao', 'da_luu'));
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_2181_vbd loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.van_ban_den_tep_xong(bigint, text, bigint, text) from public, anon, authenticated;
-- grant execute on function public.van_ban_den_tep_xong(bigint, text, bigint, text) to service_role;
-- alter table public.van_ban_den drop column noi_nhan, drop column loc;
-- drop table public.sao_luu_ham_2181_vbd, public.sao_luu_vbd_2181;
-- notify pgrst, 'reload schema';
-- commit;

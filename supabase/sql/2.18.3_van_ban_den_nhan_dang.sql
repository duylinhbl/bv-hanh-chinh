-- 2.18.3: Văn bản đến — nhận dạng chữ ảnh quét để đọc mục Nơi nhận.
-- Anh Linh 23/12/2026 20:40 chọn "Làm nhận dạng chữ": sau 2.18.2, 40/70 tệp từ iOffice tập đoàn là ảnh quét (không có chữ),
-- 58 văn bản lọc ra "không đọc được" nên vẫn vào Mới hết. Công cụ tools/ioffice nhận dạng chữ tiếng Việt (tesseract) trang cuối các PDF ảnh quét.
--   * Văn bản "không đọc được" mà chưa ai đụng tới (chưa trình, chưa bỏ qua, chưa có số đến) lọc lại; giữ dấu loc cũ để biết đã báo.
--   * van_ban_den_loc: chỉ báo văn bản lọc lần đầu. Văn bản lọc lại (anh đã nhận thông báo trước) không báo lần nữa;
--     lọc lại ra không dính thì chuyển thẻ Không liên quan.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.3_van_ban_den_nhan_dang.sql (sau 2.18.2). Cùng lúc thay công cụ tools/ioffice. HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regprocedure('public.van_ban_den_tep_xong(bigint,text,bigint,text,text,text)') is null then raise exception 'Chưa chạy 2.18.2_van_ban_den_xem.sql. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2183_vbd') is not null then raise exception 'Đã có sao_luu_ham_2183_vbd: tệp này đã chạy rồi'; end if;
end $k$;

create table public.sao_luu_ham_2183_vbd (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2183_vbd enable row level security;
revoke all on public.sao_luu_ham_2183_vbd from public, anon, authenticated;
insert into public.sao_luu_ham_2183_vbd(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'van_ban_den_loc';
create table public.sao_luu_vbd_2183 as select id, trang_thai, loc from public.van_ban_den;
alter table public.sao_luu_vbd_2183 enable row level security;
revoke all on public.sao_luu_vbd_2183 from public, anon, authenticated;

create or replace function public.van_ban_den_loc(p_nguon text, p_ds jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb; v_moi int := 0; v_khong int := 0; v_bao int := 0; v_cu text; v_nguoi uuid[];
begin
  for r in select * from jsonb_array_elements(coalesce(p_ds, '[]'::jsonb)) loop
    if coalesce(r->>'loc', '') not in ('dinh', 'khong_dinh', 'khong_doc') then continue; end if;
    select loc into v_cu from van_ban_den where id = (r->>'id')::uuid and nguon = p_nguon and trang_thai = 'cho_loc' for update;
    if not found then continue; end if;
    update van_ban_den set loc = r->>'loc', noi_nhan = left(nullif(btrim(r->>'noi_nhan'), ''), 2000),
           trang_thai = case when r->>'loc' = 'khong_dinh' then 'khong_lq' else 'moi' end, sua_luc = now()
     where id = (r->>'id')::uuid;
    if r->>'loc' = 'khong_dinh' then v_khong := v_khong + 1;
    else v_moi := v_moi + 1; if v_cu is null then v_bao := v_bao + 1; end if;   -- lọc lại: đã báo lần trước
    end if;
  end loop;
  if v_bao > 0 then
    v_nguoi := array(select n.id from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'trinh_van_ban'));
    -- Thông báo do máy gửi: đứng tên chính người nhận (bảng thông báo bắt buộc người phát).
    with tb as (
      insert into thong_bao(tieu_de, noi_dung, nguoi_phat, khan, gio_nhac_lai, toan_vien)
      select 'Có ' || v_bao || ' văn bản mới từ iOffice tập đoàn',
             'Có ' || v_bao || ' văn bản mới ' || case p_nguon when 'vrg_den' then '(mục Văn bản đến của tập đoàn)' else '(văn bản nội bộ)' end
             || E'. Xem tại mục Văn bản đến.', x, false, 4, false
        from unnest(v_nguoi) x returning id, nguoi_phat)
    insert into thong_bao_nguoi_nhan(thong_bao_id, nguoi_id) select id, nguoi_phat from tb;
  end if;
  return jsonb_build_object('moi', v_moi, 'khong_lq', v_khong, 'bao', v_bao);
end $f$;
revoke all on function public.van_ban_den_loc(text, jsonb) from public, anon, authenticated;
grant execute on function public.van_ban_den_loc(text, jsonb) to service_role;

-- Dữ liệu: văn bản "không đọc được" chưa ai đụng tới về chờ lọc lại (giữ loc cũ: đã báo, không báo lại).
update public.van_ban_den v set trang_thai = 'cho_loc', sua_luc = now()
 where v.loc = 'khong_doc' and v.trang_thai = 'moi' and v.so_den is null
   and not exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id);

notify pgrst, 'reload schema';

do $t$
declare v_a uuid; v_b uuid; v_r jsonb; v_tb0 bigint; v_tb1 bigint;
begin
  perform van_ban_den_nhan('vrg_noi_bo', '[{"ma_nguon":"KT2183-A","trich_yeu":"Thử nhận dạng A"},{"ma_nguon":"KT2183-B","trich_yeu":"Thử nhận dạng B"}]'::jsonb);
  select id into v_a from van_ban_den where ma_nguon = 'KT2183-A';
  select id into v_b from van_ban_den where ma_nguon = 'KT2183-B';
  v_r := van_ban_den_loc('vrg_noi_bo', jsonb_build_array(jsonb_build_object('id', v_a, 'loc', 'khong_doc'), jsonb_build_object('id', v_b, 'loc', 'khong_doc')));
  if (v_r->>'bao')::int <> 2 or (v_r->>'moi')::int <> 2 then raise exception 'LỌT: lọc lần đầu phải báo 2, kết quả %', v_r; end if;
  -- lọc lại như phần dữ liệu ở trên
  update van_ban_den set trang_thai = 'cho_loc' where id in (v_a, v_b);
  select count(*) into v_tb0 from thong_bao;
  v_r := van_ban_den_loc('vrg_noi_bo', jsonb_build_array(jsonb_build_object('id', v_a, 'loc', 'dinh', 'noi_nhan', 'Bệnh viện ĐK Cao su Dầu Tiếng'),
           jsonb_build_object('id', v_b, 'loc', 'khong_dinh', 'noi_nhan', 'Công ty A')));
  select count(*) into v_tb1 from thong_bao;
  if (v_r->>'bao')::int <> 0 or v_tb1 <> v_tb0 then raise exception 'LỌT: lọc lại không được báo lần nữa (%)', v_r; end if;
  if (select trang_thai || '/' || loc from van_ban_den where id = v_a) <> 'moi/dinh' then raise exception 'LỌT: lọc lại dính bệnh viện phải ở Mới'; end if;
  if (select trang_thai from van_ban_den where id = v_b) <> 'khong_lq' then raise exception 'LỌT: lọc lại không dính phải sang Không liên quan'; end if;
  raise exception using errcode = 'KT183', message = 'xong';
exception when sqlstate 'KT183' then raise notice '2.18.3: chạy thử đạt, đã hoàn tác';
end $t$;

-- HOÀN TÁC (chạy tay khi cần quay lại 2.18.2; công cụ tools/ioffice cũng về bản 2.18.2):
-- begin;
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_2183_vbd loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.van_ban_den_loc(text, jsonb) from public, anon, authenticated;
-- grant execute on function public.van_ban_den_loc(text, jsonb) to service_role;
-- update public.van_ban_den v set trang_thai = s.trang_thai, loc = s.loc from public.sao_luu_vbd_2183 s
--  where s.id = v.id and (v.trang_thai = 'cho_loc' or (s.loc = 'khong_doc' and s.trang_thai = 'moi' and v.trang_thai in ('moi', 'khong_lq') and v.so_den is null));
-- drop table public.sao_luu_ham_2183_vbd, public.sao_luu_vbd_2183;
-- notify pgrst, 'reload schema';
-- commit;

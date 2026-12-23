-- 2.18.2: Văn bản đến — bấm tệp là xem ngay trong app; sửa bộ lọc Nơi nhận.
-- Anh Linh 23/12/2026 19:23 đồng ý: "bấm vào tệp là mở xem ngay trong app, giống iOffice công ty": PDF hiện thẳng trong app,
-- Word, Excel đời cũ máy chủ đổi sẵn sang PDF lúc lấy văn bản về để xem; vẫn có nút tải bản gốc.
-- 2.18.1 lên 19:21: 27/28 văn bản lọc ra "không đọc được" (vào Mới hết). Bản PDF đổi sẵn cũng dùng để đọc Nơi nhận (Word cũ không cần antiword);
-- công cụ đọc thêm phông TCVN3, VNI. Văn bản lọc "không đọc được" mà chưa ai đụng tới thì lọc lại.
--   * van_ban_den_tep.xem_path: tệp PDF để xem (PDF gốc thì là chính nó; Word, Excel là bản đổi .xem.pdf cùng thư mục), xem_loi khi đổi không được.
--   * van_ban_den_tep_xong thêm p_xem_path; van_ban_den_tep_can_xem, van_ban_den_tep_xem cho công cụ đổi bù tệp đã tải.
--   * van_ban_den_mo, van_ban_den_cua_viec, van_ban_den_nhan trả thêm xem_path.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.2_van_ban_den_xem.sql (sau 2.18.1). Cùng lúc thay công cụ tools/ioffice. HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regprocedure('public.van_ban_den_tep_xong(bigint,text,bigint,text,text)') is null then raise exception 'Chưa chạy 2.18.1_van_ban_den_loc.sql. Dừng lại'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'van_ban_den_tep' and column_name = 'xem_path') then
    raise exception 'Đã có cột van_ban_den_tep.xem_path: tệp này đã chạy rồi'; end if;
end $k$;

create table public.sao_luu_ham_2182_vbd (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2182_vbd enable row level security;
revoke all on public.sao_luu_ham_2182_vbd from public, anon, authenticated;
insert into public.sao_luu_ham_2182_vbd(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('van_ban_den_mo', 'van_ban_den_cua_viec', 'van_ban_den_nhan', 'van_ban_den_tep_xong');
create table public.sao_luu_vbd_2182 as select id, trang_thai, loc from public.van_ban_den;
alter table public.sao_luu_vbd_2182 enable row level security;
revoke all on public.sao_luu_vbd_2182 from public, anon, authenticated;

alter table public.van_ban_den_tep add column xem_path text, add column xem_loi text;
comment on column public.van_ban_den_tep.xem_path is 'Tệp PDF để xem trong app (2.18.2): PDF gốc là chính file_path; Word, Excel là bản máy chủ đổi sang PDF';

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
    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_ten', t.file_ten, 'file_path', t.file_path, 'xem_path', t.xem_path, 'kich_thuoc', t.kich_thuoc) order by t.id)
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

create or replace function public.van_ban_den_cua_viec(p_viec uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('id', v.id, 'so_ky_hieu', v.so_ky_hieu, 'hinh_thuc', v.hinh_thuc, 'trich_yeu', v.trich_yeu,
      'ngay_ban_hanh', v.ngay_ban_hanh, 'nam', v.nam, 'so_den', v.so_den, 'vai', k.vai,
      'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_ten', t.file_ten, 'file_path', t.file_path, 'xem_path', t.xem_path) order by t.id)
                       from van_ban_den_tep t where t.van_ban_den_id = v.id and t.file_path is not null), '[]'::jsonb))
    from van_ban_den_khoa k join van_ban_den v on v.id = k.van_ban_den_id
   where k.viec_id = p_viec and duoc_xem_van_ban_den(v.id)
   limit 1
$f$;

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
                    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_path', t.file_path, 'xem_path', t.xem_path, 'file_ten', t.file_ten) order by t.id)
                                     from van_ban_den_tep t where t.van_ban_den_id = v.id and t.file_path is not null), '[]'::jsonb)))
                  from van_ban_den v where v.nguon = p_nguon and v.trang_thai = 'cho_loc'), '[]'::jsonb),
    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'van_ban_den_id', t.van_ban_den_id, 'ma_nguon', t.ma_nguon, 'file_ten', t.file_ten,
                       'ma_nguon_vb', v.ma_nguon, 'ma_nguon_ct', v.ma_nguon_ct))
                     from van_ban_den_tep t join van_ban_den v on v.id = t.van_ban_den_id
                    where v.nguon = p_nguon and t.file_path is null and t.ma_nguon is not null and coalesce(t.loi, '') not like 'bo:%'), '[]'::jsonb));
end $f$;

drop function public.van_ban_den_tep_xong(bigint, text, bigint, text, text);
create or replace function public.van_ban_den_tep_xong(p_tep bigint, p_path text, p_kich_thuoc bigint, p_loi text, p_file_ten text default null, p_xem_path text default null)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_path is not null then
    update van_ban_den_tep set file_path = p_path, kich_thuoc = p_kich_thuoc, tai_luc = now(), loi = null,
           file_ten = coalesce(left(nullif(btrim(p_file_ten), ''), 200), file_ten),
           xem_path = coalesce(p_xem_path, xem_path), xem_loi = null where id = p_tep;
  else
    update van_ban_den_tep set loi = case when loi like 'lan2:%' then 'bo:' || left(p_loi, 200) when loi like 'lan1:%' then 'lan2:' || left(p_loi, 200)
                                          else 'lan1:' || left(p_loi, 200) end where id = p_tep;
  end if;
end $f$;

-- Tệp đã tải mà chưa có bản xem (tải trước 2.18.2): công cụ đổi bù, mỗi lần p_so tệp.
create or replace function public.van_ban_den_tep_can_xem(p_so int)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'van_ban_den_id', t.van_ban_den_id, 'file_path', t.file_path, 'file_ten', t.file_ten) order by t.id), '[]'::jsonb)
    from (select * from van_ban_den_tep where file_path is not null and xem_path is null and xem_loi is null order by id limit greatest(coalesce(p_so, 20), 1)) t
$f$;
create or replace function public.van_ban_den_tep_xem(p_tep bigint, p_xem_path text, p_loi text)
returns void language sql security definer set search_path to 'public' as $f$
  update van_ban_den_tep set xem_path = coalesce(p_xem_path, xem_path), xem_loi = case when p_xem_path is null then left(coalesce(p_loi, 'lỗi'), 200) end where id = p_tep;
$f$;

revoke all on function public.van_ban_den_tep_xong(bigint, text, bigint, text, text, text), public.van_ban_den_tep_can_xem(int),
  public.van_ban_den_tep_xem(bigint, text, text), public.van_ban_den_nhan(text, jsonb) from public, anon, authenticated;
grant execute on function public.van_ban_den_tep_xong(bigint, text, bigint, text, text, text), public.van_ban_den_tep_can_xem(int),
  public.van_ban_den_tep_xem(bigint, text, text), public.van_ban_den_nhan(text, jsonb) to service_role;
grant execute on function public.van_ban_den_mo(uuid), public.van_ban_den_cua_viec(uuid) to authenticated, service_role;

-- Dữ liệu: PDF đã tải thì bản xem là chính nó; Word, Excel đổi bù ở lần chạy công cụ sau.
update public.van_ban_den_tep set xem_path = file_path where file_path ~* '\.pdf$';
-- Văn bản lọc "không đọc được" mà chưa ai đụng tới: lọc lại khi đã có bản PDF và công cụ mới.
update public.van_ban_den v set trang_thai = 'cho_loc', loc = null, sua_luc = now()
 where v.loc = 'khong_doc' and v.trang_thai = 'moi' and v.so_den is null
   and not exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id);

notify pgrst, 'reload schema';

do $t$
declare v_id uuid; v_tep bigint; v_r jsonb;
begin
  perform van_ban_den_nhan('vrg_noi_bo', '[{"ma_nguon":"KT2182","trich_yeu":"Thử xem","tep":[{"ma_nguon":"KT2182-T","file_ten":"a.doc"}]}]'::jsonb);
  select id into v_id from van_ban_den where ma_nguon = 'KT2182';
  select id into v_tep from van_ban_den_tep where van_ban_den_id = v_id;
  perform van_ban_den_tep_xong(v_tep, v_id || '/1.doc', 10, null, 'Công văn.doc', null);
  if not exists (select 1 from jsonb_array_elements(van_ban_den_tep_can_xem(500)) x where (x->>'id')::bigint = v_tep) then raise exception 'LỌT: tệp Word chưa có bản xem phải nằm trong danh sách đổi'; end if;
  perform van_ban_den_tep_xem(v_tep, v_id || '/1.xem.pdf', null);
  if (select xem_path from van_ban_den_tep where id = v_tep) <> v_id || '/1.xem.pdf' then raise exception 'LỌT: chưa ghi bản xem'; end if;
  v_r := van_ban_den_nhan('vrg_noi_bo', '[]'::jsonb);
  if not exists (select 1 from jsonb_array_elements(v_r->'cho_loc') x, jsonb_array_elements(x->'tep') t where t->>'xem_path' = v_id || '/1.xem.pdf') then raise exception 'LỌT: chờ lọc phải kèm bản xem'; end if;
  raise exception using errcode = 'KT182', message = 'xong';
exception when sqlstate 'KT182' then raise notice '2.18.2: chạy thử đạt, đã hoàn tác';
end $t$;

-- HOÀN TÁC (chạy tay khi cần quay lại 2.18.1; công cụ tools/ioffice cũng về bản 2.18.1):
-- begin;
-- drop function public.van_ban_den_tep_can_xem(int), public.van_ban_den_tep_xem(bigint, text, text), public.van_ban_den_tep_xong(bigint, text, bigint, text, text, text);
-- do $h$ declare r record; begin for r in select dinh_nghia from public.sao_luu_ham_2182_vbd loop execute r.dinh_nghia; end loop; end $h$;
-- revoke all on function public.van_ban_den_tep_xong(bigint, text, bigint, text, text) from public, anon, authenticated;
-- grant execute on function public.van_ban_den_tep_xong(bigint, text, bigint, text, text) to service_role;
-- update public.van_ban_den v set trang_thai = s.trang_thai, loc = s.loc from public.sao_luu_vbd_2182 s where s.id = v.id and v.trang_thai = 'cho_loc';
-- alter table public.van_ban_den_tep drop column xem_path, drop column xem_loi;
-- drop table public.sao_luu_ham_2182_vbd, public.sao_luu_vbd_2182;
-- notify pgrst, 'reload schema';
-- commit;
-- (Tệp .xem.pdf trong kho van-ban-den để lại, không ảnh hưởng.)

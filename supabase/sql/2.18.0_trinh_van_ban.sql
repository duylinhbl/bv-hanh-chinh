-- 2.18.0: Văn bản đến và Trình lãnh đạo.
-- Anh Linh chốt 23/12/2026:
--   * App tự đọc văn bản nội bộ trên iOffice của Tập đoàn (qlvbcs.vrg.vn, không có API) bằng công cụ chạy trên máy chủ
--     (tools/ioffice/lay_van_ban.py), lấy từ 01/12/2026, đưa hết văn bản mới về, không lọc từ khóa.
--   * Mục "Văn bản đến" của trang tập đoàn chỉ kiểm và báo; anh quyết trình hay không (nguồn vrg_den, cùng luồng).
--   * Anh (quyền trinh_van_ban) chọn văn bản liên quan bệnh viện bấm Trình; lúc đó mới cấp số đến (sổ theo năm).
--     Văn bản bỏ qua không có số. Không có Trả lại: không ổn thì sếp báo anh, anh để lại hoặc bỏ qua.
--   * Sếp Quốc (quyền phe_van_ban) xử lý chính: ghi ý kiến, chọn khoa phòng chủ trì, phối hợp, hạn → tạo việc ở Giao việc,
--     người giao là sếp; hoặc Lưu (đã xem, lưu). Sếp Nữ (quyền xem_van_ban_den) xem để biết, mở ra là đã xem.
--   * App tự nhắc (thông báo trong app), không gửi mail. Cách xử lý và dữ liệu theo iOffice VNPT của bệnh viện:
--     sổ, số đến, từng bước người gửi, lúc nhận, lúc mở, lúc xong, nội dung.
--   * Chạy song song iOffice VNPT vài tháng; dữ liệu để mở rộng thành văn bản đến/đi đầy đủ (cột nguồn, sổ theo năm).
-- Phân hệ riêng: không thêm cột vào nguoi_dung, không thêm cột vào viec (việc nối qua van_ban_den_khoa.viec_id).
-- Bảng khóa quyền trực tiếp; đọc, ghi qua hàm security definer, mỗi hàm tự kiểm quyền.
--
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.0_trinh_van_ban.sql (sau 2.16.0). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.van_ban_den') is not null then raise exception 'Đã có bảng van_ban_den: tệp này đã chạy rồi'; end if;
  if to_regclass('public.bang_cong') is null then raise exception 'Chưa chạy 2.16.0. Dừng lại'; end if;
  if to_regprocedure('public.gui_tb_noi_bo(uuid[],text,text,boolean)') is null
     or to_regprocedure('public.giao_viec(uuid,text,text,uuid,timestamp with time zone,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])') is null
     or to_regprocedure('public.khoa_nhan_viec_toi()') is null then
    raise exception 'Thiếu gui_tb_noi_bo, giao_viec theo khoa (2.9.0) hoặc khoa_nhan_viec_toi. Dừng lại'; end if;
  -- viec_mo sẽ thay: phải đúng bản 2.9.0
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.viec_mo(uuid)')) is distinct from '96afd3088c94f1934ca49bba0eac4e61' then
    raise exception 'Hàm viec_mo trên máy chủ khác bản 2.9.0 đã đối chiếu. Dừng lại'; end if;
end $k$;

create table if not exists public.sao_luu_ham_2180 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
insert into public.sao_luu_ham_2180(ham, dinh_nghia) values ('public.viec_mo(uuid)', pg_get_functiondef('public.viec_mo(uuid)'::regprocedure));
revoke all on public.sao_luu_ham_2180 from public, anon, authenticated;

-- ===== Phần 1: bảng =====
create table public.van_ban_den (
  id uuid primary key default gen_random_uuid(),
  nguon text not null check (nguon in ('vrg_noi_bo', 'vrg_den', 'tay')),
  ma_nguon text,
  ma_nguon_ct text,
  so_ky_hieu text,
  hinh_thuc text,
  trich_yeu text not null check (length(btrim(trich_yeu)) > 0),
  ngay_ban_hanh date,
  don_vi_ban_hanh text,
  don_vi_soan_thao text,
  nguoi_ky text,
  do_khan text not null default 'thuong' check (do_khan in ('thuong', 'khan', 'hoa_toc')),
  do_mat text not null default 'thuong',
  chuyen_den_luc timestamptz,
  lay_luc timestamptz not null default now(),
  trang_thai text not null default 'moi' check (trang_thai in ('moi', 'bo_qua', 'cho_phe', 'da_giao', 'da_luu')),
  nam smallint,
  so_den int,
  ngay_den date,
  han_xu_ly date,
  sua_luc timestamptz not null default now(),
  check ((so_den is null) = (nam is null)),
  check (nguon = 'tay' or ma_nguon is not null)
);
comment on table public.van_ban_den is 'Văn bản đến: lấy tự động từ iOffice tập đoàn (nguon vrg_*) hoặc nhập tay. Số đến cấp khi trình, sổ theo năm';
comment on column public.van_ban_den.ma_nguon is 'Mã văn bản bên nguồn (iOffice tập đoàn: documentoutgoingId), để không lấy trùng';
comment on column public.van_ban_den.ma_nguon_ct is 'Mã bản gửi cho bệnh viện bên nguồn (documentoutgoingdetailId), dùng mở chi tiết';
comment on column public.van_ban_den.trang_thai is 'moi: vừa lấy về; bo_qua: không trình; cho_phe: đã trình chờ lãnh đạo; da_giao: lãnh đạo đã giao việc; da_luu: lãnh đạo xem, lưu';
create unique index van_ban_den_nguon_uq on public.van_ban_den(nguon, ma_nguon) where ma_nguon is not null;
create unique index van_ban_den_so_den_uq on public.van_ban_den(nam, so_den) where so_den is not null;
create index van_ban_den_trang_thai_idx on public.van_ban_den(trang_thai, ngay_ban_hanh desc);

create table public.van_ban_den_tep (
  id bigint generated always as identity primary key,
  van_ban_den_id uuid not null references public.van_ban_den(id) on delete cascade,
  ma_nguon text,
  file_ten text not null,
  file_path text,
  kich_thuoc bigint,
  tai_luc timestamptz,
  loi text
);
comment on table public.van_ban_den_tep is 'Tệp của văn bản đến. file_path trong kho van-ban-den (thư mục = mã văn bản); trống là chưa tải về';
create unique index van_ban_den_tep_nguon_uq on public.van_ban_den_tep(van_ban_den_id, ma_nguon) where ma_nguon is not null;
create index van_ban_den_tep_van_ban_den_id_idx on public.van_ban_den_tep(van_ban_den_id);

-- Từng bước xử lý, như phần "Tổng hợp ý kiến xử lý" của iOffice VNPT.
create table public.van_ban_den_xu_ly (
  id bigint generated always as identity primary key,
  van_ban_den_id uuid not null references public.van_ban_den(id) on delete cascade,
  thao_tac text not null check (thao_tac in ('trinh', 'giao', 'luu', 'bo_qua', 'dua_lai')),
  nguoi_gui uuid not null references public.nguoi_dung(id),
  nguoi_nhan uuid references public.nguoi_dung(id),
  vai_tro text check (vai_tro in ('xu_ly_chinh', 'xem_biet')),
  y_kien text,
  nhan_luc timestamptz not null default now(),
  mo_luc timestamptz,
  xong_luc timestamptz,
  check ((thao_tac = 'trinh') = (nguoi_nhan is not null and vai_tro is not null))
);
comment on table public.van_ban_den_xu_ly is 'Bước xử lý văn bản đến: người gửi, người nhận, vai trò, lúc nhận, lúc mở (mở là đã xem), lúc xong, ý kiến';
create index van_ban_den_xu_ly_van_ban_den_id_idx on public.van_ban_den_xu_ly(van_ban_den_id);
create index van_ban_den_xu_ly_nguoi_nhan_idx on public.van_ban_den_xu_ly(nguoi_nhan, vai_tro) where xong_luc is null;
create index van_ban_den_xu_ly_nguoi_gui_idx on public.van_ban_den_xu_ly(nguoi_gui);

-- Khoa phòng lãnh đạo giao: chủ trì, phối hợp; mỗi khoa phòng một việc ở Giao việc.
create table public.van_ban_den_khoa (
  van_ban_den_id uuid not null references public.van_ban_den(id) on delete cascade,
  khoa_phong_id uuid not null references public.khoa_phong(id),
  vai_tro text not null check (vai_tro in ('chu_tri', 'phoi_hop')),
  viec_id uuid references public.viec(id) on delete set null,
  primary key (van_ban_den_id, khoa_phong_id)
);
comment on table public.van_ban_den_khoa is 'Khoa phòng lãnh đạo giao xử lý văn bản đến và việc tạo ra ở Giao việc';
create unique index van_ban_den_khoa_chu_tri_uq on public.van_ban_den_khoa(van_ban_den_id) where vai_tro = 'chu_tri';
create index van_ban_den_khoa_viec_id_idx on public.van_ban_den_khoa(viec_id) where viec_id is not null;
create index van_ban_den_khoa_khoa_phong_id_idx on public.van_ban_den_khoa(khoa_phong_id);

create table public.van_ban_den_lay_log (
  id bigint generated always as identity primary key,
  luc timestamptz not null default now(),
  nguon text not null,
  so_doc int not null default 0,
  so_moi int not null default 0,
  so_tep int not null default 0,
  loi text
);
comment on table public.van_ban_den_lay_log is 'Nhật ký mỗi lần công cụ lấy văn bản chạy (số đọc, số mới, số tệp tải, lỗi)';

do $r$
declare v_t text;
begin
  foreach v_t in array array['van_ban_den', 'van_ban_den_tep', 'van_ban_den_xu_ly', 'van_ban_den_khoa', 'van_ban_den_lay_log'] loop
    execute format('alter table public.%I enable row level security', v_t);
    execute format('revoke all on public.%I from public, anon, authenticated', v_t);
  end loop;
end $r$;

-- Kho tệp riêng, đọc qua liên kết ký (chính sách bên dưới).
insert into storage.buckets(id, name, public) values ('van-ban-den', 'van-ban-den', false) on conflict (id) do nothing;

-- ===== Phần 2: quyền =====
insert into public.dm_quyen(ma, ten, mo_ta, theo_khoa, thu_tu)
select m.ma, m.ten, m.mo_ta, false, (select coalesce(max(thu_tu), 0) from public.dm_quyen where phan_he_ma = 'qlhc') + m.n
  from (values
  (1, 'trinh_van_ban', 'Trình văn bản đến', 'Nhận văn bản lấy từ iOffice, trình lãnh đạo, giữ sổ văn bản đến'),
  (2, 'phe_van_ban', 'Phê văn bản đến', 'Xử lý chính văn bản được trình: ghi ý kiến, giao khoa phòng, lưu'),
  (3, 'xem_van_ban_den', 'Xem văn bản trình', 'Xem để biết văn bản được trình')) m(n, ma, ten, mo_ta);

-- Cấp theo người anh Linh nêu (đổi về sau ở Người dùng và phân quyền).
do $c$
declare r record;
begin
  for r in select n.id, n.ho_ten, x.q from public.nguoi_dung n
             join (values ('Bùi Lê Duy Linh', 'trinh_van_ban'), ('Bùi Minh Quốc', 'phe_van_ban'), ('Trần Bích Nữ', 'xem_van_ban_den')) x(ten, q) on n.ho_ten = x.ten
            where n.hoat_dong loop
    insert into public.nguoi_dung_quyen(nguoi_dung_id, quyen_ma, duoc_cap, ghi_chu) values (r.id, r.q, true, '2.18.0: trình lãnh đạo văn bản đến')
    on conflict do nothing;
    raise notice 'Cấp % cho %', r.q, r.ho_ten;
  end loop;
end $c$;

-- ===== Phần 3: hàm phụ =====
create or replace function public.quyen_van_ban_den()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('trinh', co_quyen('trinh_van_ban'), 'phe', co_quyen('phe_van_ban'), 'xem', co_quyen('xem_van_ban_den'))
$f$;

-- Người đang đăng nhập xem được văn bản: người trình; người được trình tới; lãnh đạo khoa phòng nhận việc từ văn bản.
create or replace function public.duoc_xem_van_ban_den(p_id uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(co_quyen('trinh_van_ban')
    or exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.nguoi_nhan = (select h.id from nd_hien_tai() h))
    or exists (select 1 from van_ban_den_khoa k join viec v on v.id = k.viec_id
                where k.van_ban_den_id = p_id
                  and (v.nguoi_giao = (select h.id from nd_hien_tai() h) or v.khoa_nhan = khoa_nhan_viec_toi()
                       or v.nguoi_nhan = (select h.id from nd_hien_tai() h)
                       or exists (select 1 from viec_phoi_hop p where p.viec_id = v.id and p.nguoi_id = (select h.id from nd_hien_tai() h)))), false)
$f$;

create policy van_ban_den_xem on storage.objects for select to authenticated using (
  bucket_id = 'van-ban-den' and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  and public.duoc_xem_van_ban_den(((storage.foldername(name))[1])::uuid));

-- Một dòng danh sách (dùng chung cho danh sách và chi tiết).
create or replace function public.van_ban_den_dong(v van_ban_den)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('id', v.id, 'nguon', v.nguon, 'so_ky_hieu', v.so_ky_hieu, 'hinh_thuc', v.hinh_thuc, 'trich_yeu', v.trich_yeu,
    'ngay_ban_hanh', v.ngay_ban_hanh, 'don_vi_ban_hanh', v.don_vi_ban_hanh, 'don_vi_soan_thao', v.don_vi_soan_thao, 'nguoi_ky', v.nguoi_ky,
    'do_khan', v.do_khan, 'do_mat', v.do_mat, 'chuyen_den_luc', v.chuyen_den_luc, 'lay_luc', v.lay_luc, 'trang_thai', v.trang_thai,
    'nam', v.nam, 'so_den', v.so_den, 'ngay_den', v.ngay_den, 'han_xu_ly', v.han_xu_ly,
    'so_tep', (select count(*) from van_ban_den_tep t where t.van_ban_den_id = v.id))
$f$;

-- ===== Phần 4: hàm màn hình =====
-- Danh sách theo thẻ: moi (chưa trình, gồm bỏ qua khi p_tu = 'bo_qua'), cho_phe (chờ tôi phê), xem_biet (tôi xem để biết),
-- so (sổ văn bản đến: người trình thấy hết, người khác thấy văn bản trình tới mình). 20 dòng một trang. Kèm số đếm, quyền,
-- người để trình, khoa phòng để giao, lần lấy gần nhất.
create or replace function public.van_ban_den_ds(p_the text, p_tim text default '', p_trang int default 1)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_toi uuid := (select id from nd_hien_tai()); v_q jsonb := quyen_van_ban_den(); v_tim text := lower(btrim(coalesce(p_tim, '')));
  v_trang int := greatest(coalesce(p_trang, 1), 1); v_ids uuid[]; v_tong int;
begin
  if v_toi is null then raise exception 'Chưa đăng nhập'; end if;
  if not ((v_q->>'trinh')::boolean or (v_q->>'phe')::boolean or (v_q->>'xem')::boolean
          or exists (select 1 from van_ban_den_xu_ly x where x.nguoi_nhan = v_toi)) then
    raise exception 'Chức năng dành cho người trình, lãnh đạo'; end if;
  if p_the not in ('moi', 'bo_qua', 'cho_phe', 'xem_biet', 'so') then raise exception 'Thẻ không đúng'; end if;
  if p_the in ('moi', 'bo_qua') and not (v_q->>'trinh')::boolean then raise exception 'Chỉ người trình xem văn bản mới'; end if;
  with ds as (
    select v.* from van_ban_den v
     where case p_the
       when 'moi' then v.trang_thai = 'moi'
       when 'bo_qua' then v.trang_thai = 'bo_qua'
       when 'cho_phe' then exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id and x.nguoi_nhan = v_toi and x.vai_tro = 'xu_ly_chinh' and x.xong_luc is null)
       when 'xem_biet' then exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = v.id and x.nguoi_nhan = v_toi and x.vai_tro = 'xem_biet')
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
      'cho_phe', (select count(*) from van_ban_den_xu_ly x where x.nguoi_nhan = v_toi and x.vai_tro = 'xu_ly_chinh' and x.xong_luc is null),
      'xem_biet', (select count(*) from van_ban_den_xu_ly x where x.nguoi_nhan = v_toi and x.vai_tro = 'xem_biet' and x.mo_luc is null)),
    'lay_gan_nhat', case when (v_q->>'trinh')::boolean then (select jsonb_build_object('luc', l.luc, 'so_moi', l.so_moi, 'loi', l.loi)
                      from van_ban_den_lay_log l order by l.luc desc limit 1) end);
end $f$;

-- Mở chi tiết. Mở là đã xem: ghi lúc mở cho bước trình tới tôi; với xem để biết thì xong luôn.
create or replace function public.van_ban_den_mo(p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_toi uuid := (select id from nd_hien_tai()); v van_ban_den%rowtype; v_q jsonb := quyen_van_ban_den();
begin
  select * into v from van_ban_den where id = p_id;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  if not duoc_xem_van_ban_den(p_id) then raise exception 'Văn bản không trình tới anh/chị'; end if;
  update van_ban_den_xu_ly set mo_luc = now(), xong_luc = case when vai_tro = 'xem_biet' then now() else xong_luc end
   where van_ban_den_id = p_id and nguoi_nhan = v_toi and mo_luc is null;
  return jsonb_build_object(
    'vb', van_ban_den_dong(v), 'quyen', v_q,
    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_ten', t.file_ten, 'file_path', t.file_path, 'kich_thuoc', t.kich_thuoc) order by t.id)
                     from van_ban_den_tep t where t.van_ban_den_id = p_id), '[]'::jsonb),
    'xu_ly', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'thao_tac', x.thao_tac, 'nguoi_gui', g.ho_ten, 'nguoi_nhan', n.ho_ten, 'nguoi_nhan_id', x.nguoi_nhan,
                       'vai_tro', x.vai_tro, 'y_kien', x.y_kien, 'nhan_luc', x.nhan_luc, 'mo_luc', x.mo_luc, 'xong_luc', x.xong_luc) order by x.nhan_luc, x.id)
                     from van_ban_den_xu_ly x join nguoi_dung g on g.id = x.nguoi_gui left join nguoi_dung n on n.id = x.nguoi_nhan where x.van_ban_den_id = p_id), '[]'::jsonb),
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('id', k.khoa_phong_id, 'ten', kp.ten, 'vai_tro', k.vai_tro, 'viec_id', k.viec_id, 'trang_thai', vc.trang_thai)
                       order by k.vai_tro, kp.ten)
                     from van_ban_den_khoa k join khoa_phong kp on kp.id = k.khoa_phong_id left join viec vc on vc.id = k.viec_id where k.van_ban_den_id = p_id), '[]'::jsonb),
    'phe_duoc', exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.nguoi_nhan = v_toi and x.vai_tro = 'xu_ly_chinh' and x.xong_luc is null),
    'trinh_duoc', (v_q->>'trinh')::boolean and v.trang_thai in ('moi', 'bo_qua'),
    -- form trình: người có quyền phê (xử lý chính), xem để biết; form phê: khoa phòng
    'nguoi_phe', case when (v_q->>'trinh')::boolean then coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'chuc_vu', n.chuc_vu) order by n.ho_ten)
                   from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'phe_van_ban')), '[]'::jsonb) end,
    'nguoi_xem', case when (v_q->>'trinh')::boolean then coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'ho_ten', n.ho_ten, 'chuc_vu', n.chuc_vu) order by n.ho_ten)
                   from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xem_van_ban_den')), '[]'::jsonb) end,
    'khoa_ds', case when exists (select 1 from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.nguoi_nhan = v_toi and x.vai_tro = 'xu_ly_chinh' and x.xong_luc is null)
                 then coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'ten', k.ten) order by k.ten) from khoa_phong k), '[]'::jsonb) end);
end $f$;

-- Trình: cấp số đến (sổ theo năm), gửi lãnh đạo xử lý chính và người xem để biết, báo trong app.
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
  if v.trang_thai not in ('moi', 'bo_qua') then raise exception 'Văn bản đã trình'; end if;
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
  insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, nguoi_nhan, vai_tro, y_kien)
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

-- Bỏ qua (không trình) hoặc đưa lại vào Mới.
create or replace function public.van_ban_den_bo_qua(p_id uuid, p_bo boolean)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_toi uuid := (select id from nd_hien_tai()); v van_ban_den%rowtype;
begin
  if not co_quyen('trinh_van_ban') then raise exception 'Chỉ người được giao trình văn bản'; end if;
  select * into v from van_ban_den where id = p_id for update;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  if v.trang_thai <> (case when p_bo then 'moi' else 'bo_qua' end) then raise exception 'Văn bản đã đổi trạng thái, mở lại để xem'; end if;
  update van_ban_den set trang_thai = case when p_bo then 'bo_qua' else 'moi' end, sua_luc = now() where id = p_id;
  insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, xong_luc) values (p_id, case when p_bo then 'bo_qua' else 'dua_lai' end, v_toi, now());
end $f$;

-- Lãnh đạo xử lý chính: ghi ý kiến; có khoa phòng thì tạo việc (mỗi khoa phòng một việc, người giao là lãnh đạo), không có thì lưu.
create or replace function public.van_ban_den_phe(p_id uuid, p_y_kien text, p_chu_tri uuid, p_phoi_hop uuid[], p_han date)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_toi nguoi_dung%rowtype; v van_ban_den%rowtype; v_x van_ban_den_xu_ly%rowtype; v_ph uuid[]; v_khoa uuid[]; v_r jsonb;
  v_mo_ta text; v_tieu_de text; v_han timestamptz; v_nguoi_trinh uuid[]; v_y text := nullif(btrim(coalesce(p_y_kien, '')), '');
begin
  select * into v_toi from nd_hien_tai();
  if v_toi.id is null then raise exception 'Chưa đăng nhập'; end if;
  select * into v from van_ban_den where id = p_id for update;
  if not found then raise exception 'Không tìm thấy văn bản'; end if;
  select * into v_x from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.nguoi_nhan = v_toi.id and x.vai_tro = 'xu_ly_chinh' and x.xong_luc is null
   order by x.id desc limit 1;
  if v_x.id is null or v.trang_thai <> 'cho_phe' then raise exception 'Văn bản không chờ anh/chị phê'; end if;
  v_ph := array(select distinct x from unnest(coalesce(p_phoi_hop, '{}')) x where x is not null and x is distinct from p_chu_tri);
  if p_chu_tri is null and cardinality(v_ph) > 0 then raise exception 'Chọn khoa phòng chủ trì'; end if;
  if p_chu_tri is not null and p_han is not null and p_han < (now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Hạn xử lý đã qua'; end if;
  v_nguoi_trinh := array(select distinct x.nguoi_gui from van_ban_den_xu_ly x where x.van_ban_den_id = p_id and x.thao_tac = 'trinh');
  if p_chu_tri is null then
    -- Đã xem, lưu
    update van_ban_den_xu_ly set xong_luc = now(), mo_luc = coalesce(mo_luc, now()) where id = v_x.id;
    insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, y_kien, mo_luc, xong_luc) values (p_id, 'luu', v_toi.id, v_y, now(), now());
    update van_ban_den set trang_thai = 'da_luu', sua_luc = now() where id = p_id;
    perform gui_tb_noi_bo(v_nguoi_trinh, 'Văn bản số đến ' || v.so_den || '/' || v.nam || ': đã xem, lưu',
      v_toi.ho_ten || ' đã xem, lưu văn bản ' || coalesce(v.so_ky_hieu || ': ', '') || v.trich_yeu || coalesce(E'\nÝ kiến: ' || v_y, ''), false);
    return jsonb_build_object('luu', true);
  end if;
  v_khoa := array[p_chu_tri] || v_ph;
  if (select count(*) from khoa_phong k where k.id = any(v_khoa)) <> cardinality(v_khoa) then raise exception 'Có khoa phòng không còn trong danh mục'; end if;
  v_tieu_de := left(coalesce(v.hinh_thuc || ' ', '') || coalesce(v.so_ky_hieu || ': ', '') || v.trich_yeu, 300);
  v_mo_ta := concat_ws(E'\n',
    'Văn bản số đến ' || v.so_den || '/' || v.nam || coalesce(', ' || v.so_ky_hieu, '') || coalesce(' ngày ' || to_char(v.ngay_ban_hanh, 'DD/MM/YYYY'), '')
      || coalesce(' của ' || coalesce(v.don_vi_soan_thao, v.don_vi_ban_hanh), '') || '.',
    'Ý kiến: ' || v_y,
    'Chủ trì: ' || (select ten from khoa_phong where id = p_chu_tri) || '.',
    case when cardinality(v_ph) > 0 then 'Phối hợp: ' || (select string_agg(ten, ', ' order by ten) from khoa_phong where id = any(v_ph)) || '.' end);
  v_han := case when p_han is not null then (p_han + time '16:30') at time zone 'Asia/Ho_Chi_Minh' end;
  -- Gọi giao việc như lãnh đạo tự giao (hàm kiểm quyền điều hành toàn viện, tạo mỗi khoa phòng một việc, báo khoa phòng).
  v_r := giao_viec(gen_random_uuid(), v_tieu_de, v_mo_ta, null, v_han, 1::smallint, null, null, null, null, null, '{}'::uuid[], v_khoa);
  insert into van_ban_den_khoa(van_ban_den_id, khoa_phong_id, vai_tro, viec_id)
  select p_id, vc.khoa_nhan, case when vc.khoa_nhan = p_chu_tri then 'chu_tri' else 'phoi_hop' end, vc.id
    from viec vc where vc.id in (select (jsonb_array_elements_text(v_r->'ids'))::uuid);
  update van_ban_den_xu_ly set xong_luc = now(), mo_luc = coalesce(mo_luc, now()) where id = v_x.id;
  insert into van_ban_den_xu_ly(van_ban_den_id, thao_tac, nguoi_gui, y_kien, mo_luc, xong_luc) values (p_id, 'giao', v_toi.id, v_y, now(), now());
  update van_ban_den set trang_thai = 'da_giao', han_xu_ly = coalesce(p_han, han_xu_ly), sua_luc = now() where id = p_id;
  perform gui_tb_noi_bo(v_nguoi_trinh, 'Văn bản số đến ' || v.so_den || '/' || v.nam || ': đã giao',
    v_toi.ho_ten || ' đã giao văn bản ' || coalesce(v.so_ky_hieu || ': ', '') || v.trich_yeu || E'\n' || v_mo_ta, false);
  return v_r || jsonb_build_object('luu', false);
end $f$;

-- ===== Phần 5: hàm cho công cụ lấy văn bản (chỉ máy chủ gọi) =====
-- Nhận danh sách văn bản đọc được: thêm văn bản mới (trùng mã nguồn thì bỏ qua), thêm tệp còn thiếu.
-- Trả các tệp chưa tải để công cụ tải về. Có văn bản mới thì báo người trình.
create or replace function public.van_ban_den_nhan(p_nguon text, p_ds jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb; t jsonb; v_id uuid; v_moi int := 0; v_n int := 0; v_nguoi uuid[];
begin
  if p_nguon not in ('vrg_noi_bo', 'vrg_den') then raise exception 'Nguồn không đúng'; end if;
  for r in select * from jsonb_array_elements(coalesce(p_ds, '[]'::jsonb)) loop
    v_n := v_n + 1;
    if coalesce(btrim(r->>'ma_nguon'), '') = '' or coalesce(btrim(r->>'trich_yeu'), '') = '' then continue; end if;
    insert into van_ban_den(nguon, ma_nguon, ma_nguon_ct, so_ky_hieu, hinh_thuc, trich_yeu, ngay_ban_hanh, don_vi_ban_hanh, don_vi_soan_thao,
                            nguoi_ky, do_khan, chuyen_den_luc)
    values (p_nguon, r->>'ma_nguon', r->>'ma_nguon_ct', nullif(btrim(r->>'so_ky_hieu'), ''), nullif(btrim(r->>'hinh_thuc'), ''), btrim(r->>'trich_yeu'),
            nullif(r->>'ngay_ban_hanh', '')::date, nullif(btrim(r->>'don_vi_ban_hanh'), ''), nullif(btrim(r->>'don_vi_soan_thao'), ''),
            nullif(btrim(r->>'nguoi_ky'), ''), case when r->>'do_khan' in ('khan', 'hoa_toc') then r->>'do_khan' else 'thuong' end,
            nullif(r->>'chuyen_den_luc', '')::timestamptz)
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
  return jsonb_build_object('doc', v_n, 'moi', v_moi,
    'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'van_ban_den_id', t.van_ban_den_id, 'ma_nguon', t.ma_nguon, 'file_ten', t.file_ten,
                       'ma_nguon_vb', v.ma_nguon, 'ma_nguon_ct', v.ma_nguon_ct))
                     from van_ban_den_tep t join van_ban_den v on v.id = t.van_ban_den_id
                    where v.nguon = p_nguon and t.file_path is null and t.ma_nguon is not null and coalesce(t.loi, '') not like 'bo:%'), '[]'::jsonb));
end $f$;

-- Ghi kết quả tải một tệp. Lỗi thì ghi lại; lỗi lần thứ 3 thì thôi tải (loi bắt đầu 'bo:').
create or replace function public.van_ban_den_tep_xong(p_tep bigint, p_path text, p_kich_thuoc bigint, p_loi text)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_path is not null then
    update van_ban_den_tep set file_path = p_path, kich_thuoc = p_kich_thuoc, tai_luc = now(), loi = null where id = p_tep;
  else
    update van_ban_den_tep set loi = case when loi like 'lan2:%' then 'bo:' || left(p_loi, 200) when loi like 'lan1:%' then 'lan2:' || left(p_loi, 200)
                                          else 'lan1:' || left(p_loi, 200) end where id = p_tep;
  end if;
end $f$;

create or replace function public.van_ban_den_ghi_log(p_nguon text, p_doc int, p_moi int, p_tep int, p_loi text)
returns void language sql security definer set search_path to 'public' as $f$
  insert into van_ban_den_lay_log(nguon, so_doc, so_moi, so_tep, loi) values (p_nguon, coalesce(p_doc, 0), coalesce(p_moi, 0), coalesce(p_tep, 0), left(p_loi, 1000));
  delete from van_ban_den_lay_log where luc < now() - interval '60 days';
$f$;

-- ===== Phần 6: chi tiết việc kèm văn bản đến =====
-- Văn bản đến của một việc (cho màn chi tiết việc). Ai xem được việc thì xem được văn bản (duoc_xem_van_ban_den).
create or replace function public.van_ban_den_cua_viec(p_viec uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('id', v.id, 'so_ky_hieu', v.so_ky_hieu, 'hinh_thuc', v.hinh_thuc, 'trich_yeu', v.trich_yeu,
      'ngay_ban_hanh', v.ngay_ban_hanh, 'nam', v.nam, 'so_den', v.so_den, 'vai_tro', k.vai_tro,
      'tep', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'file_ten', t.file_ten, 'file_path', t.file_path) order by t.id)
                       from van_ban_den_tep t where t.van_ban_den_id = v.id and t.file_path is not null), '[]'::jsonb))
    from van_ban_den_khoa k join van_ban_den v on v.id = k.van_ban_den_id
   where k.viec_id = p_viec and duoc_xem_van_ban_den(v.id)
   limit 1
$f$;

-- viec_mo bản 2.9.0, thêm khóa vbd (văn bản đến của việc, trống nếu không có).
create or replace function public.viec_mo(p_id uuid)
 returns jsonb language sql stable set search_path to 'public'
as $function$
  select jsonb_build_object(
    'viec', (select to_jsonb(v) || jsonb_build_object(
               'khoa_nhan_ten', (select k.ten from khoa_phong k where k.id = v.khoa_nhan),
               'la_nhan', coalesce(v.nguoi_nhan = (select h.id from nd_hien_tai() h)
                                   or (v.nguoi_nhan is null and v.khoa_nhan = khoa_nhan_viec_toi()), false))
             from viec v where v.id = p_id),
    'cn', coalesce((select jsonb_agg(to_jsonb(c) order by c.gio_bam desc) from cap_nhat_hien_trang c where c.viec_id = p_id), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(p.nguoi_id) from viec_phoi_hop p where p.viec_id = p_id), '[]'::jsonb),
    'gh', coalesce((select jsonb_agg(to_jsonb(g) order by g.tao_luc desc) from viec_gia_han g where g.viec_id = p_id), '[]'::jsonb),
    'nhap', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 've_viec', n.ve_viec, 'mau_ma', n.mau_ma, 'ten_file', n.ten_file,
               'nguoi_id', n.nguoi_id, 'sua_luc', coalesce(n.sua_luc, n.tao_luc)) order by n.tao_luc desc)
             from van_ban_nhap n where n.viec_id = p_id), '[]'::jsonb),
    'vbd', case when exists (select 1 from viec v where v.id = p_id) then van_ban_den_cua_viec(p_id) end)
$function$;

-- ===== Phần 7: quyền gọi hàm =====
-- Hàm màn hình: người đã đăng nhập (mỗi hàm tự kiểm quyền). Hàm công cụ lấy văn bản: chỉ máy chủ.
revoke all on function public.quyen_van_ban_den(), public.duoc_xem_van_ban_den(uuid), public.van_ban_den_dong(van_ban_den),
  public.van_ban_den_ds(text, text, int), public.van_ban_den_mo(uuid), public.van_ban_den_trinh(uuid, uuid, uuid[], date, text),
  public.van_ban_den_bo_qua(uuid, boolean), public.van_ban_den_phe(uuid, text, uuid, uuid[], date), public.van_ban_den_cua_viec(uuid),
  public.van_ban_den_nhan(text, jsonb), public.van_ban_den_tep_xong(bigint, text, bigint, text), public.van_ban_den_ghi_log(text, int, int, int, text)
  from public, anon, authenticated;
grant execute on function public.quyen_van_ban_den(), public.duoc_xem_van_ban_den(uuid), public.van_ban_den_ds(text, text, int),
  public.van_ban_den_mo(uuid), public.van_ban_den_trinh(uuid, uuid, uuid[], date, text), public.van_ban_den_bo_qua(uuid, boolean),
  public.van_ban_den_phe(uuid, text, uuid, uuid[], date), public.van_ban_den_cua_viec(uuid) to authenticated, service_role;
grant execute on function public.van_ban_den_dong(van_ban_den), public.van_ban_den_nhan(text, jsonb),
  public.van_ban_den_tep_xong(bigint, text, bigint, text), public.van_ban_den_ghi_log(text, int, int, int, text) to service_role;
grant execute on function public.viec_mo(uuid) to authenticated;

-- ===== Phần 8: chạy thử trên người thật (tự lùi, không để lại dữ liệu) =====
do $t$
declare v_linh record; v_quoc record; v_nu record; v_k1 uuid; v_k2 uuid; v_r jsonb; v_id uuid; v_so int; v_n int;
begin
  select n.id, n.auth_id a into v_linh from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'trinh_van_ban') limit 1;
  select n.id, n.auth_id a into v_quoc from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'phe_van_ban') and co_quyen_cua(n.id, 'toan_vien') limit 1;
  select n.id, n.auth_id a into v_nu from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xem_van_ban_den') and n.id is distinct from v_quoc.id limit 1;
  if v_linh.id is null or v_quoc.id is null or v_nu.id is null then raise notice 'Phần 8 bỏ qua: chưa đủ người trình, phê, xem có tài khoản'; return; end if;
  select id into v_k1 from khoa_phong order by ten limit 1;
  select id into v_k2 from khoa_phong where id <> v_k1 order by ten limit 1;
  begin
    -- công cụ lấy văn bản: 2 văn bản, 1 trùng mã → chỉ thêm 1; tệp chờ tải
    v_r := van_ban_den_nhan('vrg_noi_bo', jsonb_build_array(
      jsonb_build_object('ma_nguon', 'thu-1', 'ma_nguon_ct', 'ct-1', 'so_ky_hieu', '1/TB-THU', 'hinh_thuc', 'Thông báo', 'trich_yeu', 'Văn bản thử 1',
                         'ngay_ban_hanh', '2026-12-20', 'don_vi_soan_thao', 'P.THU', 'do_khan', 'khan', 'tep', jsonb_build_array(jsonb_build_object('ma_nguon', 't1', 'file_ten', 'a.pdf'))),
      jsonb_build_object('ma_nguon', 'thu-1', 'trich_yeu', 'Trùng mã')));
    if (v_r->>'moi')::int <> 1 or jsonb_array_length(v_r->'tep') < 1 then raise exception 'sai: nhận văn bản %', v_r; end if;
    select id into v_id from van_ban_den where nguon = 'vrg_noi_bo' and ma_nguon = 'thu-1';
    perform van_ban_den_tep_xong((select id from van_ban_den_tep where van_ban_den_id = v_id), v_id || '/1_a.pdf', 100, null);
    -- người không có quyền trình thì không trình được
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nu.a, 'role', 'authenticated')::text, true);
    begin perform van_ban_den_trinh(v_id, v_quoc.id, array[v_nu.id], null, null); raise exception 'LỌT: người xem trình được';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    begin perform van_ban_den_mo(v_id); raise exception 'LỌT: chưa trình đã xem được';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    -- trình: cấp số đến
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_linh.a, 'role', 'authenticated')::text, true);
    if ((van_ban_den_ds('moi'))->>'tong')::int < 1 then raise exception 'sai: thẻ Mới không có văn bản thử'; end if;
    v_r := van_ban_den_trinh(v_id, v_quoc.id, array[v_nu.id, v_quoc.id], null, 'Kính trình');
    v_so := (v_r->>'so_den')::int;
    if v_so is null or (select so_den from van_ban_den where id = v_id) <> v_so then raise exception 'sai: số đến %', v_r; end if;
    if (select count(*) from van_ban_den_xu_ly where van_ban_den_id = v_id and thao_tac = 'trinh') <> 2 then raise exception 'sai: số bước trình'; end if;
    begin perform van_ban_den_trinh(v_id, v_quoc.id, null, null, null); raise exception 'LỌT: trình 2 lần';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    -- người xem để biết: mở là đã xem
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nu.a, 'role', 'authenticated')::text, true);
    v_r := van_ban_den_mo(v_id);
    if (select xong_luc from van_ban_den_xu_ly where van_ban_den_id = v_id and nguoi_nhan = v_nu.id) is null then raise exception 'sai: mở để biết chưa ghi xong'; end if;
    if (v_r->>'phe_duoc')::boolean then raise exception 'LỌT: người xem để biết phê được'; end if;
    begin perform van_ban_den_phe(v_id, 'x', null, null, null); raise exception 'LỌT: người xem để biết phê được';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    -- lãnh đạo phê, giao 2 khoa phòng: 2 việc, người giao là lãnh đạo
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_quoc.a, 'role', 'authenticated')::text, true);
    if ((van_ban_den_ds('cho_phe'))->'dem'->>'cho_phe')::int < 1 then raise exception 'sai: chờ phê không đếm'; end if;
    v_r := van_ban_den_mo(v_id);
    if not (v_r->>'phe_duoc')::boolean then raise exception 'sai: lãnh đạo không phê được'; end if;
    begin perform van_ban_den_phe(v_id, 'x', null, array[v_k2], null); raise exception 'LỌT: phối hợp không có chủ trì';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    v_r := van_ban_den_phe(v_id, 'Giao thực hiện', v_k1, array[v_k2], ((now() at time zone 'Asia/Ho_Chi_Minh')::date + 5));
    select count(*) into v_n from van_ban_den_khoa k join viec vc on vc.id = k.viec_id where k.van_ban_den_id = v_id and vc.nguoi_giao = v_quoc.id;
    if v_n <> 2 then raise exception 'sai: % việc tạo ra (phải 2, người giao là lãnh đạo)', v_n; end if;
    if (select trang_thai from van_ban_den where id = v_id) <> 'da_giao' then raise exception 'sai: trạng thái sau giao'; end if;
    if ((viec_mo((select viec_id from van_ban_den_khoa where van_ban_den_id = v_id and vai_tro = 'chu_tri')))->'vbd'->>'so_den')::int <> v_so then
      raise exception 'sai: chi tiết việc không kèm văn bản'; end if;
    begin perform van_ban_den_phe(v_id, 'x', null, null, null); raise exception 'LỌT: phê 2 lần';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    raise exception using errcode = 'KT180', message = 'xong';
  exception when sqlstate 'KT180' then raise notice 'Phần 8: chạy thử đạt, đã hoàn tác';
  end;
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại bản trước):
-- begin;
-- do $h$ begin execute (select dinh_nghia from public.sao_luu_ham_2180 where ham = 'public.viec_mo(uuid)'); end $h$;
-- drop policy van_ban_den_xem on storage.objects;
-- drop function public.van_ban_den_ds(text, text, int), public.van_ban_den_mo(uuid), public.van_ban_den_trinh(uuid, uuid, uuid[], date, text),
--   public.van_ban_den_bo_qua(uuid, boolean), public.van_ban_den_phe(uuid, text, uuid, uuid[], date), public.van_ban_den_cua_viec(uuid),
--   public.van_ban_den_nhan(text, jsonb), public.van_ban_den_tep_xong(bigint, text, bigint, text), public.van_ban_den_ghi_log(text, int, int, int, text),
--   public.van_ban_den_dong(van_ban_den), public.duoc_xem_van_ban_den(uuid), public.quyen_van_ban_den();
-- drop table public.van_ban_den_lay_log, public.van_ban_den_khoa, public.van_ban_den_xu_ly, public.van_ban_den_tep, public.van_ban_den;
-- delete from public.nguoi_dung_quyen where quyen_ma in ('trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den');
-- delete from public.chuc_danh_quyen where quyen_ma in ('trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den');
-- delete from public.dm_quyen where ma in ('trinh_van_ban', 'phe_van_ban', 'xem_van_ban_den');
-- drop table public.sao_luu_ham_2180;
-- notify pgrst, 'reload schema';
-- commit;
-- (Kho tệp van-ban-den giữ lại; muốn xóa thì xóa tệp trong kho rồi xóa kho. Việc đã giao từ văn bản vẫn còn ở Giao việc. App: main về bản trước)

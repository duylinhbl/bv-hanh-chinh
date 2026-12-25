-- 2.21.0: Chấm công — chặn ký hiệu không đúng khoa/phòng, không đúng lịch trực; giữ bảng công luôn khớp lịch trực.
-- Anh Linh 25/12/2026: "khoa kb ko có chấm công TC và Tp … khi ng dùng chấm cho 1 cá nhân nào đó ko đúng thì phải có cảnh báo";
--   "Danh mục chỉ phòng tckt thôi"; "Ok, chặn hẳn". 26/12: kiểm theo người, lấy lịch trực ngày đó làm chuẩn; "Đồng ý cả 6"
--   (6 trường hợp đổi trực); "Nhớ là phải chặt chẽ nhé".
-- Luật (ô nhập tay; ô tự nhảy từ lịch trực không qua kiểm):
--   1. Ký hiệu đúng ca của người đó trên lịch trực ngày đó: luôn được (kể cả đổi trực khác khoa, khác vị trí).
--   2. Còn lại phải là ký hiệu chung (X, 1/2, H, P, Ô, TS, PT, R, KL, L) hoặc có trong danh mục riêng của khoa/phòng (TCKT sửa).
--   3. T, I, TC, TP: phải có đúng ca đó trên lịch trực ngày đó. B, B1/2, BX: phải có ca có bù trong tháng hoặc ngày cuối tháng trước,
--      và không thuộc nhóm trực không bù (Ban Giám đốc).
--   4. Ô nhập tay không còn khớp (vd sau đổi trực) hiện đỏ; trưởng khoa/phòng không xác nhận được cho tới khi sửa.
--   5. Bảng công đã xác nhận: không đổi lịch trực các ngày của tháng đó (đổi trực, đơn nghỉ có ca, xếp lịch, xóa kỳ), báo mở lại trước.
--   6. Phòng KHTH (người xếp lịch) sửa được ca ngày đã qua từ đầu tháng trước (đổi trực ngoài app), khi bảng công chưa xác nhận.
-- Kèm sửa lỗi: Danh mục › Lưu số công gửi thiếu cột trừ chuyên cần (2.17.0 bỏ cột trên màn hình) làm hàm báo lỗi.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.21.0_kiem_ky_hieu.sql (sau 2.20.0). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu với bản đang chạy (md5 đọc trên máy chủ 26/12/2026) =====
do $k$
declare r record; v_md5 text; v_la text[];
begin
  if to_regclass('public.dm_khoa_ky_hieu') is not null then raise exception 'Đã có bảng dm_khoa_ky_hieu: tệp này đã chạy rồi'; end if;
  for r in select * from (values
      ('public.bang_cong_mo(uuid,date)', '53f1b3910a233d74f461f333ca76a4a0'),
      ('public.bang_cong_ghi(uuid,jsonb)', '100fb4dad2cdbbee7933ff85cca25f69'),
      ('public.bang_cong_xac_nhan(uuid)', 'adc723571a54ed7dc995807e46f9411e'),
      ('public.dm_cham_cong_luu(text,jsonb)', '6fed954e8881fbeb7cf362781697cd4e'),
      ('public.luu_lich_truc(date,date,jsonb)', '5fea94e2a74e299a56cc10f6a4c72eb2'),
      ('public.khth_duyet_doi(uuid,boolean,text)', 'cb2734fe91e6462cbfac91e5422f294a'),
      ('public.khth_xac_nhan_don_nghi(uuid,boolean,text)', '7866c6d8a469c74394ddb3ddf3c1f617'),
      ('public.xoa_ky_truc(uuid)', 'd325e54641526cdf55c5052b7706aa0d'),
      ('public.tinh_bang_cong(uuid)', 'c1519e8b26a11d6093b4e210cbf89e85')) x(ham, md5) loop
    if to_regprocedure(r.ham) is null then raise exception 'Thiếu hàm %. Dừng lại', r.ham; end if;
    v_md5 := md5(pg_get_functiondef(to_regprocedure(r.ham)));
    if v_md5 <> r.md5 then raise exception 'Hàm % trên máy chủ đã khác bản 26/12 (md5 %). Dừng, so lại trước khi sửa', r.ham, v_md5; end if;
  end loop;
  -- Mọi hàm ghi lịch trực phải là các hàm đã biết (mỗi hàm đều được kiểm khóa bảng công ở Phần 2).
  select array_agg(p.proname::text order by p.proname) into v_la from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind = 'f'
     and pg_get_functiondef(p.oid) ~* '(update|insert\s+into|delete\s+from)\s+(public\.)?lich_truc\M'
     and p.proname not in ('khth_duyet_doi', 'khth_xac_nhan_don_nghi', 'luu_lich_truc', 'xoa_ky_truc', 'kiem_thu');
  if v_la is not null then raise exception 'Có hàm ghi lịch trực chưa được kiểm khóa bảng công: %. Dừng lại', v_la; end if;
  if to_regprocedure('public.khong_bu(uuid)') is null then raise exception 'Thiếu hàm khong_bu (2.18.1). Dừng lại'; end if;
  if (select count(*) from dm_ky_hieu_cong where ma in ('X','1/2','H','P','Ô','TS','PT','R','KL','L','T','I','TC','TP','B','B1/2','BX')) <> 17 then
    raise exception 'Danh mục ký hiệu khác 17 ký hiệu đã biết. Dừng lại'; end if;
end $k$;

create table public.sao_luu_ham_2210 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2210 enable row level security;
revoke all on public.sao_luu_ham_2210 from public, anon, authenticated;
insert into public.sao_luu_ham_2210(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('bang_cong_mo', 'bang_cong_ghi', 'bang_cong_xac_nhan', 'dm_cham_cong_luu', 'luu_lich_truc',
                                             'khth_duyet_doi', 'khth_xac_nhan_don_nghi', 'xoa_ky_truc');

-- Thay đúng một chỗ trong định nghĩa đang chạy (Phần 0 đã chốt md5 nên chỗ cần thay chắc chắn có).
create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare d text := pg_get_functiondef(p_ham); n int;
begin
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception 'Hàm %: chỗ cần thay xuất hiện % lần (cần 1): %', p_ham, n, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $t$;

-- ===== Phần 1: danh mục =====
alter table public.dm_ky_hieu_cong
  add column dung_chung boolean not null default false,
  add column kiem_lich text check (kiem_lich in ('ca', 'bu'));
comment on column public.dm_ky_hieu_cong.dung_chung is 'Mọi khoa/phòng dùng được (2.21.0)';
comment on column public.dm_ky_hieu_cong.kiem_lich is 'Nhập tay phải khớp lịch trực: ca = có đúng ca đó trên lịch ngày đó; bu = có ca có bù trong tháng hoặc ngày cuối tháng trước (2.21.0)';
update public.dm_ky_hieu_cong set dung_chung = true where ma in ('X', '1/2', 'H', 'P', 'Ô', 'TS', 'PT', 'R', 'KL', 'L');
update public.dm_ky_hieu_cong set kiem_lich = 'ca' where ma in ('T', 'I', 'TC', 'TP');
update public.dm_ky_hieu_cong set kiem_lich = 'bu' where ma in ('B', 'B1/2', 'BX');

create table public.dm_khoa_ky_hieu (
  khoa_phong_id uuid not null references public.khoa_phong(id) on delete cascade,
  ky_hieu_ma text not null references public.dm_ky_hieu_cong(ma) on update cascade,
  primary key (khoa_phong_id, ky_hieu_ma)
);
comment on table public.dm_khoa_ky_hieu is 'Ký hiệu riêng khoa/phòng được dùng ngoài ký hiệu chung (2.21.0; phòng TCKT sửa ở Chấm công › Danh mục)';
create index dm_khoa_ky_hieu_ky_hieu_ma_idx on public.dm_khoa_ky_hieu(ky_hieu_ma);
alter table public.dm_khoa_ky_hieu enable row level security;
revoke all on public.dm_khoa_ky_hieu from public, anon, authenticated;

-- Bảng anh Linh soát 25/12 (từ bảng công T10, T11 các khoa và lịch trực T11–T12).
do $k$
declare r record; v_k uuid;
begin
  for r in select * from (values
      ('KHOA NỘI', array['T','I','B','B1/2','BX']), ('KHOA NHI', array['T','I','B','B1/2','BX']),
      ('KHOA KHÁM BỆNH', array['T','I','B','B1/2','BX']), ('KHOA NGOẠI', array['T','B','B1/2','BX']),
      ('KHOA SẢN', array['T','B','B1/2','BX']), ('KHOA HSCC', array['T','B','B1/2','BX']),
      ('KHOA CĐHA', array['T','B','B1/2','BX']), ('PHÒNG TCHC', array['TC','TP','B','B1/2']), ('PHÒNG KHTH', array['I'])) x(ten, kh) loop
    select id into v_k from khoa_phong where ten = r.ten;
    if not found then raise exception 'Không thấy khoa/phòng %. Dừng lại', r.ten; end if;
    insert into dm_khoa_ky_hieu(khoa_phong_id, ky_hieu_ma) select v_k, unnest(r.kh);
  end loop;
end $k$;

-- ===== Phần 2: hàm kiểm =====
-- Lý do không được chấm ký hiệu p_kh cho người p_nguoi ngày p_ngay ở bảng khoa p_khoa; null = được.
create function public.ky_hieu_loi(p_nguoi uuid, p_khoa uuid, p_ngay date, p_kh text)
returns text language plpgsql stable security definer set search_path to 'public' as $f$
declare k dm_ky_hieu_cong%rowtype; v_ca text[]; v_so_ca int; v_ten text; v_khoa text; v_dau date := date_trunc('month', p_ngay)::date;
begin
  if p_kh is null then return null; end if;
  select * into k from dm_ky_hieu_cong where ma = p_kh;
  if not found or not k.hoat_dong then return format('Ký hiệu %s không có trong danh mục', p_kh); end if;
  select coalesce(array_agg(q.ky_hieu_ma order by q.ky_hieu_ma) filter (where q.ky_hieu_ma is not null), '{}'), count(*) into v_ca, v_so_ca
    from lich_truc l join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
   where l.nguoi_id = p_nguoi and l.ngay = p_ngay;
  if p_kh = any(v_ca) then return null; end if;
  select ho_ten into v_ten from nguoi_dung where id = p_nguoi;
  if not k.dung_chung and not exists (select 1 from dm_khoa_ky_hieu where khoa_phong_id = p_khoa and ky_hieu_ma = p_kh) then
    select ten into v_khoa from khoa_phong where id = p_khoa;
    return format('%s không dùng ký hiệu %s', v_khoa, p_kh);
  end if;
  if k.kiem_lich = 'ca' then
    if v_so_ca = 0 then return format('%s không có ca trực ngày %s, không chấm được %s', v_ten, to_char(p_ngay, 'DD/MM'), p_kh); end if;
    if cardinality(v_ca) = 0 then return format('%s ngày %s trực ngoại viện, không chấm được %s', v_ten, to_char(p_ngay, 'DD/MM'), p_kh); end if;
    return format('%s ngày %s trực ca %s, không chấm được %s', v_ten, to_char(p_ngay, 'DD/MM'), array_to_string(v_ca, ', '), p_kh);
  end if;
  if k.kiem_lich = 'bu' then
    if khong_bu(p_nguoi) then return format('%s trực không bù, không chấm được %s', v_ten, p_kh); end if;
    if not exists (select 1 from lich_truc l join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
                    where l.nguoi_id = p_nguoi and q.co_bu and l.ngay between v_dau - 1 and (v_dau + interval '1 month - 1 day')::date) then
      return format('%s không có ca trực trong tháng %s, không chấm được %s', v_ten, to_char(p_ngay, 'MM/YYYY'), p_kh);
    end if;
  end if;
  return null;
end $f$;

-- Ô nhập tay của bảng không còn khớp lịch trực hoặc danh mục.
create function public.bang_cong_lech(p_bang uuid)
returns table (nguoi_id uuid, ngay date, loi text) language sql stable security definer set search_path to 'public' as $f$
  select o.nguoi_id, o.ngay, x.loi
    from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id
   cross join lateral (select ky_hieu_loi(o.nguoi_id, b.khoa_phong_id, o.ngay, o.ky_hieu_ma) loi) x
   where o.bang_cong_id = p_bang and o.nguon = 'tay' and o.ky_hieu_ma is not null and x.loi is not null
$f$;

-- Dữ liệu kiểm gửi kèm bảng (app dùng để chỉ hiện ký hiệu được chấm và tô đỏ ô lệch; máy chủ vẫn kiểm lại khi ghi).
create function public.bang_cong_kiem(p_bang uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_b bang_cong%rowtype; v_den date;
begin
  select * into v_b from bang_cong where id = p_bang;
  v_den := (v_b.thang + interval '1 month - 1 day')::date;
  return jsonb_build_object(
    'kh_khoa', coalesce((select jsonb_agg(k.ma order by k.thu_tu) from dm_ky_hieu_cong k
                          where k.hoat_dong and (k.dung_chung or exists (select 1 from dm_khoa_ky_hieu x where x.khoa_phong_id = v_b.khoa_phong_id and x.ky_hieu_ma = k.ma))), '[]'::jsonb),
    'kh_rieng', coalesce((select jsonb_agg(x.ky_hieu_ma) from dm_khoa_ky_hieu x where x.khoa_phong_id = v_b.khoa_phong_id), '[]'::jsonb),
    'ca', coalesce((select jsonb_agg(jsonb_build_object('n', c.nguoi_id, 'd', c.ngay, 'k', c.kh)) from (
              select l.nguoi_id, l.ngay, coalesce(array_agg(q.ky_hieu_ma order by q.ky_hieu_ma) filter (where q.ky_hieu_ma is not null), '{}') kh
                from lich_truc l join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
               where l.ngay between v_b.thang - 1 and v_den
                 and (khoa_cham_cong(l.nguoi_id) = v_b.khoa_phong_id or exists (select 1 from bang_cong_o o where o.bang_cong_id = p_bang and o.nguoi_id = l.nguoi_id))
               group by l.nguoi_id, l.ngay) c), '[]'::jsonb),
    'bu', coalesce((select jsonb_agg(distinct l.nguoi_id)
               from lich_truc l join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
              where q.co_bu and l.ngay between v_b.thang - 1 and v_den and not khong_bu(l.nguoi_id)
                and (khoa_cham_cong(l.nguoi_id) = v_b.khoa_phong_id or exists (select 1 from bang_cong_o o where o.bang_cong_id = p_bang and o.nguoi_id = l.nguoi_id))), '[]'::jsonb),
    'khong_bu', coalesce((select jsonb_agg(n.id) from nguoi_dung n
                           where ((n.hoat_dong and khoa_cham_cong(n.id) = v_b.khoa_phong_id) or exists (select 1 from bang_cong_o o where o.bang_cong_id = p_bang and o.nguoi_id = n.id))
                             and khong_bu(n.id)), '[]'::jsonb),
    'lech', coalesce((select jsonb_agg(jsonb_build_object('n', x.nguoi_id, 'd', x.ngay, 'loi', x.loi)) from bang_cong_lech(p_bang) x), '[]'::jsonb));
end $f$;

-- Bảng công của người p_nguoi đã xác nhận ở tháng có ngày p_ngay (hoặc ngày bù hôm sau) thì không đổi lịch ngày đó.
create function public.kiem_khoa_cong(p_nguoi uuid, p_ngay date)
returns void language plpgsql stable security definer set search_path to 'public' as $f$
declare v_b record;
begin
  if p_nguoi is null or p_ngay is null then return; end if;
  select b.thang, k.ten into v_b from bang_cong b join khoa_phong k on k.id = b.khoa_phong_id
   where b.khoa_phong_id = khoa_cham_cong(p_nguoi) and b.trang_thai = 'da_xac_nhan'
     and b.thang in (date_trunc('month', p_ngay)::date, date_trunc('month', p_ngay + 1)::date)
   order by b.thang limit 1;
  if found then
    raise exception 'Bảng công tháng % của % đã xác nhận. Trưởng khoa/phòng mở lại trước khi đổi lịch trực.', to_char(v_b.thang, 'MM/YYYY'), v_b.ten;
  end if;
end $f$;

-- Các ô lịch đổi người giữa hai bản (ngay, vi_tri_id, thu_tu, nguoi_id): kiểm khóa cho cả người cũ và người mới.
create function public.kiem_khoa_lich_doi(p_cu jsonb, p_moi jsonb)
returns void language plpgsql stable security definer set search_path to 'public' as $f$
declare r record;
begin
  for r in
    with a as (select * from jsonb_to_recordset(coalesce(p_cu, '[]')) x(ngay date, vi_tri_id int, thu_tu int, nguoi_id uuid) where nguoi_id is not null),
         b as (select * from jsonb_to_recordset(coalesce(p_moi, '[]')) x(ngay date, vi_tri_id int, thu_tu int, nguoi_id uuid) where nguoi_id is not null)
    select distinct nguoi_id, ngay from ((select * from a except select * from b) union all (select * from b except select * from a)) d
  loop
    perform kiem_khoa_cong(r.nguoi_id, r.ngay);
  end loop;
end $f$;

revoke all on function public.ky_hieu_loi(uuid, uuid, date, text), public.bang_cong_lech(uuid), public.bang_cong_kiem(uuid),
  public.kiem_khoa_cong(uuid, date), public.kiem_khoa_lich_doi(jsonb, jsonb) from public, anon, authenticated;

-- ===== Phần 3: gắn kiểm vào các hàm đang chạy =====
-- Mở bảng: gửi kèm dữ liệu kiểm.
select pg_temp._thay('public.bang_cong_mo(uuid,date)'::regprocedure,
  $s$'dm', dm_cham_cong());$s$,
  $s$'dm', dm_cham_cong()) || bang_cong_kiem(v_b.id);$s$);

-- Ghi ô nhập tay: chặn ký hiệu không đúng khoa/lịch.
select pg_temp._thay('public.bang_cong_ghi(uuid,jsonb)'::regprocedure, $s$v_tl boolean;$s$, $s$v_tl boolean; v_loi text;$s$);
select pg_temp._thay('public.bang_cong_ghi(uuid,jsonb)'::regprocedure,
  $s$    if v_g is not null and (v_g <= 0 or v_g > 24) then raise exception 'Số giờ phải từ 0,5 đến 24'; end if;$s$,
  $s$    if v_g is not null and (v_g <= 0 or v_g > 24) then raise exception 'Số giờ phải từ 0,5 đến 24'; end if;
    v_loi := ky_hieu_loi(v_n, v_b.khoa_phong_id, v_d, v_kh);   -- 2.21.0
    if v_loi is not null then raise exception '%', v_loi; end if;$s$);

-- Xác nhận: còn ô lệch thì không xác nhận.
select pg_temp._thay('public.bang_cong_xac_nhan(uuid)'::regprocedure, $s$declare v_b bang_cong%rowtype;$s$, $s$declare v_b bang_cong%rowtype; v_lech int;$s$);
select pg_temp._thay('public.bang_cong_xac_nhan(uuid)'::regprocedure,
  $s$  perform tinh_bang_cong(p_bang);
  update bang_cong set trang_thai = 'da_xac_nhan'$s$,
  $s$  perform tinh_bang_cong(p_bang);
  select count(*) into v_lech from bang_cong_lech(p_bang);   -- 2.21.0
  if v_lech > 0 then raise exception 'Còn % ô không khớp lịch trực hoặc danh mục ký hiệu. Sửa các ô đánh dấu đỏ trước khi xác nhận.', v_lech; end if;
  update bang_cong set trang_thai = 'da_xac_nhan'$s$);

-- Danh mục: TCKT sửa ký hiệu riêng từng khoa/phòng; Lưu số công không xóa trừ chuyên cần khi màn hình không gửi cột đó.
select pg_temp._thay('public.dm_cham_cong_luu(text,jsonb)'::regprocedure,
  $s$      update dm_ky_hieu_cong set cong_thuong = (r->>'cong_thuong')::numeric, cong_t7 = (r->>'cong_t7')::numeric, cong_cn = (r->>'cong_cn')::numeric,
             cong_le = (r->>'cong_le')::numeric, cong_lan_banh = (r->>'cong_lan_banh')::numeric, tru_chuyen_can = (r->>'tru_chuyen_can')::numeric
       where ma = r->>'ma';$s$,
  $s$      update dm_ky_hieu_cong set cong_thuong = coalesce((r->>'cong_thuong')::numeric, cong_thuong), cong_t7 = coalesce((r->>'cong_t7')::numeric, cong_t7),
             cong_cn = coalesce((r->>'cong_cn')::numeric, cong_cn), cong_le = coalesce((r->>'cong_le')::numeric, cong_le),
             cong_lan_banh = coalesce((r->>'cong_lan_banh')::numeric, cong_lan_banh), tru_chuyen_can = coalesce((r->>'tru_chuyen_can')::numeric, tru_chuyen_can)
       where ma = r->>'ma';
    elsif p_loai = 'khoa_ky_hieu' then   -- 2.21.0: {khoa_phong_id, ky_hieu: [..]} thay cả danh sách của khoa/phòng
      if not exists (select 1 from khoa_phong where id = (r->>'khoa_phong_id')::uuid) then raise exception 'Không tìm thấy khoa/phòng'; end if;
      if jsonb_typeof(r->'ky_hieu') <> 'array' then raise exception 'Dữ liệu không hợp lệ'; end if;
      if exists (select 1 from jsonb_array_elements_text(r->'ky_hieu') x(ma)
                  where not exists (select 1 from dm_ky_hieu_cong k where k.ma = x.ma and k.hoat_dong and not k.dung_chung)) then
        raise exception 'Ký hiệu không có trong danh mục hoặc là ký hiệu chung'; end if;
      delete from dm_khoa_ky_hieu where khoa_phong_id = (r->>'khoa_phong_id')::uuid;
      insert into dm_khoa_ky_hieu(khoa_phong_id, ky_hieu_ma)
      select distinct (r->>'khoa_phong_id')::uuid, x.ma from jsonb_array_elements_text(r->'ky_hieu') x(ma);
      perform 1;$s$);

-- Xếp lịch: KHTH sửa được ngày đã qua từ đầu tháng trước; không đổi ngày của bảng công đã xác nhận.
select pg_temp._thay('public.luu_lich_truc(date,date,jsonb)'::regprocedure,
  $s$  if ngay_qua is not null and not qt then
    raise exception 'Không sửa được ca của ngày đã qua (%). Cần sửa để chấm công thì nhờ quản trị.', to_char(ngay_qua,'DD/MM');
  end if;$s$,
  $s$  if ngay_qua is not null and not qt and ngay_qua < (date_trunc('month', hom) - interval '1 month')::date then   -- 2.21.0
    raise exception 'Không sửa được ca trước ngày %. Cần sửa thì nhờ quản trị.', to_char(date_trunc('month', hom) - interval '1 month', 'DD/MM/YYYY');
  end if;
  perform kiem_khoa_lich_doi(cu, p_hang);$s$);

-- Đổi trực: không duyệt vào tháng đã xác nhận bảng công.
select pg_temp._thay('public.khth_duyet_doi(uuid,boolean,text)'::regprocedure,
  $s$  update lich_truc set nguoi_id = t.nguoi_b where ngay = t.ngay_a$s$,
  $s$  perform kiem_khoa_cong(t.nguoi_a, t.ngay_a); perform kiem_khoa_cong(t.nguoi_b, t.ngay_a);   -- 2.21.0
  perform kiem_khoa_cong(t.nguoi_a, t.ngay_b); perform kiem_khoa_cong(t.nguoi_b, t.ngay_b);
  update lich_truc set nguoi_id = t.nguoi_b where ngay = t.ngay_a$s$);

-- Đơn nghỉ có ca: không xác nhận vào tháng đã xác nhận bảng công.
select pg_temp._thay('public.khth_xac_nhan_don_nghi(uuid,boolean,text)'::regprocedure,
  $s$    delete from lich_truc where vi_tri_id = r.vi_tri_id and ngay in$s$,
  $s$    perform kiem_khoa_lich_doi(r.ca_cu, (select jsonb_agg(x || jsonb_build_object('vi_tri_id', r.vi_tri_id)) from jsonb_array_elements(r.ca_moi) x));   -- 2.21.0
    delete from lich_truc where vi_tri_id = r.vi_tri_id and ngay in$s$);

-- Xóa kỳ lịch chưa công bố: không xóa ca của tháng đã xác nhận bảng công.
select pg_temp._thay('public.xoa_ky_truc(uuid)'::regprocedure,
  $s$  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;$s$,
  $s$  perform kiem_khoa_cong(l.nguoi_id, l.ngay) from public.lich_truc l where l.ngay between k.tu_ngay and k.den_ngay;   -- 2.21.0
  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;$s$);

-- ===== Phần 4: tự kiểm (chỉ đọc; phần thử khóa chạy trong khối lùi) =====
do $k$
declare r record; v text; v_n int; v_lech int; v_ngay date; v_b uuid; v_kh text;
begin
  -- Một người có ca T trên lịch: chấm T đúng ngày được, ngày không có ca bị chặn, X luôn được, TC bị chặn.
  select l.nguoi_id, l.ngay, khoa_cham_cong(l.nguoi_id) khoa into r
    from lich_truc l join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
   where q.ky_hieu_ma = 'T' and khoa_cham_cong(l.nguoi_id) is not null
     and not exists (select 1 from lich_truc l2 join dm_ca_cong q2 on q2.vi_tri_id = l2.vi_tri_id and (q2.thu_tu is null or q2.thu_tu = l2.thu_tu)
                      where l2.nguoi_id = l.nguoi_id and l2.ngay = l.ngay and q2.ky_hieu_ma in ('TC', 'TP'))
   order by l.ngay desc limit 1;
  if found then
    v := ky_hieu_loi(r.nguoi_id, r.khoa, r.ngay, 'T'); if v is not null then raise exception 'Phần 4 lỗi: chặn nhầm T đúng ca: %', v; end if;
    v := ky_hieu_loi(r.nguoi_id, r.khoa, r.ngay, 'X'); if v is not null then raise exception 'Phần 4 lỗi: chặn nhầm X: %', v; end if;
    v := ky_hieu_loi(r.nguoi_id, r.khoa, r.ngay, 'TC'); if v is null then raise exception 'Phần 4 lỗi: lọt TC cho người không trực tài xế'; end if;
    select d::date into v_ngay from generate_series(r.ngay - 20, r.ngay + 20, interval '1 day') d
     where not exists (select 1 from lich_truc l where l.nguoi_id = r.nguoi_id and l.ngay = d::date) limit 1;
    v := ky_hieu_loi(r.nguoi_id, r.khoa, v_ngay, 'T'); if v is null then raise exception 'Phần 4 lỗi: lọt T ngày không có ca'; end if;
    -- Khóa bảng công: thử xác nhận rồi đổi lịch, phải bị chặn (khối lùi, không để lại gì).
    begin
      insert into bang_cong(khoa_phong_id, thang) values (r.khoa, date_trunc('month', r.ngay)::date) on conflict (khoa_phong_id, thang) do nothing;
      update bang_cong set trang_thai = 'da_xac_nhan' where khoa_phong_id = r.khoa and thang = date_trunc('month', r.ngay)::date;
      perform kiem_khoa_cong(r.nguoi_id, r.ngay);
      raise exception 'LỌT_KHOA';
    exception when others then
      if sqlerrm = 'LỌT_KHOA' then raise exception 'Phần 4 lỗi: đổi được lịch của tháng đã xác nhận bảng công'; end if;
      if sqlerrm not like 'Bảng công tháng % đã xác nhận.%' then raise; end if;
    end;
  else
    raise notice 'Phần 4: không có ca T trên lịch để thử';
  end if;
  -- Tài xế ca chính: TC đúng ngày được.
  select l.nguoi_id, l.ngay, khoa_cham_cong(l.nguoi_id) khoa into r
    from lich_truc l join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and q.thu_tu = l.thu_tu where q.ky_hieu_ma = 'TC' order by l.ngay desc limit 1;
  if found then
    v := ky_hieu_loi(r.nguoi_id, r.khoa, r.ngay, 'TC'); if v is not null then raise exception 'Phần 4 lỗi: chặn nhầm TC của tài xế: %', v; end if;
  end if;
  -- Ô nhập tay đang có trên các bảng chưa xác nhận.
  select count(*) into v_lech from bang_cong b cross join lateral bang_cong_lech(b.id) x where b.trang_thai = 'dang_cham';
  select count(*) into v_n from dm_khoa_ky_hieu;
  raise notice '2.21.0 Phần 4: đạt (% ký hiệu riêng khoa/phòng; % ô nhập tay không khớp trên bảng đang chấm)', v_n, v_lech;
end $k$;

-- ===== HOÀN TÁC (chạy tay khi cần, theo thứ tự) =====
-- do $h$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2210 loop execute r.dinh_nghia; end loop; end $h$;
-- drop function public.kiem_khoa_lich_doi(jsonb, jsonb), public.kiem_khoa_cong(uuid, date), public.bang_cong_kiem(uuid),
--   public.bang_cong_lech(uuid), public.ky_hieu_loi(uuid, uuid, date, text);
-- drop table public.dm_khoa_ky_hieu;
-- alter table public.dm_ky_hieu_cong drop column kiem_lich, drop column dung_chung;
-- drop table public.sao_luu_ham_2210;

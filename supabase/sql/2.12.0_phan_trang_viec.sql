-- 2.12.0: phân trang danh sách việc.
-- Anh Linh 21/12: "tui giao việc mà tui cũng ko nhớ là đã giao hay chưa? mà việc thì chỉ hiện trên màn hình có từng đó thôi,
--   nên bồ thêm trang vào giúp tui, việc trang 1-2-3 để tui kiểm soát"; "việc theo năm phân trang để trong năm kiểm soát,
--   tui đang nói phần sắp đến hạn kìa, phân trang cho tui thấy việc ở trang 2 và 3. việc xếp như h là đúng, xếp theo hạn".
--
-- 1. viec_trang: bảng "Danh sách việc theo năm" lấy TỪNG TRANG từ máy chủ (tìm, lọc, đếm ở máy chủ),
--    không tải cả năm về máy rồi cắt. Xếp theo hạn như cũ (hạn gần trước, chưa có hạn xuống cuối).
-- 2. viec_ds, khoi_dong: chỉ trả việc CHƯA hoàn thành (bỏ việc đã đóng). Trước đây trả cả việc đã đóng, cắt ở 500 việc
--    xếp theo hạn, nên khi đủ nhiều việc thì việc hạn xa nhất (cả việc chưa xong) bị rơi khỏi màn hình.
--    Việc đã đóng nay chỉ xem ở bảng theo năm (viec_trang).
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.12.0_phan_trang_viec.sql
-- Phần 0 dừng lại nếu hàm trên máy chủ khác bản 2.9.0. HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2120.

-- ===== Phần 0: đối chiếu =====
-- md5 tính trên thân hàm đã bỏ ký tự \r (tệp chép qua máy Windows có thể mang \r\n).
do $k$
declare r record; v_sai text := '';
begin
  for r in select * from (values
    ('public.viec_ds(text)', '2dd22671a67a68d7ff8270ee99be8e0f'),
    ('public.khoi_dong()', 'b3dde6cd934512ed951b0c2eed5ec42f')) t(ham, md5) loop
    if coalesce((select md5(replace(p.prosrc, E'\r', '')) from pg_proc p where p.oid = to_regprocedure(r.ham)) <> r.md5, true) then
      v_sai := v_sai || ' ' || r.ham;
    end if;
  end loop;
  if v_sai <> '' then raise exception 'Hàm trên máy chủ khác bản 2.9.0, dừng lại:%', v_sai; end if;
  if to_regprocedure('public.viec_trang(text,integer,text,text,integer,integer)') is not null then raise exception 'Đã có hàm viec_trang: tệp này đã chạy rồi'; end if;
  if to_regclass('public.sao_luu_ham_2120') is not null then raise exception 'Đã có bảng sao_luu_ham_2120: đổi tên bảng đó trước khi chạy lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2120 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2120 enable row level security;
revoke all on public.sao_luu_ham_2120 from public, anon, authenticated;
insert into public.sao_luu_ham_2120 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid)
from pg_proc p where p.oid in ('public.viec_ds(text)'::regprocedure, 'public.khoi_dong()'::regprocedure);

-- ===== Phần 2: viec_ds chỉ trả việc chưa hoàn thành =====
create or replace function public.viec_ds(p_pv text)
 returns jsonb language sql stable set search_path to 'public'
as $function$
  with toi as (select h.id, khoa_nhan_viec_toi() kh from nd_hien_tai() h)
  select jsonb_build_object(
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id) from (
        select x.*, k.ten khoa_nhan_ten,
               coalesce(x.nguoi_nhan = t.id or (x.nguoi_nhan is null and x.khoa_nhan = t.kh), false) la_nhan
        from viec x cross join toi t left join khoa_phong k on k.id = x.khoa_nhan
        where x.trang_thai not in ('huy', 'da_dong')
          and (p_pv <> 'toi' or x.nguoi_nhan = t.id or (x.nguoi_nhan is null and x.khoa_nhan = t.kh))
        order by x.han nulls last limit 2000) v), '[]'::jsonb),
    'ph', case when p_pv = 'toi' then coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
        where p.nguoi_id = (select id from toi) and v.trang_thai not in ('huy', 'da_dong')), '[]'::jsonb) else '[]'::jsonb end,
    'gh', coalesce((select jsonb_agg(g.viec_id) from viec_gia_han g where g.trang_thai = 'cho_duyet'), '[]'::jsonb))
$function$;

-- ===== Phần 3: khoi_dong (bản lưu trên máy để mở app nhanh) cũng chỉ giữ việc chưa hoàn thành =====
create or replace function public.khoi_dong()
 returns jsonb language sql stable set search_path to 'public'
as $function$
  with toi as (select n.* from nguoi_dung n where n.auth_id = auth.uid() limit 1)
  select case when not exists (select 1 from toi) then null else jsonb_build_object(
    'me', (select to_jsonb(t) || jsonb_build_object('quyen', quyen_hieu_luc(t.id), 'khoa_phong',
             (select jsonb_build_object('duoc_phat_thong_bao', k.duoc_phat_thong_bao) from khoa_phong k where k.id = t.khoa_phong_id))
           from toi t),
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id)
             from (select x.*, k.ten khoa_nhan_ten, true la_nhan
                   from viec x left join khoa_phong k on k.id = x.khoa_nhan
                   where (x.nguoi_nhan = (select id from toi)
                          or (x.nguoi_nhan is null and x.khoa_nhan = khoa_nhan_viec_toi()))
                     and x.trang_thai not in ('huy', 'da_dong')
                   order by x.han nulls last limit 2000) v), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
             where p.nguoi_id = (select id from toi) and v.trang_thai not in ('huy', 'da_dong')), '[]'::jsonb),
    'dem', (select count(*) from thong_bao_nguoi_nhan where nguoi_id = (select id from toi) and da_doc_luc is null)
  ) end
$function$;

-- ===== Phần 4: viec_trang — một trang của bảng "Danh sách việc theo năm" =====
-- p_pv: 'toi' (việc mình chủ trì, việc khoa/phòng mình nhận, việc mình phối hợp) | 'giao' (việc thấy được theo RLS,
--   trừ việc người khác tự giao cho chính họ: việc riêng của họ, anh Linh chốt 08/12).
-- p_nam: năm theo hạn (chưa có hạn thì theo ngày tạo), giờ Việt Nam. null = năm nay.
-- p_tu: từ khóa, không dấu cũng được, nhiều từ thì phải khớp đủ các từ, trên tên việc, nội dung, nơi nhận, người giao.
-- p_tt: '' | chua_xong | qua_han | cho_xac_nhan | gia_han | da_dong (như ô lọc tình trạng của app).
-- p_trang: số trang, tính từ 1; quá số trang thì trả trang cuối. p_co: số việc mỗi trang (1–100).
-- Trả: nam, nams (các năm có việc, mới trước), tong_nam, mo (chưa hoàn thành trong năm), tong (sau khi tìm/lọc),
--   trang, so_trang, co, viec (các việc của trang, xếp hạn gần trước, chưa có hạn xuống cuối).
create or replace function public.viec_trang(p_pv text, p_nam integer, p_tu text, p_tt text, p_trang integer, p_co integer)
 returns jsonb language sql stable set search_path to 'public'
as $function$
  with toi as (select h.id, khoa_nhan_viec_toi() kh from nd_hien_tai() h),
  tham as (select coalesce(p_nam, extract(year from now() at time zone 'Asia/Ho_Chi_Minh')::int) nam,
                  least(greatest(coalesce(p_co, 20), 1), 100) co,
                  array(select w from regexp_split_to_table(khong_dau(btrim(coalesce(p_tu, ''))), '\s+') w where w <> '') tus),
  nguon as (
    select x.*, false ph from viec x cross join toi t
    where x.trang_thai <> 'huy'
      and case when p_pv = 'toi' then x.nguoi_nhan = t.id or (x.nguoi_nhan is null and x.khoa_nhan = t.kh)
               else not (coalesce(x.tu_giao, false) and x.nguoi_giao is distinct from t.id) end
    union all
    select x.*, true ph from viec_phoi_hop p join viec x on x.id = p.viec_id cross join toi t
    where p_pv = 'toi' and p.nguoi_id = t.id and x.trang_thai <> 'huy'
      and x.nguoi_nhan is distinct from t.id
      and not coalesce(x.nguoi_nhan is null and x.khoa_nhan = t.kh, false)),
  ca as (
    select n.id, n.tieu_de, n.han, n.trang_thai, n.nguoi_nhan, n.nguoi_giao, n.khoa_nhan, n.tao_luc, n.uu_tien, n.cac_buoc, n.ph,
           k.ten khoa_nhan_ten,
           extract(year from coalesce(n.han, n.tao_luc) at time zone 'Asia/Ho_Chi_Minh')::int nam,
           exists (select 1 from viec_gia_han g where g.viec_id = n.id and g.trang_thai = 'cho_duyet') gh_cho,
           khong_dau(concat_ws(' ', n.tieu_de, n.mo_ta,
             case when n.nguoi_nhan is null and n.khoa_nhan is not null then coalesce(k.ten, 'Khoa/phòng') else a.ho_ten end,
             g.ho_ten)) chu
    from nguon n
    left join khoa_phong k on k.id = n.khoa_nhan
    left join nguoi_dung a on a.id = n.nguoi_nhan
    left join nguoi_dung g on g.id = n.nguoi_giao),
  nam_nay as (select c.* from ca c, tham m where c.nam = m.nam),
  loc as (
    select c.* from nam_nay c, tham m
    where case coalesce(p_tt, '')
            when '' then true
            when 'chua_xong' then c.trang_thai <> 'da_dong'
            when 'qua_han' then c.han < now() and c.trang_thai <> 'da_dong'
            when 'cho_xac_nhan' then c.trang_thai = 'cho_xac_nhan'
            when 'gia_han' then c.gh_cho
            when 'da_dong' then c.trang_thai = 'da_dong'
            else true end
      and not exists (select 1 from unnest(m.tus) w where position(w in c.chu) = 0)),
  dem as (select count(*)::int tong, greatest(1, ceil(count(*)::numeric / (select co from tham))::int) so_trang from loc),
  trang as (select least(greatest(coalesce(p_trang, 1), 1), d.so_trang) so from dem d)
  select jsonb_build_object(
    'nam', (select nam from tham),
    'nams', (select jsonb_agg(y order by y desc) from (select distinct c.nam y from ca c union select nam from tham) z),
    'tong_nam', (select count(*) from nam_nay),
    'mo', (select count(*) from nam_nay where trang_thai <> 'da_dong'),
    'tong', (select tong from dem),
    'trang', (select so from trang),
    'so_trang', (select so_trang from dem),
    'co', (select co from tham),
    'viec', coalesce((select jsonb_agg(to_jsonb(v) - 'chu' - 'nam' order by v.han nulls last, v.id) from (
        select l.* from loc l order by l.han nulls last, l.id
        offset ((select so from trang) - 1) * (select co from tham) limit (select co from tham)) v), '[]'::jsonb))
$function$;
revoke all on function public.viec_trang(text, integer, text, text, integer, integer) from public, anon;
grant execute on function public.viec_trang(text, integer, text, text, integer, integer) to authenticated;

-- ===== Phần 5: tự kiểm (lỗi thì cả giao dịch lùi lại) =====
do $t$
declare v jsonb;
begin
  if (select prosecdef from pg_proc where oid = 'public.viec_trang(text,integer,text,text,integer,integer)'::regprocedure) then
    raise exception 'viec_trang phải chạy theo quyền người gọi (security invoker)';
  end if;
  if has_function_privilege('anon', 'public.viec_trang(text,integer,text,text,integer,integer)', 'execute') then
    raise exception 'anon không được gọi viec_trang';
  end if;
  -- Không đăng nhập (nd_hien_tai rỗng): trả đủ khóa, 0 việc, trang 1/1.
  v := public.viec_trang('giao', null, 'abc', '', 3, 20);
  if v->>'tong' <> '0' or v->>'trang' <> '1' or v->>'so_trang' <> '1' or jsonb_array_length(v->'viec') <> 0 or v->'nams' is null then
    raise exception 'viec_trang trả sai khi không có người dùng: %', v;
  end if;
  if position('da_dong' in (select prosrc from pg_proc where oid = 'public.viec_ds(text)'::regprocedure)) = 0
     or position('da_dong' in (select prosrc from pg_proc where oid = 'public.khoi_dong()'::regprocedure)) = 0 then
    raise exception 'viec_ds / khoi_dong chưa bỏ việc đã hoàn thành';
  end if;
end $t$;

-- HOÀN TÁC (quay lại 2.11.0): app phải về bản 2.11.0 trước hoặc cùng lúc (bản 2.12.0 vẫn chạy được với máy chủ cũ:
-- thiếu viec_trang thì bảng theo năm tự lùi về cách cũ, cắt trang trên máy).
-- begin;
-- drop function public.viec_trang(text, integer, text, text, integer, integer);
-- do $u$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2120 order by id loop execute r.dinh_nghia; end loop;
-- end $u$;
-- commit;
-- (giữ bảng sao_luu_ham_2120; app: main về 117786c)

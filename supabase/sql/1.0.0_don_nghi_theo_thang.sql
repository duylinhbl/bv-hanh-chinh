-- 1.0.0 (bản gom đầu năm 2027): ĐƠN NGHỈ Ở MÀN TRỰC XEM THEO THÁNG. Anh Linh 31/12/2026:
-- "đơn đó lưu ý là theo tháng nha cha nội, chỉ hiện trong tháng thôi, qua tháng là thành tháng 1-2-3-4-5 ..."
--   1. Hàm mới don_nghi_ds(p_thang): đơn có ngày nghỉ rơi vào tháng đó (đơn qua 2 tháng hiện ở cả 2 tháng), cộng đơn đang chờ
--      chính người xem duyệt/xác nhận dù thuộc tháng khác (để không sót việc), và danh sách các tháng có đơn để chọn xem lại.
--      Hàm chạy với quyền người gọi: quy tắc RLS dn_xem (xem_don_nghi) vẫn lọc ai thấy đơn nào.
--   2. lich_truc_mo: thay đoạn đơn nghỉ cũ (đơn chờ + 45 ngày, tối đa 40) bằng don_nghi_ds của tháng hiện tại.
-- Chạy sau 1.0.0_don_nghi_pham_vi.sql: psql -1 -v ON_ERROR_STOP=1 -f 1.0.0_don_nghi_theo_thang.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.sao_luu_100_dnt') is not null then raise exception 'Đã có sao_luu_100_dnt: tệp này đã chạy rồi'; end if;
  if to_regprocedure('public.don_nghi_ds(date)') is not null then raise exception 'Đã có hàm don_nghi_ds. Dừng lại'; end if;
  if position($o$from (select * from don_nghi
                        where trang_thai in ('cho_truong', 'cho_khth') or tao_luc >= now() - interval '45 days'
                        order by tao_luc desc limit 40) t
                 left join nd_hien_tai() h on true), '[]'::jsonb))$o$ in pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure)) = 0 then
    raise exception 'lich_truc_mo khác bản 2.22.2 đã rà. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_100_dnt (ten text primary key, noi_dung text not null, luc timestamptz not null default now());
alter table public.sao_luu_100_dnt enable row level security;
revoke all on public.sao_luu_100_dnt from public, anon, authenticated;
insert into public.sao_luu_100_dnt values ('lich_truc_mo', pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure));

-- ===== Phần 2: đơn nghỉ theo tháng =====
create function public.don_nghi_ds(p_thang date) returns jsonb language sql stable set search_path to 'public' as $f$
  with h as (select id from nd_hien_tai()),
  b as (select date_trunc('month', p_thang)::date tu, (date_trunc('month', p_thang) + interval '1 month')::date - 1 den),
  x as (select t.*,
           coalesce(t.trang_thai = 'cho_truong' and h.id not in (t.nguoi_lap, t.nguoi_nghi)
                    and toi_duyet_don_nghi(t.khoa_phong_id, t.nguoi_nghi), false) duyet_duoc,
           coalesce(t.trang_thai = 'cho_khth' and duoc_xep() and h.id not in (t.nguoi_lap, t.nguoi_nghi)
                    and h.id is distinct from t.nguoi_duyet, false) xac_nhan_duoc
          from don_nghi t left join h on true),
  d as (select x.* from x, b where (x.tu_ngay <= b.den and x.den_ngay >= b.tu) or x.duyet_duoc or x.xac_nhan_duoc
         order by (x.duyet_duoc or x.xac_nhan_duoc) desc, x.tu_ngay desc, x.tao_luc desc limit 300)
  select jsonb_build_object(
    'thang', (select to_char(tu, 'YYYY-MM-DD') from b),
    'don', coalesce((select jsonb_agg(to_jsonb(d) || jsonb_build_object(
               'ca', coalesce((select jsonb_agg(jsonb_build_object('vi_tri_id', c.vi_tri_id, 'ca_moi', c.ca_moi) order by c.vi_tri_id)
                                 from don_nghi_ca c where c.don_nghi_id = d.id), '[]'::jsonb))
             order by (d.duyet_duoc or d.xac_nhan_duoc) desc, d.tu_ngay desc, d.tao_luc desc) from d), '[]'::jsonb),
    'ds_thang', coalesce((select jsonb_agg(to_char(m, 'YYYY-MM-DD') order by m desc)
                 from (select distinct date_trunc('month', g)::date m
                         from don_nghi t, generate_series(date_trunc('month', t.tu_ngay), t.den_ngay, interval '1 month') g) s), '[]'::jsonb))
$f$;
revoke all on function public.don_nghi_ds(date) from public, anon;
grant execute on function public.don_nghi_ds(date) to authenticated;

-- ===== Phần 3: màn Trực mở ra lấy đơn của tháng hiện tại =====
do $d$
declare v_def text := pg_get_functiondef('public.lich_truc_mo(date)'::regprocedure); v_dau int; v_cuoi text;
begin
  v_dau := position($o$'don_nghi', coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object($o$ in v_def);
  v_cuoi := $o$left join nd_hien_tai() h on true), '[]'::jsonb))$o$;
  if v_dau = 0 or position(v_cuoi in v_def) = 0 then raise exception 'Không thấy đoạn đơn nghỉ trong lich_truc_mo'; end if;
  v_def := left(v_def, v_dau - 1)
        || $n$'don_nghi', don_nghi_ds(p_tu)->'don',
    'don_nghi_ds_thang', don_nghi_ds(p_tu)->'ds_thang')$n$
        || substr(v_def, position(v_cuoi in v_def) + length(v_cuoi));
  execute v_def;
end $d$;

-- ===== Phần 4: kiểm (đơn thử tạo rồi lùi lại) =====
do $t$
declare v_tk record; v_nv uuid; a_nv uuid; v_j jsonb; d_t12 uuid; d_t1 uuid; d_qua uuid; d_cho uuid;
begin
  select n.id, n.khoa_phong_id, n.auth_id into v_tk from nguoi_dung n
   where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, n.khoa_phong_id)
     and exists (select 1 from nguoi_dung m where m.khoa_phong_id = n.khoa_phong_id and m.hoat_dong and m.auth_id is not null
                  and not la_truong_bo_phan(m.id, m.khoa_phong_id))
   order by n.ho_ten limit 1;
  select m.id into v_nv from nguoi_dung m where m.khoa_phong_id = v_tk.khoa_phong_id and m.hoat_dong and m.auth_id is not null
     and not la_truong_bo_phan(m.id, m.khoa_phong_id) order by m.ho_ten limit 1;
  if v_tk.id is null or v_nv is null then raise exception '1.0.0 lỗi: thiếu người để thử'; end if;
  select auth_id into a_nv from nguoi_dung where id = v_nv;   -- trước khi đổi vai (sau đó RLS chặn)
  begin
    -- đơn tháng 3/2026 đã duyệt, đơn 30/03–02/04/2026 đã duyệt, đơn tháng 5/2026 đã duyệt, đơn tháng 8/2026 đang chờ trưởng khoa
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap, trang_thai)
      values (v_nv, v_tk.khoa_phong_id, 'phep_nam', '2026-03-10', '2026-03-10', v_nv, 'da_duyet') returning id into d_t12;
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap, trang_thai)
      values (v_nv, v_tk.khoa_phong_id, 'phep_nam', '2026-03-30', '2026-04-02', v_nv, 'da_duyet') returning id into d_qua;
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap, trang_thai)
      values (v_nv, v_tk.khoa_phong_id, 'phep_nam', '2026-05-04', '2026-05-04', v_nv, 'da_duyet') returning id into d_t1;
    insert into don_nghi(nguoi_nghi, khoa_phong_id, loai_nghi_ma, tu_ngay, den_ngay, nguoi_lap)
      values (v_nv, v_tk.khoa_phong_id, 'phep_nam', '2026-08-03', '2026-08-03', v_nv) returning id into d_cho;
    set local role authenticated;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_tk.auth_id, 'role', 'authenticated')::text, true);
    v_j := don_nghi_ds('2026-03-15');
    if v_j->>'thang' <> '2026-03-01' then raise exception '1.0.0 lỗi: tháng trả về sai'; end if;
    if not exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_t12::text)
       or not exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_qua::text)
       or exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_t1::text) then
      raise exception '1.0.0 lỗi: tháng 3 lấy sai đơn'; end if;
    if not exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_cho::text and (e->>'duyet_duoc')::boolean)
       or (v_j->'don'->0->>'id') <> d_cho::text then raise exception '1.0.0 lỗi: đơn chờ trưởng khoa duyệt không đứng đầu'; end if;
    v_j := don_nghi_ds('2026-04-01');
    if not exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_qua::text)
       or exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_t12::text) then
      raise exception '1.0.0 lỗi: đơn qua 2 tháng không hiện ở tháng sau'; end if;
    if not (v_j->'ds_thang' @> '["2026-03-01", "2026-04-01", "2026-05-01", "2026-08-01"]'::jsonb) then
      raise exception '1.0.0 lỗi: thiếu tháng trong danh sách chọn'; end if;
    -- nhân viên: đơn chờ của mình chỉ hiện ở tháng của đơn (nhân viên không duyệt)
    perform set_config('request.jwt.claims', jsonb_build_object('sub', a_nv, 'role', 'authenticated')::text, true);
    v_j := don_nghi_ds('2026-03-15');
    if exists (select 1 from jsonb_array_elements(v_j->'don') e where e->>'id' = d_cho::text) then
      raise exception '1.0.0 lỗi: đơn tháng khác hiện cho người không duyệt'; end if;
    v_j := lich_truc_mo('2026-08-20');
    if not (v_j ? 'don_nghi_ds_thang') or not exists (select 1 from jsonb_array_elements(v_j->'don_nghi') e where e->>'id' = d_cho::text)
       or exists (select 1 from jsonb_array_elements(v_j->'don_nghi') e where e->>'id' = d_t12::text) then
      raise exception '1.0.0 lỗi: lich_truc_mo chưa lấy đơn theo tháng'; end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then null;
  end;
  perform set_config('request.jwt.claims', '', true);
  raise notice '1.0.0 đơn nghỉ theo tháng Phần 4: đạt';
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch) =====
-- do $h$ begin execute (select noi_dung from public.sao_luu_100_dnt where ten = 'lich_truc_mo'); end $h$;
-- drop function public.don_nghi_ds(date);
-- drop table public.sao_luu_100_dnt;

-- 2.14.1: Đơn nghỉ có ca trực: xếp lại đủ mọi ngày của đơn cho vị trí người nghỉ có ca.
-- Anh Linh 22/12: "lịch nên hiện lên ngày 25 để đổi lịch tài xế nhé … mặc dù ngày đó Thực ko trực nhưng 2 tx vẫn thay đổi,
--   bồ xem lại logic của 2 ông tx trực giả chày đôi thay ông Thực"; "sau ngày nghỉ thì lịch theo như lịch trực nhé,
--   bồ lam gợi ý ok đó và phải hiện đủ ngày".
--
-- Trước bản này: chỉ các ngày người nghỉ có ca mới được xếp lại. Từ bản này: mọi ngày của đơn (từ hôm nay, nằm trong kỳ lịch đã tạo)
-- của các vị trí người nghỉ có ca trong đơn. Ngày không sửa thì gửi y như lịch đang có, lịch không đổi. Sau ngày cuối của đơn giữ nguyên.
-- Chỉ thay hàm tao_don_nghi (đoạn chọn các ô phải xếp lại). Các bước duyệt, xác nhận giữ như 2.14.0.
--
-- Chạy cả tệp trong một giao dịch: psql -1 -v ON_ERROR_STOP=1 -f 2.14.1_don_nghi_du_ngay.sql
-- Phần 0 dừng lại nếu hàm trên máy chủ khác bản 2.14.0. Phần 3 chạy thử trên ca giả năm 2099 rồi tự hoàn tác.
-- HOÀN TÁC ở cuối tệp. Định nghĩa cũ lưu ở bảng sao_luu_ham_2141.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if coalesce((select md5(replace(p.prosrc, E'\r', '')) from pg_proc p
                where p.oid = to_regprocedure('public.tao_don_nghi(uuid,text,date,date,text,jsonb)'))
              <> 'a5632a34bf33987dfe0931a139e54d86', true) then
    raise exception 'Hàm tao_don_nghi trên máy chủ khác bản 2.14.0, dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2141') is not null then raise exception 'Đã có bảng sao_luu_ham_2141: đổi tên bảng đó trước khi chạy lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2141 (id serial primary key, ham text not null, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2141 enable row level security;
revoke all on public.sao_luu_ham_2141 from public, anon, authenticated;
insert into public.sao_luu_ham_2141 (ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid)
  from pg_proc p where p.oid = 'public.tao_don_nghi(uuid,text,date,date,text,jsonb)'::regprocedure;

create or replace function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $f$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không tìm thấy đoạn cần thay trong %', p_ham; end if;
  if position(p_cu in substr(v_d, position(p_cu in v_d) + 1)) > 0 then raise exception 'Đoạn cần thay xuất hiện hơn 1 lần trong %', p_ham; end if;
  execute replace(v_d, p_cu, p_moi);
end $f$;

-- ===== Phần 2: các ô phải xếp lại = mọi ngày của đơn, vị trí người nghỉ có ca =====
select pg_temp._thay('public.tao_don_nghi(uuid,text,date,date,text,jsonb)'::regprocedure,
  $s$  create temp table _o on commit drop as
    select distinct l.vi_tri_id, l.ngay from lich_truc l
     where l.nguoi_id = p_nguoi_nghi and l.ngay between greatest(p_tu, v_hom) and p_den;$s$,
  $s$  -- 2.14.1: mọi ngày của đơn (từ hôm nay, trong kỳ lịch đã tạo) của các vị trí người nghỉ có ca trong đơn.
  create temp table _o on commit drop as
    select v.vi_tri_id, g::date ngay
      from (select distinct l.vi_tri_id from lich_truc l
             where l.nguoi_id = p_nguoi_nghi and l.ngay between greatest(p_tu, v_hom) and p_den) v
     cross join generate_series(greatest(p_tu, v_hom), p_den, interval '1 day') g
     where exists (select 1 from lich_truc_ky k where g::date between k.tu_ngay and k.den_ngay);$s$);
revoke all on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) from public, anon;
grant execute on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) to authenticated, service_role;

-- ===== Phần 3: chạy thử đúng ca Thực nghỉ (ngày cuối không có ca vẫn phải xếp), xong tự hoàn tác =====
do $t$
declare
  v_k uuid; v_kten text; v_truong record; v_khth record; v_a uuid; v_b uuid; v_c uuid; v_id uuid; v_kq text; v_ca jsonb;
begin
  select k.id, k.ten into v_k, v_kten from khoa_phong k
   where exists (select 1 from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, k.id))
     and (select count(*) from nguoi_dung n where n.hoat_dong and n.khoa_phong_id = k.id and not n.khong_truc) >= 4
   order by (k.ten = 'PHÒNG TCHC') desc, k.ten limit 1;
  select n.id, n.auth_id a into v_truong from nguoi_dung n where n.hoat_dong and n.auth_id is not null and la_truong_bo_phan(n.id, v_k) limit 1;
  select n.id, n.auth_id a into v_khth from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xep_lich_truc')
     and n.khoa_phong_id is distinct from v_k order by co_quyen_cua(n.id, 'quan_tri') limit 1;
  if v_k is null or v_truong.id is null or v_khth.id is null then raise notice 'Phần 3 bỏ qua: không có khoa đủ người, trưởng bộ phận hoặc người xếp lịch'; return; end if;
  begin
    select id into v_a from nguoi_dung where hoat_dong and khoa_phong_id = v_k and not khong_truc and id <> v_truong.id order by ho_ten limit 1;
    select id into v_b from nguoi_dung where hoat_dong and khoa_phong_id = v_k and not khong_truc and id not in (v_truong.id, v_a) order by ho_ten limit 1;
    select id into v_c from nguoi_dung where hoat_dong and khoa_phong_id = v_k and not khong_truc and id not in (v_truong.id, v_a, v_b) order by ho_ten limit 1;
    if v_c is null then raise exception using errcode = 'KT001', message = 'BỎ QUA: khoa không đủ 3 người ngoài trưởng bộ phận'; end if;
    insert into vi_tri_truc(id, ma, ten, so_nguoi, nhom, goi_y_khoa, nhan_o) values (32000, 'kt_2141', 'Thử 2.14.1', 2, 'truc', array[v_kten], array['Trực chính', 'Trực phụ']);
    insert into lich_truc_ky(tu_ngay, den_ngay, trang_thai) values ('2099-01-01', '2099-01-14', 'cong_bo');
    -- Như lịch tài xế thật: 02 A/C, 03 C/B, 04 B/A, 05 A/C. C nghỉ 02–04 (ngày 04 không có ca).
    insert into lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id) values
      ('2099-01-02', 32000, 0, v_a), ('2099-01-02', 32000, 1, v_c), ('2099-01-03', 32000, 0, v_c), ('2099-01-03', 32000, 1, v_b),
      ('2099-01-04', 32000, 0, v_b), ('2099-01-04', 32000, 1, v_a), ('2099-01-05', 32000, 0, v_a), ('2099-01-05', 32000, 1, v_c);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_truong.a, 'role', 'authenticated')::text, true);
    v_ca := jsonb_build_array(
      jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-02', 'thu_tu', 0, 'nguoi_id', v_a), jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-02', 'thu_tu', 1, 'nguoi_id', v_b),
      jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-03', 'thu_tu', 0, 'nguoi_id', v_b), jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-03', 'thu_tu', 1, 'nguoi_id', v_a));
    begin perform tao_don_nghi(v_c, 'phep_nam', '2099-01-02', '2099-01-04', null, v_ca); raise exception 'LỌT: thiếu ngày cuối (không có ca) vẫn lập được';
    exception when others then if sqlerrm like 'LỌT%' then raise; end if; end;
    v_ca := v_ca || jsonb_build_array(jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-04', 'thu_tu', 0, 'nguoi_id', v_a),
                                      jsonb_build_object('vi_tri_id', 32000, 'ngay', '2099-01-04', 'thu_tu', 1, 'nguoi_id', v_b));
    v_id := tao_don_nghi(v_c, 'phep_nam', '2099-01-02', '2099-01-04', null, v_ca);
    if (select trang_thai from don_nghi where id = v_id) <> 'cho_khth' then raise exception 'sai: trưởng bộ phận lập mà không chuyển KHTH'; end if;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_khth.a, 'role', 'authenticated')::text, true);
    perform khth_xac_nhan_don_nghi(v_id, true);
    select string_agg(to_char(ngay, 'DD') || thu_tu || ':' || case nguoi_id when v_a then 'A' when v_b then 'B' when v_c then 'C' end, ' ' order by ngay, thu_tu)
      into v_kq from lich_truc where vi_tri_id = 32000;
    if v_kq <> '020:A 021:B 030:B 031:A 040:A 041:B 050:A 051:C' then raise exception 'sai: lịch sau xác nhận %', v_kq; end if;
    raise exception using errcode = 'KT001', message = 'OK';
  exception when sqlstate 'KT001' then
    if sqlerrm = 'OK' then raise notice 'Phần 3: chạy thử đạt (ngày cuối không có ca vẫn xếp lại, sau ngày nghỉ giữ nguyên), đã hoàn tác';
    else raise notice 'Phần 3: %', sqlerrm; end if;
  end;
  perform set_config('request.jwt.claims', '', true);
end $t$;

notify pgrst, 'reload schema';

-- =====================================================================
-- HOÀN TÁC (chạy tay khi cần quay lại 2.14.0):
-- begin;
-- do $h$ begin execute (select dinh_nghia from public.sao_luu_ham_2141 where ham = 'tao_don_nghi(uuid,text,date,date,text,jsonb)'); end $h$;
-- revoke all on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) from public, anon;
-- grant execute on function public.tao_don_nghi(uuid, text, date, date, text, jsonb) to authenticated, service_role;
-- notify pgrst, 'reload schema';
-- commit;
-- (giữ bảng sao_luu_ham_2141; muốn chạy lại tệp này thì đổi tên bảng đó trước; app: main về fb9eb65)

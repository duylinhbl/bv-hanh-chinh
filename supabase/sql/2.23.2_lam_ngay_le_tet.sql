-- 2.23.2: CBVC làm ngày và trực báo cáo dịp lễ, Tết trên lịch trực (anh Linh 29/12: "này toàn bộ là của ông khth, lịch trực nhé";
--         17:03 "1. đúng; 2. công lễ; 3. có nhưng tính tiếng, vô 1 tiếng thì x3 lên, nó nằm ở phần chấm công thêm; 4. ko cần").
-- 1. CBVC làm ngày hiện cả ngày lễ, Tết (trước chỉ thứ 7, chủ nhật). Thêm 3 việc: Tưới cây, Phát thuốc, Hấp sấy (ký hiệu X như Giặt đồ).
-- 2. Ô CBVC làm ngày ghi được tên người ngoài danh sách nhân viên (người thuê ngoài): bảng lich_truc_ngoai, không tính công.
-- 3. Ngày lễ: Viện phí, Tiêm ngừa tính công lễ (X lễ = 3), không lấy số công riêng thứ 7, chủ nhật nữa.
-- 4. Trực báo cáo: vị trí mới, KHTH xếp theo khoảng ngày; không có ký hiệu công (giờ trực báo cáo chấm ở Làm thêm giờ, lễ x3 như cũ).
-- 5. CBVC làm ngày và trực báo cáo xếp được cả người không tham gia trực (người làm hành chính).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.23.2_lam_ngay_le_tet.sql (sau 2.23.1). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
begin
  if to_regclass('public.sao_luu_ham_2231') is null then raise exception 'Chưa chạy 2.23.1. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2232') is not null then raise exception 'Đã có sao_luu_ham_2232: tệp này đã chạy rồi'; end if;
  if to_regclass('public.lich_truc_ngoai') is not null then raise exception 'Đã có bảng lich_truc_ngoai. Dừng lại'; end if;
  if exists (select 1 from vi_tri_truc where ma in ('tuoi_cay', 'phat_thuoc', 'hap_say', 'truc_bao_cao') or ten in ('Tưới cây', 'Phát thuốc', 'Hấp sấy', 'Trực báo cáo'))
    then raise exception 'Đã có vị trí Tưới cây, Phát thuốc, Hấp sấy hoặc Trực báo cáo. Dừng lại'; end if;
  if exists (select 1 from vi_tri_truc where nhom not in ('truc', 'cbvc')) then raise exception 'Có vị trí thuộc nhóm khác truc, cbvc. Dừng lại để rà'; end if;
  if (select count(*) from pg_constraint where conrelid = 'public.vi_tri_truc'::regclass and contype = 'c' and conname = 'vi_tri_truc_nhom_check'
        and pg_get_constraintdef(oid) = $s$CHECK ((nhom = ANY (ARRAY['truc'::text, 'cbvc'::text])))$s$) <> 1
    then raise exception 'Ràng buộc nhóm vị trí trực khác bản đã rà (truc, cbvc). Dừng lại'; end if;
  if (select count(*) from vi_tri_truc where nhom = 'cbvc') <> 3 then raise exception 'Số vị trí CBVC làm ngày khác 3 (Giặt đồ, Viện phí, Tiêm ngừa). Dừng lại'; end if;
  if position($s$case extract(isodow from l.ngay) when 6 then q.cong_rieng_t7 when 7 then q.cong_rieng_cn end cong_rieng,$s$
       in pg_get_functiondef('public.tinh_bang_cong(uuid)'::regprocedure)) = 0 then raise exception 'tinh_bang_cong khác bản đã rà (công riêng). Dừng lại'; end if;
  if position($s$  delete from public.lich_truc where ngay between p_tu and p_den;
  insert into public.lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)$s$ in replace(pg_get_functiondef('public.luu_lich_truc(date,date,jsonb)'::regprocedure), E'\r', '')) = 0
    then raise exception 'luu_lich_truc khác bản đã rà. Dừng lại'; end if;
  if position($s$  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;$s$ in pg_get_functiondef('public.xoa_ky_truc(uuid)'::regprocedure)) = 0
    then raise exception 'xoa_ky_truc khác bản đã rà. Dừng lại'; end if;
  if position($s$  v_loi := lich_truc_nguoi_loi(new.nguoi_id, new.ngay);$s$ in pg_get_functiondef('public.tg_lich_truc_kiem_nguoi()'::regprocedure)) = 0
    then raise exception 'tg_lich_truc_kiem_nguoi khác bản đã rà. Dừng lại'; end if;
  if (select count(*) from dm_ky_hieu_cong where ma = 'X' and cong_le = 3 and hoat_dong) <> 1 then raise exception 'Ký hiệu X lễ khác 3 công. Dừng lại'; end if;
end $k$;

-- ===== Phần 1: sao lưu =====
create table public.sao_luu_ham_2232 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2232 enable row level security;
revoke all on public.sao_luu_ham_2232 from public, anon, authenticated;
insert into public.sao_luu_ham_2232(ham, dinh_nghia) values
  ('tinh_bang_cong', pg_get_functiondef('public.tinh_bang_cong(uuid)'::regprocedure)),
  ('luu_lich_truc', pg_get_functiondef('public.luu_lich_truc(date,date,jsonb)'::regprocedure)),
  ('xoa_ky_truc', pg_get_functiondef('public.xoa_ky_truc(uuid)'::regprocedure)),
  ('tg_lich_truc_kiem_nguoi', pg_get_functiondef('public.tg_lich_truc_kiem_nguoi()'::regprocedure));

create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare v_d text := replace(pg_get_functiondef(p_ham), E'\r', '');
begin
  if position(p_cu in v_d) = 0 then raise exception 'Không thấy đoạn cần thay trong %: %', p_ham, left(p_cu, 120); end if;
  execute replace(v_d, p_cu, p_moi);
end $t$;

-- ===== Phần 2: vị trí mới =====
alter table public.vi_tri_truc drop constraint vi_tri_truc_nhom_check;
alter table public.vi_tri_truc add constraint vi_tri_truc_nhom_check check (nhom in ('truc', 'cbvc', 'bao_cao'));
insert into public.vi_tri_truc(id, ma, ten, so_nguoi, nhom, chi_cuoi_tuan, goi_y_khoa)
  select (select max(id) from vi_tri_truc) + v.i, v.ma, v.ten, v.so, v.nhom, v.cb, '{}'
    from (values (1, 'tuoi_cay', 'Tưới cây', 1, 'cbvc', true), (2, 'phat_thuoc', 'Phát thuốc', 1, 'cbvc', true),
                 (3, 'hap_say', 'Hấp sấy', 1, 'cbvc', true), (4, 'truc_bao_cao', 'Trực báo cáo', 3, 'bao_cao', false)) v(i, ma, ten, so, nhom, cb);
insert into public.dm_ca_cong(vi_tri_id, ky_hieu_ma, phien, co_bu)
  select id, 'X', null, false from vi_tri_truc where ma in ('tuoi_cay', 'phat_thuoc', 'hap_say');
-- Trực báo cáo không có dòng dm_ca_cong: không ra ký hiệu công; giờ trực báo cáo chấm ở Làm thêm giờ.

-- ===== Phần 3: người ngoài danh sách ở ô CBVC làm ngày =====
create table public.lich_truc_ngoai (
  ngay date not null,
  vi_tri_id smallint not null references public.vi_tri_truc(id),
  thu_tu smallint not null default 0,
  ten text not null check (length(btrim(ten)) between 1 and 40),
  primary key (ngay, vi_tri_id, thu_tu)
);
comment on table public.lich_truc_ngoai is 'Ô CBVC làm ngày ghi người ngoài danh sách nhân viên (người thuê ngoài). Không tính công. Ghi qua luu_lich_truc';
create index lich_truc_ngoai_vi_tri_id_idx on public.lich_truc_ngoai(vi_tri_id);
alter table public.lich_truc_ngoai enable row level security;
revoke all on public.lich_truc_ngoai from public, anon, authenticated;

-- Ô có người ngoài: phần tử p_hang có ten_ngoai, không có nguoi_id. Chỉ vị trí CBVC làm ngày; một ô chỉ một người.
select pg_temp._thay('public.luu_lich_truc(date,date,jsonb)'::regprocedure,
$s$  delete from public.lich_truc where ngay between p_tu and p_den;
  insert into public.lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)$s$,
$s$  -- 2.23.2: người ngoài danh sách ở ô CBVC làm ngày.
  if exists (select 1 from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(vi_tri_id smallint, nguoi_id uuid, ten_ngoai text)
              left join vi_tri_truc v on v.id = h.vi_tri_id
             where h.nguoi_id is null and nullif(btrim(h.ten_ngoai), '') is not null and coalesce(v.nhom, '') <> 'cbvc') then
    raise exception 'Chỉ ô CBVC làm ngày ghi được người ngoài danh sách';
  end if;
  if exists (select 1 from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(nguoi_id uuid, ten_ngoai text)
             where h.nguoi_id is null and length(btrim(coalesce(h.ten_ngoai, ''))) > 40) then
    raise exception 'Tên người ngoài danh sách tối đa 40 ký tự';
  end if;
  if exists (select 1 from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(ngay date, vi_tri_id smallint, thu_tu smallint, nguoi_id uuid, ten_ngoai text)
             where h.nguoi_id is not null or nullif(btrim(h.ten_ngoai), '') is not null
             group by h.ngay, h.vi_tri_id, h.thu_tu having count(*) > 1) then
    raise exception 'Một ô chỉ ghi một người';
  end if;
  delete from public.lich_truc_ngoai where ngay between p_tu and p_den;
  insert into public.lich_truc_ngoai(ngay, vi_tri_id, thu_tu, ten)
  select h.ngay, h.vi_tri_id, coalesce(h.thu_tu, 0), btrim(h.ten_ngoai)
  from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(ngay date, vi_tri_id smallint, thu_tu smallint, nguoi_id uuid, ten_ngoai text)
  where h.nguoi_id is null and nullif(btrim(h.ten_ngoai), '') is not null;
  delete from public.lich_truc where ngay between p_tu and p_den;
  insert into public.lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)$s$);

select pg_temp._thay('public.xoa_ky_truc(uuid)'::regprocedure,
$s$  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;$s$,
$s$  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;
  delete from public.lich_truc_ngoai where ngay between k.tu_ngay and k.den_ngay;   -- 2.23.2$s$);

-- Người ngoài danh sách và ngày lễ của một kỳ (màn Lịch trực đọc kèm ca trong kỳ).
create function public.lich_truc_phu(p_tu date, p_den date) returns jsonb
language sql stable security definer set search_path = public as $f$
  select jsonb_build_object(
    'ngoai', coalesce((select jsonb_agg(jsonb_build_object('ngay', g.ngay, 'vi_tri_id', g.vi_tri_id, 'thu_tu', g.thu_tu, 'ten', g.ten) order by g.ngay, g.vi_tri_id, g.thu_tu)
                         from lich_truc_ngoai g where g.ngay between p_tu and p_den), '[]'::jsonb),
    'le',    coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'ten', l.ten) order by l.ngay)
                         from dm_ngay_le l where l.ngay between p_tu and p_den), '[]'::jsonb))
  where auth.uid() is not null
$f$;
revoke all on function public.lich_truc_phu(date, date) from public, anon;
grant execute on function public.lich_truc_phu(date, date) to authenticated;

-- ===== Phần 4: người không tham gia trực vẫn xếp được ở CBVC làm ngày, trực báo cáo =====
select pg_temp._thay('public.tg_lich_truc_kiem_nguoi()'::regprocedure,
$s$  v_loi := lich_truc_nguoi_loi(new.nguoi_id, new.ngay);$s$,
$s$  v_loi := lich_truc_nguoi_loi(new.nguoi_id, new.ngay);
  -- 2.23.2: CBVC làm ngày, trực báo cáo xếp được người làm hành chính (không tham gia trực).
  if v_loi like '% không tham gia trực, không xếp ca được'
     and exists (select 1 from vi_tri_truc v where v.id = new.vi_tri_id and v.nhom <> 'truc') then v_loi := null; end if;$s$);

-- ===== Phần 5: ngày lễ tính công lễ, bỏ số công riêng thứ 7, chủ nhật =====
select pg_temp._thay('public.tinh_bang_cong(uuid)'::regprocedure,
$s$case extract(isodow from l.ngay) when 6 then q.cong_rieng_t7 when 7 then q.cong_rieng_cn end cong_rieng,$s$,
$s$case when exists (select 1 from dm_ngay_le e where e.ngay = l.ngay) then null   -- 2.23.2: ngày lễ tính công lễ
                when extract(isodow from l.ngay) = 6 then q.cong_rieng_t7 when extract(isodow from l.ngay) = 7 then q.cong_rieng_cn end cong_rieng,$s$);

-- Tính lại bảng công tháng 12 đang chấm (có ngày lễ trong tháng mới đổi; tính lại cho chắc).
do $r$ declare r record; begin
  for r in select id from public.bang_cong where thang = date '2026-12-01' and trang_thai = 'dang_cham' loop perform public.tinh_bang_cong(r.id); end loop;
end $r$;

-- ===== Phần 6: tự kiểm (trong giao dịch con, xong thì trả lại) =====
do $t$
declare v_kt record; v_khth uuid; v_vp smallint; v_tc smallint; v_bc smallint; v_nv record; v_ngay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date + 300;
        v_n int; v_ok boolean; v_bang uuid;
begin
  select id into v_vp from vi_tri_truc where ma = 'vien_phi';
  select id into v_tc from vi_tri_truc where ma = 'tuoi_cay';
  select id into v_bc from vi_tri_truc where ma = 'truc_bao_cao';
  if v_tc is null or v_bc is null or (select count(*) from dm_ca_cong where vi_tri_id = v_tc and ky_hieu_ma = 'X') <> 1
     or exists (select 1 from dm_ca_cong where vi_tri_id = v_bc) then raise exception '2.23.2 lỗi: vị trí mới chưa đúng'; end if;
  -- Người xếp được lịch trực (KHTH) đăng nhập; người làm hành chính có tên.
  select n.id, n.auth_id into v_kt from nguoi_dung n where n.hoat_dong and n.auth_id is not null and co_quyen_cua(n.id, 'xep_lich_truc')
   order by n.ho_ten limit 1;
  select n.id, n.ho_ten into v_nv from nguoi_dung n where n.hoat_dong and n.khong_truc and n.auth_id is not null order by n.ho_ten limit 1;
  begin
    if v_kt.id is not null then
      perform set_config('request.jwt.claims', jsonb_build_object('sub', v_kt.auth_id, 'role', 'authenticated')::text, true);
      set local role authenticated;
      if not duoc_xep() then raise exception '2.23.2 lỗi: người có quyền xếp lịch trực không xếp được'; end if;
      perform luu_lich_truc(v_ngay, v_ngay, jsonb_build_array(
        jsonb_build_object('ngay', v_ngay, 'vi_tri_id', v_tc, 'thu_tu', 0, 'ten_ngoai', ' Sương '))
        || case when v_nv.id is not null then jsonb_build_array(jsonb_build_object('ngay', v_ngay, 'vi_tri_id', v_bc, 'thu_tu', 0, 'nguoi_id', v_nv.id)) else '[]'::jsonb end);
      if (lich_truc_phu(v_ngay, v_ngay) -> 'ngoai' -> 0 ->> 'ten') is distinct from 'Sương' then raise exception '2.23.2 lỗi: không đọc lại được người ngoài danh sách'; end if;
      if v_nv.id is not null and not exists (select 1 from lich_truc where ngay = v_ngay and vi_tri_id = v_bc and nguoi_id = v_nv.id) then
        raise exception '2.23.2 lỗi: trực báo cáo không xếp được người làm hành chính'; end if;
      v_ok := false;
      begin perform luu_lich_truc(v_ngay, v_ngay, jsonb_build_array(jsonb_build_object('ngay', v_ngay, 'vi_tri_id', v_bc, 'thu_tu', 0, 'ten_ngoai', 'Ai đó')));
      exception when others then v_ok := sqlerrm = 'Chỉ ô CBVC làm ngày ghi được người ngoài danh sách'; end;
      if not v_ok then raise exception '2.23.2 lỗi: ô không phải CBVC làm ngày vẫn ghi được người ngoài'; end if;
      if v_nv.id is not null then
        v_ok := false;
        begin perform luu_lich_truc(v_ngay, v_ngay, jsonb_build_array(jsonb_build_object('ngay', v_ngay, 'vi_tri_id', (select id from vi_tri_truc where ma = 'noi'), 'thu_tu', 0, 'nguoi_id', v_nv.id)));
        exception when others then v_ok := sqlerrm like '% không tham gia trực, không xếp ca được'; end;
        if not v_ok then raise exception '2.23.2 lỗi: ca trực thường xếp được người không tham gia trực'; end if;
      end if;
      perform luu_lich_truc(v_ngay, v_ngay, '[]'::jsonb);
      if jsonb_array_length(lich_truc_phu(v_ngay, v_ngay) -> 'ngoai') > 0 then raise exception '2.23.2 lỗi: lưu kỳ không xóa người ngoài danh sách cũ'; end if;
      v_ok := false;
      begin perform 1 from lich_truc_ngoai limit 1; exception when insufficient_privilege then v_ok := true; end;
      if not v_ok then raise exception '2.23.2 lỗi: đọc thẳng được bảng lich_truc_ngoai'; end if;
      reset role;
    end if;
    -- Ngày lễ: Viện phí tính công lễ (bỏ công riêng thứ 7, chủ nhật); trực báo cáo không ra ký hiệu.
    insert into dm_ngay_le(ngay, ten) values (date '2026-12-05', 'Thử 2.23.2') on conflict do nothing;   -- 05/12/2026 là thứ 7
    select b.id into v_bang from bang_cong b join lich_truc l on l.ngay = date '2026-12-05' and l.vi_tri_id = v_vp
      join nguoi_dung n on n.id = l.nguoi_id and coalesce((select c.khoa_cham_cong_id from cham_cong_nguoi c where c.nguoi_id = n.id), n.khoa_phong_id) = b.khoa_phong_id
     where b.thang = date '2026-12-01' and b.trang_thai = 'dang_cham' limit 1;
    if v_bang is not null then
      perform tinh_bang_cong(v_bang);
      if exists (select 1 from bang_cong_o o join lich_truc l on l.nguoi_id = o.nguoi_id and l.ngay = o.ngay and l.vi_tri_id = v_vp
                  where o.bang_cong_id = v_bang and o.ngay = date '2026-12-05' and o.nguon = 'tu_dong' and o.cong_rieng is not null) then
        raise exception '2.23.2 lỗi: Viện phí ngày lễ còn số công riêng'; end if;
    end if;
    select count(*) into v_n from bang_cong_o o join lich_truc l on l.nguoi_id = o.nguoi_id and l.ngay = o.ngay and l.vi_tri_id = v_bc
     where o.nguon = 'tu_dong' and o.ky_hieu_ma is not null and extract(isodow from o.ngay) > 5;
    if v_n > 0 then raise exception '2.23.2 lỗi: trực báo cáo ra ký hiệu công'; end if;
    raise exception using errcode = 'KT001', message = 'ok';
  exception when sqlstate 'KT001' then null;
  end;
  raise notice '2.23.2 Phần 6: đạt%', case when v_kt.id is null then ' (không có người xếp lịch để thử lưu)' else '' end;
end $t$;

-- ===== HOÀN TÁC (chạy tay: psql -1 -v ON_ERROR_STOP=1) =====
-- do $h$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2232 loop execute r.dinh_nghia; end loop;
-- end $h$;
-- drop function public.lich_truc_phu(date, date);
-- drop table public.lich_truc_ngoai;
-- delete from public.lich_truc where vi_tri_id in (select id from public.vi_tri_truc where ma in ('tuoi_cay', 'phat_thuoc', 'hap_say', 'truc_bao_cao'));
-- delete from public.dm_ca_cong where vi_tri_id in (select id from public.vi_tri_truc where ma in ('tuoi_cay', 'phat_thuoc', 'hap_say', 'truc_bao_cao'));
-- delete from public.vi_tri_truc where ma in ('tuoi_cay', 'phat_thuoc', 'hap_say', 'truc_bao_cao');
-- alter table public.vi_tri_truc drop constraint vi_tri_truc_nhom_check;
-- alter table public.vi_tri_truc add constraint vi_tri_truc_nhom_check check (nhom = any (array['truc'::text, 'cbvc'::text]));
-- do $r$ declare r record; begin for r in select id from public.bang_cong where thang = date '2026-12-01' and trang_thai = 'dang_cham' loop perform public.tinh_bang_cong(r.id); end loop; end $r$;
-- drop table public.sao_luu_ham_2232;

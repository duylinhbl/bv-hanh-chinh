-- 2.22.0: Kiểm nhập liệu ở máy chủ cho 9 chỗ còn hở (rà toàn app 26/12/2026, anh Linh chốt "Làm cả 9").
-- Giao diện vẫn kiểm trước cho nhanh; máy chủ là chốt chặn cuối, gọi thẳng API cũng không vượt được.
--   1. Vật tư: khoa chỉ lập và gửi đơn; duyệt, trả lại là việc của phòng TCHC. Khoa không đổi kỳ, khoa/phòng của đơn.
--   2. Thông báo: bỏ quyền ghi thẳng bảng thông báo và người nhận; tin chỉ đi qua hàm phát (duyệt, phạm vi khoa).
--   3. Lịch trực: không xếp ca (từ hôm nay tới 1 năm tới) cho người đang nghỉ phép đã duyệt, đã nghỉ việc, không tham gia trực.
--   4. Kỳ lịch trực: không cho hai kỳ chồng ngày.
--   5. Lịch công tác: giờ kết thúc phải sau giờ bắt đầu (ngày đã qua: giao diện hỏi lại, không chặn).
--   6. Giao việc: bắt buộc hạn, hạn chưa qua; dời hạn không về ngày đã qua.
--   7. Làm thêm giờ: không ghi vào ngày nghỉ phép đã duyệt (ngày có ca trực: giao diện hỏi lại). Bảng công gửi kèm ngày nghỉ.
--   8. Người dùng: câu báo số điện thoại khớp máy chủ (10 chữ số, bắt đầu bằng 0) — chỉ sửa ở giao diện.
--   9. Mã nhân viên không trùng.
-- Các chốt chỉ chặn khi có người đăng nhập (hàm hệ thống, lịch chạy đêm, đồng bộ lịch không bị chặn).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.22.0_kiem_nhap_lieu.sql (sau 2.21.0). HOÀN TÁC ở cuối tệp.

-- ===== Phần 0: đối chiếu =====
do $k$
declare v_la text[]; v_t text;
begin
  if to_regclass('public.sao_luu_ham_2220') is not null then raise exception 'Đã có sao_luu_ham_2220: tệp này đã chạy rồi'; end if;
  if to_regclass('public.dm_khoa_ky_hieu') is null then raise exception 'Chưa chạy 2.21.0. Dừng lại'; end if;
  if to_regprocedure('public.bang_cong_kiem(uuid)') is null then raise exception 'Thiếu hàm bang_cong_kiem (2.21.0). Dừng lại'; end if;
  if to_regprocedure('public.giao_viec(uuid,text,text,uuid,timestamp with time zone,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])') is null then
    raise exception 'Thiếu hàm giao_viec bản 13 tham số. Dừng lại'; end if;
  if to_regprocedure('public.la_tchc()') is null or to_regprocedure('public.nd_hien_tai()') is null then
    raise exception 'Thiếu hàm la_tchc hoặc nd_hien_tai. Dừng lại'; end if;
  foreach v_t in array array['vpp_dang_ky','lich_truc','lich_truc_ky','lich_cong_tac','viec','bang_cong_lam_them','don_nghi','thong_bao','thong_bao_nguoi_nhan'] loop
    if to_regclass('public.' || v_t) is null then raise exception 'Thiếu bảng %. Dừng lại', v_t; end if;
  end loop;
  -- Bỏ quyền ghi thẳng thông báo: mọi hàm ghi thông báo phải chạy quyền chủ (security definer), không thì hàm đó hỏng.
  select array_agg(p.proname::text order by p.proname) into v_la from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind = 'f' and not p.prosecdef
     and pg_get_functiondef(p.oid) ~* 'insert\s+into\s+(public\.)?thong_bao(_nguoi_nhan)?\M';
  if v_la is not null then raise exception 'Hàm % ghi thông báo bằng quyền người gọi. Dừng lại', v_la; end if;
  -- Ứng dụng không còn ghi thẳng: dữ liệu hiện có phải sạch thì mới chốt được.
  if exists (select 1 from nguoi_dung where coalesce(btrim(ma_nv), '') <> '' group by upper(btrim(ma_nv)) having count(*) > 1) then
    raise exception 'Đang có mã nhân viên trùng. Sửa trước rồi chạy lại'; end if;
  if exists (select 1 from lich_truc_ky a join lich_truc_ky b on a.id < b.id and a.tu_ngay <= b.den_ngay and b.tu_ngay <= a.den_ngay) then
    raise exception 'Đang có kỳ lịch trực chồng ngày. Sửa trước rồi chạy lại'; end if;
end $k$;

create table public.sao_luu_ham_2220 (ham text primary key, dinh_nghia text not null, luc timestamptz not null default now());
alter table public.sao_luu_ham_2220 enable row level security;
revoke all on public.sao_luu_ham_2220 from public, anon, authenticated;
insert into public.sao_luu_ham_2220(ham, dinh_nghia)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('bang_cong_kiem', 'giao_viec');
-- Chính sách bỏ đi cũng giữ lại để hoàn tác đúng như cũ.
create table public.sao_luu_cs_2220 (bang text not null, ten text not null, lenh text not null, vai text not null,
  dieu_kien text, kiem_ghi text, primary key (bang, ten));
alter table public.sao_luu_cs_2220 enable row level security;
revoke all on public.sao_luu_cs_2220 from public, anon, authenticated;
insert into public.sao_luu_cs_2220
select tablename, policyname, cmd, array_to_string(roles, ','), qual, with_check from pg_policies
 where schemaname = 'public' and ((tablename = 'thong_bao' and policyname = 'tb_them') or (tablename = 'thong_bao_nguoi_nhan' and policyname = 'tbnn_them'));

create function pg_temp._thay(p_ham regprocedure, p_cu text, p_moi text) returns void language plpgsql as $t$
declare d text := pg_get_functiondef(p_ham); n int;
begin
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception 'Hàm %: chỗ cần thay xuất hiện % lần (cần 1): %', p_ham, n, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $t$;

-- Người đang đăng nhập (null: hàm hệ thống, lịch chạy đêm, đồng bộ)
create function public.nguoi_goi() returns uuid language sql stable security definer set search_path to 'public' as $f$
  select id from nd_hien_tai()
$f$;
revoke all on function public.nguoi_goi() from public, anon, authenticated;

-- ===== 1. Vật tư: khoa chỉ lập, gửi đơn =====
create function public.vpp_dk_loi(p_cu public.vpp_dang_ky, p_moi public.vpp_dang_ky, p_tchc boolean)
returns text language sql immutable set search_path to 'public' as $f$
  select case
    when p_tchc then null
    when p_cu.id is null then case when p_moi.trang_thai <> 'nhap' then 'Đơn mới lập phải ở trạng thái nháp' end
    when p_moi.ky_id is distinct from p_cu.ky_id or p_moi.khoa_phong_id is distinct from p_cu.khoa_phong_id
      then 'Không đổi được kỳ hoặc khoa/phòng của đơn'
    when p_moi.trang_thai is distinct from p_cu.trang_thai and p_moi.trang_thai not in ('nhap', 'da_gui')
      then 'Chỉ phòng Tổ chức Hành chính duyệt hoặc trả lại đơn'
    else null end
$f$;
create function public.tg_vpp_dk_kiem() returns trigger language plpgsql set search_path to 'public' as $f$
declare v_loi text;
begin
  if nguoi_goi() is null then return new; end if;
  v_loi := vpp_dk_loi(case when tg_op = 'UPDATE' then old end, new, la_tchc());
  if v_loi is not null then raise exception '%', v_loi using errcode = '42501'; end if;
  return new;
end $f$;
create trigger vpp_dk_kiem before insert or update on public.vpp_dang_ky for each row execute function public.tg_vpp_dk_kiem();

-- ===== 2. Thông báo: chỉ qua hàm phát =====
drop policy tb_them on public.thong_bao;
drop policy tbnn_them on public.thong_bao_nguoi_nhan;

-- ===== 3. Lịch trực: không xếp ca cho người nghỉ phép, nghỉ việc, không tham gia trực =====
create function public.lich_truc_nguoi_loi(p_nguoi uuid, p_ngay date)
returns text language sql stable security definer set search_path to 'public' as $f$
  select case
    -- Chỉ kiểm từ hôm nay tới 1 năm tới: ngày đã qua có khóa riêng (2.21.0); kiem_thu dùng ca thử ngày +700 (A16).
    when p_nguoi is null or p_ngay < (now() at time zone 'Asia/Ho_Chi_Minh')::date
      or p_ngay > (now() at time zone 'Asia/Ho_Chi_Minh')::date + 366 then null
    when not n.hoat_dong then n.ho_ten || ' đã nghỉ việc, không xếp ca được'
    when n.khong_truc then n.ho_ten || ' không tham gia trực, không xếp ca được'
    when exists (select 1 from don_nghi d where d.nguoi_nghi = p_nguoi and d.trang_thai = 'da_duyet' and p_ngay between d.tu_ngay and d.den_ngay)
      then 'Ngày ' || to_char(p_ngay, 'DD/MM') || ': ' || n.ho_ten || ' nghỉ phép, không xếp ca được'
    else null end
  from nguoi_dung n where n.id = p_nguoi
$f$;
revoke all on function public.lich_truc_nguoi_loi(uuid, date) from public, anon, authenticated;
create function public.tg_lich_truc_kiem_nguoi() returns trigger language plpgsql set search_path to 'public' as $f$
declare v_loi text;
begin
  if nguoi_goi() is null then return new; end if;
  if tg_op = 'UPDATE' and new.nguoi_id is not distinct from old.nguoi_id and new.ngay = old.ngay then return new; end if;
  v_loi := lich_truc_nguoi_loi(new.nguoi_id, new.ngay);
  if v_loi is not null then raise exception '%', v_loi; end if;
  return new;
end $f$;
create trigger lich_truc_kiem_nguoi before insert or update on public.lich_truc for each row execute function public.tg_lich_truc_kiem_nguoi();

-- ===== 4. Kỳ lịch trực không chồng ngày =====
create function public.tg_lich_truc_ky_chong() returns trigger language plpgsql set search_path to 'public' as $f$
declare v_k lich_truc_ky%rowtype;
begin
  if nguoi_goi() is null then return new; end if;
  if tg_op = 'UPDATE' and new.tu_ngay = old.tu_ngay and new.den_ngay = old.den_ngay then return new; end if;
  if new.den_ngay < new.tu_ngay then raise exception 'Đến ngày phải sau từ ngày'; end if;
  select * into v_k from lich_truc_ky k where k.id <> new.id and k.tu_ngay <= new.den_ngay and new.tu_ngay <= k.den_ngay order by k.tu_ngay limit 1;
  if found then raise exception 'Đã có kỳ lịch % – % trùng các ngày này', to_char(v_k.tu_ngay, 'DD/MM/YYYY'), to_char(v_k.den_ngay, 'DD/MM/YYYY'); end if;
  return new;
end $f$;
create trigger lich_truc_ky_chong before insert or update on public.lich_truc_ky for each row execute function public.tg_lich_truc_ky_chong();

-- ===== 5. Lịch công tác: giờ kết thúc sau giờ bắt đầu =====
create function public.tg_lich_cong_tac_gio() returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if nguoi_goi() is null then return new; end if;
  if tg_op = 'UPDATE' and new.gio_bd is not distinct from old.gio_bd and new.gio_kt is not distinct from old.gio_kt then return new; end if;
  if new.gio_bd is not null and new.gio_kt is not null and new.gio_kt <= new.gio_bd then
    raise exception 'Giờ kết thúc phải sau giờ bắt đầu'; end if;
  return new;
end $f$;
create trigger lich_cong_tac_gio before insert or update on public.lich_cong_tac for each row execute function public.tg_lich_cong_tac_gio();

-- ===== 6. Giao việc: bắt buộc hạn, hạn chưa qua =====
select pg_temp._thay('public.giao_viec(uuid,text,text,uuid,timestamp with time zone,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])'::regprocedure,
  $s$if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;$s$,
  $s$if coalesce(btrim(p_tieu_de), '') = '' then raise exception 'Nhập tên việc'; end if;
  if p_han is null then raise exception 'Chọn hạn hoàn thành'; end if;$s$);
-- Hạn đã qua (cho chậm 10 phút vì giờ máy người dùng): chặn khi giao mới hoặc khi đổi hạn.
create function public.tg_viec_han() returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if nguoi_goi() is null or new.han is null then return new; end if;
  if tg_op = 'UPDATE' and new.han is not distinct from old.han then return new; end if;
  if new.han < now() - interval '10 minutes' then
    raise exception '%', case when tg_op = 'INSERT' then 'Hạn hoàn thành đã qua' else 'Hạn mới đã qua. Chọn hạn khác' end; end if;
  return new;
end $f$;
create trigger viec_han before insert or update on public.viec for each row execute function public.tg_viec_han();

-- ===== 7. Làm thêm giờ: không ghi vào ngày nghỉ phép =====
create function public.tg_lam_them_nghi() returns trigger language plpgsql set search_path to 'public' as $f$
declare v_ten text;
begin
  if nguoi_goi() is null or coalesce(new.so_gio, 0) <= 0 then return new; end if;
  if exists (select 1 from don_nghi d where d.nguoi_nghi = new.nguoi_id and d.trang_thai = 'da_duyet' and new.ngay between d.tu_ngay and d.den_ngay) then
    select ho_ten into v_ten from nguoi_dung where id = new.nguoi_id;
    raise exception 'Ngày % % nghỉ phép, không ghi làm thêm giờ', to_char(new.ngay, 'DD/MM'), v_ten; end if;
  return new;
end $f$;
create trigger lam_them_nghi before insert or update on public.bang_cong_lam_them for each row execute function public.tg_lam_them_nghi();
-- Bảng công gửi kèm ngày nghỉ phép đã duyệt của người trong bảng (giao diện hỏi lại, chặn trước khi gửi).
select pg_temp._thay('public.bang_cong_kiem(uuid)'::regprocedure,
  $s$'lech', coalesce($s$,
  $s$'nghi', coalesce((select jsonb_agg(distinct jsonb_build_object('n', d.nguoi_nghi, 'd', g::date))
               from don_nghi d cross join generate_series(greatest(d.tu_ngay, v_b.thang), least(d.den_ngay, v_den), interval '1 day') g
              where d.trang_thai = 'da_duyet' and d.tu_ngay <= v_den and d.den_ngay >= v_b.thang
                and (khoa_cham_cong(d.nguoi_nghi) = v_b.khoa_phong_id or exists (select 1 from bang_cong_o o where o.bang_cong_id = p_bang and o.nguoi_id = d.nguoi_nghi))), '[]'::jsonb),
    'lech', coalesce($s$);

-- ===== 9. Mã nhân viên không trùng =====
create unique index nguoi_dung_ma_nv_uq on public.nguoi_dung (upper(btrim(ma_nv))) where coalesce(btrim(ma_nv), '') <> '';

-- ===== Phần 4: tự kiểm (chỉ đọc; phần thử ghi chạy trong khối rồi lùi) =====
do $k$
declare v vpp_dang_ky; m vpp_dang_ky; v_n uuid; v_ngay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  -- Vật tư
  v.id := gen_random_uuid(); v.ky_id := gen_random_uuid(); v.khoa_phong_id := gen_random_uuid(); v.trang_thai := 'nhap';
  assert vpp_dk_loi(null, v, false) is null, 'khoa lập đơn nháp được';
  m := v; m.trang_thai := 'da_duyet';
  assert vpp_dk_loi(null, m, false) is not null, 'khoa không lập đơn đã duyệt';
  m := v; m.trang_thai := 'da_gui';
  assert vpp_dk_loi(v, m, false) is null, 'khoa gửi đơn được';
  m := v; m.trang_thai := 'da_duyet';
  assert vpp_dk_loi(v, m, false) like 'Chỉ phòng Tổ chức Hành chính%', 'khoa không tự duyệt';
  assert vpp_dk_loi(v, m, true) is null, 'phòng TCHC duyệt được';
  m := v; m.ky_id := gen_random_uuid();
  assert vpp_dk_loi(v, m, false) like 'Không đổi được kỳ%', 'khoa không đổi kỳ';
  -- Thông báo
  assert not exists (select 1 from pg_policies where schemaname = 'public' and cmd = 'INSERT' and tablename in ('thong_bao', 'thong_bao_nguoi_nhan')),
    'không còn quyền ghi thẳng thông báo';
  -- Lịch trực
  select id into v_n from nguoi_dung where not hoat_dong limit 1;
  if v_n is not null then assert lich_truc_nguoi_loi(v_n, v_ngay) like '%đã nghỉ việc%', 'người nghỉ việc không xếp ca'; end if;
  select id into v_n from nguoi_dung where hoat_dong and khong_truc limit 1;
  if v_n is not null then assert lich_truc_nguoi_loi(v_n, v_ngay) like '%không tham gia trực%', 'người không trực không xếp ca';
    assert lich_truc_nguoi_loi(v_n, v_ngay - 1) is null, 'ngày đã qua không kiểm (đã khóa riêng)';
    assert lich_truc_nguoi_loi(v_n, v_ngay + 700) is null, 'ca thử của kiem_thu (ngày +700) không kiểm'; end if;
  select d.nguoi_nghi into v_n from don_nghi d join nguoi_dung n on n.id = d.nguoi_nghi and n.hoat_dong and not n.khong_truc
   where d.trang_thai = 'da_duyet' and d.den_ngay >= v_ngay limit 1;
  if v_n is not null then
    assert lich_truc_nguoi_loi(v_n, (select greatest(tu_ngay, v_ngay) from don_nghi where nguoi_nghi = v_n and trang_thai = 'da_duyet' and den_ngay >= v_ngay order by tu_ngay limit 1)) like '%nghỉ phép%',
      'người nghỉ phép không xếp ca'; end if;
  assert not exists (select 1 from lich_truc where ngay >= v_ngay and lich_truc_nguoi_loi(nguoi_id, ngay) is not null), 'lịch hiện tại không có ca nào vướng';
  -- Bảng công gửi kèm ngày nghỉ
  assert (select bool_and(bang_cong_kiem(id) ? 'nghi') from bang_cong where thang = date_trunc('month', v_ngay)::date) is not false, 'bảng công có ngày nghỉ';
  assert pg_get_functiondef('public.giao_viec(uuid,text,text,uuid,timestamp with time zone,smallint,bigint,text,jsonb,text,text,uuid[],uuid[])'::regprocedure) like '%Chọn hạn hoàn thành%', 'giao việc bắt hạn';
  assert (select count(*) from pg_trigger where tgname in ('vpp_dk_kiem', 'lich_truc_kiem_nguoi', 'lich_truc_ky_chong', 'lich_cong_tac_gio', 'viec_han', 'lam_them_nghi')) = 6, 'đủ 6 chốt';
  raise notice '2.22.0 Phần 4: đạt';
end $k$;

-- ===== HOÀN TÁC (chạy tay: psql -1 -v ON_ERROR_STOP=1) =====
-- do $h$ declare r record; begin
--   for r in select * from public.sao_luu_ham_2220 loop execute r.dinh_nghia; end loop;
--   for r in select * from public.sao_luu_cs_2220 loop
--     execute format('create policy %I on public.%I for %s to %s with check (%s)', r.ten, r.bang, r.lenh, r.vai, r.kiem_ghi); end loop; end $h$;
-- drop trigger vpp_dk_kiem on public.vpp_dang_ky; drop trigger lich_truc_kiem_nguoi on public.lich_truc;
-- drop trigger lich_truc_ky_chong on public.lich_truc_ky; drop trigger lich_cong_tac_gio on public.lich_cong_tac;
-- drop trigger viec_han on public.viec; drop trigger lam_them_nghi on public.bang_cong_lam_them;
-- drop function public.tg_vpp_dk_kiem(); drop function public.vpp_dk_loi(public.vpp_dang_ky, public.vpp_dang_ky, boolean);
-- drop function public.tg_lich_truc_kiem_nguoi(); drop function public.lich_truc_nguoi_loi(uuid, date);
-- drop function public.tg_lich_truc_ky_chong(); drop function public.tg_lich_cong_tac_gio(); drop function public.tg_viec_han();
-- drop function public.tg_lam_them_nghi(); drop function public.nguoi_goi();
-- drop index public.nguoi_dung_ma_nv_uq;
-- drop table public.sao_luu_ham_2220; drop table public.sao_luu_cs_2220;

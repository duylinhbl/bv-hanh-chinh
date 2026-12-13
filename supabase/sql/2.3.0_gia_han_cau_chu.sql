-- 2.3.0 (14/12/2026): xin gia hạn việc + câu chữ thông báo theo văn phong hành chính.
-- Áp theo 3 phần, mỗi phần một migration: (1) sao lưu hàm, (2) bảng + hàm gia hạn, (3) đổi câu chữ trong hàm.
-- Quy ước: docs/QUY_UOC.md (bảng số ít, khóa uuid, *_luc, trang_thai có check, hàm p_/v_).

-- ===== 1. SAO LƯU định nghĩa các hàm sẽ thay (để quay lại nguyên văn) =====
create table if not exists sao_luu_ham_230 as
  select p.proname::text ten_ham, pg_get_functiondef(p.oid) dinh_nghia, now() luc
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in (
     'viec_mo','viec_ds','kiem_thu','nhac_viec','nhac_qua_han_tong_hop','nhac_lich_ct','nhac_vat_tu',
     'tg_push_viec','tg_viec_da_nhan','tg_push_thong_bao','tg_vpp_bao_vuot','vpp_da_nhan_hang','kiem_thu_va_bao',
     'tg_viec_phoi_hop','viec_cot_bi_chan','luu_lich_truc','bao_dieu_chinh_truc','cong_bo_lich_truc','xoa_ky_truc',
     'nhac_truc','tao_doi_truc','doc_thong_bao','duyet_doi_truc','tra_loi_doi_b','vpp_them_mon');
revoke all on sao_luu_ham_230 from anon, authenticated;
alter table sao_luu_ham_230 enable row level security;

-- ===== 2. XIN GIA HẠN =====
-- Người chủ trì (nguoi_nhan) đề nghị dời hạn kèm lý do; người giao đồng ý (hạn đổi ngay) hoặc không đồng ý (kèm ý kiến).
-- Mỗi việc chỉ 1 đề nghị chờ duyệt. Bảng chỉ cho đọc; ghi qua 3 hàm dưới (kiểm quyền ở máy chủ, không tin máy người dùng).
create table if not exists viec_gia_han (
  id          uuid primary key default gen_random_uuid(),
  viec_id     uuid not null references viec(id) on delete cascade,
  nguoi_xin   uuid not null references nguoi_dung(id),
  han_cu      timestamptz,
  han_de_nghi timestamptz not null,
  ly_do       text not null check (length(btrim(ly_do)) between 1 and 500),
  trang_thai  text not null default 'cho_duyet' check (trang_thai in ('cho_duyet','dong_y','tu_choi','huy')),
  nguoi_duyet uuid references nguoi_dung(id),
  y_kien      text check (y_kien is null or length(y_kien) <= 500),
  tao_luc     timestamptz not null default now(),
  duyet_luc   timestamptz
);
comment on table viec_gia_han is 'Đề nghị gia hạn việc: người chủ trì xin, người giao duyệt (2.3.0)';
create index if not exists viec_gia_han_viec_idx on viec_gia_han(viec_id);
create unique index if not exists viec_gia_han_cho_uq on viec_gia_han(viec_id) where trang_thai = 'cho_duyet';
alter table viec_gia_han enable row level security;
revoke all on viec_gia_han from anon, authenticated;
grant select on viec_gia_han to authenticated;
drop policy if exists viec_gia_han_xem on viec_gia_han;
-- Ai xem được việc (giao / chủ trì / phối hợp, theo RLS của viec) thì xem được đề nghị gia hạn của việc đó.
create policy viec_gia_han_xem on viec_gia_han for select to authenticated
  using (exists (select 1 from viec v where v.id = viec_gia_han.viec_id));

create or replace function _gio_vn(p_luc timestamptz) returns text
  language sql immutable set search_path to 'public' as $$
  select to_char(p_luc at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY') $$;
revoke all on function _gio_vn(timestamptz) from public, anon;
grant execute on function _gio_vn(timestamptz) to authenticated;

create or replace function viec_xin_gia_han(p_viec_id uuid, p_han_de_nghi timestamptz, p_ly_do text)
  returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_me uuid; v_viec viec%rowtype; v_id uuid; v_ten text;
begin
  select id, ho_ten into v_me, v_ten from nd_hien_tai();
  if v_me is null then raise exception 'Chưa đăng nhập'; end if;
  select * into v_viec from viec where id = p_viec_id for update;
  if not found then raise exception 'Không tìm thấy việc'; end if;
  if v_viec.nguoi_nhan <> v_me then raise exception 'Chỉ người chủ trì được đề nghị gia hạn'; end if;
  if v_viec.nguoi_giao = v_me then raise exception 'Việc tự giao: đổi hạn trực tiếp, không cần đề nghị'; end if;
  if v_viec.trang_thai::text in ('cho_xac_nhan','da_dong','huy') then
    raise exception 'Việc đã báo hoàn thành hoặc đã đóng, không gia hạn được'; end if;
  if v_viec.han is null then raise exception 'Việc chưa có hạn: đặt hạn trực tiếp'; end if;
  if p_han_de_nghi is null or p_han_de_nghi <= greatest(now(), v_viec.han) then
    raise exception 'Hạn đề nghị phải sau hạn hiện tại và sau thời điểm này'; end if;
  if length(btrim(coalesce(p_ly_do, ''))) = 0 then raise exception 'Nhập lý do gia hạn'; end if;
  if exists (select 1 from viec_gia_han where viec_id = p_viec_id and trang_thai = 'cho_duyet') then
    raise exception 'Việc này đã có đề nghị gia hạn đang chờ duyệt'; end if;
  insert into viec_gia_han(viec_id, nguoi_xin, han_cu, han_de_nghi, ly_do)
    values (p_viec_id, v_me, v_viec.han, p_han_de_nghi, left(btrim(p_ly_do), 500)) returning id into v_id;
  perform gui_push(array[v_viec.nguoi_giao], 'Đề nghị gia hạn: ' || left(v_viec.tieu_de, 80),
    coalesce(v_ten, 'Người chủ trì') || ' đề nghị gia hạn đến ' || _gio_vn(p_han_de_nghi) || '. Lý do: ' || left(btrim(p_ly_do), 120),
    './?v=' || p_viec_id, 'vg-' || p_viec_id);
  return v_id;
end $$;

create or replace function viec_huy_gia_han(p_id uuid)
  returns void language plpgsql security definer set search_path to 'public' as $$
declare v_me uuid; v_gh viec_gia_han%rowtype;
begin
  select id into v_me from nd_hien_tai();
  select * into v_gh from viec_gia_han where id = p_id for update;
  if not found then raise exception 'Không tìm thấy đề nghị gia hạn'; end if;
  if v_gh.nguoi_xin is distinct from v_me then raise exception 'Chỉ người đề nghị được rút đề nghị'; end if;
  if v_gh.trang_thai <> 'cho_duyet' then raise exception 'Đề nghị đã được xử lý'; end if;
  update viec_gia_han set trang_thai = 'huy', duyet_luc = now() where id = p_id;
end $$;

create or replace function viec_duyet_gia_han(p_id uuid, p_dong_y boolean, p_y_kien text)
  returns void language plpgsql security definer set search_path to 'public' as $$
declare v_me uuid; v_gh viec_gia_han%rowtype; v_viec viec%rowtype; v_y text := nullif(btrim(coalesce(p_y_kien, '')), '');
begin
  select id into v_me from nd_hien_tai();
  select * into v_gh from viec_gia_han where id = p_id for update;
  if not found then raise exception 'Không tìm thấy đề nghị gia hạn'; end if;
  if v_gh.trang_thai <> 'cho_duyet' then raise exception 'Đề nghị đã được xử lý'; end if;
  select * into v_viec from viec where id = v_gh.viec_id for update;
  if v_viec.nguoi_giao is distinct from v_me then raise exception 'Chỉ người giao việc được duyệt gia hạn'; end if;
  if v_viec.trang_thai::text in ('da_dong','huy') then raise exception 'Việc đã đóng, không gia hạn được'; end if;
  if p_dong_y is null then raise exception 'Chưa chọn đồng ý hay không đồng ý'; end if;
  if not p_dong_y and v_y is null then raise exception 'Nhập lý do không đồng ý'; end if;
  update viec_gia_han set trang_thai = case when p_dong_y then 'dong_y' else 'tu_choi' end,
         nguoi_duyet = v_me, y_kien = left(v_y, 500), duyet_luc = now() where id = p_id;
  if p_dong_y then
    update viec set han = v_gh.han_de_nghi where id = v_gh.viec_id;  -- người giao đổi hạn: viec_bao_ve_cot cho phép
  end if;
  perform gui_push(array[v_gh.nguoi_xin],
    case when p_dong_y then 'Đồng ý gia hạn: ' else 'Không đồng ý gia hạn: ' end || left(v_viec.tieu_de, 80),
    case when p_dong_y then 'Hạn mới: ' || _gio_vn(v_gh.han_de_nghi) else 'Ý kiến: ' || left(v_y, 120) end,
    './?v=' || v_gh.viec_id, 'vg-' || v_gh.viec_id);
end $$;

revoke all on function viec_xin_gia_han(uuid, timestamptz, text) from public, anon;
revoke all on function viec_huy_gia_han(uuid) from public, anon;
revoke all on function viec_duyet_gia_han(uuid, boolean, text) from public, anon;
grant execute on function viec_xin_gia_han(uuid, timestamptz, text) to authenticated;
grant execute on function viec_huy_gia_han(uuid) to authenticated;
grant execute on function viec_duyet_gia_han(uuid, boolean, text) to authenticated;

-- Mở việc: thêm 'gh' (các đề nghị gia hạn, mới nhất trước) trong cùng 1 lượt gọi.
create or replace function viec_mo(p_id uuid) returns jsonb
  language sql stable set search_path to 'public' as $$
  select jsonb_build_object(
    'viec', (select to_jsonb(v) from viec v where v.id = p_id),
    'cn', coalesce((select jsonb_agg(to_jsonb(c) order by c.gio_bam desc) from cap_nhat_hien_trang c where c.viec_id = p_id), '[]'::jsonb),
    'ph', coalesce((select jsonb_agg(p.nguoi_id) from viec_phoi_hop p where p.viec_id = p_id), '[]'::jsonb),
    'gh', coalesce((select jsonb_agg(to_jsonb(g) order by g.tao_luc desc) from viec_gia_han g where g.viec_id = p_id), '[]'::jsonb))
$$;

-- Danh sách việc: thêm 'gh' = id các việc đang có đề nghị gia hạn chờ duyệt (để gắn nhãn trên thẻ việc).
create or replace function viec_ds(p_pv text) returns jsonb
  language sql stable set search_path to 'public' as $$
  with toi as (select id from nd_hien_tai())
  select jsonb_build_object(
    'viec', coalesce((select jsonb_agg(to_jsonb(v) order by v.han nulls last, v.id) from (
        select * from viec where trang_thai <> 'huy'
          and (p_pv <> 'toi' or nguoi_nhan = (select id from toi))
        order by han nulls last limit 500) v), '[]'::jsonb),
    'ph', case when p_pv = 'toi' then coalesce((select jsonb_agg(to_jsonb(v)) from viec_phoi_hop p join viec v on v.id = p.viec_id
        where p.nguoi_id = (select id from toi)), '[]'::jsonb) else '[]'::jsonb end,
    'gh', coalesce((select jsonb_agg(g.viec_id) from viec_gia_han g where g.trang_thai = 'cho_duyet'), '[]'::jsonb))
$$;
create index if not exists viec_gia_han_nguoi_xin_idx on viec_gia_han(nguoi_xin);
create index if not exists viec_gia_han_nguoi_duyet_idx on viec_gia_han(nguoi_duyet);

-- ===== 3. CÂU CHỮ THÔNG BÁO / LỖI (bỏ biểu tượng cảm xúc, bỏ "bạn"/"app", văn phong hành chính) =====
-- Thay đúng từng chuỗi trong định nghĩa hàm hiện tại; chuỗi nào không còn thì dừng cả phần (không thay mò).
do $do$
declare r record; v_def text; v_oid oid;
begin
  for r in select * from (values
    ('nhac_viec', '''⏰ Còn ''', '''Còn '''),
    ('nhac_viec', '''⏰ Đến hạn: ''', '''Đến hạn: '''),
    ('nhac_viec', '''⚠️ Quá hạn ''', '''Quá hạn '''),
    ('nhac_viec', '''⚠️ Việc quá hạn: ''', '''Việc quá hạn: '''),
    ('nhac_viec', '''✔ Chờ anh/chị xác nhận hoàn thành: ''', '''Chờ xác nhận hoàn thành: '''),
    ('nhac_viec', '''📌 Hạn hôm nay: ''', '''Hạn hôm nay: '''),
    ('nhac_viec', '''📌 Hạn ngày mai: ''', '''Hạn ngày mai: '''),
    ('nhac_qua_han_tong_hop', '''📋 ''', ''''''),
    ('nhac_qua_han_tong_hop', ''' việc anh/chị giao đã quá hạn hơn 3 ngày''', ''' việc đã giao quá hạn trên 3 ngày'''),
    ('nhac_lich_ct', '''⏰ Còn 30 phút: ''', '''Còn 30 phút: '''),
    ('nhac_vat_tu', 'mục Tôi → Quản lý kỳ vật tư.', 'mục Tài khoản > Quản lý kỳ vật tư.'),
    ('nhac_vat_tu', '''📦 Còn ''', '''Còn '''),
    ('nhac_vat_tu', '''📦 Hôm nay hết hạn đăng ký vật tư ''', '''Hôm nay hết hạn đăng ký vật tư '''),
    ('nhac_vat_tu', '''📦 Kỳ vật tư ''', '''Kỳ vật tư '''),
    ('tg_push_viec', '''Giao bởi ''', '''Người giao: '''),
    ('tg_push_viec', '''Chờ bạn xác nhận: ''', '''Chờ xác nhận hoàn thành: '''),
    ('tg_viec_da_nhan', '''✋ ''', ''''''),
    ('tg_push_thong_bao', '''🔴 ''', '''[Khẩn] '''),
    ('tg_vpp_bao_vuot', '''📦 ''', ''''''),
    ('vpp_da_nhan_hang', '''📦 ''', ''''''),
    ('kiem_thu_va_bao', '''⚠ Kiểm thử hệ thống: ''', '''Kiểm thử hệ thống: '''),
    ('tg_viec_phoi_hop', '''. Giao bởi ''', '''. Người giao: '''),
    ('tg_viec_phoi_hop', 'ngoài khoa/phòng bạn phụ trách', 'ngoài khoa/phòng được phụ trách'),
    ('viec_cot_bi_chan', 'Chỉ người giao được dời hạn. Cần dời hạn thì nhắn người giao.', 'Chỉ người giao được đổi hạn. Cần thêm thời gian thì gửi đề nghị gia hạn.'),
    ('luu_lich_truc', 'Bạn không có quyền xếp lịch trực', 'Không có quyền xếp lịch trực'),
    ('luu_lich_truc', 'Lịch trực của bạn đã điều chỉnh (', 'Điều chỉnh lịch trực ('),
    ('luu_lich_truc', 'Mở mục Trực trong app để xem lại ca của bạn.', 'Xem chi tiết tại mục Trực.'),
    ('bao_dieu_chinh_truc', 'Lịch trực của bạn đã điều chỉnh (', 'Điều chỉnh lịch trực ('),
    ('bao_dieu_chinh_truc', 'Mở mục Trực trong app để xem lại ca của bạn.', 'Xem chi tiết tại mục Trực.'),
    ('cong_bo_lich_truc', 'Mở mục Trực trong app để xem ca của bạn.', 'Xem chi tiết tại mục Trực.'),
    ('xoa_ky_truc', 'Bạn không có quyền xếp lịch trực', 'Không có quyền xếp lịch trực'),
    ('nhac_truc', 'Ngày mai bạn có ca trực', 'Lịch trực ngày mai'),
    ('nhac_truc', 'Hôm nay bạn có ca trực', 'Lịch trực hôm nay'),
    ('tao_doi_truc', 'Bạn không có ca trực này', 'Không tìm thấy ca trực của người đề nghị'),
    ('tao_doi_truc', ''' muốn ''||case when p_ngay_b is null then ''nhờ bạn trực thay ca ''', ''' đề nghị ''||case when p_ngay_b is null then ''trực thay ca '''),
    ('tao_doi_truc', ''' của bạn''', ''' của anh/chị'''),
    ('tao_doi_truc', 'Mở mục Trực → Đổi trực để trả lời.', 'Trả lời tại mục Trực > Đổi trực.'),
    ('doc_thong_bao', 'Bạn không có trong danh sách nhận thông báo này', 'Tài khoản không có trong danh sách nhận thông báo này'),
    ('duyet_doi_truc', 'Bạn không có phần duyệt yêu cầu này', 'Không có quyền duyệt yêu cầu này'),
    ('tra_loi_doi_b', 'Yêu cầu không còn ở bước chờ bạn trả lời', 'Yêu cầu không còn ở bước chờ trả lời'),
    ('vpp_them_mon', ''' — ''', ''': ''')
  ) t(ten_ham, cu, moi) loop
    select p.oid into strict v_oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = r.ten_ham;
    v_def := pg_get_functiondef(v_oid);
    if position(r.cu in v_def) = 0 then raise exception '2.3.0: không thấy chuỗi % trong %', r.cu, r.ten_ham; end if;
    execute replace(v_def, r.cu, r.moi);
  end loop;
end $do$;

-- ===== 4. KIỂM THỬ A15 trong kiem_thu(): chủ trì xin được, tự duyệt bị chặn, 2 đề nghị cùng chờ bị chặn,
-- người giao duyệt thì hạn đổi. Chạy thử rồi hoàn tác (KT001), như A14. Áp bằng migration v2_3_0d + v2_3_0e:
-- chèn khối A15 trước "return;" cuối hàm. Phần mạo danh chủ trì chạy trong khối con (KT002) để trả lại vai
-- trước khi mạo danh người giao (vai authenticated không gọi lại được _kt_vai).

-- HOÀN TÁC (chạy theo thứ tự):
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from sao_luu_ham_230 loop execute r.dinh_nghia; end loop; end $h$;
-- drop function if exists viec_xin_gia_han(uuid, timestamptz, text);
-- drop function if exists viec_huy_gia_han(uuid);
-- drop function if exists viec_duyet_gia_han(uuid, boolean, text);
-- drop function if exists _gio_vn(timestamptz);
-- drop table if exists viec_gia_han;   -- mất các đề nghị gia hạn đã tạo; hạn đã đổi trên viec vẫn giữ

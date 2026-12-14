-- 2.5.0 — Đổi trực: phòng KHTH duyệt, trưởng khoa / điều dưỡng trưởng / BGĐ chỉ nhận thông báo.
-- Anh Duy Linh 14/12/2026: "Chỉ thông báo cho trưởng khoa, đ d trưởng khoa, bgđ và ông khth sẽ đồng ý đổi lịch trực".
-- Lý do: quy trình cũ 5 bước (người kia → trưởng khoa → cả hai BGĐ → KHTH) nặng tới mức tài xế đổi ngoài app,
-- lịch công bố lệch thực tế. Tới ngày 14/12 bảng doi_truc chưa có dòng nào, nên bỏ bảng duyệt trung gian không mất dữ liệu.
--
-- Quy trình mới:
--   1. Người đề nghị (A) gửi đề nghị (tao_doi_truc)                 → cho_b, báo người kia (B).
--   2. B đồng ý (tra_loi_doi_b)                                    → cho_khth, báo người xếp lịch (phòng KHTH).
--   3. Phòng KHTH duyệt (khth_duyet_doi): đổi lịch_truc ngay, ghi nhật ký,
--      báo A và B, và THÔNG BÁO (không cần duyệt) cho trưởng khoa, điều dưỡng trưởng khoa của A và B, và Ban Giám đốc.
--   Người được duyệt: duoc_xep() = người có quyền xếp lịch (phòng KHTH) và quản trị (duyệt thay khi KHTH vắng).
--
-- Kèm theo:
--   - lich_truc chỉ còn ghi được qua các hàm máy chủ (luu_lich_truc, khth_duyet_doi, xoa_ky_truc) vốn đã kiểm quyền
--     và ghi nhật ký; bỏ 3 chính sách cho phép ghi thẳng bảng (app không dùng đường này từ v214).
--   - Câu chữ thông báo đổi trực theo văn phong hành chính (bỏ "của anh/chị", ký hiệu ⇄ →).
--   - kiem_thu A16: chạy thử trọn quy trình trên ca giả rồi hoàn tác.

-- ===== 0. SAO LƯU định nghĩa cũ =====
create table if not exists sao_luu_ham_250 as
  select p.proname::text ten_ham, pg_get_functiondef(p.oid) dinh_nghia, now() luc
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in (
     'tao_doi_truc','tra_loi_doi_b','duyet_doi_truc','khth_duyet_doi','huy_doi_truc',
     'la_nguoi_duyet_doi','lich_truc_mo','kiem_thu','kiem_thu_pq');
revoke all on sao_luu_ham_250 from anon, authenticated;
alter table sao_luu_ham_250 enable row level security;

-- ===== 1. MÔ TẢ MỘT LƯỢT ĐỔI (dùng chung cho mọi thông báo) =====
create or replace function mo_ta_doi_truc(t doi_truc) returns text
language sql stable security definer set search_path = public as $$
  select (select ho_ten from nguoi_dung where id = t.nguoi_a) || ': ca ' || mo_ta_ca(t.ngay_a, t.vt_a)
      || ' chuyển cho ' || (select ho_ten from nguoi_dung where id = t.nguoi_b) || '.'
      || case when t.ngay_b is null
              then E'\n' || (select ho_ten from nguoi_dung where id = t.nguoi_b) || ' trực thay, không trả ca.'
              else E'\n' || (select ho_ten from nguoi_dung where id = t.nguoi_b) || ': ca ' || mo_ta_ca(t.ngay_b, t.vt_b)
                   || ' chuyển cho ' || (select ho_ten from nguoi_dung where id = t.nguoi_a) || '.' end
      || coalesce(E'\nLý do: ' || nullif(trim(t.ly_do), ''), '')
$$;
revoke all on function mo_ta_doi_truc(doi_truc) from anon;

-- ===== 2. GỬI ĐỀ NGHỊ (logic giữ nguyên, sửa câu chữ) =====
create or replace function tao_doi_truc(p_ngay_a date, p_vt_a smallint, p_tt_a smallint, p_nguoi_b uuid,
                                        p_ngay_b date, p_vt_b smallint, p_tt_b smallint, p_ly_do text)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid; hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; id_ uuid; ten_a text; t doi_truc%rowtype;
begin
  select id, ho_ten into me, ten_a from nd_hien_tai();
  if me is null then raise exception 'Chưa đăng nhập'; end if;
  if p_nguoi_b = me then raise exception 'Không thể đổi với chính mình'; end if;
  if p_ngay_a <= hom then raise exception 'Chỉ đổi được ca từ ngày mai trở đi'; end if;
  if not exists(select 1 from lich_truc where ngay = p_ngay_a and vi_tri_id = p_vt_a and thu_tu = p_tt_a and nguoi_id = me) then
    raise exception 'Không tìm thấy ca trực của người đề nghị'; end if;
  if p_ngay_b is not null then
    if p_ngay_b <= hom then raise exception 'Ca của người được đề nghị đã qua'; end if;
    if not exists(select 1 from lich_truc where ngay = p_ngay_b and vi_tri_id = p_vt_b and thu_tu = p_tt_b and nguoi_id = p_nguoi_b) then
      raise exception 'Người được đề nghị không có ca đã chọn'; end if;
  else
    if exists(select 1 from nguoi_dung where id = p_nguoi_b and khong_truc) then raise exception 'Người này không tham gia trực'; end if;
  end if;
  if exists(select 1 from doi_truc where nguoi_a = me and ngay_a = p_ngay_a and vt_a = p_vt_a and tt_a = p_tt_a
            and trang_thai in ('cho_b','cho_khth')) then
    raise exception 'Ca này đang có đề nghị đổi chưa xử lý'; end if;
  insert into doi_truc(nguoi_a, ngay_a, vt_a, tt_a, nguoi_b, ngay_b, vt_b, tt_b, ly_do)
    values(me, p_ngay_a, p_vt_a, p_tt_a, p_nguoi_b, p_ngay_b, p_vt_b, p_tt_b, nullif(trim(p_ly_do), ''))
    returning * into t;
  id_ := t.id;
  perform gui_tb_noi_bo(array[p_nguoi_b], 'Đề nghị đổi trực từ ' || ten_a,
    mo_ta_doi_truc(t) || E'\nTrả lời tại mục Trực, phần Đổi trực.', true);
  return id_;
end $$;

-- ===== 3. NGƯỜI ĐƯỢC ĐỀ NGHỊ TRẢ LỜI → đồng ý thì chuyển thẳng phòng KHTH =====
create or replace function tra_loi_doi_b(p_id uuid, p_dong_y boolean, p_y_kien text default null)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid; t doi_truc%rowtype; ten_b text;
begin
  select id, ho_ten into me, ten_b from nd_hien_tai();
  select * into t from doi_truc where id = p_id for update;
  if not found or t.nguoi_b <> me or t.trang_thai <> 'cho_b' then raise exception 'Đề nghị không còn ở bước chờ trả lời'; end if;
  if not p_dong_y then
    update doi_truc set trang_thai = 'tu_choi', y_kien_tu_choi = ten_b || coalesce(': ' || nullif(trim(p_y_kien), ''), ' không đồng ý'),
           xong_luc = now() where id = p_id;
    perform gui_tb_noi_bo(array[t.nguoi_a], ten_b || ' không đồng ý đổi trực',
      coalesce('Ý kiến: ' || nullif(trim(p_y_kien), '') || E'\n', '') || 'Giữ nguyên ca ' || mo_ta_ca(t.ngay_a, t.vt_a) || '.');
    return;
  end if;
  update doi_truc set trang_thai = 'cho_khth' where id = p_id;
  perform gui_tb_noi_bo(array(select id from nguoi_dung where duoc_xep_lich and hoat_dong and id not in (t.nguoi_a, t.nguoi_b)),
    'Đề nghị đổi trực chờ phòng KHTH duyệt',
    mo_ta_doi_truc(t) || E'\nDuyệt tại mục Trực, phần Đổi trực.', true);
  perform gui_tb_noi_bo(array[t.nguoi_a], ten_b || ' đã đồng ý đổi trực', 'Đề nghị đang chờ phòng KHTH duyệt.');
end $$;

-- ===== 4. PHÒNG KHTH DUYỆT → đổi lịch, báo hai người, thông báo trưởng khoa / ĐD trưởng / BGĐ =====
create or replace function khth_duyet_doi(p_id uuid, p_dong_y boolean, p_y_kien text default null)
returns void language plpgsql security definer set search_path = public as $$
declare t doi_truc%rowtype; me uuid; ten_k text; ka uuid; kb uuid; nd text;
begin
  if not duoc_xep() then raise exception 'Chỉ phòng KHTH được duyệt đổi trực'; end if;
  select id, ho_ten into me, ten_k from nd_hien_tai();
  select * into t from doi_truc where id = p_id for update;
  if not found or t.trang_thai <> 'cho_khth' then raise exception 'Đề nghị không ở bước chờ phòng KHTH duyệt'; end if;
  if not p_dong_y then
    update doi_truc set trang_thai = 'tu_choi',
           y_kien_tu_choi = 'Phòng KHTH: ' || coalesce(nullif(trim(p_y_kien), ''), 'không đồng ý'), xong_luc = now() where id = p_id;
    perform gui_tb_noi_bo(array[t.nguoi_a, t.nguoi_b], 'Phòng KHTH không đồng ý đổi trực',
      coalesce('Ý kiến: ' || nullif(trim(p_y_kien), '') || E'\n', '') || 'Giữ nguyên lịch trực đã công bố.', true);
    return;
  end if;
  if not exists(select 1 from lich_truc where ngay = t.ngay_a and vi_tri_id = t.vt_a and thu_tu = t.tt_a and nguoi_id = t.nguoi_a) then
    raise exception 'Ca của người đề nghị đã thay đổi, không đổi được'; end if;
  if t.ngay_b is not null and not exists(select 1 from lich_truc where ngay = t.ngay_b and vi_tri_id = t.vt_b and thu_tu = t.tt_b and nguoi_id = t.nguoi_b) then
    raise exception 'Ca của người được đề nghị đã thay đổi, không đổi được'; end if;
  update lich_truc set nguoi_id = t.nguoi_b where ngay = t.ngay_a and vi_tri_id = t.vt_a and thu_tu = t.tt_a;
  if t.ngay_b is not null then
    update lich_truc set nguoi_id = t.nguoi_a where ngay = t.ngay_b and vi_tri_id = t.vt_b and thu_tu = t.tt_b;
  end if;
  update doi_truc set trang_thai = 'da_doi', xong_luc = now() where id = p_id;
  insert into nhat_ky_hoc(loai, nguoi_luu, du_lieu) values('doi_truc', me, to_jsonb(t) || jsonb_build_object('nguoi_duyet', me));
  nd := mo_ta_doi_truc(t);
  perform gui_tb_noi_bo(array[t.nguoi_a, t.nguoi_b], 'Đổi trực đã được duyệt',
    nd || E'\nPhòng KHTH duyệt: ' || ten_k || E'.\nLịch mới đã cập nhật tại mục Trực.', true);
  select khoa_phong_id into ka from nguoi_dung where id = t.nguoi_a;
  select khoa_phong_id into kb from nguoi_dung where id = t.nguoi_b;
  perform gui_tb_noi_bo(array(
      select n.id from nguoi_dung n
       where n.hoat_dong and n.id not in (t.nguoi_a, t.nguoi_b)
         and (n.vai_tro = 'bgd' or (n.vai_tro in ('truong_khoa','tchc') and n.khoa_phong_id in (ka, kb)))),
    'Thông báo đổi trực: ' || (select ho_ten from nguoi_dung where id = t.nguoi_a) || ' và ' || (select ho_ten from nguoi_dung where id = t.nguoi_b),
    nd || E'\nPhòng KHTH đã duyệt (' || ten_k || ').');
end $$;

-- ===== 5. HỦY (người đề nghị) — bỏ trạng thái cho_duyet =====
create or replace function huy_doi_truc(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid;
begin
  select id into me from nd_hien_tai();
  update doi_truc set trang_thai = 'huy', xong_luc = now() where id = p_id and nguoi_a = me and trang_thai in ('cho_b','cho_khth');
  if not found then raise exception 'Không hủy được đề nghị này'; end if;
end $$;

-- ===== 6. BỎ BƯỚC DUYỆT TRUNG GIAN (bảng rỗng tới 14/12) =====
drop function if exists duyet_doi_truc(uuid, boolean, text);
drop policy if exists dt_xem on doi_truc;
create policy dt_xem on doi_truc for select using (
  nguoi_a = (select id from nd_hien_tai()) or nguoi_b = (select id from nd_hien_tai())
  or duoc_xep() or coalesce((select la_quan_tri from nd_hien_tai()), false));
drop table if exists doi_truc_duyet;
drop function if exists la_nguoi_duyet_doi(uuid);
alter table doi_truc drop constraint if exists doi_truc_trang_thai_check;
alter table doi_truc add constraint doi_truc_trang_thai_check
  check (trang_thai in ('cho_b','cho_khth','da_doi','tu_choi','huy'));

-- Mở màn Lịch trực: bỏ khóa doi_duyet.
create or replace function lich_truc_mo(p_tu date) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'nguoi',   coalesce((select jsonb_agg(to_jsonb(x)) from ds_nguoi_truc() x), '[]'::jsonb),
    'vi_tri',  coalesce((select jsonb_agg(to_jsonb(v) order by v.id) from vi_tri_truc v), '[]'::jsonb),
    'cam',     coalesce((select jsonb_agg(jsonb_build_object('a', c.a, 'b', c.b)) from cam_truc_chung c), '[]'::jsonb),
    'duoc_xep', duoc_xep(),
    'nhom',    coalesce((select jsonb_agg(to_jsonb(n) order by n.thu_tu) from nhom_truc n), '[]'::jsonb),
    'mine',    coalesce((select jsonb_agg(jsonb_build_object('ngay', l.ngay, 'vi_tri_id', l.vi_tri_id, 'thu_tu', l.thu_tu) order by l.ngay)
                 from (select * from lich_truc where nguoi_id = (select id from nguoi_dung where auth_id = auth.uid() limit 1)
                       and ngay >= p_tu order by ngay limit 40) l), '[]'::jsonb),
    'ky',      coalesce((select jsonb_agg(to_jsonb(k) order by k.tu_ngay desc) from (select * from lich_truc_ky order by tu_ngay desc limit 12) k), '[]'::jsonb),
    'doi',     coalesce((select jsonb_agg(to_jsonb(d) order by d.tao_luc desc)
                 from (select * from doi_truc where tao_luc >= now() - interval '45 days' order by tao_luc desc limit 40) d), '[]'::jsonb))
$$;

-- ===== 7. LỊCH TRỰC CHỈ GHI QUA HÀM MÁY CHỦ (có kiểm quyền và nhật ký) =====
drop policy if exists lt_sua_d on lich_truc;
drop policy if exists lt_sua_i on lich_truc;
drop policy if exists lt_sua_u on lich_truc;

-- ===== 8. KIỂM THỬ =====
-- kiem_thu_pq P5: thay đúng chuỗi mô tả (không gõ lại thân hàm), như 2.4.0.
-- kiem_thu A16: chèn trước "return;" cuối hàm. Đóng vai bằng claims (không đổi role) để cả quy trình nằm trong
-- một khối, rồi raise KT001 để hoàn tác mọi thứ (ca giả, đề nghị, thông báo).
-- Áp bằng migration 2_5_0b (xem khối do $m$ trong lịch sử migration).
-- A16 lần chạy đầu 14/12: "OK: lịch đổi đúng, BGĐ nhận thông báo".

-- ===== 9. VÁ KÈM (migration 2_5_0c) =====
-- A2 báo đỏ: bảng sao lưu sao_luu_ham_231 (tạo ở 2.4.0) còn quyền ghi cho anon. Khoá lại như sao_luu_ham_230.
revoke all on sao_luu_ham_231 from anon, authenticated;
alter table sao_luu_ham_231 enable row level security;

-- HOÀN TÁC (chạy theo thứ tự):
-- create table doi_truc_duyet(... như v213) ; -- chỉ cần nếu muốn quay lại quy trình cũ
-- alter table doi_truc drop constraint doi_truc_trang_thai_check;
-- alter table doi_truc add constraint doi_truc_trang_thai_check check (trang_thai in ('cho_b','cho_duyet','cho_khth','da_doi','tu_choi','huy'));
-- do $h$ declare r record; begin
--   for r in select dinh_nghia from sao_luu_ham_250 loop execute r.dinh_nghia; end loop; end $h$;
-- create policy lt_sua_i on lich_truc for insert with check (duoc_xep());
-- create policy lt_sua_u on lich_truc for update using (duoc_xep()) with check (duoc_xep());
-- create policy lt_sua_d on lich_truc for delete using (duoc_xep());
-- drop function if exists mo_ta_doi_truc(doi_truc);

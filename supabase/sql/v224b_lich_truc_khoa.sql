-- v224b — Chỗ hổng 2 (rà quy trình 12/12): lịch trực ĐÃ CÔNG BỐ hoặc ĐÃ QUA vẫn lưu đè / xoá được,
-- việc báo người bị đổi ca do máy người dùng tự gọi riêng (bỏ qua được, lỗi mạng là mất báo).
-- Ảnh hưởng chấm công và phụ cấp trực. Luật mới, chặn ở máy chủ:
--   * Ca của NGÀY ĐÃ QUA (trước hôm nay, giờ VN): chỉ quản trị sửa được; ai khác lưu mà làm đổi ca ngày qua → báo lỗi.
--   * Kỳ ĐÃ CÔNG BỐ: lưu vẫn được (điều chỉnh), nhưng MÁY CHỦ tự báo người bị đổi ca và ghi nhật ký
--     (nhat_ky_hoc loại 'dieu_chinh_truc': ai sửa, lúc nào, ca nào đổi) — trong cùng giao dịch, không sót.
--   * Kỳ đã công bố: KHÔNG xoá được nữa (ai cũng vậy). Kỳ nháp có ngày đã qua: chỉ quản trị xoá.
-- Phần so sánh là 2 hàm thuần để tự kiểm.

-- Người có ca bị thay đổi giữa 2 danh sách ca [{ngay,vi_tri_id,thu_tu,nguoi_id}]
create or replace function public.lich_truc_nguoi_doi(cu jsonb, moi jsonb)
returns uuid[] language sql immutable set search_path = public as $$
  with a as (select * from jsonb_to_recordset(coalesce(cu,'[]')) x(ngay date, vi_tri_id int, thu_tu int, nguoi_id uuid) where nguoi_id is not null),
       b as (select * from jsonb_to_recordset(coalesce(moi,'[]')) x(ngay date, vi_tri_id int, thu_tu int, nguoi_id uuid) where nguoi_id is not null),
       d as ((select * from a except select * from b) union all (select * from b except select * from a))
  select coalesce(array_agg(distinct nguoi_id), '{}') from d
$$;
-- Ngày đã qua (trước p_hom) đầu tiên có ca bị đổi; null nếu không có
create or replace function public.lich_truc_ngay_qua_bi_doi(cu jsonb, moi jsonb, p_hom date)
returns date language sql immutable set search_path = public as $$
  with a as (select * from jsonb_to_recordset(coalesce(cu,'[]')) x(ngay date, vi_tri_id int, thu_tu int, nguoi_id uuid) where nguoi_id is not null and ngay < p_hom),
       b as (select * from jsonb_to_recordset(coalesce(moi,'[]')) x(ngay date, vi_tri_id int, thu_tu int, nguoi_id uuid) where nguoi_id is not null and ngay < p_hom),
       d as ((select * from a except select * from b) union all (select * from b except select * from a))
  select min(ngay) from d
$$;

create or replace function public.luu_lich_truc(p_tu date, p_den date, p_hang jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer; cu jsonb; hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
        k lich_truc_ky%rowtype; qt boolean; me uuid; ngay_qua date; doi uuid[]; tb uuid;
begin
  if not public.duoc_xep() then raise exception 'Bạn không có quyền xếp lịch trực'; end if;
  if p_tu is null or p_den is null or p_den < p_tu then raise exception 'Khoảng ngày không hợp lệ'; end if;
  if exists (select 1 from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(ngay date)
             where h.ngay is null or h.ngay < p_tu or h.ngay > p_den) then
    raise exception 'Có ca trực nằm ngoài kỳ lịch';
  end if;
  select id, coalesce(la_quan_tri,false) into me, qt from nd_hien_tai();
  select coalesce(jsonb_agg(jsonb_build_object('ngay',ngay,'vi_tri_id',vi_tri_id,'thu_tu',thu_tu,'nguoi_id',nguoi_id)),'[]')
    into cu from public.lich_truc where ngay between p_tu and p_den;
  ngay_qua := lich_truc_ngay_qua_bi_doi(cu, p_hang, hom);
  if ngay_qua is not null and not qt then
    raise exception 'Không sửa được ca của ngày đã qua (%). Cần sửa để chấm công thì nhờ quản trị.', to_char(ngay_qua,'DD/MM');
  end if;
  delete from public.lich_truc where ngay between p_tu and p_den;
  insert into public.lich_truc(ngay, vi_tri_id, thu_tu, nguoi_id)
  select h.ngay, h.vi_tri_id, h.thu_tu, h.nguoi_id
  from jsonb_to_recordset(coalesce(p_hang,'[]'::jsonb)) as h(ngay date, vi_tri_id smallint, thu_tu smallint, nguoi_id uuid)
  where h.nguoi_id is not null;
  get diagnostics n = row_count;

  select * into k from lich_truc_ky where tu_ngay = p_tu and den_ngay = p_den;
  if found and k.trang_thai = 'cong_bo' then
    doi := lich_truc_nguoi_doi(cu, p_hang);
    if coalesce(array_length(doi,1),0) > 0 then
      insert into nhat_ky_hoc(loai, nguoi_luu, du_lieu)
        values('dieu_chinh_truc', me, jsonb_build_object('ky', k.id, 'tu', p_tu, 'den', p_den, 'cu', cu, 'moi', p_hang, 'nguoi_doi', to_jsonb(doi), 'ngay_qua', ngay_qua));
      insert into thong_bao(tieu_de,noi_dung,nguoi_phat,khan,gio_nhac_lai,toan_vien)
        values('Lịch trực của bạn đã điều chỉnh ('||to_char(p_tu,'DD/MM')||' – '||to_char(p_den,'DD/MM')||')',
               'Mở mục Trực trong app để xem lại ca của bạn.', me, true, 2, false) returning id into tb;
      insert into thong_bao_nguoi_nhan(thong_bao_id,nguoi_id)
        select tb, x.id from nguoi_dung x where x.id = any(doi) and x.hoat_dong and x.auth_id is not null and x.id <> me;
    end if;
  end if;
  return n;
end $$;

create or replace function public.xoa_ky_truc(p_ky uuid)
returns void language plpgsql security definer set search_path = public as $$
declare k record; hom date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if not public.duoc_xep() then raise exception 'Bạn không có quyền xếp lịch trực'; end if;
  select * into k from public.lich_truc_ky where id = p_ky;
  if not found then raise exception 'Không tìm thấy kỳ lịch'; end if;
  if k.trang_thai = 'cong_bo' then raise exception 'Kỳ đã công bố không xoá được. Muốn đổi ca thì sửa kỳ (người bị đổi ca sẽ được báo).'; end if;
  if k.tu_ngay < hom and not coalesce((select la_quan_tri from nd_hien_tai()), false) then
    raise exception 'Kỳ có ngày đã qua, chỉ quản trị xoá được';
  end if;
  delete from public.lich_truc where ngay between k.tu_ngay and k.den_ngay;
  delete from public.lich_truc_ky where id = p_ky;
end $$;

do $$
declare a jsonb; b jsonb; u1 uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); u3 uuid := gen_random_uuid();
begin
  a := jsonb_build_array(jsonb_build_object('ngay','2099-01-01','vi_tri_id',1,'thu_tu',1,'nguoi_id',u1),
                         jsonb_build_object('ngay','2099-01-05','vi_tri_id',1,'thu_tu',1,'nguoi_id',u2));
  assert lich_truc_nguoi_doi(a, a) = '{}', 'không đổi gì → không báo ai';
  assert lich_truc_ngay_qua_bi_doi(a, a, '2099-01-03') is null, 'không đổi gì → không chặn';
  b := jsonb_build_array(jsonb_build_object('ngay','2099-01-01','vi_tri_id',1,'thu_tu',1,'nguoi_id',u1),
                         jsonb_build_object('ngay','2099-01-05','vi_tri_id',1,'thu_tu',1,'nguoi_id',u3));
  assert lich_truc_nguoi_doi(a, b) @> array[u2,u3] and not (lich_truc_nguoi_doi(a, b) @> array[u1]), 'đổi ca ngày 05: báo người cũ và người mới, không báo người không đổi';
  assert lich_truc_ngay_qua_bi_doi(a, b, '2099-01-03') is null, 'đổi ca ngày CHƯA qua: không chặn';
  b := jsonb_build_array(jsonb_build_object('ngay','2099-01-01','vi_tri_id',1,'thu_tu',1,'nguoi_id',u3),
                         jsonb_build_object('ngay','2099-01-05','vi_tri_id',1,'thu_tu',1,'nguoi_id',u2));
  assert lich_truc_ngay_qua_bi_doi(a, b, '2099-01-03') = '2099-01-01', 'đổi ca ngày ĐÃ qua: chặn, chỉ đúng ngày đó';
  b := jsonb_build_array(jsonb_build_object('ngay','2099-01-05','vi_tri_id',1,'thu_tu',1,'nguoi_id',u2));
  assert lich_truc_ngay_qua_bi_doi(a, b, '2099-01-03') = '2099-01-01', 'xoá ca ngày đã qua cũng là đổi';
  assert lich_truc_nguoi_doi('[]', a) @> array[u1,u2], 'kỳ mới lưu lần đầu: ai có ca đều tính là đổi';
end $$;

-- HOÀN TÁC: chạy lại định nghĩa luu_lich_truc / xoa_ky_truc của v214 (supabase/sql/v214*.sql), rồi
-- drop function public.lich_truc_nguoi_doi(jsonb,jsonb); drop function public.lich_truc_ngay_qua_bi_doi(jsonb,jsonb,date);

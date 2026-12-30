-- 3.0.0: BẢNG ĐIỀU KHIỂN QUẢN TRỊ (chỉ dùng trên máy tính, chỉ người có quyền Quản trị hệ thống).
-- Anh Linh chốt 30/12/2026: "dashboard chỉ máy tính", chỉ anh Linh và Thảo, Thảo thấy hết.
-- Một hàm gộp quan_tri_mo() trả mọi thứ màn cần trong 1 lượt: người dùng và quyền (như nguoi_dung_ds), lịch sử cấp/thu quyền,
-- ai đã bật thông báo, lỗi app 7 ngày, sao lưu, kiểm thử đêm, báo cáo tuần. Chỉ đọc. Sửa người dùng, quyền vẫn qua
-- luu_nguoi_dung, luu_chuc_danh như màn Người dùng và phân quyền (một đường ghi).
-- Chạy SAU 3.0.0_quyen_mot_nguon.sql: psql -1 -v ON_ERROR_STOP=1 -f 3.0.0_dashboard.sql. HOÀN TÁC ở cuối tệp.

create or replace function public.quan_tri_mo() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $f$
declare
  v_toi nguoi_dung := nd_hien_tai();
begin
  if v_toi.id is null or not co_quyen('quan_tri') then raise exception 'Chức năng dành cho quản trị' using errcode = '42501'; end if;
  return jsonb_build_object(
    'luc', now(),
    'ds', nguoi_dung_ds(),
    'cap', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'nguoi', r.nguoi_dung_id, 'ma', r.quyen_ma, 'cap', r.duoc_cap,
               'khoa', r.khoa_phong_id, 'cap_luc', r.cap_luc, 'nguoi_cap', c.ho_ten, 'het_luc', r.ket_thuc_luc,
               'nguoi_het', k.ho_ten, 'ghi_chu', r.ghi_chu) order by coalesce(r.ket_thuc_luc, r.cap_luc) desc)
             from nguoi_dung_quyen r left join nguoi_dung c on c.id = r.nguoi_cap left join nguoi_dung k on k.id = r.nguoi_ket_thuc), '[]'::jsonb),
    'push', coalesce((select jsonb_agg(distinct p.nguoi_id) from push_dang_ky p), '[]'::jsonb),
    'loi', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'luc', l.luc, 'nguoi', n.ho_ten, 'ver', l.ver,
               'thong_diep', left(l.thong_diep, 300), 'man', l.man_hinh, 'so_lan', l.so_lan, 'xong', l.da_xu_ly) order by l.luc desc)
             from (select * from loi_app where luc > now() - interval '7 days' order by luc desc limit 200) l
             left join nguoi_dung n on n.id = l.nguoi_id), '[]'::jsonb),
    'sao_luu', coalesce((select jsonb_agg(to_jsonb(s) order by s.luc desc) from (select luc, so_bang, so_dong, so_tep, byte, ok, loi
               from sao_luu_log order by luc desc limit 10) s), '[]'::jsonb),
    'kiem_thu', coalesce((select jsonb_agg(jsonb_build_object('luc', k.luc, 'ten', k.ten, 'dat', k.dat, 'chi_tiet', left(k.chi_tiet, 300)) order by k.ten)
               from kiem_thu_log k where k.dot = (select dot from kiem_thu_log order by luc desc limit 1)), '[]'::jsonb),
    'bao_cao', (select to_jsonb(b) from (select tu, luc, ok, so_viec, loi from bc_tuan_log where dry = false order by luc desc limit 1) b),
    'so_bang', (select count(*) from pg_tables where schemaname = 'public'));
end $f$;
revoke execute on function public.quan_tri_mo() from public, anon;
grant execute on function public.quan_tri_mo() to authenticated;

-- Tự kiểm
do $k$ begin
  if has_function_privilege('anon', 'public.quan_tri_mo()', 'execute') then raise exception 'Khách gọi được quan_tri_mo'; end if;
  raise notice 'Bảng điều khiển quản trị: đã tạo quan_tri_mo()';
end $k$;

-- ===== HOÀN TÁC (chạy TRƯỚC hoàn tác của 3.0.0_quyen_mot_nguon.sql) =====
-- drop function if exists public.quan_tri_mo();

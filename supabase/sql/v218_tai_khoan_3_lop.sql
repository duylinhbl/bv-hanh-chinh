-- v218 (12/12/2026): màn Tài khoản + Người dùng & phân quyền tách 3 lớp, gộp lượt hỏi.
-- Cả 2 hàm chạy bằng quyền NGƯỜI GỌI: RLS của nguoi_dung, sao_luu_log, kiem_thu_log, bc_tuan_log áp y như hỏi lẻ.
-- Các hàm con (xem_tai_chinh, la_toan_vien, ds_chua_bat_push, ds_khoa) giữ nguyên quyền kiểm của chúng.

-- Màn Tài khoản: quyền xem tài chính + ai chưa bật thông báo (chỉ TCHC/BGĐ) + sức khỏe hệ thống (chỉ quản trị).
-- Trước: 1 + 1 + 3 = 5 lượt (quản trị), nay 1.
create or replace function public.tai_khoan_mo()
returns jsonb language plpgsql stable security invoker set search_path = public as $$
declare
  v_toi nguoi_dung := nd_hien_tai();
  v_kq jsonb;
begin
  if v_toi.id is null then return null; end if;
  v_kq := jsonb_build_object('xem_tc', xem_tai_chinh());
  if la_toan_vien() then
    v_kq := v_kq || jsonb_build_object('chua_bat_push',
      coalesce((select jsonb_agg(to_jsonb(x)) from ds_chua_bat_push() x), '[]'::jsonb));
  end if;
  if v_toi.la_quan_tri then
    v_kq := v_kq || jsonb_build_object('suc_khoe', jsonb_build_object(
      'sao_luu', (select to_jsonb(s) from (select luc, so_bang, so_dong, so_tep, byte, ok, loi
                   from sao_luu_log order by luc desc limit 1) s),
      'kiem_thu', coalesce((select jsonb_agg(to_jsonb(k) order by k.luc desc) from (select dot, luc, ten, dat
                   from kiem_thu_log order by luc desc limit 60) k), '[]'::jsonb),
      'bao_cao', (select to_jsonb(b) from (select tu, luc, ok, so_viec, loi
                   from bc_tuan_log where dry = false order by luc desc limit 1) b)));
  end if;
  return v_kq;
end $$;

-- Màn Người dùng & phân quyền: danh sách người (RLS: quản trị thấy hết) + danh sách khoa. Trước 2 lượt, nay 1.
create or replace function public.nguoi_dung_ds()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'nguoi', coalesce((select jsonb_agg(to_jsonb(n) order by n.ho_ten) from (
       select id, ho_ten, ten_goi, so_dien_thoai, chuc_vu, vai_tro, la_quan_tri, nhap_tc, duoc_xep_lich,
              duoc_nop_don, khong_truc, hoat_dong, auth_id, khoa_phong_id from nguoi_dung) n), '[]'::jsonb),
    'khoa', coalesce((select jsonb_agg(to_jsonb(k) order by k.ten) from ds_khoa() k), '[]'::jsonb));
$$;

revoke all on function public.tai_khoan_mo(), public.nguoi_dung_ds() from public, anon;
grant execute on function public.tai_khoan_mo(), public.nguoi_dung_ds() to authenticated;

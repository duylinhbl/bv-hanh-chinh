-- 2.4.0 — Khoa tự sửa nhóm tua trực của khoa mình
--
-- Anh Duy Linh 14/12/2026: "khoa họ có sắp xếp lại nhân sự tua thì họ sẽ tự điều chỉnh,
-- ko cần phải báo lại". Trước đây chỉ KHTH và quản trị (duoc_xep()) sửa được nhom_truc,
-- nên mỗi lần khoa đổi người trong tua đều phải báo KHTH sửa hộ.
--
-- Nay trưởng khoa / điều dưỡng trưởng (vai_tro = 'truong_khoa') sửa được nhóm của
-- ĐÚNG những vị trí trực thuộc khoa mình (vi_tri_truc.goi_y_khoa có tên khoa đó).
-- KHTH và quản trị vẫn sửa được tất cả.
--
-- Nhóm tua chỉ là khuôn để xếp nhanh; lịch trực đã công bố lưu từng người cụ thể,
-- nên sửa hay xoá nhóm KHÔNG đụng tới lịch đã công bố.

-- ---------- ai được sửa nhóm của một vị trí ----------
-- security definer: phải đọc khoa của người đang đăng nhập và bảng vi_tri_truc
-- vượt qua RLS của nguoi_dung. Hàm tự kiểm quyền, không nhận gì từ phía app ngoài id vị trí.
create or replace function public.duoc_sua_nhom(p_vi_tri int)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(duoc_xep(), false)
      or exists (
           select 1
             from nd_hien_tai() h
             join khoa_phong k on k.id = h.khoa_phong_id
             join vi_tri_truc v on v.id = p_vi_tri
            where h.vai_tro = 'truong_khoa'
              and coalesce(array_length(v.goi_y_khoa, 1), 0) > 0
              and k.ten = any(v.goi_y_khoa));
$$;
revoke execute on function public.duoc_sua_nhom(int) from public, anon;
grant execute on function public.duoc_sua_nhom(int) to authenticated;

-- ---------- RLS: thay ba chính sách ghi ----------
drop policy if exists nt_sua_i on nhom_truc;
drop policy if exists nt_sua_u on nhom_truc;
drop policy if exists nt_sua_d on nhom_truc;

create policy nt_sua_i on nhom_truc for insert to authenticated
  with check (duoc_sua_nhom(vi_tri_id));
create policy nt_sua_u on nhom_truc for update to authenticated
  using (duoc_sua_nhom(vi_tri_id)) with check (duoc_sua_nhom(vi_tri_id));
create policy nt_sua_d on nhom_truc for delete to authenticated
  using (duoc_sua_nhom(vi_tri_id));

-- ---------- kiểm dữ liệu nhóm, chặn ở máy chủ ----------
-- Không ép thành viên phải cùng khoa: KHTH vốn được xếp người khoa khác khi thiếu người
-- (màn xếp lịch có ô "Hiện toàn bộ nhân sự"). Chỉ chặn cái sai chắc chắn.
create or replace function public.tg_nhom_truc_kiem()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_vt vi_tri_truc%rowtype; v_sl int; v_la text;
begin
  select * into v_vt from vi_tri_truc where id = new.vi_tri_id;
  if not found then raise exception 'Vị trí trực không có thật'; end if;

  new.ten := nullif(btrim(new.ten), '');
  if new.ten is null then raise exception 'Nhóm phải có tên'; end if;

  v_sl := coalesce(array_length(new.thanh_vien, 1), 0);
  if v_sl = 0 then raise exception 'Nhóm phải có ít nhất một người'; end if;
  if v_sl > v_vt.so_nguoi then
    raise exception 'Vị trí % mỗi ca chỉ xếp % người, nhóm đang có %', v_vt.ten, v_vt.so_nguoi, v_sl;
  end if;
  if (select count(distinct t) from unnest(new.thanh_vien) t) <> v_sl then
    raise exception 'Một người có tên hai lần trong nhóm';
  end if;

  select string_agg(n.ho_ten, ', ') into v_la
    from unnest(new.thanh_vien) t(id) join nguoi_dung n on n.id = t.id
   where not n.hoat_dong or n.khong_truc;
  if v_la is not null then
    raise exception 'Không xếp vào tua được: % (đã nghỉ hoặc đang để không xếp trực)', v_la;
  end if;

  if exists (select 1 from unnest(new.thanh_vien) t(id)
              where not exists (select 1 from nguoi_dung n where n.id = t.id)) then
    raise exception 'Trong nhóm có người không còn trong danh bạ';
  end if;

  if new.thu_tu is null then
    select coalesce(max(thu_tu), 0) + 1 into new.thu_tu from nhom_truc where vi_tri_id = new.vi_tri_id;
  end if;
  return new;
end $$;

drop trigger if exists tr_nhom_truc_kiem on nhom_truc;
create trigger tr_nhom_truc_kiem before insert or update on nhom_truc
  for each row execute function public.tg_nhom_truc_kiem();

-- ================= HOÀN TÁC =================
-- drop trigger if exists tr_nhom_truc_kiem on nhom_truc;
-- drop function if exists public.tg_nhom_truc_kiem();
-- drop policy nt_sua_i on nhom_truc; drop policy nt_sua_u on nhom_truc; drop policy nt_sua_d on nhom_truc;
-- create policy nt_sua_i on nhom_truc for insert to authenticated with check (duoc_xep());
-- create policy nt_sua_u on nhom_truc for update to authenticated using (duoc_xep()) with check (duoc_xep());
-- create policy nt_sua_d on nhom_truc for delete to authenticated using (duoc_xep());
-- drop function if exists public.duoc_sua_nhom(int);

-- 2.3.1 — Người có trong danh bạ và lịch trực nhưng KHÔNG dùng app
--
-- Lý do: 14/12/2026 thêm 5 nhân viên vệ sinh (công ty Nano) để phòng KHTH xếp được
-- chỗ trực Giặt đồ. Anh Duy Linh chốt không cấp tài khoản đăng nhập cho họ —
-- "bên đó họ tự quản". Bài kiểm đêm P4 ("người đang hoạt động đều có tài khoản")
-- vì vậy đỏ mỗi đêm mà không phải lỗi thật.
--
-- Cách sửa: thêm cờ dung_app. Người không dùng app vẫn nằm trong danh bạ, vẫn xếp
-- được vào lịch trực, vẫn in ra giấy — chỉ là không đăng nhập. P4 chỉ xét người CÓ
-- dùng app, nên chị Nguyễn Thị Kim Hằng (điều dưỡng Khoa Nội, chưa có số điện thoại)
-- vẫn còn đỏ — đúng, đó là lỗi thật chưa xử lý.
--
-- Hàm kiểm thử KHÔNG gõ lại thân: lấy định nghĩa đang chạy, thay đúng hai chuỗi của
-- mục P4 rồi tạo lại. Gõ lại cả hàm từ trí nhớ là cách dễ làm mất mấy mục P5–P10.

alter table nguoi_dung
  add column if not exists dung_app boolean not null default true;

comment on column nguoi_dung.dung_app is
  'false = có trong danh bạ và lịch trực nhưng không cấp tài khoản đăng nhập (vd nhân viên nhà thầu)';

update nguoi_dung set dung_app = false
 where so_dien_thoai in ('0385540504','0382698969','0387548537','0342224940','0347222420');

create table if not exists sao_luu_ham_231(
  ten text, dinh_nghia text, luc timestamptz not null default now());
alter table sao_luu_ham_231 enable row level security;

do $$
declare v_d text; v_cu text;
begin
  select pg_get_functiondef(p.oid) into v_d
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'kiem_thu_pq';
  if v_d is null then raise exception 'Không tìm thấy hàm kiem_thu_pq'; end if;
  insert into sao_luu_ham_231(ten, dinh_nghia) values ('kiem_thu_pq', v_d);
  v_cu := v_d;

  v_d := replace(v_d, 'hoat_dong and auth_id is null', 'hoat_dong and dung_app and auth_id is null');
  v_d := replace(v_d, 'P4 Người đang hoạt động đều có tài khoản đăng nhập',
                      'P4 Người dùng app đều có tài khoản đăng nhập');
  if v_d = v_cu then raise exception 'Không thay được mục P4 — hàm đã đổi, xem lại bằng tay'; end if;
  execute v_d;
end $$;

-- ================= HOÀN TÁC =================
-- do $$ declare v_d text; begin
--   select dinh_nghia into v_d from sao_luu_ham_231
--    where ten = 'kiem_thu_pq' order by luc desc limit 1;
--   execute v_d;
-- end $$;
-- alter table nguoi_dung drop column dung_app;
-- drop table sao_luu_ham_231;

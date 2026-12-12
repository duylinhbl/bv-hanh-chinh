-- v222b: gộp 3 cột "loại" của bảng viec về MỘT cột loai_viec_id (FK loai_viec).
--   viec.loai     : luôn 'thuong' (mặc định), không chỗ nào đọc -> bỏ
--   viec.loai_cv  : FK loai_cong_viec(ma), chỉ hàm soan-mau đọc (đã đổi sang loai_viec.nhom từ bản 20) -> bỏ
--   Việc 'hanh_chinh' chưa có loai_viec_id -> gán 15 (Công văn, biên bản, tờ trình chung) để không mất thông tin.
--   Bảng loai_cong_viec GIỮ NGUYÊN (không xoá).
-- Sao lưu: bảng viec_loai_cu_v222 (id, loai, loai_cv, loai_viec_id cũ).
create table if not exists public.viec_loai_cu_v222 as
  select id, loai, loai_cv, loai_viec_id from public.viec;
alter table public.viec_loai_cu_v222 enable row level security;
revoke all on public.viec_loai_cu_v222 from anon, authenticated;
comment on table public.viec_loai_cu_v222 is 'Sao lưu v222: viec.loai/loai_cv trước khi bỏ cột. Hoàn tác xem cuối v222b_viec_gop_loai.sql';

update public.viec set loai_viec_id = 15 where loai_cv = 'hanh_chinh' and loai_viec_id is null;

alter table public.viec drop column loai;
alter table public.viec drop column loai_cv;

-- HOÀN TÁC (chạy tay nếu cần):
-- alter table public.viec add column loai text not null default 'thuong';
-- alter table public.viec add column loai_cv text default 'khac' references public.loai_cong_viec(ma);
-- update public.viec v set loai = b.loai, loai_cv = b.loai_cv, loai_viec_id = b.loai_viec_id from public.viec_loai_cu_v222 b where b.id = v.id;

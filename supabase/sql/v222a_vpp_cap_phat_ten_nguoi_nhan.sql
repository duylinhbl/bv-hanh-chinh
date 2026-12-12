-- v222a (12/12/2026): đặt tên cột theo quy ước (docs/QUY_UOC.md): cột chứa TÊN người (chữ), không phải id người dùng,
-- thì phải là ten_*; cột nguoi_* luôn là khoá trỏ nguoi_dung(id). vpp_cap_phat.nguoi_nhan (text) → ten_nguoi_nhan.
-- Bảng đang 0 dòng, không hàm/view/trigger nào dùng cột này (đã kiểm pg_proc, pg_views).
-- HOÀN TÁC: alter table public.vpp_cap_phat rename column ten_nguoi_nhan to nguoi_nhan;
alter table public.vpp_cap_phat rename column nguoi_nhan to ten_nguoi_nhan;
comment on column public.vpp_cap_phat.ten_nguoi_nhan is 'Họ tên người nhận hàng ở khoa (chữ, ghi tay). Không phải id người dùng.';

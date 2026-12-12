-- v222c: xoá bảng nap_tam (bảng thử, không hàm/view/khoá ngoại/trigger/mã app nào dùng).
-- Sao lưu 4 dòng trước khi xoá (12/12/2026). HOÀN TÁC: chạy 2 lệnh trong khối dưới.
-- create table public.nap_tam (id bigint, nhan text);
-- insert into public.nap_tam (id, nhan) values (1207,'p1'),(1208,'p2'),(1209,'p3'),(1210,'p4');
drop table public.nap_tam;

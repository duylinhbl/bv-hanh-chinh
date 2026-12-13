-- 2.1.0 (13/12/2026): dọn 1 tin lịch trùng và chặn trùng từ nay.
-- Tin "Lịch mới 11/12: Họp Tổ quyết toán bảo hiểm y tế" có 2 bản (cách nhau 0,27 giây, bản thứ hai không gắn lich_id).
-- Giữ bản gắn lịch (72afeadc…), chuyển dấu "đã đọc" của bản trùng sang, rồi xoá bản trùng (c94f9879…).
create table if not exists sao_luu_tb_trung_210 as
  select 'thong_bao'::text bang, to_jsonb(t) dong from thong_bao t where id = 'c94f9879-4459-422d-8987-0a605c52b292'
  union all
  select 'thong_bao_nguoi_nhan', to_jsonb(n) from thong_bao_nguoi_nhan n where thong_bao_id = 'c94f9879-4459-422d-8987-0a605c52b292';
revoke all on sao_luu_tb_trung_210 from anon, authenticated;
alter table sao_luu_tb_trung_210 enable row level security;

update thong_bao_nguoi_nhan g set da_doc_luc = d.da_doc_luc
  from thong_bao_nguoi_nhan d
 where g.thong_bao_id = '72afeadc-f624-4caf-86f6-3ebbc82433ba' and d.thong_bao_id = 'c94f9879-4459-422d-8987-0a605c52b292'
   and d.nguoi_id = g.nguoi_id and g.da_doc_luc is null and d.da_doc_luc is not null;
delete from thong_bao where id = 'c94f9879-4459-422d-8987-0a605c52b292';

-- Mỗi lịch công tác chỉ có 1 tin (luu_lich_cong_tac tìm tin cũ theo lich_id rồi sửa, không tạo thêm).
create unique index if not exists thong_bao_lich_id_uq on thong_bao(lich_id) where lich_id is not null;

-- HOÀN TÁC:
-- drop index if exists thong_bao_lich_id_uq;
-- insert into thong_bao select (jsonb_populate_record(null::thong_bao, dong)).* from sao_luu_tb_trung_210 where bang='thong_bao';
-- insert into thong_bao_nguoi_nhan select (jsonb_populate_record(null::thong_bao_nguoi_nhan, dong)).* from sao_luu_tb_trung_210 where bang='thong_bao_nguoi_nhan';

-- ===== 2.1.0 (13/12): nhac_viec lỗi "column reference ref is ambiguous" =====
-- Biến PL/pgSQL tên "ref" trùng tên cột nhac_da_gui.ref → mỗi khi có việc cần nhắc thì cả lượt chạy lỗi, không ai được nhắc
-- (lộ ra lúc 8:00 13/12 khi nhắc quá hạn v224c có việc). Đổi tên biến thành v_ref (quy ước: biến PL/pgSQL có tiền tố v_).
-- Bản đầy đủ của hàm áp bằng migration v2_1_0_nhac_viec_ref; chỉ khác bản v224c ở 3 chỗ: khai báo, gán, so sánh v_ref.
-- Thêm kiểm thử A14 vào kiem_thu(): chạy thử nhac_viec, nhac_qua_han_tong_hop, nhac_vat_tu rồi hoàn tác (KT001),
-- để lỗi kiểu này bị bắt ngay khi áp, không đợi đến 8 giờ sáng.
-- HOÀN TÁC: không cần (bản cũ là bản lỗi).

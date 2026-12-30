#!/usr/bin/env bash
# 3.0.0: xuất 63 bảng sẽ xoá ở supabase/sql/3.0.0_don_bang.sql (cấu trúc + dữ liệu) ra đầu ra chuẩn, làm đường lùi.
# Chạy trong container CSDL: docker exec -i qlhc-db-1 bash -s < tools/xuat_bang_bo.sh > bang_bo_3012.sql
# Hoàn tác: psql -1 -v ON_ERROR_STOP=1 -f bang_bo_3012.sql
set -euo pipefail
BANG="loai_cong_viec tu_dien_chon tu_dien_dl tu_dien_linh_vuc vpp_cap_phat
sao_luu_can_cu_2150 sao_luu_ccn_2170 sao_luu_cong_2170 sao_luu_cs_2220 sao_luu_dm_2231 sao_luu_doi_chieu_2150 sao_luu_ham_2100 sao_luu_ham_2110 sao_luu_ham_2120 sao_luu_ham_2130 sao_luu_ham_2140 sao_luu_ham_2141 sao_luu_ham_2150 sao_luu_ham_2151 sao_luu_ham_2170 sao_luu_ham_2170b sao_luu_ham_2170c sao_luu_ham_2170d sao_luu_ham_2180 sao_luu_ham_2181 sao_luu_ham_2181_vbd sao_luu_ham_2181b sao_luu_ham_2182_vbd sao_luu_ham_2183_vbd sao_luu_ham_2190 sao_luu_ham_2190_vbd sao_luu_ham_2191 sao_luu_ham_2210 sao_luu_ham_2220 sao_luu_ham_2222 sao_luu_ham_2230 sao_luu_ham_2231 sao_luu_ham_2232 sao_luu_ham_230 sao_luu_ham_231 sao_luu_ham_250 sao_luu_ham_260 sao_luu_ham_261 sao_luu_ham_271 sao_luu_ham_290 sao_luu_ho_ly_2170 sao_luu_khoa_2231 sao_luu_lt_2231 sao_luu_ndq_2100 sao_luu_ndq_2190 sao_luu_ndq_2190_quoc sao_luu_nghi_phep_truc_2140 sao_luu_nhiem_vu_2150 sao_luu_nhom_2181b sao_luu_o_2231 sao_luu_quyen_cu_260 sao_luu_tb_khan_2151 sao_luu_tb_trung_210 sao_luu_tt_viec_271 sao_luu_vbd_2181 sao_luu_vbd_2182 sao_luu_vbd_2183 viec_loai_cu_v222 "
ARG=(); for b in $BANG; do ARG+=(-t "public.$b"); done
pg_dump -U postgres -d postgres --no-owner "${ARG[@]}"

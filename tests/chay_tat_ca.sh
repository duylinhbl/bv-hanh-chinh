#!/bin/bash
# Chạy toàn bộ kiểm thử phía app. Dùng: tests/chay_tat_ca.sh
cd "$(dirname "$0")/.."; ok=1
tools/kiemtra.sh || ok=0
python3 -I tests/ioffice_nghiep_vu.test.py || ok=0; python3 -I tests/ioffice_dieu_phoi.test.py || ok=0; python3 -I tests/ioffice_lich.test.py || ok=0
node --test 'tests/qa/*.test.mjs' || ok=0   # bộ QA 4 nhóm (tests/qa/README.md)
for t in soan_van_ban soan_vb_man quyen_260 nhom_tua phan_quyen doc_so ghi_sheet dat_muc_a tai_ho_so gui_bao_cao giao_dien nut_back ds_viec quy_trinh bang_phu_luc bao_cao_tuan tra_thuoc tra_cuu_menu giao_dien_chuan vpp v209 v210 v211 v211_trinh_duyet v212_trinh_duyet v213 v223 v224 lich_nghiep_vu viec_nghiep_vu thong_bao_nghiep_vu vat_tu_nghiep_vu tai_khoan_nghiep_vu ke_hoach_nghiep_vu tra_cuu_nghiep_vu khung_nghiep_vu hieu_ung lich_ct_o_tick v261 v271 v290 v2100 v2110 v2120 v2130 v2140 v2141 v2150 v2151 v2160 v2161 v2170 v2180 v2181 v2181_van_ban_den v2182 v2183 v2190 v2191 v2200 v2210 v2220 v2222 v2230 v2231 v2232 v2233 v300 v300_cham_cong v3100 v3102 v100_don_nghi v100_vat_tu bao_cao_thang quan_tri_nghiep_vu quan_tri_man cau_chu lop; do node tests/$t.test.js || ok=0; done
[ $ok = 1 ] && echo "=== TẤT CẢ ĐẠT ===" || { echo "=== CÓ LỖI, ĐỪNG ĐẨY LÊN ==="; exit 1; }

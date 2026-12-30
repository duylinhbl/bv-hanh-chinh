#!/usr/bin/env bash
# 3.1.0: LÊN THẬT trên máy chủ. Chạy bằng sudo ở thư mục gốc mã nguồn đúng commit:
#   sudo bash tools/len_310.sh > /srv/qlhc/chuyen/310/len_310.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 3.1.0):
#   0. Kiểm: 3.0.2 đã lên, 3.1.0 chưa lên, tệp đủ.
#   1. Dừng lịch lấy văn bản iOffice; sao lưu toàn CSDL vào /srv/qlhc/chuyen/310/.
#   2. Chạy thử tệp SQL + kiem_thu trong một giao dịch rồi ROLLBACK.
#   3. Chạy thật (psql -1). Lỗi thì dừng (giao dịch đã lùi), bật lại lịch; quay lại bằng tools/ve_310.sh.
#   4. Cài công cụ iOffice mới (lọc ra "gửi chung"), chạy 1 lượt lấy văn bản, bật lại lịch.
#   5. Kiểm sau: kiem_thu, ra_quyen (0 dòng), số văn bản theo thẻ, đối chiếu bảng công với lịch trực tháng 12 và tháng 1.
# Đẩy app (main) do thread làm sau khi bước 5 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D310:-/srv/qlhc/chuyen/310}
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
TEP=(van_ban_den_vao_so)
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
bat() { systemctl start qlhc-ioffice.timer && echo "đã bật lại lịch lấy văn bản"; }
dung() { echo "DỪNG: $*"; bat; echo "Quay lại: sudo bash tools/ve_310.sh (xem đầu tệp)"; exit 1; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
the() { echo "select trang_thai, count(*) from public.van_ban_den group by 1 order by 1;" | "${PSQL[@]}" -At -F' '; }
echo "===== 3.1.0 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || git rev-parse --short HEAD 2>/dev/null || echo '?')"
[ "$(id -u)" = 0 ] || { echo "DỪNG: cần sudo (dừng/bật lịch, cài công cụ)"; exit 1; }

echo; echo "===== 0. Kiểm trước"
for f in "${TEP[@]}"; do [ -f "$S/3.1.0_$f.sql" ] || { echo "DỪNG: thiếu $S/3.1.0_$f.sql"; exit 1; }; done
da=$(echo "select to_regclass('public.sao_luu_302') is not null, to_regprocedure('public.van_ban_den_vao_so(uuid)') is not null;" | "${PSQL[@]}" -At -F' ') || { echo "DỪNG: không vào được CSDL"; exit 1; }
[ "$da" = "t f" ] || { echo "DỪNG: trạng thái CSDL không đúng (3.0.2 đã lên / 3.1.0 đã lên): $da"; exit 1; }
mkdir -p "$D" || { echo "DỪNG: không tạo được $D"; exit 1; }

echo; echo "===== 1. Dừng lịch, sao lưu"
systemctl stop qlhc-ioffice.timer && echo "đã dừng lịch lấy văn bản"
while systemctl is-active --quiet qlhc-ioffice.service; do sleep 5; done
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_310.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_310.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_310.dump"; sha256sum "$D/truoc_310.dump"
cp -a /srv/qlhc/ioffice "$D/ioffice_cu" && echo "đã chép công cụ iOffice cũ vào $D/ioffice_cu"
L0=$(lich); echo "lịch trực trước: $L0"
echo "văn bản theo trạng thái trước:"; the

echo; echo "===== 2. Chạy thử (ROLLBACK)"
{ echo 'begin;'; for f in "${TEP[@]}"; do echo "\\echo -- $f"; cat "$S/3.1.0_$f.sql"; echo; done
  echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"
grep -q 'chạy thử đạt, đã hoàn tác' "$D/len_thu.txt" || dung "chạy thử không thấy dòng đạt"

echo; echo "===== 3. Chạy thật"
chay() { echo "--- $1 ($(date '+%H:%M:%S'))"; "${PSQL[@]}" -1 -f - < "$S/3.1.0_$1.sql" 2>&1 | loc; return "${PIPESTATUS[0]}"; }
chay van_ban_den_vao_so || dung "van_ban_den_vao_so lỗi (giao dịch đã lùi, CSDL như cũ)"

echo; echo "===== 4. Công cụ iOffice"
bash tools/ioffice/cai-dat 2>&1 | grep -v '^$' || dung "cài công cụ lỗi (CSDL đã lên 3.1.0; quay lại bằng tools/ve_310.sh)"
echo "--- 1 lượt lấy văn bản ($(date '+%H:%M:%S'))"
systemctl start qlhc-ioffice.service; while systemctl is-active --quiet qlhc-ioffice.service; do sleep 5; done
journalctl -u qlhc-ioffice.service -n 6 --no-pager -o cat | grep -v -i 'mật khẩu\|password'
bat

echo; echo "===== 5. Kiểm sau"
echo "văn bản theo trạng thái sau:"; the
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] && echo "lịch trực không đổi" || echo "CẢNH BÁO: lịch trực khác trước"
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút."

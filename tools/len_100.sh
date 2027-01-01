#!/usr/bin/env bash
# 1.0.0: LÊN THẬT trên máy chủ (bản gom đầu năm 2027). Chạy ở thư mục gốc mã nguồn đúng commit:
#   bash tools/len_100.sh > /srv/qlhc/chuyen/100/len_100.txt 2>&1
# Thứ tự (docs/NHAT_KY.md mục 1.0.0):
#   0. Kiểm: 3.1.1 đã lên, 1.0.0 chưa lên, kỳ vật tư 01/2027 đang mở (đã mở tay 01/01 11:24), tệp đủ.
#   1. Sao lưu toàn CSDL vào /srv/qlhc/chuyen/100/.
#   2. Chạy thử 3 tệp SQL + kiem_thu trong một giao dịch rồi ROLLBACK (phải thấy 3 dòng tự kiểm đạt).
#   3. Chạy thật từng tệp (psql -1): đơn nghỉ phạm vi → đơn nghỉ theo tháng → vật tư theo tháng. Lỗi thì dừng; quay lại bằng tools/ve_100.sh.
#   4. Kiểm sau: kiem_thu, ra_quyen (0 dòng), thử bằng vai trưởng khoa (Hà Huy Thành, Dược) và nhân viên (Hoài Phương, TCHC),
#      lịch tự mở kỳ vật tư, đối chiếu bảng công với lịch trực T12 và T1, lịch trực không đổi.
# Đẩy app (main) do thread làm sau khi bước 4 đạt. Canh loi_app 10 phút sau khi đẩy app.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D100:-/srv/qlhc/chuyen/100}
S=supabase/sql
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
TEP=(don_nghi_pham_vi don_nghi_theo_thang vat_tu_theo_thang)
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: bash tools/ve_100.sh (xem đầu tệp)"; exit 1; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
echo "===== 1.0.0 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $(cat .commit 2>/dev/null || git rev-parse --short HEAD 2>/dev/null || echo '?')"

echo; echo "===== 0. Kiểm trước"
for f in "${TEP[@]}"; do [ -f "$S/1.0.0_$f.sql" ] || dung "thiếu $S/1.0.0_$f.sql"; done
da=$(echo "select to_regclass('public.sao_luu_311') is not null, to_regclass('public.sao_luu_100_dn') is not null or to_regclass('public.sao_luu_100_dnt') is not null or to_regclass('public.sao_luu_100_vt') is not null, (select trang_thai from public.vpp_ky where thang = date '2027-01-01');" | "${PSQL[@]}" -At -F' ') || dung "không vào được CSDL"
[ "$da" = "t f mo" ] || dung "trạng thái CSDL không đúng (3.1.1 đã lên / 1.0.0 đã lên / kỳ vật tư 01/2027): $da"
mkdir -p "$D" || dung "không tạo được $D"

echo; echo "===== 1. Sao lưu"
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_100.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_100.dump" ] || dung "tệp sao lưu rỗng"
ls -l "$D/truoc_100.dump"; sha256sum "$D/truoc_100.dump"
L0=$(lich); echo "lịch trực trước: $L0"

echo; echo "===== 2. Chạy thử (ROLLBACK)"
{ echo 'begin;'; for f in "${TEP[@]}"; do echo "\\echo -- $f"; cat "$S/1.0.0_$f.sql"; echo; done
  echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"
grep -q '1.0.0 đơn nghỉ Phần 4: đạt' "$D/len_thu.txt" && grep -q '1.0.0 đơn nghỉ theo tháng Phần 4: đạt' "$D/len_thu.txt" \
  && grep -q '1.0.0 vật tư theo tháng: tự kiểm K1–K8 đạt' "$D/len_thu.txt" || dung "chạy thử thiếu dòng tự kiểm đạt"

echo; echo "===== 3. Chạy thật"
chay() { echo "--- $1 ($(date '+%H:%M:%S'))"; "${PSQL[@]}" -1 -f - < "$S/1.0.0_$1.sql" 2>&1 | loc; return "${PIPESTATUS[0]}"; }
for f in "${TEP[@]}"; do chay "$f" || dung "$f lỗi (giao dịch tệp này đã lùi; tệp trước nó đã lên)"; done

echo; echo "===== 4. Kiểm sau"
echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;" | "${PSQL[@]}"
echo '===== ra_quyen (phải 0 dòng)'; "${PSQL[@]}" < tools/ra_quyen.sql
echo '===== thử bằng vai người đăng nhập'
for v in "truong_khoa:55a8c89e-36ec-463c-bf39-98e06b2cc3cb" "nhan_vien:ef4d1bf4-86a7-42ff-9cdc-03fd7f6b4b7c"; do
  "${PSQL[@]}" -At -F' | ' <<SQL
begin;
select set_config('request.jwt.claims', json_build_object('sub', (select auth_id from public.nguoi_dung where id = '${v#*:}' and hoat_dong), 'role', 'authenticated')::text, true) is not null;
set local role authenticated;
select '${v%%:*}', (select ho_ten from public.nd_hien_tai()) is not null co_nguoi, public.vat_tu_mo()->'ky'->>'thang' ky, public.vat_tu_mo()->'ky'->>'trang_thai' tt,
  public.vat_tu_mo()->>'khoa_id' is not null co_khoa, (select count(*) from jsonb_object_keys(public.vat_tu_mo()->'gia')) so_gia,
  jsonb_array_length(public.don_nghi_ds(public.thang_nay())->'don') don_nghi_thang, public.lich_truc_mo(current_date) is not null lich_truc;
rollback;
SQL
done
echo "select jobname, schedule, active from cron.job where jobname = 'vat-tu-mo-ky-thang';" | "${PSQL[@]}" -At -F' '
echo "select thang, han_dang_ky, trang_thai from public.vpp_ky order by thang desc limit 3;" | "${PSQL[@]}" -At -F' '
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 1\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] && echo "lịch trực không đổi" || echo "CẢNH BÁO: lịch trực khác trước"
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút."

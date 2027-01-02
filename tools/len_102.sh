#!/usr/bin/env bash
# 1.0.2: LÊN THẬT trên máy chủ. Chạy ở thư mục gốc mã nguồn đúng commit (có .commit):
#   sudo bash tools/len_102.sh 2>&1 | tee /srv/qlhc/chuyen/102/len_102.txt
# Thứ tự (docs/NHAT_KY.md mục 1.0.2):
#   0. Kiểm: 1.0.1 đã lên, 1.0.2 chưa lên, tệp đủ. Xoá dòng lộ mật khẩu trong doc_102b.txt (bước đọc 02/01).
#   1. Sao lưu CSDL, cấu hình Caddy và docker-compose.override.yml vào /srv/qlhc/chuyen/102/.
#   2. Đo tốc độ trước; chạy thử SQL rồi ROLLBACK; chạy thật; kiểm sau (kiem_thu không thêm ca hỏng, ra_quyen 0,
#      đối chiếu bảng công tháng 12 + tháng 1, lịch trực không đổi); đo sau. Hỏng thì tự quay lại phần CSDL.
#   3. PostgREST kiểm sức khỏe 60 giây/lần thay vì 5 giây (mỗi lần kiểm làm CSDL nạp lại cấu trúc). Khởi động lại riêng rest.
#   4. Giao diện: chép tệp web vào /srv/nen/caddy/app/web/<commit>, thêm cấu hình Caddy (trang thử web-thu.qlhc.local),
#      kiểm cú pháp, nạp lại Caddy (không ngắt), kiểm trang thử. Tên miền thật bật sau khi đổi DNS: tools/bat_web.sh.
# Quay lại: sudo bash tools/ve_102.sh. App (main) do thread đẩy sau khi đạt.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${D102:-/srv/qlhc/chuyen/102}; S=supabase/sql; Q=/srv/qlhc; CA=/srv/nen/caddy; C=$(cat .commit 2>/dev/null || echo '?')
read -ra PSQL <<< "${PSQL_LENH:-docker exec -i qlhc-db-1 psql -U postgres -d postgres} -X -v ON_ERROR_STOP=1 -P pager=off"
loc() { grep -v '^\(CREATE\|ALTER\|DROP\|GRANT\|REVOKE\|INSERT\|UPDATE\|DELETE\|DO\|SET\|COMMENT\|NOTIFY\|SELECT [0-9]\)'; }
dung() { echo "DỪNG: $*"; echo "Quay lại: sudo bash tools/ve_102.sh"; exit 1; }
lich() { echo "select count(*) dong_lich_truc, md5(string_agg(to_jsonb(t)::text, ',' order by to_jsonb(t)::text)) md5 from public.lich_truc t;" | "${PSQL[@]}" -At; }
hong() { echo "select x.t_ten from public.kiem_thu() x where not x.t_dat order by 1;" | "${PSQL[@]}" -At; }
nap_lai() { docker exec -i qlhc-db-1 psql -U postgres -d postgres -X -At -c "select coalesce(max(calls),0) from extensions.pg_stat_statements where query like 'SELECT pg_catalog.obj_description(\$1::regnamespace%'"; }
echo "===== 1.0.2 LÊN THẬT lúc $(date '+%d/%m/%Y %H:%M:%S') — mã $C"

echo; echo "===== 0. Kiểm trước"
for f in $S/1.0.2_rls_nhanh.sql tools/do_toc_102.sql tools/dua_web.sh tools/web/01-qlhc-web.caddy tools/ra_quyen.sql tools/doi_chieu_cong_lich.sql; do [ -f "$f" ] || dung "thiếu $f"; done
da=$(echo "select to_regclass('public.sao_luu_101_gio') is not null, to_regclass('public.sao_luu_102_pol') is not null;" | "${PSQL[@]}" -At -F' ') || dung "không vào được CSDL"
[ "$da" = "t f" ] || dung "trạng thái CSDL không đúng (1.0.1 đã lên / 1.0.2 đã lên): $da"
mkdir -p "$D" || dung "không tạo được $D"
if [ -f "$D/doc_102b.txt" ]; then sed -i -E 's#^(PGRST_DB_URI=).*#\1[đã xoá]#' "$D/doc_102b.txt"; echo "doc_102b.txt còn dòng có mật khẩu: $(grep -cE '://[^ /]*:[^ @]*@' "$D/doc_102b.txt")"; fi

echo; echo "===== 1. Sao lưu"
docker exec qlhc-db-1 pg_dump -U postgres -d postgres -Fc > "$D/truoc_102.dump" || dung "pg_dump lỗi"
[ -s "$D/truoc_102.dump" ] || dung "tệp sao lưu rỗng"; ls -l "$D/truoc_102.dump"; sha256sum "$D/truoc_102.dump"
cp -a "$CA/app" "$D/caddy_app_truoc" && cp -a "$Q/docker-compose.override.yml" "$D/override_truoc.yml" || dung "không chép được cấu hình"
L0=$(lich); echo "lịch trực trước: $L0"; H0=$(hong); echo "kiem_thu chưa đạt trước: $(echo "$H0" | grep -c .) ca"; echo "$H0"
echo "--- đo trước"; "${PSQL[@]}" < tools/do_toc_102.sql | grep '|' | tee "$D/do_truoc.txt"

echo; echo "===== 2a. Chạy thử SQL (ROLLBACK)"
{ echo 'begin;'; cat $S/1.0.2_rls_nhanh.sql; echo; echo "select x.t_ten, left(x.t_ct, 200) from public.kiem_thu() x where not x.t_dat;"; echo 'rollback;'; } | "${PSQL[@]}" 2>&1 | loc | tee "$D/len_thu.txt"
grep -q '^ERROR\|^psql:.*ERROR' "$D/len_thu.txt" && dung "chạy thử có lỗi"
grep -q 'ROLLBACK' "$D/len_thu.txt" || dung "chạy thử không tới ROLLBACK"

echo; echo "===== 2b. Chạy thật SQL ($(date '+%H:%M:%S'))"
"${PSQL[@]}" -1 -f - < $S/1.0.2_rls_nhanh.sql 2>&1 | loc; [ "${PIPESTATUS[0]}" -eq 0 ] || dung "SQL lỗi (giao dịch đã lùi, CSDL như cũ)"

echo; echo "===== 2c. Kiểm sau"
H1=$(hong); moi=$(comm -13 <(echo "$H0") <(echo "$H1") | grep .)
echo "kiem_thu chưa đạt sau: $(echo "$H1" | grep -c .) ca (trước $(echo "$H0" | grep -c .))"
[ -z "$moi" ] || { echo "ca mới hỏng:"; echo "$moi"; echo "TỰ QUAY LẠI"; bash tools/ve_102.sh; dung "kiem_thu có ca mới hỏng, đã quay lại"; }
rq=$("${PSQL[@]}" -At < tools/ra_quyen.sql | grep -c .); echo "ra_quyen: $rq dòng"
[ "$rq" = 0 ] || { "${PSQL[@]}" < tools/ra_quyen.sql; echo "TỰ QUAY LẠI"; bash tools/ve_102.sh; dung "ra_quyen có $rq dòng, đã quay lại"; }
for th in 2026-12-01 2027-01-01; do
  "${PSQL[@]}" -v thang=$th < tools/doi_chieu_cong_lich.sql > "$D/doi_chieu_$th.txt" 2>&1
  echo "===== đối chiếu $th (đủ ở $D/doi_chieu_$th.txt)"; sed -n '/===== 2\./,/===== 3\./p' "$D/doi_chieu_$th.txt"; done
L1=$(lich); echo "lịch trực sau: $L1"; [ "$L0" = "$L1" ] && echo "lịch trực không đổi" || echo "CẢNH BÁO: lịch trực khác trước"
echo "--- đo sau"; "${PSQL[@]}" < tools/do_toc_102.sql | grep '|' | tee "$D/do_sau.txt"

echo; echo "===== 3. PostgREST kiểm sức khỏe 60 giây/lần"
if ! grep -q '^  rest:' $Q/docker-compose.override.yml; then
  awk '/^networks:/ && !x { print "  # 1.0.2: mẫu kiểm 5 giây/lần, mỗi lần CSDL nạp lại cấu trúc (≈17.000 lần/ngày). 60 giây là đủ."; print "  rest:"; print "    healthcheck:"; print "      interval: 60s"; print ""; x=1 } { print }' \
    $Q/docker-compose.override.yml > $Q/docker-compose.override.yml.moi && mv $Q/docker-compose.override.yml.moi $Q/docker-compose.override.yml
fi
(cd $Q && docker compose config --quiet) || { cp -a "$D/override_truoc.yml" $Q/docker-compose.override.yml; dung "docker compose config lỗi, đã trả lại override"; }
a=$(nap_lai); t0=$(date +%s); (cd $Q && docker compose up -d --no-deps rest) 2>&1 | tail -3
for i in $(seq 1 30); do [ "$(docker inspect -f '{{.State.Health.Status}}' qlhc-rest-1 2>/dev/null)" = healthy ] && break; sleep 3; done
echo "rest: $(docker inspect -f '{{.State.Health.Status}} (kiểm {{.Config.Healthcheck.Interval}})' qlhc-rest-1), chờ $(( $(date +%s)-t0 )) giây"
[ "$(docker inspect -f '{{.State.Health.Status}}' qlhc-rest-1)" = healthy ] || { echo "TỰ QUAY LẠI"; bash tools/ve_102.sh; dung "rest không lên"; }
code=$(curl -s -o /dev/null -w '%{http_code}' https://api-hanhchinh.benhviencaosudautieng.vn/rest/v1/); echo "API /rest/v1/: $code (401 là đúng: cần khóa)"
sleep 60; b=$(nap_lai); echo "nạp lại cấu trúc trong ~60 giây sau khi đổi: $((b-a)) lần (trước: 12 lần/phút)"

echo; echo "===== 4. Giao diện trên VNETWORK"
WEB=$CA/app/web bash tools/dua_web.sh || dung "chép tệp web lỗi"
cp tools/web/01-qlhc-web.caddy $CA/app/01-qlhc-web.caddy
if ! docker exec nen-caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile > "$D/caddy_validate.txt" 2>&1; then
  tail -5 "$D/caddy_validate.txt"; rm -f $CA/app/01-qlhc-web.caddy; dung "cấu hình Caddy sai, đã bỏ tệp mới (Caddy chưa nạp)"; fi
docker exec nen-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1 | tail -2
sleep 3; U=https://web-thu.qlhc.local; R="--resolve web-thu.qlhc.local:443:127.0.0.1"
ok=1; ck() { echo "$2: $1"; [ "$1" = "$3" ] || ok=0; }
ck "$(curl -sk $R -o /dev/null -w '%{http_code}' $U/)" "trang chủ" 200
ck "$(curl -sk $R $U/ | md5sum | cut -c1-32)" "index.html đúng tệp" "$(md5sum index.html | cut -c1-32)"
ck "$(curl -sk $R -o /dev/null -w '%{http_code}' $U/app.min.js.map)" "bản đồ nguồn .map" 404
ck "$(curl -sk $R -o /dev/null -w '%{http_code}' $U/app.min.js?v=x)" "app.min.js" 200
h=$(curl -skI $R "$U/app.min.js?v=x" -H 'Accept-Encoding: gzip'); echo "$h" | grep -iE '^(strict-transport|x-frame|x-content|content-security|cache-control|content-encoding)' | cut -c1-120
for x in 'strict-transport-security' 'x-frame-options: deny' 'immutable' 'content-encoding: gzip'; do echo "$h" | grep -qi "$x" || { echo "thiếu: $x"; ok=0; }; done
ck "$(curl -s -o /dev/null -w '%{http_code}' https://api-hanhchinh.benhviencaosudautieng.vn/rest/v1/)" "API vẫn chạy" 401
[ $ok = 1 ] || { echo "TỰ QUAY LẠI giao diện"; rm -f $CA/app/01-qlhc-web.caddy; docker exec nen-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; dung "trang thử không đạt"; }
echo; echo "===== XONG máy chủ lúc $(date '+%H:%M:%S'). Còn: đẩy app (main), canh loi_app 10 phút; đổi DNS rồi chạy tools/bat_web.sh."

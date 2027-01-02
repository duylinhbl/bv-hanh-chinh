#!/usr/bin/env bash
# 1.0.2: BẬT tên miền hanhchinh.benhviencaosudautieng.vn trên VNETWORK, chạy SAU KHI đã đổi DNS (bản ghi A về 103.151.241.245).
#   sudo bash tools/bat_web.sh       (ở thư mục gốc mã nguồn 1.0.2)
# Kiểm DNS đã trỏ về máy này, chép khối tên miền vào Caddy, nạp lại, chờ chứng chỉ, kiểm trang. Không đạt thì bỏ khối, Caddy như cũ.
set -uo pipefail
cd "$(dirname "$0")/.."
CA=/srv/nen/caddy; T=hanhchinh.benhviencaosudautieng.vn; IP=103.151.241.245
[ -f $CA/app/01-qlhc-web.caddy ] || { echo "DỪNG: chưa có 01-qlhc-web.caddy (chạy len_102.sh trước)"; exit 1; }
# Hỏi máy chủ DNS gốc (P.A Việt Nam), nơi Let's Encrypt hỏi: đổi xong là bật được ngay, không chờ các nơi khác cập nhật.
for ns in ns1.pavietnam.vn ns2.pavietnam.vn; do a=$(dig +short A $T @$ns | tail -1); echo "DNS $ns: ${a:-trống}"; [ "$a" = "$IP" ] || { echo "DỪNG: $T chưa trỏ về $IP ở $ns"; exit 1; }; done
cp tools/web/qlhc-web.caddy $CA/app/qlhc-web.caddy
docker exec nen-caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { rm -f $CA/app/qlhc-web.caddy; echo "DỪNG: cấu hình sai"; exit 1; }
docker exec nen-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1 | tail -1
for i in $(seq 1 20); do c=$(curl -s --resolve $T:443:127.0.0.1 -o /dev/null -w '%{http_code}' https://$T/ 2>/dev/null); [ "$c" = 200 ] && break; sleep 6; done
echo "trang chủ qua VNETWORK: ${c:-lỗi}"; echo | openssl s_client -connect 127.0.0.1:443 -servername $T 2>/dev/null | openssl x509 -noout -issuer -enddate
h=$(curl -sI --resolve $T:443:127.0.0.1 https://$T/sw.js); echo "$h" | grep -iE '^(x-frame|strict|cache-control)'
if [ "$c" = 200 ] && echo "$h" | grep -qi 'x-frame-options: deny'; then echo "ĐẠT: $T chạy trên VNETWORK. GitHub Pages để nguyên tới khi ổn."
else rm -f $CA/app/qlhc-web.caddy; docker exec nen-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; echo "DỪNG: không đạt, đã bỏ khối tên miền"; exit 1; fi

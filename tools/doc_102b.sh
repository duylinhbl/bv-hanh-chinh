#!/usr/bin/env bash
# 1.0.2 bước đọc 2: CHỈ ĐỌC. Cấu hình cổng web (Caddy), kiểm tra sức khỏe của máy PostgREST, gói cập nhật bảo mật, đo tốc độ trước khi sửa.
#   sudo bash tools/doc_102b.sh > /srv/qlhc/chuyen/102/doc_102b.txt 2>&1
set -uo pipefail
cd "$(dirname "$0")/.."
an() { grep -viE 'key|secret|pass|token|jwt|pwd|salt|private|authorization|://[^ /]*:[^ @]*@|_URI=' ; }
h() { echo; echo "===== $*"; }
P() { docker exec -i qlhc-db-1 psql -U postgres -d postgres -X -P pager=off "$@"; }
h "1. Caddy: thư mục gắn vào, tệp cấu hình"; docker inspect nen-caddy --format '{{range .Mounts}}{{.Source}} -> {{.Destination}} ({{.Mode}}){{"\n"}}{{end}}'
docker inspect nen-caddy --format '{{range .Config.Env}}{{println .}}{{end}}' | an
for f in $(docker inspect nen-caddy --format '{{range .Mounts}}{{.Source}} {{end}}'); do
  if [ -f "$f" ]; then echo "-- $f"; an < "$f"; elif [ -d "$f" ]; then find "$f" -maxdepth 2 -type f \( -iname '*caddy*' -o -name '*.conf' \) | while read g; do echo "-- $g"; an < "$g"; done; fi; done
docker exec nen-caddy caddy version 2>&1
echo "-- /srv/qlhc/cong-web.caddy.mau"; an < /srv/qlhc/cong-web.caddy.mau
h "2. PostgREST: cấu hình kiểm sức khỏe và biến môi trường (không giá trị bí mật)"
docker inspect qlhc-rest-1 --format '{{json .Config.Healthcheck}}'; docker inspect qlhc-rest-1 --format '{{range .Config.Env}}{{println .}}{{end}}' | grep '^PGRST' | an
docker inspect xn-rest-1 --format '{{json .Config.Healthcheck}}'
awk '/^  rest:/,/^  [a-z]/' /srv/qlhc/docker-compose.yml | an | head -60
echo "-- override"; an < /srv/qlhc/docker-compose.override.yml
ls -la /srv/qlhc/ /srv/nen 2>/dev/null
h "3. Số lần PostgREST nạp lại cấu trúc (tăng trong 60 giây)"
q="select calls from extensions.pg_stat_statements where query like 'SELECT pg_catalog.obj_description(\$1::regnamespace%' order by calls desc limit 1"
a=$(P -At -c "$q"); sleep 60; b=$(P -At -c "$q"); echo "trước $a, sau 60 giây $b, tăng $((b-a))"
P -At -c "select count(*) from extensions.pg_stat_statements where query ilike 'notify%' or query ilike '%pg_notify%'"
h "4. Cập nhật bảo mật đang chờ"; (unattended-upgrade --dry-run -v 2>&1 | grep -E 'Packages that will be upgraded|Checking:|pkgs that look like' | head -20); apt list --upgradable 2>/dev/null | grep -- '-security' | cut -d/ -f1 | head -80 | tr '\n' ' '; echo; ls /var/run/reboot-required 2>/dev/null && cat /var/run/reboot-required.pkgs 2>/dev/null | head
h "5. pg_cron: cấu hình, worker"; P -c "select name, setting from pg_settings where name like 'cron.%' or name in ('max_worker_processes','max_parallel_workers')"
P -c "select j.jobname, count(*) filter (where d.status='failed') loi, count(*) tong, max(d.end_time - d.start_time) lau_nhat from cron.job_run_details d join cron.job j using (jobid) where d.start_time > now() - interval '7 days' group by 1 order by 2 desc, 1"
h "6. Sao lưu đêm: nơi lưu, tệp mới nhất"; systemctl cat nen-sao-luu.service 2>/dev/null | an | head -30; 
h "7. Đo tốc độ (giao dịch ROLLBACK, không ghi)"; P < tools/do_toc_102.sql
h "8. Chính sách CSDL: luật gọi hàm từng dòng (số luật sẽ được sửa)"
P -At -c "set search_path=''; select count(*) from pg_policies where schemaname='public' and (coalesce(qual,'')||coalesce(with_check,'')) ~ '(?<!SELECT |FROM )public\.(co_quyen\(''[a-z_]+''::text\)|(duoc_xep|khoa_vat_tu|duoc_len_vt|duoc_gan_icd|xem_tai_chinh|la_toan_vien|duoc_dung_dm_vb|duoc_phat)\(\))'"
P -At -c "select count(*) from pg_policies where schemaname='public'"
h "XONG lúc $(date '+%T')"

#!/usr/bin/env bash
# 1.0.2: CHỈ ĐỌC. Gom số liệu máy chủ + CSDL để tối ưu và rà bảo mật. Không ghi, không đổi gì.
#   sudo bash tools/doc_102.sh > /srv/qlhc/chuyen/102/doc_102.txt 2>&1
# Không in mật khẩu, khóa: tệp .env chỉ in TÊN biến; cấu hình chỉ in dòng không chứa key/secret/password/token.
set -uo pipefail
P() { docker exec -i -e PGOPTIONS=-cdefault_transaction_read_only=on qlhc-db-1 psql -U postgres -d postgres -X -P pager=off "$@"; }
an() { grep -viE 'key|secret|pass|token|jwt|pwd|salt|private|://[^ /]*:[^ @]*@' ; }
h() { echo; echo "===== $*"; }
h "0. Thời điểm $(date '+%F %T %Z'), máy $(hostname), $(. /etc/os-release; echo $PRETTY_NAME), nhân $(uname -r), chạy $(uptime -p)"
h "1. Cổng đang nghe"; ss -tlnpH | awk '{print $4, $6}' | sort -u
h "2. Tường lửa"; (ufw status verbose 2>/dev/null || true); (nft list ruleset 2>/dev/null | head -60 || true); iptables -S 2>/dev/null | head -40
h "3. SSH (cấu hình hiệu lực)"; sshd -T 2>/dev/null | grep -E '^(port|permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication|maxauthtries|allowusers|x11forwarding|permitemptypasswords) '
h "3b. Đăng nhập SSH lỗi 24 giờ qua (đếm theo IP, 15 dòng)"; journalctl -u ssh -u sshd --since '-24h' 2>/dev/null | grep -oE 'Failed password.*from [0-9.]+|Invalid user .* from [0-9.]+' | grep -oE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | sort | uniq -c | sort -rn | head -15
h "3c. fail2ban, tự cập nhật"; (fail2ban-client status 2>/dev/null || echo "không có fail2ban"); (systemctl is-enabled unattended-upgrades 2>/dev/null || echo "không có unattended-upgrades"); (apt list --upgradable 2>/dev/null | grep -c upgradable || true)
h "3d. Người dùng có shell, nhóm sudo/docker"; awk -F: '$7 ~ /(bash|sh|zsh)$/ {print $1, $6, $7}' /etc/passwd; getent group sudo docker
h "4. Docker: container, ảnh, cổng mở ra ngoài"; docker ps --format '{{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
h "4b. Dung lượng"; df -h / /srv 2>/dev/null; docker system df 2>/dev/null; du -sh /srv/qlhc/* 2>/dev/null | sort -h | tail -15
h "5. Thư mục /srv/qlhc: quyền tệp nhạy cảm"; find /srv/qlhc /srv/xn -maxdepth 3 \( -name '*.env' -o -name '.env' -o -name '*bi-mat*' -o -name '*.key' -o -name '*.pem' \) -printf '%m %u:%g %p\n' 2>/dev/null
h "5b. Tên biến trong .env (không in giá trị)"; for f in $(find /srv/qlhc -maxdepth 2 -name '.env' 2>/dev/null); do echo "-- $f"; grep -oE '^[A-Z_][A-Z0-9_]*=' "$f" | tr '\n' ' '; echo; done
h "5c. Cấu hình công khai (không giá trị bí mật)"; for f in $(find /srv/qlhc -maxdepth 2 -name '.env' 2>/dev/null); do grep -E '^(SITE_URL|API_EXTERNAL_URL|SUPABASE_PUBLIC_URL|ADDITIONAL_REDIRECT_URLS|DISABLE_SIGNUP|ENABLE_EMAIL_SIGNUP|ENABLE_EMAIL_AUTOCONFIRM|ENABLE_ANONYMOUS_USERS|ENABLE_PHONE_SIGNUP|PGRST_DB_SCHEMAS|STUDIO_PORT|KONG_HTTP_PORT|KONG_HTTPS_PORT|POSTGRES_PORT|POOLER_PROXY_PORT_TRANSACTION|JWT_EXPIRY|DASHBOARD_USERNAME)=' "$f"; done
h "6. Máy chủ web trước (caddy / nginx / traefik)"; for s in caddy nginx traefik apache2 haproxy; do systemctl is-active $s 2>/dev/null | sed "s/^/$s: /"; done; docker ps --format '{{.Names}} {{.Image}}' | grep -iE 'caddy|nginx|traefik|proxy' || true
for f in /etc/caddy/Caddyfile /srv/qlhc/Caddyfile /srv/*/Caddyfile /etc/nginx/sites-enabled/*; do [ -f "$f" ] && { echo "-- $f"; an < "$f"; }; done
h "6b. Chứng chỉ TLS"; for d in api-hanhchinh.benhviencaosudautieng.vn hanhchinh.benhviencaosudautieng.vn; do echo "-- $d"; echo | timeout 8 openssl s_client -connect $d:443 -servername $d 2>/dev/null | openssl x509 -noout -subject -issuer -enddate 2>/dev/null; done
h "7. DNS"; for d in benhviencaosudautieng.vn hanhchinh.benhviencaosudautieng.vn api-hanhchinh.benhviencaosudautieng.vn; do echo "-- $d"; (dig +short NS $d 2>/dev/null; dig +short A $d; dig +short CNAME $d) 2>/dev/null || getent hosts $d; done
h "7b. Thử tải trang giao diện hiện tại (GitHub Pages) và API"; curl -sSI https://hanhchinh.benhviencaosudautieng.vn/ 2>&1 | grep -iE '^(HTTP|server|x-github|cache-control|strict-transport|content-security|x-frame)' ; curl -sSI https://api-hanhchinh.benhviencaosudautieng.vn/rest/v1/ 2>&1 | grep -iE '^(HTTP|server|strict-transport|access-control-allow-origin)'
h "8. Sao lưu: tệp mới nhất và lịch"; ls -lt /srv/qlhc/sao-luu* /srv/qlhc/backup* 2>/dev/null | head -8; crontab -l 2>/dev/null | an; ls /etc/cron.d 2>/dev/null; systemctl list-timers --no-pager 2>/dev/null | head -20
h "9. CSDL: phiên bản, dung lượng, cài đặt"
P <<'SQL'
select version();
select pg_size_pretty(pg_database_size('postgres')) csdl;
select name, setting, unit from pg_settings where name in ('shared_buffers','work_mem','maintenance_work_mem','effective_cache_size','max_connections','random_page_cost','statement_timeout','idle_in_transaction_session_timeout','log_min_duration_statement','ssl','password_encryption','listen_addresses','autovacuum','track_io_timing') order by 1;
\echo ===== 9b. Vai đăng nhập được, có quyền cao
select rolname, rolsuper, rolcreaterole, rolbypassrls, rolcanlogin, rolconnlimit, rolvaliduntil from pg_roles where rolcanlogin or rolsuper order by 1;
\echo ===== 9c. pg_hba
select type, database, user_name, address, auth_method from pg_hba_file_rules order by line_number;
\echo ===== 10. A8 tác vụ định kỳ: lỗi 48 giờ qua
select j.jobname, d.status, count(*), max(d.start_time) lan_cuoi, left(max(d.return_message),200) thong_diep from cron.job_run_details d join cron.job j using (jobid) where d.start_time > now() - interval '48 hours' and d.status <> 'succeeded' group by 1,2 order by 4 desc;
select jobname, schedule, active, left(command,120) from cron.job order by 1;
select x.t_ten, left(x.t_ct,200) from public.kiem_thu() x where not x.t_dat;
\echo ===== 11. Truy vấn tốn thời gian nhất (pg_stat_statements, 25)
select round(total_exec_time::numeric) tong_ms, calls, round(mean_exec_time::numeric,1) tb_ms, rows, left(regexp_replace(query, '\s+', ' ', 'g'), 220) q from extensions.pg_stat_statements order by total_exec_time desc limit 25;
\echo ===== 11b. Gọi chậm trung bình (>50 ms, gọi >= 5 lần)
select round(mean_exec_time::numeric,1) tb_ms, calls, left(regexp_replace(query, '\s+', ' ', 'g'), 220) q from extensions.pg_stat_statements where calls >= 5 and mean_exec_time > 50 order by mean_exec_time desc limit 25;
\echo ===== 12. Bảng: dòng, dung lượng, quét tuần tự vs chỉ mục (30 bảng lớn/quét nhiều)
select relname, n_live_tup, n_dead_tup, pg_size_pretty(pg_total_relation_size(relid)) kich_thuoc, seq_scan, seq_tup_read, idx_scan, last_autovacuum::date, last_autoanalyze::date from pg_stat_user_tables where schemaname='public' order by seq_tup_read desc limit 30;
\echo ===== 12b. Chỉ mục chưa dùng lần nào (không kể khóa chính, duy nhất)
select s.relname, s.indexrelname, pg_size_pretty(pg_relation_size(s.indexrelid)) kt, s.idx_scan from pg_stat_user_indexes s join pg_index i on i.indexrelid=s.indexrelid where s.schemaname='public' and s.idx_scan=0 and not i.indisunique and not i.indisprimary order by pg_relation_size(s.indexrelid) desc limit 40;
select stats_reset from pg_stat_database where datname='postgres';
\echo ===== 13. Realtime: bảng trong publication
select pubname, schemaname, tablename from pg_publication_tables order by 1,3;
\echo ===== 14. loi_app 7 ngày: nhóm theo thông điệp
select count(*), sum(so_lan), max(luc), left(thong_diep,140) from public.loi_app where luc > now()-interval '7 days' group by 4 order by 2 desc limit 20;
\echo ===== 15. auth: người dùng, cấu hình đăng ký
select count(*) nguoi, count(*) filter (where last_sign_in_at > now()-interval '30 days') dang_nhap_30n, count(*) filter (where banned_until is not null) bi_khoa from auth.users;
\echo ===== 16. storage: bucket công khai
select id, public, file_size_limit, allowed_mime_types from storage.buckets order by 1;
SQL
h "XONG đọc lúc $(date '+%T')"

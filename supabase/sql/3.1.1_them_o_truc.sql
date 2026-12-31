-- 3.1.1: THÊM 1 NGƯỜI Ở PHÁT THUỐC VÀ ĐD CẤP CỨU. Anh Linh 31/12/2026: "bv có sự thay đổi, chỗ phát thuốc và chỗ cấp cứu tăng thêm 1 người nhé";
-- "hôm nay, tranh thủ cho ông Huy lên lịch lại"; "áp dụng 1/1 đúng nhưng phải mở chức năng trong hôm nay để set lịch".
-- Chỉ dữ liệu: vi_tri_truc.so_nguoi +1 cho 'dd_cap_cuu' (lịch trực) và 'phat_thuoc' (CBVC làm ngày). App vẽ số ô theo so_nguoi, không cần đổi app.
-- Ô mới để trống, lịch đã xếp giữ nguyên. Ô mới chỉ xếp được từ 01/01/2027 (trigger lich_truc_o_moi_311). Công của ô mới theo dm_ca_cong của vị trí (dòng thu_tu trống áp cho mọi ô).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 3.1.1_them_o_truc.sql. HOÀN TÁC ở cuối tệp.

do $k$ begin
  if to_regclass('public.sao_luu_311') is not null then raise exception 'Đã có sao_luu_311: tệp này đã chạy rồi'; end if;
  if (select count(*) from public.vi_tri_truc where ma in ('dd_cap_cuu', 'phat_thuoc')) <> 2 then raise exception 'Không thấy đủ vị trí ĐD Cấp cứu và Phát thuốc'; end if;
  if exists (select 1 from public.vi_tri_truc where ma in ('dd_cap_cuu', 'phat_thuoc') and nhan_o is not null) then raise exception 'Vị trí có tên từng ô, cần đặt tên ô mới. Dừng lại'; end if;
  if exists (select 1 from public.dm_ca_cong c join public.vi_tri_truc v on v.id = c.vi_tri_id where v.ma in ('dd_cap_cuu', 'phat_thuoc') and c.thu_tu is not null) then
    raise exception 'Vị trí có công riêng từng ô, cần chốt công ô mới. Dừng lại'; end if;
end $k$;

create table public.sao_luu_311 (id smallint primary key, ma text not null, so_nguoi smallint not null, luc timestamptz not null default now());
alter table public.sao_luu_311 enable row level security;
revoke all on public.sao_luu_311 from public, anon, authenticated;
insert into public.sao_luu_311(id, ma, so_nguoi) select id, ma, so_nguoi from public.vi_tri_truc where ma in ('dd_cap_cuu', 'phat_thuoc');

update public.vi_tri_truc set so_nguoi = so_nguoi + 1 where ma in ('dd_cap_cuu', 'phat_thuoc');

-- Ô mới (thu_tu từ số người cũ trở lên) chỉ nhận ca từ 01/01/2027.
create function public.lich_truc_o_moi_311() returns trigger language plpgsql set search_path = public as $f$
begin
  if new.ngay < date '2027-01-01' and exists (select 1 from sao_luu_311 s where s.id = new.vi_tri_id and new.thu_tu >= s.so_nguoi) then
    raise exception 'Ô này áp dụng từ 01/01/2027'; end if;
  return new;
end $f$;
revoke all on function public.lich_truc_o_moi_311() from public, anon, authenticated;
create trigger lich_truc_o_moi_311 before insert or update of ngay, vi_tri_id, thu_tu on public.lich_truc for each row execute function public.lich_truc_o_moi_311();

do $t$ begin
  if exists (select 1 from public.vi_tri_truc v join public.sao_luu_311 s on s.id = v.id where v.so_nguoi <> s.so_nguoi + 1) then raise exception 'sai: số người'; end if;
  raise notice '3.1.1: %', (select string_agg(v.ten || ' ' || s.so_nguoi || ' → ' || v.so_nguoi || ' người', '; ' order by v.id)
                              from public.vi_tri_truc v join public.sao_luu_311 s on s.id = v.id);
end $t$;

-- ===== HOÀN TÁC (bỏ "-- " đầu dòng, chạy một giao dịch). Chỉ chạy khi chưa ai xếp người vào ô mới (khối kiểm dừng nếu đã xếp). =====
-- do $h$ begin
--   if exists (select 1 from public.lich_truc l join public.sao_luu_311 s on s.id = l.vi_tri_id where l.thu_tu >= s.so_nguoi) then
--     raise exception 'Ô mới đã có người, chuyển hoặc xoá các ca đó trước'; end if;
--   update public.vi_tri_truc v set so_nguoi = s.so_nguoi from public.sao_luu_311 s where s.id = v.id;
-- end $h$;
-- drop trigger lich_truc_o_moi_311 on public.lich_truc;
-- drop function public.lich_truc_o_moi_311();
-- drop table public.sao_luu_311;

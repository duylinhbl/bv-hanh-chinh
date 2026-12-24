-- 2.19.0: Văn bản đến — thông báo "Có văn bản mới" mở thẳng thẻ Mới.
-- Anh Linh 24/12/2026 10:41: "có thể nào thao tác xem vb đến dễ hơn chút ko? Nhấn 2-3 thao tác mất thì h ghê".
--   * thong_bao.di_den: chỗ đến trong app của tin do máy gửi (vd '?t=vd&the=moi'). Có thì bấm tin (hoặc bấm thông báo đẩy)
--     là ghi đã đọc và đi thẳng tới đó, không dừng ở màn nội dung tin. Tin người soạn để trống, như cũ.
--   * van_ban_den_loc: tin "Có n văn bản mới" ghi di_den = '?t=vd&the=moi'. Sửa đúng 2 chỗ trong thân hàm, giữ nguyên phần còn lại.
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.19.0_van_ban_den_mot_cham.sql (sau 2.18.3). HOÀN TÁC ở cuối tệp.

do $k$
begin
  if to_regclass('public.sao_luu_ham_2183_vbd') is null then raise exception 'Chưa chạy 2.18.3_van_ban_den_nhan_dang.sql. Dừng lại'; end if;
  if to_regclass('public.sao_luu_ham_2190_vbd') is not null then raise exception 'Đã có sao_luu_ham_2190_vbd: tệp này đã chạy rồi'; end if;
end $k$;

create table public.sao_luu_ham_2190_vbd as
  select 'public.van_ban_den_loc(text,jsonb)'::text as ham, pg_get_functiondef('public.van_ban_den_loc(text,jsonb)'::regprocedure) as dinh_nghia;
alter table public.sao_luu_ham_2190_vbd enable row level security;
revoke all on public.sao_luu_ham_2190_vbd from public, anon, authenticated;

alter table public.thong_bao add column if not exists di_den text;
comment on column public.thong_bao.di_den is 'Chỗ đến trong app của tin máy gửi, vd ?t=vd&the=moi. Trống: mở màn nội dung tin.';

do $s$
declare d text; a1 text := 'insert into thong_bao(tieu_de, noi_dung, nguoi_phat, khan, gio_nhac_lai, toan_vien)';
        a2 text := 'x, false, 4, false';
begin
  select dinh_nghia into d from public.sao_luu_ham_2190_vbd;
  if (length(d) - length(replace(d, a1, ''))) / length(a1) <> 1 or (length(d) - length(replace(d, a2, ''))) / length(a2) <> 1 then
    raise exception 'Thân hàm van_ban_den_loc khác bản 2.18.3 (không thấy đúng 1 chỗ cần sửa). Dừng lại';
  end if;
  d := replace(d, a1, 'insert into thong_bao(tieu_de, noi_dung, nguoi_phat, khan, gio_nhac_lai, toan_vien, di_den)');
  d := replace(d, a2, 'x, false, 4, false, ''?t=vd&the=moi''');
  execute d;
end $s$;
revoke all on function public.van_ban_den_loc(text, jsonb) from public, anon, authenticated;
grant execute on function public.van_ban_den_loc(text, jsonb) to service_role;

notify pgrst, 'reload schema';

-- Chạy thử trong giao dịch con rồi hoàn tác.
do $t$
declare v uuid; n int; dd text;
begin
  begin
    perform van_ban_den_nhan('vrg_noi_bo', '[{"ma_nguon":"KT2190","trich_yeu":"Thử 2.19.0","ngay_ban_hanh":"2026-12-24"}]'::jsonb);
    select id into v from van_ban_den where ma_nguon = 'KT2190';
    perform van_ban_den_loc('vrg_noi_bo', jsonb_build_array(jsonb_build_object('id', v, 'loc', 'dinh')));
    select count(*), max(di_den) into n, dd from thong_bao where tao_luc >= now() and tieu_de like 'Có % văn bản mới từ iOffice tập đoàn';
    if n > 0 and dd is distinct from '?t=vd&the=moi' then raise exception 'LỖI: tin văn bản mới chưa có chỗ đến'; end if;
    raise exception using errcode = 'KT192', message = format('chạy thử đạt (%s tin)', n);
  exception when sqlstate 'KT192' then raise notice '2.19.0 văn bản đến một chạm: %, đã hoàn tác', sqlerrm;
  end;
end $t$;

-- HOÀN TÁC:
-- begin;
-- do $h$ begin execute (select dinh_nghia from public.sao_luu_ham_2190_vbd); end $h$;
-- revoke all on function public.van_ban_den_loc(text, jsonb) from public, anon, authenticated;
-- grant execute on function public.van_ban_den_loc(text, jsonb) to service_role;
-- alter table public.thong_bao drop column if exists di_den;
-- drop table public.sao_luu_ham_2190_vbd;
-- notify pgrst, 'reload schema';
-- commit;

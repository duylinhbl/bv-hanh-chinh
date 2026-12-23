-- 2.18.0b: bật RLS cho bảng sao_luu_ham_2180 (2.18.0 tạo bảng, đã revoke nhưng quên bật RLS; kiem_thu A1 báo đỏ).
-- Chạy: psql -1 -v ON_ERROR_STOP=1 -f 2.18.0b_rls_sao_luu.sql. Chạy lại không lỗi.
-- HOÀN TÁC: alter table public.sao_luu_ham_2180 disable row level security;
alter table public.sao_luu_ham_2180 enable row level security;
revoke all on public.sao_luu_ham_2180 from public, anon, authenticated;
do $t$ begin
  if not (select relrowsecurity from pg_class where oid = 'public.sao_luu_ham_2180'::regclass) then raise exception 'sai: chưa bật RLS'; end if;
  raise notice '2.18.0b: đạt (sao_luu_ham_2180 bật RLS)';
end $t$;

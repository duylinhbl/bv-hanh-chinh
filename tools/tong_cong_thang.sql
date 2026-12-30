-- Tổng công từng người một tháng, cách tính như màn Chấm công (src/cham_cong/nghiep_vu.js congO, tongNguoi). Chỉ đọc.
-- Dùng để so với bảng giấy của khoa (3.0.0, anh Linh 30/12: "phải làm cho ra, ko ra là sẽ ko sử dụng đc phần này").
-- Chạy: psql -X -v thang=2026-12-01 [-v khoa='KHOA NHI'] -f tools/tong_cong_thang.sql   (tệp tự BEGIN … ROLLBACK, tính lại bảng trước khi đọc)
\set ON_ERROR_STOP 1
\if :{?thang}
\else
  \set thang '2026-12-01'
\endif
\if :{?khoa}
\else
  \set khoa ''
\endif
begin;
select count(*) filter (where public.tinh_bang_cong(b.id) is null) bang_tinh_lai
  from bang_cong b where b.thang = date_trunc('month', :'thang'::date)::date;
with o as (
  select k.ten khoa, n.ho_ten, n.id nguoi_id, o.ngay, o.ky_hieu_ma k, o.phien p, o.cong_rieng c, o.co_lan_banh l,
         coalesce(cc.cham_theo_gio, false) theo_gio, coalesce(cc.nhom_cong_ma, public.nhom_cong_mac_dinh(n.id, b.khoa_phong_id)) nhom,
         case when exists (select 1 from dm_ngay_le e where e.ngay = o.ngay) then 'le' when extract(isodow from o.ngay) = 6 then 't7'
              when extract(isodow from o.ngay) = 7 then 'cn' else 'thuong' end loai
    from bang_cong b join khoa_phong k on k.id = b.khoa_phong_id
    join bang_cong_o o on o.bang_cong_id = b.id join nguoi_dung n on n.id = o.nguoi_id
    left join cham_cong_nguoi cc on cc.nguoi_id = n.id
   where b.thang = date_trunc('month', :'thang'::date)::date and (:'khoa' = '' or k.ten = :'khoa')),
c as (
  select o.*, case when o.k is null or o.theo_gio then 0 when o.c is not null then o.c
    else coalesce(case o.loai when 'le' then nk.cong_le when 't7' then nk.cong_t7 when 'cn' then nk.cong_cn else nk.cong_thuong end,
                  case o.loai when 'le' then kh.cong_le when 't7' then kh.cong_t7 when 'cn' then kh.cong_cn else kh.cong_thuong end, 0)
         + case when o.l and o.loai in ('thuong', 'le') then coalesce(kh.cong_lan_banh, 0) else 0 end end cong,
    coalesce(kh.la_phep_nam, false) phep
    from o left join dm_ky_hieu_cong kh on kh.ma = o.k
    left join dm_nhom_cong_ky_hieu nk on nk.nhom_cong_ma = o.nhom and nk.ky_hieu_ma = o.k)
select khoa, ho_ten, sum(cong) so_cong,
       count(*) filter (where p = '24' or (p = 'nv' and k in ('I', 'T'))) "24/24",
       count(*) filter (where p = '12') "12/24", count(*) filter (where p = 'nv') nv, count(*) filter (where phep) p,
       string_agg(to_char(ngay, 'DD') || ':' || coalesce(k, '') || coalesce('/' || p, '') || case when c is not null then '=' || c else '' end, ' ' order by ngay)
         filter (where k is distinct from 'X' or p is not null or c is not null) o_khac_x
  from c group by khoa, ho_ten order by khoa, ho_ten;
rollback;

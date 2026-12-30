-- Đối chiếu bảng công với lịch trực một tháng (2.17.0). Chỉ đọc: tính bảng công trong giao dịch rồi ROLLBACK, không để lại gì.
-- Anh Linh 23/12: "luôn nhớ là bảng công các khoa nó dính theo lịch trực nhé, lịch trực có tên công mà sai tui cạo đầu ông".
-- Chạy: psql -X -v thang=2026-12-01 -f tools/doi_chieu_cong_lich.sql   (KHÔNG chạy với -1; tệp tự BEGIN … ROLLBACK)
--
-- Tự dựng lại kết quả mong đợi từ lịch trực, không dùng hàm tinh_bang_cong:
--   1. Mỗi ca trên lịch (vị trí + ô) đổi theo danh mục dm_ca_cong ra ký hiệu và phiên. Một ngày nhiều ca: ký hiệu I > T > TC > TP > X,
--      phiên 24 > 12 > NV.
--   2. Ngày có đơn nghỉ đã duyệt: ký hiệu nghỉ (P, Ô, R, KL), không phiên.
--   3. Ngày làm việc (T2–T6, không lễ) ngay sau ca có bù, không nghỉ, ca hôm đó không có ký hiệu riêng: B.
--   4. Ca chỉ có phiên (trực ngoại viện: Siêu âm ô 1, KT Ngoại, IT, trực phụ tài xế) rơi vào ngày làm việc: X kèm phiên NV
--      (XNV; người chấm theo giờ thì không ghi X), hoặc B kèm phiên nếu hôm trước có ca bù.
-- Rồi so với ô trên bảng công của khoa/phòng của người trực. Ô người chấm sửa tay ghi riêng (không tính là sai, nhưng liệt kê).
-- Cuối cùng: ca trên lịch của người không thuộc khoa/phòng nào có bảng công (Ban Giám đốc, đơn vị thuê ngoài, chưa có khoa).
\set ON_ERROR_STOP 1
\if :{?thang}
\else
  \set thang '2026-12-01'
\endif
begin;
set local timezone = 'Asia/Ho_Chi_Minh';
create temp table _th as select date_trunc('month', :'thang'::date)::date tu, (date_trunc('month', :'thang'::date) + interval '1 month - 1 day')::date den;

-- Khoa/phòng có bảng công: như bang_cong_ds (bỏ Ban Giám đốc, bỏ đơn vị thuê ngoài nếu đã có cột).
create temp table _khoa as
select k.id, k.ten from khoa_phong k
 where k.loai <> 'bgd'
   and not coalesce((to_jsonb(k) ->> 'thue_ngoai')::boolean, false);

-- Dựng (hoặc tính lại) bảng tháng cho mọi khoa/phòng, trong giao dịch sẽ lùi.
insert into bang_cong(khoa_phong_id, thang) select id, (select tu from _th) from _khoa on conflict (khoa_phong_id, thang) do nothing;
select count(*) filter (where tinh_bang_cong(b.id) is null) bang_da_tinh
  from bang_cong b join _khoa k on k.id = b.khoa_phong_id where b.thang = (select tu from _th);

create temp table _ngay as
select g::date ngay, extract(isodow from g) <= 5 and not exists (select 1 from dm_ngay_le l where l.ngay = g::date) lam
  from generate_series((select tu from _th) - 1, (select den from _th), interval '1 day') g;

create temp table _ca as
select l.nguoi_id, l.ngay, v.ten vi_tri, l.thu_tu, q.ky_hieu_ma, q.phien, q.co_bu, q.cong_rieng_t7, q.cong_rieng_cn,
       case q.ky_hieu_ma when 'I' then 1 when 'T' then 2 when 'TC' then 3 when 'TP' then 4 when 'X' then 6 else 5 end ut
  from lich_truc l join vi_tri_truc v on v.id = l.vi_tri_id and v.nhom <> 'bao_cao'   -- 2.23.2: trực báo cáo không có công
  left join dm_ca_cong q on q.vi_tri_id = l.vi_tri_id and (q.thu_tu is null or q.thu_tu = l.thu_tu)
 where l.ngay between (select tu from _th) - 1 and (select den from _th) and l.nguoi_id is not null;

create temp table _ca_ngay as
select nguoi_id, ngay, string_agg(vi_tri || coalesce(' ô' || (thu_tu + 1), ''), ', ' order by vi_tri) vi_tri,
       -- 3.0.0: Trực lãnh đạo (I') cùng ngày Trực viện (T) thì I; ca 24 giờ kèm ca ngoại viện thì phiên nv trên ô I/T (INV)
       case when bool_or(ky_hieu_ma = 'I''') and bool_or(ky_hieu_ma = 'T') then 'I'
            else (array_agg(ky_hieu_ma order by ut) filter (where ky_hieu_ma is not null))[1] end kh,
       case when bool_or(phien = 'nv') and bool_or(phien = '24' and ky_hieu_ma in ('T', 'I')) then 'nv'
            else (array_agg(phien order by case phien when '24' then 1 when '12' then 2 else 3 end) filter (where phien is not null))[1] end phien,
       bool_or(coalesce(co_bu, false)) co_bu, bool_and(ky_hieu_ma is null and phien is null) chua_co_danh_muc,
       -- 3.0.0: ca chỉ có phiên ngoại viện mà danh mục có số công T7, CN (bs siêu âm) thì T7, CN ghi X
       bool_or(ky_hieu_ma is null and phien = 'nv' and case extract(isodow from ngay) when 6 then cong_rieng_t7 when 7 then cong_rieng_cn end is not null) x_cuoi_tuan
  from _ca group by nguoi_id, ngay;

create temp table _nghi as
select distinct on (d.nguoi_nghi, g.ngay) d.nguoi_nghi nguoi_id, g.ngay, m.ky_hieu_ma kh
  from don_nghi d join dm_loai_nghi_ky_hieu m on m.loai_nghi_ma = d.loai_nghi_ma
  join _ngay g on g.ngay between d.tu_ngay and d.den_ngay and g.lam   -- 2.23.1: phép chỉ thứ 2 đến thứ 6
 where d.trang_thai = 'da_duyet' order by d.nguoi_nghi, g.ngay, d.tao_luc desc;

-- Mong đợi theo lịch: mọi ngày trong tháng có ca, có nghỉ, hoặc là ngày bù.
create temp table _mong as
select x.nguoi_id, x.ngay, c.vi_tri,
  case when n.kh is not null then n.kh when c.kh is not null then c.kh
       when (g.lam or v12.nguoi_id is not null) and coalesce(h.co_bu, false) and not public.khong_bu(x.nguoi_id) then 'B'   -- 2.23.1: vòng 12/24 cả cuối tuần
       when c.kh is null and c.x_cuoi_tuan and not g.lam and not exists (select 1 from dm_ngay_le l where l.ngay = x.ngay) then 'X'   -- 3.0.0
       when c.nguoi_id is not null and g.lam and not coalesce(cc.cham_theo_gio, false) then 'X' end kh,
  case when n.kh is null then c.phien end phien,
  case when n.kh is not null then 'nghỉ' when c.nguoi_id is not null then 'ca' else 'bù' end loai,
  coalesce(c.chua_co_danh_muc, false) chua_co_danh_muc
  from (select nguoi_id, ngay from _ca_ngay union select nguoi_id, ngay from _nghi
        union select h.nguoi_id, h.ngay + 1 from _ca_ngay h where h.co_bu and not public.khong_bu(h.nguoi_id)) x
  join _ngay g on g.ngay = x.ngay
  left join _nghi n on n.nguoi_id = x.nguoi_id and n.ngay = x.ngay
  left join _ca_ngay c on c.nguoi_id = x.nguoi_id and c.ngay = x.ngay
  left join _ca_ngay h on h.nguoi_id = x.nguoi_id and h.ngay = x.ngay - 1
  left join cham_cong_nguoi cc on cc.nguoi_id = x.nguoi_id
  left join (select distinct nguoi_id from _ca where phien = '12' and ngay >= (select tu from _th)) v12 on v12.nguoi_id = x.nguoi_id
 where x.ngay between (select tu from _th) and (select den from _th);
delete from _mong where loai = 'bù' and kh is null;

create temp table _so as
select k.ten khoa, n.ho_ten, m.ngay, m.vi_tri, m.loai, m.kh kh_lich, m.phien phien_lich, m.chua_co_danh_muc,
       o.ky_hieu_ma kh_cong, o.phien phien_cong, o.nguon,
       (o.ky_hieu_ma is not distinct from m.kh and o.phien is not distinct from m.phien) khop
  from _mong m join nguoi_dung n on n.id = m.nguoi_id
  join _khoa k on k.id = public.khoa_cham_cong_ngay(n.id, m.ngay)   -- 3.0.0: khoa/phòng theo quá trình công tác ngày đó
  join bang_cong b on b.khoa_phong_id = k.id and b.thang = (select tu from _th)
  left join bang_cong_o o on o.bang_cong_id = b.id and o.nguoi_id = m.nguoi_id and o.ngay = m.ngay;

\echo
\echo ===== 1. Tổng theo khoa/phòng (ca, nghỉ, bù trên lịch so với bảng công)
select khoa, count(*) filter (where loai = 'ca') ca, count(*) filter (where loai = 'nghỉ') nghi, count(*) filter (where loai = 'bù') bu,
       count(*) filter (where khop) khop, count(*) filter (where not khop and coalesce(nguon, '') <> 'tay') lech,
       count(*) filter (where not khop and nguon = 'tay') sua_tay
  from _so group by khoa order by khoa;

\echo ===== 2. Lệch (bảng công không đúng lịch, không phải ô sửa tay)
select khoa, ho_ten, to_char(ngay, 'DD/MM') ngay, vi_tri, loai, coalesce(kh_lich, '') || coalesce('/' || phien_lich, '') lich,
       coalesce(kh_cong, '(trống)') || coalesce('/' || phien_cong, '') cong, case when chua_co_danh_muc then 'vị trí chưa có trong danh mục ca' end ghi_chu
  from _so where not khop and coalesce(nguon, '') <> 'tay' order by khoa, ho_ten, ngay;

\echo ===== 3. Ô người chấm sửa tay khác lịch (để ĐD trưởng rà)
select khoa, ho_ten, to_char(ngay, 'DD/MM') ngay, vi_tri, coalesce(kh_lich, '') || coalesce('/' || phien_lich, '') lich,
       coalesce(kh_cong, '') || coalesce('/' || phien_cong, '') cong
  from _so where not khop and nguon = 'tay' order by khoa, ho_ten, ngay;

\echo ===== 4. Ô ghi trực trên bảng công mà lịch không có ca hôm đó (ô nhập tay, vd ngoại viện của sếp Nữ, viện phí ngoài giờ: chỉ liệt kê, không tính lệch)
select k.ten khoa, n.ho_ten, to_char(o.ngay, 'DD/MM') ngay, coalesce(o.ky_hieu_ma, '(trống)') || coalesce('/' || o.phien, '') cong, o.nguon
  from bang_cong_o o join bang_cong b on b.id = o.bang_cong_id and b.thang = (select tu from _th)
  join _khoa k on k.id = b.khoa_phong_id join nguoi_dung n on n.id = o.nguoi_id
 where (o.ky_hieu_ma in ('T', 'I', 'TC', 'TP') or o.phien is not null)
   and not exists (select 1 from _ca_ngay c where c.nguoi_id = o.nguoi_id and c.ngay = o.ngay)
 order by k.ten, n.ho_ten, o.ngay;

\echo ===== 5. Ca trên lịch của người không có bảng công (Ban Giám đốc, đơn vị thuê ngoài, chưa có khoa/phòng)
select coalesce(k.ten, '(chưa có khoa/phòng)') don_vi, n.ho_ten, count(*) so_ca, string_agg(distinct c.vi_tri, ', ') vi_tri
  from _ca_ngay c join nguoi_dung n on n.id = c.nguoi_id left join khoa_phong k on k.id = public.khoa_cham_cong_ngay(n.id, c.ngay)
 where c.ngay between (select tu from _th) and (select den from _th)
   and (public.khoa_cham_cong_ngay(n.id, c.ngay) is null or public.khoa_cham_cong_ngay(n.id, c.ngay) not in (select id from _khoa))
 group by 1, 2 order by 1, 2;

\echo ===== 6. Đơn nghỉ đã duyệt trong tháng
select n.ho_ten, k.ten khoa, d.loai_nghi_ma, to_char(d.tu_ngay, 'DD/MM') tu, to_char(d.den_ngay, 'DD/MM') den,
       (select string_agg(distinct coalesce(s.kh_cong, '(trống)'), ',') from _so s where s.ho_ten = n.ho_ten and s.loai = 'nghỉ') tren_bang_cong
  from don_nghi d join nguoi_dung n on n.id = d.nguoi_nghi left join khoa_phong k on k.id = d.khoa_phong_id
 where d.trang_thai = 'da_duyet' and d.tu_ngay <= (select den from _th) and d.den_ngay >= (select tu from _th);
\echo ===== 7. Ô nhập tay không khớp lịch trực hoặc danh mục ký hiệu (hiện đỏ trên bảng công; 3.0.0: không chặn lưu, không chặn xác nhận)
\if :{?co_kiem}
\else
select to_regprocedure('public.bang_cong_lech(uuid)') is not null co_kiem \gset
\endif
\if :co_kiem
select k.ten khoa, n.ho_ten, to_char(x.ngay, 'DD/MM') ngay, x.loi
  from bang_cong b join _khoa k on k.id = b.khoa_phong_id cross join lateral public.bang_cong_lech(b.id) x join nguoi_dung n on n.id = x.nguoi_id
 where b.thang = (select tu from _th) order by k.ten, n.ho_ten, x.ngay;
\else
\echo (chưa có 2.21.0)
\endif
rollback;
\echo Đã hoàn tác: không ghi gì vào CSDL.

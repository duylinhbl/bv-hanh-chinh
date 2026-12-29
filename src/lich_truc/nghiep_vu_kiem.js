// LỚP NGHIỆP VỤ — Kiểm trước khi lưu lịch trực (2.22.0). Cùng luật, cùng câu báo với chốt máy chủ (lich_truc_nguoi_loi,
// tg_lich_truc_ky_chong); máy chủ vẫn kiểm lại khi ghi. Không đụng màn hình, không gọi máy chủ.
// Luật: từ hôm nay không xếp ca cho người nghỉ phép đã duyệt, người không tham gia trực (trừ CBVC làm ngày, trực báo cáo: 2.23.2);
// kỳ lịch không chồng ngày với kỳ khác.

const ngayThang = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const ngayDu = d => ngayThang(d) + '/' + d.slice(0, 4);

// m: { 'ngay|vi_tri_id|thu_tu': nguoi_id }; nghi: [{ ngay, nguoi_id }] đơn nghỉ đã duyệt; c: danh bạ (PM: id → người).
// Trả danh sách câu báo (không trùng), xếp theo ngày.
export function loiXep(m, nghi, c, hom) {
  const N = new Set((nghi || []).map(r => r.ngay + '|' + r.nguoi_id)), out = [];
  Object.keys(m).sort().forEach(k => {
    const id = m[k], ngay = k.split('|')[0], p = id && c.PM[id];
    if (!id || ngay < hom) return;
    const ten = p ? p.ho_ten : '?';
    const vt = (c.VT || []).find(v => v.id === +k.split('|')[1]);
    if (p && p.khong_truc && (!vt || vt.nhom === 'truc')) out.push(`${ten} không tham gia trực, không xếp ca được`);
    else if (N.has(ngay + '|' + id)) out.push(`Ngày ${ngayThang(ngay)}: ${ten} nghỉ phép, không xếp ca được`);
  });
  return [...new Set(out)];
}
// Riêng các câu nghỉ phép của một ngày (hiện ngay lúc chọn người).
export const loiNghiNgay = (m, nghi, c, ngay, hom) => loiXep(Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith(ngay + '|'))), nghi, c, hom)
  .filter(x => x.startsWith('Ngày '));

// Kỳ mới: từ ngày, đến ngày hợp lệ và không chồng ngày với kỳ đã có. ds: [{ tu_ngay, den_ngay }].
export function loiKy(tu, den, ds) {
  if (!tu || !den) return 'Chọn từ ngày và đến ngày';
  if (den < tu) return 'Đến ngày phải sau từ ngày';
  const k = (ds || []).filter(x => x.tu_ngay <= den && tu <= x.den_ngay).sort((x, y) => x.tu_ngay < y.tu_ngay ? -1 : 1)[0];
  return k ? `Đã có kỳ lịch ${ngayDu(k.tu_ngay)} – ${ngayDu(k.den_ngay)} trùng các ngày này` : null;
}

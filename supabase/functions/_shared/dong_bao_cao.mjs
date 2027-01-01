// Rút lịch công tác thành dòng báo cáo gửi Công ty. Dùng chung cho báo cáo tuần (bao-cao-tuan) và báo cáo tháng (bao-cao-thang).
// JS thuần (không kiểu TypeScript) để Deno nạp được và node kiểm thử được (tests/dong_bao_cao.test.js).
//
// Động từ đầu dòng (anh Linh chốt 04/12/2026, nhắc lại 01/01/2027):
//   - Hội họp, hội nghị, tập huấn… diễn ra TẠI Bệnh viện  -> "Tổ chức …" (họp, hội nghị, hội thảo, lễ) hoặc "Thực hiện …" (tập huấn, lớp…).
//   - Diễn ra ở nơi khác (Công ty, Tập đoàn, Sở, bệnh viện khác…) hoặc trực tuyến do đơn vị khác tổ chức -> "Tham dự …".
//   - Không rõ nơi diễn ra -> "Tham dự …" như trước.
//   - Việc không phải sự kiện (khám sức khỏe, nhận thiết bị…) -> "Thực hiện …". Nội dung đã có sẵn động từ thì giữ nguyên.

export const NN = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/\s+/g, ' ').trim();
const SU_KIEN = /^(tap huan|hoi nghi|hoi thao|hop|hoi chan|lop|khoa hoc|sinh hoat|le |dai hoi|dien dan|toa dam|giao ban|huan luyen)/;
const SU_KIEN_TO_CHUC = /^(hoi nghi|hoi thao|hop|le |dai hoi|dien dan|toa dam|giao ban)/;
const DONG_TU = /^(tham du|thuc hien|to chuc|dua|don|tiep|kiem tra|giam sat|trien khai|lam viec|du |phoi hop|ho tro|ra soat|danh gia|nghiem thu|ky |trao|khai mac|bao cao|xay dung|hoan thien)/;
// Dòng phụ không phải nội dung công việc -> không đưa vào báo cáo
const BO_DONG = /^(thanh phan|tp|dia diem|thoi gian|luu y|ghi chu|chuan bi|nguoi chu tri|chu tri)\b/;
// Nơi diễn ra
const TRUC_TUYEN = /truc tuyen|online|zoom|google meet|\bmeet\b/;
const NGOAI_BV = /cong ty|\bcty\b|tap doan|vpct|\bso\b|so y te|ttyt|trung tam|\btinh\b|doi san xuat|khu cong nghiep|\bkcn\b|ubnd|uy ban|\bxa\b|\bhuyen\b|bhxh|nong truong|thanh pho|\btp\b/;
const TAI_BV = /benh vien da khoa cao su|\bbvdk\b|\bbv\b|toan vien|^benh vien$|hoi truong benh vien|phong giao ban|phong hop giao ban|^khoa |^phong /;

// 'tai_bv' | 'ngoai' | 'truc_tuyen' | '' (không rõ)
export function noiDienRa(noiDung, diaDiem) {
  const d = NN(diaDiem), n = NN(noiDung);
  if (TRUC_TUYEN.test(d) || TRUC_TUYEN.test(n)) return 'truc_tuyen';
  if (d) {
    if (NGOAI_BV.test(d)) return 'ngoai';
    if (/benh vien/.test(d) && !/benh vien da khoa cao su|^benh vien$|hoi truong benh vien|giao ban benh vien/.test(d)) return 'ngoai';
    if (TAI_BV.test(d)) return 'tai_bv';
    return '';
  }
  if (/\b(tai benh vien|tai bv|toan vien)\b/.test(n)) return 'tai_bv';
  return '';
}

// Lịch gõ toàn chữ hoa ("KHÁM SỨC KHỎE ĐỊNH KỲ LẦN 2 CÔNG TY CỔ PHẦN CAO SU BÀ RỊA") -> chữ thường, tên đơn vị sau
// "công ty/tập đoàn/bệnh viện" viết hoa chữ đầu mỗi từ; giữ các chữ viết tắt quen (TNHH, MTV, CP, BV, TTYT…).
const VIET_TAT = new Set(['tnhh', 'mtv', 'cp', 'bv', 'bvdk', 'ttyt', 'bhxh', 'bhyt', 'ksk', 'pccc', 'vn', 'drc', 'csdt', 'ubnd']);
const GIU_THUONG = new Set(['cổ phần', 'cao su']);
export function boChuHoa(s) {
  const chu = s.replace(/[^\p{L}]/gu, '');
  if (chu.length < 8 || chu.replace(/[^\p{Lu}]/gu, '').length / chu.length < 0.8) return s;
  let t = s.toLowerCase().replace(/\p{L}+/gu, (w) => (VIET_TAT.has(NN(w)) ? w.toUpperCase() : w));
  t = t.replace(/(công ty|tập đoàn|bệnh viện|trung tâm)((?:\s+[\p{L}\d]+)+)/gu, (_m, dau, duoi) => {
    let r = duoi.replace(/\p{L}+/gu, (w) => (w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1)));
    for (const g of GIU_THUONG) r = r.replace(new RegExp(g.split(' ').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' '), 'g'), g.charAt(0).toUpperCase() + g.slice(1));
    return dau.charAt(0).toUpperCase() + dau.slice(1) + r;
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function motDong(noiDung, diaDiem) {
  const dong = String(noiDung || '').replace(/\r/g, '').split('\n').map((x) => x.trim()).filter(Boolean);
  let s = boChuHoa(dong[0] || '');
  s = s.replace(/^\s*[-•*–]+\s*/, '').replace(/^\s*\d{1,2}\s*(h|giờ|:)\s*\d{0,2}\s*(-|–|đến)?\s*(\d{1,2}\s*(h|giờ|:)\s*\d{0,2})?\s*[:,-]?\s*/i, '');
  s = s.replace(/\s*\(?\s*(thành phần|tp)\s*[:：].*$/i, '');
  // dấu ; chỉ cắt khi phần sau là chú thích (thành phần, địa điểm…); còn lại là liệt kê -> đổi thành dấu phẩy
  s = s.split(';').map((x) => x.trim()).filter((x, i) => x && (i === 0 || !BO_DONG.test(NN(x)))).join(', ');
  s = s.replace(/\s*(,|–|-)?\s*(lúc|vào lúc)\s+\d{1,2}\s*(h|giờ)\s*\d{0,2}.*$/i, '');
  s = s.replace(/\s+/g, ' ').trim().replace(/[.;,:]+$/, '');
  if (!s) return '';
  const n = NN(s);
  if (!DONG_TU.test(n)) {
    let dt = 'Thực hiện ';
    if (SU_KIEN.test(n)) {
      const noi = diaDiem === undefined ? '' : noiDienRa(noiDung, diaDiem);
      dt = noi === 'tai_bv' ? (SU_KIEN_TO_CHUC.test(n) ? 'Tổ chức ' : 'Thực hiện ') : 'Tham dự ';
    }
    s = dt + s.charAt(0).toLowerCase() + s.slice(1);
  } else s = s.charAt(0).toUpperCase() + s.slice(1);

  // GIỮ các mục liệt kê ở những dòng sau (vd danh sách thiết bị, danh sách đơn vị):
  // báo cáo gửi Công ty phải nêu đủ, không được cụt như "Thực hiện nhận trang thiết bị y tế."
  const muc = dong.slice(1)
    .map((x) => x.replace(/^\s*(\d{1,2}\s*[.)]|[-•*–+])\s*/, '').replace(/\s+/g, ' ').replace(/[.;,:]+$/, '').trim())
    .filter((x) => x.length > 1 && x.length <= 120 && !BO_DONG.test(NN(x)));
  if (muc.length) {
    const HOA = (c) => !!c && c === c.toUpperCase() && c !== c.toLowerCase();
    // giữ nguyên chữ hoa nếu là tên riêng/viết tắt (BV, CSDT, TTYT…), còn lại viết thường cho liền câu
    const ds = muc.map((x) => (HOA(x.charAt(0)) && HOA(x.charAt(1)) ? x : x.charAt(0).toLowerCase() + x.slice(1)));
    s = s.replace(/[:.]+$/, '') + ': ' + ds.join(', ');
    if (s.length > 400) s = s.slice(0, 397).replace(/,[^,]*$/, '') + '…';
  }
  return s.replace(/[.]+$/, '') + '.';
}

export const DONG_DUY_TRI = '- Duy trì công tác tiếp nhận cấp cứu, khám chữa bệnh.';

// Mỗi lịch một dòng "- …", xếp theo ngày giờ, bỏ dòng trùng.
export function dongLich(rows) {
  const xep = [...rows].sort((a, b) => (a.ngay + (a.gio_bd || '')).localeCompare(b.ngay + (b.gio_bd || '')));
  const thay = new Set(), out = [];
  for (const r of xep) {
    const d = motDong(r.noi_dung, r.dia_diem || '');
    if (!d) continue;
    const k = NN(d);
    if (thay.has(k)) continue;
    thay.add(k); out.push('- ' + d);
  }
  return out;
}
// Kỳ báo cáo không có lịch thì vẫn có dòng duy trì; kế hoạch luôn kết bằng dòng duy trì.
export const dongCongViec = (rows) => { const d = dongLich(rows); return d.length ? d : [DONG_DUY_TRI]; };
export const dongKeHoach = (rows) => [...dongLich(rows), DONG_DUY_TRI];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Điền mẫu Word: ô {{CONG_VIEC}} và {{KE_HOACH}} nhân đoạn theo số dòng; các ô {{X}} khác lấy từ giaTri.
export function dienMau(xml, giaTri, congViec, keHoach) {
  const nhan = (token, dong) => {
    const i = xml.indexOf('{{' + token + '}}');
    if (i < 0) throw new Error('Mẫu thiếu ô {{' + token + '}}');
    const a = xml.lastIndexOf('<w:p ', i), b = xml.indexOf('</w:p>', i) + 6;
    const mau = xml.slice(a, b).replace(/ w14:(paraId|textId)="[^"]*"/g, '');
    xml = xml.slice(0, a) + dong.map((d) => mau.replace('{{' + token + '}}', esc(d))).join('') + xml.slice(b);
  };
  nhan('CONG_VIEC', congViec);
  nhan('KE_HOACH', keHoach);
  return xml.replace(/\{\{([A-Z_]+)\}\}/g, (_m, k) => { if (!(k in giaTri)) throw new Error('Ô lạ {{' + k + '}}'); return esc(giaTri[k]); });
}

// Lớp nghiệp vụ màn Soạn văn bản: thứ bậc hiệu lực, cách viết dòng "Căn cứ ..." theo thể thức,
// dựng thân văn bản từ khung mục và các ô người soạn điền. Chạy được bằng node (không đụng màn hình).
// Nghiệp vụ gốc lấy từ kho app-van-ban-tram-y-te của anh Linh, sửa lại cho bệnh viện.
import * as DL from './du_lieu.js';
import { toi } from '../chung/phien.js';

// Thứ bậc hiệu lực: Luật trước, rồi Pháp lệnh, Nghị định... Cùng cấp thì văn bản cũ đứng trước.
// Gồm cả văn bản của Đảng (Điều lệ Đảng, Chỉ thị, Kết luận, Quy định, Hướng dẫn, Thông tri)
// vì nghiệp vụ soạn văn bản sẽ dùng cho cả khối Đảng và đoàn thể.
export const THU_BAC = ['Điều lệ Đảng', 'Hiến pháp', 'Luật', 'Bộ luật', 'Pháp lệnh', 'Nghị quyết', 'Nghị định',
  'Chỉ thị', 'Kết luận', 'Quyết định', 'Quy định', 'Quy chế', 'Thông tư', 'Thông tư liên tịch',
  'Thông tri', 'Hướng dẫn', 'Văn bản hợp nhất', 'Quy chuẩn', 'Điều lệ', 'Đề án', 'Kế hoạch',
  'Chương trình', 'Công văn', 'Thông báo', 'Văn bản khác'];
export const HET_HIEU_LUC = 'Hết hiệu lực';
export const CHUA_CO = 'Chưa có văn bản';

// Văn bản của tỉnh, thành phố, Sở, Công ty và của chính bệnh viện xếp sau văn bản trung ương.
const TU_NOI_BO = ['bệnh viện', 'công ty', 'sở ', 'ubnd', 'ủy ban', 'tỉnh', 'thành phố', 'hđnd'];
export function laVbNoiBo(cc) {
  const cq = (cc.co_quan || '').toLowerCase();
  return TU_NOI_BO.some(t => cq.includes(t));
}

export function khoaSapXep(cc) {
  const loai = cc.loai || 'Văn bản khác';
  let bac = THU_BAC.indexOf(loai);
  if (bac < 0) bac = THU_BAC.length;
  if (laVbNoiBo(cc)) bac += 100;
  if (cc.trang_thai === CHUA_CO && !cc.so_hieu) bac += 200;
  return [bac, (cc.ngay || '9999-99-99').replace(/-/g, '')];
}

export function sapTheoThuBac(ds) {
  return (ds || []).slice().sort((a, b) => {
    const x = khoaSapXep(a), y = khoaSapXep(b);
    return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0);
  });
}

// Nghị định 30/2020: ngày dưới 10 và tháng 1, 2 phải thêm số 0 phía trước.
export function vietNgay(ngay) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ngay || ''));
  if (!m) return '';
  const thang = Number(m[2]), ngayTrongThang = Number(m[3]);
  return ` ngày ${String(ngayTrongThang).padStart(2, '0')} tháng ${thang < 3 ? String(thang).padStart(2, '0') : thang} năm ${m[1]}`;
}

// Giữ nguyên từ viết tắt kiểu QCVN, chỉ hạ chữ đầu của câu chữ thường.
function thuongChuDau(s) {
  s = (s || '').trim();
  if (!s || (s.length > 1 && s[1] === s[1].toUpperCase() && /[A-ZĐ]/.test(s[1]))) return s;
  return s[0].toLowerCase() + s.slice(1);
}

function nguoiBanHanh(cc) {
  const cq = (cc.co_quan || '').trim(), loai = cc.loai || '';
  if (loai === 'Thông tư' || loai === 'Thông tư liên tịch') {
    return cq.split(/\s*-\s*|\s*,\s*| và /).filter(Boolean)
      .map(bo => bo.startsWith('Bộ ') ? 'Bộ trưởng ' + bo : bo).join(' và ');
  }
  if (loai === 'Quyết định' && /^UBND/.test(cq)) return 'Ủy ban nhân dân' + cq.slice(4);
  return cq;
}

// Dòng căn cứ đầy đủ, chưa có dấu ; hay . ở cuối.
export function vietDongCanCu(cc) {
  const loai = (cc.loai || '').trim(), soHieu = (cc.so_hieu || '').trim();
  let trichYeu = (cc.trich_yeu || '').trim();
  const ngay = vietNgay(cc.ngay);
  if (!soHieu) return 'Căn cứ ' + trichYeu;
  if (loai === 'Luật' || loai === 'Bộ luật' || loai === 'Pháp lệnh' || /^(Luật|Bộ luật|Pháp lệnh) /.test(trichYeu)) {
    let suaDoi = '';
    const m = /\s*\((đã được sửa đổi[^)]*)\)\s*$/.exec(trichYeu);
    if (m) { suaDoi = ' (' + m[1] + ')'; trichYeu = trichYeu.slice(0, m.index); }
    return `Căn cứ ${trichYeu} số ${soHieu}${ngay}${suaDoi}`;
  }
  if (loai === 'Văn bản hợp nhất') return `Căn cứ ${loai} số ${soHieu}${ngay} của ${cc.co_quan || ''} hợp nhất ${trichYeu}`;
  if (loai === 'Quy chuẩn') return `Căn cứ ${trichYeu} ${soHieu}`;
  const nbh = nguoiBanHanh(cc);
  return `Căn cứ ${loai} số ${soHieu}${ngay}` + (nbh ? ` của ${nbh}` : '') + ' ' + thuongChuDau(trichYeu);
}

// Mọi căn cứ kèm dòng sẽ in ra, đã sắp thứ bậc — dùng cho danh sách chọn.
export function dsCanCuHienThi(ds) {
  return sapTheoThuBac(ds).map(cc => ({ ...cc, dong: vietDongCanCu(cc), noiBo: laVbNoiBo(cc) }));
}

// Các căn cứ đã chọn: bỏ văn bản hết hiệu lực, sắp thứ bậc.
export function canCuDaChon(ds, ids) {
  const chon = new Set((ids || []).map(Number));
  return sapTheoThuBac((ds || []).filter(cc => chon.has(Number(cc.id)) && cc.trang_thai !== HET_HIEU_LUC))
    .map(cc => ({ ...cc, dong: vietDongCanCu(cc) }));
}

// Tìm theo số hiệu, trích yếu, nội dung áp dụng (không dấu). 2.15.0: gõ nhiều chữ thì căn cứ phải có đủ các chữ
// ("nd 96" ra 96/2023/NĐ-CP), không cần đúng thứ tự.
const boDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const cacChu = tu => boDau(tu).split(/\s+/).filter(Boolean);
export function locCanCu(ds, tu, linhVuc) {
  const t = cacChu(tu);
  return (ds || []).filter(cc => {
    if (linhVuc && !String(cc.linh_vuc || '').includes(linhVuc)) return false;
    if (!t.length) return true;
    const k = boDau(`${cc.loai || ''} ${cc.so_hieu || ''} ${cc.trich_yeu || ''} ${cc.noi_dung_ap_dung || ''} ${cc.co_quan || ''}`);
    return t.every(w => k.includes(w));
  });
}

// 2.15.0: danh mục để chọn bỏ văn bản hết hiệu lực (sheet HuongDan: "Hết hiệu lực: app không gợi ý"),
// trừ căn cứ bản nháp đã chọn từ trước để người soạn còn thấy mà bỏ tích.
export function canCuChonDuoc(ds, ids) {
  const chon = new Set((ids || []).map(Number));
  return (ds || []).filter(cc => cc.trang_thai !== HET_HIEU_LUC || chon.has(Number(cc.id)));
}

// 2.15.0: ô tìm loại văn bản (mục 1), theo tên và mô tả của khung.
export function locMau(ds, tu) {
  const t = cacChu(tu);
  if (!t.length) return ds || [];
  return (ds || []).filter(m => { const k = boDau(`${m.ten || ''} ${m.mo_ta || ''} ${m.ky_hieu || ''}`); return t.every(w => k.includes(w)); });
}

// Căn cứ gợi ý sẵn cho một nhóm nhiệm vụ (bảng đối chiếu ghi theo số hiệu).
export function goiYCanCu(doiChieu, canCu, nhom) {
  const d = (doiChieu || []).find(x => x.nhom === nhom);
  if (!d || !d.so_hieu_ds) return [];
  const ds = d.so_hieu_ds.split(';').map(s => s.trim()).filter(Boolean);
  return (canCu || []).filter(cc => cc.so_hieu && ds.includes(cc.so_hieu) && cc.trang_thai !== HET_HIEU_LUC).map(cc => Number(cc.id));
}

// Nhóm nhiệm vụ -> các nội dung V/v, để màn hình vẽ theo nhóm.
export function theoNhom(nhiemVu) {
  const map = new Map();
  for (const v of nhiemVu || []) {
    if (!map.has(v.nhom)) map.set(v.nhom, []);
    map.get(v.nhom).push(v);
  }
  return [...map.entries()].map(([nhom, ds]) => ({ nhom, ds }));
}

// Bỏ tên loại lặp ở đầu trích yếu: khung Quyết định + "Quyết định thành lập tổ" -> "Thành lập tổ".
export function boTenLoaiLap(loaiTen, veViec) {
  const goc = (veViec || '').trim();
  let v = goc.replace(/^về việc\s*/i, '');
  const t = (loaiTen || '').trim();
  if (t && v.toLowerCase().startsWith(t.toLowerCase() + ' ')) v = v.slice(t.length + 1).trim();
  if (v !== goc) v = v.charAt(0).toUpperCase() + v.slice(1);
  return v;
}

const TEN_LOAI = { to_trinh: 'Tờ trình', quyet_dinh: 'Quyết định', ke_hoach: 'Kế hoạch',
  bao_cao: 'Báo cáo', thong_bao: 'Thông báo', giay_moi: 'Giấy mời' };
export const loaiTenCuaKhung = mau => (mau && TEN_LOAI[mau.loai]) || 'Văn bản';

// Số La Mã cho tiêu đề mục (I, II, ... XII là quá đủ cho một văn bản hành chính).
const LA_MA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const soLaMa = n => LA_MA[n - 1] || String(n);

// Dựng thân văn bản: các dòng căn cứ + khung mục đã thay thông tin người soạn điền.
// Chỗ nào người soạn chưa điền mà mục vẫn phải có thì để [...] cho người ký thấy ngay.
export function dungThan(mau, veViec, oNhap, dsChon, donViSoan) {
  if (!mau) return '';
  const vv = boTenLoaiLap(loaiTenCuaKhung(mau), veViec);
  const o = {};
  for (const [k, v] of Object.entries(oNhap || {})) o[k] = typeof v === 'string' ? v.trim() : v;
  const dongCanCu = (dsChon || []).map((cc, i) => cc.dong + (i === dsChon.length - 1 ? ',' : ';')).join('\n');
  const chung = {
    can_cu: dongCanCu,
    don_vi_soan: donViSoan || 'Phòng Tổ chức Hành chính',
    vv_thuong: thuongChuDau(vv) || '[...]',
    vv_hoa: vv || '[...]',
  };
  const cacDong = [];
  let soMuc = 0;
  for (const muc of mau.khung_muc || []) {
    const maTrong = [...String(muc.cau_mau || '').matchAll(/\{([a-z_]+)\}/g)].map(m => m[1])
      .filter(k => !(k in chung));
    if (muc.bo_khi_trong && maTrong.length && maTrong.every(k => !o[k])) continue;
    let nd = String(muc.cau_mau || '');
    for (const [k, v] of Object.entries(chung)) nd = nd.split('{' + k + '}').join(v);
    for (const [k, v] of Object.entries(o)) if (typeof v === 'string') nd = nd.split('{' + k + '}').join(v || '[...]');
    nd = nd.replace(/\{[a-z_]+\}/g, '[...]').trim();
    if (!nd) continue;
    // Mục nào bị bỏ thì các mục sau dồn số lên, không để nhảy số I, II, III, V.
    if (muc.tieu_de) cacDong.push(soLaMa(++soMuc) + '. ' + muc.tieu_de);
    cacDong.push(nd);
  }
  return cacDong.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Kiểm trước khi dựng Word. Trả câu báo, hoặc '' nếu đủ.
export function kiemForm(mau, veViec, oNhap, dsChon) {
  if (!mau) return 'Chọn loại văn bản';
  if (!String(veViec || '').trim()) return 'Ghi nội dung Về việc';
  if (String(veViec).trim().length > 300) return 'Nội dung Về việc quá dài, rút gọn còn một dòng';
  // Ô nào bắt buộc do khung khai báo (cột o_nhap), không gán cứng theo mã ô.
  for (const x of (mau.o_nhap || [])) {
    if (x.bat_buoc && !String((oNhap || {})[x.ma] || '').trim()) return 'Điền mục "' + x.nhan + '"';
  }
  if (!(dsChon || []).length) return 'Chọn ít nhất một căn cứ pháp lý';
  return '';
}

// Nhắc, không chặn: tờ trình và quyết định của bệnh viện cần có căn cứ của chính bệnh viện,
// vì người ký là người được phân công, ủy quyền ký.
export function nhacCanCu(dsChon) {
  const loi = [];
  if (!(dsChon || []).some(cc => /bệnh viện|công ty/i.test(cc.co_quan || ''))) {
    loi.push('Chưa có căn cứ của bệnh viện hoặc của Công ty.');
  }
  const canKiem = (dsChon || []).filter(cc => cc.trang_thai === 'Cần kiểm tra' || cc.trang_thai === 'Cần đối chiếu');
  if (canKiem.length) loi.push(canKiem.length + ' căn cứ đang ở trạng thái cần kiểm tra lại.');
  const chuaTra = (dsChon || []).filter(cc => !cc.da_tra);
  if (chuaTra.length) loi.push(chuaTra.length + ' căn cứ chưa tra lại số hiệu, ngày ban hành.');
  return loi;
}

// ---- gọi lớp dữ liệu ----
export async function moMan() {
  const d = await DL.moVanBan();
  return { ...d, canCu: dsCanCuHienThi(d.canCu), nhom: theoNhom(d.nhiemVu) };
}

export const dsNhap = () => DL.dsNhap((toi() || {}).id);
export const layNhap = id => DL.layNhap(id);
export const xoaNhap = id => DL.xoaNhap(id);
export const taiNhap = id => DL.taiNhap(id);

export async function luuNhap(id, o) {
  if (id) { await DL.suaNhap(id, o); return id; }
  const me = toi();
  if (!me || !me.id) throw new Error('Chưa đăng nhập');
  return DL.themNhap(me.id, o);
}

// Lưu bản nháp rồi dựng file Word. Trả {ten, url, nhapId} hoặc {loi}.
// viecId (2.9.0): văn bản soạn từ một công việc, lưu kèm để người xem việc thấy văn bản.
export async function dungWord(mau, veViec, oNhap, dsChon, canCuIds, nhapId, donViSoan, viecId = null) {
  const loi = kiemForm(mau, veViec, oNhap, dsChon);
  if (loi) return { loi };
  const than = dungThan(mau, veViec, oNhap, dsChon, donViSoan);
  let id = nhapId;
  try {
    id = await luuNhap(nhapId, { mauMa: mau.ma, veViec, oNhap, canCuIds, duToan: [], viecId });
  } catch (e) { return { loi: 'Không lưu được bản nháp: ' + (e.message || e) }; }
  const r = await DL.ghepWord({ mau_ma: mau.ma, ve_viec: boTenLoaiLap(loaiTenCuaKhung(mau), veViec), than, nhap_id: id });
  if (r.loi) return { loi: r.loi, nhapId: id };
  return { ...r, nhapId: id };
}

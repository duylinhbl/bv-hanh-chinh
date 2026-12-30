// 2.21.0: chặn ký hiệu không đúng khoa/phòng, không đúng lịch trực; bảng công luôn khớp lịch trực.
// Anh Linh 25–26/12: "khoa kb ko có chấm công TC và Tp…", "chặn hẳn", kiểm theo người lấy lịch trực ngày đó, "Đồng ý cả 6", "phải chặt chẽ".
const { kiem, ket } = require('./lib.js'), path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  console.log('Máy chủ: kiểm ký hiệu, khóa bảng công');
  const s = doc('supabase/sql/2.21.0_kiem_ky_hieu.sql');
  kiem(/Phần 0: đối chiếu/.test(s) && (s.match(/'[0-9a-f]{32}'\)/g) || []).length === 9, 'chốt md5 9 hàm đang chạy trước khi sửa');
  kiem(/Có hàm ghi lịch trực chưa được kiểm khóa bảng công/.test(s), 'dừng nếu có hàm ghi lịch trực chưa biết');
  kiem(/sao_luu_ham_2210/.test(s) && /-- ===== HOÀN TÁC/.test(s) && /2\.21\.0 Phần 4: đạt/.test(s), 'sao lưu hàm, tự kiểm, HOÀN TÁC');
  kiem(/create table public\.dm_khoa_ky_hieu/.test(s) && /co_quyen\('cham_cong_toan_vien'\)/.test(doc('supabase/sql/2.16.0_cham_cong.sql')) && /p_loai = 'khoa_ky_hieu'/.test(s), 'danh mục ký hiệu riêng khoa/phòng, chỉ người có quyền Chấm công toàn viện (TCKT) sửa');
  kiem(/\('PHÒNG TCHC', array\['TC','TP','B','B1\/2'\]\)/.test(s) && /\('KHOA KHÁM BỆNH', array\['T','I','B','B1\/2','BX'\]\)/.test(s), 'bảng anh soát: TC, TP chỉ ở TCHC; Khám bệnh không có TC, TP');
  kiem(/v_loi := ky_hieu_loi\(v_n, v_b\.khoa_phong_id, v_d, v_kh\)/.test(s), 'ghi ô tay: máy chủ chặn');
  kiem(/Còn % ô không khớp lịch trực hoặc danh mục ký hiệu/.test(s), 'còn ô lệch thì không xác nhận được');
  kiem(['khth_duyet_doi', 'khth_xac_nhan_don_nghi', 'luu_lich_truc', 'xoa_ky_truc'].every(h => new RegExp(`'public\\.${h}\\(`).test(s)) &&
       (s.match(/perform kiem_khoa_(cong|lich_doi)\(/g) || []).length >= 5, 'mọi đường đổi lịch trực đều kiểm bảng công đã xác nhận');
  kiem(/ngay_qua < \(date_trunc\('month', hom\) - interval '1 month'\)::date/.test(s), 'KHTH sửa được ngày đã qua từ đầu tháng trước');
  kiem(/coalesce\(\(r->>'tru_chuyen_can'\)::numeric, tru_chuyen_can\)/.test(s), 'sửa lỗi Lưu số công (không gửi cột trừ chuyên cần)');
  kiem(/bang_cong_lech/.test(doc('tools/doi_chieu_cong_lich.sql')), 'công cụ đối chiếu liệt kê ô lệch');

  console.log('App: cùng luật, cùng câu báo');
  const KH = await import(path.join(R, 'src/cham_cong/nghiep_vu_ky_hieu.js'));
  const ds = [['X', true], ['1/2', true], ['P', true], ['T', false, 'ca'], ['I', false, 'ca'], ['TC', false, 'ca'], ['TP', false, 'ca'], ['B', false, 'bu'], ['BX', false, 'bu']]
    .map(([ma, dung_chung, kiem_lich]) => ({ ma, ten: ma, hoat_dong: true, dung_chung, kiem_lich: kiem_lich || null }));
  const mo = (khoa, rieng, ca, bu = [], khongBu = [], lech = []) => {
    const S = { khoa: { id: 'k', ten: khoa }, dm: { ky_hieu: ds }, kh: Object.fromEntries(ds.map(k => [k.ma, k])) };
    S.kiem = KH.dungKiem({ kh_rieng: rieng, ca, bu, khong_bu: khongBu, lech }); return S;
  };
  const a = { id: 'a', ho_ten: 'Nguyễn Văn A' }, q = { id: 'q', ho_ten: 'Bùi Minh Quốc' };
  const noi = mo('KHOA NỘI', ['T', 'I', 'B', 'BX'], [{ n: 'a', d: '2026-12-12', k: ['T'] }, { n: 'a', d: '2026-12-20', k: ['TC'] }, { n: 'a', d: '2026-12-22', k: [] }], ['a']);
  kiem(KH.loiKyHieu(noi, a, '2026-12-12', 'T') === null, 'T đúng ca được');
  kiem(KH.loiKyHieu(noi, a, '2026-12-13', 'T') === 'Nguyễn Văn A không có ca trực ngày 13/12, không chấm được T', 'T ngày không có ca: chặn, câu báo như đã chốt');
  kiem(KH.loiKyHieu(noi, a, '2026-12-12', 'I') === 'Nguyễn Văn A ngày 12/12 trực ca T, không chấm được I', 'khác ca trên lịch: chặn');
  kiem(KH.loiKyHieu(noi, a, '2026-12-22', 'T') === 'Nguyễn Văn A ngày 22/12 trực ngoại viện, không chấm được T', 'ngày trực ngoại viện: chặn T');
  kiem(KH.loiKyHieu(noi, a, '2026-12-14', 'TC') === 'KHOA NỘI không dùng ký hiệu TC', 'ký hiệu khoa không dùng: chặn');
  kiem(KH.loiKyHieu(noi, a, '2026-12-20', 'TC') === null, 'đổi trực sang ca tài xế: TC đúng ca vẫn được (lịch trực là chuẩn)');
  kiem(KH.loiKyHieu(noi, a, '2026-12-14', 'B') === null && KH.loiKyHieu(noi, a, '2026-12-14', 'X') === null && KH.loiKyHieu(noi, a, '2026-12-14', '1/2') === null, 'B (có ca bù), X, 1/2 được');
  const b = { id: 'b', ho_ten: 'Trần Thị B' };
  kiem(KH.loiKyHieu(noi, b, '2026-12-14', 'B') === 'Trần Thị B không có ca trực trong tháng 12/2026, không chấm được B', 'B không có ca trong tháng: chặn');
  const khth = mo('PHÒNG KHTH', ['I', 'B'], [{ n: 'q', d: '2026-12-05', k: ['I'] }], [], ['q']);
  kiem(KH.loiKyHieu(khth, q, '2026-12-05', 'I') === null && KH.loiKyHieu(khth, q, '2026-12-06', 'B') === 'Bùi Minh Quốc trực không bù, không chấm được B', 'Ban Giám đốc: I đúng ca, không B');
  const kb = mo('KHOA KHÁM BỆNH', ['T', 'I', 'B', 'BX'], []);
  // 3.0.0 (anh Linh 30/12: mở full ký hiệu): nút chọn có mọi ký hiệu; lệch lịch, không thuộc khoa chỉ báo, không chặn ghi.
  kiem(KH.kyHieuDuoc(kb, a, '2026-12-14').some(k => k.ma === 'TC') && KH.lechKyHieu(kb, a, '2026-12-14', 'TC') !== null && KH.loiChan(kb, '2026-12-14', 'TC') === null,
    '3.0.0 Khám bệnh: chọn được TC, chỉ báo lệch, không chặn');
  kiem(KH.loiChanNhieuNgay(noi, ['2026-12-12', '2026-12-13'], 'T') === null, '3.0.0 chép nhiều ngày ký hiệu lệch lịch: không chặn');
  const le = mo('KHOA NỘI', [], [], [], [], [{ n: 'a', d: '2026-12-12', loi: 'x' }]);
  kiem(KH.loiO(le, 'a', '2026-12-12') === 'x' && KH.soLech(le) === 1 && KH.loiXacNhan(le) === null, '3.0.0 ô lệch tô đỏ, không chặn xác nhận');
  { const cu = { khoa: { ten: 'KHOA NỘI' }, dm: { ky_hieu: ds }, kh: {}, kiem: KH.dungKiem({}) };
    kiem(KH.loiKyHieu(cu, a, '2026-12-13', 'TC') === null && KH.kyHieuDuoc(cu, a, '2026-12-13').length === ds.length, 'máy chủ chưa có 2.21.0: app không chặn (đưa app trước SQL vẫn chấm được)'); }
  try { KH.luuKyHieuKhoa(noi, ['X']); kiem(false, 'không cho ký hiệu chung vào danh mục riêng'); } catch (e) { kiem(/ký hiệu chung/.test(e.message), 'không cho ký hiệu chung vào danh mục riêng'); }

  console.log('Ba lớp');
  const g = doc('src/cham_cong/giao_dien.js'), k = doc('src/cham_cong/nghiep_vu_ky_hieu.js');
  kiem(/KH\.kyHieuDuoc\(S, n, ngay\)/.test(g) && /' lech'/.test(g) && /KH\.soLech\(S\)/.test(g) && /KH\.dsLech\(S\)/.test(g), 'màn hình: nút chọn, ô lệch đỏ, danh sách ô lệch, xác nhận nêu số ô lệch');
  kiem(!/mayChu|\.rpc\(|document|innerHTML/.test(k), 'module kiểm không gọi máy chủ trực tiếp, không đụng màn hình');
  kiem(/KH\.dungKiem\(r\)/.test(doc('src/cham_cong/nghiep_vu.js')), 'mở bảng dựng dữ liệu kiểm');
  { const [x, y] = (doc('sw.js').match(/const VS='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number); kiem(x > 2 || (x === 2 && y >= 21), 'phiên bản từ 2.21.0'); }
  ket('v2210 kiểm ký hiệu chấm công');
})().catch(e => { console.error(e); process.exit(1); });

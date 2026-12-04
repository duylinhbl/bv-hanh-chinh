// Báo cáo công tác tuần gửi VP Công ty — chạy 15h thứ Năm (Edge Function `bao-cao-tuan` gọi sang).
//
// Tệp này CHỈ chứa hàm; doPost nằm ở CauNoi_BangThuChi.gs và đã có sẵn route:
//      if (/^bc_/.test(b.action)) { ... bcMau / bcGui ... }
// Không khai báo TOKEN hay TAB ở đây: mọi tệp .gs trong một dự án dùng chung phạm vi biến.
//
// Điều kiện vận hành:
//  1) Chia sẻ "MAU BAO CAO CONG TAC TUAN.docx" và thư mục lưu báo cáo (quyền Chỉnh sửa)
//     cho tài khoản chạy script.
//  2) Lần đầu chạy tay hàm bcCapQuyen() trong trình soạn thảo để Google xin quyền MailApp + Drive.
//
// Khôi phục 04/12/2026 từ bản anh Linh chép ra khỏi Apps Script. Trước đó tệp này KHÔNG có
// trong repo — mất dự án là mất luôn mã.
const BC_MAU_ID = '1nI4i3s6HQ0EcCILjezM5hYsz0t-PMPpI';      // MAU BAO CAO CONG TAC TUAN.docx (có các ô {{...}})
const BC_THU_MUC = '1VhAksV8C_GfX6EHC6n5tr4OG1WAQQVkZ';      // nơi lưu các báo cáo đã gửi
// Chỉ gửi tới các địa chỉ này. Danh sách trắng là chốt chặn cuối: dù app hay Edge Function
// có bị sai, thư cũng không đi ra ngoài được. Thêm địa chỉ mới thì sửa ở đây và chỉ ở đây.
const BC_NGUOI_NHAN_HOP_LE = [
  'vanphong@caosudautieng.com.vn',   // VP Công ty — báo cáo tuần
  'duylinhbl@gmail.com',             // anh Linh — bcc, bản lưu
  'binh_hc@yahoo.com',               // ông Hồng Chí Bình — báo cáo tháng
  'khdt@caosudautieng.com.vn',       // Phòng KHĐT (QLĐT&XD) — báo cáo tháng + tổng hợp
];
// Tách "a@x; b@y" hoặc mảng thành danh sách sạch, và chặn địa chỉ ngoài danh sách trắng.
function bcLocNguoiNhan(v) {
  const ds = (Array.isArray(v) ? v : String(v || '').split(/[,;]/))
    .map(function (x) { return String(x).trim().toLowerCase(); })
    .filter(function (x) { return x; });
  const la = ds.filter(function (x) { return BC_NGUOI_NHAN_HOP_LE.indexOf(x) < 0; });
  return { ds: ds, la: la };
}
function bcMau() {
  try {
    const f = DriveApp.getFileById(BC_MAU_ID);
    return { ok: true, b64: Utilities.base64Encode(f.getBlob().getBytes()) };
  } catch (err) { return { ok: false, loi: 'Không đọc được mẫu Word (đã chia sẻ cho tài khoản chạy script chưa?): ' + err }; }
}
function bcGui(b) {
  try {
    // Nhận một hoặc nhiều người nhận: báo cáo tháng gửi ông Bình KÈM Phòng KHĐT.
    const to = bcLocNguoiNhan(b.to);
    if (!to.ds.length) return { ok: false, loi: 'Chưa có địa chỉ nhận' };
    if (to.la.length) return { ok: false, loi: 'Địa chỉ nhận không nằm trong danh sách cho phép: ' + to.la.join(', ') };
    const cc = bcLocNguoiNhan(b.cc);
    if (cc.la.length) return { ok: false, loi: 'Địa chỉ CC không nằm trong danh sách cho phép: ' + cc.la.join(', ') };
    const blob = Utilities.newBlob(Utilities.base64Decode(b.b64), b.mime, b.filename);
    if (blob.getBytes().length < 20000) return { ok: false, loi: 'File Word quá nhỏ, nghi lỗi' };
    const opt = { attachments: [blob], name: 'Bệnh viện đa khoa Cao su Dầu Tiếng', replyTo: b.reply_to || '' };
    if (b.bcc && BC_NGUOI_NHAN_HOP_LE.indexOf(String(b.bcc).toLowerCase()) >= 0) opt.bcc = b.bcc;
    if (cc.ds.length) opt.cc = cc.ds.join(',');
    MailApp.sendEmail(to.ds.join(','), b.subject, b.body, opt);
    let luu = false;
    try { DriveApp.getFolderById(BC_THU_MUC).createFile(blob); luu = true; } catch (err) { /* thư mục chưa chia sẻ: thư vẫn đã gửi */ }
    return { ok: true, luu_drive: luu };
  } catch (err) { return { ok: false, loi: String(err) }; }
}
function bcCapQuyen() { DriveApp.getFileById(BC_MAU_ID).getName(); MailApp.getRemainingDailyQuota(); }

// Nhân viên soạn thông báo -> trưởng bộ phận kiểm duyệt -> app mới gửi đi.
// Trưởng bộ phận, BGĐ, TCHC, quản trị phát thẳng. (Anh Linh chốt 08/12.)
const fs=require('fs');const d=__dirname+'/../';
const app=fs.readFileSync(d+'app.js','utf8');
let dat=0,loi=0;
const kiem=(ok,ten)=>{ok?(dat++,console.log('  ✓ '+ten)):(loi++,console.log('  ✗ '+ten))};

kiem(/sb\.rpc\('tu_phat_duoc'\)/.test(app) && /TUPHAT=!!\(tp&&tp\.data\)/.test(app),
  'app hỏi máy chủ xem mình phát thẳng được hay phải qua duyệt — không tự suy từ vai trò');
// Phạm vi phát (anh Linh chốt 08/12): chỉ 4 đơn vị có cờ mới phát toàn viện,
// trưởng khoa chỉ gửi trong khoa mình.
kiem(/sb\.rpc\('pham_vi_phat'\)/.test(app) && /PHATPV=\(pv&&pv\.data\)\|\|'khong'; PHAT=PHATPV!=='khong'/.test(app),
  'phạm vi phát do máy chủ trả lời, app không tự suy từ vai trò');
kiem(/const chiKhoa=PHATPV==='khoa'/.test(app),
  'app biết trường hợp chỉ gửi được trong khoa mình');
kiem(/trưởng khoa không gửi ra toàn viện/.test(app),
  'trưởng khoa không thấy lựa chọn toàn viện, và màn hình nói rõ vì sao');
kiem(/const toan=chiKhoa\?false:\$\('#pv'\)\.value==='all', ids=chiKhoa\?\[me\.khoa_phong_id\]/.test(app),
  'trưởng khoa gửi thì nơi nhận ép về khoa mình');
kiem(/if\(\$\('#pv'\)\)\$\('#pv'\)\.onchange/.test(app),
  'không còn ô chọn nơi nhận thì app không gọi vào ô rỗng');
kiem(/p_sua_id:cu\?cu\.id:null/.test(app),
  'tin bị trả lại thì sửa trên chính tin đó, không đẻ ra tin mới');
kiem(/TUPHAT\?'Phát thông báo':'Gửi trưởng bộ phận duyệt'/.test(app),
  'chữ trên nút nói đúng việc sắp xảy ra');
kiem(/TUPHAT\?'Đã phát thông báo':'Đã gửi trưởng bộ phận duyệt'/.test(app),
  'lời báo sau khi bấm cũng nói đúng việc đã xảy ra');
kiem(/Tin sẽ chuyển cho trưởng bộ phận xem trước/.test(app),
  'ngay trong form đã báo trước là tin phải qua duyệt');
kiem(/rpc\('duyet_duoc_tin_cua',\{p_tac_gia:t\.nguoi_phat\}\)/.test(app),
  'quyền duyệt do máy chủ trả lời theo tác giả, không đoán ở máy người dùng');
kiem(/if\(!ok&&!y\)return toast\('Ghi ý kiến để người soạn biết sửa gì'\)/.test(app),
  'trả lại thì bắt buộc ghi ý kiến');
kiem(/rpc\('duyet_thong_bao',\{p_id:id,p_dong_y:ok,p_y_kien:y\}\)/.test(app),
  'duyệt và trả lại đi qua cùng một hàm máy chủ');
kiem(/t\.trang_thai==='cho_duyet'\?'<span class="tag amb">Chờ duyệt<\/span> ':'<span class="tag red">Bị trả lại<\/span> '/.test(app),
  'danh sách phân biệt rõ tin chờ duyệt và tin bị trả lại');
kiem(/const cho=\(tbs\|\|\[\]\)\.filter\(t=>t\.trang_thai&&t\.trang_thai!=='da_phat'\)/.test(app),
  'tin chưa phát đưa lên đầu danh sách');
kiem(/if\(\$\('#slai'\)\)\$\('#slai'\)\.onclick=\(\)=>formTB\(t\)/.test(app),
  'tác giả sửa lại được tin bị trả về, form mở sẵn nội dung cũ');

console.log((loi?'✗':'✓')+' duyet_thong_bao: '+dat+' đạt, '+loi+' lỗi');
process.exit(loi?1:0);

const fs=require('fs'); const {chromium}=require('playwright');
const A=JSON.parse(fs.readFileSync('/tmp/qrto/a.json','utf8'));

const buoc=(ds)=>ds.map((t,i)=>`<li><em class="so">${i+1}</em><span>${t}</span></li>`).join('');

const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:210mm;height:297mm;padding:14mm 15mm 10mm;background:#fff;color:#12261F;
 font-family:Inter,'Be Vietnam Pro',system-ui,sans-serif;-webkit-font-smoothing:antialiased;
 display:flex;flex-direction:column}
.dau{display:flex;align-items:center;gap:10px;padding-bottom:9px;border-bottom:2px solid #0B4A36}
.dau img{width:40px;height:40px;object-fit:contain}
.dau b{font-size:12.5px;font-weight:700;letter-spacing:.02em;color:#0B4A36;line-height:1.3;display:block}
.dau span{font-size:10.5px;color:#5A6F64}

h1{font-size:33px;font-weight:800;color:#0B4A36;line-height:1.1;margin-top:20px;letter-spacing:-.01em}
.phu{font-size:13.5px;color:#5A6F64;margin-top:5px}

.giua{display:flex;gap:16px;align-items:center;margin-top:20px;
 border:1px solid #BFD8CB;border-radius:10px;padding:14px 16px;background:#F2F7F3}
.giua img{width:196px;height:196px;flex:0 0 auto;background:#fff;border-radius:6px}
.giua .n b{display:block;font-size:17px;font-weight:700;line-height:1.3}
.giua .n p{font-size:12.5px;color:#5A6F64;margin-top:6px;line-height:1.5}
.diachi{display:inline-block;margin-top:9px;font-size:12px;font-weight:600;color:#0B4A36;
 background:#fff;border:1px solid #BFD8CB;border-radius:5px;padding:5px 9px;word-break:break-all}

.hai{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px}
.may{border:1px solid #BFD8CB;border-radius:10px;padding:13px 15px 14px}
.may>b{font-size:14.5px;font-weight:700;color:#0B4A36}
.may>i{display:block;font-style:normal;font-size:11.5px;color:#5A6F64;margin-top:2px}
ol{list-style:none;margin-top:10px}
ol li{display:grid;grid-template-columns:19px 1fr;gap:8px;padding:6px 0;font-size:12.5px;line-height:1.5}
ol li+li{border-top:1px solid #E4EFE8}
em.so{width:19px;height:19px;border-radius:50%;background:#0B6B4B;color:#fff;font-style:normal;
 font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;margin-top:1px}
ol li b{font-weight:700;color:#0B4A36}

.luu{margin-top:20px;border-left:4px solid #F2B544;background:#FDF6E7;border-radius:0 8px 8px 0;
 padding:11px 14px;font-size:12.5px;line-height:1.5}
.luu .td{display:block;font-size:13px;font-weight:700;margin-bottom:3px}
.luu b{font-weight:700;color:#0B4A36}

.co{margin-top:20px}
.co>b{font-size:13px;font-weight:700;color:#0B4A36}
.co ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:0 16px;margin-top:7px}
.co li{font-size:12.5px;line-height:1.45;padding:7px 0;border-top:1px solid #E4EFE8;
 display:grid;grid-template-columns:auto 1fr;gap:7px}
.co li b{font-weight:700;white-space:nowrap}
.co li span{color:#5A6F64}

.chan{margin-top:auto;padding-top:11px;border-top:1px solid #BFD8CB;
 display:flex;justify-content:space-between;align-items:flex-end;font-size:11.5px;color:#5A6F64}
.chan b{color:#12261F}
</style></head><body>

<div class="dau"><img src="${A.logo}" alt="">
 <div><b>BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</b><span>Phòng Tổ chức Hành chính</span></div></div>

<h1>Cài app BV Hành chính</h1>
<p class="phu">Giao việc · Lịch công tác · Lịch trực · Thông báo · Đăng ký vật tư</p>

<div class="giua"><img src="${A.qr}" alt="Mã QR mở app BV Hành chính">
 <div class="n"><b>Mở camera điện thoại, rà vào mã này</b>
  <p>Không cần tải từ CH Play hay App Store. Quét xong làm tiếp theo hướng dẫn bên dưới
  để app nằm ngoài màn hình chính như một ứng dụng bình thường.</p>
  <span class="diachi">${A.url}</span></div></div>

<div class="hai">
 <div class="may"><b>iPhone / iPad</b><i>Phải mở bằng Safari</i><ol>${buoc([
  'Quét mã, trang mở ra bằng <b>Safari</b>. Nếu máy mở bằng Chrome hay Cốc Cốc thì thoát ra, mở Safari rồi gõ địa chỉ ở trên.',
  'Bấm nút <b>Chia sẻ</b> — hình vuông có mũi tên đi lên, ở giữa thanh dưới cùng.',
  'Kéo xuống, chọn <b>Thêm vào MH chính</b>.',
  'Bấm <b>Thêm</b> ở góc trên bên phải.'])}</ol></div>

 <div class="may"><b>Android</b><i>Mở bằng Chrome</i><ol>${buoc([
  'Quét mã, trang mở ra bằng <b>Chrome</b>.',
  'Bấm dấu <b>⋮</b> ở góc trên bên phải.',
  'Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào Màn hình chính</b>.',
  'Bấm <b>Cài đặt</b> / <b>Thêm</b>.'])}</ol></div>
</div>

<div class="co"><b>Trong app có gì</b><ul>
 <li><b>Việc</b><span>việc được giao, báo tiến độ kèm ảnh</span></li>
 <li><b>Lịch công tác</b><span>lịch họp của viện theo tuần, tháng</span></li>
 <li><b>Trực</b><span>ca trực của mình, xin đổi trực</span></li>
 <li><b>Tin</b><span>thông báo của viện, bấm đã đọc</span></li>
 <li><b>Tra cứu</b><span>mã ICD-10, thuốc</span></li>
 <li><b>Vật tư</b><span>đăng ký VPP, dụng cụ, biểu mẫu</span></li>
</ul></div>

<div class="luu"><span class="td">Hai việc phải làm sau khi cài</span>
 Mở app <b>từ biểu tượng ngoài màn hình chính</b> — mở trong trình duyệt thì không nhận được thông báo.
 Lần đầu vào, máy hỏi cho phép gửi thông báo thì bấm <b>Cho phép</b>; có vậy mới nhận được
 việc mới, lịch họp và ca trực. iPhone cần iOS 16.4 trở lên.</div>

<div class="chan">
 <div><b>Đăng nhập:</b> số điện thoại của mình · mật khẩu do Phòng Tổ chức Hành chính cấp<br>
 Quên mật khẩu, máy không cài được: liên hệ Phòng Tổ chức Hành chính</div>
 <div>Lấy người bệnh làm trung tâm</div></div>

</body></html>`;

(async()=>{const b=await chromium.launch();const p=await b.newPage();
 await p.setContent(html,{waitUntil:'load'});
 await p.pdf({path:'/tmp/qrto/Cai-app-BV-Hanh-chinh.pdf',format:'A4',printBackground:true});
 await p.setViewportSize({width:794,height:1123});
 await p.screenshot({path:'/tmp/qrto/to.png',fullPage:true});
 await b.close();console.log('xong')})();

const fs=require('fs'); const {chromium}=require('playwright');
const A=JSON.parse(fs.readFileSync('/tmp/qrto/a.json','utf8'));
const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1080px;background:#0B4A36;color:#fff;
 font-family:Inter,'Be Vietnam Pro',system-ui,sans-serif;-webkit-font-smoothing:antialiased;
 padding:64px;display:flex;flex-direction:column}
.dau{display:flex;align-items:center;gap:20px}
.dau .tron{width:84px;height:84px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}
.dau img{width:68px;height:68px;object-fit:contain}
.dau b{font-size:26px;font-weight:700;line-height:1.25;display:block}
.dau span{font-size:21px;color:#9CC2AF}
h1{font-size:76px;font-weight:800;line-height:1.05;margin-top:54px;letter-spacing:-.02em}
.phu{font-size:28px;color:#9CC2AF;margin-top:16px;line-height:1.4}
.qr{margin-top:auto;display:flex;align-items:center;gap:40px}
.qr .khung{background:#fff;border-radius:22px;padding:22px;flex:0 0 auto}
.qr img{width:330px;height:330px;display:block}
.qr .n b{display:block;font-size:34px;font-weight:700;line-height:1.3}
.qr .n p{font-size:24px;color:#9CC2AF;margin-top:14px;line-height:1.5}
.qr .n .u{display:inline-block;margin-top:20px;font-size:21px;font-weight:600;
 background:#0B6B4B;border-radius:10px;padding:12px 18px;word-break:break-all}
.chan{margin-top:48px;padding-top:26px;border-top:1px solid #1E5F45;
 font-size:22px;color:#9CC2AF;line-height:1.5}
.chan b{color:#F2B544}
</style></head><body>
<div class="dau"><div class="tron"><img src="${A.logo}" alt=""></div>
 <div><b>BỆNH VIỆN ĐA KHOA CAO SU DẦU TIẾNG</b><span>Phòng Tổ chức Hành chính</span></div></div>
<h1>Cài app<br>BV Hành chính</h1>
<p class="phu">Giao việc · Lịch công tác · Lịch trực · Thông báo · Đăng ký vật tư</p>
<div class="qr"><div class="khung"><img src="${A.qr}" alt="Mã QR mở app"></div>
 <div class="n"><b>Mở camera, rà vào mã</b>
  <p>iPhone mở bằng Safari, Android mở bằng Chrome.<br>Xong bấm thêm app ra màn hình chính.</p>
  <span class="u">${A.url}</span></div></div>
<div class="chan">Đăng nhập bằng <b>số điện thoại</b> của mình, mật khẩu do Phòng Tổ chức Hành chính cấp.<br>
Nhớ bấm <b>Cho phép</b> khi máy hỏi gửi thông báo, không thì không nhận được việc và ca trực.</div>
</body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1080}});
 await p.setContent(html,{waitUntil:'load'});
 await p.screenshot({path:'/tmp/qrto/Cai-app-BV-Hanh-chinh-zalo.png'});
 await b.close();console.log('xong')})();

// v211 (11/12/2026) — anh Linh: "Vẫn chậm… 1 là luồng dữ liệu, 2 là code có vấn đề" → "Làm hết 1234".
// Nhật ký thật sau khi đưa v210: (1) máy không nhận bản mới (service worker cũ trả mã cũ), (2) mở app chờ
// 3 lượt hỏi nối đuôi 1,3–3 giây, (3) lượt đầu chậm ở tầng cổng 0,2–1,1 giây, (4) mã chưa thu gọn.
const fs=require('fs'),cp=require('child_process'),d=__dirname+'/../';
const R=f=>fs.readFileSync(d+f,'utf8');
const app=R('app.js'),sw=R('sw.js'),idx=R('index.html'),sql=R('supabase/sql/v211_khoi_dong.sql');
const {kiem,ket}=require('./lib.js');
const fn=(t,ten)=>{const i=t.indexOf(ten);return i<0?'':t.slice(i,t.indexOf('\n}',i)+2)};

console.log('1. Bản mới tới máy ngay');
kiem(/caches\.open\(V\)\.then\(x=>x\.match\(e\.request,\{ignoreSearch:true\}\)/.test(sw),'service worker chỉ tra kho của chính bản nó');
kiem(!/caches\.match\(e\.request,\{ignoreSearch:true\}\)\.then\(co=>/.test(sw),'không còn tra mọi kho bằng ignoreSearch (lỗi trả mã cũ)');
kiem(/if\(v&&v!==VS\)\{e\.respondWith\(fetch\(e\.request\)\);return\}/.test(sw),'tệp của bản khác thì lấy mạng, không lẫn kho');
kiem(/new Request\(u,\{cache:'reload'\}\)/.test(sw),'cài bản mới bỏ qua bộ nhớ đệm HTTP');
kiem(/fetch\(e\.request\.url,\{cache:'no-cache'/.test(sw),'trang luôn hỏi lại máy chủ');
kiem(/window\.APPV===B/.test(idx)&&/sessionStorage\.setItem\('bv_nap',B\)/.test(idx)&&/caches\.delete/.test(idx),'trang tự kiểm số bản, lệch thì xoá kho và tải lại đúng 1 lần');
kiem(/window\.APPV=BAN/.test(app),'mã app khai số bản cho trang kiểm');
kiem(/controllerchange/.test(app)&&/r\.update\(\)/.test(app)&&/!manCon\.length/.test(app),'máy để mở lâu: tự hỏi bản mới, tải lại lúc rời app và không đang mở dở màn con');
const BAN0=(fs.readFileSync(d+'app.js','utf8').match(/const BAN='([\d.]+)'/)||[])[1];
['app','lich','ct'].forEach(f=>kiem(idx.includes('src="'+f+'.min.js?v='+BAN0+'"'),'index nạp '+f+'.min.js (tên mới, service worker cũ không có tệp trùng tên để trả nhầm)'));

console.log('2. Mở app: vẽ ngay, 1 lượt hỏi');
const kd=fn(app,'async function khoiDong');
kiem(kd.indexOf('khung();daVe=true')>-1&&kd.indexOf('khung();daVe=true')<kd.indexOf('NV.phien()'),'có bản lưu thì vẽ trước khi chờ phiên đăng nhập');
kiem(/c\.uid === u/.test((fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8')))&&/tokUid\(\)/.test((fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8'))),'bản lưu chỉ dùng cho đúng người đang đăng nhập');
kiem(/NV\.taiKhoiDong\(session\.user\.id\)/.test(kd)&&/rpc\('khoi_dong'\)/.test((fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8')))&&!/from\('nguoi_dung'\)[^\n]*\n[^\n]*danhBaNhanh\(\)\]\)/.test(kd),'hỏi máy chủ 1 lượt khoi_dong');
kiem(/if \(!k \|\| !k\.me\) \{ const f = await DL\.hoSoTheoTaiKhoan\(authId\)/.test((fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8'))),'hàm khoi_dong lỗi thì lùi về cách hỏi hồ sơ cũ');
kiem(/if\(loiMang&&daVe\)return toast/.test(kd)&&/if\(!session&&se&&daVe\)return toast/.test(kd),'mất mạng lúc đang hiện bản lưu thì giữ màn, không đá ra đăng nhập');
kiem((app.match(/xoaKhoi\(\)|NV\.dangXuat\(\)/g)||[]).length>=4&&/dangXuat:async\(\)=>\{await NV\.dangXuat\(\)/.test(app)&&/await DL\.dangXuat\(\); xoaKhoi\(\);/.test((fs.readFileSync(require('path').join(__dirname,'..','src/khung/nghiep_vu.js'),'utf8')+fs.readFileSync(require('path').join(__dirname,'..','src/khung/du_lieu.js'),'utf8'))),'đăng xuất / bị khoá / mất phiên đều xoá bản lưu trên máy (máy dùng chung)');
const vg=R('src/viec/giao_dien.js');   // v215: màn Việc ở src/viec/
kiem(/toi:\(\)=>\{const s=SAN;SAN=null;return viec\(V=>V\.dsToi\(s\)\)\}/.test(app)&&/const pst = A\(\)\.push\.trangThai\(\);/.test(vg)&&vg.indexOf('push.trangThai()')<vg.indexOf('await NV.moDanhSach')&&/A\(\)\.push\.the\(pst\)/.test(vg),'màn Việc dùng dữ liệu có sẵn; trạng thái thông báo hỏi song song');
kiem(/if \(!san\) A\(\)\.luuKhoi\(\{ viec: s\.tho\.viec, ph: s\.tho\.ph, gh: s\.tho\.gh \|\| \[\] \}\)/.test(vg),'tải mới danh sách việc thì cập nhật bản lưu');
kiem(/s&&s\.dem!=null\?datDem\(s\.dem\):demTB\(\)/.test(app),'số tin chưa đọc lấy luôn từ khoi_dong');
kiem(/security invoker/.test(sql)&&!/security definer/i.test(sql),'khoi_dong chạy bằng quyền người gọi (RLS như hỏi lẻ)');
kiem(/revoke all on function public\.khoi_dong\(\) from public, anon/.test(sql),'người chưa đăng nhập không gọi được khoi_dong');

console.log('3. Lượt đầu (không tốn tiền)');
kiem(/<link rel="preconnect" href="https:\/\/api-hanhchinh\.benhviencaosudautieng\.vn" crossorigin>/.test(idx),'mở sẵn kết nối tới máy chủ dữ liệu ngay khi trang tải');

console.log('4. Mã thu gọn');
['app','lich','ct','kh','tracuu','vpp','nd'].forEach(f=>kiem(fs.existsSync(d+f+'.min.js')&&fs.existsSync(d+f+'.min.js.map')&&fs.statSync(d+f+'.min.js').size<fs.statSync(d+f+'.js').size,f+'.min.js có, nhỏ hơn mã nguồn, kèm .map'));
kiem(/t\.src=f\.replace\(\/\\\.js\$\/,MIN\)\+'\?v='\+BAN/.test(app),'tải module khi cần cũng dùng bản thu gọn');
kiem(/\(\\\.min\)\?\\\.js/.test(app),'ghi lỗi giữ dòng:cột của tệp .min.js để tra bản đồ nguồn');
// Bản thu gọn phải đúng là sinh từ mã nguồn hiện tại (quên chạy tools/thu_gon.sh là đỏ).
let tuoi=true;
try{const tmp=fs.mkdtempSync(require('os').tmpdir()+'/tg-');const esb=process.env.ESBUILD||'npx --yes esbuild@0.24.0';
  for(const f of ['app','lich','ct','kh','tracuu','vpp','nd']){
    const co=f==='app'?'--minify-whitespace --minify-syntax':'--minify';   // 1.0.2: màn đóng gói thu gọn hết (tools/thu_gon.sh)
    cp.execSync(`${esb} ${d}${f}.js ${co} --legal-comments=none --charset=utf8 --log-level=error --outfile=${tmp}/${f}.min.js`);
    const a=fs.readFileSync(tmp+'/'+f+'.min.js','utf8').replace(/\/\/# sourceMappingURL.*\s*$/,''),b=R(f+'.min.js').replace(/\/\/# sourceMappingURL.*\s*$/,'');
    if(a.trim()!==b.trim()){tuoi=false;console.log('   lệch: '+f)}}
}catch(e){console.log('   - không chạy được esbuild để so: '+e.message.split('\n')[0]);tuoi=null}
if(tuoi!==null)kiem(tuoi,'bản thu gọn khớp mã nguồn hiện tại');
ket('v211');

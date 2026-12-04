import { createClient } from 'npm:@supabase/supabase-js@2';
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, content-type, apikey, x-client-info','Content-Type':'application/json'};
const out=(o:unknown,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
const sach=(t:string)=>t.replace(/[\\/:*?"<>|]/g,'').replace(/\s+/g,' ').trim();
const RQ=/^[A-Za-z0-9-]{8,64}$/;
Deno.serve(async(req)=>{
  if(req.method==='OPTIONS')return new Response(null,{headers:H});
  let sv:any=null,hanhDong='?',who='';
  try{
    const url=Deno.env.get('SUPABASE_URL')!;
    const uc=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:req.headers.get('Authorization')||''}}});
    const ok=(await uc.rpc('nhap_tai_chinh')).data;
    if(!ok)return out({loi:'Bạn không có quyền nhập số liệu'},403);
    const b=await req.json();
    hanhDong=b.action||'ghi';
    sv=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    if(b.action==='phan_loai'){
      // Đọc hồ sơ (text hoặc ảnh trang đầu) -> chọn hạng mục chi phí + số tiền + tháng. Chỉ gợi ý, người dùng xem lại rồi mới lưu.
      const muc=(Array.isArray(b.muc)?b.muc:[]).slice(0,200).map((x:any)=>({id:Number(x.id),t:String(x.t||'').slice(0,120)})).filter((x:any)=>x.id>0);
      const text=b.text_doc?String(b.text_doc).slice(0,12000):'';
      const img=b.b64_doc&&String(b.b64_doc).length<4_000_000?String(b.b64_doc):'';
      if(!muc.length||(!text&&!img))return out({id:null,tom_tat:'Không có nội dung để đọc'});
      const key=Deno.env.get('GEMINI_API_KEY');if(!key)return out({id:null,tom_tat:'Chưa cấu hình AI'});
      const {data:am}=await sv.from('bi_mat').select('v').eq('k','ai_model').maybeSingle();
      const model=am?.v||'gemini-flash-lite-latest';
      const prompt='Bạn là kế toán bệnh viện. Đọc hồ sơ chi phí (đề nghị thanh toán, hóa đơn, phiếu thu, báo giá...) và chọn ĐÚNG MỘT hạng mục trong danh sách phù hợp nhất với nội dung chi (căn cứ nội dung hàng hóa/dịch vụ, không căn cứ tên nhà cung cấp). Trả JSON: id (số id hạng mục, null nếu không có hạng mục nào phù hợp), so (tổng số tiền thanh toán cuối cùng, đã gồm VAT, đơn vị đồng, số nguyên; 0 nếu không thấy), thang (tháng 1-12 của ngày lập chứng từ, 0 nếu không rõ), tin_cay (cao|thap), tom_tat (1 câu ngắn tiếng Việt: chi cho việc gì, vì sao chọn hạng mục đó). Tuyệt đối không bịa số tiền.\n\nDANH SÁCH HẠNG MỤC:\n'+muc.map((x:any)=>x.id+': '+x.t).join('\n')+(text?'\n\nNỘI DUNG HỒ SƠ:\n'+text:'\n\n(Hồ sơ là ảnh đính kèm)');
      const parts:any[]=[{text:prompt}];
      if(img)parts.push({inline_data:{mime_type:b.mime_doc==='image/png'?'image/png':'image/jpeg',data:img}});
      const body={contents:[{role:'user',parts}],generationConfig:{temperature:0,responseMimeType:'application/json',responseSchema:{type:'OBJECT',properties:{id:{type:'INTEGER',nullable:true},so:{type:'NUMBER'},thang:{type:'INTEGER'},tin_cay:{type:'STRING'},tom_tat:{type:'STRING'}},required:['so','tin_cay','tom_tat']}}};
      let kq:any=null;
      for(let i=0;i<2&&!kq;i++){
        try{
          const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),45000);
          const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent?key='+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ac.signal});
          clearTimeout(tm);
          if(r.ok){const j=await r.json();const t=j?.candidates?.[0]?.content?.parts?.[0]?.text;if(t)kq=JSON.parse(t)}
          else if(r.status<500&&r.status!==429)break;
        }catch(_){}
        if(!kq)await new Promise(r=>setTimeout(r,1200));
      }
      if(!kq)return out({id:null,tom_tat:'AI chưa đọc được, bồ chọn tay nhé'});
      const hopLe=muc.some((x:any)=>x.id===Number(kq.id));
      const so=Math.round(Number(kq.so)||0);
      return out({id:hopLe?Number(kq.id):null,so:so>0&&so<1e11?so:0,thang:Number(kq.thang)||0,tin_cay:kq.tin_cay==='cao'?'cao':'thap',tom_tat:String(kq.tom_tat||'').slice(0,200)});
    }
    const {data:m}=await sv.from('bi_mat').select('k,v').in('k',['kh_token','kh_script_url','kh_script_v2']);
    const g=(k:string)=>m?.find((x:any)=>x.k===k)?.v;
    if(!g('kh_script_url'))return out({loi:'Chưa cấu hình Apps Script'},500);
    const v2=g('kh_script_v2')==='1'; // chỉ tự thử lại khi Apps Script đã có chống ghi trùng
    const goi=async(body:any,thu=1)=>{
      let last:any={ok:false,loi:'Không gọi được Apps Script'};
      for(let i=0;i<=thu;i++){
        try{
          const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),110000);
          const res=await fetch(g('kh_script_url')!,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({token:g('kh_token'),...body}),redirect:'follow',signal:ac.signal});
          clearTimeout(tm);
          const t=await res.text();
          try{last=JSON.parse(t)}catch(_){last={ok:false,loi:'Apps Script trả lỗi (HTTP '+res.status+'): '+t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,150)}}
          if(last.ok||!last.ban)return last;
        }catch(e){last={ok:false,loi:'Lỗi kết nối Apps Script: '+String(e).slice(0,100)};if(!v2)return last}
        if(i<thu)await new Promise(r=>setTimeout(r,1500));
      }
      return last;
    };
    const {data:nd}=await sv.from('nguoi_dung').select('ho_ten').eq('auth_id',(await uc.auth.getUser()).data.user?.id||'').maybeSingle();
    who=nd?.ho_ten||'';
    if(b.action==='doc'){
      if(b.b64_doc&&b.b64_doc.length>4_000_000)return out({loi:'Ảnh trang đầu quá lớn'},400);
      const goiDoc:any={action:'doc',ten_file:String(b.ten_file||'hoso').slice(0,150),mime:b.mime,
        b64_doc:b.b64_doc,mime_doc:b.mime_doc,text_doc:b.text_doc?String(b.text_doc).slice(0,100000):undefined};
      // Đường mới: hồ sơ đã nằm trên Storage, ta chỉ đưa Apps Script một liên kết ký 1 giờ để nó
      // tự tải về. Bytes không bao giờ đi xuyên hàm này — base64 phình 1,33 lần, mà mỗi lượt gọi
      // chỉ có 2 giây CPU và 256 MB bộ nhớ (nguyên nhân lỗi 546 ở v80 và v88).
      const dd=String(b.duong_dan||'');
      if(dd){
        if(dd.includes('..')||!/^[A-Za-z0-9][\w.\-() /]{0,200}$/.test(dd))return out({loi:'Đường dẫn hồ sơ không hợp lệ'},400);
        const {data:sg,error:esg}=await sv.storage.from('ho-so-chi').createSignedUrl(dd,3600);
        if(esg||!sg?.signedUrl)return out({loi:'Không tạo được liên kết hồ sơ: '+(esg?.message||'')},500);
        goiDoc.url_tep=sg.signedUrl;
      }else{
        if(!b.b64||b.b64.length>14_000_000)return out({loi:'File quá lớn (tối đa ~10MB)'},400);
        goiDoc.b64=b.b64;
      }
      const j=await goi(goiDoc,0);
      if(!j.ok)return out({loi:j.loi||'Không đọc được hồ sơ'},502);
      // Apps Script đã chép sang Drive _tam rồi, bản trên Storage hết việc: xóa ngay cho khỏi phình kho.
      if(dd){try{await sv.storage.from('ho-so-chi').remove([dd])}catch(_){}}
      return out(j);
    }
    if(b.action==='hoan'){
      if(!v2)return out({loi:'Cần cập nhật Apps Script bản mới trước khi dùng hoàn tác'},409);
      if(!RQ.test(String(b.rq||'')))return out({loi:'Mã phiếu không hợp lệ'},400);
      const j=await goi({action:'hoan',rq:String(b.rq),nguoi:who},1);
      if(!j.ok)return out({loi:j.loi||'Hoàn tác thất bại'},502);
      if(j.ma&&j.thang){
        const {data:r}=await sv.from('kh_dong').select('thang').eq('id',j.ma).maybeSingle();
        if(r){const arr=[...(r.thang||[])];while(arr.length<12)arr.push(null);arr[j.thang-1]=typeof j.moi==='number'&&j.moi!==0?j.moi:null;await sv.from('kh_dong').update({thang:arr,cap_nhat:new Date().toISOString()}).eq('id',j.ma)}
      }
      await sv.from('kh_bo_log').insert({nguon:'hoan:'+who,ok:true,cap_nhat:1,bo_qua:0,lech:0});
      return out({ok:true,moi:j.moi,tong:j.tong});
    }
    if(b.action==='dat'){
      // Mục A (Khám và điều trị bệnh): số đếm chốt một lần mỗi tháng -> ĐẶT ĐÈ, không cộng dồn.
      // Mỗi tháng 2 cột: BHYT và Dịch vụ. Chỉ cho phép dòng có đơn vị Lần / Lượt.
      const thang=Number(b.thang);
      if(!(thang>=1&&thang<=12))return out({loi:'Tháng không hợp lệ'},400);
      const num=(x:any)=>{if(x===null||x===undefined||x==='')return null;const v=Number(x);return(isFinite(v)&&v>=0&&v<=1e9&&Math.round(v)===v)?v:NaN};
      const bhyt=num(b.bhyt),dv=num(b.dv);
      if(Number.isNaN(bhyt)||Number.isNaN(dv))return out({loi:'Số phải là số nguyên không âm'},400);
      if(bhyt===null&&dv===null)return out({loi:'Chưa nhập số nào'},400);
      const {data:r}=await sv.from('kh_dong').select('*').eq('id',b.id).single();
      if(!r)return out({loi:'Không thấy hạng mục'},404);
      if(!['Lần','Lượt'].includes(r.dvt||''))return out({loi:'Chỉ đặt số trực tiếp cho mục A (đơn vị Lần / Lượt)'},400);
      const j=await goi({action:'dat',ma:r.id,stt:r.stt||'',ten:r.hang_muc,thang,bhyt,dv,nguoi:who,rq:crypto.randomUUID()},1);
      if(!j.ok)return out({loi:j.loi||'Ghi Sheet thất bại'},502);
      const a1=[...(r.thang||[])];while(a1.length<12)a1.push(null);
      const a2=[...(r.thang_dv||[])];while(a2.length<12)a2.push(null);
      if(bhyt!==null)a1[thang-1]=bhyt;
      if(dv!==null)a2[thang-1]=dv;
      await sv.from('kh_dong').update({thang:a1,thang_dv:a2,cap_nhat:new Date().toISOString(),dong_sheet:j.dong||r.dong_sheet}).eq('id',b.id);
      return out({ok:true,bhyt,dv,dong:j.dong});
    }
    const {id,thang}=b;
    let items=Array.isArray(b.items)?b.items:[{so:b.so,ghi_chu:b.ghi_chu}];
    if(!(thang>=1&&thang<=12)||!items.length||items.length>20)return out({loi:'Dữ liệu không hợp lệ'},400);
    items=items.map((x:any)=>({so:Number(x.so),tam:x.tam?String(x.tam):undefined,ten_file:x.ten_file?String(x.ten_file).slice(0,150):undefined,ghi_chu:String(x.ghi_chu||'').slice(0,200)}));
    if(items.some((x:any)=>!isFinite(x.so)||x.so<=0||x.so>1e11))return out({loi:'Số tiền không hợp lệ'},400);
    const rq=RQ.test(String(b.rq||''))?String(b.rq):crypto.randomUUID();
    const {data:r}=await sv.from('kh_dong').select('*').eq('id',id).single();
    if(!r)return out({loi:'Không thấy hạng mục'},404);
    const {data:prev}=await sv.from('kh_dong').select('stt,cap,thu_tu').lte('thu_tu',r.thu_tu).order('thu_tu',{ascending:false}).limit(80);
    const roman=(prev||[]).find((x:any)=>x.cap===1)?.stt||'';
    const sttDay=r.stt||(prev||[]).find((x:any)=>x.stt&&x.cap>=2)?.stt||'';
    const ten=sach(String(r.hang_muc).replace(/\s*\(.*?\)\s*$/,'')).slice(0,60);
    const thu_muc=sach([roman,sttDay].filter(Boolean).join('.')+' - '+ten);
    const j=await goi({action:'ghi',rq,ma:r.id,stt:r.stt||'',ten:r.hang_muc,thang,items,thu_muc,nguoi:who},1);
    if(!j.ok)return out({loi:j.loi||'Ghi Sheet thất bại'},502);
    const arr=[...(r.thang||[])];while(arr.length<12)arr.push(null);
    arr[thang-1]=typeof j.moi==='number'?j.moi:(arr[thang-1]||0)+items.reduce((a:number,x:any)=>a+x.so,0);
    await sv.from('kh_dong').update({thang:arr,cap_nhat:new Date().toISOString(),dong_sheet:j.dong||r.dong_sheet}).eq('id',id);
    return out({ok:true,rq,v2,trung:!!j.trung,kiem:j.kiem!==false,moi:j.moi,tong:j.tong,links:j.links||[],thu_muc});
  }catch(e){
    try{if(sv)await sv.from('kh_bo_log').insert({nguon:'loi:'+hanhDong+':'+who,ok:false,cap_nhat:0,bo_qua:0,lech:0,loi:String(e).slice(0,300)})}catch(_){}
    return out({loi:String(e)},500);
  }
});

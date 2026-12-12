// v223: nhắc việc đúng giờ hạn (việc tự giao), bấm thông báo nhắc hạn mở đúng việc
const fs=require('fs'),d=__dirname+'/../';const {kiem,ket}=require('./lib.js');
const sql=fs.readFileSync(d+'supabase/sql/v223_nhac_viec_dung_gio.sql','utf8');
const gd=fs.readFileSync(d+'src/khung/giao_dien.js','utf8'),sw=fs.readFileSync(d+'sw.js','utf8');
const moi=sql.split('===== BẢN CŨ')[0];
kiem(/function public\.nhac_viec_chon\(/.test(moi)&&/stable/.test(moi),'quyết định nhắc nằm ở hàm thuần nhac_viec_chon');
kiem(/gui_push\(ds, t, n, '\.\/\?v='\|\|r\.id/.test(moi)&&!/gui_push[^\n]*\?viec=/.test(moi),'nhắc hạn mới mở link ./?v= như các thông báo việc khác');
kiem(/q\.get\('v'\)\|\|q\.get\('viec'\)/.test(gd),'app vẫn mở đúng việc khi bấm thông báo cũ ./?viec=');
kiem(/'@' \|\| floor\(extract\(epoch from r\.han\)\)/.test(moi),'khoá chống trùng theo mốc hạn: dời hạn thì được nhắc lại');
kiem(/not in \('da_dong','huy'\)/.test(moi),'việc đã huỷ không còn bị nhắc');
kiem((moi.match(/assert nhac_viec_chon/g)||[]).length>=12,'bản cập nhật tự kiểm ≥12 tình huống, sai là huỷ');
kiem(/HOÀN TÁC/.test(sql)&&/BẢN CŨ/.test(sql),'có đường hoàn tác và bản cũ');
kiem(/requireInteraction:\/\^v\//.test(sw),'thông báo việc (tag viec-/v-) giữ trên màn hình tới khi bấm');
ket('v223');

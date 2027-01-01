// Bộ mở app trong trình duyệt với máy chủ giả, dùng chung cho tests/v212_trinh_duyet.test.js và tools/kham_man_nho.js (2.2.1).
// tuy (tuỳ chọn): khach = chưa đăng nhập (ra màn đăng nhập); khoaToi = khoa của người đăng nhập ở màn Trực (mặc định KHOA KHÁM BỆNH); viec = danh sách việc giả thay cho 1 việc mặc định;
// coKy = có 1 kỳ lịch 01–07/01/2099, Thực nghỉ 03–04 (2.15.0); man = {width,height} cỡ màn; viecMo = việc trả về khi mở chi tiết; nhap = văn bản soạn cho việc đó (2.9.0). Không chạm máy chủ thật.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const BAN = fs.readFileSync(path.join(root, 'app.js'), 'utf8').match(/const BAN='([\d.]+)'/)[1];
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const defers = [...idx.matchAll(/<script defer src="([^"?]+)/g)].map(m => m[1]).filter(f => !/supabase|config/.test(f));
const LOAI = { js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8', html: 'text/html; charset=utf-8', json: 'application/json', png: 'image/png', svg: 'image/svg+xml' };

// 2.16.0: bảng chấm công giả tháng 12/2026 của khoa Khám bệnh (công tự nhảy theo lịch trực, có phép, trực ngoại viện).
const CC_NGUOI = [['n1', 'Nguyễn Hữu Danh', 'Trưởng khoa', 'hanh_chinh'], ['n2', 'Lại Thị Kim Hoàng', 'Điều dưỡng trưởng khoa', 'hanh_chinh'], ['n3', 'Lê Thị Mỹ Hạnh', 'Nhân viên', 'hanh_chinh'],
  ['n4', 'Phan Trần Thông', 'Nhân viên', 'truc_24'], ['n5', 'Võ Minh Hoàng', 'Nhân viên', 'hanh_chinh'], ['n6', 'Bác sĩ Hợp Đồng', 'Nhân viên', 'hanh_chinh', true]]
  .map(([id, ho_ten, chuc_danh, nhom_cong, gio]) => ({ id, ho_ten, chuc_danh, nhom_cong, cham_theo_gio: !!gio, trong_khoa: true }));
const ccO = () => { const o = []; for (let d = 1; d <= 31; d++) { const ng = '2026-12-' + String(d).padStart(2, '0'), t = new Date(2026, 11, d).getDay(), lam = t > 0 && t < 6;
  CC_NGUOI.forEach((n, i) => {
    if (n.id === 'n1' && d % 4 === 1) o.push({ n: n.id, d: ng, k: 'I', p: '24' });
    else if (n.id === 'n1' && d % 4 === 2 && lam) o.push({ n: n.id, d: ng, k: 'B' });
    else if (n.id === 'n4' && d % 3 === 0) o.push({ n: n.id, d: ng, k: 'T', p: '24' });
    else if (n.id === 'n4' && d % 3 === 1 && lam && d > 1) o.push({ n: n.id, d: ng, k: 'B' });
    else if (n.id === 'n3' && d >= 15 && d <= 19) { if (lam) o.push({ n: n.id, d: ng, k: 'P', t: true }); }
    else if (n.id === 'n5' && d % 7 === 2) o.push({ n: n.id, d: ng, k: lam ? 'X' : null, p: 'nv' });
    else if (n.id === 'n6') { if (lam) o.push({ n: n.id, d: ng, k: 'X', g: 7.5 }); }
    else if (lam) o.push({ n: n.id, d: ng, k: 'X' });
  }); } return o; };
const CC_KH = [['X','Làm việc ban ngày','lam',1,1,1,1,0,false,0,false],['T','Trực','truc',1,2,1,3,0,false,0,false],['I','Trực viện kiêm lãnh đạo','truc',1,2,1,3,0,false,0,false],['TC','Trực chính (tài xế)','truc',1,2,2,3,0,false,0,false],['TP','Trực phụ (tài xế)','truc',0,1,1,1,1,false,0,false],['B','Nghỉ bù','bu',1,0,0,0,0,false,0,false],['B1/2','Bù buổi chiều, làm buổi sáng','bu',1,0,0,0,0,false,0,false],['BX','Bù nhưng làm lại','lam',1,1,1,1,0,false,0,false],['H','Đi học','lam',1,0,0,0,0,false,0,false],['P','Nghỉ phép năm','nghi',0,0,0,0,0,true,0,false],['Ô','Nghỉ ốm (có giấy)','nghi',0,0,0,0,0,false,1,true],['TS','Nghỉ thai sản','nghi',0,0,0,0,0,false,1,true],['PT','Nghỉ việc riêng có tang','nghi',0,0,0,0,0,false,0,false],['R','Nghỉ việc riêng hưởng lương','nghi',0,0,0,0,0,false,0,false],['KL','Nghỉ không lương','nghi',0,0,0,0,0,false,1,true],['L','Nghỉ lễ','nghi',0,0,0,0,0,false,0,false]]
  .map(([ma, ten, loai, a, b, c, d, lb, pn, tru, vang], i) => ({ ma, ten, loai, cong_thuong: a, cong_t7: b, cong_cn: c, cong_le: d, cong_lan_banh: lb, la_phep_nam: pn, tru_chuyen_can: tru, tinh_vang: vang, thu_tu: i, hoat_dong: true }));
const CC_TS = [['gio_mot_cong','Số giờ một công',8],['he_so_lam_them_thuong','Hệ số làm thêm ngày thường',1.5],['he_so_lam_them_cuoi_tuan','Hệ số làm thêm ngày cuối tuần',2],['he_so_lam_them_le','Hệ số làm thêm ngày lễ, tết',3],['don_gia_gio_hop_dong','Đơn giá một giờ bác sĩ hợp đồng (đồng)',60000],['diem_chap_hanh','Điểm chấp hành tối đa',20],['diem_chuyen_mon','Điểm chuyên môn tối đa',50],['diem_chuyen_can','Điểm chuyên cần tối đa',30],['ngay_vang_khong_xep_loai','Số ngày vắng chế độ, không lương thì không xếp loại',14]];
const CC_MO = { bang: { id: 'bc1', thang: '2026-12-01', den: '2026-12-31', trang_thai: 'dang_cham', xac_nhan_luc: null, nguoi_xac_nhan: null }, khoa: { id: 'k1', ten: 'KHOA KHÁM BỆNH', loai: 'khoa' },
  quyen: { cham: true, xac_nhan: true, abc: true, xem_abc: true, toan_vien: false, ngay_le: true }, nguoi: CC_NGUOI, o: ccO(),
  lam_them: [{ n: 'n4', d: '2026-12-05', g: 8 }, { n: 'n4', d: '2026-12-09', g: 3.5 }, { n: 'n2', d: '2026-12-10', g: 4 }],
  abc: [{ n: 'n1', ch: 20, cm: 50 }, { n: 'n2', ch: 20, cm: 50 }, { n: 'n3', ch: 18, cm: 45 }], ngay_le: [],
  dm: { ky_hieu: CC_KH, nhom: [{ ma: 'hanh_chinh', ten: 'Hành chính (5 ngày/tuần)', so_ngay_tuan: 5 }, { ma: 'truc_24', ten: 'Trực 24/24 (ngày bù hưởng công)', so_ngay_tuan: 7 }, { ma: 'truc_12', ten: 'Trực 12/24 (ngày bù không hưởng công)', so_ngay_tuan: 7 }, { ma: 'tai_xe', ten: 'Tài xế', so_ngay_tuan: 7 }],
    nhom_ky_hieu: [{ nhom_cong_ma: 'truc_12', ky_hieu_ma: 'B', cong_thuong: 0, cong_t7: 0, cong_cn: 0, cong_le: 0 }],
    hang: [[5, 'A', 89, 1], [5, 'B', 85, 2], [5, 'C', 80, 3], [5, 'KK', 75, 4], [7, 'A', 93, 1], [7, 'B', 89, 2], [7, 'C', 85, 3], [7, 'KK', 81, 4]].map(([so_ngay_tuan, hang, diem_tu, thu_tu]) => ({ so_ngay_tuan, hang, diem_tu, thu_tu })),
    tham_so: Object.fromEntries(CC_TS.map(([m, , g]) => [m, g])), tham_so_ds: CC_TS.map(([ma, ten, gia_tri], i) => ({ ma, ten, gia_tri, thu_tu: i })) } };
const CC_DS = { thang: '2026-12-01', khoa_toi: 'k1', quyen: CC_MO.quyen, khoa: [{ id: 'k1', ten: 'KHOA KHÁM BỆNH', so_nguoi: 6, trang_thai: 'dang_cham' }] };
// 2.18.2: tệp PDF mẫu (tự soạn, chữ giả) cho bộ xem tệp văn bản đến.
const MAU_PDF = require('fs').readFileSync(require('path').join(__dirname, 'mau_xem.pdf.b64'), 'utf8').trim();
// 2.18.0: văn bản đến giả (chữ tự đặt, không phải văn bản thật) cho màn Văn bản đến và chi tiết việc.
const VBD = [
  { id: 'd1', hinh_thuc: 'Công văn', so_ky_hieu: '1234/CSDT-TCHC', trich_yeu: 'Triển khai kế hoạch kiểm tra công tác an toàn vệ sinh lao động cuối năm 2026', ngay_ban_hanh: '2026-12-22', don_vi_soan_thao: 'Phòng Tổ chức Hành chính', do_khan: 'khan', trang_thai: 'moi', so_tep: 2, da_mo: null },
  { id: 'd2', hinh_thuc: 'Thông báo', so_ky_hieu: '567/TB-CSDT', trich_yeu: 'Lịch nghỉ Tết Dương lịch năm 2027', ngay_ban_hanh: '2026-12-21', don_vi_soan_thao: 'Văn phòng', do_khan: 'thuong', trang_thai: 'moi', so_tep: 1, da_mo: null },
  { id: 'd3', hinh_thuc: 'Quyết định', so_ky_hieu: '890/QĐ-CSDT', trich_yeu: 'Ban hành quy chế quản lý tài sản, công cụ dụng cụ tại các đơn vị trực thuộc', ngay_ban_hanh: '2026-12-19', don_vi_soan_thao: 'Phòng Tài chính Kế toán', do_khan: 'thuong', trang_thai: 'moi', so_tep: 3, da_mo: null }];
const VBD_CHO = VBD.slice(0, 2).map((v, i) => ({ ...v, trang_thai: 'cho_phe', nam: 2026, so_den: 15 - i, ngay_den: '2026-12-23', da_mo: i === 1 }));
const vbdMo = phe => ({ vb: phe ? { ...VBD_CHO[0], han_xu_ly: '2026-12-31', don_vi_ban_hanh: 'Công ty TNHH MTV Cao su Dầu Tiếng', nguoi_ky: 'Nguyễn Văn A' } : { ...VBD[0], don_vi_ban_hanh: 'Công ty TNHH MTV Cao su Dầu Tiếng', nguoi_ky: 'Nguyễn Văn A' },
  quyen: { trinh: !phe, phe: phe, xem: false },
  tep: [{ id: 1, file_ten: 'CV 1234 kiem tra ATVSLD.pdf', file_path: 'd1/1.pdf', xem_path: 'd1/1.pdf', kich_thuoc: 120000 }, { id: 2, file_ten: 'Phu luc bieu mau.doc', file_path: phe ? 'd1/2.doc' : null, xem_path: phe ? 'd1/2.xem.pdf' : null }],
  xu_ly: phe ? [{ id: 1, thao_tac: 'trinh', nguoi_gui: 'Bùi Lê Duy Linh', nguoi_nhan: 'Bùi Minh Quốc', vai: 'xu_ly_chinh', y_kien: 'Kính trình anh xem.', nhan_luc: '2026-12-23T01:10:00Z', mo_luc: '2026-12-23T01:30:00Z' },
    { id: 2, thao_tac: 'trinh', nguoi_gui: 'Bùi Lê Duy Linh', nguoi_nhan: 'Trần Bích Nữ', vai: 'xem_biet', nhan_luc: '2026-12-23T01:10:00Z', mo_luc: null }] : [],
  khoa: [], phe_duoc: phe, trinh_duoc: !phe, vao_so_duoc: !phe,
  nguoi_phe: phe ? null : [{ id: 'q', ho_ten: 'Bùi Minh Quốc', chuc_vu: 'Phó Giám đốc' }], nguoi_xem: phe ? null : [{ id: 'nu', ho_ten: 'Trần Bích Nữ', chuc_vu: 'Phó Giám đốc' }],
  khoa_ds: phe ? [{ id: 'k1', ten: 'KHOA KHÁM BỆNH' }, { id: 'k2', ten: 'KHOA NỘI' }, { id: 'k3', ten: 'KHOA NGOẠI' }, { id: 'k4', ten: 'PHÒNG TỔ CHỨC HÀNH CHÍNH' }, { id: 'k5', ten: 'PHÒNG TÀI CHÍNH KẾ TOÁN' }] : null });
const vbdDs = phe => ({ quyen: { trinh: !phe, phe: phe, xem: false }, the: phe ? 'cho_phe' : 'moi', trang: 1, tong: phe ? 2 : 3, ds: phe ? VBD_CHO : VBD,
  dem: { moi: phe ? 0 : 3, cho_trinh: phe ? 0 : 1, khac: phe ? 0 : 4, cho_phe: phe ? 2 : 0, xem_biet: 0 }, lay_gan_nhat: phe ? null : { luc: '2026-12-23T07:35:00Z', so_moi: 3, loi: null } });
// 2.19.1: lịch tuần giả cho thẻ Lịch công ty: hiện nguyên tệp (dùng tệp PDF mẫu của văn bản đến), tô vàng dòng có Bệnh viện.
const LCT = { tuan: { tu_ngay: '2026-12-21', den_ngay: '2026-12-25', ngay_ban_hanh: '2026-12-19', van_ban_den_id: 'd3', so_ky_hieu: '1001/LLV-CSDT', so_ban: 2,
  tep: { id: 1, file_ten: 'Lich lam viec tuan 52.pdf', file_path: 'd1/1.pdf', xem_path: 'd1/1.pdf' } }, truoc: '2026-12-14', sau: null,
  to: ['Bệnh viện', 'BVĐK', 'BV', 'Bí thư các chi bộ', 'Công đoàn bộ phận', 'Các đơn vị'] };
const VBD_VIEC = { id: 'd1', so_ky_hieu: '1234/CSDT-TCHC', hinh_thuc: 'Công văn', trich_yeu: VBD[0].trich_yeu, nam: 2026, so_den: 15, vai: 'chu_tri', tep: [{ id: 1, file_ten: 'CV 1234 kiem tra ATVSLD.pdf', file_path: 'd1/1.pdf' }] };
const vt = n => ({ id: 'v' + n, tieu_de: 'Việc ' + n, han: new Date(Date.now() + 864e5).toISOString(), trang_thai: 'moi', nguoi_nhan: 'u1', nguoi_giao: 'u2' });
const gia = (me, gop, tuy = {}) => { const ds = tuy.viec || [vt(1)]; return `window.BV={URL:'https://x.supabase.co',KEY:'k',VAPID:'z'};window.GOI=[];const GOP=${gop?'true':'false'};
  const KD={me:${JSON.stringify(me)},viec:${JSON.stringify(ds)},ph:[],dem:2};
  const MAI=(d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))(new Date(Date.now()+864e5));
  const BANG={nhom_truc:[{id:7,vi_tri_id:1,ten:'N1',thanh_vien:['u1'],thu_tu:1}],lich_truc:[{ngay:MAI,vi_tri_id:11,thu_tu:0,nguoi_id:'u5'},{ngay:MAI,vi_tri_id:11,thu_tu:1,nguoi_id:'u6'}${tuy.coKy?",{ngay:'2099-01-02',vi_tri_id:11,thu_tu:0,nguoi_id:'u5'},{ngay:'2099-01-02',vi_tri_id:11,thu_tu:1,nguoi_id:'u6'},{ngay:'2099-01-03',vi_tri_id:11,thu_tu:0,nguoi_id:'u7'},{ngay:'2099-01-03',vi_tri_id:11,thu_tu:1,nguoi_id:'u6'},{ngay:'2099-01-04',vi_tri_id:11,thu_tu:0,nguoi_id:'u6'},{ngay:'2099-01-04',vi_tri_id:11,thu_tu:1,nguoi_id:'u7'},{ngay:'2099-01-03',vi_tri_id:22,thu_tu:0,nguoi_id:'u2'}":''}],van_ban_nhap:[],van_ban_nhap_1:{id:'nhap-1'}};
  const q=t=>{GOI.push('from:'+t);const st={};const p=new Proxy(function(){},{get(_,k){
    if(k==='then')return res=>res({data:st.single?(BANG[t+'_1']||null):(BANG[t]||[]),error:null,count:0});
    if(k==='single'||k==='maybeSingle')return()=>{st.single=true;return p};return()=>p}});return p};
  window.supabase={createClient:()=>({from:q,rpc:async (n,ts)=>{GOI.push('rpc:'+n);(window.TS=window.TS||[]).push([n,ts]);if(n==='khoi_dong')return{data:KD,error:null};const RPC=${JSON.stringify(tuy.rpc||{})};if(RPC[n]){if(RPC[n].tre)await new Promise(r=>setTimeout(r,RPC[n].tre));return RPC[n]}
      if(GOP&&n==='lich_truc_mo')return{data:{nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử',khoa:'${tuy.khoaToi||'KHOA KHÁM BỆNH'}',nghe_nghiep_ma:'hanh_chinh'},{id:'u3',ho_ten:'Trần Thị Tua',khoa:'KHOA KHÁM BỆNH'},{id:'u4',ho_ten:'Lê Nghỉ',khoa:'KHOA KHÁM BỆNH',khong_truc:true},{id:'u2',ho_ten:'Lê Thanh Thảo',khoa:'PHÒNG TCHC'},{id:'u5',ho_ten:'Võ Thành Thực',khoa:'PHÒNG TCHC',nghe_nghiep_ma:'lai_xe'},{id:'u6',ho_ten:'Trần Nhật Nam',khoa:'PHÒNG TCHC',nghe_nghiep_ma:'lai_xe'},{id:'u7',ho_ten:'Nguyễn Văn Lộc',khoa:'PHÒNG TCHC',nghe_nghiep_ma:'lai_xe'}],vi_tri:[{id:1,ten:'Trực chính',nhom:'truc',so_nguoi:2,goi_y_khoa:['KHOA KHÁM BỆNH']},{id:2,ten:'Sản',nhom:'truc',so_nguoi:2,goi_y_khoa:['KHOA SẢN']},{id:11,ten:'Tài xế',nhom:'truc',so_nguoi:2,goi_y_khoa:['PHÒNG TCHC'],nhan_o:['Trực chính','Trực phụ'],nghe_nghiep:['lai_xe']}${tuy.coKy?",{id:21,ten:'Hấp sấy',nhom:'cbvc',so_nguoi:1,goi_y_khoa:[]},{id:22,ten:'Viện phí',nhom:'cbvc',so_nguoi:1,goi_y_khoa:['PHÒNG TCKT']}":''}],cam:[],duoc_xep:${tuy.xepLich===false?'false':'true'},nhom:[{id:7,vi_tri_id:1,ten:'N1',thanh_vien:['u1'],thu_tu:1}],mine:[{ngay:'2099-01-02',vi_tri_id:1,thu_tu:1}],ky:${tuy.coKy?"[{id:'kyx',tu_ngay:'2099-01-01',den_ngay:'2099-01-07',trang_thai:'cong_bo'}]":'[]'},doi:[],lap_nghi:true,loai_nghi:[{ma:'phep_nam',ten:'Nghỉ phép năm'},{ma:'om',ten:'Nghỉ ốm'}],don_nghi:[{id:'d1',khoa_phong_id:'k4',nguoi_nghi:'u5',loai_nghi_ma:'phep_nam',tu_ngay:'2099-01-03',den_ngay:'2099-01-04',ly_do:null,trang_thai:'cho_truong',nguoi_lap:'u2',ca:[{vi_tri_id:11,ca_moi:[{ngay:'2099-01-03',vi_tri_id:11,thu_tu:0,nguoi_id:'u7'},{ngay:'2099-01-03',vi_tri_id:11,thu_tu:1,nguoi_id:'u6'},{ngay:'2099-01-04',vi_tri_id:11,thu_tu:0,nguoi_id:'u6'},{ngay:'2099-01-04',vi_tri_id:11,thu_tu:1,nguoi_id:'u7'}]}],duyet_duoc:true,xac_nhan_duoc:false}]},error:null};
      if(n==='nghi_phep_tren_lich')return{data:${tuy.coKy?"[{ngay:'2099-01-03',nguoi_id:'u5'},{ngay:'2099-01-04',nguoi_id:'u5'}]":'[]'},error:null};
      if(GOP&&n==='lich_ct_mo')return{data:{quyen:true,ev:[],tp:[],tk:[]},error:null};
      if(GOP&&n==='lich_ct_form')return{data:{khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'}],nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử'}],lanh_dao:[]},error:null};
      if(GOP&&n==='viec_ds')return{data:{viec:${JSON.stringify(ds)},ph:[]},error:null};
      if(GOP&&n==='viec_mo')return{data:{viec:${JSON.stringify(tuy.viecMo||ds[0])},nhap:${JSON.stringify(tuy.nhap||[])},cn:[{id:9,nguoi_id:'u2',gio_bam:'2026-12-11T01:00:00Z',ghi_chu:'Đã xem hiện trường',trang_thai:null}],ph:['u2'],vbd:${JSON.stringify(tuy.vbdViec?VBD_VIEC:null)}},error:null};
      if(GOP&&n==='viec_form')return{data:{nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử',khoa_phong:null},{id:'u2',ho_ten:'Sếp',khoa_phong:{ten:'KHOA NỘI'}}],loai:[{id:1,nhom:'Hành chính',ten:'Sửa chữa',buoc:[{ten:'Khảo sát'}],can_cu:null}],
        khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'},{id:'k2',ten:'KHOA NỘI'},{id:'k3',ten:'KHOA DƯỢC'},{id:'k4',ten:'PHÒNG TỔ CHỨC HÀNH CHÍNH'}],lanh_dao:[{khoa_id:'k1',ho_ten:'Trần Văn Khám'},{khoa_id:'k2',ho_ten:'Lê Thị Phượng'},{khoa_id:'k4',ho_ten:'Bùi Lê Duy Linh'}]},error:null};
      const TB1={id:'t1',tieu_de:'Họp giao ban',noi_dung:'Nội dung họp\\nĐịa điểm: Hội trường',nguoi_phat:'u2',tao_luc:'2026-12-11T01:00:00Z',trang_thai:'da_phat',khan:false,toan_vien:true};
      if(GOP&&n==='thong_bao_ds')return{data:{tb:[{...TB1,la_nguoi_nhan:true,da_doc_luc:null}],chua_doc:1},error:null};
      if(GOP&&n==='thong_bao_mo')return{data:{tb:TB1,la_nguoi_nhan:true,da_doc_luc:null,tinh_hinh:[],duyet_duoc:false},error:null};
      if(GOP&&n==='thong_bao_form')return{data:{khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'}],pham_vi:[]},error:null};
      const KY={id:'ky1',thang:'2099-01-01',trang_thai:'mo',han_dang_ky:null},DONG=[{ma:'A1',so_luong:2,so_luong_khoa:null,ghi_chu:'',ten:'Bút bi xanh',nhom:'VPP',dvt:'cây'}];
      if(GOP&&n==='vat_tu_mo')return{data:{ky:KY,don:{id:'d1',ky_id:'ky1',khoa_phong_id:'k1',trang_thai:'nhap'},dong:DONG,gia:{A1:5000},to_khoa:{to_so:3,khoi:'VP',ten:'KHOA KHÁM BỆNH'},han_muc:{VPP:100000,DCHC:0,BM:0}},error:null};
      if(GOP&&n==='vat_tu_qt')return{data:{la_tchc:true,ky_ds:[KY],ky:KY,tinh_hinh:[{khoa_phong_id:'k1',ten:'KHOA KHÁM BỆNH',to_so:3,khoi:'VP',dang_ky_id:'d1',trang_thai:'da_gui',chi_vpp:10000,hm_vpp:100000,chi_dchc:0,hm_dchc:0,chi_bm:0,hm_bm:0}]},error:null};
      if(GOP&&n==='vat_tu_don')return{data:{don:{id:'d1',ky_id:'ky1',khoa_phong_id:'k1',trang_thai:'da_gui'},dong:DONG.map(x=>({...x,don_gia:5000}))},error:null};
      if(GOP&&n==='vat_tu_gia')return{data:{ky_ds:[KY],ky:KY,dvt:['cây'],bang_gia:[{ma:'A1',ten:'Bút bi xanh',nhom:'VPP',dvt:'cây',dang_dung:true,don_gia:5000,gia_truoc:4800}]},error:null};
      if(GOP&&n==='tai_khoan_mo')return{data:{xem_tc:true,chua_bat_push:[{ho_ten:'Người Chưa Bật',khoa:'KHOA NỘI',da_dang_nhap:true,so_may:0}],suc_khoe:{sao_luu:{luc:new Date().toISOString(),so_bang:58,so_dong:9000,so_tep:3,ok:true},kiem_thu:[{dot:'d',luc:new Date().toISOString(),ten:'A1',dat:true}],bao_cao:{tu:'2026-12-01',luc:'2026-12-08T01:00:00Z',ok:true,so_viec:31}}},error:null};
      if(GOP&&n==='nguoi_dung_ds')return{data:{nguoi:[{id:'u1',ho_ten:'Nguyễn Văn Thử',so_dien_thoai:'0909000111',chuc_danh_ma:'nhan_vien',quyen:['quan_tri'],hoat_dong:true,auth_id:'a1',khoa_phong_id:'k1'},{id:'u2',ho_ten:'Sếp',so_dien_thoai:'0909000222',chuc_danh_ma:'pho_giam_doc',quyen:['toan_vien'],hoat_dong:true,auth_id:null,khoa_phong_id:null}],khoa:[{id:'k1',ten:'KHOA KHÁM BỆNH'}],
        chuc_danh:[{ma:'pho_giam_doc',ten:'Phó Giám đốc',duoc_nhan_tb_khoa:true,quyen:['toan_vien']},{ma:'truong_khoa',ten:'Trưởng khoa',duoc_nhan_tb_khoa:true,quyen:['quan_ly_khoa']},{ma:'nhan_vien',ten:'Nhân viên',duoc_nhan_tb_khoa:false,quyen:[]}],
        quyen:[{ma:'quan_tri',ten:'Quản trị hệ thống',mo_ta:'Quản lý tài khoản',theo_khoa:false},{ma:'toan_vien',ten:'Điều hành toàn viện',mo_ta:'Giao việc toàn viện',theo_khoa:false},{ma:'quan_ly_khoa',ten:'Điều hành khoa/phòng',mo_ta:'Giao việc trong khoa',theo_khoa:true}]},error:null};
      if(GOP&&n==='ke_hoach_mo')return{data:{nhap_tc:true,dong:[{id:1,thu_tu:1,stt:'B',hang_muc:'TỔNG THU',cap:0,kh_nam:9e9},{id:2,thu_tu:2,stt:'II',hang_muc:'CHI THƯỜNG XUYÊN',cap:1,kh_nam:5e9},{id:3,thu_tu:3,stt:'5',hang_muc:'Điện',cap:2,kh_nam:1e8,thang:[1e6,2e6]},{id:4,thu_tu:4,stt:'D',hang_muc:'THU-CHI',cap:0,kh_nam:1}]},error:null};
      if(GOP&&n==='van_ban_mo')return{data:{duoc_soan:true,la_quan_tri:false,khoa_toi:'Phòng Tổ chức Hành chính',
        mau:[{ma:'tt_giam_doc',ten:'Tờ trình gửi Giám đốc Bệnh viện',loai:'to_trinh',mo_ta:'Xin Giám đốc duyệt',ky_hieu:'TTr',thu_tu:1,
          o_nhap:[{ma:'tinh_hinh',nhan:'Tình hình thực tế, lý do đề nghị',kieu:'area',bat_buoc:true},{ma:'de_nghi',nhan:'Nội dung đề nghị',kieu:'area',bat_buoc:true},{ma:'kinh_phi',nhan:'Kinh phí dự kiến',kieu:'text'}],
          khung_muc:[{tieu_de:'',cau_mau:'{can_cu}'},{tieu_de:'',cau_mau:'{tinh_hinh}'},{tieu_de:'',cau_mau:'Từ tình hình trên, {don_vi_soan} kính trình Giám đốc Bệnh viện xem xét, quyết định các nội dung sau:\\n{de_nghi}'},{tieu_de:'',cau_mau:'Kinh phí dự kiến: {kinh_phi}.',bo_khi_trong:true},{tieu_de:'',cau_mau:'Kính trình Giám đốc Bệnh viện xem xét, quyết định./.'}]},
          {ma:'qd_giam_doc',ten:'Quyết định của Giám đốc',loai:'quyet_dinh',mo_ta:'Quyết định ban hành, phân công',ky_hieu:'QĐ',thu_tu:2,o_nhap:[],khung_muc:[]}],
        can_cu:[{id:1,loai:'Luật',so_hieu:'15/2023/QH15',ngay:'2023-01-09',co_quan:'Quốc hội',trich_yeu:'Luật Khám bệnh, chữa bệnh',trang_thai:'Còn hiệu lực',da_tra:true},
          {id:2,loai:'Nghị định',so_hieu:'30/2020/NĐ-CP',ngay:'2020-03-05',co_quan:'Chính phủ',trich_yeu:'Về công tác văn thư',trang_thai:'Còn hiệu lực',da_tra:true},
          {id:3,loai:'Quyết định',so_hieu:'10/QĐ-BV',ngay:'2026-02-01',co_quan:'Bệnh viện đa khoa Cao su Dầu Tiếng',trich_yeu:'Bảng giá dịch vụ của bệnh viện',trang_thai:'Còn hiệu lực',da_tra:true}],
        nhiem_vu:[{id:1,nhom:'03. Mua sắm, đấu thầu, sửa chữa',noi_dung:'Mua sắm ... phục vụ chuyên môn năm ...',loai_vb:'Tờ trình',thu_tu:1}],
        doi_chieu:[{nhom:'03. Mua sắm, đấu thầu, sửa chữa',linh_vuc:'Mua sắm, đấu thầu',so_hieu_ds:'30/2020/NĐ-CP'}]},error:null};
      if(GOP&&n==='van_ban_den_ds')return{data:${JSON.stringify(vbdDs(!!tuy.vbdPhe))},error:null};
      if(GOP&&n==='van_ban_den_mo')return{data:${JSON.stringify(vbdMo(!!tuy.vbdPhe))},error:null};
      if(n==='van_ban_den_dem')return{data:43,error:null};
      if(n==='van_ban_den_vao_so')return{data:{so_den:16,nam:2026},error:null};
      if(GOP&&n==='lich_cong_ty_xem')return{data:${JSON.stringify(LCT)},error:null};
      if(GOP&&n==='bang_cong_ds')return{data:${JSON.stringify(CC_DS)},error:null};
      if(GOP&&n==='bang_cong_mo')return{data:${JSON.stringify(CC_MO)},error:null};
      if(GOP&&n==='ngay_le_ds')return{data:{quyen:true,ds:[{ngay:'2026-01-01',ten:'Tết Dương lịch'},{ngay:'2026-04-30',ten:'Ngày Chiến thắng'},{ngay:'2026-05-01',ten:'Quốc tế Lao động'},{ngay:'2026-09-02',ten:'Quốc khánh'}]},error:null};
      if(GOP&&n==='tra_thuoc_mo')return{data:{quyen:true,tong:307,co_icd:true},error:null};
      if(GOP&&n==='tra_icd')return{data:{ma:[{ma:'I10',ten:'Tăng huyết áp vô căn (nguyên phát)',k_chinh:false}],huy:[]},error:null};
      if(GOP&&n==='doc_thong_bao')return{data:{da_doc_luc:'2026-12-12T03:00:00Z',chua_doc:0},error:null};
      if(!GOP&&/_mo$/.test(n))return{data:null,error:{code:'PGRST202',message:'Could not find the function (chưa có hàm)'}};
      return{data:n==='ds_nguoi_truc'?[]:null,error:null}},
    functions:{invoke:async(ten,o)=>{GOI.push('fn:'+ten+':'+((o&&o.body&&o.body.action)||''));
      if(ten==='bao-cao-thang'){(window.FN=window.FN||[]).push(o&&o.body);return{data:{ok:true,dry:true,ky:{ky:'2026-12-01',tu:'2026-12-01',den:'2026-12-31',kh_tu:'2027-01-01',kh_den:'2027-01-31'},ngay_gui:'2027-01-04',da_gui_luc:null,ten_file:'Báo cáo công tác tháng 12 - BVĐK.docx',
        cong_viec:['- Tổ chức hội nghị Người lao động năm 2027.'],ke_hoach:['- Tiếp tục thực hiện thay đổi giấy phép hoạt động chuyển đổi mô hình 100 giường sang 60 giường.','- Duy trì công tác tiếp nhận cấp cứu, khám chữa bệnh.'],
        chuyen_tiep:['- Tiếp tục thực hiện thay đổi giấy phép hoạt động chuyển đổi mô hình 100 giường sang 60 giường.'],da_bo:['- Thực hiện KSK cho các DN tư nhân trên địa bàn xã Dầu Tiếng.']},error:null}}
      return{data:{ok:true,ten:'To trinh - Sua chua may X-quang.docx',url:'about:blank',text:'Căn cứ ...'},error:null}}},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},
    auth:{getSession:async()=>{await new Promise(r=>setTimeout(r,${tuy.khach?0:800}));return{data:{session:${tuy.khach?'null':"{user:{id:'a1'}}"}},error:null}},signOut:async()=>{},onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}},
    storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'about:blank'}}),createSignedUrls:async()=>({data:[]}),upload:async()=>({}),
      download:async()=>{GOI.push('storage:download');const b=atob(${JSON.stringify(MAU_PDF)});const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return{data:new Blob([u],{type:'application/pdf'}),error:null}}})}})};`; };

async function moTab(b, me, hash, gop, tuy = {}) {
  const p = await b.newPage({ viewport: tuy.man || { width: 400, height: 800 } }); const loi = [];
  p.on('pageerror', e => { if (!/ServiceWorker|sw\.js/i.test(e.message)) loi.push(e.message.slice(0, 120)) });
  const html = `<!doctype html><html><head><link rel="stylesheet" href="style.min.css"></head><body><div id="app"></div><div id="toast"></div>
    <script>${gia(me, gop, tuy)}</script>${defers.map(f => `<script defer src="${f}?v=${BAN}"></script>`).join('')}</body></html>`;
  await p.route('https://app.test/**', r => { const u = new URL(r.request().url()); const f = u.pathname.slice(1);
    if (!f) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    const fp = path.join(root, f); return fs.existsSync(fp) ? r.fulfill({ contentType: LOAI[f.split('.').pop()] || 'text/plain', body: fs.readFileSync(fp) }) : r.fulfill({ status: 404, body: '' }) });
  await p.goto('https://app.test/');
  if (!tuy.khach) await p.evaluate(m => { localStorage.setItem('sb-x-auth-token', '{"user":{"id":"a1"}}'); localStorage.setItem('bv_danhba_v1', '[{"id":"u1","ho_ten":"Thử"},{"id":"u2","ho_ten":"Sếp"}]');
    localStorage.setItem('bv_khoi_v1', JSON.stringify({ uid: 'a1', me: m, viec: [], ph: [], dem: 0 })) }, me);
  await p.goto('https://app.test/#' + hash); await p.reload();
  return { p, loi };
}
module.exports = { root, BAN, defers, LOAI, vt, gia, moTab };

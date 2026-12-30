// v212: kiểm lỗi thật của v211 — mở app thẳng vào tab Lịch (#ct) khi có bản lưu thì màn trắng, vì app vẽ
// trước khi lich.min.js / ct.min.js (defer) chạy. Ở đây nạp đúng thứ tự thẻ <script defer> như index.html,
// rồi mở LẦN LƯỢT mọi tab với bản thu gọn. Phần 2: chạy máy chủ thật trên localhost, cài bản cũ v210
// (lấy từ git) cho service worker giữ, rồi đưa bản mới lên và đếm số lần tải lại để máy nhận bản mới.
const { kiem, ket } = require('./lib');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('- bỏ qua v212_trinh_duyet: chưa cài playwright'); process.exit(0); }
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { execSync } = require('child_process');
const { root, BAN, defers, LOAI, vt, gia, moTab } = require('./trinh_duyet_gia.js');
const http1 = dir => { const s = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'; const fp = path.join(s.dir, f);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': LOAI[f.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(fs.readFileSync(fp)) }); s.dir = dir; return s };

(async () => {
  const b = await chromium.launch();
  // 1. Mở thẳng vào từng tab khi có bản lưu (đúng tình huống màn Lịch trắng của v211)
  for (const vai of ['nhan_vien', 'quan_tri']) {
    const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', vai_tro: vai, la_quan_tri: vai === 'quan_tri', ...(vai === 'quan_tri' ? { quyen: ['quan_tri', 'toan_vien', 'quan_ly_vat_tu'] } : {}), hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null };
    for (const t of ['ct', 'lt', 'toi']) {
      const gop = vai === 'quan_tri'; // quản trị: máy chủ có hàm gộp mới; nhân viên: máy chủ chưa có → lùi về cách cũ
      const { p, loi } = await moTab(b, me, t, gop);
      await p.waitForTimeout(1500);
      const nd = (await p.textContent('#nd').catch(() => '')) || '';
      kiem(loi.length === 0 && nd.trim().length > 0, `${vai}: mở app thẳng vào tab ${t} có bản lưu → hiện nội dung, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ''));
      if (t === 'lt' || t === 'ct') {
        const g = await p.evaluate(() => GOI), ham = t === 'lt' ? 'rpc:lich_truc_mo' : 'rpc:lich_ct_mo';
        const le = t === 'lt' ? ['from:lich_truc', 'from:lich_truc_ky', 'from:doi_truc', 'from:vi_tri_truc'] : ['from:lich_cong_tac', 'from:lich_cong_tac_tp', 'from:lich_cong_tac_khoa'];
        if (gop) kiem(g.includes(ham) && !le.some(x => g.includes(x)), `${vai}: tab ${t} mở bằng 1 lượt ${ham.slice(4)}, không hỏi lẻ` + (le.some(x => g.includes(x)) ? ' — có: ' + g.filter(x => le.includes(x)).join(',') : ''));
        else kiem(g.includes(ham) && g.includes(le[0]), `${vai}: máy chủ chưa có ${ham.slice(4)} thì lùi về hỏi lẻ, vẫn hiện`);
        if (t === 'ct' && gop) { // v214: form Lịch công tác 1 lượt lich_ct_form, mở lại không hỏi nữa
          for (let i = 0; i < 2; i++) { await p.click('#them'); await p.waitForSelector('#nd2', { timeout: 3000 }).catch(() => {}); if (!i) await p.click('#lui'); await p.waitForTimeout(300); }
          const g2 = await p.evaluate(() => GOI);
          { const o = await p.$$eval('.ds-tick label.o-tick', l => l.map(x => x.getBoundingClientRect().height)); await p.click('#rt'); const an = await p.$eval('#kwrap', x => x.hidden && getComputedStyle(x).display === 'none'); await p.click('#rt');
            kiem(o.length === 1 && o[0] >= 44 && an && !(await p.$('#timk')), `${vai}: form Lịch công tác: khoa/phòng là ô tick cao ≥44px, tick Toàn viện ẩn danh sách khoa` + ` (${o.join(',')}/${an})`); }
          kiem(loi.length === 0 && await p.$('#nd2') && g2.filter(x => x === 'rpc:lich_ct_form').length === 1 && !g2.includes('rpc:ds_khoa'), `${vai}: form Lịch công tác mở bằng 1 lượt lich_ct_form, mở lại không hỏi nữa` + (loi.length ? ': ' + loi.join(' | ') : '') + (g2.filter(x => x === 'rpc:lich_ct_form').length === 1 ? '' : ' — gọi: ' + g2.filter(x => /lich_ct|ds_khoa|duoc/.test(x)).join(',')));
        }
        if (t === 'lt' && gop) { await p.click('#moiky').catch(() => {}); await p.waitForSelector('#tu', { timeout: 3000 }).catch(() => {});
          kiem(loi.length === 0 && !!(await p.$('#tu')), `${vai}: Lịch trực bấm "Tạo kỳ lịch mới" mở được form`); await p.goto('https://app.test/#lt'); await p.waitForTimeout(1200); }
        if (t === 'lt' && gop) kiem(/Trực chính/.test(nd), 'Lịch trực vẽ đúng dữ liệu từ hàm gộp' + (/Trực chính/.test(nd) ? '' : ' — đang hiện: ' + nd.replace(/\s+/g, ' ').slice(0, 200)));
      }
      if (t === 'toi') { // rồi bấm qua mọi tab, kể cả các màn tải khi cần (tra cứu, vật tư) và nút +
        for (const t2 of ['giao', 'ct', 'lt', 'tc', 'vt', 'tb', 'tk', 'moi', 'toi']) {
          await p.evaluate(x => window.BVAPP.veTab(x), t2); await p.waitForTimeout(700);
          const n2 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && n2.trim().length > 0 && !/^Đang tải…$/.test(n2.trim()), `${vai}: tab ${t2} mở được` + (loi.length ? ': ' + loi.join(' | ') : ''));
        }
        // v215: màn Việc tách 3 lớp — đếm lượt hỏi: danh sách 1, chi tiết 1, form 1 (mở lại không hỏi).
        const VLE = /^from:(viec|viec_phoi_hop|cap_nhat_hien_trang|loai_viec|nguoi_dung)$/;
        let g = await p.evaluate(() => GOI.slice());
        if (gop) kiem(g.filter(x => x === 'rpc:viec_ds').length >= 1 && g.filter(x => x === 'rpc:viec_form').length === 1 && !g.some(x => VLE.test(x)), `${vai}: Việc / Tôi giao / Giao việc mỗi màn 1 lượt, không hỏi lẻ bảng` + (g.some(x => VLE.test(x)) ? ' — có: ' + g.filter(x => VLE.test(x)).join(',') : ''));
        else kiem(g.some(x => x === 'from:loai_viec'), `${vai}: máy chủ chưa có hàm Việc mới thì lùi về hỏi lẻ, form vẫn mở`);
        if (gop) { const nn = await p.evaluate(() => { window.BVAPP.veTab('moi'); return new Promise(r => setTimeout(() => r([...document.querySelectorAll('#nn option')].map(o => o.textContent).join('|') + '#' + document.querySelectorAll('#lcv option').length), 500)); });
          kiem(/Nguyễn Văn Thử \(tự giao\)/.test(nn) && /Sếp · NỘI/.test(nn) && /#2$/.test(nn) && (await p.evaluate(() => GOI.filter(x => x === 'rpc:viec_form').length)) === 1, `${vai}: form giao việc có người nhận + loại việc, mở lại không hỏi lại máy chủ (` + nn + ')'); }
        // 2.1.1: người phối hợp chọn 2 bước, khoa/phòng → người; chọn xong hiện thành thẻ, khoa hết người thì không còn trong danh sách.
        if (gop && vai !== 'nhan_vien') { const ph = await p.evaluate(async () => { const k = document.querySelector('#phk'); if (!k) return 'không có #phk';
            const ko = [...k.options].map(o => o.textContent).join('|'); k.value = 'KHOA NỘI'; k.dispatchEvent(new Event('change'));
            const n = document.querySelector('#phn'); const no = [...n.options].map(o => o.textContent).join('|'); n.value = 'u2'; n.dispatchEvent(new Event('change'));
            await new Promise(r => setTimeout(r, 100)); const k2 = document.querySelector('#phk');
            return ko + '#' + no + '#' + document.querySelector('#phds').textContent.trim() + '#' + (k2 ? [...k2.options].length : -1); });
          kiem(/KHOA NỘI \(1\)/.test(ph) && /#Chọn người \(1\)…\|Sếp#/.test(ph) && /#Sếp ✕#1$/.test(ph), `${vai}: form giao việc chọn phối hợp theo khoa/phòng rồi người (` + ph + ')'); }
        await p.evaluate(() => window.BVAPP.veTab('toi')); await p.waitForTimeout(500);
        await p.evaluate(() => { GOI.length = 0; window.BVAPP.chiTiet('v1'); }); await p.waitForSelector('#lui', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400);
        g = await p.evaluate(() => GOI.slice()); const n3 = (await p.textContent('#nd').catch(() => '')) || '';
        // v226: người nhận mở việc "Mới" thì app tự ghi đã nhận = đúng 1 dòng cap_nhat_hien_trang + 1 lần sửa viec (ghi, không phải hỏi lẻ).
        const ghiNhan = g.filter(x => x === 'from:cap_nhat_hien_trang').length, gDoc = ghiNhan ? g.filter(x => x !== 'from:cap_nhat_hien_trang' && x !== 'from:viec') : g;
        if (gop && ghiNhan) kiem(ghiNhan === 1 && g.filter(x => x === 'from:viec').length === 1, `${vai}: người nhận mở việc Mới tự ghi đã nhận đúng 1 lần` + ' — ' + g.join(','));
        if (gop) kiem(loi.length === 0 && /Việc 1/.test(n3) && /Đã xem hiện trường/.test(n3) && /Phối hợp:/.test(n3) && g.filter(x => x === 'rpc:viec_mo').length === 1 && !gDoc.some(x => VLE.test(x)) && !!(await p.$('#gui')), `${vai}: chi tiết việc 1 lượt viec_mo, đủ cập nhật + phối hợp + ô gửi` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        else kiem(loi.length === 0 && !!(await p.$('#lui')) && g.includes('from:viec'), `${vai}: chi tiết việc khi máy chủ chưa có hàm mới: lùi về hỏi lẻ, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ''));
        await p.click('#lui').catch(() => {}); await p.waitForTimeout(500);
        kiem(loi.length === 0 && /Sắp đến hạn/.test((await p.textContent('#nd').catch(() => '')) || ''), `${vai}: Quay lại từ chi tiết về danh sách việc`);
        // v216: màn Thông báo tách 3 lớp — danh sách 1 lượt, chi tiết 1 lượt, Đã đọc 1 lượt (kèm số chưa đọc).
        const TLE = /^from:thong_bao/;
        await p.evaluate(() => { GOI.length = 0; window.BVAPP.veTab('tb'); }); await p.waitForTimeout(700);
        g = await p.evaluate(() => GOI.slice()); let n4 = (await p.textContent('#nd').catch(() => '')) || '';
        if (gop) kiem(loi.length === 0 && /Họp giao ban/.test(n4) && /Chưa đọc/.test(n4) && g.filter(x => x === 'rpc:thong_bao_ds').length === 1 && !g.some(x => TLE.test(x)), `${vai}: danh sách thông báo 1 lượt thong_bao_ds` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        else kiem(loi.length === 0 && g.includes('from:thong_bao'), `${vai}: máy chủ chưa có hàm Thông báo mới thì lùi về hỏi lẻ, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ''));
        if (gop) {
          // v226: mở tin ra là tự ghi đã đọc (không còn nút "Đã đọc"): mở = 1 lượt thong_bao_mo + 1 lượt doc_thong_bao.
          await p.evaluate(() => { GOI.length = 0; }); await p.click('[data-tb]').catch(() => {}); await p.waitForFunction(() => /Đã đọc lúc/.test(document.querySelector('#nd').textContent), null, { timeout: 4000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n4 = (await p.textContent('#nd').catch(() => '')) || '';
          const dem = await p.evaluate(() => { const e = document.querySelector('#dem'); return e ? e.style.display : 'none'; });
          kiem(loi.length === 0 && /Hội trường/.test(n4) && g.filter(x => x === 'rpc:thong_bao_mo').length === 1 && g.filter(x => x === 'rpc:doc_thong_bao').length === 1 && g.length === 2, `${vai}: chi tiết thông báo 1 lượt thong_bao_mo, tách mục Địa điểm` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          kiem(loi.length === 0 && /Đã đọc lúc/.test(n4) && !/id="doc"/.test(await p.innerHTML('#nd').catch(() => '')) && dem === 'none', `${vai}: mở tin là tự ghi đã đọc, không phải bấm, số chưa đọc về 0` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',') + ' dem=' + dem));
          await p.click('#lui').catch(() => {}); await p.waitForTimeout(500);
          kiem(loi.length === 0 && /Họp giao ban/.test((await p.textContent('#nd').catch(() => '')) || ''), `${vai}: Quay lại từ chi tiết về danh sách thông báo`);
          if (vai === "quan_tri") { await p.evaluate(() => { GOI.length = 0; }); await p.click('#pt').catch(() => {}); await p.waitForSelector('#ph', { timeout: 3000 }).catch(() => {});
            g = await p.evaluate(() => GOI.slice()); n4 = (await p.textContent('#nd').catch(() => '')) || '';
            kiem(loi.length === 0 && /KHOA KHÁM BỆNH/.test(n4) && g.join() === 'rpc:thong_bao_form', `${vai}: form phát thông báo 1 lượt thong_bao_form, có danh sách khoa` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
            await p.click('#ph').catch(() => {}); await p.waitForTimeout(300);
            kiem(/Nhập tiêu đề/.test((await p.textContent('#loi').catch(() => '')) || ''), `${vai}: phát mà chưa có tiêu đề thì báo ngay, không gửi`); }
        }
        // v217: màn Vật tư tách 3 lớp — màn khoa 1 lượt, quản lý kỳ 1 lượt, xem đơn 1 lượt, bảng giá 1 lượt.
        const VTLE = /^from:vpp_/;
        await p.evaluate(() => { window.BVAPP.me.khoa_phong_id = 'k1'; window.BVAPP.me.quyen = [...(window.BVAPP.me.quyen || []), 'lap_don_vat_tu']; GOI.length = 0; window.BVAPP.veTab('vt'); }); await p.waitForTimeout(900);
        g = await p.evaluate(() => GOI.slice()); let n5 = (await p.textContent('#nd').catch(() => '')) || '';
        if (gop) kiem(loi.length === 0 && /Bút bi xanh/.test(n5) && g.filter(x => x === 'rpc:vat_tu_mo').length === 1 && !g.some(x => VTLE.test(x)), `${vai}: màn Vật tư của khoa 1 lượt vat_tu_mo, vẽ đúng đơn` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',') + ' | ' + n5.replace(/\s+/g, ' ').slice(0, 160)));
        else kiem(loi.length === 0 && g.includes('from:vpp_ky'), `${vai}: máy chủ chưa có vat_tu_mo thì lùi về hỏi lẻ, không lỗi` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        if (gop) {
          await p.evaluate(() => { GOI.length = 0; window.VPP.qt(); }); await p.waitForSelector('#qds tr[data-don]', { timeout: 3000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n5 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /KHOA KHÁM BỆNH/.test(n5) && /1 chờ duyệt/.test(n5) && g.join() === 'rpc:vat_tu_qt', `${vai}: quản lý kỳ 1 lượt vat_tu_qt` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#qds tr[data-don]').catch(() => {}); await p.waitForTimeout(700);
          g = await p.evaluate(() => GOI.slice()); n5 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /Bút bi xanh/.test(n5) && g.filter(x => x === 'rpc:vat_tu_don').length === 1 && !g.some(x => VTLE.test(x)), `${vai}: xem đơn một khoa 1 lượt vat_tu_don` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; window.VPP.gia(); }); await p.waitForTimeout(700);
          g = await p.evaluate(() => GOI.slice()); n5 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /Bút bi xanh/.test(n5) && g.join() === 'rpc:vat_tu_gia', `${vai}: bảng giá 1 lượt vat_tu_gia` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        }
        // v218: màn Tài khoản 1 lượt tai_khoan_mo; Người dùng & phân quyền 1 lượt nguoi_dung_ds.
        await p.evaluate(() => { GOI.length = 0; window.BVAPP.veTab('tk'); }); await p.waitForSelector('#ra', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300);
        g = await p.evaluate(() => GOI.slice()); let n6 = (await p.textContent('#nd').catch(() => '')) || '';
        if (gop) kiem(loi.length === 0 && /Tình trạng hệ thống/.test(n6) && /Người Chưa Bật/.test(n6) && /Kế hoạch/.test(n6) && g.join() === 'rpc:tai_khoan_mo', `${vai}: tab Tài khoản 1 lượt tai_khoan_mo (sức khỏe, ai chưa bật, nút Kế hoạch)` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        else kiem(loi.length === 0 && g.includes('rpc:xem_tai_chinh') && !!(await p.$('#ra')), `${vai}: máy chủ chưa có tai_khoan_mo thì lùi về hỏi lẻ, vẫn có nút Đăng xuất` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        if (gop) {
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#ndql').catch(() => {}); await p.waitForSelector('[data-nd]', { timeout: 3000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /2 người/.test(n6) && /Chưa có tài khoản/.test(n6) && g.join() === 'rpc:nguoi_dung_ds', `${vai}: Người dùng & phân quyền 1 lượt nguoi_dung_ds` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; }); await p.click('[data-nd="u2"]').catch(() => {}); await p.waitForSelector('#ndct', { timeout: 2000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice());
          kiem(loi.length === 0 && !!(await p.$('#ndtk')) && !!(await p.$('#ndkhoa2')) && g.length === 0, `${vai}: mở một người không hỏi máy chủ, có nút Tạo tài khoản + Khoá` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          // 2.6.0: chọn chức danh, tick quyền; đổi chức danh thì quyền mặc định tick theo, không hỏi máy chủ.
          const q0 = await p.evaluate(() => [...document.querySelectorAll('#ndq [data-q]')].map(x => x.dataset.q + ':' + x.checked).join());
          await p.selectOption('#ndcdm', 'truong_khoa').catch(() => {}); await p.waitForTimeout(100);
          const q1 = await p.evaluate(() => [...document.querySelectorAll('#ndq [data-q]')].map(x => x.dataset.q + ':' + x.checked).join());
          const coKhoa = !!(await p.$('#qk_quan_ly_khoa'));
          kiem(loi.length === 0 && q0 === 'quan_tri:false,toan_vien:true,quan_ly_khoa:false' && q1 === 'quan_tri:false,toan_vien:false,quan_ly_khoa:true' && coKhoa && (await p.evaluate(() => GOI.length)) === 0,
            `${vai}: đổi chức danh Phó Giám đốc sang Trưởng khoa thì quyền mặc định tick theo, hiện ô thêm khoa/phòng` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + q0 + ' / ' + q1));
          await p.fill('#ndht', 'A'); await p.click('#ndluu').catch(() => {}); await p.waitForTimeout(300);
          g = await p.evaluate(() => GOI.slice());
          kiem(g.length === 0, `${vai}: họ tên quá ngắn thì chặn ngay, không gửi máy chủ`);
          await p.evaluate(() => window.BVAPP.veTab('tk')); await p.waitForSelector('#lvds', { timeout: 3000 }).catch(() => {});
          await p.click('#lvds').catch(() => {}); await p.waitForSelector('#lvm', { timeout: 3000 }).catch(() => {});
          kiem(loi.length === 0 && !!(await p.$('#lvm')), `${vai}: mở được Danh mục loại việc`); await p.click('#lvx').catch(() => {});
          // v219: Kế hoạch – sử dụng 1 lượt ke_hoach_mo (dòng + quyền nhập), bấm Nhập chi không hỏi thêm.
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#kh').catch(() => {}); await p.waitForSelector('#khlm', { timeout: 3000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /TỔNG THU/.test(n6) && !!(await p.$('#nhn')) && g.join() === 'rpc:ke_hoach_mo', `${vai}: Kế hoạch mở bằng 1 lượt ke_hoach_mo, có nút Nhập chi` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; }); await p.click('#nhn').catch(() => {}); await p.waitForSelector('.nh-r', { timeout: 2000 }).catch(() => {});
          g = await p.evaluate(() => GOI.slice());
          kiem(loi.length === 0 && (await p.$$('.nh-r')).length === 1 && g.length === 0, `${vai}: màn nhập phiếu chỉ có khoản lá, không hỏi máy chủ` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          // v220: Tra cứu – sử dụng Thuốc mở bằng 1 lượt tra_thuoc_mo (+ danh sách), ICD tra 1 lượt tra_icd.
          await p.evaluate(() => { GOI.length = 0; window.TRATHUOC.ve(); }); await p.waitForSelector('#tq', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300);
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /307/.test(n6) && g.join() === 'rpc:tra_thuoc_mo,from:dm_thuoc', `${vai}: Tra cứu thuốc mở bằng 1 lượt tra_thuoc_mo + danh sách` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
          await p.evaluate(() => { GOI.length = 0; window.TRACUU.veIcd(); }); await p.waitForSelector('#iq', { timeout: 3000 }).catch(() => {});
          await p.fill('#iq', 'tang huyet ap').catch(() => {}); await p.click('#igo').catch(() => {}); await p.waitForTimeout(400);
          g = await p.evaluate(() => GOI.slice()); n6 = (await p.textContent('#nd').catch(() => '')) || '';
          kiem(loi.length === 0 && /I10/.test(n6) && g.join() === 'rpc:tra_icd', `${vai}: tra ICD-10 bằng 1 lượt tra_icd` + (loi.length ? ': ' + loi.join(' | ') : ' — ' + g.join(',')));
        }
      }
      await p.close();
    }
  }
  // 4. 2.2.1 màn nhỏ 320px: thanh dưới đủ chữ, mỗi nút ≥44px; "Tôi" lên đầu trang; không trang nào tràn ngang; màn đăng nhập nói app làm gì.
  {
    const me = { id: 'u1', ho_ten: 'Bùi Lê Duy Linh', auth_id: 'a1', vai_tro: 'tchc', la_quan_tri: true, quyen: ['quan_tri', 'toan_vien', 'quan_ly_vat_tu'], hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null };
    const man = { width: 320, height: 568 };
    const { p, loi } = await moTab(b, me, 'toi', true, { man });
    const nav = await p.evaluate(() => [...document.querySelectorAll('nav > button')].filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect(), c = x.querySelector('span,small,i:not(:empty)');
      return { t: x.dataset.t, w: Math.round(r.width), h: Math.round(r.height), chu: !!(c && c.offsetWidth && getComputedStyle(c).display !== 'none') }; }));
    kiem(nav.length >= 5 && nav.length <= 7 && nav.every(n => n.w >= 44 && n.h >= 44) && !nav.some(n => n.t === 'tk'), '320px: thanh dưới ≤7 nút, mỗi nút ≥44×44, không còn nút Tôi' + JSON.stringify(nav));
    const raNgoai = await p.evaluate(() => [...document.querySelectorAll('nav *')].filter(e => e.offsetWidth && !e.classList.contains('tt')).map(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + .5 || r.left < -.5 ? (e.className || e.tagName) + ' ' + Math.round(r.left) + '→' + Math.round(r.right) : ''; }).filter(Boolean));
    kiem(raNgoai.length === 0, '320px: nút Giao việc (+) và mọi nhãn thanh dưới nằm gọn trong màn' + (raNgoai.length ? ' ' + raNgoai.join(', ') : ''));
    const hd = await p.evaluate(() => { const e = document.getElementById('hdtoi'); return e && { w: e.offsetWidth, role: e.getAttribute('role') }; });
    kiem(hd && hd.w > 0 && hd.role === 'button', 'tên người dùng trên đầu trang bấm được để mở Tài khoản');
    await p.click('#hdtoi'); await p.waitForTimeout(500);
    kiem(await p.evaluate(() => location.hash === '#tk' && document.getElementById('hdtoi').classList.contains('on')), 'bấm tên trên đầu trang mở Tài khoản');
    const tran = [];
    for (const t of ['toi', 'giao', 'ct', 'lt', 'vt', 'tb', 'tk']) {
      await p.evaluate(x => window.BVAPP.veTab(x), t); await p.waitForTimeout(500);
      const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 321) tran.push(t + ':' + w);
    }
    kiem(tran.length === 0 && loi.length === 0, '320px: không màn nào tràn ngang' + (tran.length ? ' ' + tran.join(',') : '') + (loi.length ? ' lỗi: ' + loi.join(' | ') : ''));
    await p.close();
    const k = await moTab(b, me, 'toi', true, { man, khach: true });
    await k.p.waitForSelector('.login', { timeout: 4000 }).catch(() => {});
    const gt = await k.p.evaluate(() => ({ gt: (document.querySelector('.login .gioi-thieu') || {}).textContent || '', quen: (document.querySelector('.login .quen') || {}).textContent || '' }));
    kiem(/giao và theo dõi việc/i.test(gt.gt) && /quên mật khẩu/i.test(gt.quen), 'màn đăng nhập nói app làm gì và chỉ chỗ khi quên mật khẩu');
    await k.p.close();
  }
  // 3. 2.2.0 vi tương tác: thanh trượt dưới tab, số KPI chạy từ 0 lên, độ mượt khi CPU chậm 4 lần (giống điện thoại tầm trung).
  {
    const me = { id: 'u1', ho_ten: 'Nguyễn Văn Thử', auth_id: 'a1', vai_tro: 'tchc', la_quan_tri: true, quyen: ['quan_tri', 'toan_vien', 'quan_ly_vat_tu'], hoat_dong: true, khoa_phong_id: null, vat_tu: true, khoa_phong: null };
    const { p, loi } = await moTab(b, me, 'toi', true);
    // Ghi lại mọi giá trị ô KPI từ lúc trang mới nạp (trước khi app chạy).
    // Chỉ ghi các lần đổi chữ trong ô (characterData): lần vẽ màn (childList) không tính, để thấy rõ từng bước chạy.
    await p.addInitScript(() => { window.SO_KPI = {}; new MutationObserver(ms => { for (const m of ms) { const b = m.target.parentElement;
      if (m.type !== 'characterData' || !b || !b.matches('.kpi b')) continue; const k = (b.nextElementSibling || {}).textContent || '?';
      (window.SO_KPI[k] = window.SO_KPI[k] || []).push(m.target.nodeValue); } }).observe(document, { subtree: true, characterData: true }); });
    await p.reload(); await p.waitForTimeout(1600);
    const so = await p.evaluate(() => ({ ghi: window.SO_KPI, cuoi: [...document.querySelectorAll('.kpi b')].map(b => [(b.nextElementSibling || {}).textContent, b.textContent]) }));
    const coSo = so.cuoi.filter(([, v]) => +v > 0);
    if (!coSo.length) console.log('  - số KPI đều là 0 với dữ liệu giả: không có gì để chạy (' + JSON.stringify(so.cuoi) + ')');
    else kiem(coSo.every(([k, v]) => { const d = (so.ghi[k] || []).map(x => +x.replace(/\D/g, '')); return d.length >= 2 && d[0] === 0 && d[d.length - 1] === +v && d.length < 30 && d.every((x, i) => !i || x >= d[i - 1]); }),
      'số KPI chạy tăng dần từ 0 tới đúng số thật (' + coSo.map(([k]) => k + ': ' + (so.ghi[k] || []).join('>')).join('; ') + ')');
    const viTriTt = sel => p.evaluate(s => { const k = document.querySelector(s), tt = k && k.querySelector(':scope > .tt'), on = k && k.querySelector(':scope > .on');
      if (!tt || !on) return null; const x = +((tt.style.transform.match(/translate\(([-\d.]+)px/) || [])[1]);
      const mt = getComputedStyle(tt).transform, dang = mt === 'none' ? 0 : +new DOMMatrix(mt).m41;   // vị trí đang vẽ thật (giữa chừng khi đang trượt)
      return { x, dang, dung: on.offsetLeft, mo: getComputedStyle(tt).opacity, nen: getComputedStyle(on).backgroundImage }; }, sel);
    let nv = await viTriTt('nav');
    kiem(nv && Math.abs(nv.x - nv.dung) < 1 && nv.mo === '1', 'thanh dưới: gạch sáng nằm đúng dưới tab đang mở' + JSON.stringify(nv));
    let c2 = await viTriTt('.chon2');
    kiem(c2 && Math.abs(c2.x - c2.dung) < 1 && c2.nen === 'none', 'Việc được giao/Việc đã giao: nền xanh là thanh trượt, nằm đúng tab đang chọn' + JSON.stringify(c2));
    const x0 = c2 && c2.x;
    await p.click('.chon2 [data-xem="giao"]'); await p.waitForTimeout(60);
    const giua = await viTriTt('.chon2'); await p.waitForTimeout(600); c2 = await viTriTt('.chon2');
    kiem(giua && c2 && giua.dang > x0 + 1 && giua.dang < c2.x - 1 && Math.abs(c2.dang - c2.dung) < 1 && loi.length === 0, 'bấm Việc đã giao: thanh trượt từ Việc được giao sang, dừng đúng chỗ' + JSON.stringify({ x0, giua, c2 }) + (loi.length ? ' lỗi: ' + loi.join(' | ') : ''));
    await p.click('nav button[data-t="ct"]'); await p.waitForTimeout(600); nv = await viTriTt('nav');
    kiem(nv && Math.abs(nv.x - nv.dung) < 1 && loi.length === 0, 'chuyển sang tab Lịch: gạch sáng trượt theo' + JSON.stringify(nv));
    // Độ mượt: CPU chậm 4 lần, chỉ dời thanh (không vẽ lại màn), đo khoảng cách giữa các khung hình.
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const fps = await p.evaluate(() => new Promise(r => { const bs = [...document.querySelectorAll('nav > button')].filter(x => x.dataset.t !== 'moi'); const d = []; let t0 = 0, i = 0;
      const doi = setInterval(() => { bs.forEach(x => x.classList.remove('on')); bs[i++ % bs.length].classList.add('on'); }, 200);
      const f = t => { if (t0) d.push(t - t0); t0 = t; if (d.length < 90) requestAnimationFrame(f); else { clearInterval(doi); d.sort((a, b) => a - b); r({ giua: d[d.length >> 1], p95: d[Math.floor(d.length * .95)], cham: d.filter(x => x > 34).length }); } };
      requestAnimationFrame(f); }));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    kiem(fps.giua <= 20 && fps.cham <= 5, `thanh trượt mượt khi CPU chậm 4 lần: khung hình giữa ${fps.giua.toFixed(1)}ms, p95 ${fps.p95.toFixed(1)}ms, ${fps.cham}/90 khung chậm`);
    // Giảm chuyển động: số hiện ngay, không chạy.
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.reload(); await p.waitForTimeout(1200);
    const so2 = await p.evaluate(() => window.SO_KPI);
    kiem(!coSo.length || Object.keys(so2).length === 0, 'người bật giảm chuyển động: số hiện ngay, không chạy từng bước' + JSON.stringify(so2));
    await p.close();
  }
  // 2. Máy đang giữ bản cũ (v210) trong service worker, rồi có bản mới
  let cu = null; try { cu = fs.mkdtempSync(os.tmpdir() + '/v210-'); execSync(`git -C "${root}" archive d3e71d4 | tar -x -C "${cu}"`, { stdio: 'pipe' }) } catch (e) { cu = null }
  if (!cu) console.log('  - bỏ qua phần bản cũ: không lấy được v210 từ git');
  else {
    const moi = fs.mkdtempSync(os.tmpdir() + '/moi-'); execSync(`git -C "${root}" ls-files -z | xargs -0 -I{} cp --parents "{}" "${moi}"`, { cwd: root, stdio: 'pipe', shell: '/bin/bash' });
    for (const f of fs.readdirSync(root).filter(f => /\.min\.(js|css)$/.test(f))) fs.copyFileSync(path.join(root, f), path.join(moi, f));
    const cfg = "window.BV={URL:'https://x.supabase.co',KEY:'k',VAPID:'z'};"; fs.writeFileSync(path.join(cu, 'config.js'), cfg); fs.writeFileSync(path.join(moi, 'config.js'), cfg);
    const sv = http1(cu); await new Promise(r => sv.listen(0, r)); const url = 'http://localhost:' + sv.address().port + '/';
    const ctx = await b.newContext(); await ctx.route('https://x.supabase.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    const p = await ctx.newPage(); const loi = []; p.on('pageerror', e => { if (!/ServiceWorker|sw\.js|supabase/i.test(e.message)) loi.push(e.message.slice(0, 120)) });
    await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(800);
    const coSW = await p.evaluate(() => !!navigator.serviceWorker.controller);
    kiem(coSW, 'máy đang chạy bản cũ v210 có service worker giữ bộ đệm');
    sv.dir = moi; let lan = 0, v = null;
    for (; lan < 3; lan++) { await p.reload().catch(() => {}); await p.waitForTimeout(2500); v = await p.evaluate(() => window.APPV).catch(() => null); if (v === BAN) break }
    kiem(v === BAN, `máy bản cũ nhận bản v${BAN} sau ${lan + 1} lần mở lại (đang chạy: ${v})`);
    kiem(lan + 1 <= 2, 'chỉ cần mở lại tối đa 2 lần');
    const src = await p.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /app\./.test(s))[0] || '');
    kiem(/app\.min\.js\?v=/.test(src), 'đang chạy bản thu gọn đúng phiên bản');
    await p.waitForTimeout(3000); const v2 = await p.evaluate(() => window.APPV).catch(() => null);
    kiem(v2 === BAN, 'không tải lại liên tục sau khi đã nhận bản mới');
    kiem(loi.length === 0, 'không lỗi trang khi chuyển bản' + (loi.length ? ': ' + loi.join(' | ') : ''));
    await ctx.close(); sv.close();
  }
  await b.close(); ket('v212_trinh_duyet');
})().catch(e => { console.error(e); process.exit(1) });

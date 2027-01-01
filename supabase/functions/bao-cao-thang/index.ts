// Báo cáo công tác tháng gửi Công ty (1.1.0), thay lịch chạy ngoài app (anh Linh 01/01/2027: "đưa báo cáo tháng vào app qlhc luôn").
// Lịch chạy pg_cron 08:45 và 09:15 giờ VN mỗi ngày; tới ngày gửi (lib.mjs: ngayGui) mới soạn và gửi, kỳ đã gửi thì bỏ qua.
// Gọi tay (quản trị, Quản trị > Báo cáo): {dry:true} xem trước; {thu:true} gửi thử riêng anh Linh; {force:true} gửi lại kỳ đã gửi.
// Tắt: bi_mat bc_thang_tat='1'. Đổi người nhận: bi_mat bc_thang_to (phải nằm trong danh sách trắng của Apps Script).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { unzipSync, zipSync } from 'npm:fflate@0.8.2';
import { coQuyenAuth, dsCoQuyen } from '../_shared/quyen.ts';
import { dienMau } from '../_shared/dong_bao_cao.mjs';
import { MAU_B64 } from './mau.ts';
import { NGUOI_BCC, NGUOI_NHAN, TIEU_DE_MAIL, denNgayGui, dmy, giaTriMau, homNayVN, lapBaoCao, ngayGui, noiDungMail, tenFile, tinhKy } from './lib.mjs';

const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info, x-push-key', 'Content-Type': 'application/json' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
const b64d = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64e = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: H });
  const url = Deno.env.get('SUPABASE_URL')!;
  const sv = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  // deno-lint-ignore no-explicit-any
  let body: any = {}; try { body = await req.json(); } catch (_) { /* không có body */ }
  const { data: bm } = await sv.from('bi_mat').select('k,v');
  // deno-lint-ignore no-explicit-any
  const cfg: Record<string, string> = Object.fromEntries((bm || []).map((x: any) => [x.k, x.v]));

  let nguon = '';
  const key = req.headers.get('x-push-key');
  if (key && key === cfg.push_key) nguon = 'cron';
  else {
    const uc = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
    const { data: u } = await uc.auth.getUser();
    if (!u?.user || !(await coQuyenAuth(sv, u.user.id, 'quan_tri'))) return out({ loi: 'Không có quyền' }, 403);
    nguon = 'quan tri';
  }

  const dry = !!body.dry, thu = !dry && !!body.thu;
  const homNay = body.ngay && /^\d{4}-\d{2}-\d{2}$/.test(body.ngay) ? body.ngay : homNayVN(new Date());
  const k = tinhKy(homNay, /^\d{4}-\d{2}$/.test(body.ky || '') ? body.ky : '');
  let buoc = 'khởi tạo';
  // deno-lint-ignore no-explicit-any
  const ghiLog = async (ok: boolean, them: any) => {
    try { await sv.from('bc_thang_log').insert({ ky: k.ky, nguon, ok, dry: false, thu, ...them }); } catch (_) { /* bỏ qua */ }
  };
  const baoAdmin = async (tieu: string, noi: string) => {
    try {
      const ad = await dsCoQuyen(sv, 'quan_tri');
      await fetch(url + '/functions/v1/gui-push', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-push-key': cfg.push_key }, body: JSON.stringify({ nguoi: ad, tieu, noi, url: './', tag: 'bc-thang' }) });
    } catch (_) { /* bỏ qua */ }
  };
  try {
    buoc = 'đọc ngày lễ';
    const { data: le, error: eLe } = await sv.from('dm_ngay_le').select('ngay').gte('ngay', k.kh_tu).lte('ngay', k.kh_den);
    if (eLe) throw new Error(eLe.message);
    const ngay = ngayGui(k, new Set((le || []).map((x: { ngay: string }) => x.ngay)));
    buoc = 'đọc nhật ký gửi';
    const { data: daGui } = await sv.from('bc_thang_log').select('luc').eq('ky', k.ky).eq('ok', true).eq('dry', false).eq('thu', false).order('luc', { ascending: false }).limit(1);
    const guiLuc = daGui?.[0]?.luc || null;
    if (nguon === 'cron' && !dry) {
      if (cfg.bc_thang_tat === '1') return out({ ok: true, bo_qua: 'Đang tắt (bi_mat.bc_thang_tat=1)' });
      if (!denNgayGui(homNay, ngay)) return out({ ok: true, bo_qua: 'Chưa tới ngày gửi ' + dmy(ngay) });
    }
    if (!dry && !thu && !body.force && guiLuc) return out({ ok: true, bo_qua: 'Tháng ' + k.thang + '/' + k.nam + ' đã gửi rồi' });

    buoc = 'đọc lịch công tác';
    const lay = async (tu: string, den: string) => {
      const { data, error } = await sv.from('lich_cong_tac').select('ngay,gio_bd,noi_dung,dia_diem').eq('huy', false).eq('rieng_tu', false).gte('ngay', tu).lte('ngay', den).order('ngay').order('gio_bd');
      if (error) throw new Error(error.message);
      return data || [];
    };
    const [lichThang, lichSau] = await Promise.all([lay(k.tu, k.den), lay(k.kh_tu, k.kh_den)]);
    buoc = 'đọc kế hoạch tháng trước';
    const { data: truoc } = await sv.from('bc_thang_log').select('ke_hoach').eq('ky', k.ky_truoc).eq('ok', true).eq('dry', false).eq('thu', false).order('luc', { ascending: false }).limit(1);
    const { data: bo } = await sv.from('bc_thang_bo').select('dong').eq('ky', k.ky);
    const bc = lapBaoCao({ lichThang, lichSau, keHoachTruoc: truoc?.[0]?.ke_hoach || [], daBo: (bo || []).map((x: { dong: string }) => x.dong) });
    const ten = tenFile(k);
    const xem = { ok: true, dry, ky: k, ngay_gui: ngay, da_gui_luc: guiLuc, ten_file: ten, ...bc };
    if (dry) return out(xem);

    buoc = 'lập file Word';
    const zip = unzipSync(b64d(MAU_B64));
    zip['word/document.xml'] = new TextEncoder().encode(dienMau(new TextDecoder().decode(zip['word/document.xml']), giaTriMau(k, homNay), bc.cong_viec, bc.ke_hoach));
    const docx = zipSync(zip, { level: 6 });

    buoc = thu ? 'gửi thử' : 'gửi thư cho Công ty';
    if (!cfg.kh_script_url || !cfg.kh_token) throw new Error('Chưa cấu hình Apps Script (kh_script_url / kh_token)');
    const to = thu ? NGUOI_BCC : (cfg.bc_thang_to || NGUOI_NHAN);
    const res = await fetch(cfg.kh_script_url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify({
      token: cfg.kh_token, action: 'bc_gui', to, bcc: thu ? '' : NGUOI_BCC, reply_to: NGUOI_BCC,
      subject: thu ? TIEU_DE_MAIL + ' (gửi thử)' : TIEU_DE_MAIL, body: noiDungMail(k), filename: thu ? 'GUI THU - ' + ten : ten, b64: b64e(docx),
      mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) });
    const tx = await res.text();
    let r; try { r = JSON.parse(tx); } catch (_) { throw new Error('Apps Script trả lỗi HTTP ' + res.status); }
    if (!r.ok) throw new Error(r.loi || 'Apps Script không gửi được thư');
    await ghiLog(true, { so_viec: bc.cong_viec.length + bc.ke_hoach.length - 1, cong_viec: bc.cong_viec, ke_hoach: bc.ke_hoach, ten_file: ten });
    if (!thu) await baoAdmin('✓ Đã gửi báo cáo tháng cho Công ty', ten.replace('.docx', '') + (r.luu_drive ? '' : ' · (chưa lưu được vào Drive)'));
    return out({ ...xem, da_gui_den: to, thu, luu_drive: !!r.luu_drive });
  } catch (e) {
    const loi = String((e as Error).message || e);
    if (!dry) {
      await ghiLog(false, { loi: (buoc + ': ' + loi).slice(0, 400) });
      if (!thu) await baoAdmin('⚠ Báo cáo tháng chưa gửi được', `Lỗi ở bước "${buoc}": ${loi}. Lịch chạy thử lại lúc 09:15 và các sáng sau tới ngày 15.`.slice(0, 220));
    }
    return out({ ok: false, buoc, loi }, 500);
  }
});

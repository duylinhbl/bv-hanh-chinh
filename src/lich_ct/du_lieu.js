// LỚP DỮ LIỆU — Lịch công tác. Chỉ tệp này hỏi/ghi máy chủ (và bộ nhớ máy) cho màn Lịch công tác.
import { mayChu, lay, baoLui } from '../chung/may_chu.js';
const sb = () => mayChu();
const theoLich = (ds, khoa) => { const r = {}; (ds || []).forEach(x => (r[x.lich_id] = r[x.lich_id] || []).push(x[khoa])); return r; };

// Danh bạ: app đã lưu sẵn trên máy (cùng cột) → không phải hỏi máy chủ. Chưa có thì hỏi.
export function danhBaTrenMay() {
  try { const c = JSON.parse(localStorage.getItem('bv_danhba_v1') || 'null'); return c && c.length ? c : null; } catch (_) { return null; }
}
export async function danhBaMayChu() {
  return lay(await sb().from('danh_ba').select('id,ho_ten,chuc_vu').order('ho_ten')) || [];
}

// Lịch trong khoảng ngày + thành phần + khoa + quyền phát lịch: 1 lượt lich_ct_mo.
// Hàm gộp lỗi thì lùi về cách hỏi lẻ cũ.
export async function lichTrongKhoang(tu, den) {
  try {
    const r = await sb().rpc('lich_ct_mo', { p_tu: tu, p_den: den });
    if (!r.error && r.data && r.data.ev) { const o = r.data; return { quyen: !!o.quyen, ev: o.ev || [], tp: theoLich(o.tp, 'nguoi_id'), tk: theoLich(o.tk, 'khoa_id') }; }
    baoLui('lich_ct_mo', r.error);
  } catch (e) { baoLui('lich_ct_mo', e); }
  const [q, r0] = await Promise.all([sb().rpc('duoc_them_lich_ct'),
    sb().from('lich_cong_tac').select('*').gte('ngay', tu).lte('ngay', den).order('ngay').order('gio_bd')]);
  const ev = lay(r0) || [], ids = ev.map(e => e.id);
  let tp = {}, tk = {};
  if (ids.length) {
    const [a, b] = await Promise.all([sb().from('lich_cong_tac_tp').select('lich_id,nguoi_id').in('lich_id', ids).limit(5000),
      sb().from('lich_cong_tac_khoa').select('lich_id,khoa_id').in('lich_id', ids).limit(5000)]);
    tp = theoLich(lay(a), 'nguoi_id'); tk = theoLich(lay(b), 'khoa_id');
  }
  return { quyen: !!(q && q.data), ev, tp, tk };
}

// Dữ liệu form: khoa, người, lãnh đạo khoa — 1 lượt lich_ct_form (lỗi thì 3 lượt song song).
export async function duLieuForm() {
  try {
    const r = await sb().rpc('lich_ct_form');
    if (!r.error && r.data && r.data.khoa) return r.data;
    baoLui('lich_ct_form', r.error);
  } catch (e) { baoLui('lich_ct_form', e); }
  const [k, n, l] = await Promise.all([sb().rpc('ds_khoa'), sb().rpc('ds_nguoi_truc'), sb().rpc('ds_lanh_dao')]);
  return { khoa: lay(k) || [], nguoi: lay(n) || [], lanh_dao: lay(l) || [] };
}

// Lưu/hủy lịch + nhắn thành phần: 1 hàm phía máy chủ.
export async function luuLich(p) { return lay(await sb().rpc('luu_lich_cong_tac', p)); }
// Xóa hẳn: trả số dòng đã xóa (0 = không phải người tạo, RLS chặn).
export async function xoaLich(id) { return (lay(await sb().from('lich_cong_tac').delete().eq('id', id).select('id')) || []).length; }

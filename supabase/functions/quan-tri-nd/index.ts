// Quản trị người dùng: thêm người, tạo tài khoản cho hồ sơ có sẵn, đặt lại mật khẩu,
// đổi số điện thoại, khoá/mở đăng nhập.
// Ba việc này cần khoá service role nên không làm thẳng từ app được.
// Hồ sơ, chức danh, quyền (2.6.0) app lưu qua hàm máy chủ luu_nguoi_dung (chỉ quản trị).
//
// Mật khẩu tạm do MÁY CHỦ sinh và chỉ trả về đúng một lần cho người quản trị đọc rồi báo lại
// cho nhân viên. Không lưu đâu cả, và người nhận bắt buộc đổi ở lần đăng nhập đầu
// (cờ phai_doi_mat_khau).
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const tra = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

const email = (sdt: string) => sdt.replace(/\D/g, '') + '@bv.local';
// 2.22.0: cùng luật cột nguoi_dung.so_dien_thoai (check ^0[0-9]{9}$).
const SDT_DUNG = /^0\d{9}$/;

// Mật khẩu tạm dễ đọc qua điện thoại: bỏ các ký tự dễ nhìn nhầm (0/O, 1/l/I).
const CHU = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
function matKhauTam(n = 9) {
  const b = new Uint32Array(n);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => CHU[x % CHU.length]).join('');
}

// Cột vai_tro cũ ghi theo chức danh (chỉ để hoàn tác về 2.5.x; quyền thật đọc từ bảng quyền).
const VAI_THEO_CD: Record<string, string> = {
  giam_doc: 'bgd', pho_giam_doc: 'bgd',
  truong_khoa: 'truong_khoa', phu_trach_khoa: 'truong_khoa', pho_khoa: 'truong_khoa',
  truong_phong: 'truong_khoa', phu_trach_phong: 'truong_khoa', pho_phong: 'truong_khoa',
  dieu_duong_truong_khoa: 'truong_khoa', to_truong: 'truong_khoa',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const sv = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // --- người gọi phải là quản trị đang hoạt động ---
  const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  if (!jwt) return tra({ loi: 'Chưa đăng nhập' }, 401);
  const { data: u } = await sv.auth.getUser(jwt);
  if (!u?.user) return tra({ loi: 'Chưa đăng nhập' }, 401);
  const { data: toi } = await sv.from('nguoi_dung')
    .select('id,ho_ten,hoat_dong').eq('auth_id', u.user.id).maybeSingle();
  if (!toi?.hoat_dong) return tra({ loi: 'Chỉ quản trị mới làm được việc này' }, 403);
  // 2.6.0: quyền quản trị đọc từ bảng quyền (chức danh + quyền riêng), không đọc cờ cũ.
  const { data: laQt } = await sv.rpc('co_quyen_cua', { p_nguoi: toi.id, p_quyen: 'quan_tri' });
  if (laQt !== true) return tra({ loi: 'Chỉ quản trị mới làm được việc này' }, 403);

  let b: Record<string, string | boolean | null>;
  try { b = await req.json() } catch { return tra({ loi: 'Dữ liệu gửi lên không đọc được' }, 400) }
  const act = String(b.action || '');

  const ghiNhatKy = (hanh_dong: string, ai: string, id?: string) =>
    sv.from('nhat_ky').insert({
      nguoi_id: toi.id, hanh_dong, doi_tuong: 'nguoi_dung',
      doi_tuong_id: id ?? null, chi_tiet: { ten: ai, boi: toi.ho_ten },
    }).then(() => {}, () => {});   // nhật ký hỏng thì không chặn việc chính

  try {
    // ---------- tạo tài khoản mới ----------
    if (act === 'them') {
      const ho_ten = String(b.ho_ten || '').trim();
      const sdt = String(b.so_dien_thoai || '').replace(/\D/g, '');
      if (ho_ten.length < 2) return tra({ loi: 'Thiếu họ tên' }, 400);
      if (!SDT_DUNG.test(sdt)) return tra({ loi: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' }, 400);

      const { data: trung } = await sv.from('nguoi_dung')
        .select('ho_ten').eq('so_dien_thoai', sdt).maybeSingle();
      if (trung) return tra({ loi: 'Số điện thoại này đã có tài khoản: ' + trung.ho_ten }, 409);

      // 2.6.0: chức danh; bản app cũ còn gửi vai_tro thì đổi sang chức danh tương ứng.
      const CU: Record<string, string> = { bgd: 'pho_giam_doc', truong_khoa: 'truong_khoa' };
      const cd = String(b.chuc_danh_ma || CU[String(b.vai_tro || '')] || 'nhan_vien');
      const { data: cdOk } = await sv.from('dm_chuc_danh').select('ma').eq('ma', cd).maybeSingle();
      if (!cdOk) return tra({ loi: 'Chức danh không hợp lệ' }, 400);

      // v209c: hồ sơ cùng tên đã có sẵn mà CHƯA có tài khoản (nhập từ danh sách nhân sự) thì
      // tạo tài khoản cho hồ sơ đó, đừng sinh thêm người thứ hai trùng tên.
      if (b.van_tao !== true) {
        const { data: cung } = await sv.from('nguoi_dung')
          .select('id,ho_ten').is('auth_id', null).eq('hoat_dong', true).ilike('ho_ten', ho_ten);
        if (cung && cung.length) return tra({ loi: 'Đã có hồ sơ ' + cung[0].ho_ten +
          ' nhưng chưa có tài khoản. Mở hồ sơ đó và bấm "Tạo tài khoản đăng nhập".', ma: 'trung_ten', id: cung[0].id }, 409);
      }

      const mk = matKhauTam();
      const { data: au, error: eAu } = await sv.auth.admin.createUser({
        email: email(sdt), password: mk, email_confirm: true,
      });
      if (eAu || !au?.user) return tra({ loi: 'Không tạo được tài khoản đăng nhập: ' + (eAu?.message || '') }, 400);

      const { data: nd, error: eNd } = await sv.from('nguoi_dung').insert({
        auth_id: au.user.id, ho_ten, so_dien_thoai: sdt,
        khoa_phong_id: b.khoa_phong_id || null,
        chuc_vu: b.chuc_vu || null,
        chuc_danh_ma: cd,
        vai_tro: VAI_THEO_CD[cd] || 'nhan_vien',   // cột cũ ghi theo để hoàn tác được
        phai_doi_mat_khau: true,
      }).select('id').single();
      if (eNd) {   // dọn tài khoản vừa tạo để không còn tài khoản mồ côi
        await sv.auth.admin.deleteUser(au.user.id);
        return tra({ loi: 'Không lưu được hồ sơ: ' + eNd.message }, 400);
      }
      await ghiNhatKy('them_nguoi', ho_ten + ' (' + sdt + ')', nd.id);
      return tra({ ok: true, id: nd.id, mat_khau: mk });
    }

    // ---------- tạo tài khoản cho hồ sơ CÓ SẴN (v209c) ----------
    // Hồ sơ nhập từ danh sách nhân sự chưa có tài khoản đăng nhập (kiem_thu_pq P4 báo đỏ).
    // Trước đây phải chạy hàm SQL tao_tai_khoan bằng tay.
    if (act === 'tao_tk') {
      const { data: ng } = await sv.from('nguoi_dung')
        .select('id,ho_ten,auth_id,so_dien_thoai,hoat_dong').eq('id', b.nguoi_id as string).maybeSingle();
      if (!ng) return tra({ loi: 'Không tìm thấy người này' }, 404);
      if (ng.auth_id) return tra({ loi: 'Người này đã có tài khoản, dùng "Đặt lại mật khẩu"' }, 409);
      if (!ng.hoat_dong) return tra({ loi: 'Tài khoản đang khoá, mở lại trước' }, 400);
      const sdt = String(ng.so_dien_thoai || '').replace(/\D/g, '');
      if (!SDT_DUNG.test(sdt)) return tra({ loi: 'Nhập số điện thoại cho người này trước (bấm Đổi số)' }, 400);

      const mk = matKhauTam();
      const { data: au, error: eAu } = await sv.auth.admin.createUser({
        email: email(sdt), password: mk, email_confirm: true,
      });
      if (eAu || !au?.user) return tra({ loi: 'Không tạo được tài khoản đăng nhập: ' + (eAu?.message || '') }, 400);
      // auth_id is null: hai quản trị bấm cùng lúc thì chỉ một lần gắn được.
      const { data: gan, error: eG } = await sv.from('nguoi_dung')
        .update({ auth_id: au.user.id, phai_doi_mat_khau: true })
        .eq('id', ng.id).is('auth_id', null).select('id');
      if (eG || !gan?.length) {
        await sv.auth.admin.deleteUser(au.user.id);
        return tra({ loi: 'Không gắn được tài khoản vào hồ sơ: ' + (eG?.message || 'đã có người tạo trước') }, 409);
      }
      await ghiNhatKy('tao_tai_khoan', ng.ho_ten + ' (' + sdt + ')', ng.id);
      return tra({ ok: true, mat_khau: mk });
    }

    // ---------- đặt lại mật khẩu ----------
    if (act === 'mat_khau') {
      const { data: ng } = await sv.from('nguoi_dung')
        .select('id,ho_ten,auth_id').eq('id', b.nguoi_id as string).maybeSingle();
      if (!ng?.auth_id) return tra({ loi: 'Người này chưa có tài khoản đăng nhập' }, 404);

      const mk = matKhauTam();
      const { error } = await sv.auth.admin.updateUserById(ng.auth_id, { password: mk });
      if (error) return tra({ loi: 'Không đặt lại được mật khẩu: ' + error.message }, 400);
      await sv.from('nguoi_dung').update({ phai_doi_mat_khau: true }).eq('id', ng.id);
      await ghiNhatKy('dat_lai_mat_khau', ng.ho_ten, ng.id);
      return tra({ ok: true, mat_khau: mk });
    }

    // ---------- đổi số điện thoại ----------
    // Số điện thoại cũng LÀ tên đăng nhập (<sđt>@bv.local), nên phải đổi ở cả hai nơi;
    // sửa mỗi hồ sơ thì người ta vẫn đăng nhập bằng số cũ, danh bạ một đằng đăng nhập một nẻo.
    if (act === 'doi_sdt') {
      const sdt = String(b.so_dien_thoai || '').replace(/\D/g, '');
      if (!SDT_DUNG.test(sdt)) return tra({ loi: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' }, 400);
      const { data: ng } = await sv.from('nguoi_dung')
        .select('id,ho_ten,auth_id,so_dien_thoai').eq('id', b.nguoi_id as string).maybeSingle();
      if (!ng) return tra({ loi: 'Không tìm thấy người này' }, 404);
      if (ng.so_dien_thoai === sdt) return tra({ loi: 'Số mới trùng số đang dùng' }, 400);

      const { data: trung } = await sv.from('nguoi_dung')
        .select('ho_ten').eq('so_dien_thoai', sdt).maybeSingle();
      if (trung) return tra({ loi: 'Số này đã có tài khoản: ' + trung.ho_ten }, 409);

      // Đổi tên đăng nhập TRƯỚC: hỏng thì hồ sơ chưa đụng tới, số cũ vẫn đăng nhập được.
      if (ng.auth_id) {
        const { error } = await sv.auth.admin.updateUserById(ng.auth_id, { email: email(sdt), email_confirm: true });
        if (error) return tra({ loi: 'Không đổi được tên đăng nhập: ' + error.message }, 400);
      }
      const { error: eHs } = await sv.from('nguoi_dung').update({ so_dien_thoai: sdt }).eq('id', ng.id);
      if (eHs) {   // trả tên đăng nhập về số cũ, không để hai nơi lệch nhau
        if (ng.auth_id) {
          await sv.auth.admin.updateUserById(ng.auth_id, { email: email(ng.so_dien_thoai), email_confirm: true });
        }
        return tra({ loi: 'Không lưu được hồ sơ: ' + eHs.message }, 400);
      }
      await ghiNhatKy('doi_so_dien_thoai', ng.ho_ten + ': ' + ng.so_dien_thoai + ' → ' + sdt, ng.id);
      return tra({ ok: true, so_dien_thoai: sdt, co_tk: !!ng.auth_id });
    }

    // ---------- khoá / mở tài khoản ----------
    if (act === 'khoa') {
      const khoa = b.khoa === true;
      const { data: ng } = await sv.from('nguoi_dung')
        .select('id,ho_ten,auth_id').eq('id', b.nguoi_id as string).maybeSingle();
      if (!ng) return tra({ loi: 'Không tìm thấy người này' }, 404);
      if (khoa && ng.id === toi.id) return tra({ loi: 'Không khoá được tài khoản của chính mình' }, 400);

      // Cờ hoat_dong đi trước: trigger chan_mat_quan_tri sẽ chặn nếu đây là quản trị cuối cùng.
      const { error } = await sv.from('nguoi_dung').update({ hoat_dong: !khoa }).eq('id', ng.id);
      if (error) return tra({ loi: error.message }, 400);
      if (ng.auth_id) {
        await sv.auth.admin.updateUserById(ng.auth_id, { ban_duration: khoa ? '876000h' : 'none' });
      }
      await ghiNhatKy(khoa ? 'khoa_tai_khoan' : 'mo_tai_khoan', ng.ho_ten, ng.id);
      return tra({ ok: true });
    }

    return tra({ loi: 'Không hiểu yêu cầu' }, 400);
  } catch (e) {
    return tra({ loi: 'Lỗi máy chủ: ' + (e instanceof Error ? e.message : String(e)) }, 500);
  }
});

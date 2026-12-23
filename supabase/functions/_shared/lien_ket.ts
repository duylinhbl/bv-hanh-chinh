// Liên kết ký tệp trong kho (Storage) để bên ngoài mở được: trình duyệt của người dùng, Apps Script đẩy Drive.
// Từ 17/12 app chạy trên máy chủ riêng: SUPABASE_URL của functions là địa chỉ trong mạng docker
// (http://api-gw:8000), bên ngoài không phân giải được (lỗi "Lỗi DNS" khi tải hồ sơ chi lên Drive, 23/12).
// Mọi liên kết ký trả ra ngoài phải đi qua kyTep để đổi gốc sang SUPABASE_PUBLIC_URL (địa chỉ công khai).
// Trên Supabase cloud không có SUPABASE_PUBLIC_URL: SUPABASE_URL đã là địa chỉ công khai, giữ nguyên.

const boGach = (s: string) => String(s || '').replace(/\/+$/, '');

// Đổi phần gốc (trong) của liên kết sang gốc công khai (ngoai). Không khớp gốc trong thì để nguyên.
export function doiGocCongKhai(lienKet: string, trong: string, ngoai: string): string {
  const t = boGach(trong), n = boGach(ngoai);
  if (!lienKet || !t || !n || t === n) return lienKet;
  return lienKet.startsWith(t + '/') ? n + lienKet.slice(t.length) : lienKet;
}

// sv: client service role; kho: tên bucket; giay: hạn liên kết; tuyChon: { download } như createSignedUrl.
export async function kyTep(sv: any, kho: string, duongDan: string, giay = 3600, tuyChon?: { download?: string | boolean }): Promise<{ url: string | null; loi: string }> {
  const { data, error } = await sv.storage.from(kho).createSignedUrl(duongDan, giay, tuyChon);
  if (error || !data?.signedUrl) return { url: null, loi: error?.message || 'Không tạo được liên kết tệp' };
  const env = (globalThis as any).Deno?.env;
  const trong = env?.get('SUPABASE_URL') || '', ngoai = env?.get('SUPABASE_PUBLIC_URL') || '';
  return { url: doiGocCongKhai(data.signedUrl, trong, ngoai), loi: '' };
}

// 3.0.0: quyền một nguồn. Chức năng nền hỏi quyền qua hàm CSDL (chức danh + cấp thêm − thu lại),
// không đọc cột cũ trên nguoi_dung (la_quan_tri... đã xoá).
// sv: kết nối bằng quyền máy chủ (service_role).

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MayChu = any;

// Người đăng nhập (auth id) có quyền ma không.
export async function coQuyenAuth(sv: MayChu, authId: string, ma: string): Promise<boolean> {
  if (!authId) return false;
  const { data: nd } = await sv.from('nguoi_dung').select('id').eq('auth_id', authId).eq('hoat_dong', true).maybeSingle();
  if (!nd?.id) return false;
  const { data, error } = await sv.rpc('co_quyen_cua', { p_nguoi: nd.id, p_quyen: ma, p_khoa: null });
  return !error && data === true;
}

// Mã người dùng đang có quyền ma (để gửi thông báo).
export async function dsCoQuyen(sv: MayChu, ma: string): Promise<string[]> {
  const { data, error } = await sv.rpc('ds_co_quyen', { p_quyen: ma });
  return !error && Array.isArray(data) ? data as string[] : [];
}

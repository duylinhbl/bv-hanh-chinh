"""2.19.1: nhận ra văn bản lịch tuần của Công ty, đọc tuần ở đầu tệp PDF. Tệp mẫu tự soạn, chữ giả."""
import os, sys, shutil
D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(D, "..", "tools", "ioffice"))
import lich_cong_ty as L, lay_van_ban
loi = 0
def ok(dk, ten):
    global loi
    print(("  ✓ " if dk else "  ✗ ") + ten); loi += 0 if dk else 1
ok(L.la_lich("Lịch làm việc của Ban lãnh đạo Công ty tuần 52") and L.la_lich("V/v chương trình công tác tháng 1") and not L.la_lich("Kế hoạch kiểm kê"), "nhận ra văn bản lịch")
t = L.doc_tuan("LỊCH LÀM VIỆC\n(Từ ngày 21/12/2026 đến ngày\n25/12/2026)")
ok(t and str(t[0]) == "2026-12-21" and str(t[1]) == "2026-12-25", "đọc tuần, dòng ngày xuống hàng vẫn đọc được")
ok(L.doc_tuan("Từ ngày 21/12/2026 đến 25/12/2026") is not None and L.doc_tuan("Từ ngày 31/02/2026 đến 05/03/2026") is None
   and L.doc_tuan("Từ ngày 01/12/2026 đến 31/12/2026") is None and L.doc_tuan("Thông báo") is None, "ngày sai, quá 2 tuần, không có dòng tuần: bỏ qua")
if shutil.which("pdftotext"):
    r = L.doc_lich(open(os.path.join(D, "mau_lich_3trang.pdf"), "rb").read())
    ok(r == {"tu_ngay": "2026-12-21", "den_ngay": "2026-12-25"}, "đọc tuần trên tệp PDF mẫu")
    class App:
        def __init__(s): s.ghi = []
        def lich_can_doc(s, so): return [{"id": "v1", "tep": [{"id": 7, "file_path": "v1/7.doc", "xem_path": None}, {"id": 8, "file_path": "v1/8.pdf", "xem_path": "v1/8.pdf"}]},
                                          {"id": "v2", "tep": [{"id": 9, "file_path": "v2/9.pdf", "xem_path": None}]}]
        def tai_ve(s, p): return open(os.path.join(D, "mau_lich.pdf" if p.startswith("v1") else "mau_quet.pdf"), "rb").read()
        def lich_ghi(s, v, l): s.ghi.append((v, l))
    a = App()
    ok(lay_van_ban.tach_lich(a, {}) == 1 and a.ghi == [("v1", {"tu_ngay": "2026-12-21", "den_ngay": "2026-12-25", "tep_id": 8})],
       "công cụ máy chủ ghi tuần kèm tệp PDF để hiện; tệp không đọc được tuần thì bỏ qua")
else:
    print("  (bỏ qua thử tệp PDF: máy không có pdftotext)")
src = open(os.path.join(D, "..", "tools", "ioffice", "lich_cong_ty.py"), encoding="utf-8").read()
ok("urllib" not in src and "qlhc" not in src and "svg" not in src, "chỉ đọc dòng tuần, không tách bảng, không gọi mạng, CSDL")
print("ioffice_lich: " + ("ĐẠT" if not loi else "%d LỖI" % loi))
sys.exit(1 if loi else 0)

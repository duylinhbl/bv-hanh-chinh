"""2.19.0: tách lịch làm việc tuần của Công ty (PDF) thành mục theo ngày. Tệp mẫu tự soạn, chữ giả."""
import os, sys, collections, datetime
D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(D, "..", "tools", "ioffice"))
import lich_cong_ty as L, lay_van_ban
loi = 0
def ok(dk, ten):
    global loi
    print(("  ✓ " if dk else "  ✗ ") + ten); loi += 0 if dk else 1
ok(L.la_lich("Lịch làm việc của Ban lãnh đạo Công ty tuần 52") and L.la_lich("V/v chương trình công tác tháng 1") and not L.la_lich("Kế hoạch kiểm kê"), "nhận ra văn bản lịch")
import shutil
if shutil.which("pdftotext") and shutil.which("pdftocairo"):
    r = L.doc_lich(open(os.path.join(D, "mau_lich.pdf"), "rb").read())
    ok(r and r["tu_ngay"] == datetime.date(2026, 12, 21) and r["den_ngay"] == datetime.date(2026, 12, 25) and r["cach"] == "ke_bang", "đọc tuần từ ngày đến ngày, theo đường kẻ bảng")
    dem = collections.Counter(str(m["ngay"]) + " " + m["thu"] + (" " + m["ghi_chu_ngay"] if m["ghi_chu_ngay"] else "") for m in r["muc"])
    ok(dem == {"2026-12-21 Thứ hai": 3, "2026-12-22 Thứ ba": 2, "2026-12-22 Thứ ba BS": 1, "2026-12-23 Thứ tư": 2}, "ô ngày gộp nhiều dòng: mục đúng ngày, ô bổ sung (BS)")
    m = r["muc"][1]
    ok(m["gio"] == "13:30" and m["noi_dung"].startswith("Làm việc với Bệnh viện") and m["thanh_phan"].startswith("Ô.Hải") and m["dia_diem"] == "Hội trường Bệnh viện.",
       "tách giờ, nội dung, thành phần, địa điểm")
    r3 = L.doc_lich(open(os.path.join(D, "mau_lich_3trang.pdf"), "rb").read())
    dem3 = collections.Counter(str(m["ngay"]) for m in r3["muc"])
    ok(dem3["2026-12-24"] == 12 and dem3["2026-12-25"] == 2 and all(m["dia_diem"] for m in r3["muc"] if m["ngay"] == datetime.date(2026, 12, 24)),
       "lịch qua 3 trang: ô ngày, mục bị cắt qua trang nối đúng")
    class App:
        def __init__(s): s.ghi = []
        def lich_can_doc(s, so): return [{"id": "v1", "tep": [{"file_path": "v1/1.pdf", "xem_path": "v1/1.pdf"}]}]
        def tai_ve(s, p): return open(os.path.join(D, "mau_lich.pdf"), "rb").read()
        def lich_ghi(s, v, l): s.ghi.append((v, l))
    a = App()
    ok(lay_van_ban.tach_lich(a, {}) == 1 and a.ghi[0][1]["tu_ngay"] == "2026-12-21" and len(a.ghi[0][1]["muc"]) == 8 and a.ghi[0][1]["muc"][0]["ngay"] == "2026-12-21",
       "công cụ máy chủ tách lịch chưa tách, gửi ngày dạng YYYY-MM-DD")
else:
    print("  (bỏ qua thử tách lịch: máy không có pdftotext, pdftocairo)")
src = open(os.path.join(D, "..", "tools", "ioffice", "lich_cong_ty.py"), encoding="utf-8").read()
ok("urllib" not in src and "qlhc" not in src, "tách lịch không gọi mạng, không gọi CSDL")
print("ioffice_lich: " + ("ĐẠT" if not loi else "%d LỖI" % loi))
sys.exit(1 if loi else 0)

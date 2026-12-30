"""Kiểm luồng lay_van_ban.py với trang tập đoàn giả và app giả (không mạng). Chạy: python3 -I tests/ioffice_dieu_phoi.test.py"""
import sys, os, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "ioffice"))
import lay_van_ban as lv, ioffice_doc, qlhc_ghi

P = ioffice_doc.P
def dong(ma, ngay, tep=True, chu_tep=None):
    return {"id": ma, "summarycontent": "Công văn số %s/X v/v mẫu %s" % (ma, ma), "issuedate": ngay, "emergency": "", "assignInfo": "",
            "fileInfo": chu_tep if chu_tep is not None else ("<a href=\"/g?p_p_resource_id=ViewPDFMozillaController&amp;%sdocumentattachid=%s9\">t%s.pdf</a>" % (P, ma, ma) if tep else "")}

TRANG = [[dong(1, "20/12/2026"), dong(2, "10/12/2026", chu_tep="1 tệp"), dong(3, "02/12/2026", tep=False)],
         [dong(4, "28/11/2026"), dong(5, "20/11/2026")], [dong(6, "01/11/2026")]]
goi = {"trang": 0, "ct": [], "tai": []}

class IoGia:
    def __init__(self, tk, mk): assert tk == "tk" and mk == "mk"
    def dang_nhap(self): pass
    def doc_trang(self, nguon, bat_dau, so_dong):
        goi["trang"] += 1
        return 8, TRANG[bat_dau // so_dong]
    def doc_chi_tiet(self, ma, ct):
        goi["ct"].append(ma)
        return "<a href=\"/g?p_p_resource_id=ViewPDFMozillaController&amp;%sdocumentattachid=%s9\">t%s.docx</a>" % (P, ma, ma)
    def tai_tep(self, url):
        goi["tai"].append(url)
        if "documentattachid=19" in url: raise ioffice_doc.LoiIoffice("hỏng thử")
        return b"%PDF-1.4 ...", ("CV goc so " + url[-3:] + ".pdf" if "documentattachid=29" not in url else None)

nhan, xong, log, len_kho, da_loc = [], [], [], [], {}
class AppGia:
    def __init__(self, url, khoa): pass
    def nhan(self, nguon, ds):
        nhan.extend(ds)
        cho_loc = [{"id": "vb" + v["ma_nguon"], "ma_nguon": v["ma_nguon"], "tep_xong": v["ma_nguon"] != "1",   # tệp của văn bản 1 tải lỗi
                    "tep": [{"id": x[0], "file_path": x[1], "file_ten": "t"} for x in xong if x[1] and x[1].startswith("vb" + v["ma_nguon"] + "9/")]}
                   for v in nhan[:3] if "vb" + v["ma_nguon"] not in da_loc]
        return {"moi": len(ds), "cho_loc": cho_loc, "tep": [{"id": i + 1, "van_ban_den_id": "vb" + t["ma_nguon"], "ma_nguon": t["ma_nguon"], "file_ten": t["file_ten"],
                                         "ma_nguon_vb": v["ma_nguon"], "ma_nguon_ct": None} for i, v in enumerate(nhan[:3]) for t in v["tep"]
                         if not any(x[0] == i + 1 and x[1] for x in xong)]}
    def tep_xong(self, tep, duong, kt, loi, ten=None, xem=None): xong.append((tep, duong, loi, ten, xem))
    def tep_can_xem(self, so): return []
    def lich_can_doc(self, so): return []
    def lich_ghi(self, vbd, lich): self.lich = (vbd, lich)
    def tep_xem(self, *a): pass
    def ghi_log(self, *a): log.append(a)
    def loc(self, nguon, ds):
        for x in ds: da_loc[x["id"]] = x["loc"]
        return {"moi": sum(1 for x in ds if x["loc"] != "khong_dinh"), "khong_lq": sum(1 for x in ds if x["loc"] == "khong_dinh")}
    def tai_ve(self, p): return b"%PDF-cu"
    def tai_len(self, duong, b, loai): len_kho.append((duong, loai))

loi = 0
def ok(dk, ten):
    global loi
    print(("  ✓ " if dk else "  ✗ ") + ten); loi += 0 if dk else 1

d = tempfile.mkdtemp()
open(os.path.join(d, "bi-mat.env"), "w").write("IOFFICE_TK=tk\nIOFFICE_MK=mk\n")
open(os.path.join(d, "qlhc.env"), "w").write("QLHC_URL=http://x\nQLHC_KHOA=k\n")
lv.THU_MUC, lv.SO_DONG = d, 3
ioffice_doc.PhienIoffice, qlhc_ghi.QLHC = IoGia, AppGia
lv.chay()
ok(goi["trang"] == 2, "dừng khi cả trang là văn bản cũ (đọc 2 trang)")
ok([v["ma_nguon"] for v in nhan] == ["1", "2", "3"], "chỉ gửi văn bản từ 01/12/2026")
ok(goi["ct"] == ["2"], "chỉ mở chi tiết văn bản có tệp mà danh sách không có mã tệp")
ok(all("url" not in t for v in nhan for t in v["tep"]), "không gửi địa chỉ tải lên app")
ok([x[2] is None for x in xong] == [False, True] and xong[0][2].startswith("LoiIoffice"), "tệp lỗi ghi lỗi, tệp tốt ghi đường dẫn")
ok(len_kho[:1] == [("vb29/2.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")] and all(x[0].endswith(".xem.pdf") for x in len_kho[1:]), "tệp đưa vào kho theo văn bản/tệp.đuôi")
ok(log and log[-1][:4] == ("vrg_noi_bo", 5, 3, 1), "ghi nhật ký lần lấy: đọc 5, mới 3, tải 1")
ok(da_loc.get("vb2") == "khong_doc" and da_loc.get("vb3") == "khong_doc" and "vb1" not in da_loc,
   "lọc văn bản đủ tệp (không đọc được chữ thì vào thẻ Khác); văn bản còn tệp lỗi chờ lần sau")
goi["ct"].clear(); lv.chay()
ok(goi["ct"] == [], "lần sau không mở lại chi tiết đã mở")
print("ioffice_dieu_phoi: " + ("ĐẠT" if not loi else "%d LỖI" % loi))
sys.exit(1 if loi else 0)

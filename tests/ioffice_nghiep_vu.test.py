"""Kiểm lớp nghiệp vụ của công cụ lấy văn bản iOffice (dữ liệu giả, không có nội dung thật). Chạy: python3 -I tests/ioffice_nghiep_vu.test.py"""
import sys, os, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "ioffice"))
import nghiep_vu as nv

loi = 0
def ok(dk, ten):
    global loi
    print(("  ✓ " if dk else "  ✗ ") + ten)
    loi += 0 if dk else 1

P = "_ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1_"
dong = {"id": 9, "stt": 1, "summarycontent": "<a href='x?%sdocumentoutgoingId=1001&amp;%sdocumentoutgoingdetailId=2002'>Công văn số 12/CSDT-TCHC v/v mẫu thử ABC</a>" % (P, P),
        "booknumber": "", "issuedate": "05/12/2026", "issueorganizationname": "Đơn vị A", "writername": "Phòng B",
        "emergency": "Khẩn", "assignInfo": "Văn thư 06/12/2026 08:15",
        "fileInfo": "<a href=\"/group/x?p_p_resource_id=ViewPDFMozillaController&amp;%sdocumentattachid=777\">mau.pdf</a>" % P}
v = nv.thanh_van_ban(dong)
ok(v["ma_nguon"] == "1001" and v["ma_nguon_ct"] == "2002", "mã văn bản và mã bản gửi lấy trong liên kết")
ok((v["hinh_thuc"], v["so_ky_hieu"], v["trich_yeu"]) == ("Công văn", "12/CSDT-TCHC", "Mẫu thử ABC"), "tách hình thức, số ký hiệu, trích yếu")
ok(v["ngay_ban_hanh"] == "2026-12-05" and v["chuyen_den_luc"] == "2026-12-06T08:15:00+07:00", "ngày ban hành, lúc chuyển đến")
ok(v["do_khan"] == "khan" and nv.do_khan("Hỏa tốc") == "hoa_toc" and nv.do_khan("") == "thuong", "độ khẩn")
ok(len(v["tep"]) == 1 and v["tep"][0]["ma_nguon"] == "777" and v["tep"][0]["file_ten"] == "mau.pdf" and "documentattachid=777" in v["tep"][0]["url"], "tệp: mã, tên, địa chỉ tải")
ok(nv.thanh_van_ban({"id": None, "summarycontent": "x"}) is None and nv.thanh_van_ban({"id": 5, "summarycontent": ""}) is None, "thiếu mã hoặc trích yếu thì bỏ")
ok(nv.tach_trich_yeu("Mẫu không theo dạng") == (None, None, "Mẫu không theo dạng"), "trích yếu không theo dạng giữ nguyên")
tu = datetime.date(2026, 12, 1)
cu = dict(v, ngay_ban_hanh="2026-11-20", chuyen_den_luc="2026-11-21T08:00:00+07:00")
ok(nv.tu_ngay_tro_ve(v, tu) and not nv.tu_ngay_tro_ve(cu, tu), "lọc từ 01/12/2026")
ok(nv.tu_ngay_tro_ve(dict(cu, chuyen_den_luc="2026-12-02T08:00:00+07:00"), tu), "ban hành trước nhưng chuyển đến sau 01/12 vẫn lấy")
ok(nv.het_trang_moi([cu, cu], tu) and not nv.het_trang_moi([cu, v], tu) and not nv.het_trang_moi([], tu), "dừng đọc khi cả trang là văn bản cũ")
ok(nv.co_tep_khong_ma("Có 2 tệp") and not nv.co_tep_khong_ma("") and not nv.co_tep_khong_ma(dong["fileInfo"]), "ô tệp có chữ mà không có mã")
ok(nv.duoi_tep("a.PDF", b"") == "pdf" and nv.duoi_tep("tep-1", b"%PDF-1.4") == "pdf" and nv.duoi_tep("tep-1", b"\xd0\xcf\x11\xe0") == "doc", "đuôi tệp theo tên, theo byte đầu")
ok(nv.doc_ngay("31/02/2026") is None and nv.doc_ngay("2026-12-09") == datetime.date(2026, 12, 9), "ngày sai thì bỏ")
m = nv.che_mau({"a": "Công văn 12", "b": None})
ok(m["a"] == "xxxx xxx 12" and m["b"] is None, "in mẫu che hết chữ")
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "ioffice", "nghiep_vu.py"), encoding="utf-8").read()
ok("urllib" not in src and "http.cookiejar" not in src, "lớp nghiệp vụ không gọi mạng")
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "ioffice", "lay_van_ban.py"), encoding="utf-8").read()
ok("urllib" not in src and "print(bm" not in src and "MK\"])" not in src.replace('bm["IOFFICE_MK"])', ''), "tệp điều phối không gọi mạng trực tiếp, không in mật khẩu")
print("ioffice_nghiep_vu: " + ("ĐẠT" if not loi else "%d LỖI" % loi))
sys.exit(1 if loi else 0)

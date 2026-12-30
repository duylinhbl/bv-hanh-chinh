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
ok(nv.tach_trich_yeu("Thông báo số 2217/TB-CSDT v/v triển khai khóa sổ năm 2026 1 tệp đính kèm 2217 - Thông báo v.v triển kha...")[2] == "Triển khai khóa sổ năm 2026",
   "bỏ phần '1 tệp đính kèm …' dính cuối trích yếu")
ok(nv.tach_trich_yeu("Công văn số 5/X v/v mẫu<div>2 tệp đính kèm</div><a>a.pdf</a>")[2] == "Mẫu", "bỏ khối tệp đính kèm trong ô trích yếu")
t2 = nv.tep_trong('<a title="2217 - Thong bao trien khai.pdf" href="/g?p_p_resource_id=ViewPDFMozillaController&amp;x_documentattachid=877044">2217 - Thông báo v.v triển kha...</a>')
ok(t2[0]["file_ten"] == "2217 - Thong bao trien khai.pdf" and t2[0]["url"], "tên tệp lấy từ title của liên kết")
t3 = nv.tep_trong('<a href="javascript:xem(1)" data-x="documentattachid=5">2217 - Thông báo v.v triển kha...</a>')
ok(t3[0]["file_ten"].endswith("...") and t3[0]["url"] is None, "liên kết không có địa chỉ tải: giữ tên cắt, chờ tên gốc khi tải")
ok(nv.ten_tep("CV goc.pdf", "tep-1", b"") == "CV goc.pdf" and nv.ten_tep(None, "2217 - Thông báo v.v triển kha...", b"%PDF") == "2217 - Thông báo v.v triển kha.pdf", "ưu tiên tên gốc khi tải; tên bị cắt thì bỏ dấu ...")
ok(nv.ten_tep(None, "tep-9", b"\xd0\xcf\x11\xe0") == "tep-9.doc" and nv.ten_tep(None, "Bao cao.docx", b"PK") == "Bao cao.docx", "không có tên gốc: dùng tên trong trang hoặc tep-mã kèm đuôi")
P2 = "_ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1_"
fi = ("<span class='number-of-file'> 2 tệp </span> <span class='first-file'> <a class='downfile2' onclick=\"openViewFileMozilla2('https://qlvbcs.vrg.vn/group/onedoor/quan-ly-ho-so?p_p_id=x&p_p_lifecycle=2&p_p_resource_id=ViewPDFMozillaController&%sdocumentattachid=877044&%sdocumentdetailid=5284738')\"> <img src='/dms-portlet/images/pdf.16.png' /> 2217 - Thông báo v.v triển kha... </a> </span>"
      " <div class='div-other-file'> <a class='downfile2' href=\"https://qlvbcs.vrg.vn/group/onedoor/quan-ly-ho-so?p_p_resource_id=ViewPDFMozillaController&amp;%sdocumentattachid=877045\"> Phu luc.xlsx </a></div>") % (P2, P2, P2)
t4 = nv.tep_trong(fi)
ok(len(t4) == 2 and t4[0]["ma_nguon"] == "877044" and "documentattachid=877044" in (t4[0]["url"] or "") and t4[0]["url"].startswith("https://qlvbcs.vrg.vn/")
   and t4[1]["url"] and t4[1]["file_ten"] == "Phu luc.xlsx", "tệp đầu nằm trong openViewFileMozilla2, tệp sau trong href: đều có địa chỉ tải")
import ioffice_doc as iod
ok(iod.ten_trong_dau("attachment; filename*=UTF-8''2217%20-%20Th%C3%B4ng%20b%C3%A1o.pdf") == "2217 - Thông báo.pdf", "tên gốc theo filename*=UTF-8")
ok(iod.ten_trong_dau('attachment; filename="' + "Thông báo.doc".encode("utf-8").decode("latin-1") + '"') == "Thông báo.doc", "tên gốc gửi UTF-8 dưới dạng latin-1")
ok(hasattr(iod.PhienIoffice, "ten_muc") and hasattr(iod.PhienIoffice, "tai_tep"), "ten_muc, tai_tep là hàm của phiên đọc")
ok(iod.ten_trong_dau(None) is None and iod.ten_trong_dau("inline") is None, "không có tên thì None")
# Lọc theo Nơi nhận (2.18.1)
CHU = lambda nn: "CÔNG TY\nCông văn về việc thử\n" + "Nội dung dài " * 10 + "\nNơi nhận:\n" + nn + "\n- Lưu: VT.\n\n\n\nKT. TỔNG GIÁM ĐỐC"
ok(nv.loc_van_ban([CHU("- Bệnh viện ĐK Cao su Dầu Tiếng;\n- Phòng TCKT;")])[0] == "dinh", "Nơi nhận có Bệnh viện: dính")
ok(nv.loc_van_ban([CHU("- BV Cao su Dầu Tiếng;")])[0] == "dinh" and nv.loc_van_ban([CHU("- Các đơn vị trực thuộc;")])[0] == "chung", "BV: dính; các đơn vị trực thuộc: gửi chung (3.1.0)")
ok(nv.loc_van_ban([CHU("- Các đơn vị trực thuộc;"), CHU("- Bệnh viện ĐK Cao su;")])[0] == "dinh", "gửi chung nhưng tệp khác ghi tên bệnh viện: dính")
ok(nv.loc_van_ban(["Néi dung " * 10 + "\nN¬i nhËn:\n- C¸c ®¬n vÞ trùc thuéc;\n- L­u VT"])[0] == "chung", "phông TCVN3: gửi chung")
k = nv.loc_van_ban([CHU("- Nông trường Long Hòa;\n- Phòng Kỹ thuật;")])
ok(k[0] == "khong_dinh" and "Long Hòa" in k[1], "Nơi nhận không có bệnh viện: không liên quan, giữ đoạn Nơi nhận")
ok(nv.loc_van_ban([None])[0] == "khong_doc" and nv.loc_van_ban(["Phụ lục không có nơi nhận " * 5])[0] == "khong_doc" and nv.loc_van_ban([])[0] == "khong_doc",
   "không đọc được hoặc không có Nơi nhận: vẫn vào Mới")
ok(nv.loc_van_ban([CHU("- Phòng KT;"), CHU("- Bệnh viện;")])[0] == "dinh", "nhiều tệp: một tệp dính là dính")
ok(nv.loc_van_ban(["Bệnh viện được nhắc trong nội dung " * 3 + CHU("- Nông trường A;")])[0] == "khong_dinh", "chỉ xét mục Nơi nhận, không xét nội dung")
ok(nv.loc_van_ban(["Néi dung " * 10 + "\nN¬i nhËn:\n- BÖnh viÖn §K Cao su;\n- L­u VT"])[0] == "dinh", "phông TCVN3 (.VnTime): đọc được Nơi nhận, Bệnh viện")
ok(nv.loc_van_ban(["Noäi dung " * 10 + "\nNôi nhaän:\n- Noâng tröôøng A;"])[0] == "khong_dinh", "phông VNI: đọc được Nơi nhận")
import zipfile as _z, io as _io, doc_tep
_b = _io.BytesIO(); _f = _z.ZipFile(_b, "w"); _f.writestr("word/document.xml", "<w:document><w:body>" + "".join("<w:p><w:r><w:t>%s</w:t></w:r></w:p>" % x for x in CHU("- Bệnh viện;").split("\n")) + "</w:body></w:document>"); _f.close()
ok(nv.loc_van_ban([doc_tep.chu(_b.getvalue(), "docx")])[0] == "dinh", "đọc chữ tệp .docx")
ok(doc_tep.chu(b"\x89PNG....", "png") is None, "ảnh, định dạng khác: không đọc được")
import shutil as _sh
if _sh.which("soffice") and _sh.which("pdftotext"):
    _doc = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mau_noi_nhan.doc"), "rb").read()   # Word 97 tự soạn, chữ giả
    _pdf = doc_tep.sang_pdf(_doc, "doc")
    ok(_pdf and _pdf[:5] == b"%PDF-" and nv.loc_van_ban([doc_tep.chu(_pdf, "pdf")])[0] == "dinh", "Word đời cũ (.doc): đổi sang PDF để xem, đọc được Nơi nhận có Bệnh viện")
else:
    print("  (bỏ qua thử đổi Word cũ sang PDF: máy không có soffice hoặc pdftotext)")
# 2.18.3: chữ nhận dạng từ ảnh quét sai dấu; "nơi nhận" giữa câu không phải mục Nơi nhận.
ok(nv.loc_van_ban(["Nội dung " * 5 + "\n Noi nhân:\n- Bênh vien DK Cao su Dau Tieng;\n- Luu VT."])[0] == "dinh", "nhận dạng chữ sai dấu: vẫn đọc được Nơi nhận, Bệnh viện")
ok(nv.loc_van_ban(["Bộ phận một cửa là nơi nhận hồ sơ của người dân " * 3])[0] == "khong_doc", "chữ nơi nhận giữa câu không tính là mục Nơi nhận")
ok(len(nv.bo_dau("Nơi nhận Bệnh viện Đa khoa")) == len("Nơi nhận Bệnh viện Đa khoa") and nv.bo_dau("Đơn vị") == "Don vi", "bỏ dấu giữ độ dài, đ thành d")
if doc_tep.co_ocr():
    _q = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mau_quet.pdf"), "rb").read()   # ảnh quét tự soạn, chữ giả, không có lớp chữ
    ok(doc_tep.chu(_q, "pdf") is None and nv.loc_van_ban([doc_tep.chu_day_du(_q, "pdf")])[0] == "dinh", "PDF ảnh quét: nhận dạng chữ, đọc được Nơi nhận có Bệnh viện")
    import time as _t
    try:
        doc_tep.chu_day_du(_q, "pdf", _t.time() - 1); ok(False, "hết giờ nhận dạng chữ: văn bản chờ lần sau")
    except doc_tep.HetGio:
        ok(True, "hết giờ nhận dạng chữ: văn bản chờ lần sau")
else:
    print("  (bỏ qua thử nhận dạng chữ: máy không có tesseract tiếng Việt)")
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "ioffice", "nghiep_vu.py"), encoding="utf-8").read()
ok("urllib" not in src and "http.cookiejar" not in src, "lớp nghiệp vụ không gọi mạng")
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "ioffice", "lay_van_ban.py"), encoding="utf-8").read()
ok("urllib" not in src and "print(bm" not in src and "MK\"])" not in src.replace('bm["IOFFICE_MK"])', ''), "tệp điều phối không gọi mạng trực tiếp, không in mật khẩu")
print("ioffice_nghiep_vu: " + ("ĐẠT" if not loi else "%d LỖI" % loi))
sys.exit(1 if loi else 0)

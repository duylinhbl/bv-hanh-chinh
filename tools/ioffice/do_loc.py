#!/usr/bin/env python3
"""DÒ VÌ SAO LỌC "không đọc được" (2.18.1; 2.18.3 thêm nhận dạng chữ ảnh quét), CHỈ ĐỌC: lấy tệp đã lưu trong kho van-ban-den của app, đọc chữ như công cụ lọc,
in số đo từng tệp (đuôi, đầu tệp, công cụ, độ dài chữ, có thấy "Nơi nhận" kiểu Unicode/TCVN3/VNI, phông, có ảnh). Không in nội dung, không ghi gì.
Chạy: sudo python3 -I /srv/qlhc/ioffice/do_loc.py [số tệp, mặc định 40]"""
import sys, os, re, json, shutil, subprocess, tempfile, urllib.request, urllib.parse, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lay_van_ban, nghiep_vu, qlhc_ghi, doc_tep

q = lay_van_ban.doc_env("qlhc.env"); app = qlhc_ghi.QLHC(q["QLHC_URL"], q["QLHC_KHOA"])
n = int(sys.argv[1]) if len(sys.argv) > 1 else 40
r = urllib.request.Request(q["QLHC_URL"].rstrip("/") + "/rest/v1/van_ban_den_tep?select=id,file_path,van_ban_den_id&file_path=not.is.null&order=id&limit=%d" % n,
                           headers={"apikey": q["QLHC_KHOA"], "Authorization": "Bearer " + q["QLHC_KHOA"]})
ds = json.loads(urllib.request.urlopen(r, timeout=60).read())
print("Công cụ:", doc_tep.co_cong_cu(), "| pdffonts:", bool(shutil.which("pdffonts")), "| pdfimages:", bool(shutil.which("pdfimages")))
dem = {}
def chay(l, b=None):
    try:
        return subprocess.run(l, input=b, capture_output=True, timeout=60).stdout.decode("utf-8", "replace")
    except Exception as e:
        return "LOI " + type(e).__name__
for t in ds:
    try:
        b = app.tai_ve(t["file_path"])
    except Exception as e:
        print("tệp %s: tải từ kho lỗi %s %s" % (t["id"], type(e).__name__, getattr(e, "code", ""))); dem["tai_loi"] = dem.get("tai_loi", 0) + 1; continue
    duoi = nghiep_vu.duoi_tep(t["file_path"], b[:8])
    thoi = None
    if duoi == "pdf" and shutil.which("pdftotext"):
        thoi = chay(["pdftotext", "-layout", "-q", "-", "-"], b)
    c = doc_tep.chu(b, duoi)
    nfc = unicodedata.normalize("NFC", thoi or c or "")
    kieu = "unicode" if re.search(r"n\s*ơ\s*i\s+nh\s*ậ\s*n", nfc, re.I) else "tcvn3" if re.search(r"n¬i\s+nhËn", nfc, re.I) else "vni" if re.search(r"nôi\s+nhaän", nfc, re.I) else "-"
    viet = len(re.findall(r"[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]", nfc, re.I))
    cu = len(re.findall(r"[¸µ¶·¹¨»¾¼½Æ©ÊÇÈÉË®ÐÌÎÏÑªÕÒÓÔÖ×ÝØÜÞ«èåæçé¬íêëìîóïñòô­øõö÷ùúûüþ]", nfc))
    fonts = ""
    if duoi == "pdf" and shutil.which("pdffonts"):
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(b); f.flush()
            ft = chay(["pdffonts", f.name]).splitlines()[2:]
            anh = len(chay(["pdfimages", "-list", f.name]).splitlines()[2:]) if shutil.which("pdfimages") else "?"
        ten_ft = [x.split()[0] for x in ft if x.split()]
        fonts = "phông %d (%s), ảnh %s" % (len(ten_ft), ",".join(sorted(set(re.sub(r"^[A-Z]{6}\+", "", x)[:18] for x in ten_ft)))[:120], anh)
    # 2.18.3: PDF không có chữ thì nhận dạng chữ như công cụ lọc.
    ocr = "-"
    if c is None and duoi == "pdf" and doc_tep.co_ocr():
        c = doc_tep.nhan_dang(b); ocr = ("%d ký tự" % len(c)) if c else "không ra chữ"
    kq = nghiep_vu.loc_van_ban([c])[0]
    dem[kq] = dem.get(kq, 0) + 1
    print("tệp %s: .%s %d byte đầu %r | chữ thô %s, chữ dùng lọc %s | Nơi nhận: %s | ký tự Việt %d, mã cũ %d | %s | nhận dạng chữ %s | lọc: %s" % (
        t["id"], duoi, len(b), b[:4], len(thoi) if thoi is not None else "-", len(c) if c else "None", kieu, viet, cu, fonts, ocr, kq))
print("Tổng:", dem)
print("Xong. Không ghi gì.")

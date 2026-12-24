#!/usr/bin/env python3
"""DÒ CẤU TRÚC LỊCH TUẦN CÔNG TY (2.19.0), CHỈ ĐỌC: tìm văn bản lịch làm việc/lịch công tác đã lấy về, in định dạng tệp
và khung bảng của tệp mới nhất với mọi chữ cái thay bằng x (giữ số, dấu, khoảng trắng) để thấy cột, dòng. Không in nội dung, không ghi gì.
Chạy: sudo python3 -I /srv/qlhc/ioffice/do_lich.py [số dòng khung, mặc định 140]
      sudo python3 -I /srv/qlhc/ioffice/do_lich.py --tach   (2.19.1: đọc tuần từng lịch, đếm cụm từ tô vàng)"""
import sys, os, re, json, shutil, subprocess, tempfile, urllib.request, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lay_van_ban, nghiep_vu, qlhc_ghi, doc_tep

q = lay_van_ban.doc_env("qlhc.env"); app = qlhc_ghi.QLHC(q["QLHC_URL"], q["QLHC_KHOA"])
so_dong = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 140
H = {"apikey": q["QLHC_KHOA"], "Authorization": "Bearer " + q["QLHC_KHOA"]}
def lay(duong):
    return json.loads(urllib.request.urlopen(urllib.request.Request(q["QLHC_URL"].rstrip("/") + "/rest/v1/" + duong, headers=H), timeout=60).read())
LICH = re.compile(r"lịch\s+(làm\s+việc|công\s+tác)|chương\s+trình\s+(làm\s+việc|công\s+tác)", re.I)
vb = [v for v in lay("van_ban_den?select=id,trich_yeu,ngay_ban_hanh,trang_thai&order=ngay_ban_hanh.desc&limit=1000")
      if LICH.search(unicodedata.normalize("NFC", v["trich_yeu"] or ""))]
print("Văn bản lịch: %d" % len(vb))
if "--tach" in sys.argv:
    # 2.19.1: đọc tuần ở đầu từng lịch; đếm cụm từ tô vàng trên chữ tệp. Chỉ in số đếm, không in nội dung.
    import collections, lich_cong_ty
    CUM = ["bệnh viện", "bv", "bvđk", "bí thư các chi bộ", "bí thư chi bộ", "công đoàn bộ phận", "các đơn vị", "đơn vị trực thuộc"]
    tong = collections.Counter()
    for v in vb:
        tep = lay("van_ban_den_tep?select=id,file_path,xem_path&van_ban_den_id=eq.%s&order=id" % v["id"])
        pdf = [t.get("xem_path") or t["file_path"] for t in tep if (t.get("xem_path") or t.get("file_path") or "").lower().endswith(".pdf")]
        if not pdf:
            print("  %s | không có PDF" % v["ngay_ban_hanh"]); tong["khong_pdf"] += 1; continue
        b = app.tai_ve(pdf[0])
        kq = lich_cong_ty.doc_lich(b)
        c = unicodedata.normalize("NFC", (doc_tep.chu(b, "pdf") or "").lower())
        dem = {k: len(re.findall(r"(?<!\w)" + re.escape(k) + r"(?!\w)", c)) for k in CUM}
        for k, n in dem.items(): tong["cụm '%s'" % k] += n
        print("  %s | %s | %d tệp PDF | độ dài chữ %d | cụm %s" % (v["ngay_ban_hanh"], ("tuần %s–%s" % (kq["tu_ngay"][8:] + "/" + kq["tu_ngay"][5:7], kq["den_ngay"][8:] + "/" + kq["den_ngay"][5:7])) if kq else "KHÔNG đọc được tuần",
              len(pdf), len(c), {k: n for k, n in dem.items() if n}))
        tong["doc_duoc" if kq else "khong_doc"] += 1
    print("Tổng:", dict(tong))
    print("Xong. Không ghi gì."); sys.exit(0)
KHUNG = re.compile(r"[^\W\d_]", re.U)
TIEU_DE = ["thứ", "ngày", "thời gian", "giờ", "buổi", "sáng", "chiều", "nội dung", "thành phần", "chủ trì", "địa điểm", "ghi chú",
           "lãnh đạo", "chuẩn bị", "tham dự", "đơn vị"]
moi_nhat = None
for v in vb:
    tep = lay("van_ban_den_tep?select=id,file_path,xem_path,file_ten&van_ban_den_id=eq.%s&order=id" % v["id"])
    mo_ta = []
    for t in tep:
        if not t["file_path"]:
            mo_ta.append("chưa tải"); continue
        b = app.tai_ve(t.get("xem_path") or t["file_path"])
        duoi = nghiep_vu.duoi_tep(t["file_path"], None)
        c = doc_tep.chu(b, "pdf") if b[:5] == b"%PDF-" else None
        mo_ta.append(".%s %dKB %s" % (duoi, len(b) // 1024, ("chữ %d" % len(c)) if c else "ảnh quét/không chữ"))
        if moi_nhat is None and b[:5] == b"%PDF-":
            moi_nhat = (v, b, bool(c))
    print("  %s | %s | tệp: %s" % (v["ngay_ban_hanh"], v["trang_thai"], "; ".join(mo_ta) or "-"))
if not moi_nhat:
    print("Không có tệp PDF lịch."); sys.exit(0)
v, b, co_chu = moi_nhat
print("\n== Khung lịch mới nhất (ngày ban hành %s), chữ cái thay bằng x:" % v["ngay_ban_hanh"])
t = doc_tep.chu(b, "pdf") if co_chu else doc_tep.nhan_dang(b, trang_cuoi=99)
print("Nguồn chữ:", "pdftotext" if co_chu else "nhận dạng chữ")
dong = (t or "").splitlines()
for i, l in enumerate(dong[:so_dong]):
    print("%3d|%s" % (i, KHUNG.sub("x", l.rstrip())))
print("... tổng %d dòng" % len(dong))
nfc = unicodedata.normalize("NFC", (t or "").lower())
print("\nTừ tiêu đề cột thấy được:", [k for k in TIEU_DE if k in nfc])
for k in ("sáng", "chiều", "thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy", "chủ nhật"):
    print("  '%s': %d lần" % (k, nfc.count(k)))
if co_chu and shutil.which("pdftotext"):
    with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
        f.write(b); f.flush()
        h = subprocess.run(["pdftotext", "-bbox-layout", f.name, "-"], capture_output=True, timeout=60).stdout.decode("utf-8", "replace")
    tu = re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', h)
    print("\nVị trí từ tiêu đề (x trái, y trên), trang 1:")
    for x0, y0, x1, y1, w in tu[:400]:
        if unicodedata.normalize("NFC", w.lower()) in ("thứ", "ngày", "thời", "giờ", "nội", "thành", "địa", "chủ", "ghi", "buổi", "sáng", "chiều"):
            print("  %-6s x=%6.1f y=%6.1f" % (unicodedata.normalize("NFC", w.lower()), float(x0), float(y0)))
    print("Bề ngang trang:", re.findall(r'<page width="([\d.]+)" height="([\d.]+)"', h)[:2])
print("Xong. Không ghi gì.")

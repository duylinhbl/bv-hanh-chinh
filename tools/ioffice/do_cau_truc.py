#!/usr/bin/env python3
"""DÒ CẤU TRÚC trang iOffice tập đoàn, CHỈ ĐỌC, không ghi vào app. In tên trường, khung thẻ HTML, tên tham số;
che hết chữ nội dung (trích yếu, tên tệp, nơi nhận). Chỉ mở chi tiết 1 văn bản đã đọc (tránh đánh dấu đã đọc văn bản mới).
Chạy: sudo python3 -I /srv/qlhc/ioffice/do_cau_truc.py   (hoặc từ thư mục mã, cần /srv/qlhc/ioffice/bi-mat.env)"""
import sys, os, re, html, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ioffice_doc, lay_van_ban

def che(s):
    """Giữ thẻ, tên thuộc tính, tên tham số trong địa chỉ, số; che chữ."""
    s = str(s)
    def the(m):
        t = m.group(0)
        t = re.sub(r'(title|alt|aria-label|data-original-title)="[^"]*"', r'\1="…"', t)
        t = re.sub(r"[^\x00-\x7f]+", "x", t)
        t = re.sub(r"(%[0-9A-Fa-f]{2})+", "%..", t)
        return t
    ra, i = [], 0
    for m in re.finditer(r"<[^>]*>", s):
        chu = s[i:m.start()].strip()
        if chu:
            ra.append("[%d chữ%s]" % (len(chu), ", có '...'" if "..." in chu or "…" in chu else ""))
        ra.append(the(m)); i = m.end()
    chu = s[i:].strip()
    if chu:
        ra.append("[%d chữ]" % len(chu) if not re.fullmatch(r"[\d/:\s.-]+", chu) else chu)
    return " ".join(ra)[:1500]

bm = lay_van_ban.doc_env("bi-mat.env")
io = ioffice_doc.PhienIoffice(bm["IOFFICE_TK"], bm["IOFFICE_MK"])
io.dang_nhap()
print("== Mục trong trang:", ", ".join(io.ten_muc()))
tong, ds = io.doc_trang("vrg_noi_bo", 0, 75)
print("== Danh sách: tổng", tong, "| đọc", len(ds))
for i, x in enumerate(ds[:3]):
    print("-- Dòng %d" % i)
    for k in sorted(x):
        print("   %s: %s" % (k, che(x[k]) if x[k] is not None else None))
dem = {}
for x in ds:
    for k, v in x.items():
        for ten in ("documentoutgoingId", "documentoutgoingdetailId", "documentattachid", "ViewPDFMozillaController", "documentid"):
            if ten in str(v):
                dem[(k, ten)] = dem.get((k, ten), 0) + 1
print("== Tham số nằm ở trường nào (số dòng/75):", {"%s←%s" % (t, k): n for (k, t), n in sorted(dem.items())})
def ma(x, ten):
    m = re.search(ten + r"[=\"':\\]+(\d+)", html.unescape(" ".join(str(v) for v in x.values())))
    return m.group(1) if m else None
print("== id so với documentoutgoingId:", sum(1 for x in ds if str(x.get("id")) == ma(x, "documentoutgoingId")), "khớp /", len(ds))
print("== isviewdocument:", sorted(set(str(x.get("isviewdocument")) for x in ds)))
da_doc = [x for x in ds if str(x.get("isviewdocument")).lower() in ("true", "1")] or []
if da_doc:
    x = da_doc[0]; vb, ct = ma(x, "documentoutgoingId") or str(x.get("id")), ma(x, "documentoutgoingdetailId")
    t = io.doc_chi_tiet(vb, ct)
    print("== Chi tiết 1 văn bản đã đọc (mã có:", bool(vb), ", mã bản gửi có:", bool(ct), "), dài", len(t))
    nhan = re.findall(r"<(?:label|th|td|span|div|b|strong)[^>]*>\s*([^<]{2,40}?)\s*:?\s*</(?:label|th|td|span|div|b|strong)>", t)
    nhan = [n for n in dict.fromkeys(nhan) if re.search(r"[A-Za-zÀ-ỹ]", n) and len(n) <= 40]
    print("   Nhãn trong trang (chỉ nhãn ngắn, có thể lẫn chữ ngắn):", " | ".join(nhan[:80]))
    for m in re.finditer(r"<a\b[^>]*>|<[^>]*(onclick|data-url|data-href)=[^>]*>", t):
        s = m.group(0)
        if re.search(r"attach|PDF|pdf|download|tai|file|File", s):
            print("   Liên kết tệp:", che(s))
    tep = re.findall(r"documentattachid=(\d+)", html.unescape(t))
    print("   Mã tệp trong trang:", len(set(tep)))
    if tep:
        for ten, url in (("địa chỉ trong trang", next((html.unescape(h) for h in re.findall(r'href="([^"]*ViewPDFMozillaController[^"]*)"', t)), None)),
                         ("địa chỉ tự ghép", ioffice_doc.TAI_NGUYEN.format("ViewPDFMozillaController") + "&" + urllib.parse.urlencode({
                             ioffice_doc.P + "documentattachid": tep[0], ioffice_doc.P + "documentid": vb, ioffice_doc.P + "documentoutgoingId": vb}))):
            if not url:
                print("   Tải (%s): không có" % ten); continue
            try:
                r = io._mo.open(url if url.startswith("http") else ioffice_doc.GOC + url, timeout=40)
                b = r.read(2_000_000); cd = r.headers.get("Content-Disposition") or ""
                print("   Tải (%s): HTTP %s, %s, %d byte, đầu %r, Content-Disposition: %s" % (ten, r.status, r.headers.get("Content-Type"), len(b), b[:4],
                      ("có tên, %d ký tự, %s" % (len(cd), "filename*" if "filename*" in cd else "filename")) if "filename" in cd else "không"))
            except Exception as e:
                print("   Tải (%s): lỗi %s %s" % (ten, type(e).__name__, getattr(e, "code", "")))
else:
    print("== Không có văn bản đã đọc trong 75 dòng đầu: không mở chi tiết")
print("Xong. Không ghi gì lên trang tập đoàn và app.")

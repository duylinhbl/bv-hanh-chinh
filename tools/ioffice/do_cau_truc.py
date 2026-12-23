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
print("== Mục trong trang:", ", ".join(io.ten_muc()) if hasattr(io, "ten_muc") else "-")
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
import nghiep_vu
# Lượt 2 (23/12): cả 75 dòng đều class-normal (đã đọc), mở chi tiết dòng đầu; tải thử tệp đầu bằng địa chỉ onclick.
x = ds[0] if ds else None
if x:
    vb, ct = ma(x, "documentoutgoingId") or str(x.get("id")), ma(x, "documentoutgoingdetailId")
    tep = nghiep_vu.tep_trong(str(x.get("fileInfo") or ""))
    print("== Tệp trong danh sách dòng đầu:", len(tep), "| có địa chỉ:", sum(1 for t in tep if t["url"]))
    if tep and tep[0]["url"]:
        try:
            b, ten = io.tai_tep(tep[0]["url"])
            dt = nghiep_vu.duoi_tep(ten or "", b[:8])
            print("== Tải thử tệp đầu: %d byte, đầu %r, tên gốc: %s" % (len(b), b[:4], ("có, %d ký tự, đuôi .%s, %s" % (len(ten), dt, "tiếng Việt có dấu" if re.search(r"[^\x00-\x7f]", ten) else "không dấu")) if ten else "KHÔNG có"))
        except Exception as e:
            print("== Tải thử tệp đầu: lỗi", type(e).__name__, str(e)[:120])
    t = io.doc_chi_tiet(vb, ct)
    print("== Chi tiết dòng đầu: dài", len(t), "| có ô đăng nhập:", "_58_password" in t)
    nhan = re.findall(r"<(?:label|th|td|span|div|b|strong|p)[^>]*>\s*([^<]{2,45}?)\s*:?\s*</(?:label|th|td|span|div|b|strong|p)>", t)
    nhan = [n.strip() for n in dict.fromkeys(nhan) if re.search(r"[A-Za-zÀ-ỹ]", n)]
    nhan = [n if re.search(r"(?i)nơi|nhận|gửi|đơn vị|người|ngày|số|sổ|loại|lĩnh|độ|trích|ký|hạn|ghi chú|tệp|đính|phòng|ban|chuyển|xử lý|phối|chủ trì|văn bản", n) and len(n) <= 30 else "[%d chữ]" % len(n) for n in nhan]
    print("   Nhãn và chữ ngắn trong trang (chữ khác đã che):", " | ".join(nhan[:150]))
    for k in ("Nơi nhận", "nơi nhận", "Đơn vị nhận", "đơn vị nhận", "Gửi đến", "Người nhận", "Phạm vi", "Chuyển cho"):
        if k in t:
            j = t.index(k); print("   Quanh '%s':" % k, che(t[j:j + 700]))
            break
    tep2 = nghiep_vu.tep_trong(t)
    print("   Tệp trong chi tiết:", len(tep2), "| có địa chỉ:", sum(1 for z in tep2 if z["url"]), "| tên có đuôi tệp:", sum(1 for z in tep2 if re.search(r"\.[A-Za-z0-9]{2,5}$", z["file_ten"])),
          "| tên bị cắt '...':", sum(1 for z in tep2 if z["file_ten"].endswith("...")))
print("Xong. Không ghi gì lên trang tập đoàn và app.")

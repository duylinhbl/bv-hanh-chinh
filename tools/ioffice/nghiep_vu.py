"""LỚP NGHIỆP VỤ của công cụ lấy văn bản: đổi dòng thô của iOffice thành văn bản đến, lọc theo ngày, nhận dạng tệp.
Không gọi mạng, không gọi CSDL (kiểm thử bằng tools/ioffice/kiem_thu.py)."""
import re, html, datetime

def bo_the(s):
    """Bỏ thẻ HTML, gộp khoảng trắng."""
    if s is None:
        return ""
    s = re.sub(r"<br\s*/?>", " ", str(s), flags=re.I)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()

def doc_ngay(s):
    """'22/12/2026', '22/12/2026 16:27', '2026-12-22' → date; không đọc được → None."""
    s = bo_the(s)
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", s)
    try:
        if m:
            return datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        m = re.search(r"(\d{4})-(\d{2})-(\d{2})", s)
        if m:
            return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None
    return None

def doc_luc(s):
    """'Văn thư 22/12/2026 16:27' → '2026-12-22T16:27:00+07:00'; không có giờ → None."""
    s = bo_the(s)
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})\s+(\d{1,2}):(\d{2})", s)
    if not m:
        return None
    try:
        d = datetime.datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), int(m.group(4)), int(m.group(5)))
    except ValueError:
        return None
    return d.strftime("%Y-%m-%dT%H:%M:00+07:00")

def tach_trich_yeu(s):
    """'Thông báo số 2217/TB-CSDT v/v triển khai ...' → ('Thông báo', '2217/TB-CSDT', 'Triển khai ...')."""
    s = bo_the(s)
    m = re.match(r"^(.{2,40}?)\s+số\s+(\S+)\s+(?:v/v|V/v|về việc)\s+(.+)$", s)
    if m:
        ty = m.group(3).strip()
        return m.group(1).strip(), m.group(2).strip(" ,;"), ty[:1].upper() + ty[1:]
    m = re.match(r"^(.{2,40}?)\s+số\s+(\S+)\s*(.*)$", s)
    if m and m.group(3):
        return m.group(1).strip(), m.group(2).strip(" ,;"), m.group(3).strip()
    return None, None, s

def ma_trong(dong):
    """Mã văn bản và mã bản gửi: tìm documentoutgoingId/detailId trong mọi trường; thiếu thì dùng id."""
    chuoi = " ".join(str(v) for v in dong.values() if v is not None)
    a = re.search(r"documentoutgoingId[=\"':\\]+(\d+)", chuoi)
    b = re.search(r"documentoutgoingdetailId[=\"':\\]+(\d+)", chuoi)
    ma = a.group(1) if a else (str(dong.get("id")) if dong.get("id") not in (None, "") else None)
    return ma, (b.group(1) if b else None)

def tep_trong(chuoi):
    """Tệp trong một đoạn HTML (ô tệp của danh sách hoặc trang chi tiết): [{ma_nguon, file_ten, url}] không trùng.
    url là địa chỉ tải có sẵn trong trang (None nếu không thấy)."""
    s = html.unescape(str(chuoi or ""))
    lien = {}
    for m in re.finditer(r'href=["\']([^"\']*ViewPDFMozillaController[^"\']*)["\']', s):
        a = re.search(r"documentattachid=(\d+)", m.group(1))
        if a:
            lien.setdefault(a.group(1), m.group(1))
    ra, thay = [], set()
    for m in re.finditer(r"documentattachid[=\"':\\]+(\d+)", s):
        ma = m.group(1)
        if ma in thay:
            continue
        thay.add(ma)
        sau = bo_the(s[m.end(): m.end() + 600])
        ten = re.search(r"([^<>\"/\\]{1,160}\.(?:pdf|docx?|xlsx?|pptx?|zip|rar|jpe?g|png))", sau, re.I)
        ra.append({"ma_nguon": ma, "file_ten": ten.group(1).strip() if ten else "tep-" + ma, "url": lien.get(ma)})
    return ra

def co_tep_khong_ma(chuoi):
    """Ô tệp có chữ (có tệp) mà không có mã tệp: phải mở trang chi tiết để lấy tệp."""
    return bo_the(chuoi) != "" and not tep_trong(chuoi)

def do_khan(s):
    s = bo_the(s).lower()
    return "hoa_toc" if "hỏa tốc" in s or "hoả tốc" in s or "hoa_toc" in s else "khan" if "khẩn" in s or "khan" in s else "thuong"

def thanh_van_ban(dong):
    """Dòng thô của danh sách → văn bản cho hàm van_ban_den_nhan. Thiếu mã hoặc trích yếu → None."""
    ma, ma_ct = ma_trong(dong)
    hinh_thuc, so_kh, trich_yeu = tach_trich_yeu(dong.get("summarycontent"))
    so_kh = bo_the(dong.get("booknumber")) or so_kh
    if not ma or not trich_yeu:
        return None
    ngay = doc_ngay(dong.get("issuedate"))
    return {"ma_nguon": ma, "ma_nguon_ct": ma_ct, "so_ky_hieu": so_kh, "hinh_thuc": hinh_thuc, "trich_yeu": trich_yeu[:2000],
            "ngay_ban_hanh": ngay.isoformat() if ngay else None, "don_vi_ban_hanh": bo_the(dong.get("issueorganizationname")) or None,
            "don_vi_soan_thao": bo_the(dong.get("writername")) or None, "do_khan": do_khan(dong.get("emergency")),
            "chuyen_den_luc": doc_luc(dong.get("assignInfo")),
            "tep": tep_trong(dong.get("fileInfo"))}

def tu_ngay_tro_ve(vb, tu):
    """Giữ văn bản ban hành hoặc chuyển đến từ ngày tu trở về sau (trang tập đoàn không lọc ngày theo yêu cầu)."""
    d = vb.get("ngay_ban_hanh")
    l = (vb.get("chuyen_den_luc") or "")[:10]
    return (d is not None and d >= tu.isoformat()) or (l != "" and l >= tu.isoformat())

def het_trang_moi(ds_vb, tu):
    """Cả trang không còn văn bản nào từ ngày tu: thôi đọc trang sau."""
    return bool(ds_vb) and not any(tu_ngay_tro_ve(v, tu) for v in ds_vb)

def duoi_tep(ten, dau):
    """Đuôi tệp: theo tên; tên không có đuôi thì theo mấy byte đầu."""
    m = re.search(r"\.([A-Za-z0-9]{2,5})$", ten or "")
    if m:
        return m.group(1).lower()
    if dau[:4] == b"%PDF":
        return "pdf"
    if dau[:4] == b"\xd0\xcf\x11\xe0":
        return "doc"
    if dau[:2] == b"PK":
        return "docx"
    return "bin"

LOAI = {"pdf": "application/pdf", "doc": "application/msword", "xls": "application/vnd.ms-excel",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}

def loai_tep(duoi):
    return LOAI.get(duoi, "application/octet-stream")

def che_mau(dong):
    """Che nội dung một dòng để in mẫu cấu trúc (chữ → x, giữ số, dấu, độ dài tối đa 120)."""
    def che(v):
        s = str(v)
        s = re.sub(r"[^\W\d_]", "x", s)
        return s[:120] + ("…" if len(s) > 120 else "")
    return {k: (che(v) if v is not None else None) for k, v in dong.items()}
